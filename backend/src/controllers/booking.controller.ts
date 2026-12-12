import { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';

export async function book(req: Request, res: Response) {
  const booking = await bookingService.bookTickets(req.user!.id, req.params.id, req.body.tickets);
  res.status(201).json(booking);
}

export async function myBookings(req: Request, res: Response) {
  const bookings = await bookingService.getMyBookings(req.user!.id);
  res.status(200).json(bookings);
}

export async function cancel(req: Request, res: Response) {
  const booking = await bookingService.cancelBooking(req.user!.id, req.params.id);
  res.status(200).json(booking);
}
