import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables first
dotenv.config();

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    console.error('❌ DATABASE_URL is missing in server/lib/prisma.ts');
    throw new Error('DATABASE_URL environment variable is required');
} else {
    console.log('✅ DATABASE_URL found in server/lib/prisma.ts');
}

// Create connection pool with SSL
const pool = new Pool({
    connectionString,
    ssl: {
        rejectUnauthorized: false // For Neon DB
    }
});

// Create Prisma adapter
const adapter = new PrismaPg(pool);

// Initialize Prisma Client with adapter
export const prisma = new PrismaClient({
    adapter,
    log: ['error', 'warn'],
});
