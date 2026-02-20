import requests

# Test the backend to see what it returns
url = "http://localhost:8000/predict"

# Use a test image (you'll need to provide one)
print("Testing backend /predict endpoint...")
print("=" * 50)

# First check if backend is online
try:
    response = requests.get("http://localhost:8000/")
    print(f"✓ Backend status: {response.json()}")
    print()
except Exception as e:
    print(f"✗ Backend not reachable: {e}")
    exit(1)

# Test with an image
print("To test the /predict endpoint, upload an image manually")
print("Or check the browser console for the actual response")
print()
print("Expected response structure:")
print({
    "success": True,
    "predictions": "[...]",
    "top_prediction": {"label": "...", "confidence": 100.0},
    "treatment": {
        "medicines": "[...]",
        "organic": "[...]",
        "prevention": "...",
        "severity": "...",
        "ai_advice": "..."
    }
})
