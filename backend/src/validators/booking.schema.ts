import { z } from 'zod';

export const bookSchema = z.object({
  tickets: z.coerce
    .number({ invalid_type_error: 'Number of tickets is required' })
    .int('Number of tickets must be a whole number')
    .min(1, 'Number of tickets must be a whole number of at least 1')
    .max(1_000_000, 'Number of tickets is unreasonably high'),
});

export type BookInput = z.infer<typeof bookSchema>;
