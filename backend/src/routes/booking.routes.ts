import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { requireAuth } from '../middleware/auth';
import * as controller from '../controllers/booking.controller';

const router = Router();

router.get('/me', requireAuth, asyncHandler(controller.myBookings));
router.post('/:id/cancel', requireAuth, asyncHandler(controller.cancel));

export default router;
