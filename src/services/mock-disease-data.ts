// Mock Disease Data for Demo
// This provides realistic disease outbreak data across India for demonstration

export interface MockDiseaseReport {
    id: string;
    lat: number;
    lng: number;
    disease: string;
    crop: string;
    severity: number; // 1-5
    confidence: number;
    date: string;
    location: string;
    verified: boolean;
}

// Generate realistic disease reports across India
export const mockDiseaseReports: MockDiseaseReport[] = [
    // Punjab - Wheat Rust Outbreak (Spreading)
    { id: '1', lat: 30.7333, lng: 76.7794, disease: 'Wheat Rust', crop: 'Wheat', severity: 4, confidence: 0.92, date: '2024-02-10', location: 'Chandigarh, Punjab', verified: true },
    { id: '2', lat: 30.9010, lng: 75.8573, disease: 'Wheat Rust', crop: 'Wheat', severity: 5, confidence: 0.95, date: '2024-02-11', location: 'Amritsar, Punjab', verified: true },
    { id: '3', lat: 31.1471, lng: 75.3412, disease: 'Wheat Rust', crop: 'Wheat', severity: 4, confidence: 0.89, date: '2024-02-12', location: 'Jalandhar, Punjab', verified: true },
    { id: '4', lat: 30.3398, lng: 76.3869, disease: 'Wheat Rust', crop: 'Wheat', severity: 3, confidence: 0.87, date: '2024-02-13', location: 'Patiala, Punjab', verified: false },
    { id: '5', lat: 31.3260, lng: 75.5762, disease: 'Wheat Rust', crop: 'Wheat', severity: 5, confidence: 0.93, date: '2024-02-14', location: 'Ludhiana, Punjab', verified: true },

    // Maharashtra - Tomato Late Blight
    { id: '6', lat: 18.5204, lng: 73.8567, disease: 'Late Blight', crop: 'Tomato', severity: 3, confidence: 0.88, date: '2024-02-13', location: 'Pune, Maharashtra', verified: true },
    { id: '7', lat: 18.6298, lng: 73.7997, disease: 'Late Blight', crop: 'Tomato', severity: 4, confidence: 0.91, date: '2024-02-14', location: 'Lonavala, Maharashtra', verified: true },
    { id: '8', lat: 19.0760, lng: 72.8777, disease: 'Late Blight', crop: 'Tomato', severity: 2, confidence: 0.82, date: '2024-02-14', location: 'Mumbai, Maharashtra', verified: false },
    { id: '9', lat: 18.4088, lng: 73.9545, disease: 'Late Blight', crop: 'Tomato', severity: 3, confidence: 0.86, date: '2024-02-15', location: 'Ahmednagar, Maharashtra', verified: true },

    // Karnataka - Coffee Rust
    { id: '10', lat: 12.9716, lng: 77.5946, disease: 'Coffee Rust', crop: 'Coffee', severity: 2, confidence: 0.79, date: '2024-02-14', location: 'Bangalore, Karnataka', verified: false },
    { id: '11', lat: 12.2958, lng: 76.6394, disease: 'Coffee Rust', crop: 'Coffee', severity: 3, confidence: 0.85, date: '2024-02-14', location: 'Mysore, Karnataka', verified: true },
    { id: '12', lat: 13.3409, lng: 74.7421, disease: 'Coffee Rust', crop: 'Coffee', severity: 4, confidence: 0.90, date: '2024-02-15', location: 'Udupi, Karnataka', verified: true },

    // Uttar Pradesh - Potato Blight
    { id: '13', lat: 26.8467, lng: 80.9462, disease: 'Potato Blight', crop: 'Potato', severity: 3, confidence: 0.84, date: '2024-02-12', location: 'Lucknow, UP', verified: true },
    { id: '14', lat: 27.1767, lng: 78.0081, disease: 'Potato Blight', crop: 'Potato', severity: 4, confidence: 0.88, date: '2024-02-13', location: 'Agra, UP', verified: true },
    { id: '15', lat: 25.4358, lng: 81.8463, disease: 'Potato Blight', crop: 'Potato', severity: 2, confidence: 0.81, date: '2024-02-14', location: 'Allahabad, UP', verified: false },

    // Tamil Nadu - Rice Blast
    { id: '16', lat: 13.0827, lng: 80.2707, disease: 'Rice Blast', crop: 'Rice', severity: 3, confidence: 0.87, date: '2024-02-11', location: 'Chennai, Tamil Nadu', verified: true },
    { id: '17', lat: 11.0168, lng: 76.9558, disease: 'Rice Blast', crop: 'Rice', severity: 4, confidence: 0.92, date: '2024-02-12', location: 'Coimbatore, Tamil Nadu', verified: true },
    { id: '18', lat: 10.7905, lng: 78.7047, disease: 'Rice Blast', crop: 'Rice', severity: 3, confidence: 0.85, date: '2024-02-13', location: 'Trichy, Tamil Nadu', verified: true },
    { id: '19', lat: 9.9252, lng: 78.1198, disease: 'Rice Blast', crop: 'Rice', severity: 2, confidence: 0.80, date: '2024-02-14', location: 'Madurai, Tamil Nadu', verified: false },

    // Gujarat - Cotton Wilt
    { id: '20', lat: 23.0225, lng: 72.5714, disease: 'Cotton Wilt', crop: 'Cotton', severity: 4, confidence: 0.89, date: '2024-02-10', location: 'Ahmedabad, Gujarat', verified: true },
    { id: '21', lat: 22.3072, lng: 73.1812, disease: 'Cotton Wilt', crop: 'Cotton', severity: 5, confidence: 0.94, date: '2024-02-11', location: 'Vadodara, Gujarat', verified: true },
    { id: '22', lat: 21.1702, lng: 72.8311, disease: 'Cotton Wilt', crop: 'Cotton', severity: 3, confidence: 0.86, date: '2024-02-13', location: 'Surat, Gujarat', verified: true },

    // Haryana - Mustard Aphid
    { id: '23', lat: 28.4595, lng: 77.0266, disease: 'Mustard Aphid', crop: 'Mustard', severity: 2, confidence: 0.78, date: '2024-02-13', location: 'Gurgaon, Haryana', verified: false },
    { id: '24', lat: 29.1492, lng: 75.7217, disease: 'Mustard Aphid', crop: 'Mustard', severity: 3, confidence: 0.83, date: '2024-02-14', location: 'Hisar, Haryana', verified: true },

    // West Bengal - Jute Stem Rot
    { id: '25', lat: 22.5726, lng: 88.3639, disease: 'Jute Stem Rot', crop: 'Jute', severity: 3, confidence: 0.85, date: '2024-02-12', location: 'Kolkata, West Bengal', verified: true },
    { id: '26', lat: 23.2599, lng: 87.8600, disease: 'Jute Stem Rot', crop: 'Jute', severity: 4, confidence: 0.90, date: '2024-02-13', location: 'Asansol, West Bengal', verified: true },

    // Madhya Pradesh - Soybean Rust
    { id: '27', lat: 23.2599, lng: 77.4126, disease: 'Soybean Rust', crop: 'Soybean', severity: 3, confidence: 0.84, date: '2024-02-11', location: 'Bhopal, MP', verified: true },
    { id: '28', lat: 22.7196, lng: 75.8577, disease: 'Soybean Rust', crop: 'Soybean', severity: 4, confidence: 0.88, date: '2024-02-12', location: 'Indore, MP', verified: true },
    { id: '29', lat: 21.1458, lng: 79.0882, disease: 'Soybean Rust', crop: 'Soybean', severity: 2, confidence: 0.79, date: '2024-02-14', location: 'Nagpur, MP', verified: false },

    // Rajasthan - Bajra Downy Mildew
    { id: '30', lat: 26.9124, lng: 75.7873, disease: 'Downy Mildew', crop: 'Bajra', severity: 2, confidence: 0.77, date: '2024-02-13', location: 'Jaipur, Rajasthan', verified: false },
    { id: '31', lat: 25.2138, lng: 75.8648, disease: 'Downy Mildew', crop: 'Bajra', severity: 3, confidence: 0.82, date: '2024-02-14', location: 'Kota, Rajasthan', verified: true },
];

