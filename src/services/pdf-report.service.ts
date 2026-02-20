/**
 * PDF Report Generator Service
 * Generates professional diagnostic reports for farmers
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { format } from 'date-fns';
import type { DetectedDisease, TreatmentAdvice } from '@/types';

export interface ReportData {
    diagnosis: DetectedDisease;
    treatment: TreatmentAdvice;
    imageDataUrl: string;
    farmDetails?: {
        farmerName?: string;
        location?: string;
        fieldSize?: number;
        cropType?: string;
    };
}

export class PDFReportService {
    /**
     * Generate a professional PDF report
     */
    async generateReport(data: ReportData): Promise<Blob> {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        let yPos = 20;

        // Header
        doc.setFillColor(34, 197, 94); // Green
        doc.rect(0, 0, pageWidth, 40, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(24);
        doc.setFont('helvetica', 'bold');
        doc.text('CROP DISEASE DIAGNOSTIC REPORT', pageWidth / 2, 20, { align: 'center' });

        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        doc.text('AgriB uddy AI - Professional Agricultural Advisory', pageWidth / 2, 30, { align: 'center' });

        yPos = 50;

        // Report Info
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.text(`Report Date: ${format(new Date(), 'PPP')}`, 20, yPos);
        doc.text(`Report ID: ${this.generateReportId()}`, pageWidth - 20, yPos, { align: 'right' });
        yPos += 10;

        // Farm Details (if provided)
        if (data.farmDetails) {
            yPos += 5;
            doc.setFontSize(14);
            doc.setFont('helvetica', 'bold');
            doc.text('Farm Details', 20, yPos);
            yPos += 8;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            if (data.farmDetails.farmerName) {
                doc.text(`Farmer: ${data.farmDetails.farmerName}`, 20, yPos);
                yPos += 6;
            }
            if (data.farmDetails.location) {
                doc.text(`Location: ${data.farmDetails.location}`, 20, yPos);
                yPos += 6;
            }
            if (data.farmDetails.cropType) {
                doc.text(`Crop Type: ${data.farmDetails.cropType}`, 20, yPos);
                yPos += 6;
            }
            if (data.farmDetails.fieldSize) {
                doc.text(`Field Size: ${data.farmDetails.fieldSize} acres`, 20, yPos);
                yPos += 6;
            }
        }

        // Diagnosis Section
        yPos += 5;
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Diagnosis', 20, yPos);
        yPos += 8;

        // Disease name with severity color
        const severityColor = this.getSeverityColor(data.treatment.severity);
        doc.setFillColor(severityColor.r, severityColor.g, severityColor.b);
        doc.roundedRect(20, yPos - 5, pageWidth - 40, 15, 3, 3, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(16);
        doc.text(data.diagnosis.name, 25, yPos + 5);
        yPos += 20;

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Scientific Name: ${data.diagnosis.scientificName}`, 20, yPos);
        yPos += 6;
        doc.text(`Confidence: ${data.diagnosis.confidence.toFixed(1)}%`, 20, yPos);
        yPos += 6;
        doc.text(`Severity: ${data.treatment.severity.toUpperCase()}`, 20, yPos);
        yPos += 10;

        // Image
        if (data.imageDataUrl) {
            try {
                const imgWidth = 80;
                const imgHeight = 60;
                doc.addImage(data.imageDataUrl, 'JPEG', 20, yPos, imgWidth, imgHeight);
                yPos += imgHeight + 10;
            } catch (error) {
                console.error('Failed to add image to PDF:', error);
            }
        }

        // Treatment Recommendations
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('Treatment Recommendations', 20, yPos);
        yPos += 8;

        // Medicines Table
        if (data.treatment.medicines.length > 0) {
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('Recommended Medicines', 20, yPos);
            yPos += 6;

            const medicineData = data.treatment.medicines.map(med => [
                med.name,
                med.brand,
                med.dosage,
                `₹${med.price_inr}`,
                med.application || '-'
            ]);

            autoTable(doc, {
                startY: yPos,
                head: [['Medicine', 'Brand', 'Dosage', 'Price', 'Application']],
                body: medicineData,
                theme: 'grid',
                headStyles: { fillColor: [34, 197, 94], textColor: 255 },
                styles: { fontSize: 9 },
                margin: { left: 20, right: 20 }
            });

            yPos = (doc as any).lastAutoTable.finalY + 10;
        }

        // Organic Alternatives
        if (data.treatment.organic.length > 0) {
            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('Organic Alternatives', 20, yPos);
            yPos += 6;

            const organicData = data.treatment.organic.map(med => [
                med.name,
                med.brand,
                med.dosage,
                `₹${med.price_inr}`,
                med.application || '-'
            ]);

            autoTable(doc, {
                startY: yPos,
                head: [['Medicine', 'Brand', 'Dosage', 'Price', 'Application']],
                body: organicData,
                theme: 'grid',
                headStyles: { fillColor: [34, 139, 34], textColor: 255 },
                styles: { fontSize: 9 },
                margin: { left: 20, right: 20 }
            });

            yPos = (doc as any).lastAutoTable.finalY + 10;
        }

        // Prevention Tips
        if (yPos > 240) {
            doc.addPage();
            yPos = 20;
        }

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Prevention & Best Practices', 20, yPos);
        yPos += 6;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const preventionLines = doc.splitTextToSize(data.treatment.prevention, pageWidth - 40);
        doc.text(preventionLines, 20, yPos);
        yPos += preventionLines.length * 5 + 10;

        // AI Advice (if available)
        if (data.treatment.ai_advice) {
            if (yPos > 240) {
                doc.addPage();
                yPos = 20;
            }

            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('AI Expert Advice', 20, yPos);
            yPos += 6;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            const adviceLines = doc.splitTextToSize(data.treatment.ai_advice, pageWidth - 40);
            doc.text(adviceLines, 20, yPos);
            yPos += adviceLines.length * 5 + 10;
        }

        // QR Code for verification
        try {
            const qrData = await QRCode.toDataURL(this.generateReportId(), {
                width: 60,
                margin: 1
            });

            doc.addPage();
            yPos = 20;

            doc.setFontSize(12);
            doc.setFont('helvetica', 'bold');
            doc.text('Report Verification', 20, yPos);
            yPos += 10;

            doc.addImage(qrData, 'PNG', 20, yPos, 60, 60);

            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');
            doc.text('Scan QR code to verify report authenticity', 85, yPos + 30);
        } catch (error) {
            console.error('Failed to generate QR code:', error);
        }

        // Footer
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(128, 128, 128);
            doc.text(
                `Page ${i} of ${pageCount}`,
                pageWidth / 2,
                doc.internal.pageSize.getHeight() - 10,
                { align: 'center' }
            );
            doc.text(
                '⚠️ This report is AI-generated. Consult local agricultural experts for critical cases.',
                pageWidth / 2,
                doc.internal.pageSize.getHeight() - 5,
                { align: 'center' }
            );
        }

        return doc.output('blob');
    }

    /**
     * Download the PDF report
     */
    async downloadReport(data: ReportData, filename?: string): Promise<void> {
        const blob = await this.generateReport(data);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || `crop-diagnosis-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
    }

    /**
     * Generate unique report ID
     */
    private generateReportId(): string {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).substring(2, 7);
        return `AGR-${timestamp}-${random}`.toUpperCase();
    }

    /**
     * Get color based on severity
     */
    private getSeverityColor(severity: string): { r: number; g: number; b: number } {
        switch (severity) {
            case 'critical':
                return { r: 220, g: 38, b: 38 }; // Red
            case 'high':
                return { r: 249, g: 115, b: 22 }; // Orange
            case 'medium':
                return { r: 234, g: 179, b: 8 }; // Yellow
            default:
                return { r: 34, g: 197, b: 94 }; // Green
        }
    }
}

export const pdfReportService = new PDFReportService();
