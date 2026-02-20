/**
 * Image Quality Indicator Component
 * Shows real-time quality feedback for uploaded images
 */

import { CheckCircle2, XCircle, AlertTriangle, Camera } from 'lucide-react';
import type { QualityReport } from '@/services/image-quality.service';

interface ImageQualityIndicatorProps {
    report: QualityReport;
    onRetake?: () => void;
}

export const ImageQualityIndicator = ({ report, onRetake }: ImageQualityIndicatorProps) => {
    const getGradeColor = (grade: QualityReport['overallGrade']) => {
        switch (grade) {
            case 'excellent': return 'text-green-700 dark:text-green-400';
            case 'good': return 'text-blue-700 dark:text-blue-400';
            case 'fair': return 'text-yellow-700 dark:text-yellow-400';
            case 'poor': return 'text-red-700 dark:text-red-400';
        }
    };

    const getGradeBg = (grade: QualityReport['overallGrade']) => {
        switch (grade) {
            case 'excellent': return 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700';
            case 'good': return 'bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700';
            case 'fair': return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 dark:border-yellow-700';
            case 'poor': return 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700';
        }
    };

    const getCheckIcon = (check: { pass: boolean; severity: string }) => {
        if (check.severity === 'good') {
            return <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />;
        } else if (check.severity === 'warning') {
            return <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />;
        } else {
            return <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />;
        }
    };

    return (
        <div className={`rounded-2xl p-6 border-2 ${getGradeBg(report.overallGrade)} mb-6`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    📸 Image Quality Check
                </h3>
                <div className="text-right">
                    <div className={`text-4xl font-bold ${getGradeColor(report.overallGrade)}`}>
                        {report.overallScore}%
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                        {report.overallGrade}
                    </div>
                </div>
            </div>

            {/* Quality Checks */}
            <div className="space-y-3 mb-4">
                {/* Blur Check */}
                <div className="flex items-center justify-between bg-white dark:bg-gray-700 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                        {getCheckIcon(report.checks.blur)}
                        <div>
                            <p className="font-medium text-gray-900 dark:text-white">Sharpness</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{report.checks.blur.message}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="font-bold text-gray-900 dark:text-white">{Math.round(report.checks.blur.score)}%</div>
                    </div>
                </div>

                {/* Brightness Check */}
                <div className="flex items-center justify-between bg-white dark:bg-gray-700 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                        {getCheckIcon(report.checks.brightness)}
                        <div>
                            <p className="font-medium text-gray-900 dark:text-white">Lighting</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{report.checks.brightness.message}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="font-bold text-gray-900 dark:text-white">{Math.round(report.checks.brightness.score)}%</div>
                    </div>
                </div>

                {/* Resolution Check */}
                <div className="flex items-center justify-between bg-white dark:bg-gray-700 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                        {getCheckIcon(report.checks.resolution)}
                        <div>
                            <p className="font-medium text-gray-900 dark:text-white">Resolution</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{report.checks.resolution.message}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="font-bold text-gray-900 dark:text-white">{Math.round(report.checks.resolution.score)}%</div>
                    </div>
                </div>

                {/* Green Content Check */}
                <div className="flex items-center justify-between bg-white dark:bg-gray-700 rounded-lg p-3">
                    <div className="flex items-center gap-3">
                        {getCheckIcon(report.checks.greenContent)}
                        <div>
                            <p className="font-medium text-gray-900 dark:text-white">Leaf Visibility</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{report.checks.greenContent.message}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="font-bold text-gray-900 dark:text-white">{Math.round(report.checks.greenContent.score)}%</div>
                    </div>
                </div>
            </div>

            {/* Recommendations */}
            {report.recommendations.length > 0 && (
                <div className="bg-white dark:bg-gray-700 rounded-lg p-4 mb-4">
                    <h4 className="font-bold text-gray-900 dark:text-white mb-2">💡 Recommendations:</h4>
                    <ul className="space-y-1">
                        {report.recommendations.map((rec, idx) => (
                            <li key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                                {rec}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Warnings */}
            {report.warnings.length > 0 && (
                <div className="bg-yellow-100 dark:bg-yellow-900/30 rounded-lg p-4 mb-4">
                    <h4 className="font-bold text-yellow-900 dark:text-yellow-200 mb-2">⚠️ Warnings:</h4>
                    <ul className="space-y-1">
                        {report.warnings.map((warning, idx) => (
                            <li key={idx} className="text-sm text-yellow-800 dark:text-yellow-300">
                                {warning}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
                {!report.canProceed && onRetake && (
                    <button
                        onClick={onRetake}
                        className="flex-1 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-semibold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                    >
                        <Camera className="h-5 w-5" />
                        Retake Photo
                    </button>
                )}
                {report.canProceed && (
                    <div className="flex-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 font-semibold py-3 px-6 rounded-lg text-center">
                        ✅ Ready to Process
                    </div>
                )}
            </div>

            {/* Override Option */}
            {!report.canProceed && (
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-3 text-center italic">
                    You can still proceed, but diagnosis accuracy may be affected
                </p>
            )}
        </div>
    );
};
