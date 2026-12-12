import { Request, Response } from 'express';
import * as eventService from '../services/event.service';
import type { EventCreateInput, EventFilters, EventUpdateInput } from '../validators/event.schema';

export async function list(_req: Request, res: Response) {
  const events = await eventService.listUpcomingEvents();
  res.status(200).json(events);
}

export async function search(req: Request, res: Response) {
  // The validate middleware has already replaced req.query with the parsed,
  // typed filters (unknown keys stripped, dates coerced).
  const events = await eventService.searchEvents(req.query as unknown as EventFilters);
  res.status(200).json(events);
}

export async function create(req: Request, res: Response) {
  const event = await eventService.createEvent(req.body as EventCreateInput);
  res.status(201).json(event);
}

export async function update(req: Request, res: Response) {
  const event = await eventService.updateEvent(req.params.id, req.body as EventUpdateInput);
  res.status(200).json(event);
}

export async function remove(req: Request, res: Response) {
  const result = await eventService.deleteEvent(req.params.id);
  res.status(200).json(result);
}

export async function addSeats(req: Request, res: Response) {
  const event = await eventService.addSeats(req.params.id, req.body.seats);
  res.status(200).json(event);
}
