
async function seed() {
    const API_URL = 'http://localhost:3000/api/disease-reports';

    console.log('🌱 Seeding via API...');

    // Wait for server to be ready
    try {
        await new Promise(r => setTimeout(r, 2000));
        const health = await fetch('http://localhost:3000/health');
        if (!health.ok) throw new Error('Server not ready');
    } catch (e) {
        console.log('Waiting for server...');
        await new Promise(r => setTimeout(r, 3000));
    }

    const reports = [
        {
            diseaseType: "Wheat Rust",
            cropType: "Wheat",
            latitude: 18.5204,
            longitude: 73.8567,
            locationName: "Pune, Maharashtra",
            severity: 3,
            confidence: 0.95,
            userId: "demo_user"
        },
        {
            diseaseType: "Late Blight",
            cropType: "Potato",
            latitude: 19.0760,
            longitude: 72.8777,
            locationName: "Mumbai, Maharashtra",
            severity: 4,
            confidence: 0.88,
            userId: "demo_user"
        },
        {
            diseaseType: "Rice Blast",
            cropType: "Rice",
            latitude: 22.5726,
            longitude: 88.3639,
            locationName: "Kolkata, West Bengal",
            severity: 2,
            confidence: 0.92,
            userId: "demo_user"
        },
        {
            diseaseType: "Cotton Wilt",
            cropType: "Cotton",
            latitude: 21.1458,
            longitude: 79.0882,
            locationName: "Nagpur, Maharashtra",
            severity: 5,
            confidence: 0.99,
            userId: "demo_user"
        },
        {
            diseaseType: "Yellow Rust",
            cropType: "Wheat",
            latitude: 30.7333,
            longitude: 76.7794,
            locationName: "Chandigarh",
            severity: 3,
            confidence: 0.85,
            userId: "demo_user"
        }
    ];

    for (const report of reports) {
        try {
            const res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(report)
            });
            if (res.ok) console.log(`✅ Added ${report.diseaseType}`);
            else console.log(`❌ Failed ${report.diseaseType}: ${res.status}`);
        } catch (e) {
            console.error(`❌ Error connecting to API: ${e.message}`);
        }
    }
    console.log('Done!');
}

seed();
