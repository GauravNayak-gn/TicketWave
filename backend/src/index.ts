import { createApp } from './app';

// Pure default export entrypoint for Vercel (`@vercel/backends` / Express) so
// CommonJS `module.exports` is the Express handler itself with no mixed exports.
const app = createApp();
export default app;
