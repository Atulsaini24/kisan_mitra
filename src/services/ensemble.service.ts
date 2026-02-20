import { tfliteService, type TestResult } from './tflite.service';
import { openaiVisionService, type OpenAIVisionResult } from './openai-vision.service';

export interface EnsembleResult {
    // Final prediction
    disease: string;
    confidence: number;
    severity: 'low' | 'medium' | 'high' | 'critical';

    // Individual model results
    models: {
        tflite: TestResult | null;
        openai: OpenAIVisionResult | null;
    };

    // Consensus information
    consensus: 'high' | 'medium' | 'low';
    consensusReason: string;

    // Additional insights
    symptoms?: string[];
    reasoning?: string;
}

export class EnsembleService {
    private tfliteWeight: number;
    private geminiWeight: number;
    private ensembleEnabled: boolean;

    constructor() {
        this.tfliteWeight = parseFloat(import.meta.env.VITE_ENSEMBLE_TFLITE_WEIGHT || '0.6');
        this.geminiWeight = parseFloat(import.meta.env.VITE_ENSEMBLE_GEMINI_WEIGHT || '0.4');
        this.ensembleEnabled = import.meta.env.VITE_ENABLE_ENSEMBLE === 'true';
    }

    async predict(imageFile: File, forceEnsemble?: boolean): Promise<EnsembleResult> {
        // Determine if ensemble should be used
        // Priority: forceEnsemble parameter > environment variable
        const shouldUseEnsemble = forceEnsemble !== undefined ? forceEnsemble : this.ensembleEnabled;

        // Check for slow connection (Network Information API)
        const connection = (navigator as any).connection;
        const isSlowConnection = connection && (connection.saveData || connection.effectiveType === 'slow-2g' || connection.effectiveType === '2g');

        // If ensemble is disabled or OpenAI is not available or Device is Offline, use TFLite only
        if (!shouldUseEnsemble || !openaiVisionService.isEnabled() || !navigator.onLine || isSlowConnection) {
            console.log(`🔧 Using TFLite only. Reasons: Ensemble=${shouldUseEnsemble}, OpenAI=${openaiVisionService.isEnabled()}, Online=${navigator.onLine}, Slow=${isSlowConnection}`);
            const tfliteResults = await tfliteService.predictAllStrategies(imageFile);
            return this.createSingleModelResult(tfliteResults[0], 'tflite');
        }

        console.log('🚀 Using ensemble mode (TFLite + OpenAI GPT-4o)');
        try {
            // Convert image to base64 for OpenAI
            const imageBase64 = await this.fileToBase64(imageFile);

            // Run both models in parallel for speed
            const [tfliteResult, openaiResult] = await Promise.allSettled([
                tfliteService.predictAllStrategies(imageFile),
                // Wait for TFLite first to use as context
                (async () => {
                    const tfliteTemp = await tfliteService.predictAllStrategies(imageFile);
                    return openaiVisionService.analyzeCropImage(imageBase64, tfliteTemp[0].disease.name);
                })()
            ]);

            const tflite = tfliteResult.status === 'fulfilled' ? tfliteResult.value[0] : null;
            const openai = openaiResult.status === 'fulfilled' ? openaiResult.value : null;

            // If both failed, throw error
            if (!tflite && !openai) {
                throw new Error('Both AI models failed to analyze the image');
            }

            // If only one succeeded, use that one
            if (!tflite && openai) {
                return this.createSingleModelResult(openai, 'openai');
            }
            if (tflite && !openai) {
                return this.createSingleModelResult(tflite, 'tflite');
            }

            // Both succeeded - combine predictions
            return this.combineResults(tflite!, openai!);
        } catch (error) {
            console.error('Ensemble prediction error:', error);
            // Fallback to TFLite only
            const tfliteResults = await tfliteService.predictAllStrategies(imageFile);
            return this.createSingleModelResult(tfliteResults[0], 'tflite');
        }
    }

