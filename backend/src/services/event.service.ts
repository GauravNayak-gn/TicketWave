import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../lib/errors';
import type { EventCreateInput, EventFilters, EventUpdateInput } from '../validators/event.schema';

/** SQLite date-times only compare correctly as Date objects; keep "now" fresh. */
const now = () => new Date();

/** Treat a bare date (yyyy-mm-dd) as the full day, up to the last millisecond. */
function endOfDay(date: Date): Date {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

function upcomingWhere(filters: EventFilters = {}): Prisma.EventWhereInput {
  const dateTime: Prisma.DateTimeFilter = { gt: now() };

  if (filters.dateFrom) dateTime.gte = filters.dateFrom;
  if (filters.dateTo) dateTime.lte = endOfDay(filters.dateTo);

  const where: Prisma.EventWhereInput = { dateTime };

  if (filters.name) where.name = { contains: filters.name, mode: 'insensitive' };
  if (filters.venue) where.venue = { contains: filters.venue, mode: 'insensitive' };
  if (filters.category) where.category = filters.category;

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  return where;
}

export async function listUpcomingEvents() {
  return prisma.event.findMany({
    where: upcomingWhere(),
    orderBy: { dateTime: 'asc' },
  });
}

export async function searchEvents(filters: EventFilters) {
  return prisma.event.findMany({
    where: upcomingWhere(filters),
    orderBy: { dateTime: 'asc' },
  });
}

export async function getEventById(id: string) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  return event;
}

export async function createEvent(input: EventCreateInput) {
  await assertEventCodeAvailable(input.eventCode);
  return prisma.event.create({ data: input });
}

export async function updateEvent(id: string, input: EventUpdateInput) {
  const existing = await getEventById(id);

  if (input.eventCode && input.eventCode !== existing.eventCode) {
    await assertEventCodeAvailable(input.eventCode);
  }

  return prisma.event.update({ where: { id }, data: input });
}

export async function deleteEvent(id: string) {
  await getEventById(id);
  await prisma.event.delete({ where: { id } });
  return { message: 'Event deleted' };
}

export async function addSeats(id: string, seats: number) {
  await getEventById(id);
  return prisma.event.update({
    where: { id },
    data: { seatsAvailable: { increment: seats } },
  });
}

/** Business rule: no two events may share an event code. */
async function assertEventCodeAvailable(eventCode: string): Promise<void> {
  const clash = await prisma.event.findUnique({ where: { eventCode } });
  if (clash) {
    throw new AppError(409, `Event code "${eventCode}" is already taken`);
  }
}
