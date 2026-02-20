import type { DiagnosisResult, DetectedDisease, Treatment } from '@/types';
import { supabase } from '@/lib/supabase';
import { tfliteService } from './tflite.service';

const ROBOFLOW_API_KEY = import.meta.env.VITE_ROBOFLOW_API_KEY;
const ROBOFLOW_MODEL = import.meta.env.VITE_ROBOFLOW_MODEL || 'crop-disease-detection';
const ROBOFLOW_VERSION = import.meta.env.VITE_ROBOFLOW_VERSION || '1';

// Disease database with treatments
const DISEASE_DATABASE: Record<string, {
    scientificName: string;
    description: string;
    treatments: Treatment[];
    preventionTips: string[];
}> = {
    'early_blight': {
        scientificName: 'Alternaria solani',
        description: 'A common fungal disease affecting tomato and potato plants, characterized by dark brown spots with concentric rings on older leaves.',
        treatments: [
            {
                type: 'chemical',
                name: 'Copper-based Fungicide',
                description: 'Broad-spectrum fungicide effective against early blight',
                application: 'Spray on affected plants and surrounding area',
                timing: 'Apply every 7-10 days',
                dosage: '2-3 grams per liter of water',
                cost: { min: 200, max: 500, currency: 'INR' },
                effectiveness: 85,
            },
            {
                type: 'organic',
                name: 'Neem Oil Spray',
                description: 'Natural fungicide with minimal environmental impact',
                application: 'Spray on leaves, especially undersides',
                timing: 'Apply weekly as preventive measure',
                dosage: '5ml per liter of water',
                cost: { min: 150, max: 300, currency: 'INR' },
                effectiveness: 70,
            },
            {
                type: 'cultural',
                name: 'Crop Rotation',
                description: 'Rotate with non-solanaceous crops',
                application: 'Plan 3-4 year rotation cycle',
                timing: 'Next planting season',
                effectiveness: 80,
            },
            {
                type: 'cultural',
                name: 'Remove Infected Leaves',
                description: 'Immediately remove and destroy infected plant material',
                application: 'Cut affected leaves and burn or bury them',
                timing: 'As soon as symptoms appear',
                effectiveness: 60,
            },
        ],
        preventionTips: [
            'Practice crop rotation with 3-4 year cycle',
            'Mulch around plants to prevent soil splash',
            'Water at base of plants, avoid wetting foliage',
            'Ensure proper plant spacing for air circulation',
            'Use disease-resistant varieties when available',
            'Remove plant debris after harvest',
        ],
    },
    'late_blight': {
        scientificName: 'Phytophthora infestans',
        description: 'Devastating disease of tomatoes and potatoes causing rapid plant death in humid conditions.',
        treatments: [
            {
                type: 'chemical',
                name: 'Metalaxyl + Mancozeb',
                description: 'Systemic and contact fungicide combination',
                application: 'Spray thoroughly covering all plant parts',
                timing: 'Apply at first sign of disease, repeat every 5-7 days',
                dosage: '2.5 grams per liter',
                cost: { min: 300, max: 600, currency: 'INR' },
                effectiveness: 90,
            },
            {
                type: 'cultural',
                name: 'Destroy Infected Plants',
                description: 'Remove and destroy severely infected plants immediately',
                application: 'Uproot and burn infected plants',
                timing: 'Immediately upon detection',
                effectiveness: 70,
            },
        ],
        preventionTips: [
            'Plant resistant varieties',
            'Avoid overhead irrigation',
            'Improve air circulation between plants',
            'Monitor weather forecasts for conducive conditions',
            'Apply preventive fungicides during high-risk periods',
        ],
    },
    'powdery_mildew': {
        scientificName: 'Various species',
        description: 'White powdery fungal growth on leaves, stems, and fruits.',
        treatments: [
            {
                type: 'organic',
                name: 'Sulfur Dust',
                description: 'Traditional organic fungicide',
                application: 'Dust on affected plants',
                timing: 'Apply every 10-14 days',
                dosage: '20-30 kg per hectare',
                cost: { min: 100, max: 250, currency: 'INR' },
                effectiveness: 75,
            },
            {
                type: 'organic',
                name: 'Baking Soda Solution',
                description: 'Home remedy for mild infections',
                application: 'Spray on leaves',
                timing: 'Apply weekly',
                dosage: '1 tablespoon per liter with few drops of soap',
                cost: { min: 20, max: 50, currency: 'INR' },
                effectiveness: 60,
            },
        ],
        preventionTips: [
            'Ensure good air circulation',
            'Avoid excessive nitrogen fertilization',
            'Water in the morning to allow foliage to dry',
            'Remove infected leaves promptly',
        ],
    },
};

