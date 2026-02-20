
import { diagnosisService } from './src/services/diagnosis.service';
import { supabase } from './src/lib/supabase';

async function testSave() {
    console.log('Testing saveDiagnosis...');

    // Mock login (this won't work in node environment easily without credentials, 
    // but we can check if the object construction is valid valid TS)

    const dummyData = {
        disease_name: "Test Disease",
        scientific_name: "Testus Scientificus",
        confidence: 0.95,
        severity: "high", // Check if this matches enum or text constraint
        treatment: {
            prevention: "Avoid water",
            organic: "Neem oil",
            chemical: "Fungicide X",
            medicines: ["Med A", "Med B"],
            ai_advice: "Isolate plant"
        },
        crop_type: "Tomato",
        field_size: null,
        location_lat: null,
        location_lng: null,
        location_name: null,
        weather_data: null,
        quality_score: null
    };

    console.log('Payload:', JSON.stringify(dummyData, null, 2));

    // validation check logic can go here if we were running in browser
}

testSave();
