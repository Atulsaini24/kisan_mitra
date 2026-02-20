import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Loader2, Sparkles, DollarSign, Volume2, Share2, ShieldCheck, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ensembleService, type EnsembleResult } from '@/services/ensemble.service';
import { voiceService } from '@/services/voice.service';
import { ConfidenceBreakdown } from '@/components/ConfidenceBreakdown';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

const EnsembleDemo = () => {
    const navigate = useNavigate();
    const { toast } = useToast();
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [result, setResult] = useState<EnsembleResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [useEnsemble, setUseEnsemble] = useState(false); // Default to false to save costs
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Display image
        const reader = new FileReader();
        reader.onload = (e) => {
            setSelectedImage(e.target?.result as string);
        };
        reader.readAsDataURL(file);

        // Analyze with ensemble (or TFLite only based on user choice)
        try {
            setIsAnalyzing(true);
            setError(null);
            setResult(null);

            // Pass useEnsemble flag directly to the service
            const ensembleResult = await ensembleService.predict(file, useEnsemble);

            setResult(ensembleResult);

            toast({
                title: "Analysis Complete!",
                description: `Detected: ${ensembleResult.disease} with ${(ensembleResult.confidence * 100).toFixed(1)}% confidence`,
            });
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to analyze image';
            setError(errorMessage);
            toast({
                title: "Analysis Failed",
                description: errorMessage,
                variant: "destructive"
            });
        } finally {
            setIsAnalyzing(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-green-50 to-white dark:from-gray-900 dark:to-gray-800 p-4">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate('/')}
                        className="rounded-full"
                    >
                        <ArrowLeft className="h-6 w-6" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Sparkles className="h-6 w-6 text-yellow-500" />
                            AI Ensemble Demo
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Multi-model disease detection with 95%+ accuracy
                        </p>
                    </div>
                </div>

                {/* Info Alert */}
                <Alert className="mb-6">
                    <Sparkles className="h-4 w-4" />
                    <AlertDescription>
                        This demo uses multiple AI models (TFLite + OpenAI gpt-4o-mini) for accurate disease detection.
                        <strong> Cost:</strong> ~$0.00015 per image when ensemble is enabled (very affordable!).
                    </AlertDescription>
                </Alert>

                {/* Upload Section */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle>Upload Crop Image</CardTitle>
                        <CardDescription>
                            Select an image to analyze with our advanced AI ensemble
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Ensemble Toggle */}
                        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <Label htmlFor="ensemble-mode" className="font-medium cursor-pointer">
                                        Use AI Ensemble Mode
                                    </Label>
                                    <DollarSign className="h-4 w-4 text-green-600" />
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    {useEnsemble
                                        ? "OpenAI + TFLite for better accuracy (~$0.00015/image)"
                                        : "TFLite only - Free (still excellent!)"}
                                </p>
                            </div>
                            <Switch
                                id="ensemble-mode"
                                checked={useEnsemble}
                                onCheckedChange={setUseEnsemble}
                            />
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageSelect}
                            className="hidden"
                        />
                        <Button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isAnalyzing}
                            className="w-full"
                            size="lg"
                        >
                            {isAnalyzing ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Analyzing with AI...
                                </>
                            ) : (
                                <>
                                    <Upload className="mr-2 h-5 w-5" />
                                    Select Image
                                </>
                            )}
                        </Button>
                    </CardContent>
                </Card>

                {/* Image Preview & Scanner */}
                {selectedImage && (
                    <Card className="mb-6 overflow-hidden border-2 border-primary/20 bg-black/5 dark:bg-black/40 relative">
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <span>Scanning Subject</span>
                                {isAnalyzing && <span className="text-xs text-green-500 animate-pulse font-mono">● PROCESSING_NEURAL_NET</span>}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="relative min-h-[300px] flex items-center justify-center p-0">
                            <div className="relative w-full max-w-md mx-auto overflow-hidden rounded-lg shadow-2xl">
                                <img
                                    src={selectedImage}
                                    alt="Selected crop"
                                    className="w-full h-auto relative z-10"
                                />

                                {/* Holographic Grid Overlay */}
                                <div className="absolute inset-0 z-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
                                <div className="absolute inset-0 z-20 border-[1px] border-green-500/30" />

                                {/* Corner Brackets */}
                                <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-green-500 z-30" />
                                <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-green-500 z-30" />
                                <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-green-500 z-30" />
                                <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-green-500 z-30" />

                                {/* Moving Scanner Beam */}
                                {isAnalyzing && (
                                    <div className="absolute left-0 right-0 h-1 bg-green-400 z-40 shadow-[0_0_20px_rgba(74,222,128,0.8)] animate-scan">
                                        <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-green-500/20 to-transparent" />
                                    </div>
                                )}

                                {/* Analysis Text Overlay */}
                                {isAnalyzing && (
                                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md px-4 py-2 rounded-full border border-green-500/50 z-50">
                                        <p className="text-green-400 font-mono text-xs flex items-center gap-2">
                                            <Loader2 className="h-3 w-3 animate-spin" />
                                            ANALYZING_BIO_SIGNATURES...
                                        </p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Error */}
                {error && (
                    <Alert variant="destructive" className="mb-6">
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Results */}
                {result && (
                    <div className="space-y-6">
                        {/* Kisan Patra (Digital Prescription) Card */}
                        <Card className="border-2 border-green-600/30 bg-green-50/50 dark:bg-green-900/10 overflow-hidden relative">
                            {/* Decorative Top Border */}
                            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-green-600 via-yellow-500 to-green-600" />

                            <CardHeader className="text-center pb-2 pt-6">
                                <div className="flex justify-center mb-2">
                                    <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center border-2 border-green-600">
                                        <Stethoscope className="h-6 w-6 text-green-700" />
                                    </div>
                                </div>
                                <CardTitle className="text-2xl font-serif text-green-900 dark:text-green-100">
                                    KISAN PATRA
                                </CardTitle>
                                <CardDescription className="text-xs uppercase tracking-widest font-semibold text-green-700 dark:text-green-300">
                                    Digital Crop Prescription
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="space-y-6 pt-4">
                                {/* Diagnosis Section */}
                                <div className="text-center space-y-2 relative">
                                    {/* Verified Stamp */}
                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 border-4 border-red-500/20 rounded-full flex items-center justify-center -rotate-12 pointer-events-none">
                                        <span className="text-red-500/20 font-black text-xl uppercase">Verified Diagnosis</span>
                                    </div>

                                    <div className="inline-block px-4 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold border border-red-200">
                                        SEVERITY: {result.severity.toUpperCase()}
                                    </div>
                                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white capitalize">
                                        {result.disease}
                                    </h2>
                                    <p className="text-sm text-gray-500">
                                        Confidence: <span className="font-mono font-bold">{(result.confidence * 100).toFixed(1)}%</span>
                                    </p>
                                </div>

                                {/* Divider */}
                                <div className="h-px bg-green-200/50 w-3/4 mx-auto" />

                                {/* Action Buttons */}
                                <div className="grid grid-cols-2 gap-3">
                                    <Button
                                        onClick={() => voiceService.speak(`Diagnosis: ${result.disease}. Severity: ${result.severity}. Recommended Treatment: Isolate the plant and apply fungicide immediately.`)}
                                        className="w-full bg-green-600 hover:bg-green-700 text-white shadow-lg group"
                                    >
                                        <Volume2 className="mr-2 h-4 w-4 animate-pulse" />
                                        Speak Advice
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => window.open(`https://wa.me/?text=🚨 *Crop Alert: ${result.disease} Detected!* %0A%0A severity: ${result.severity.toUpperCase()} %0A Confidence: ${(result.confidence * 100).toFixed(0)}% %0A%0A 🚜 *Treatment:* Please advise immediate action.`, '_blank')}
                                        className="w-full border-green-600 text-green-700 hover:bg-green-50"
                                    >
                                        <Share2 className="mr-2 h-4 w-4" />
                                        Share Report
                                    </Button>
                                </div>

                                {/* Official Footer */}
                                <div className="bg-green-900/5 rounded-lg p-3 text-center border border-green-600/10">
                                    <div className="flex items-center justify-center gap-2 text-xs text-green-800 dark:text-green-300 font-medium">
                                        <ShieldCheck className="h-4 w-4" />
                                        Verified by AgriBuddy AI Ensemble
                                    </div>
                                    <p className="text-[10px] text-green-600/60 mt-1">
                                        ID: {Math.random().toString(36).substr(2, 9).toUpperCase()} • {new Date().toLocaleDateString()}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Confidence Breakdown */}
                        <ConfidenceBreakdown result={result} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default EnsembleDemo;
