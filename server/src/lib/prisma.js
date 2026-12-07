import { PrismaClient } from '@prisma/client';

// Reuse one client across hot reloads and warm serverless invocations.
const globalForPrisma = globalThis;

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
