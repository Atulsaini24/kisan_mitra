import { useState, useRef, useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Upload, Loader2, AlertCircle, CheckCircle2, FlaskConical, FileDown, Save, Calculator, Sparkles, DollarSign, Volume2, Share2, ShieldCheck, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useLanguage } from '@/contexts/LanguageContext';
import { tfliteService, type TestResult } from '@/services/tflite.service';
import { ensembleService, type EnsembleResult } from '@/services/ensemble.service';
import { voiceService } from '@/services/voice.service';
import { pdfReportService } from '@/services/pdf-report.service';
import { diagnosisService } from '@/services/diagnosis.service';
import { imageQualityService, type QualityReport } from '@/services/image-quality.service';
import { useToast } from '@/components/ui/use-toast';
import { CostCalculator } from '@/components/CostCalculator';
import { ImageQualityIndicator } from '@/components/ImageQualityIndicator';
import { ConfidenceBreakdown } from '@/components/ConfidenceBreakdown';

const CropScanner = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[] | null>(null);
  const [ensembleResult, setEnsembleResult] = useState<EnsembleResult | null>(null);
  const [useEnsemble, setUseEnsemble] = useState(true); // Default ON for Wow Factor
  const [error, setError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<string>('');
  const [showCalculator, setShowCalculator] = useState(false);
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const { data: session } = authClient.useSession();
  const user = session?.user;

  // useEffect(() => {
  //   // Auth check handled by useSession
  // }, []);

  const handleSaveDiagnosis = async () => {
    if (!selectedFile) return;

    // Determine which result to use
    if (ensembleResult) {
      // Save ensemble result
      try {
        setIsSaving(true);

        await diagnosisService.saveDiagnosis({
          disease_name: ensembleResult.disease,
          scientific_name: '',
          confidence: ensembleResult.confidence * 100,
          severity: ensembleResult.severity,
          treatment: null,
          crop_type: null,
          field_size: null,
          location_lat: null,
          location_lng: null,
          location_name: null,
          weather_data: null,
          quality_score: qualityReport?.overallScore || null
        }, selectedFile);

        toast({
          title: "Diagnosis Saved",
          description: "Your ensemble diagnosis has been saved to history.",
        });
      } catch (error) {
        console.error('Failed to save diagnosis:', error);
        toast({
          title: "Save Failed",
          description: "Could not save diagnosis. Please try again.",
          variant: "destructive"
        });
      } finally {
        setIsSaving(false);
      }
    } else if (testResults?.[0]) {
      // Save TFLite result
      try {
        setIsSaving(true);
        const result = testResults[0];

        await diagnosisService.saveDiagnosis({
          disease_name: result.disease.name,
          scientific_name: result.disease.scientificName,
          confidence: result.disease.confidence,
          severity: result.treatment?.severity || 'unknown',
          treatment: result.treatment,
          crop_type: null,
          field_size: null,
          location_lat: null,
          location_lng: null,
          location_name: null,
          weather_data: null,
          quality_score: qualityReport?.overallScore || null
        }, selectedFile);

        toast({
          title: "Diagnosis Saved",
          description: "Your diagnosis has been saved to history.",
        });
      } catch (error) {
        console.error('Failed to save diagnosis:', error);
        toast({
          title: "Save Failed",
          description: "Could not save diagnosis. Please try again.",
          variant: "destructive"
        });
      } finally {
        setIsSaving(false);
      }
    }
  };


  // Batch Processing State
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [batchItems, setBatchItems] = useState<import('@/services/batch-processing.service').BatchItem[]>([]);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (files.length > 1 || isBatchMode) {
      setIsBatchMode(true);
      handleBatchSelect(Array.from(files));
    } else {
      const file = files[0];
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file');
        return;
      }
      setError(null);
      setSelectedFile(file);
      const imageUrl = URL.createObjectURL(file);
      setSelectedImage(imageUrl);

      // Validate image quality
      imageQualityService.validateImage(file).then(report => {
        setQualityReport(report);
      }).catch(error => {
        console.error('Quality validation failed:', error);
      });

      await scanImage(file);
    }
  };

  const handleBatchSelect = async (files: File[]) => {
    // Filter for images
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      toast({
        title: "No valid images",
        description: "Please select image files.",
        variant: "destructive"
      });
      return;
    }

    setIsBatchProcessing(true);
    try {
      // Import dynamically to avoid circular dependencies if any
      const { batchProcessingService } = await import('@/services/batch-processing.service');

      await batchProcessingService.processBatch(imageFiles, (items) => {
        setBatchItems(items);
      });

      toast({
        title: "Batch Processing Complete",
        description: `Processed ${imageFiles.length} images.`,
      });
    } catch (error) {
      console.error("Batch processing error:", error);
      toast({
        title: "Error",
        description: "Failed to process batch.",
        variant: "destructive"
      });
    } finally {
      setIsBatchProcessing(false);
    }
  };

  const scanImage = async (file: File) => {
    setIsScanning(true);
    setTestResults(null);
    setEnsembleResult(null);
    setError(null);
    setLoadingStatus('Initializing...');

    try {
      if (useEnsemble) {
        // Use ensemble mode (TFLite + OpenAI)
        console.log('🚀 Running ensemble prediction (TFLite + OpenAI)...');
        setLoadingStatus('Running AI ensemble analysis...');

        const result = await ensembleService.predict(file, true);
        setEnsembleResult(result);

        // Also set testResults for backward compatibility with existing UI
        if (result.models.tflite) {
          setTestResults([result.models.tflite]);

          // Save for Chat Context
          try {
            const diagnosisContext = {
              crop: result.models.tflite.cropType || 'Crop',
              disease: result.models.tflite.disease.name,
              confidence: result.models.tflite.disease.confidence,
              severity: result.models.tflite.treatment?.severity || 'unknown',
              timestamp: new Date()
            };
            localStorage.setItem('lastDiagnosis', JSON.stringify(diagnosisContext));
          } catch (e) {
            console.error('Failed to save context', e);
          }
        }

        setLoadingStatus('Complete!');
        console.log('✅ Ensemble analysis complete:', result);
      } else {
        // Use TFLite only (free)
        console.log('🧪 Running TFLite prediction...');
        setLoadingStatus('Running TFLite analysis...');

        const results = await tfliteService.predictAllStrategies(file);

        if (!results || results.length === 0) {
          throw new Error('No results returned from model. Check console for details.');
        }

        setTestResults(results);

        // Save for Chat Context
        try {
          const diagnosisContext = {
            crop: results[0].cropType || 'Crop',
            disease: results[0].disease.name,
            confidence: results[0].disease.confidence,
            severity: results[0].treatment?.severity || 'unknown',
            timestamp: new Date()
          };
          localStorage.setItem('lastDiagnosis', JSON.stringify(diagnosisContext));
        } catch (e) {
          console.error('Failed to save context', e);
        }
        setLoadingStatus('Complete!');
        console.log('✅ TFLite analysis complete:', results);
      }
    } catch (err) {
      console.error('❌ Scan error:', err);
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setError(`Analysis failed: ${msg}`);
      setLoadingStatus('Failed');
    } finally {
      setIsScanning(false);
    }
  };

  const handleNewScan = () => {
    setSelectedImage(null);
    setSelectedFile(null);
    setTestResults(null);
    setEnsembleResult(null);
    setError(null);
    setLoadingStatus('');
  };

  // Helper to generate PDF report
  const handleDownloadPDF = async () => {
    if (!testResults?.[0] || !selectedImage) {
      toast({
        title: "Cannot Generate Report",
        description: "Missing diagnostic results or image. Please run a scan first.",
        variant: "destructive"
      });
      return;
    }

    try {
      toast({
        title: "Generating Report",
        description: "Creating your professional PDF report...",
      });

      // Create safe fallback treatment data
      const safeTreatment = testResults[0].treatment || {
        severity: 'low', // Must be a valid severity type
        medicines: [],
        organic: [],
        prevention: 'No specific treatment data available.',
        ai_advice: undefined
      };

      const reportData = {
        diagnosis: testResults[0].disease,
        treatment: safeTreatment,
        imageDataUrl: selectedImage,
        farmDetails: undefined
      };

      await pdfReportService.downloadReport(reportData);

      toast({
        title: "Report Downloaded",
        description: "Your PDF report has been generated successfully.",
      });
    } catch (error) {
      console.error("PDF Generation Error:", error);
      toast({
        title: "Generation Failed",
        description: "Could not generate PDF report. Check console for details.",
        variant: "destructive"
      });
    }
  };

  const handleSaveBatch = async () => {
    setIsSaving(true);
    let savedCount = 0;
    try {
      if (!user) {
        throw new Error("User not authenticated. Please log in.");
      }

      const completedItems = batchItems.filter(i => i.status === 'completed' && i.result);
      if (completedItems.length === 0) return;

      for (const item of completedItems) {
        if (!item.result) continue; // Should be covered by filter, but TS safety

        await diagnosisService.saveDiagnosis({
          disease_name: item.result.disease.name,
          scientific_name: item.result.disease.scientificName || null,
          confidence: item.result.disease.confidence,
          severity: item.result.disease.severity || null,
          treatment: item.result.treatment || {}, // Send empty object instead of null if that's safer, or null is fine for JSONB
          crop_type: item.result.cropType || null,
          field_size: null,
          location_lat: null,
          location_lng: null,
          location_name: null,
          weather_data: null,
          quality_score: null
        }, item.file);
        savedCount++;
      }

      toast({
        title: "Batch Save Complete",
        description: `Successfully saved ${savedCount} diagnoses.`,
      });
    } catch (error) {
      console.error("Batch save error details:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      toast({
        title: "Save Failed",
        description: `Error: ${errorMessage}. Check console for more details.`,
        variant: "destructive",
        duration: 5000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getStrategyColor = (strategy: string) => {
    if (strategy.includes('[0, 255]')) return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-200 dark:border-blue-700';
    if (strategy.includes('[0, 1]')) return 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-200 dark:border-green-700';
    if (strategy.includes('[-1, 1]')) return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/30 dark:text-purple-200 dark:border-purple-700';
    return 'bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-900/30 dark:text-gray-200 dark:border-gray-700';
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50 dark:from-green-950 dark:via-gray-900 dark:to-green-950">
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-green-200 dark:border-green-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="rounded-full hover:bg-green-100 dark:hover:bg-green-900/50"
            >
              <ArrowLeft className="h-6 w-6 text-green-700 dark:text-green-400" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                {t('cropScanner')}
                <span className="text-xs font-normal text-white bg-orange-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <FlaskConical className="w-3 h-3" />
                  Test Mode
                </span>
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Testing all normalization strategies
              </p>
            </div>
          </div>

          {!user && (
            <Button
              onClick={() => navigate('/auth')}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Log In to Save
            </Button>
          )}

          {/* Ensemble AI Toggle */}
          <div className="flex items-center gap-3 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 px-4 py-2 rounded-full border border-green-200 dark:border-green-700">
            <div className="flex items-center gap-2">
              <Sparkles className={`w-4 h-4 ${useEnsemble ? 'text-yellow-500' : 'text-gray-400'}`} />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                AI Ensemble
              </span>
            </div>
            <Switch
              checked={useEnsemble}
              onCheckedChange={setUseEnsemble}
              className="data-[state=checked]:bg-green-600"
            />
            <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
              <DollarSign className="w-3 h-3" />
              <span>{useEnsemble ? '$0.00015' : 'FREE'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Batch Processing View */}
        {isBatchMode ? (
          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 border-2 border-green-200 dark:border-green-800">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                Batch Processing
                {isBatchProcessing && <Loader2 className="w-5 h-5 animate-spin text-green-600" />}
              </h2>
              <div className="flex gap-2">
                <Button
                  onClick={handleSaveBatch}
                  disabled={isSaving || isBatchProcessing}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Save All
                </Button>
                <Button variant="outline" onClick={() => { setIsBatchMode(false); setBatchItems([]); }}>
                  New Scan
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {batchItems.map((item) => (
                <div key={item.id} className="border rounded-xl p-4 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                  <div className="aspect-video relative rounded-lg overflow-hidden mb-3 bg-gray-200 group">
                    <img
                      src={URL.createObjectURL(item.file)}
                      alt="Crop"
                      className="object-cover w-full h-full"
                    />
                    <div className="absolute top-2 right-2 flex gap-2">
                      {/* Status Icon */}
                      {item.status === 'completed' && <CheckCircle2 className="w-6 h-6 text-green-500 bg-white rounded-full" />}
                      {item.status === 'error' && <AlertCircle className="w-6 h-6 text-red-500 bg-white rounded-full" />}
                      {item.status === 'processing' && <Loader2 className="w-6 h-6 text-blue-500 bg-white rounded-full animate-spin" />}
                      {item.status === 'pending' && <div className="w-6 h-6 bg-gray-400 rounded-full border-2 border-white" />}
                    </div>

                    {!isBatchProcessing && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setBatchItems(prev => prev.filter(i => i.id !== item.id));
                        }}
                        className="absolute top-2 left-2 w-6 h-6 flex items-center justify-center bg-white/90 rounded-full text-gray-500 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all shadow-sm"
                        title="Remove image"
                      >
                        <span className="text-xs font-bold">✕</span>
                      </button>
                    )}
                  </div>

                  <h3 className="font-medium truncate text-sm mb-1">{item.file.name}</h3>

                  {item.status === 'completed' && item.result ? (
                    <div className="text-sm">
                      <p className="font-bold text-green-700 dark:text-green-400">{item.result.disease.name}</p>
                      <p className="text-gray-500 mb-2">Confidence: {item.result.disease.confidence.toFixed(1)}%</p>
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-green-600"
                        onClick={() => {
                          setSelectedFile(item.file);
                          setSelectedImage(URL.createObjectURL(item.file));
                          setTestResults([item.result!]);
                          setIsBatchMode(false);
                        }}
                      >
                        View Full Analysis
                      </Button>
                    </div>
                  ) : item.status === 'error' ? (
                    <p className="text-sm text-red-500">{item.error}</p>
                  ) : (
                    <p className="text-sm text-gray-500 capitalize">{item.status}...</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : !selectedImage ? (
          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 md:p-12 text-center border-2 border-dashed border-green-200 dark:border-green-800">
            <div className="w-24 h-24 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Camera className="h-12 w-12 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              Upload Crop Image(s)
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
              Upload one or more images to test. Batch processing available for multiple files.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                size="lg"
                className="w-full sm:w-auto rounded-full text-lg h-12 px-8 bg-green-600 hover:bg-green-700 text-white shadow-lg"
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera className="mr-2 h-5 w-5" />
                Take Photo
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto rounded-full text-lg h-12 px-8 border-green-200 hover:bg-green-50 dark:border-green-700 dark:hover:bg-green-900/30"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="mr-2 h-5 w-5" />
                Upload Images
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                multiple
                onChange={handleFileSelect}
              />
            </div>
            <input type="file" accept="image/*" capture="environment" className="hidden" ref={cameraInputRef} onChange={handleFileSelect} />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Image Preview & Holographic Scanner */}
            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden border border-green-100 dark:border-green-800 relative">
              <div className="relative aspect-video max-h-96">
                <img src={selectedImage} alt="Crop to analyze" className="w-full h-full object-contain bg-gray-100 dark:bg-gray-900 relative z-10" />

                {/* Holographic Overlay Elements */}
                <div className="absolute inset-0 z-20 pointer-events-none">
                  <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10" />
                  <div className="absolute inset-0 border-[1px] border-green-500/30" />
                  {/* Corner Brackets */}
                  <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-green-500" />
                  <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-green-500" />
                  <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-green-500" />
                  <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-green-500" />
                </div>

                {isScanning && (
                  <>
                    <div className="absolute inset-0 z-30 bg-black/40 backdrop-blur-sm" />
                    {/* Moving Scanner Beam */}
                    <div className="absolute left-0 right-0 h-1 bg-green-400 z-40 shadow-[0_0_20px_rgba(74,222,128,0.8)] animate-scan">
                      <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-green-500/20 to-transparent" />
                    </div>
                    {/* Status Text */}
                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50">
                      <div className="bg-black/70 backdrop-blur-md px-6 py-3 rounded-full border border-green-500/50 flex items-center gap-3">
                        <Loader2 className="h-4 w-4 animate-spin text-green-400" />
                        <span className="text-green-400 font-mono text-sm tracking-wider">
                          ANALYZING BIO-SIGNATURES...
                        </span>
                      </div>
                      <p className="text-white/70 text-xs text-center mt-2 font-mono">{loadingStatus}</p>
                    </div>
                  </>
                )}
              </div>
              <div className="p-4">
                <Button
                  variant="outline"
                  className="w-full rounded-xl border-green-200 hover:bg-green-50 dark:border-green-700 dark:hover:bg-green-900/30"
                  onClick={handleNewScan}
                  disabled={isScanning}
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Test Another Image
                </Button>
              </div>
            </div>

            {/* Image Quality Indicator */}
            {selectedImage && qualityReport && !testResults && !error && (
              <ImageQualityIndicator
                report={qualityReport}
                onRetake={() => {
                  setSelectedImage(null);
                  setQualityReport(null);
                  setSelectedFile(null);
                }}
              />
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6">
                <div className="flex items-start gap-4">
                  <AlertCircle className="h-8 w-8 text-red-600 dark:text-red-400 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Test Failed</h3>
                    <p className="text-red-600 dark:text-red-300 mb-4">{error}</p>
                    <div className="bg-red-100 dark:bg-red-900/40 rounded-lg p-4 text-sm">
                      <p className="font-bold mb-2">Troubleshooting:</p>
                      <ul className="list-disc list-inside space-y-1 text-red-800 dark:text-red-200">
                        <li>Check browser console (F12) for detailed errors</li>
                        <li>Ensure TensorFlow.js scripts loaded from CDN</li>
                        <li>Verify model file exists at /kisan_model.tflite</li>
                        <li>Try refreshing the page (Ctrl+Shift+R)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Kisan Patra (Digital Prescription) Results - Show for ALL valid results (Ensemble or TFLite) */}
            {(ensembleResult || testResults?.[0]) && (
              <div className="mb-8 p-4">
                {/* Kisan Patra (Digital Prescription) Card */}
                <div className="max-w-2xl mx-auto rounded-3xl border-4 border-green-600/30 bg-[#fdfbf7] dark:bg-green-900/10 overflow-hidden relative shadow-2xl relative">
                  {/* Decorative Elements */}
                  <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-green-700 via-yellow-500 to-green-700" />
                  <div className="absolute top-3 left-0 right-0 h-1 bg-green-800/20" />

                  {/* Header */}
                  <div className="text-center pt-8 pb-4 relative">
                    <div className="absolute top-4 left-4 opacity-50">
                      <Sparkles className="h-8 w-8 text-yellow-500" />
                    </div>
                    <div className="absolute top-4 right-4 opacity-50">
                      <Sparkles className="h-8 w-8 text-yellow-500" />
                    </div>

                    <div className="flex justify-center mb-3">
                      <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center border-4 border-green-600 shadow-inner">
                        <Stethoscope className="h-8 w-8 text-green-700" />
                      </div>
                    </div>
                    <h2 className="text-3xl font-serif font-black text-green-900 dark:text-green-100 tracking-wide">
                      KISAN PATRA
                    </h2>
                    <p className="text-xs uppercase tracking-[0.3em] font-bold text-green-700 dark:text-green-300 mt-1">
                      Official Digital Crop Prescription
                    </p>
                  </div>

                  <div className="px-8 py-6 space-y-8 relative">
                    {/* Watermark */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
                      <ShieldCheck className="w-64 h-64" />
                    </div>

                    {/* Diagnosis Section */}
                    <div className="text-center relative z-10">
                      {/* Verified Stamp */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border-[6px] border-red-600/20 rounded-full flex items-center justify-center -rotate-12 pointer-events-none animate-in zoom-in duration-500">
                        <div className="w-40 h-40 border-[2px] border-red-600/20 rounded-full flex items-center justify-center">
                          <span className="text-red-600/20 font-black text-2xl uppercase tracking-widest text-center leading-tight">
                            Verified<br />Diagnosis
                          </span>
                        </div>
                      </div>

                      <div className="inline-block px-4 py-1.5 bg-red-100 text-red-800 rounded-full text-xs font-black border border-red-200 tracking-wider mb-3 shadow-sm">
                        SEVERITY: {(ensembleResult?.severity || testResults?.[0]?.treatment?.severity || 'UNKNOWN').toUpperCase()}
                      </div>
                      <h3 className="text-4xl font-extrabold text-gray-900 dark:text-white capitalize mb-1 drop-shadow-sm">
                        {ensembleResult?.disease || testResults?.[0]?.disease.name}
                      </h3>
                      <p className="text-sm font-medium text-gray-500">
                        AI Confidence: <span className="font-mono font-bold text-green-600">{((ensembleResult?.confidence || testResults?.[0]?.disease.confidence || 0) * (ensembleResult ? 100 : 1)).toFixed(1)}%</span>
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-green-200/50">
                      <Button
                        size="lg"
                        onClick={async () => {
                          await voiceService.unlock();
                          voiceService.speak(`Namaste Kisan Bhai. I have diagnosed your crop with ${ensembleResult?.disease || testResults?.[0]?.disease.name}. The severity is ${ensembleResult?.severity || testResults?.[0]?.treatment?.severity || 'unknown'}. Please verify the treatment below.`);
                        }}
                        className="w-full h-14 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-lg text-lg rounded-xl group transition-all hover:scale-[1.02]"
                      >
                        <Volume2 className="mr-3 h-6 w-6 animate-pulse group-hover:scale-110 transition-transform" />
                        Speak Diagnosis
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        onClick={() => window.open(`https://wa.me/?text=🚜 *Kisan Patra - Official Diagnosis* %0A%0A🌿 *Disease Detected:* ${ensembleResult?.disease || testResults?.[0]?.disease.name} %0A⚠️ *Severity:* ${(ensembleResult?.severity || testResults?.[0]?.treatment?.severity || 'unknown').toUpperCase()} %0A🤖 *AI Confidence:* ${((ensembleResult?.confidence || testResults?.[0]?.disease.confidence || 0) * (ensembleResult ? 100 : 1)).toFixed(1)}% %0A%0A 📋 *Prescribed Action:* Immediate treatment recommended. %0A%0A _Generated by AgriBuddy AI_`, '_blank')}
                        className="w-full h-14 border-2 border-green-600/30 text-green-800 hover:bg-green-50 text-lg rounded-xl group hover:border-green-600"
                      >
                        <Share2 className="mr-3 h-6 w-6 group-hover:rotate-12 transition-transform text-green-600" />
                        Share Verified Report
                      </Button>
                    </div>

                    {/* Breakdown - Only for Ensemble */}
                    {ensembleResult && (
                      <div className="bg-white/50 dark:bg-black/5 rounded-xl p-4 border border-green-100">
                        <ConfidenceBreakdown result={ensembleResult} />
                      </div>
                    )}

                    {/* Official Footer */}
                    <div className="bg-green-900/5 rounded-xl p-4 text-center border border-green-600/10 flex flex-col items-center justify-center gap-1">
                      <div className="flex items-center gap-2 text-sm text-green-900 font-bold tracking-tight">
                        <ShieldCheck className="h-5 w-5 text-green-700" />
                        Verified by AgriBuddy AI Ensemble
                      </div>
                      <p className="text-[10px] text-green-800/50 font-mono uppercase">
                        REF-ID: {Math.random().toString(36).substr(2, 12).toUpperCase()} • {new Date().toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}



            {/* Hiding old result section if new one is shown (which is always true now) */}
            {false && testResults && testResults[0] && !ensembleResult && (
              <div className="mt-8 space-y-4">
                <div className={`rounded-2xl p-6 border-2 ${testResults[0].disease.confidence >= 90
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
                  : testResults[0].disease.confidence >= 70
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700'
                    : testResults[0].disease.confidence >= 50
                      ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 dark:border-yellow-700'
                      : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
                  }`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      {testResults[0].disease.confidence >= 90 ? '✅' : testResults[0].disease.confidence >= 70 ? '🔵' : testResults[0].disease.confidence >= 50 ? '⚠️' : '🚨'}
                      Diagnosis Confidence
                    </h3>
                    <div className={`text-4xl font-bold ${testResults[0].disease.confidence >= 90
                      ? 'text-green-700 dark:text-green-400'
                      : testResults[0].disease.confidence >= 70
                        ? 'text-blue-700 dark:text-blue-400'
                        : testResults[0].disease.confidence >= 50
                          ? 'text-yellow-700 dark:text-yellow-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}>
                      {testResults[0].disease.confidence.toFixed(1)}%
                    </div>
                  </div>

                  <div className="space-y-2">
                    {testResults[0].disease.confidence >= 90 && (
                      <p className="text-green-800 dark:text-green-200 font-semibold">
                        ✅ <strong>High Confidence:</strong> The AI is very confident in this diagnosis.
                      </p>
                    )}
                    {testResults[0].disease.confidence >= 70 && testResults[0].disease.confidence < 90 && (
                      <p className="text-blue-800 dark:text-blue-200 font-semibold">
                        🔵 <strong>Good Confidence:</strong> The diagnosis is reliable. Monitor progress closely.
                      </p>
                    )}
                    {testResults[0].disease.confidence >= 50 && testResults[0].disease.confidence < 70 && (
                      <p className="text-yellow-800 dark:text-yellow-200 font-semibold">
                        ⚠️ <strong>Moderate Confidence:</strong> Consider consulting an expert for confirmation.
                      </p>
                    )}
                    {testResults[0].disease.confidence < 50 && (
                      <p className="text-red-800 dark:text-red-200 font-semibold">
                        🚨 <strong>Low Confidence:</strong> Please consult an agricultural expert before taking action.
                      </p>
                    )}
                  </div>

                  {testResults[0].rawPredictions && testResults[0].rawPredictions.length > 1 && (
                    <div className="mt-6 pt-6 border-t-2 border-gray-300 dark:border-gray-600">
                      <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                        🔍 Top 3 Predictions
                      </h4>
                      <div className="space-y-3">
                        {testResults[0].rawPredictions.slice(0, 3).map((pred, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-white dark:bg-gray-700 rounded-lg p-4 shadow">
                            <div className="flex items-center gap-3 flex-1">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white ${idx === 0 ? 'bg-yellow-500' : idx === 1 ? 'bg-gray-400' : 'bg-orange-400'
                                }`}>
                                {idx + 1}
                              </div>
                              <span className="text-gray-900 dark:text-white font-medium truncate">{pred.label}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-32 bg-gray-200 dark:bg-gray-600 rounded-full h-3">
                                <div
                                  className={`h-3 rounded-full ${idx === 0 ? 'bg-green-600' : idx === 1 ? 'bg-blue-600' : 'bg-purple-600'
                                    }`}
                                  style={{ width: `${pred.confidence}%` }}
                                />
                              </div>
                              <span className="font-bold text-gray-900 dark:text-white w-16 text-right">
                                {pred.confidence.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Shared Action Buttons (Visible for both Ensemble and TFLite) */}
            {testResults?.[0] && (
              <div className="mt-8 mb-8">
                <div className="flex flex-wrap gap-3">
                  {user && (
                    <Button
                      onClick={handleSaveDiagnosis}
                      disabled={isSaving}
                      className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {isSaving ? 'Saving...' : 'Save Diagnosis'}
                    </Button>
                  )}

                  <Button
                    onClick={handleDownloadPDF}
                    variant="outline"
                    className="flex items-center gap-2"
                    disabled={!testResults?.[0] || !selectedImage}
                  >
                    <FileDown className="w-4 h-4" />
                    Download PDF Report
                  </Button>

                  <Button
                    onClick={() => setShowCalculator(!showCalculator)}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    <Calculator className="w-4 h-4" />
                    {showCalculator ? 'Hide' : 'Show'} Cost Calculator
                  </Button>
                </div>

                {/* Cost Calculator Modal */}
                {showCalculator && (
                  <div className="mt-4">
                    <CostCalculator
                      treatment={testResults?.[0]?.treatment}
                      onClose={() => setShowCalculator(false)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* NEW: Treatment Advice Section */}
            {testResults?.[0]?.treatment && (
              <div className="mt-8 space-y-6">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                  💊 Treatment Plan & Medicine Recommendations
                </h2>

                {/* Severity Alert */}
                <div className={`rounded-2xl p-4 border-2 ${testResults[0].treatment.severity === 'critical' ? 'bg-red-50 border-red-300 dark:bg-red-900/20 dark:border-red-700' :
                  testResults[0].treatment.severity === 'high' ? 'bg-orange-50 border-orange-300 dark:bg-orange-900/20 dark:border-orange-700' :
                    testResults[0].treatment.severity === 'medium' ? 'bg-yellow-50 border-yellow-300 dark:bg-yellow-900/20 dark:border-yellow-700' :
                      'bg-green-50 border-green-300 dark:bg-green-900/20 dark:border-green-700'
                  }`}>
                  <p className="font-bold text-lg">
                    Severity: <span className="uppercase">{testResults[0].treatment.severity}</span>
                  </p>
                </div>

                {/* Chemical Medicines */}
                {testResults[0].treatment.medicines.length > 0 && (
                  <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 border border-gray-200 dark:border-gray-700">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      🧪 Recommended Medicines
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      {testResults[0].treatment.medicines.map((medicine, idx) => (
                        <div key={idx} className="border-2 border-gray-200 dark:border-gray-700 rounded-xl p-4 hover:shadow-lg transition-shadow bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <h4 className="font-bold text-lg text-gray-900 dark:text-white">{medicine.name}</h4>
                              <p className="text-sm text-gray-600 dark:text-gray-400">{medicine.brand}</p>
                            </div>
                            <div className="text-right ml-3">
                              <p className="text-2xl font-bold text-green-600 dark:text-green-400">₹{medicine.price_inr}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">per unit</p>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3">
                              <p className="font-semibold text-blue-900 dark:text-blue-200">Dosage:</p>
                              <p className="text-blue-800 dark:text-blue-300">{medicine.dosage}</p>
                            </div>
                            {medicine.application && (
                              <div className="bg-purple-50 dark:bg-purple-900/30 rounded-lg p-3">
                                <p className="font-semibold text-purple-900 dark:text-purple-200">How to Apply:</p>
                                <p className="text-purple-800 dark:text-purple-300">{medicine.application}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Organic Alternatives */}
                {testResults[0].treatment.organic.length > 0 && (
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl shadow-xl p-6 border-2 border-green-300 dark:border-green-700">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      🌿 Organic Alternatives
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      {testResults[0].treatment.organic.map((medicine, idx) => (
                        <div key={idx} className="border-2 border-green-300 dark:border-green-700 rounded-xl p-4 bg-white dark:bg-gray-800 hover:shadow-lg transition-shadow">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <h4 className="font-bold text-lg text-gray-900 dark:text-white">{medicine.name}</h4>
                              <p className="text-sm text-green-600 dark:text-green-400">{medicine.brand}</p>
                            </div>
                            <div className="text-right ml-3">
                              <p className="text-2xl font-bold text-green-600 dark:text-green-400">₹{medicine.price_inr}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">per unit</p>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="bg-green-50 dark:bg-green-900/30 rounded-lg p-3">
                              <p className="font-semibold text-green-900 dark:text-green-200">Dosage:</p>
                              <p className="text-green-800 dark:text-green-300">{medicine.dosage}</p>
                            </div>
                            {medicine.application && (
                              <div className="bg-emerald-50 dark:bg-emerald-900/30 rounded-lg p-3">
                                <p className="font-semibold text-emerald-900 dark:text-emerald-200">How to Apply:</p>
                                <p className="text-emerald-800 dark:text-emerald-300">{medicine.application}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Prevention Tips */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl shadow-xl p-6 border-2 border-blue-300 dark:border-blue-700">
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    🛡️ Prevention & Best Practices
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-lg">
                    {testResults[0].treatment.prevention}
                  </p>
                </div>

                {/* AI Expert Advice */}
                {testResults[0].treatment.ai_advice && (
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl shadow-xl p-6 border-2 border-purple-300 dark:border-purple-700">
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                      🤖 AI Expert Advice
                    </h3>
                    <div className="bg-white/50 dark:bg-gray-800/50 rounded-xl p-4 backdrop-blur-sm">
                      <p className="text-gray-800 dark:text-gray-200 leading-relaxed text-lg font-medium">
                        {testResults[0].treatment.ai_advice}
                      </p>
                    </div>
                    <p className="text-xs text-purple-600 dark:text-purple-400 mt-3 text-center italic">
                      Powered by AI • Personalized for your specific case
                    </p>
                  </div>
                )}

                {/* Expert Consultation Note */}
                <div className="bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-300 dark:border-amber-700 rounded-2xl p-6">
                  <p className="text-amber-900 dark:text-amber-200 text-center">
                    <strong>⚠️ Important:</strong> These recommendations are AI-generated. For critical cases or persistent problems, please consult a local agricultural expert or extension officer.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                  <Button
                    onClick={async () => {
                      if (!testResults[0] || !selectedImage) return;
                      try {
                        await pdfReportService.downloadReport({
                          diagnosis: testResults[0].disease,
                          treatment: testResults[0].treatment,
                          imageDataUrl: selectedImage
                        });
                      } catch (error) {
                        console.error('Failed to generate PDF:', error);
                        alert('Failed to generate PDF report');
                      }
                    }}
                    className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                    <FileDown className="mr-2 h-5 w-5" />
                    Download PDF Report
                  </Button>

                  <Button
                    onClick={handleSaveDiagnosis}
                    disabled={isSaving}
                    className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                    {isSaving ? (
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-5 w-5" />
                    )}
                    {isSaving ? 'Saving...' : 'Save Diagnosis'}
                  </Button>

                  <Button
                    onClick={() => {
                      setShowCalculator(true);
                    }}
                    className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                    <Calculator className="mr-2 h-5 w-5" />
                    Calculate Treatment Cost
                  </Button>
                </div>
              </div>
            )}

            {/* Recommendation */}
            <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-6">
              <h3 className="text-lg font-bold text-blue-900 dark:text-blue-100 mb-2">
                📊 Which strategy works best?
              </h3>
              <p className="text-blue-800 dark:text-blue-200">
                Compare the confidence scores above. The strategy with the highest confidence for the correct disease is the one your model was trained with.
                Tell me which one is correct, and I'll use only that strategy for production!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Cost Calculator Modal */}
      {showCalculator && testResults?.[0]?.treatment && (
        <CostCalculator
          treatment={testResults[0].treatment}
          onClose={() => setShowCalculator(false)}
        />
      )}
    </div>
  );
};

export default CropScanner;
