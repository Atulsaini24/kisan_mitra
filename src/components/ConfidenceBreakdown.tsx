import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, AlertTriangle, Brain } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { EnsembleResult } from "@/services/ensemble.service";

interface ConfidenceBreakdownProps {
    result: EnsembleResult;
}

export function ConfidenceBreakdown({ result }: ConfidenceBreakdownProps) {
    const { models, consensus, consensusReason } = result;

    const getConsensusIcon = () => {
        switch (consensus) {
            case 'high':
                return <CheckCircle2 className="h-4 w-4" />;
            case 'medium':
                return <AlertCircle className="h-4 w-4" />;
            case 'low':
                return <AlertTriangle className="h-4 w-4" />;
        }
    };

    const getConsensusVariant = (): "default" | "destructive" => {
        switch (consensus) {
            case 'high':
                return 'default';
            case 'low':
                return 'destructive';
            default:
                return 'default'; // medium consensus uses default
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-primary" />
                    <CardTitle>AI Confidence Analysis</CardTitle>
                </div>
                <CardDescription>
                    Multi-model ensemble prediction for higher accuracy
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* TFLite Model */}
                {models.tflite && (
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">TFLite Model</span>
                                <Badge variant="outline" className="text-xs">Primary</Badge>
                            </div>
                            <span className="text-sm font-semibold">
                                {models.tflite.disease.confidence.toFixed(1)}%
                            </span>
                        </div>
                        <Progress value={models.tflite.disease.confidence} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">
                            Detected: <span className="font-medium">{models.tflite.disease.name}</span>
                        </p>
                    </div>
                )}

                {/* OpenAI Vision */}
                {models.openai && (
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">OpenAI Vision (GPT-4o-mini)</span>
                                <Badge variant="outline" className="text-xs">Secondary</Badge>
                            </div>
                            <span className="text-sm font-semibold">
                                {models.openai.confidence.toFixed(1)}%
                            </span>
                        </div>
                        <Progress value={models.openai.confidence} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-1">
                            Detected: <span className="font-medium">{models.openai.disease}</span>
                        </p>
                        {models.openai.symptoms && models.openai.symptoms.length > 0 && (
                            <div className="mt-2">
                                <p className="text-xs font-medium mb-1">Observed Symptoms:</p>
                                <ul className="text-xs text-muted-foreground space-y-0.5">
                                    {models.openai.symptoms.map((symptom, i) => (
                                        <li key={i} className="flex items-start gap-1">
                                            <span className="text-primary">•</span>
                                            <span>{symptom}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                {/* Consensus Alert */}
                <Alert variant={getConsensusVariant()}>
                    {getConsensusIcon()}
                    <AlertTitle className="capitalize">
                        {consensus} Consensus
                    </AlertTitle>
                    <AlertDescription className="text-xs">
                        {consensusReason}
                    </AlertDescription>
                </Alert>

                {/* AI Reasoning (if available) */}
                {result.reasoning && (
                    <div className="pt-2 border-t">
                        <p className="text-xs font-medium mb-1">AI Reasoning:</p>
                        <p className="text-xs text-muted-foreground italic">
                            "{result.reasoning}"
                        </p>
                    </div>
                )}

                {/* Final Ensemble Prediction */}
                <div className="pt-2 border-t">
                    <p className="text-xs font-medium mb-2">Final Ensemble Prediction:</p>
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-semibold">{result.disease}</span>
                        <Badge variant={
                            result.confidence >= 0.9 ? 'default' :
                                result.confidence >= 0.7 ? 'secondary' :
                                    'outline'
                        }>
                            {(result.confidence * 100).toFixed(1)}% confident
                        </Badge>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
