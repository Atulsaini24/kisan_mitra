import express from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

const router = express.Router();

// Schema for report validation
const reportSchema = z.object({
    diseaseType: z.string().min(1),
    cropType: z.string().min(1),
    latitude: z.number(),
    longitude: z.number(),
    locationName: z.string().optional(),
    severity: z.number().min(1).max(5),
    confidence: z.number().optional().default(1.0),
    notes: z.string().optional(),
    userId: z.string() // In a real app, this would come from the session
});

// GET /api/disease-reports - Get all reports
router.get('/', async (req, res) => {
    try {
        const { crop, disease, severity } = req.query;

        const where: any = {};
        if (crop && crop !== 'all') where.cropType = String(crop);
        if (disease && disease !== 'all') where.diseaseType = String(disease);
        if (severity && severity !== 'all') where.severity = Number(severity);

        const reports = await prisma.diseaseReport.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take: 500 // Limit to recent 500 reports for performance
        });

        // Transform for frontend
        const formattedReports = reports.map(r => ({
            id: r.id,
            disease: r.diseaseType,
            crop: r.cropType,
            lat: r.latitude,
            lng: r.longitude,
            location: r.locationName || 'Unknown Location',
            severity: r.severity,
            date: r.createdAt.toISOString(),
            confidence: r.confidence,
            verified: r.verified
        }));

        res.json(formattedReports);
    } catch (error) {
        console.error('Error fetching disease reports:', error);
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});

// POST /api/disease-reports - Create a new report
router.post('/', async (req, res) => {
    try {
        // In a real app, strict auth check here. 
        // For hackathon/demo, we might accept a userId in body or fallback to a default if not fully auth'd
        const data = reportSchema.parse(req.body);

        const report = await prisma.diseaseReport.create({
            data: {
                diseaseType: data.diseaseType,
                cropType: data.cropType,
                latitude: data.latitude,
                longitude: data.longitude,
                locationName: data.locationName,
                severity: data.severity,
                confidence: data.confidence,
                notes: data.notes,
                userId: data.userId, // CAUTION: explicitly trusting client for userId for now
                verified: false
            }
        });

        res.status(201).json({
            id: report.id,
            disease: report.diseaseType,
            crop: report.cropType,
            lat: report.latitude,
            lng: report.longitude,
            location: report.locationName,
            severity: report.severity,
            date: report.createdAt.toISOString(),
            confidence: report.confidence,
            verified: report.verified
        });
    } catch (error) {
        console.error('Error creating disease report:', error);
        res.status(400).json({ error: 'Invalid report data', details: error });
    }
});

export default router;