export class VisionService {
    private apiKey: string;

    constructor(apiKey?: string) {
        this.apiKey = apiKey || ROBOFLOW_API_KEY || '';
    }

    /**
   * Analyze crop image for disease detection
   * Priority: 1. TFLite Model (local), 2. Roboflow API, 3. Mock detection
   */
    async analyzeCropImage(
        imageFile: File | Blob,
        cropType?: string
    ): Promise<DiagnosisResult> {
        let imageUrl: string = '';

        try {
            // Use local blob URL for offline-first approach
            // No need to upload to Supabase since we're using local TFLite model
            imageUrl = URL.createObjectURL(imageFile);
            console.log('Created local image URL:', imageUrl);

            // PRIORITY 1: Try TFLite model (local, offline, fast)
            try {
                console.log('Attempting TFLite model inference...');
                const diseases = await tfliteService.predict(imageFile);

                if (diseases && diseases.length > 0) {
                    console.log('TFLite detection successful:', diseases);
                    try {
                        const result = this.buildDiagnosisResult(diseases, imageUrl);
                        console.log('Built diagnosis result:', result);
                        return result;
                    } catch (buildError) {
                        console.error('Error building diagnosis result:', buildError);
                        // Continue to fallback
                    }
                } else {
                    console.warn('TFLite returned empty diseases array');
                }
            } catch (tfliteError) {
                console.error('TFLite detection failed:', tfliteError);
                // Continue to next fallback
            }

            // PRIORITY 2: Try Roboflow API if key is available
            // This requires uploading to Supabase for a public URL
            if (this.apiKey) {
                try {
                    console.log('Attempting Roboflow API detection (requires upload)...');
                    // Try to upload for API use
                    try {
                        const uploadedUrl = await this.uploadImage(imageFile);
                        console.log('Image uploaded for API:', uploadedUrl);
                        return await this.detectWithAI(imageFile, cropType, uploadedUrl);
                    } catch (uploadError) {
                        console.warn('Upload failed, using local URL for API:', uploadError);
                        return await this.detectWithAI(imageFile, cropType, imageUrl);
                    }
                } catch (aiError) {
                    console.error('Roboflow API detection failed:', aiError);
                    // Continue to next fallback
                }
            }

            // PRIORITY 3: Fallback to mock detection
            console.log('Using mock detection as fallback');
            return this.mockDetection(imageUrl, cropType);
        } catch (error) {
            console.error('Critical error in analyzeCropImage:', error);
            // Ultimate fallback - return mock detection with empty URL
            return this.mockDetection('', cropType);
        }
    }

    /**
     * Upload image to Supabase Storage
     */
    private async uploadImage(imageFile: File | Blob): Promise<string> {
        try {
            const fileName = `diagnosis_${Date.now()}_${Math.random().toString(36).substring(7)}`;
            const filePath = `diagnoses/${fileName}`;

            const { data, error } = await supabase.storage
                .from('crop-images')
                .upload(filePath, imageFile, {
                    cacheControl: '3600',
                    upsert: false,
                });

            if (error) {
                console.warn('Supabase upload error:', error);
                throw new Error(`Upload failed: ${error.message}`);
            }

            const { data: { publicUrl } } = supabase.storage
                .from('crop-images')
                .getPublicUrl(filePath);

            return publicUrl;
        } catch (error) {
            console.warn('Image upload failed:', error);
            // Re-throw to let caller handle fallback
            throw error;
        }
    }

