# TicketWave — Event Ticket Booking System

A full-stack event ticket booking system built for the **Incubyte TDD Kata**: a
**Node.js/TypeScript + Express** REST API backed by **Prisma + SQLite**, a
**React + Tailwind CSS** single-page app, and a **test-first** workflow with
**Jest + Supertest** — 62 tests, all green, with a visible Red-Green-Refactor
commit history.

| | |
| --- | --- |
| Backend tests | **62 passed / 0 failed** (Jest + Supertest, real HTTP + real DB) |
| Coverage | 95.5 % statements · 98.3 % functions (see [docs/TEST-REPORT.md](docs/TEST-REPORT.md)) |
| Database | SQLite via Prisma (file-based, zero external services) |
| Auth | JWT (bcrypt password hashing) |

---

## Screenshots

**Login** — with demo credentials helper after seeding:

![Login](docs/screenshots/01-login.png)

**Events dashboard** — search band (name / category / venue / date range / price range) and event cards with sold-out and low-seats states:

![Dashboard](docs/screenshots/02-dashboard.png)

**Booking dialog** — quantity stepper with live total price:

![Booking modal](docs/screenshots/03-booking-modal.png)

**Booking success** — toast confirms the booking; seats update immediately:

![Booking success](docs/screenshots/04-booking-success.png)

**My Bookings** — newest first, with Cancel available only while an event hasn't started:

![My Bookings](docs/screenshots/05-my-bookings.png)

**Admin console** — event table with edit, add-seats and delete actions:

![Admin events](docs/screenshots/07-admin-events.png)

**Admin: add event** — validated form; duplicate event codes are rejected server-side:

![Admin add event](docs/screenshots/08-admin-add-event.png)

---

## Design system — "The Box Office"

The UI is built around one idea: **a printed ticket**. Cream paper stock, warm
ink, vermilion stamp-red, perforation cuts, dashed tear lines and barcodes.

- **Type trio** — Fraunces (display serif) for headlines and prices, Space
  Grotesk for UI text, IBM Plex Mono for ticket fine print (codes, dates,
  stats). All three are **self-hosted** in `frontend/public/fonts` — no font
  CDN at runtime, with `font-display: swap` and latin subsetting.
- **Tokens** — colours, shadows and easing live in Tailwind v4's `@theme` in
  `src/index.css` (`paper`, `ink`, `accent`, category/status inks, hard
  poster-style `shadow-hard`), so there are no ad-hoc hex values in components.
- **Ticket hardware** — reusable `.perf-h` / `.perf-v` tear lines, punched
  `.notch` circles, and a deterministic `Barcode` component seeded by the
  event/booking id.
- **Motion** — staggered `reveal` entrances, spring-eased button press
  (hard shadows that physically push in), animated dialogs/toasts, and a
  full `prefers-reduced-motion` fallback.
- **Component classes are layered** (`@layer components`) so Tailwind
  utilities can always override them at the call site.

---

## Features

### For users

- Register and log in (JWT sessions, persisted across refreshes, verified against `/api/auth/me`)
- Browse **upcoming events only** — started events never appear
- Search and filter by name (partial, case-insensitive), venue, category, date range and price range — combined with AND semantics, debounced while typing
- Book 1–N tickets through a dialog with a live total; the **Book button is disabled when the event is sold out or has started**
- View **My Bookings** (newest first, with event details, tickets, total price and status)
- Cancel any of their own bookings **until the event starts** — seats are returned to the event instantly; a booking cannot be cancelled twice

### For admins

- Add, update and delete events
- Add seats to an event at any time
- Duplicate **event codes are rejected** on create and update, with a clear error

### Business rules enforced server-side (all covered by tests)

