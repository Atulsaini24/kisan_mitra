import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createRequire } from 'module';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth';
import { prisma } from './lib/prisma';

// Use shared prisma instance
const require = createRequire(import.meta.url);
// const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

// import authRoutes from './routes/auth'; // Removed
import diagnosisRoutes from './routes/diagnoses';
import diseaseReportRoutes from './routes/disease-reports';

dotenv.config();

console.log('DEBUG: DATABASE_URL exists?', !!process.env.DATABASE_URL);
// console.log('DEBUG: DATABASE_URL value:', process.env.DATABASE_URL); // Don't log full secret in prod logs if possible, but for debugging I need to know if valid string

const app = express();
// Remove local prisma init
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:8080"], // Allow frontend (Vite default + custom)
    credentials: true, // Allow cookies
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: '50mb' })); // Increased limit for base64 images
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Better Auth Handler
app.all(/\/api\/auth\/.*/, toNodeHandler(auth));

// Check DB Connection
async function main() {
    try {
        await prisma.$connect();
        console.log('✅ Database connected successfully');
    } catch (error) {
        console.error('❌ Database connection failed:', error);
        process.exit(1);
    }
}
main();

// Routes
// app.use('/api/auth', authRoutes); // Removed
app.use('/api/diagnoses', diagnosisRoutes);
app.use('/api/disease-reports', diseaseReportRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);

    // Keep-alive heartbeat
    setInterval(() => {
        // This keeps the event loop active
    }, 1000 * 60 * 60);
});

// Prevent process from closing instantly and log crashes
process.on('uncaughtException', (err) => {
    console.error('❌ UNCAUGHT EXCEPTION:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ UNHANDLED REJECTION:', reason);
});

process.on('SIGTERM', () => {
    console.log('⚠️ SIGTERM received. Closing...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('⚠️ SIGINT received. Closing...');
    process.exit(0);
});

export { prisma };
