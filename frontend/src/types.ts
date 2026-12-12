export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  /** ISO 8601 date-time string */
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Event;
}

export interface AuthPayload {
  user: User;
  token: string;
}

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  /** ISO 8601 — sent as UTC */
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}
