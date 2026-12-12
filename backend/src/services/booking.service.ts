import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';

/**
 * Business rules enforced when booking tickets:
 *  - the event must exist and must not have started;
 *  - the ticket count is validated upstream (Zod) and here against the seats
 *    actually available;
 *  - seat decrement and booking creation happen in one transaction, with a
 *    guarded conditional update so concurrent bookings can never oversell.
 */
export async function bookTickets(userId: string, eventId: string, tickets: number) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'Event not found');
    }
    if (event.dateTime.getTime() <= Date.now()) {
      throw new AppError(400, 'This event has already started and cannot be booked');
    }
    if (tickets > event.seatsAvailable) {
      throw new AppError(400, `Not enough seats available. Only ${event.seatsAvailable} seat(s) left`);
    }

    // Conditional write: only succeeds if seatsAvailable is still >= tickets.
    const updated = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (updated.count === 0) {
      throw new AppError(400, 'Not enough seats available');
    }

    // The price is captured at booking time — later price changes do not
    // rewrite history.
    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.ticketPrice * tickets,
        status: 'CONFIRMED',
      },
      include: { event: true },
    });
  });
}

export async function getMyBookings(userId: string) {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
}

/**
 * Cancellation rules:
 *  - only the user who made the booking can cancel it (admins included);
 *  - a booking cannot be cancelled twice;
 *  - a booking cannot be cancelled after the event has started.
 * Cancelling marks the booking and refunds its seats atomically.
 */
export async function cancelBooking(userId: string, bookingId: string) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });
    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }
    if (booking.userId !== userId) {
      throw new AppError(403, 'You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') {
      throw new AppError(400, 'This booking has already been cancelled');
    }
    if (booking.event.dateTime.getTime() <= Date.now()) {
      throw new AppError(400, 'This booking can no longer be cancelled because the event has already started');
    }

    await tx.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    return tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
  });
}
