import { api, auth, createEvent, createEventInDb, futureDate, pastDate, registerUser, resetDatabase, uniqueEventCode } from './helpers';

beforeEach(resetDatabase);

describe('POST /api/events (admin only)', () => {
  it('creates an event when called by an admin and echoes all fields', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });

    const res = await api.post('/api/events').set(auth(token)).send({
      eventCode: 'ARIJIT-LIVE-26',
      name: 'Arijit Singh Live in Concert',
      venue: 'DY Patil Stadium, Mumbai',
      category: 'concert',
      dateTime: futureDate(3, 19).toISOString(),
      ticketPrice: 2500,
      seatsAvailable: 500,
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      eventCode: 'ARIJIT-LIVE-26',
      name: 'Arijit Singh Live in Concert',
      venue: 'DY Patil Stadium, Mumbai',
      category: 'concert',
      ticketPrice: 2500,
      seatsAvailable: 500,
    });
    expect(res.body.id).toBeDefined();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await api.post('/api/events').send({ eventCode: 'X-1', name: 'X' });
    expect(res.status).toBe(401);
  });

  it('rejects non-admin users with 403', async () => {
    const { token } = await registerUser();
    const res = await api.post('/api/events').set(auth(token)).send({
      eventCode: 'USER-EVENT-1',
      name: 'Sneaky Event',
      venue: 'Somewhere',
      category: 'concert',
      dateTime: futureDate(1).toISOString(),
      ticketPrice: 100,
      seatsAvailable: 10,
    });
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/admin/i);
  });

  it('rejects invalid payloads with 400 (missing fields / bad types)', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });

    const res = await api.post('/api/events').set(auth(token)).send({
      eventCode: 'BAD-1',
      name: '',
      venue: 'Venue',
      category: 'concert',
      dateTime: 'not-a-date',
      ticketPrice: -5,
      seatsAvailable: 1.5,
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });

  it('rejects events scheduled in the past with 400', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });

    const res = await api.post('/api/events').set(auth(token)).send({
      eventCode: 'PAST-1',
      name: 'Ghost Concert',
      venue: 'Time Machine Hall',
      category: 'concert',
      dateTime: pastDate(1).toISOString(),
      ticketPrice: 500,
      seatsAvailable: 10,
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/future/i);
  });

  it('rejects a duplicate event code with 409 and a clear message', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const eventCode = uniqueEventCode('DUP');
    await createEvent(token, { eventCode });

    const res = await api.post('/api/events').set(auth(token)).send({
      eventCode,
      name: 'Another Event With Same Code',
      venue: 'Another Venue',
      category: 'sports',
      dateTime: futureDate(5).toISOString(),
      ticketPrice: 999,
      seatsAvailable: 50,
    });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already (taken|exists)/i);
  });
});

