import { config } from 'dotenv';
import path from 'path';

// Load the committed test environment before any application module runs, so
// the Prisma client connects to the dedicated test database (never dev.db).
config({ path: path.resolve(__dirname, '..', '..', '.env.test'), override: true });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
