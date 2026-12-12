import express, { Express } from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './middleware/error';

export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Route modules are mounted one by one, driven by the failing test suites
  // (Red-Green-Refactor). Routers for auth / events / bookings follow.

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