    private combineResults(tflite: TestResult, openai: OpenAIVisionResult): EnsembleResult {
        // Normalize disease names for comparison
        const tfliteDisease = this.normalizeDiseaseName(tflite.disease.name);
        const openaiDisease = this.normalizeDiseaseName(openai.disease);

        // Check if models agree
        const modelsAgree = tfliteDisease === openaiDisease;

        let finalDisease: string;
        let finalConfidence: number;
        let finalSeverity: 'low' | 'medium' | 'high' | 'critical';
        let consensus: 'high' | 'medium' | 'low';
        let consensusReason: string;

        if (modelsAgree) {
            // Models agree - use weighted average of confidence
            finalDisease = tflite.disease.name; // Use TFLite's formatting
            finalConfidence = (tflite.disease.confidence * this.tfliteWeight) + (openai.confidence * this.geminiWeight);
            finalSeverity = this.combineSeverity(tflite.disease.severity, openai.severity);
            consensus = 'high';
            consensusReason = 'Both AI models detected the same disease';
        } else {
            // Models disagree - use the one with higher confidence
            if (tflite.disease.confidence >= openai.confidence) {
                finalDisease = tflite.disease.name;
                finalConfidence = tflite.disease.confidence * 0.8; // Reduce confidence due to disagreement
                finalSeverity = tflite.disease.severity;
                consensus = 'low';
                consensusReason = `⚠️ Models DISAGREE: TFLite detected "${tflite.disease.name}" (${(tflite.disease.confidence * 100).toFixed(0)}%) but OpenAI detected "${openai.disease}" (${(openai.confidence * 100).toFixed(0)}%). Using TFLite result but with reduced confidence. Manual verification recommended.`;
            } else {
                finalDisease = openai.disease;
                finalConfidence = openai.confidence * 0.8;
                finalSeverity = openai.severity;
                consensus = 'low';
                consensusReason = `⚠️ Models DISAGREE: OpenAI detected "${openai.disease}" (${(openai.confidence * 100).toFixed(0)}%) but TFLite detected "${tflite.disease.name}" (${(tflite.disease.confidence * 100).toFixed(0)}%). Using OpenAI result but with reduced confidence. Check AI reasoning below.`;
            }
        }

        // If confidences are similar but diseases differ, mark as medium consensus
        if (!modelsAgree && Math.abs(tflite.disease.confidence - openai.confidence) < 0.15) {
            consensus = 'medium';
            consensusReason = 'Models detected different diseases with similar confidence. Manual verification recommended.';
        }

        return {
            disease: finalDisease,
            confidence: Math.min(finalConfidence, 1.0), // Cap at 1.0
            severity: finalSeverity,
            models: {
                tflite,
                openai
            },
            consensus,
            consensusReason,
            symptoms: openai.symptoms,
            reasoning: openai.reasoning
        };
    }

    private createSingleModelResult(result: TestResult | OpenAIVisionResult, source: 'tflite' | 'openai' = 'tflite'): EnsembleResult {
        if (source === 'openai') {
            const openai = result as OpenAIVisionResult;
            return {
                disease: openai.disease,
                confidence: openai.confidence,
                severity: openai.severity,
                models: {
                    tflite: null,
                    openai
                },
                consensus: 'medium',
                consensusReason: 'Only OpenAI Vision model was used',
                symptoms: openai.symptoms,
                reasoning: openai.reasoning
            };
        } else {
            const tflite = result as TestResult;
            return {
                disease: tflite.disease.name,
                confidence: tflite.disease.confidence,
                severity: tflite.disease.severity,
                models: {
                    tflite,
                    openai: null
                },
                consensus: 'medium',
                consensusReason: 'Only TFLite model was used'
            };
        }
    }

    private normalizeDiseaseName(name: string): string {
        return name.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    }

    private combineSeverity(
        severity1: 'low' | 'medium' | 'high' | 'critical',
        severity2: 'low' | 'medium' | 'high' | 'critical'
    ): 'low' | 'medium' | 'high' | 'critical' {
        const severityMap = { low: 1, medium: 2, high: 3, critical: 4 };
        const avg = (severityMap[severity1] + severityMap[severity2]) / 2;

        if (avg <= 1.5) return 'low';
        if (avg <= 2.5) return 'medium';
        if (avg <= 3.5) return 'high';
        return 'critical';
    }

    private async fileToBase64(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
}

// Singleton instance
export const ensembleService = new EnsembleService();
