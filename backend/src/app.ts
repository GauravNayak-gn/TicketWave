import express, { Express } from 'express';
import cors from 'cors';
import { errorHandler, notFoundHandler } from './middleware/error';
import authRoutes from './routes/auth.routes';
import eventRoutes from './routes/event.routes';
import bookingRoutes from './routes/booking.routes';

export function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Route modules are mounted one by one, driven by the failing test suites
  // (Red-Green-Refactor).
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
