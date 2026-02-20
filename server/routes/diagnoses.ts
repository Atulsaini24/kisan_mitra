
import express from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Protect all routes here
router.use(authenticateToken);

// POST /api/diagnoses - Save a new diagnosis
router.post('/', async (req: AuthRequest, res) => {
    try {
        const user = req.user;
        if (!user) return res.status(401).json({ error: 'Unauthorized' });

        const data = req.body;

        // Validate required fields if needed, but Prisma will complain too

        const diagnosis = await prisma.diagnoses.create({
            data: {
                ...data,
                user_id: user.id
            }
        });

        res.json(diagnosis);
    } catch (error) {
        console.error('Save diagnosis error:', error);
        res.status(500).json({ error: 'Failed to save diagnosis' });
    }
});

// GET /api/diagnoses - Get user history with filters
router.get('/', async (req: AuthRequest, res) => {
    try {
        const user = req.user;
        if (!user) return res.status(401).json({ error: 'Unauthorized' });

        // Parse query parameters
        const {
            diseaseName,
            severity,
            startDate,
            endDate,
            limit = '50'
        } = req.query;

        // Build where clause
        const where: any = { user_id: user.id };

        // Filter by disease name (case-insensitive search)
        if (diseaseName && typeof diseaseName === 'string') {
            where.disease_name = {
                contains: diseaseName,
                mode: 'insensitive'
            };
        }

        // Filter by severity
        if (severity && typeof severity === 'string' && severity !== 'all') {
            where.severity = severity;
        }

        // Filter by date range
        if (startDate || endDate) {
            where.created_at = {};
            if (startDate && typeof startDate === 'string') {
                where.created_at.gte = new Date(startDate);
            }
            if (endDate && typeof endDate === 'string') {
                where.created_at.lte = new Date(endDate);
            }
        }

        // Get filtered history
        const history = await prisma.diagnoses.findMany({
            where,
            orderBy: { created_at: 'desc' },
            take: parseInt(limit as string) || 50
        });

        // Get count
        const count = await prisma.diagnoses.count({ where });

        res.json({ data: history, count });
    } catch (error) {
        console.error('Get history error:', error);
        res.status(500).json({ error: 'Failed to fetch history' });
    }
});

export default router;