describe('GET /api/events (upcoming events)', () => {
  it('lists upcoming events sorted by date ascending', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    await createEvent(admin, { name: 'Later Event', dateTime: futureDate(10), seatsAvailable: 7 });
    await createEvent(admin, { name: 'Sooner Event', dateTime: futureDate(2) });

    const { token } = await registerUser();
    const res = await api.get('/api/events').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { name: string }) => e.name)).toEqual(['Sooner Event', 'Later Event']);
    expect(res.body.map((e: { seatsAvailable: number }) => e.seatsAvailable)).toEqual([100, 7]);
  });

  it('never lists events that have already started', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    await createEventInDb({ name: 'Yesterday Gig', dateTime: pastDate(1) });
    await createEvent(admin, { name: 'Tomorrow Gig', dateTime: futureDate(1) });

    const { token } = await registerUser();
    const res = await api.get('/api/events').set(auth(token));

    const names = res.body.map((e: { name: string }) => e.name);
    expect(names).toEqual(['Tomorrow Gig']);
  });

  it('requires authentication with 401', async () => {
    const res = await api.get('/api/events');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/events/search', () => {
  let rockConcert: { id: string };
  let techConf: { id: string };
  let cheapPlay: { id: string };

  beforeEach(async () => {
    const admin = await registerUser({ role: 'ADMIN' });
    rockConcert = await createEvent(admin.token, {
      eventCode: 'ROCK-001',
      name: 'Thunder Rock Live',
      venue: 'Phoenix Arena, Mumbai',
      category: 'concert',
      dateTime: futureDate(2, 20),
      ticketPrice: 1500,
      seatsAvailable: 200,
    });
    techConf = await createEvent(admin.token, {
      eventCode: 'CONF-001',
      name: 'FutureStack Conference',
      venue: 'KTPO, Bengaluru',
      category: 'conference',
      dateTime: futureDate(6, 9),
      ticketPrice: 2500,
      seatsAvailable: 300,
    });
    cheapPlay = await createEvent(admin.token, {
      eventCode: 'PLAY-001',
      name: 'An Evening of Hamlet',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      dateTime: futureDate(4, 18),
      ticketPrice: 350,
      seatsAvailable: 80,
    });
  });

  const search = async (query: string, token: string) =>
    api.get(`/api/events/search${query}`).set(auth(token));

  it('finds events by partial, case-insensitive name', async () => {
    const { token } = await registerUser();
    const res = await search('?name=thunder', token);
    expect(res.body.map((e: { name: string }) => e.name)).toEqual(['Thunder Rock Live']);
  });

  it('finds events by partial venue', async () => {
    const { token } = await registerUser();
    const res = await search('?venue=mumbai', token);
    expect(res.body.map((e: { id: string }) => e.id)).toEqual([rockConcert.id, cheapPlay.id]);
  });

  it('finds events by exact category', async () => {
    const { token } = await registerUser();
    const res = await search('?category=conference', token);
    expect(res.body.map((e: { id: string }) => e.id)).toEqual([techConf.id]);
  });

  it('filters by a date range (inclusive end-of-day)', async () => {
    const { token } = await registerUser();
    const from = futureDate(3, 0).toISOString().slice(0, 10);
    const to = futureDate(4, 0).toISOString().slice(0, 10);
    const res = await search(`?dateFrom=${from}&dateTo=${to}`, token);
    expect(res.body.map((e: { id: string }) => e.id)).toEqual([cheapPlay.id]);
  });

  it('filters by price range', async () => {
    const { token } = await registerUser();
    const res = await search('?minPrice=100&maxPrice=500', token);
    expect(res.body.map((e: { id: string }) => e.id)).toEqual([cheapPlay.id]);
  });

  it('combines filters with AND semantics', async () => {
    const { token } = await registerUser();
    const res = await search('?venue=mumbai&category=theatre', token);
    expect(res.body.map((e: { id: string }) => e.id)).toEqual([cheapPlay.id]);
  });

  it('returns upcoming events only, even when they match', async () => {
    const { token } = await registerUser();
    await createEventInDb({
      name: 'Thunder Rock Reunion (past)',
      venue: 'Phoenix Arena, Mumbai',
      category: 'concert',
      dateTime: pastDate(2, 20),
    });
    const res = await search('?name=thunder', token);
    expect(res.body.map((e: { name: string }) => e.name)).toEqual(['Thunder Rock Live']);
  });

  it('rejects malformed query values with 400', async () => {
    const { token } = await registerUser();
    const res = await search('?dateFrom=banana', token);
    expect(res.status).toBe(400);
  });

  it('requires authentication with 401', async () => {
    const res = await api.get('/api/events/search?name=anything');
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/events/:id (admin only)', () => {
  it('updates event details', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(token, { name: 'Old Name' });

    const res = await api
      .put(`/api/events/${event.id}`)
      .set(auth(token))
      .send({ name: 'New Name', ticketPrice: 750 });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New Name');
    expect(res.body.ticketPrice).toBe(750);
  });

  it('rejects a new event code that another event already uses with 409', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const eventA = await createEvent(token, { eventCode: 'CODE-A' });
    await createEvent(token, { eventCode: 'CODE-B' });

    const res = await api.put(`/api/events/${eventA.id}`).set(auth(token)).send({ eventCode: 'CODE-B' });

    expect(res.status).toBe(409);
  });

  it('allows keeping the event’s own code (no false conflict)', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(token, { eventCode: 'KEEP-1' });

    const res = await api
      .put(`/api/events/${event.id}`)
      .set(auth(token))
      .send({ eventCode: 'KEEP-1', name: 'Updated Name' });

    expect(res.status).toBe(200);
    expect(res.body.eventCode).toBe('KEEP-1');
  });

  it('rejects non-admin users with 403', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, {});
    const { token: user } = await registerUser();

    const res = await api.put(`/api/events/${event.id}`).set(auth(user)).send({ name: 'Hacked' });

    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event id', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const res = await api
      .put('/api/events/does-not-exist')
      .set(auth(token))
      .send({ name: 'Valid Update Name' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/events/:id (admin only)', () => {
  it('deletes an event', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, {});

    const res = await api.delete(`/api/events/${event.id}`).set(auth(admin));
    expect(res.status).toBe(200);

    const { token: user } = await registerUser();
    const list = await api.get('/api/events').set(auth(user));
    expect(list.body.map((e: { id: string }) => e.id)).not.toContain(event.id);
  });

  it('rejects non-admin users with 403', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, {});
    const { token: user } = await registerUser();

    const res = await api.delete(`/api/events/${event.id}`).set(auth(user));
    expect(res.status).toBe(403);
  });

  it('returns 404 when deleting an unknown event', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const res = await api.delete('/api/events/does-not-exist').set(auth(token));
    expect(res.status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats (admin only)', () => {
  it('adds seats to an event', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(token, { seatsAvailable: 50 });

    const res = await api.post(`/api/events/${event.id}/add-seats`).set(auth(token)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(100);
  });

  it('rejects invalid seat counts with 400 and leaves the event unchanged', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(token, { seatsAvailable: 50 });

    for (const seats of [0, -10, 2.5, 'many']) {
      const res = await api.post(`/api/events/${event.id}/add-seats`).set(auth(token)).send({ seats });
      expect(res.status).toBe(400);
    }

    const check = await api.get(`/api/events`).set(auth(token));
    expect(check.body[0].seatsAvailable).toBe(50);
  });

  it('rejects non-admin users with 403', async () => {
    const { token: admin } = await registerUser({ role: 'ADMIN' });
    const event = await createEvent(admin, {});
    const { token: user } = await registerUser();

    const res = await api.post(`/api/events/${event.id}/add-seats`).set(auth(user)).send({ seats: 10 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const { token } = await registerUser({ role: 'ADMIN' });
    const res = await api.post('/api/events/does-not-exist/add-seats').set(auth(token)).send({ seats: 10 });
    expect(res.status).toBe(404);
  });
});
