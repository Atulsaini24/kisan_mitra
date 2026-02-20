import { prisma } from './lib/prisma';

async function main() {
    console.log('🌱 Seeding database...');

    // 1. Create a Default User (Critical for Foreign Key relations)
    const user = await prisma.user.upsert({
        where: { id: 'default_user' }, // Fixed ID we can rely on
        update: {},
        create: {
            id: 'default_user',
            email: 'farmer@agribuddy.com',
            name: 'Demo Farmer'
        }
    });
    console.log(`👤 Verified User: ${user.id}`);

    // 2. Delete existing reports to avoid duplicates (optional, good for dev)
    // await prisma.diseaseReport.deleteMany({});

    const reports = [
        {
            diseaseType: "Wheat Rust",
            cropType: "Wheat",
            latitude: 18.5204,
            longitude: 73.8567,
            locationName: "Pune, Maharashtra",
            severity: 3,
            confidence: 0.95,
            verified: true
        },
        {
            diseaseType: "Late Blight",
            cropType: "Potato",
            latitude: 19.0760,
            longitude: 72.8777,
            locationName: "Mumbai, Maharashtra",
            severity: 4,
            confidence: 0.88,
            verified: true
        },
        {
            diseaseType: "Rice Blast",
            cropType: "Rice",
            latitude: 22.5726,
            longitude: 88.3639,
            locationName: "Kolkata, West Bengal",
            severity: 2,
            confidence: 0.92,
            verified: false
        },
        {
            diseaseType: "Cotton Wilt",
            cropType: "Cotton",
            latitude: 21.1458,
            longitude: 79.0882,
            locationName: "Nagpur, Maharashtra",
            severity: 5,
            confidence: 0.99,
            verified: true
        },
        {
            diseaseType: "Yellow Rust",
            cropType: "Wheat",
            latitude: 30.7333,
            longitude: 76.7794,
            locationName: "Chandigarh",
            severity: 3,
            confidence: 0.85,
            verified: false
        }
    ];

    for (const report of reports) {
        // Check if close-by report exists to avoid dups on multiple runs
        const existing = await prisma.diseaseReport.findFirst({
            where: {
                diseaseType: report.diseaseType,
                latitude: report.latitude,
                longitude: report.longitude
            }
        });

        if (!existing) {
            await prisma.diseaseReport.create({
                data: {
                    ...report,
                    userId: user.id
                }
            });
            console.log(`✅ Added: ${report.diseaseType}`);
        } else {
            console.log(`ℹ️ Skipped: ${report.diseaseType} (Already exists)`);
        }
    }

    console.log('🌱 Seeding completed successfully.');
}

main()
    .catch((e) => {
        console.error('❌ Seeding failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
