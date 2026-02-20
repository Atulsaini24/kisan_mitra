# Python Backend Setup Instructions

## Quick Start

### 1. Start Python Backend (Terminal 1)

```bash
cd c:\Users\Tuff\Downloads\kisan_hack_1\agribuddy-ai
python api/server.py
```

**Expected output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
✓ Model loaded successfully
✓ Loaded 16 labels
```

### 2. Start React Frontend (Terminal 2)

```bash
cd c:\Users\Tuff\Downloads\kisan_hack_1\agribuddy-ai
npm run dev
```

### 3. Test the Application

1. Open http://localhost:5173 in your browser
2. Navigate to Crop Scanner
3. Upload a crop disease image
4. The app will call the Python backend
5. Results should match your Streamlit app exactly!

## Architecture

```
User Browser (localhost:5173)
    ↓ Upload Image
React Frontend
    ↓ HTTP POST to localhost:8000/predict
Python FastAPI Backend
    ↓ Uses Streamlit preprocessing
TFLite Model (kisan_model.tflite)
    ↓ Returns predictions
Python Backend → React Frontend → User
```

## API Endpoints

- `GET http://localhost:8000/` - Health check
- `POST http://localhost:8000/predict` - Upload image for prediction
- `GET http://localhost:8000/labels` - Get all disease labels

## Troubleshooting

**Backend not starting?**
- Make sure you installed dependencies: `pip install -r requirements.txt`
- Check if port 8000 is already in use

**Frontend can't connect?**
- Make sure Python backend is running first
- Check console for CORS errors
- Verify backend URL is http://localhost:8000

**Wrong predictions?**
- The backend uses EXACT same preprocessing as your Streamlit app
- Check backend logs for preprocessing details
- Compare with your Streamlit results

## Why This Works

✅ **Uses your proven Python code** - No more TensorFlow.js issues  
✅ **Same preprocessing** - Exact match with Streamlit  
✅ **Easy debugging** - Python errors are clear  
✅ **No CORS issues** - Backend handles everything  