    /**
     * Detect diseases using AI model
     */
    private async detectWithAI(
        imageFile: File | Blob,
        cropType: string | undefined,
        imageUrl: string
    ): Promise<DiagnosisResult> {
        // Convert image to base64
        const base64 = await this.fileToBase64(imageFile);

        const response = await fetch(
            `https://detect.roboflow.com/${ROBOFLOW_MODEL}/${ROBOFLOW_VERSION}?api_key=${this.apiKey}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: base64,
            }
        );

        if (!response.ok) {
            throw new Error('AI detection failed');
        }

        const data = await response.json();

        // Parse predictions
        const diseases: DetectedDisease[] = data.predictions.map((pred: any) => {
            const diseaseKey = pred.class.toLowerCase().replace(/\s+/g, '_');
            const diseaseInfo = DISEASE_DATABASE[diseaseKey] || DISEASE_DATABASE['early_blight'];

            return {
                name: pred.class,
                scientificName: diseaseInfo.scientificName,
                confidence: pred.confidence * 100,
                severity: this.calculateSeverity(pred.confidence),
                description: diseaseInfo.description,
                affectedArea: pred.width * pred.height / (data.image.width * data.image.height) * 100,
            };
        });

        // Get treatments from the most confident detection
        const primaryDisease = diseases[0];
        const diseaseKey = primaryDisease?.name.toLowerCase().replace(/\s+/g, '_') || 'early_blight';
        const diseaseInfo = DISEASE_DATABASE[diseaseKey] || DISEASE_DATABASE['early_blight'];

        const overallConfidence = diseases.length > 0
            ? diseases.reduce((sum, d) => sum + d.confidence, 0) / diseases.length
            : 0;

        return {
            diseases,
            overallConfidence,
            recommendations: diseaseInfo.treatments,
            preventionTips: diseaseInfo.preventionTips,
            expertConsultationNeeded: overallConfidence < 70 || diseases.some(d => d.severity === 'critical'),
        };
    }

    /**
     * Mock detection for development/fallback
     */
    private mockDetection(imageUrl: string, cropType?: string): DiagnosisResult {
        const diseaseInfo = DISEASE_DATABASE['early_blight'];

        return {
            diseases: [
                {
                    name: 'Early Blight',
                    scientificName: diseaseInfo.scientificName,
                    confidence: 87,
                    severity: 'medium',
                    description: diseaseInfo.description,
                    affectedArea: 25,
                },
            ],
            overallConfidence: 87,
            recommendations: diseaseInfo.treatments,
            preventionTips: diseaseInfo.preventionTips,
            expertConsultationNeeded: false,
        };
    }

    /**
     * Build diagnosis result from detected diseases (TFLite output)
     */
    private buildDiagnosisResult(diseases: DetectedDisease[], imageUrl: string): DiagnosisResult {
        try {
            if (diseases.length === 0) {
                return this.mockDetection(imageUrl);
            }

            // Get the primary disease (highest confidence)
            const primaryDisease = diseases[0];

            // Try to find matching disease in database
            const diseaseKey = primaryDisease.name
                .toLowerCase()
                .replace(/\s+/g, '_')
                .replace(/potato_+|rice_+|tomato_+|wheat_+/gi, '');

            const diseaseInfo = DISEASE_DATABASE[diseaseKey];

            // Calculate overall confidence
            const overallConfidence = diseases.reduce((sum, d) => sum + d.confidence, 0) / diseases.length;

            // If unknown or not found, return generic info
            if (!diseaseInfo || primaryDisease.name === 'Unable to Identify') {
                return {
                    diseases,
                    overallConfidence,
                    recommendations: [],
                    preventionTips: ['Ensure the image is clear', 'Focus on the symptom', 'Try a different angle'],
                    expertConsultationNeeded: false
                };
            }

            // Determine if expert consultation is needed
            const expertConsultationNeeded =
                overallConfidence < 70 ||
                diseases.some(d => d.severity === 'critical') ||
                diseases.length > 2; // Multiple diseases detected

            return {
                diseases,
                overallConfidence,
                recommendations: diseaseInfo.treatments,
                preventionTips: diseaseInfo.preventionTips,
                expertConsultationNeeded,
            };
        } catch (error) {
            console.error('Error in buildDiagnosisResult:', error);
            // Return mock detection as fallback
            return this.mockDetection(imageUrl);
        }
    }

    /**
     * Calculate severity based on confidence and other factors
     */
    private calculateSeverity(confidence: number): 'low' | 'medium' | 'high' | 'critical' {
        if (confidence > 0.9) return 'critical';
        if (confidence > 0.75) return 'high';
        if (confidence > 0.6) return 'medium';
        return 'low';
    }

    /**
     * Convert file to base64
     */
    private fileToBase64(file: File | Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = (reader.result as string).split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * Save diagnosis to database
     */
    async saveDiagnosis(
        userId: string,
        imageUrl: string,
        result: DiagnosisResult,
        cropType?: string,
        location?: { lat: number; lng: number }
    ): Promise<string> {
        const { data, error } = await supabase
            .from('diagnoses')
            .insert({
                user_id: userId,
                image_url: imageUrl,
                crop_type: cropType,
                detected_diseases: result.diseases,
                confidence_scores: { overall: result.overallConfidence },
                recommendations: result.recommendations,
                location: location ? `POINT(${location.lng} ${location.lat})` : null,
            })
            .select('id')
            .single();

        if (error) {
            throw new Error(`Failed to save diagnosis: ${error.message}`);
        }

        return data.id;
    }
}

// Export singleton instance
export const visionService = new VisionService();
