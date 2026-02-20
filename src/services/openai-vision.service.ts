import OpenAI from "openai";

export interface OpenAIVisionResult {
    disease: string;
    confidence: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    reasoning: string;
    symptoms: string[];
}

export class OpenAIVisionService {
    private client: OpenAI | null = null;
    private enabled: boolean;

    constructor() {
        const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
        this.enabled = import.meta.env.VITE_ENABLE_ENSEMBLE === 'true' && apiKey && apiKey.startsWith('sk-');

        console.log('🔧 OpenAI Vision Service Initialization:');
        console.log('  - Ensemble enabled:', import.meta.env.VITE_ENABLE_ENSEMBLE === 'true');
        console.log('  - API key present:', !!apiKey);
        console.log('  - API key valid format:', apiKey && apiKey.startsWith('sk-'));

        if (this.enabled && apiKey) {
            this.client = new OpenAI({
                apiKey,
                dangerouslyAllowBrowser: true // Only for demo - in production, call from backend
            });
            console.log('✅ OpenAI Vision enabled (using gpt-4o-mini - cost-effective)');
        } else {
            console.log('⚠️  OpenAI Vision disabled - will use TFLite only');
        }
    }

    isEnabled(): boolean {
        return this.enabled;
    }

    async analyzeCropImage(imageBase64: string, tfliteHint?: string): Promise<OpenAIVisionResult> {
        if (!this.enabled || !this.client) {
            throw new Error('OpenAI Vision is not enabled or API key is missing');
        }

        console.log('🤖 Calling OpenAI Vision API (gpt-4o-mini - cost-effective)...');
        if (tfliteHint) {
            console.log(`💡 Using TFLite hint: ${tfliteHint}`);
        }

        try {
            // Use gpt-4o-mini - 16x cheaper than GPT-4o, still very accurate
            // Cost: ~$0.00015 per image (vs $0.0025 for GPT-4o)
            const response = await this.client.chat.completions.create({
                model: "gpt-4o-mini", // Cost-effective but accurate
                messages: [
                    {
                        role: "system",
                        content: `You are an expert agricultural AI specializing in crop disease diagnosis. You have high accuracy across common crop diseases.

Key capabilities:
- Accurate symptom identification
- Evidence-based diagnosis
- Confidence calibration
- Cross-validation with ML predictions`
                    },
                    {
                        role: "user",
                        content: [
                            {
                                type: "text",
                                text: `Diagnose crop disease from this image.

${tfliteHint ? `REFERENCE: A ML model detected "${tfliteHint}". This is just a reference - verify independently. Only agree if symptoms clearly match.

` : ''}ANALYSIS STEPS:
1. Examine visible symptoms (spots, discoloration, patterns, texture)
2. Identify disease type (fungal/bacterial/viral/nutritional)
3. Consider alternatives (differential diagnosis)
4. Assign confidence based on symptom clarity

DISEASE INDICATORS:
**Fungal:** Pustules, spots with halos, powdery coating, concentric rings
**Bacterial:** Water-soaked lesions, yellow halos, ooze, vein darkening
**Viral:** Mosaic patterns, leaf curl, streaks, distortion
**Nutritional:** Uniform yellowing, purple tints, marginal necrosis

Return ONLY valid JSON (no markdown):
{
  "disease": "Specific disease name (e.g., 'Tomato Late Blight') or 'Healthy'",
  "confidence": 0.85,
  "severity": "low|medium|high|critical",
  "reasoning": "What you see and why it indicates this disease${tfliteHint ? `. Agree/disagree with ML reference '${tfliteHint}' and why` : ''}",
  "symptoms": ["Specific visible symptom 1", "symptom 2", "symptom 3"],
  "differential_diagnoses": ["Alternative 1", "Alternative 2"],
  "key_evidence": "Most diagnostic feature"
}

CONFIDENCE GUIDE:
- 0.85-0.95: Clear diagnostic signs
- 0.70-0.84: Strong evidence
- 0.50-0.69: Probable but uncertain
- <0.50: Multiple possibilities

RULES:
✓ Confidence must be 0.0-1.0 (NOT percentage)
✓ Be specific with disease names
✓ ${tfliteHint ? `If ML model is wrong, disagree confidently` : 'Base on visible evidence only'}
✓ For healthy plants, say "Healthy"
✓ Describe symptoms precisely`
                            },
                            {
                                type: "image_url",
                                image_url: {
                                    url: imageBase64,
                                    detail: "low" // Low detail = cheaper, still good for most cases
                                }
                            }
                        ]
                    }
                ],
                max_tokens: 500, // Reduced for cost savings
                temperature: 0.2,
                response_format: { type: "json_object" }
            });

            const text = response.choices[0]?.message?.content || '';
            console.log('✅ OpenAI Vision response received');
            console.log('📝 Raw response:', text);

            // Clean up the response - remove markdown code blocks if present
            let cleanedText = text.trim();
            if (cleanedText.startsWith('```json')) {
                cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            } else if (cleanedText.startsWith('```')) {
                cleanedText = cleanedText.replace(/```\n?/g, '');
            }

            const parsed = JSON.parse(cleanedText);

            // CRITICAL FIX: Normalize confidence to 0-1 range
            // OpenAI sometimes returns 0-100 instead of 0-1
            // CRITICAL FIX: Normalize confidence to 0-100 range
            // OpenAI sometimes returns 0-1, sometimes 0-100
            let normalizedConfidence = parsed.confidence || 50;
            if (normalizedConfidence <= 1) {
                // Confidence is in decimal (0-1), convert to percentage
                normalizedConfidence = normalizedConfidence * 100;
                console.log(`⚠️  Converted confidence from ${parsed.confidence} to ${normalizedConfidence}%`);
            }
            normalizedConfidence = Math.max(0, Math.min(100, normalizedConfidence));

            // Validate and normalize the response
            const result: OpenAIVisionResult = {
                disease: parsed.disease || 'Unknown',
                confidence: normalizedConfidence,
                severity: this.normalizeSeverity(parsed.severity),
                reasoning: parsed.reasoning || 'No reasoning provided',
                symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms : []
            };

            // Log advanced analysis if available
            if (parsed.differential_diagnoses) {
                console.log('🔬 Differential diagnoses:', parsed.differential_diagnoses);
            }
            if (parsed.key_evidence) {
                console.log('🎯 Key diagnostic evidence:', parsed.key_evidence);
            }

            return result;
        } catch (error) {
            console.error('OpenAI Vision API error:', error);

            // Provide more helpful error message
            let errorMessage = 'Unknown error';
            if (error instanceof Error) {
                errorMessage = error.message;

                // Check for common API errors
                if (errorMessage.includes('API key')) {
                    errorMessage = 'Invalid API key. Please check your VITE_OPENAI_API_KEY in .env file.';
                } else if (errorMessage.includes('quota') || errorMessage.includes('429')) {
                    errorMessage = 'API quota exceeded. Please check your OpenAI usage limits.';
                } else if (errorMessage.includes('billing')) {
                    errorMessage = 'Billing issue. Please add payment method to your OpenAI account.';
                }
            }

            console.warn('⚠️  OpenAI Vision failed, will fall back to TFLite only');
            console.warn('   Error:', errorMessage);

            throw new Error(`Failed to analyze image with OpenAI: ${errorMessage}`);
        }
    }

    private normalizeSeverity(severity: string): 'low' | 'medium' | 'high' | 'critical' {
        const normalized = severity?.toLowerCase();
        if (['low', 'medium', 'high', 'critical'].includes(normalized)) {
            return normalized as 'low' | 'medium' | 'high' | 'critical';
        }
        return 'medium'; // default
    }

    // Estimate cost for transparency
    getEstimatedCost(): string {
        return '$0.00015 per image (gpt-4o-mini - cost-effective)';
    }
}

// Singleton instance
export const openaiVisionService = new OpenAIVisionService();
