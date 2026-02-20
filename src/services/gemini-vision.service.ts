import { GoogleGenerativeAI } from "@google/generative-ai";

export interface GeminiVisionResult {
    disease: string;
    confidence: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    reasoning: string;
    symptoms: string[];
}

export class GeminiVisionService {
    private genAI: GoogleGenerativeAI | null = null;
    private enabled: boolean;

    constructor() {
        const apiKey = import.meta.env.VITE_GOOGLE_GEMINI_API_KEY;
        this.enabled = import.meta.env.VITE_ENABLE_ENSEMBLE === 'true' && apiKey && apiKey !== 'your_gemini_api_key_here';

        if (this.enabled && apiKey) {
            this.genAI = new GoogleGenerativeAI(apiKey);
        }
    }

    isEnabled(): boolean {
        return this.enabled;
    }

    async analyzeCropImage(imageBase64: string): Promise<GeminiVisionResult> {
        if (!this.enabled || !this.genAI) {
            throw new Error('Gemini Vision is not enabled or API key is missing');
        }

        try {
            // Try gemini-1.5-flash first, fallback to gemini-pro if it fails
            let model;
            let modelName = "gemini-1.5-flash";

            try {
                model = this.genAI.getGenerativeModel({ model: modelName });
            } catch (modelError) {
                console.warn('⚠️  gemini-1.5-flash not available, trying gemini-pro...');
                modelName = "gemini-pro";
                model = this.genAI.getGenerativeModel({ model: modelName });
            }

            console.log(`🤖 Using model: ${modelName}`);

            const prompt = `You are an expert agricultural pathologist. Analyze this crop/plant image for diseases.

Provide your analysis in the following JSON format (respond ONLY with valid JSON, no markdown):
{
  "disease": "Disease name or 'Healthy' if no disease detected",
  "confidence": 0.85,
  "severity": "low|medium|high|critical",
  "reasoning": "Brief explanation of why you identified this disease",
  "symptoms": ["symptom1", "symptom2", "symptom3"]
}

Important guidelines:
- confidence should be between 0 and 1
- severity must be one of: low, medium, high, critical
- If the plant appears healthy, use disease: "Healthy", severity: "low"
- Be specific about the disease name
- List 2-5 visible symptoms`;

            const imagePart = {
                inlineData: {
                    data: imageBase64.includes('base64,') ? imageBase64.split('base64,')[1] : imageBase64,
                    mimeType: "image/jpeg"
                }
            };

            const result = await model.generateContent([prompt, imagePart]);
            const response = await result.response;
            const text = response.text();

            // Clean up the response - remove markdown code blocks if present
            let cleanedText = text.trim();
            if (cleanedText.startsWith('```json')) {
                cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            } else if (cleanedText.startsWith('```')) {
                cleanedText = cleanedText.replace(/```\n?/g, '');
            }

            const parsed = JSON.parse(cleanedText);

            // Validate and normalize the response
            return {
                disease: parsed.disease || 'Unknown',
                confidence: Math.max(0, Math.min(1, parsed.confidence || 0.5)),
                severity: this.normalizeSeverity(parsed.severity),
                reasoning: parsed.reasoning || 'No reasoning provided',
                symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms : []
            };
        } catch (error) {
            console.error('Gemini Vision API error:', error);

            // Provide more helpful error message
            let errorMessage = 'Unknown error';
            if (error instanceof Error) {
                errorMessage = error.message;

                // Check for common API errors
                if (errorMessage.includes('API_KEY_INVALID') || errorMessage.includes('403')) {
                    errorMessage = 'Invalid API key. Please check your VITE_GOOGLE_GEMINI_API_KEY in .env file.';
                } else if (errorMessage.includes('QUOTA_EXCEEDED') || errorMessage.includes('429')) {
                    errorMessage = 'API quota exceeded. Please check your Gemini API usage limits.';
                } else if (errorMessage.includes('models/gemini')) {
                    errorMessage = 'Gemini API access issue. The API key may not have access to gemini-1.5-flash model. Try enabling the Gemini API in Google Cloud Console.';
                }
            }

            console.warn('⚠️  Gemini Vision failed, will fall back to TFLite only');
            console.warn('   Error:', errorMessage);

            throw new Error(`Failed to analyze image with Gemini: ${errorMessage}`);
        }
    }

    private normalizeSeverity(severity: string): 'low' | 'medium' | 'high' | 'critical' {
        const normalized = severity?.toLowerCase();
        if (['low', 'medium', 'high', 'critical'].includes(normalized)) {
            return normalized as 'low' | 'medium' | 'high' | 'critical';
        }
        return 'medium'; // default
    }
}

// Singleton instance
export const geminiVisionService = new GeminiVisionService();
