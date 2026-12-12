import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import * as controller from '../controllers/event.controller';
import {
  addSeatsSchema,
  eventCreateSchema,
  eventSearchSchema,
  eventUpdateSchema,
} from '../validators/event.schema';

const router = Router();

// Static paths first so they can never be swallowed by :id routes.
router.get('/search', requireAuth, validate(eventSearchSchema, 'query'), asyncHandler(controller.search));
router.get('/', requireAuth, asyncHandler(controller.list));
router.post('/', requireAuth, requireAdmin, validate(eventCreateSchema), asyncHandler(controller.create));
router.put('/:id', requireAuth, requireAdmin, validate(eventUpdateSchema), asyncHandler(controller.update));
router.post('/:id/add-seats', requireAuth, requireAdmin, validate(addSeatsSchema), asyncHandler(controller.addSeats));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(controller.remove));

export default router;