1. **Unique event code** — create/update with an existing code → `409` with a clear message; an event keeping its own code is not a false conflict
2. **Ticket count** — must be a whole number ≥ 1 and ≤ seats available; invalid requests are rejected and **seats available never changes**
3. **No past events** — an event whose date/time has passed cannot be booked
4. **Booking record** — user, event, ticket count, total price (price **at the time of booking** × tickets), booked-at timestamp and `CONFIRMED`/`CANCELLED` status
5. **Cancellation** — owner-only (even admins cannot cancel someone else's booking), only before the event starts, single-shot, refunds seats atomically
6. **No overselling under concurrency** — the seat decrement is a guarded conditional update inside a transaction; two racing bookings for the last seat produce exactly one success (tested)

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Backend | Node.js 18+, Express 4, TypeScript | Explicitly allowed stack; typed end to end |
| Database | SQLite + Prisma ORM | A real relational file database (allowed by the brief) with zero setup burden |
| Auth | jsonwebtoken + bcryptjs | Token-based auth per the brief |
| Validation | Zod | One schema per endpoint, friendly error messages, central 400 mapping |
| Testing | Jest + ts-jest + Supertest | Tests drive the real HTTP layer against a dedicated test DB — no mocks of routes/DB |
| Frontend | React 18, Vite 6, TypeScript, Tailwind CSS 4 | SPA per the brief; fast DX; token-driven "Box Office" design system (see above) |
| Routing/state | react-router-dom 6, axios, React Context | Protected routes, token interceptor, session context |

### Architecture

```
┌────────────────────────────┐         ┌──────────────────────────────┐
│  frontend (Vite dev :3000) │  /api   │  backend (Express :4000)     │
│  React SPA                 ├────────►│  routes → controllers        │
│  Tailwind, react-router    │  proxy  │  → services (business rules) │
└────────────────────────────┘         │  → Prisma → SQLite file DB   │
                                       └──────────────────────────────┘
```

The Vite dev server proxies `/api/*` to Express, so the browser only ever talks
to one origin. Monorepo layout:

```
backend/
  prisma/            schema.prisma, seed.ts, dev.db / test.db (gitignored)
  src/
    controllers/     thin HTTP handlers
    services/        business rules (auth, event, booking)
    validators/      Zod request schemas
    middleware/      requireAuth, requireAdmin, validate, error handler
    lib/             prisma client, jwt, bcrypt, errors, asyncHandler
    app.ts           express app factory (test-friendly, no listen)
    server.ts        dotenv + listen
  tests/             Jest suites (auth / events / bookings) + support
frontend/
  src/
    api/             axios client + typed endpoint modules
    components/      Navbar, EventCard, BookModal, Modal, guards, chips…
    context/         AuthContext (session), ToastContext
    pages/           Login, Register, Dashboard, MyBookings, AdminEvents
    lib/ hooks/      formatting (INR, en-IN dates), useDebounce
docs/                TEST-REPORT.md, screenshots/
prompts/             AI chat history (required by the AI usage policy)
```

---

## Getting started

### Prerequisites

- Node.js 18.18+ (tested on Node 20/24)
- npm 10+ (or pnpm/yarn if you prefer)

> **npm ≥ 12 note:** npm now blocks package install scripts by default. If you
> see warnings about skipped scripts, approve the build tooling once:
> `npm install-scripts approve esbuild prisma @prisma/client @prisma/engines`
> (run inside `backend/`; `frontend/` only needs `esbuild`).

### 1. Backend

```bash
cd backend
cp .env.example .env        # then adjust if you like (defaults work)
npm install
npx prisma db push          # creates prisma/dev.db from the schema
npm run seed                # demo users + 7 upcoming events
npm run dev                 # API on http://localhost:4000
```

### 2. Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev                 # SPA on http://localhost:3000, /api proxied to :4000
```

Open **http://localhost:3000** and log in:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ticketwave.dev` | `Admin@123` |
| Regular user | `demo@ticketwave.dev` | `Password123!` |

New self-registered accounts get the `USER` role. Admin accounts are
provisioned by the seed (changing roles self-service via the API would defeat
the admin checks this kata is about).

### 3. Tests

```bash
cd backend
npm test                    # 62 tests, sequential against prisma/test.db
npm run test:coverage       # + Istanbul coverage report
```

The suite is fully self-contained: Jest's global setup pushes the Prisma schema
to a dedicated `test.db`, every test wipes all tables first, and no state is
shared between suites.

### Scripts reference

| Location | Script | Purpose |
| --- | --- | --- |
| backend | `npm run dev` | Watch-mode API server |
| backend | `npm run build` / `npm start` | Compile to `dist/` and run |
| backend | `npm test` / `npm run test:coverage` | Jest suite |
| backend | `npm run db:push` | Sync schema → SQLite file |
| backend | `npm run seed` | Demo data (idempotent upserts) |
| backend | `npm run typecheck` | `tsc --noEmit` |
| frontend | `npm run dev` | Vite dev server on 3000 |
| frontend | `npm run build` / `npm run preview` | Production bundle |
| frontend | `npm run typecheck` | `tsc --noEmit` (app + config) |

---

## API reference

All responses are JSON. Errors use `{ "message": "…" }` (plus `errors` details
for validation). Authenticated requests send `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | — | Create account → `{ user, token }` (201) |
| POST | `/api/auth/login` | — | Log in → `{ user, token }` |
| GET | `/api/auth/me` | JWT | Current user |
| GET | `/api/events` | JWT | All upcoming events, date-ascending |
| GET | `/api/events/search` | JWT | Filters: `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| POST | `/api/events` | Admin | Create event (201). Duplicate code → 409, past date → 400 |
| PUT | `/api/events/:id` | Admin | Update any subset of fields |
| DELETE | `/api/events/:id` | Admin | Delete event (bookings cascade) |
| POST | `/api/events/:id/add-seats` | Admin | `{ "seats": 50 }` → seats increment |
| POST | `/api/events/:id/book` | JWT | `{ "tickets": 2 }` → booking (201); seats decrement atomically |
| GET | `/api/bookings/me` | JWT | Own bookings, newest first, with event data |
| POST | `/api/bookings/:id/cancel` | JWT | Owner only, before event start, once |

Example — book tickets:

```bash
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@ticketwave.dev","password":"Password123!"}' | jq -r .token)

curl -s -X POST http://localhost:4000/api/events/<eventId>/book \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"tickets":2}'
```

---

## How this was built: TDD in the commit history

Each backend module was built strictly test-first. The failing suite was
committed **before** the implementation that turns it green, so the history
shows the Red-Green-Refactor loop:

```
test(backend): auth suite — register, login and session (RED)          13 failing
feat(backend): implement auth — register, login, JWT session (GREEN)   13 passing
test(backend): events suite — CRUD, search and business rules (RED)    27 failing
feat(backend): implement events — CRUD, search, admin guards (GREEN)   43 passing
test(backend): bookings suite — booking rules and cancellation (RED)   16 failing
feat(backend): implement bookings — atomic seat guard … (GREEN)        62 passing
```

Design notes:

- **Services hold the business rules** (booking/cancellation logic, seat
  guards, uniqueness checks); controllers stay thin; one central error handler
  maps `AppError`/Zod/Prisma errors to consistent HTTP responses (SOLID-friendly
  boundaries, easy to swap Express for another transport).
- **Seat integrity** — booking and cancellation mutate seats and records inside
  a Prisma transaction, and the decrement is a *guarded conditional update*
  (`UPDATE … WHERE seats_available >= tickets`), so overselling is impossible
  even with concurrent requests. There is a test that races two bookings for
  the last seat.
- **Money** — `totalPrice` is computed from the ticket price at booking time
  and stored on the booking, so later price edits never rewrite history.
- Full details and per-suite breakdowns in [docs/TEST-REPORT.md](docs/TEST-REPORT.md).

---

## My AI Usage

*Mandatory section per the assessment brief.*

**Which AI tools I used**

- **Google Gemini** — a coding-capable AI assistant with shell access, used as the
  primary pair-programmer for this kata. This is the single tool used on the
  assessment; the complete session record is in
  [`prompts/gemini-session-2026-12-12.md`](prompts/gemini-session-2026-12-12.md).

**How I used it**

- **Planning & decisions.** I gave the assistant the full kata brief and asked
  it to plan the build. Together we picked the stack (TypeScript/Express +
  Prisma/SQLite + React/Vite/Tailwind) and the monorepo layout, with the
  frontend owning port 3000 and proxying `/api` so the app is same-origin.
- **Test-first scaffolding.** The assistant wrote the Supertest suites before
  each implementation, committed the failing tests (RED), then implemented
  auth/events/bookings until they passed (GREEN). The red→green pairing and
  test counts are recorded in the commit messages.
- **Tricky correctness work.** The concurrent last-seat race (guarded
  conditional update inside a transaction), the no-double-refund cancellation
  rule, SQLite date-filter semantics (inclusive end-of-day), and the central
  error mapping (Zod → 400, unique constraint → 409) were designed and verified
  through the assistant's tests.
- **Frontend.** The assistant built the React pages and Tailwind styling, then
  drove the app headlessly (login, booking two tickets, cancelling, admin CRUD)
  to verify behaviour and capture the screenshots above.
- **Documentation.** It drafted this README, the test report and the
  `prompts/` record from the actual session history.

**Transparency**

- Every AI-assisted commit carries a `Co-authored-by: Gemini
  <gemini@users.noreply.google.com>` trailer, per the brief's co-authorship policy.
- Nothing was copied from other repositories or developers; all code in this
  repository was written in this single AI-assisted session against the kata
  brief.

**Reflection**

Working with an AI assistant changed *where I spent attention*. Writing tests
first became genuinely cheap, so the suite grew to 62 meaningful cases
(including a concurrency race I would likely have skipped by hand). The
assistant was strong at mechanical breadth — wiring validation, interceptors,
table markup — which left the interesting judgement calls (business-rule
boundaries, transaction design, what *not* to allow, e.g. admin cancellations
of other people's bookings) to explicit, reviewable decisions. The failure
modes were also instructive: it once wrote a 404 test whose payload tripped
validation first, which forced a sharper separation between "invalid request"
and "unknown resource". Reviewing its output critically, rather than accepting
it, was where most of the real engineering happened.

---

## Deployment

Not deployed for this submission (optional per the brief). To run a production
build locally:

```bash
cd backend  && npm run build && npm start          # compiled API on :4000
cd frontend && npm run build                        # static SPA in frontend/dist
```

For a live deployment, serve `frontend/dist` behind any static host and point
the API at a managed database — the only code change needed is the SQLite
`DATABASE_URL` (e.g. PostgreSQL) in `backend/.env`, since the schema is
provider-agnostic apart from enum definitions.

---

## Submission

- **Fresh repository:** created for this kata; the first commit predates no
  other work and nothing was reused from earlier assessments.
- **Git bundle:** `git bundle create <your-full-name>.bundle --all` from the
  repository root produces the submission file (verified with
  `git bundle verify`).
