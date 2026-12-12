import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';

export const api = request(app);

/** Wipe all tables in foreign-key-safe order so every test starts clean. */
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

/** Convenience header for authenticated requests. */
export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

/** A date `daysAhead` days in the future at a fixed local time. */
export const futureDate = (daysAhead: number, hour = 19, minute = 0): Date => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, minute, 0, 0);
  return d;
};

/** A date `daysAgo` days in the past. */
export const pastDate = (daysAgo: number, hour = 19, minute = 0): Date => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
};

let uniqueCounter = 0;
export const uniqueEmail = (prefix = 'user') => `${prefix}-${Date.now()}-${++uniqueCounter}@example.com`;
export const uniqueEventCode = (prefix = 'EVT') =>
  `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

interface RegisterOptions {
  name?: string;
  email?: string;
  password?: string;
  role?: 'USER' | 'ADMIN';
}

/**
 * Register a user through the public API. ADMIN promotion happens directly in
 * the database (admin accounts are provisioned, never self-service), then the
 * token is re-issued via login so the JWT carries the admin role.
 */
export async function registerUser(options: RegisterOptions = {}) {
  const payload = {
    name: options.name ?? 'Ada Lovelace',
    email: options.email ?? uniqueEmail(),
    password: options.password ?? 'Sup3rSecure!',
  };
  const res = await api.post('/api/auth/register').send(payload);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  if (options.role === 'ADMIN') {
    await prisma.user.update({ where: { id: res.body.user.id }, data: { role: 'ADMIN' } });
    const login = await api.post('/api/auth/login').send({ email: payload.email, password: payload.password });
    return { user: { ...res.body.user, role: 'ADMIN' }, token: login.body.token, password: payload.password };
  }
  return { user: res.body.user, token: res.body.token, password: payload.password };
}

interface EventOverrides {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

/** Create an event through the admin API (all fields optional). */
export async function createEvent(adminToken: string, overrides: EventOverrides = {}) {
  const payload = {
    eventCode: overrides.eventCode ?? uniqueEventCode(),
    name: overrides.name ?? 'Sample Event',
    venue: overrides.venue ?? 'Sample Hall, Mumbai',
    category: overrides.category ?? 'concert',
    dateTime: (overrides.dateTime ?? futureDate(3)).toISOString(),
    ticketPrice: overrides.ticketPrice ?? 499,
    seatsAvailable: overrides.seatsAvailable ?? 100,
  };
  const res = await api.post('/api/events').set(auth(adminToken)).send(payload);
  if (res.status !== 201) {
    throw new Error(`createEvent failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body;
}

/**
 * Create an event straight in the database — used for states the admin API
 * deliberately refuses to produce (e.g. an event already in the past).
 */
export async function createEventInDb(overrides: EventOverrides = {}) {
  return prisma.event.create({
    data: {
      eventCode: overrides.eventCode ?? uniqueEventCode(),
      name: overrides.name ?? 'Legacy Event',
      venue: overrides.venue ?? 'Sample Hall, Mumbai',
      category: overrides.category ?? 'concert',
      dateTime: overrides.dateTime ?? futureDate(3),
      ticketPrice: overrides.ticketPrice ?? 499,
      seatsAvailable: overrides.seatsAvailable ?? 10,
    },
  });
}
