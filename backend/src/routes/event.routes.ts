import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import * as controller from '../controllers/event.controller';
import * as bookingController from '../controllers/booking.controller';
import {
  addSeatsSchema,
  eventCreateSchema,
  eventSearchSchema,
  eventUpdateSchema,
} from '../validators/event.schema';
import { bookSchema } from '../validators/booking.schema';

const router = Router();

// Static paths first so they can never be swallowed by :id routes.
router.get('/search', requireAuth, validate(eventSearchSchema, 'query'), asyncHandler(controller.search));
router.get('/', requireAuth, asyncHandler(controller.list));
router.post('/', requireAuth, requireAdmin, validate(eventCreateSchema), asyncHandler(controller.create));
router.put('/:id', requireAuth, requireAdmin, validate(eventUpdateSchema), asyncHandler(controller.update));
// Booking lives on the event resource per the API spec: POST /api/events/:id/book
router.post('/:id/book', requireAuth, validate(bookSchema), asyncHandler(bookingController.book));
router.post('/:id/add-seats', requireAuth, requireAdmin, validate(addSeatsSchema), asyncHandler(controller.addSeats));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(controller.remove));

export default router;
