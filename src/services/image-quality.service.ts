/**
 * Image Quality Validation Service
 * Validates image quality before processing to improve diagnosis accuracy
 */

export interface QualityCheck {
    pass: boolean;
    score: number; // 0-100
    message: string;
    severity: 'good' | 'warning' | 'error';
}

export interface QualityReport {
    overallScore: number; // 0-100
    overallGrade: 'excellent' | 'good' | 'fair' | 'poor';
    checks: {
        blur: QualityCheck;
        brightness: QualityCheck;
        resolution: QualityCheck;
        greenContent: QualityCheck;
    };
    recommendations: string[];
    canProceed: boolean;
    warnings: string[];
}

class ImageQualityService {
    /**
     * Validate image quality
     */
    async validateImage(file: File): Promise<QualityReport> {
        const imageData = await this.loadImageData(file);

        const checks = {
            blur: this.checkBlur(imageData),
            brightness: this.checkBrightness(imageData),
            resolution: this.checkResolution(imageData.width, imageData.height),
            greenContent: this.checkGreenContent(imageData)
        };

        return this.generateReport(checks);
    }

    /**
     * Load image file as ImageData
     */
    private async loadImageData(file: File): Promise<ImageData> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            img.onload = () => {
                canvas.width = img.width;
                canvas.height = img.height;
                ctx?.drawImage(img, 0, 0);
                const imageData = ctx?.getImageData(0, 0, canvas.width, canvas.height);
                if (imageData) {
                    resolve(imageData);
                } else {
                    reject(new Error('Failed to get image data'));
                }
            };

            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = URL.createObjectURL(file);
        });
    }

    /**
     * Check for blur using Laplacian variance method
     */
    private checkBlur(imageData: ImageData): QualityCheck {
        const variance = this.calculateLaplacianVariance(imageData);

        // Variance threshold: >100 is sharp, <50 is blurry
        const score = Math.min(100, (variance / 100) * 100);

        if (variance > 100) {
            return {
                pass: true,
                score: Math.min(100, score),
                message: 'Image is sharp and clear',
                severity: 'good'
            };
        } else if (variance > 50) {
            return {
                pass: true,
                score,
                message: 'Image is slightly blurry but acceptable',
                severity: 'warning'
            };
        } else {
            return {
                pass: false,
                score,
                message: 'Image is too blurry - please retake',
                severity: 'error'
            };
        }
    }

    /**
     * Convert to grayscale
     */
    private toGrayscale(imageData: ImageData): number[] {
        const gray: number[] = [];
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            // Standard grayscale conversion
            gray.push(0.299 * r + 0.587 * g + 0.114 * b);
        }

        return gray;
    }

    /**
     * Calculate Laplacian variance for blur detection
     */
    private calculateLaplacianVariance(imageData: ImageData): number {
        const width = imageData.width;
        const height = imageData.height;
        const grayscale = this.toGrayscale(imageData);
        const laplacian: number[] = [];

        // Apply Laplacian kernel
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const i = y * width + x;
                const center = grayscale[i];
                const top = grayscale[i - width];
                const bottom = grayscale[i + width];
                const left = grayscale[i - 1];
                const right = grayscale[i + 1];

                // Laplacian: 4*center - (top + bottom + left + right)
                const lap = 4 * center - (top + bottom + left + right);
                laplacian.push(lap);
            }
        }

        // Calculate variance (handle edge case of empty laplacian)
        if (laplacian.length === 0) {
            return 0;
        }

        const mean = laplacian.reduce((a, b) => a + b, 0) / laplacian.length;
        const variance = laplacian.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / laplacian.length;

        return variance;
    }

    /**
     * Check brightness and contrast
     */
    private checkBrightness(imageData: ImageData): QualityCheck {
        const data = imageData.data;
        let totalBrightness = 0;
        let pixelCount = 0;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const brightness = (r + g + b) / 3;
            totalBrightness += brightness;
            pixelCount++;
        }

        const avgBrightness = totalBrightness / pixelCount;
        const score = 100 - Math.abs(128 - avgBrightness) / 128 * 100;

        if (avgBrightness < 40) {
            return {
                pass: false,
                score,
                message: 'Image is too dark - use better lighting',
                severity: 'error'
            };
        } else if (avgBrightness > 220) {
            return {
                pass: false,
                score,
                message: 'Image is too bright - avoid direct sunlight',
                severity: 'error'
            };
        } else if (avgBrightness < 80 || avgBrightness > 180) {
            return {
                pass: true,
                score,
                message: 'Lighting could be improved',
                severity: 'warning'
            };
        } else {
            return {
                pass: true,
                score,
                message: 'Good lighting conditions',
                severity: 'good'
            };
        }
    }

    /**
     * Check image resolution
     */
    private checkResolution(width: number, height: number): QualityCheck {
        const minDimension = Math.min(width, height);
        const maxDimension = Math.max(width, height);

        const score = Math.min(100, (minDimension / 224) * 100);

        if (minDimension < 224) {
            return {
                pass: false,
                score,
                message: `Resolution too low (${width}x${height}) - minimum 224px`,
                severity: 'error'
            };
        } else if (maxDimension > 4000) {
            return {
                pass: true,
                score: 80,
                message: 'Image is very large - will be compressed',
                severity: 'warning'
            };
        } else if (minDimension < 512) {
            return {
                pass: true,
                score,
                message: 'Resolution is acceptable but could be better',
                severity: 'warning'
            };
        } else {
            return {
                pass: true,
                score: 100,
                message: `Good resolution (${width}x${height})`,
                severity: 'good'
            };
        }
    }

    /**
     * Check for green content (leaf visibility)
     */
    private checkGreenContent(imageData: ImageData): QualityCheck {
        const data = imageData.data;
        let greenPixels = 0;
        let totalPixels = 0;

        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Check if pixel is greenish (green > red && green > blue)
            if (g > r && g > b && g > 50) {
                greenPixels++;
            }
            totalPixels++;
        }

        const greenPercentage = (greenPixels / totalPixels) * 100;
        const score = Math.min(100, greenPercentage * 2);

        if (greenPercentage < 10) {
            return {
                pass: false,
                score,
                message: 'No plant/leaf detected - ensure leaf is visible',
                severity: 'error'
            };
        } else if (greenPercentage < 20) {
            return {
                pass: true,
                score,
                message: 'Limited leaf visibility - get closer to plant',
                severity: 'warning'
            };
        } else {
            return {
                pass: true,
                score,
                message: 'Good leaf visibility',
                severity: 'good'
            };
        }
    }

    /**
     * Generate overall quality report
     */
    private generateReport(checks: QualityReport['checks']): QualityReport {
        const scores = [
            checks.blur.score,
            checks.brightness.score,
            checks.resolution.score,
            checks.greenContent.score
        ];

        const overallScore = scores.reduce((a, b) => a + b, 0) / scores.length;

        const canProceed = checks.blur.pass &&
            checks.brightness.pass &&
            checks.resolution.pass &&
            checks.greenContent.pass;

        const recommendations: string[] = [];
        const warnings: string[] = [];

        if (!checks.blur.pass) {
            recommendations.push('📸 Hold camera steady and ensure proper focus');
        }
        if (!checks.brightness.pass) {
            recommendations.push('💡 Use natural daylight or better lighting');
        }
        if (!checks.resolution.pass) {
            recommendations.push('📱 Use a better camera or get closer to the plant');
        }
        if (!checks.greenContent.pass) {
            recommendations.push('🌿 Ensure the leaf fills most of the frame');
        }

        // Add warnings for non-critical issues
        Object.values(checks).forEach(check => {
            if (check.severity === 'warning') {
                warnings.push(check.message);
            }
        });

        let overallGrade: QualityReport['overallGrade'];
        if (overallScore >= 85) overallGrade = 'excellent';
        else if (overallScore >= 70) overallGrade = 'good';
        else if (overallScore >= 50) overallGrade = 'fair';
        else overallGrade = 'poor';

        return {
            overallScore: Math.round(overallScore),
            overallGrade,
            checks,
            recommendations,
            canProceed,
            warnings
        };
    }
}

export const imageQualityService = new ImageQualityService();