// Helper function to get reports by date range
export function getReportsByDateRange(startDate: string, endDate: string): MockDiseaseReport[] {
    const start = new Date(startDate);
    const end = new Date(endDate);

    return mockDiseaseReports.filter(report => {
        const reportDate = new Date(report.date);
        return reportDate >= start && reportDate <= end;
    });
}

// Helper function to get reports by disease type
export function getReportsByDisease(disease: string): MockDiseaseReport[] {
    return mockDiseaseReports.filter(report => report.disease === disease);
}

// Helper function to get reports by crop type
export function getReportsByCrop(crop: string): MockDiseaseReport[] {
    return mockDiseaseReports.filter(report => report.crop === crop);
}

// Get unique disease types
export function getUniqueDiseases(): string[] {
    return Array.from(new Set(mockDiseaseReports.map(r => r.disease)));
}

// Get unique crop types
export function getUniqueCrops(): string[] {
    return Array.from(new Set(mockDiseaseReports.map(r => r.crop)));
}

// Simulate outbreak clusters
export interface OutbreakCluster {
    id: string;
    disease: string;
    crop: string;
    centerLat: number;
    centerLng: number;
    radius: number; // km
    reportCount: number;
    severity: number; // average
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    region: string;
}

export const mockOutbreakClusters: OutbreakCluster[] = [
    {
        id: 'outbreak-1',
        disease: 'Wheat Rust',
        crop: 'Wheat',
        centerLat: 30.9,
        centerLng: 75.85,
        radius: 50,
        reportCount: 5,
        severity: 4.2,
        riskLevel: 'CRITICAL',
        region: 'Punjab'
    },
    {
        id: 'outbreak-2',
        disease: 'Late Blight',
        crop: 'Tomato',
        centerLat: 18.57,
        centerLng: 73.85,
        radius: 30,
        reportCount: 4,
        severity: 3.0,
        riskLevel: 'HIGH',
        region: 'Maharashtra'
    },
    {
        id: 'outbreak-3',
        disease: 'Cotton Wilt',
        crop: 'Cotton',
        centerLat: 22.5,
        centerLng: 72.9,
        radius: 40,
        reportCount: 3,
        severity: 4.0,
        riskLevel: 'CRITICAL',
        region: 'Gujarat'
    },
    {
        id: 'outbreak-4',
        disease: 'Rice Blast',
        crop: 'Rice',
        centerLat: 11.5,
        centerLng: 77.5,
        radius: 35,
        reportCount: 4,
        severity: 3.0,
        riskLevel: 'HIGH',
        region: 'Tamil Nadu'
    }
];
