export const INDIAN_CITIES_GEO = {
    'Delhi': { lat: 28.6139, lng: 77.2090 },
    'Mumbai': { lat: 19.0760, lng: 72.8777 },
    'Pune': { lat: 18.5204, lng: 73.8567 },
    'Bangalore': { lat: 12.9716, lng: 77.5946 },
    'Hyderabad': { lat: 17.3850, lng: 78.4867 },
    'Chennai': { lat: 13.0827, lng: 80.2707 },
    'Kolkata': { lat: 22.5726, lng: 88.3639 },
    'Ahmedabad': { lat: 23.0225, lng: 72.5714 },
    'Jaipur': { lat: 26.9124, lng: 75.7873 },
    'Lucknow': { lat: 26.8467, lng: 80.9462 },
    'Chandigarh': { lat: 30.7333, lng: 76.7794 },
    'Bhopal': { lat: 23.2599, lng: 77.4126 },
    'Nagpur': { lat: 21.1458, lng: 79.0882 },
    'Indore': { lat: 22.7196, lng: 75.8577 },
    'Patna': { lat: 25.5941, lng: 85.1376 },
    'Ludhiana': { lat: 30.9010, lng: 75.8573 },
    'Agra': { lat: 27.1767, lng: 78.0081 },
    'Nashik': { lat: 19.9975, lng: 73.7898 },
    'Vadodara': { lat: 22.3072, lng: 73.1812 },
    'Ghaziabad': { lat: 28.6692, lng: 77.4538 },
    // Defaults for states if city not found
    'Punjab': { lat: 31.1471, lng: 75.3412 },
    'Maharashtra': { lat: 19.7515, lng: 75.7139 },
    'Gujarat': { lat: 22.2587, lng: 71.1924 },
    'Haryana': { lat: 29.0588, lng: 76.0856 },
    'Uttar Pradesh': { lat: 26.8467, lng: 80.9462 },
    'Madhya Pradesh': { lat: 22.9734, lng: 78.6569 }
};

export const COMMON_DISEASES = [
    "Wheat Rust",
    "Yellow Rust",
    "Leaf Blight",
    "Powdery Mildew",
    "Loose Smut",
    "Rice Blast",
    "Brown Spot",
    "Sheath Blight",
    "False Smut",
    "Bacterial Leaf Blight",
    "Cotton Wilt",
    "Boll Rot",
    "Leaf Curl Virus",
    "Grey Mildew",
    "Early Blight",
    "Late Blight",
    "Mosaic Virus",
    "Red Rot"
];

export const getCoordinatesForLocation = (location: string) => {
    // Basic exact match
    const city = Object.keys(INDIAN_CITIES_GEO).find(c =>
        location.toLowerCase().includes(c.toLowerCase())
    );

    if (city) {
        return {
            ...INDIAN_CITIES_GEO[city as keyof typeof INDIAN_CITIES_GEO],
            found: true
        };
    }

    // Fallback to random Indian coordinate if not found
    return {
        lat: 20.0 + (Math.random() * 10),
        lng: 75.0 + (Math.random() * 10),
        found: false
    };
};
