import { execSync } from 'child_process';
import path from 'path';

/**
 * Push the Prisma schema to a dedicated SQLite test database before the suite
 * starts. Individual tests then wipe tables between cases, so every test runs
 * against a known-empty database.
 */
export default function globalSetup(): void {
  const backendRoot = path.resolve(__dirname, '..', '..');
  const env = { ...process.env, DATABASE_URL: 'file:./test.db' };
  execSync('npx prisma db push --skip-generate', { cwd: backendRoot, env, stdio: 'pipe' });
}
