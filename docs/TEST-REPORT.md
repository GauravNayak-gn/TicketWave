# Test Report

**Project:** TicketWave — Event Ticket Booking System (Incubyte TDD Kata)
**Suite:** Backend API — Jest + Supertest against a dedicated SQLite test database
**Date of last run:** 12 December 2026
**Result:** **62 passed / 0 failed / 0 skipped** across 3 suites (10.1 s)

## How to reproduce

```bash
cd backend
npm test              # full suite
npm run test:coverage # suite + Istanbul coverage report
```

Every run pushes the Prisma schema to `prisma/test.db` (kept completely separate
from `prisma/dev.db`), wipes all tables between tests, and exercises the real
HTTP layer through Supertest — there are no mocks of the database or routes.

## Summary

| Metric | Value |
| --- | --- |
| Test suites | 3 (auth, events, bookings) |
| Tests | 62 |
| Passed | 62 |
| Failed | 0 |
| Statements coverage | 95.5 % |
| Branch coverage | 78.6 % |
| Function coverage | 98.3 % |
| Line coverage | 95.6 % |

Service-layer coverage (where all business rules live) is 96–100 %.

## Suite breakdown

### `tests/auth.test.ts` — 13 tests

- Registration returns user + JWT, never leaks the password hash, normalises name/email
- Password stored as a bcrypt hash
- Duplicate email → 409 with clear message
- Validation: malformed email, short password, too-short name → 400
- Login: valid credentials → token; wrong password / unknown email → identical 401 (no user enumeration)
- `GET /auth/me`: valid token → user; missing token → 401; tampered token → 401

### `tests/events.test.ts` — 30 tests

- Admin-only create: 401 unauthenticated, 403 non-admin, 201 admin
- Validation 400s (bad types, missing fields), past-dated events rejected
- **Duplicate event code → 409** on create and on update; keeping an event's own code is not a false conflict
- `GET /events`: upcoming only (past events never listed), sorted by date ascending, auth required
- `GET /events/search`: partial case-insensitive name/venue, exact category, inclusive date-range, price-range, AND-combined filters, upcoming-only, malformed query → 400, auth required
- Update / delete / add-seats: admin-only guards, 404s, seat increment, invalid seat counts rejected with the event left unchanged

### `tests/bookings.test.ts` — 19 tests

- Booking decrements seats and records `totalPrice = price at booking time × tickets`, status `CONFIRMED`
- Invalid ticket counts (0, −2, 1.5) → 400
- Overselling (tickets > seats available) → 400 **and seats unchanged**
- Booking a started event → 400
- Unknown event → 404; unauthenticated → 401
- **Concurrent race:** two parallel bookings for the last seat — exactly one succeeds, seats never go negative
- `GET /bookings/me`: own bookings newest-first with event data; other users' bookings never leak
- Cancellation: seats refunded atomically; 403 for anyone who is not the owner (including admins); double cancel → 400; retried cancel never double-refunds seats; after event start → 400; unknown id → 404

## The Red-Green-Refactor trail

The commit history records the TDD loop module by module. Each feature module
landed in this order — failing tests first, implementation second:

| Step | Commit | Tests |
| --- | --- | --- |
| Auth RED | `test(backend): auth suite — register, login and session (RED)` | 13 failing |
| Auth GREEN | `feat(backend): implement auth — register, login, JWT session (GREEN)` | 13 passing |
| Events RED | `test(backend): events suite — CRUD, search and business rules (RED)` | 27 failing |
| Events GREEN | `feat(backend): implement events — CRUD, search, admin guards (GREEN)` | 30 passing |
| Bookings RED | `test(backend): bookings suite — booking rules and cancellation (RED)` | 16 failing |
| Bookings GREEN | `feat(backend): implement bookings — atomic seat guard and cancellation (GREEN)` | 62 passing (full suite) |

Refactor steps are folded into the GREEN commits (validation middleware reuse,
centralised error mapping) plus dedicated cleanup commits.
