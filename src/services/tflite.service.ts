/**
 * TFLite Service - Client-Side Version (Offline Ready)
 * Uses @tensorflow/tfjs-tflite to run model in browser via WebAssembly
 */

// We use global scripts loaded in index.html to avoid build issues with tfjs-tflite package
declare global {
    interface Window {
        tf: any;
        tflite: any;
    }
}

// Access globals
const tf = (window as any).tf || window.tf;
const tflite = (window as any).tflite || window.tflite;

import type { DetectedDisease, TreatmentAdvice } from '@/types';

// Configure WASM path (must be served from public/tflite)
// Note: when loaded via script tag, tflite might auto-configure, but we set it to be safe
if (tflite) {
    tflite.setWasmPath('/tflite/');
} else {
    console.error('TFLite script not loaded!');
}

// ----------------------------------------------------------------------
// Comprehensive Treatment Database (Ported from Server for Offline Support)
// ----------------------------------------------------------------------
const TREATMENT_DATABASE: Record<string, TreatmentAdvice> = {
    "Potato___Early_blight": {
        "medicines": [
            { "name": "Mancozeb 75% WP", "dosage": "2-2.5 kg/ha", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray every 7-10 days, start at first sign of disease" },
            { "name": "Chlorothalonil 75% WP", "dosage": "2 kg/ha", "price_inr": 520, "brand": "Kavach", "application": "Foliar spray, repeat after 10-14 days" }
        ],
        "organic": [
            { "name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Neem Extract", "application": "Spray on leaves in evening, weekly application" }
        ],
        "prevention": "Rotate crops every 3-4 years, remove infected leaves immediately, ensure proper plant spacing (30-45 cm), avoid overhead irrigation",
        "severity": "medium"
    },
    "Potato___Late_blight": {
        "medicines": [
            { "name": "Metalaxyl 8% + Mancozeb 64% WP", "dosage": "2.5 kg/ha", "price_inr": 680, "brand": "Ridomil Gold", "application": "Preventive spray before disease onset, repeat every 7 days" },
            { "name": "Cymoxanil 8% + Mancozeb 64% WP", "dosage": "2 kg/ha", "price_inr": 590, "brand": "Curzate", "application": "Apply at tuber formation stage" }
        ],
        "organic": [
            { "name": "Copper Oxychloride", "dosage": "3 g/L water", "price_inr": 220, "brand": "Blitox", "application": "Spray every 5-7 days during humid weather" }
        ],
        "prevention": "Plant resistant varieties, destroy infected plants, avoid wet foliage, maintain field hygiene",
        "severity": "critical"
    },
    "Rice_Blast": {
        "medicines": [
            { "name": "Tricyclazole 75% WP", "dosage": "0.6 g/L water", "price_inr": 380, "brand": "Beam", "application": "Spray at tillering and booting stage" },
            { "name": "Isoprothiolane 40% EC", "dosage": "1.5 ml/L water", "price_inr": 420, "brand": "Sultan", "application": "Apply when first symptoms appear" }
        ],
        "organic": [
            { "name": "Pseudomonas fluorescens", "dosage": "10 g/L water", "price_inr": 150, "brand": "Bio-fungicide", "application": "Seed treatment and foliar spray" }
        ],
        "prevention": "Use resistant varieties, avoid excessive nitrogen, maintain proper water level (5-10 cm), remove infected stubbles",
        "severity": "high"
    },
    "Rice_BrownSpot": {
        "medicines": [
            { "name": "Mancozeb 75% WP", "dosage": "2 g/L water", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray at 15-day intervals" },
            { "name": "Propiconazole 25% EC", "dosage": "1 ml/L water", "price_inr": 550, "brand": "Tilt", "application": "Two sprays at 10-day interval" }
        ],
        "organic": [
            { "name": "Neem Cake", "dosage": "200 kg/ha", "price_inr": 800, "brand": "Organic Fertilizer", "application": "Apply to soil before planting" }
        ],
        "prevention": "Use certified seeds, apply balanced fertilizers, maintain proper water management, remove infected plants",
        "severity": "medium"
    },
    "Tomato_Early_blight": {
        "medicines": [
            { "name": "Mancozeb 75% WP", "dosage": "2 g/L water", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray every 7-10 days" },
            { "name": "Azoxystrobin 23% SC", "dosage": "1 ml/L water", "price_inr": 720, "brand": "Amistar", "application": "Apply at first sign of disease" }
        ],
        "organic": [
            { "name": "Bacillus subtilis", "dosage": "5 g/L water", "price_inr": 280, "brand": "Bio-fungicide", "application": "Weekly foliar spray" }
        ],
        "prevention": "Mulch around plants, water at base (not leaves), stake plants for air circulation, remove lower leaves",
        "severity": "medium"
    },
    "Tomato_Late_blight": {
        "medicines": [
            { "name": "Cymoxanil 8% + Mancozeb 64% WP", "dosage": "2 g/L water", "price_inr": 590, "brand": "Curzate", "application": "Preventive spray every 5-7 days" },
            { "name": "Metalaxyl 8% + Mancozeb 64% WP", "dosage": "2.5 g/L water", "price_inr": 680, "brand": "Ridomil Gold", "application": "Apply before disease onset" }
        ],
        "organic": [
            { "name": "Copper Hydroxide", "dosage": "3 g/L water", "price_inr": 240, "brand": "Kocide", "application": "Spray in cool, humid conditions" }
        ],
        "prevention": "Plant resistant varieties, ensure good drainage, avoid overhead watering, destroy infected plants immediately",
        "severity": "critical"
    },
    "Tomato_Leaf_Mold": {
        "medicines": [
            { "name": "Chlorothalonil 75% WP", "dosage": "2 g/L water", "price_inr": 520, "brand": "Kavach", "application": "Spray every 10-14 days" },
            { "name": "Difenoconazole 25% EC", "dosage": "0.5 ml/L water", "price_inr": 650, "brand": "Score", "application": "Two applications at 14-day interval" }
        ],
        "organic": [
            { "name": "Potassium Bicarbonate", "dosage": "5 g/L water", "price_inr": 120, "brand": "Organic Fungicide", "application": "Weekly spray on leaves" }
        ],
        "prevention": "Improve air circulation, reduce humidity in greenhouse, avoid wetting foliage, use resistant varieties",
        "severity": "medium"
    },
    "Wheat_BrownRust": {
        "medicines": [
            { "name": "Propiconazole 25% EC", "dosage": "1 ml/L water", "price_inr": 550, "brand": "Tilt", "application": "Spray at flag leaf stage" },
            { "name": "Tebuconazole 25.9% EC", "dosage": "1 ml/L water", "price_inr": 480, "brand": "Folicur", "application": "Apply when disease first appears" }
        ],
        "organic": [
            { "name": "Sulphur 80% WP", "dosage": "3 g/L water", "price_inr": 160, "brand": "Sulfex", "application": "Dust or spray at early infection" }
        ],
        "prevention": "Sow resistant varieties, avoid late sowing, remove volunteer wheat plants, balanced fertilization",
        "severity": "high"
    },
    "Wheat_Rust": {
        "medicines": [
            { "name": "Mancozeb 75% WP", "dosage": "2 g/L water", "price_inr": 450, "brand": "Dithane M-45", "application": "Spray at tillering and flowering" },
            { "name": "Propiconazole 25% EC", "dosage": "1 ml/L water", "price_inr": 550, "brand": "Tilt", "application": "Two sprays at 15-day interval" }
        ],
        "organic": [
            { "name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Extract", "application": "Spray every 10 days" }
        ],
        "prevention": "Use resistant varieties, timely sowing, remove infected plants, avoid excessive nitrogen",
        "severity": "high"
    },
    "Tomato__Target_Spot": {
        "medicines": [
            { "name": "Chlorothalonil 75% WP", "dosage": "2 g/L water", "price_inr": 520, "brand": "Kavach", "application": "Spray every 7-10 days" },
            { "name": "Azoxystrobin 23% SC", "dosage": "1 ml/L water", "price_inr": 720, "brand": "Amistar", "application": "Apply at first symptoms" }
        ],
        "organic": [
            { "name": "Trichoderma viride", "dosage": "5 g/L water", "price_inr": 200, "brand": "Bio-control", "application": "Soil application and foliar spray" }
        ],
        "prevention": "Crop rotation, remove plant debris, mulching, drip irrigation instead of overhead",
        "severity": "medium"
    },
    "Tomato__Tomato_YellowLeaf__Curl_Virus": {
        "medicines": [
            { "name": "Imidacloprid 17.8% SL", "dosage": "0.5 ml/L water", "price_inr": 320, "brand": "Confidor", "application": "Control whitefly vector, spray every 10 days" },
            { "name": "Thiamethoxam 25% WG", "dosage": "0.2 g/L water", "price_inr": 380, "brand": "Actara", "application": "Systemic insecticide for vector control" }
        ],
        "organic": [
            { "name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Extract", "application": "Control whitefly, spray twice weekly" },
            { "name": "Yellow Sticky Traps", "dosage": "10-15 traps/acre", "price_inr": 250, "brand": "Pest Trap", "application": "Place at plant height to catch whiteflies" }
        ],
        "prevention": "Use virus-free seedlings, control whitefly population, remove infected plants, use reflective mulch",
        "severity": "critical"
    },
    "Tomato__Tomato_mosaic_virus": {
        "medicines": [
            { "name": "No chemical cure available", "dosage": "N/A", "price_inr": 0, "brand": "Prevention only", "application": "Focus on prevention and vector control" }
        ],
        "organic": [
            { "name": "Milk Spray", "dosage": "100 ml milk/L water", "price_inr": 50, "brand": "Home remedy", "application": "Spray weekly as preventive measure" },
            { "name": "Neem Oil", "dosage": "5 ml/L water", "price_inr": 180, "brand": "Organic Extract", "application": "Control aphid vectors" }
        ],
        "prevention": "Use certified virus-free seeds, sanitize tools with 10% bleach, remove infected plants immediately, control aphids",
        "severity": "critical"
    }
};

// Default treatment for healthy plants
const HEALTHY_TREATMENT: TreatmentAdvice = {
    "medicines": [],
    "organic": [
        { "name": "Balanced NPK Fertilizer", "dosage": "As per soil test", "price_inr": 500, "brand": "General", "application": "Apply based on crop requirements" }
    ],
    "prevention": "Continue good agricultural practices, monitor regularly, maintain soil health, ensure proper irrigation",
    "severity": "low"
};

export interface TestResult {
    strategy: string;
    disease: DetectedDisease;
    rawPredictions: { label: string; confidence: number }[];
    treatment?: TreatmentAdvice;
    cropType?: string;
}

class TFLiteService {
    private model: any = null;
    private labels: string[] = [];
    private isLoading = false;

    // ... (rest of the file content)

    /**
     * Load model and labels
     */
    async loadModel(): Promise<void> {
        if (this.model && this.labels.length > 0) return;
        if (this.isLoading) {
            // Wait for loading to complete
            while (this.isLoading) await new Promise(r => setTimeout(r, 100));
            return;
        }

        this.isLoading = true;
        try {
            console.log('🔄 Loading TFLite model...');

            // Load labels first
            const labelResponse = await fetch('/labels.txt');
            const labelText = await labelResponse.text();
            this.labels = labelText.split('\n').map(l => l.trim()).filter(l => l.length > 0);

            // Load model
            this.model = await tflite.loadTFLiteModel('/kisan_model.tflite');
            console.log('✅ TFLite model loaded successfully');
        } catch (error) {
            console.error('Failed to load TFLite model:', error);
            throw error;
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Get treatment from local database
     */
    getTreatment(diseaseLabel: string): TreatmentAdvice {
        // Check if healthy
        if (diseaseLabel.toLowerCase().includes('healthy')) {
            return HEALTHY_TREATMENT;
        }

        // Try exact match
        if (TREATMENT_DATABASE[diseaseLabel]) {
            return TREATMENT_DATABASE[diseaseLabel];
        }

        // Try fuzzy match
        for (const key of Object.keys(TREATMENT_DATABASE)) {
            if (diseaseLabel.toLowerCase().includes(key.toLowerCase()) ||
                key.toLowerCase().includes(diseaseLabel.toLowerCase())) {
                return TREATMENT_DATABASE[key];
            }
        }

        // Default
        return {
            medicines: [
                { name: "Consult local expert", dosage: "N/A", price_inr: 0, brand: "N/A", application: "Get professional opinion" }
            ],
            organic: [],
            prevention: "Monitor crop health, maintain field hygiene",
            severity: "medium"
        };
    }

    /**
     * Predict using client-side model
     */
    async predictAllStrategies(imageFile: File | Blob): Promise<TestResult[]> {
        try {
            await this.loadModel();
            if (!this.model) throw new Error('Model not loaded');

            console.log('🧠 Running TFLite inference...');

            // Preprocess image
            const img = await this.createImageBitmap(imageFile);

            // Run inference within tf.tidy to avoid memory leaks
            const result = tf.tidy(() => {
                // Convert to tensor
                let input = tf.browser.fromPixels(img);

                // Resize to 224x224 (Standard for Transfer Learning models)
                input = tf.image.resizeBilinear(input, [224, 224]);

                // CORRECTION: Python backend uses [0, 255] raw pixels
                // DO NOT DIVIDE BY 255
                // input = input.div(255.0); // REMOVED

                // Add batch dimension [1, 224, 224, 3]
                // Cast to float32 as expected by TFLite
                const batched = input.expandDims(0).toFloat();

                // Predict
                const outputTensor = this.model!.predict(batched) as tf.Tensor;
                return outputTensor.dataSync(); // Synchronous download of result
            });

            // Process results
            // Find max confidence index
            let maxScore = -1;
            let maxIndex = -1;
            const predictions: { label: string; confidence: number }[] = [];

            for (let i = 0; i < result.length; i++) {
                const score = result[i];
                if (this.labels[i]) {
                    predictions.push({
                        label: this.labels[i],
                        confidence: score * 100
                    });
                }
                if (score > maxScore) {
                    maxScore = score;
                    maxIndex = i;
                }
            }

            // Sort top predictions
            predictions.sort((a, b) => b.confidence - a.confidence);

            const topLabel = this.labels[maxIndex] || 'Unknown';
            const treatment = this.getTreatment(topLabel);

            // Clean logic for display
            const disease: DetectedDisease = {
                name: this.formatName(topLabel),
                scientificName: this.getScientificName(topLabel),
                confidence: maxScore * 100,
                severity: treatment.severity || this.getSeverity(topLabel),
                affectedArea: Math.round(maxScore * 10), // Dummy calculation
                description: treatment.prevention || `Detected offline using TensorFlow.js`
            };

            return [{
                strategy: '📱 On-Device TFLite (Raw [0,255])',
                disease,
                rawPredictions: predictions.slice(0, 5),
                treatment: treatment,
                cropType: topLabel.split('___')[0] || 'Crop'
            }];

        } catch (error) {
            console.error('TFLite inference error:', error);
            throw error;
        }
    }

    private async createImageBitmap(file: File | Blob): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = URL.createObjectURL(file);
        });
    }

    private formatName(label: string): string {
        const parts = label.split('___');
        const name = parts.length > 1 ? parts[1] : label;
        return name.replace(/_/g, ' ');
    }

    private getScientificName(label: string): string {
        // Simplified mapping
        const map: Record<string, string> = {
            'Rice_Blast': 'Magnaporthe oryzae',
            'Rice_BrownSpot': 'Cochliobolus miyabeanus',
            'Tomato_Early_blight': 'Alternaria solani',
            'Potato_Early_blight': 'Alternaria solani',
        };
        // Extract base name
        const match = Object.keys(map).find(k => label.includes(k));
        return match ? map[match] : 'Unknown Pathogen';
    }

    private getSeverity(label: string): 'low' | 'medium' | 'high' | 'critical' {
        if (label.toLowerCase().includes('healthy')) return 'low';
        if (label.toLowerCase().includes('virus') || label.toLowerCase().includes('late_blight')) return 'critical';
        return 'medium';
    }
}

export const tfliteService = new TFLiteService();
