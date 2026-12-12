import { api } from './client';
import type { AuthPayload, Booking, Event, EventInput, User } from '../types';

export interface SearchFilters {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export const emptyFilters: SearchFilters = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

/** Drop empty strings so the backend only receives filters the user set. */
function clean(filters: SearchFilters): Record<string, string> {
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
}

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post<AuthPayload>('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<AuthPayload>('/auth/login', data).then((r) => r.data),
  me: () => api.get<{ user: User }>('/auth/me').then((r) => r.data.user),
};

export const eventsApi = {
  list: () => api.get<Event[]>('/events').then((r) => r.data),
  search: (filters: SearchFilters) =>
    api.get<Event[]>('/events/search', { params: clean(filters) }).then((r) => r.data),
  create: (data: EventInput) => api.post<Event>('/events', data).then((r) => r.data),
  update: (id: string, data: Partial<EventInput>) =>
    api.put<Event>(`/events/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/events/${id}`).then((r) => r.data),
  addSeats: (id: string, seats: number) =>
    api.post<Event>(`/events/${id}/add-seats`, { seats }).then((r) => r.data),
  book: (id: string, tickets: number) =>
    api.post<Booking>(`/events/${id}/book`, { tickets }).then((r) => r.data),
};

export const bookingsApi = {
  mine: () => api.get<Booking[]>('/bookings/me').then((r) => r.data),
  cancel: (id: string) => api.post<Booking>(`/bookings/${id}/cancel`).then((r) => r.data),
};
