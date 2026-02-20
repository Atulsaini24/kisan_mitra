"""
FastAPI Backend for Kisan Crop Disease Detection
Uses EXACT same preprocessing as working Streamlit app
"""

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import tensorflow as tf
from PIL import Image, ImageOps
import numpy as np
import io
from typing import List, Dict
import logging
import os
from openai import OpenAI
import requests
from fastapi.responses import StreamingResponse

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize OpenAI client (optional - gracefully handle if not available)
try:
    api_key = os.getenv("OPENAI_API_KEY", "")
    if api_key and api_key.startswith("sk-"):
        client = OpenAI(api_key=api_key)
        logger.info("✓ OpenAI client initialized")
    else:
        client = None
        logger.warning("⚠️ OpenAI API key not set - AI advice will be skipped")
except Exception as e:
    client = None
    logger.warning(f"⚠️ OpenAI initialization failed: {e} - AI advice will be skipped")


app = FastAPI(title="Kisan AI Backend", version="1.0.0")

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for model and labels
interpreter = None
labels = []

# Comprehensive Treatment Database
TREATMENT_DATABASE = {
    "Potato___Early_blight": {
        "medicines": [
            {"name": "Mancozeb 75% WP", "dosage": "2-2.5 kg/ha", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray every 7-10 days, start at first sign of disease"},
            {"name": "Chlorothalonil 75% WP", "dosage": "2 kg/ha", "price_inr": 520, "brand": "Kavach", "application": "Foliar spray, repeat after 10-14 days"}
        ],
        "organic": [
            {"name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Neem Extract", "application": "Spray on leaves in evening, weekly application"}
        ],
        "prevention": "Rotate crops every 3-4 years, remove infected leaves immediately, ensure proper plant spacing (30-45 cm), avoid overhead irrigation",
        "severity": "medium"
    },
    "Potato___Late_blight": {
        "medicines": [
            {"name": "Metalaxyl 8% + Mancozeb 64% WP", "dosage": "2.5 kg/ha", "price_inr": 680, "brand": "Ridomil Gold", "application": "Preventive spray before disease onset, repeat every 7 days"},
            {"name": "Cymoxanil 8% + Mancozeb 64% WP", "dosage": "2 kg/ha", "price_inr": 590, "brand": "Curzate", "application": "Apply at tuber formation stage"}
        ],
        "organic": [
            {"name": "Copper Oxychloride", "dosage": "3 g/L water", "price_inr": 220, "brand": "Blitox", "application": "Spray every 5-7 days during humid weather"}
        ],
        "prevention": "Plant resistant varieties, destroy infected plants, avoid wet foliage, maintain field hygiene",
        "severity": "critical"
    },
    "Rice_Blast": {
        "medicines": [
            {"name": "Tricyclazole 75% WP", "dosage": "0.6 g/L water", "price_inr": 380, "brand": "Beam", "application": "Spray at tillering and booting stage"},
            {"name": "Isoprothiolane 40% EC", "dosage": "1.5 ml/L water", "price_inr": 420, "brand": "Sultan", "application": "Apply when first symptoms appear"}
        ],
        "organic": [
            {"name": "Pseudomonas fluorescens", "dosage": "10 g/L water", "price_inr": 150, "brand": "Bio-fungicide", "application": "Seed treatment and foliar spray"}
        ],
        "prevention": "Use resistant varieties, avoid excessive nitrogen, maintain proper water level (5-10 cm), remove infected stubbles",
        "severity": "high"
    },
    "Rice_BrownSpot": {
        "medicines": [
            {"name": "Mancozeb 75% WP", "dosage": "2 g/L water", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray at 15-day intervals"},
            {"name": "Propiconazole 25% EC", "dosage": "1 ml/L water", "price_inr": 550, "brand": "Tilt", "application": "Two sprays at 10-day interval"}
        ],
        "organic": [
            {"name": "Neem Cake", "dosage": "200 kg/ha", "price_inr": 800, "brand": "Organic Fertilizer", "application": "Apply to soil before planting"}
        ],
        "prevention": "Use certified seeds, apply balanced fertilizers, maintain proper water management, remove infected plants",
        "severity": "medium"
    },
    "Tomato_Early_blight": {
        "medicines": [
            {"name": "Mancozeb 75% WP", "dosage": "2 g/L water", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray every 7-10 days"},
            {"name": "Azoxystrobin 23% SC", "dosage": "1 ml/L water", "price_inr": 720, "brand": "Amistar", "application": "Apply at first sign of disease"}
        ],
        "organic": [
            {"name": "Bacillus subtilis", "dosage": "5 g/L water", "price_inr": 280, "brand": "Bio-fungicide", "application": "Weekly foliar spray"}
        ],
        "prevention": "Mulch around plants, water at base (not leaves), stake plants for air circulation, remove lower leaves",
        "severity": "medium"
    },
    "Tomato_Late_blight": {
        "medicines": [
            {"name": "Cymoxanil 8% + Mancozeb 64% WP", "dosage": "2 g/L water", "price_inr": 590, "brand": "Curzate", "application": "Preventive spray every 5-7 days"},
            {"name": "Metalaxyl 8% + Mancozeb 64% WP", "dosage": "2.5 g/L water", "price_inr": 680, "brand": "Ridomil Gold", "application": "Apply before disease onset"}
        ],
        "organic": [
            {"name": "Copper Hydroxide", "dosage": "3 g/L water", "price_inr": 240, "brand": "Kocide", "application": "Spray in cool, humid conditions"}
        ],
        "prevention": "Plant resistant varieties, ensure good drainage, avoid overhead watering, destroy infected plants immediately",
        "severity": "critical"
    },
    "Tomato_Leaf_Mold": {
        "medicines": [
            {"name": "Chlorothalonil 75% WP", "dosage": "2 g/L water", "price_inr": 520, "brand": "Kavach", "application": "Spray every 10-14 days"},
            {"name": "Difenoconazole 25% EC", "dosage": "0.5 ml/L water", "price_inr": 650, "brand": "Score", "application": "Two applications at 14-day interval"}
        ],
        "organic": [
            {"name": "Potassium Bicarbonate", "dosage": "5 g/L water", "price_inr": 120, "brand": "Organic Fungicide", "application": "Weekly spray on leaves"}
        ],
        "prevention": "Improve air circulation, reduce humidity in greenhouse, avoid wetting foliage, use resistant varieties",
        "severity": "medium"
    },
    "Wheat_BrownRust": {
        "medicines": [
            {"name": "Propiconazole 25% EC", "dosage": "1 ml/L water", "price_inr": 550, "brand": "Tilt", "application": "Spray at flag leaf stage"},
            {"name": "Tebuconazole 25.9% EC", "dosage": "1 ml/L water", "price_inr": 480, "brand": "Folicur", "application": "Apply when disease first appears"}
        ],
        "organic": [
            {"name": "Sulphur 80% WP", "dosage": "3 g/L water", "price_inr": 160, "brand": "Sulfex", "application": "Dust or spray at early infection"}
        ],
        "prevention": "Sow resistant varieties, avoid late sowing, remove volunteer wheat plants, balanced fertilization",
        "severity": "high"
    },
    "Wheat_Rust": {
        "medicines": [
            {"name": "Mancozeb 75% WP", "dosage": "2 g/L water", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray at tillering and flowering"},
            {"name": "Propiconazole 25% EC", "dosage": "1 ml/L water", "price_inr": 550, "brand": "Tilt", "application": "Two sprays at 15-day interval"}
        ],
        "organic": [
            {"name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Extract", "application": "Spray every 10 days"}
        ],
        "prevention": "Use resistant varieties, timely sowing, remove infected plants, avoid excessive nitrogen",
        "severity": "high"
    },
    "Tomato__Target_Spot": {
        "medicines": [
            {"name": "Chlorothalonil 75% WP", "dosage": "2 g/L water", "price_inr": 520, "brand": "Kavach", "application": "Spray every 7-10 days"},
            {"name": "Azoxystrobin 23% SC", "dosage": "1 ml/L water", "price_inr": 720, "brand": "Amistar", "application": "Apply at first symptoms"}
        ],
        "organic": [
            {"name": "Trichoderma viride", "dosage": "5 g/L water", "price_inr": 200, "brand": "Bio-control", "application": "Soil application and foliar spray"}
        ],
        "prevention": "Crop rotation, remove plant debris, mulching, drip irrigation instead of overhead",
        "severity": "medium"
    },
    "Tomato__Tomato_YellowLeaf__Curl_Virus": {
        "medicines": [
            {"name": "Imidacloprid 17.8% SL", "dosage": "0.5 ml/L water", "price_inr": 320, "brand": "Confidor", "application": "Control whitefly vector, spray every 10 days"},
            {"name": "Thiamethoxam 25% WG", "dosage": "0.2 g/L water", "price_inr": 380, "brand": "Actara", "application": "Systemic insecticide for vector control"}
        ],
        "organic": [
            {"name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Extract", "application": "Control whitefly, spray twice weekly"},
            {"name": "Yellow Sticky Traps", "dosage": "10-15 traps/acre", "price_inr": 250, "brand": "Pest Trap", "application": "Place at plant height to catch whiteflies"}
        ],
        "prevention": "Use virus-free seedlings, control whitefly population, remove infected plants, use reflective mulch",
        "severity": "critical"
    },
    "Tomato__Tomato_mosaic_virus": {
        "medicines": [
            {"name": "No chemical cure available", "dosage": "N/A", "price_inr": 0, "brand": "Prevention only", "application": "Focus on prevention and vector control"}
        ],
        "organic": [
            {"name": "Milk Spray", "dosage": "100 ml milk/L water", "price_inr": 50, "brand": "Home remedy", "application": "Spray weekly as preventive measure"},
            {"name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Extract", "application": "Control aphid vectors"}
        ],
        "prevention": "Use certified virus-free seeds, sanitize tools with 10% bleach, remove infected plants immediately, control aphids",
        "severity": "critical"
    }
}

# Default treatment for healthy plants
HEALTHY_TREATMENT = {
    "medicines": [],
    "organic": [
        {"name": "Balanced NPK Fertilizer", "dosage": "As per soil test", "price_inr": 500, "brand": "General", "application": "Apply based on crop requirements"}
    ],
    "prevention": "Continue good agricultural practices, monitor regularly, maintain soil health, ensure proper irrigation",
    "severity": "low"
}

def get_treatment_advice(disease_label: str) -> Dict:
    """Get treatment advice for a detected disease"""
    # Check if it's a healthy plant
    if "healthy" in disease_label.lower():
        return HEALTHY_TREATMENT
    
    # Try to find exact match
    if disease_label in TREATMENT_DATABASE:
        return TREATMENT_DATABASE[disease_label]
    
    # Try to find partial match
    for key in TREATMENT_DATABASE.keys():
        if disease_label.lower() in key.lower() or key.lower() in disease_label.lower():
            return TREATMENT_DATABASE[key]
    
    # Default treatment if not found
    return {
        "medicines": [
            {"name": "Consult local agricultural expert", "dosage": "N/A", "price_inr": 0, "brand": "Expert advice needed", "application": "Get professional diagnosis"}
        ],
        "organic": [],
        "prevention": "Monitor plant health, maintain good agricultural practices",
        "severity": "medium"
    }

def generate_ai_advice(disease_name: str, treatment: Dict, confidence: float) -> str:
    """Generate personalized AI advice using OpenAI"""
    try:
        # Skip AI for healthy plants, if no client, or if no API key
        if "healthy" in disease_name.lower() or client is None:
            return None
        
        # Prepare medicine list for context
        medicine_list = ", ".join([m["name"] for m in treatment.get("medicines", [])[:2]])
        
        prompt = f"""You are an expert agricultural advisor helping a farmer deal with crop disease.

Disease Detected: {disease_name}
Confidence: {confidence:.1f}%
Severity: {treatment.get('severity', 'medium')}
Recommended Medicines: {medicine_list}

Provide a brief, practical advice (2-3 sentences) for the farmer that includes:
1. Immediate action to take
2. When to apply treatment
3. One important tip to maximize effectiveness

Keep it simple, actionable, and farmer-friendly. Use simple language."""

        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful agricultural expert providing practical farming advice."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=150,
            temperature=0.7
        )
        
        advice = response.choices[0].message.content.strip()
        logger.info(f"  🤖 AI advice generated: {advice[:50]}...")
        return advice
        
    except Exception as e:
        logger.error(f"  ⚠️ AI advice generation failed: {e}")
        return None


@app.on_event("startup")
async def load_model():
    """Load TFLite model and labels at startup"""
    global interpreter, labels
    
    try:
        logger.info("🚀 Loading TFLite model...")
        interpreter = tf.lite.Interpreter(model_path="kisan_model.tflite")
        interpreter.allocate_tensors()
        logger.info("✓ Model loaded successfully")
        
        logger.info("📋 Loading labels...")
        with open("labels.txt", "r") as f:
            labels = [line.strip() for line in f.readlines()]
        logger.info(f"✓ Loaded {len(labels)} labels: {labels}")
        
    except Exception as e:
        logger.error(f"❌ Failed to load model: {e}")
        raise

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "model_loaded": interpreter is not None,
        "num_labels": len(labels)
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Predict crop disease from uploaded image
    Uses EXACT same preprocessing as Streamlit app:
    - Resize to 224x224 with LANCZOS
    - Convert to float32
    - NO normalization (raw [0, 255] values)
    """
    
    if interpreter is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    try:
        logger.info(f"📸 Processing image: {file.filename}")
        
        # Read image
        contents = await file.read()
        img = Image.open(io.BytesIO(contents))
        logger.info(f"  Image size: {img.size}, mode: {img.mode}")
        
        # EXACT SAME PREPROCESSING AS STREAMLIT
        size = (224, 224)
        image_ops = ImageOps.fit(img, size, Image.Resampling.LANCZOS)
        img_array = np.asarray(image_ops).astype(np.float32)
        data = np.expand_dims(img_array, axis=0)
        
        logger.info(f"  Preprocessed shape: {data.shape}, dtype: {data.dtype}")
        logger.info(f"  Value range: [{data.min():.2f}, {data.max():.2f}]")
        
        # Inference
        input_details = interpreter.get_input_details()
        output_details = interpreter.get_output_details()
        
        interpreter.set_tensor(input_details[0]['index'], data)
        interpreter.invoke()
        prediction = interpreter.get_tensor(output_details[0]['index'])[0]
        
        logger.info(f"  Raw predictions shape: {prediction.shape}")
        logger.info(f"  Prediction range: [{prediction.min():.4f}, {prediction.max():.4f}]")
        
        # Format results
        results = []
        for idx, score in enumerate(prediction):
            results.append({
                "label": labels[idx],
                "confidence": float(score)  # Return as decimal (0-1), not percentage
            })
        
        # Sort by confidence
        results.sort(key=lambda x: x['confidence'], reverse=True)
        
        logger.info(f"  ✅ Top prediction: {results[0]['label']} ({results[0]['confidence']*100:.2f}%)")
        
        # Get treatment advice for the top prediction
        treatment = get_treatment_advice(results[0]['label'])
        logger.info(f"  💊 Treatment advice retrieved for: {results[0]['label']}")
        
        # Generate AI-powered personalized advice
        ai_advice = generate_ai_advice(results[0]['label'], treatment, results[0]['confidence']*100)  # Pass as percentage for display
        if ai_advice:
            treatment['ai_advice'] = ai_advice
        
        return {
            "success": True,
            "predictions": results,
            "top_prediction": results[0],
            "treatment": treatment,  # NEW: Treatment advice
            "preprocessing": "Raw [0, 255] - Streamlit Match"
        }
        
    except Exception as e:
        logger.error(f"❌ Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/tts")
async def tts_proxy(text: str, lang: str):
    """
    Proxy Google TTS requests to bypass CORS/Browser blocking
    """
    try:
        url = "https://translate.google.com/translate_tts"
        params = {
            "ie": "UTF-8",
            "q": text,
            "tl": lang,
            "client": "tw-ob"
        }
        headers = {
            "User-Agent": "Mozilla/5.0"
        }
        
        # Stream the response from Google
        response = requests.get(url, headers=headers, params=params, stream=True)
        
        if response.status_code != 200:
             logger.error(f"Upstream TTS failed: {response.status_code}")
             raise HTTPException(status_code=response.status_code, detail="Upstream TTS failed")
             
        return StreamingResponse(response.iter_content(chunk_size=1024), media_type="audio/mpeg")
        
    except Exception as e:
        logger.error(f"TTS Proxy error: {e}")
        raise HTTPException(status_code=500, detail=str(e))



@app.get("/labels")
async def get_labels():
    """Get all available labels"""
    return {"labels": labels}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001, log_level="info")
