export interface ConversationContext {
    conversationId: string;
    userId: string;
    language: string;
    cropContext?: {
        cropType: string;
        growthStage: string;
        location: { lat: number; lng: number };
    };
    lastDiagnosis?: {
        crop: string;
        disease: string;
        confidence: number;
        severity: string;
        timestamp: Date;
    };
    history: Message[];
}

export interface Message {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    metadata?: Record<string, any>;
}

export interface AIResponse {
    content: string;
    confidence: number;
    sources?: string[];
    suggestions?: string[];
}

export interface DiagnosisResult {
    diseases: DetectedDisease[];
    overallConfidence: number;
    recommendations: Treatment[];
    preventionTips: string[];
    expertConsultationNeeded: boolean;
}

export interface DetectedDisease {
    name: string;
    scientificName: string;
    confidence: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    affectedArea: number; // percentage
}

export interface Treatment {
    type: 'chemical' | 'organic' | 'cultural' | 'biological';
    name: string;
    description: string;
    application: string;
    timing: string;
    dosage?: string;
    cost?: {
        min: number;
        max: number;
        currency: string;
    };
    effectiveness: number; // 0-100
}

// New types for medicine recommendations
export interface Medicine {
    name: string;
    dosage: string;
    price_inr: number;
    brand: string;
    application?: string;
}

export interface TreatmentAdvice {
    medicines: Medicine[];
    organic: Medicine[];
    prevention: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    ai_advice?: string;
}



export interface VoiceConfig {
    language: string;
    dialect?: string;
    gender?: 'male' | 'female';
    speed?: number;
}

export interface SyncQueueItem {
    id: string;
    type: 'chat' | 'diagnosis' | 'profile' | 'crop';
    data: any;
    timestamp: Date;
    retryCount: number;
    status: 'pending' | 'syncing' | 'failed' | 'completed';
}

export interface WeatherData {
    current: {
        temp: number;
        feelsLike: number;
        humidity: number;
        windSpeed: number;
        rainfall: number;
        condition: string;
        icon: string;
    };
    forecast: WeatherForecast[];
    alerts: WeatherAlert[];
    farmingInsights: FarmingInsight[];
}

export interface WeatherForecast {
    date: Date;
    tempMin: number;
    tempMax: number;
    condition: string;
    icon: string;
    rainProbability: number;
    rainfall: number;
    humidity: number;
    windSpeed: number;
}

export interface WeatherAlert {
    id: string;
    severity: 'info' | 'warning' | 'severe' | 'extreme';
    title: string;
    description: string;
    startTime: Date;
    endTime: Date;
    affectedCrops?: string[];
}

export interface FarmingInsight {
    type: 'planting' | 'irrigation' | 'pest_risk' | 'harvest' | 'fertilizer';
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    actionable: boolean;
    recommendedAction?: string;
    bestDays?: Date[];
}

export interface FarmerProfile {
    id: string;
    name: string;
    phone: string;
    location: {
        lat: number;
        lng: number;
        address: string;
        district: string;
        state: string;
    };
    preferredLanguage: string;
    farmSize: number; // in acres
    primaryCrops: string[];
    soilType?: string;
    irrigationType?: string;
    createdAt: Date;
    lastActive: Date;
}

export interface Crop {
    id: string;
    userId: string;
    cropType: string;
    variety: string;
    plantedDate: Date;
    expectedHarvestDate: Date;
    area: number; // in acres
    status: 'planted' | 'growing' | 'flowering' | 'harvesting' | 'harvested';
    healthScore?: number; // 0-100
    notes?: string;
    images?: string[];
}

export interface Article {
    id: string;
    title: Record<string, string>; // language code -> title
    content: Record<string, string>; // language code -> content
    category: string;
    tags: string[];
    readTimeMinutes: number;
    author: string;
    publishedAt: Date;
    views: number;
    likes: number;
}
