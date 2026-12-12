import { PrismaClient } from '@prisma/client';

// Single PrismaClient instance shared by the whole app.
export const prisma = new PrismaClient();
