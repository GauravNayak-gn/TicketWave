import { z } from 'zod';

/**
 * Shared event field schemas. `eventCreateSchema` applies them as required
 * fields; `eventUpdateSchema` makes every field optional for PATCH-style
 * updates while keeping the same validation rules.
 */
const baseEventFields = {
  eventCode: z
    .string({ required_error: 'Event code is required' })
    .trim()
    .min(3, 'Event code must be at least 3 characters long')
    .max(20, 'Event code must be at most 20 characters long')
    .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, 'Event code may only contain letters, numbers and dashes')
    .transform((code) => code.toUpperCase()),
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(3, 'Event name must be at least 3 characters long')
    .max(120, 'Event name must be at most 120 characters long'),
  venue: z
    .string({ required_error: 'Venue is required' })
    .trim()
    .min(3, 'Venue must be at least 3 characters long')
    .max(120, 'Venue must be at most 120 characters long'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .toLowerCase()
    .min(3, 'Category must be at least 3 characters long')
    .max(40, 'Category must be at most 40 characters long'),
  dateTime: z.coerce.date({ invalid_type_error: 'Event date and time is required' }),
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a number' })
    .positive('Ticket price must be greater than 0')
    .max(10_000_000, 'Ticket price is unreasonably high'),
  seatsAvailable: z.coerce
    .number({ invalid_type_error: 'Seats available must be a number' })
    .int('Seats available must be a whole number')
    .min(1, 'Seats available must be a whole number of at least 1')
    .max(1_000_000, 'Seats available is unreasonably high'),
};

export const eventCreateSchema = z
  .object(baseEventFields)
  .refine((data) => data.dateTime.getTime() > Date.now(), {
    message: 'Event date and time must be in the future',
    path: ['dateTime'],
  });

export const eventUpdateSchema = z
  .object({
    eventCode: baseEventFields.eventCode.optional(),
    name: baseEventFields.name.optional(),
    venue: baseEventFields.venue.optional(),
    category: baseEventFields.category.optional(),
    dateTime: baseEventFields.dateTime.optional(),
    ticketPrice: baseEventFields.ticketPrice.optional(),
    seatsAvailable: baseEventFields.seatsAvailable.optional(),
  })
  .refine((data) => !data.dateTime || data.dateTime.getTime() > Date.now(), {
    message: 'Event date and time must be in the future',
    path: ['dateTime'],
  });

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats must be a whole number of at least 1')
    .max(1_000_000, 'Seats must be at most 1,000,000'),
});

export const eventSearchSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.string().trim().toLowerCase().min(1).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  minPrice: z.coerce.number().min(0, 'Price filters cannot be negative').optional(),
  maxPrice: z.coerce.number().min(0, 'Price filters cannot be negative').optional(),
});

export type EventCreateInput = z.infer<typeof eventCreateSchema>;
export type EventUpdateInput = z.infer<typeof eventUpdateSchema>;
export type EventFilters = z.infer<typeof eventSearchSchema>;
