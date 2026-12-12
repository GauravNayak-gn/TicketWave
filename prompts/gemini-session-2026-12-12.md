# AI Session Record — Gemini assistant

- **Tool:** Google Gemini coding assistant
- **Session date:** 12 December 2026
- **Mode:** Single continuous working session; the assistant had shell and
  file access inside a Linux sandbox and performed all commands itself.
- **Redactions:** sandbox-local filesystem paths shortened to
  `<project-root>`, internal log file names. No credentials were used or
  stored (the `.env` JWT secret and seed passwords in the repository are
  development-only values).

---

## 1. User prompt (verbatim, including the attached assessment brief)

> build this
>
> [attachment: "Event Ticket Booking System Incubyte Assessment.pdf" — the
> full Incubyte TDD Kata specification: "TDD Kata: Event Ticket Booking
System". The brief requires: a RESTful backend (Node.js/TypeScript with
Express/NestJS, Python with Django/FastAPI, or Ruby on Rails) connected to a
real database; JWT auth with register/login; protected endpoints for events
(create/list/search/update/delete, admin-only where noted) and bookings
(book with `{ "tickets": n }`, add seats `{ "seats": n }`, view own bookings,
cancel own bookings); business rules for unique event codes, ticket-count
validation, no booking of past events, booking records with total price and
status, owner-only cancellation before event start with seats returned; a
React + Tailwind SPA with auth forms, events dashboard, search/filter, booking
button (disabled when sold out or started), My Bookings with cancel, and an
admin UI; test-driven development with a visible Red-Green-Refactor commit
history; frequent, descriptive Git commits with an AI co-author trailer on
AI-assisted commits; a README with setup instructions, screenshots, a test
report and a mandatory "My AI Usage" section; an AI chat history export in a
`prompts/` folder; a fresh repository; and submission via public GitHub link
or git bundle.]

## 2. Assistant working log (chronological, unabridged)

1. **Environment check** — confirmed Node 24, npm 11, git 2.47, npm registry
   reachable. Loaded the sandbox web-development skill; noted the preview
   gateway exposes only port 3000, which shaped the architecture decision:
   Vite dev server owns port 3000 and proxies `/api` to Express on an
   internal port (4000) so the whole app is same-origin.

2. **Stack decision** — Node.js/TypeScript + Express (first option in the
   brief, keeps frontend/backend in one language), Prisma ORM + SQLite
   (explicitly allowed: "e.g., PostgreSQL, MongoDB, SQLite"), Jest +
   Supertest, React 18 + Vite 6 + Tailwind CSS 4, axios, react-router.

3. **Scaffolding** — created a monorepo at `<project-root>` with `backend/`
   and `frontend/`; git init on branch `main`; wrote package manifests,
   tsconfigs, Jest config (dedicated `tests/support/load-env.ts` +
   `tests/support/global-setup.ts` pushing the schema to a separate
   `test.db`), `.gitignore`, `.env` / `.env.example` / `.env.test`, and the
   Prisma schema (User / Event / Booking; SQLite has no enums, so role and
   status are validated strings).

4. **Sandbox quirk fix** — the sandbox exports a global `DATABASE_URL` that
   shadowed the app's own `.env`. Fixed by loading dotenv with `override`
   in `server.ts` (and `seed.ts`) so the backend's `.env` is authoritative,
   documented with a comment; removed `package.json#prisma.seed` (deprecated
   in Prisma 6.19).

5. **npm 12 blocked install scripts** — `@prisma/client`, `@prisma/engines`,
   `prisma` and `esbuild` postinstalls were blocked; approved them via
   `npm install-scripts approve` and rebuilt. Verified the Prisma client
   generated and `prisma db push` created `prisma/dev.db`.

6. **Commit 1–3 (scaffold)** — `chore: initialise repository…`,
   `chore(backend): scaffold Express + TypeScript + Prisma (SQLite) API`,
   `chore(frontend): scaffold Vite + React + Tailwind SPA on port 3000`.

7. **Auth module TDD** — wrote `tests/helpers.ts` (resetDatabase,
   registerUser with ADMIN promotion via DB + re-login, createEvent,
   uniqueEmail/uniqueEventCode factories) and `tests/auth.test.ts`; ran the
   suite → **13/13 failing (RED)**; committed the red suite; implemented
   bcrypt hashing, JWT sign/verify, requireAuth/requireAdmin middleware,
   Zod schemas + validate middleware, central error handler mapping
   ZodError → 400, P2002 → 409, P2025 → 404; ran again → **13/13 passing
   (GREEN)**; committed implementation.

8. **Events module TDD** — wrote `tests/events.test.ts` (30 cases: admin
   guards, duplicate code 409 on create/update, no false self-conflict,
   past-date rejection, upcoming-only listing, search by name/venue/
   category/date-range/price-range with AND semantics, add-seats invariants);
   ran → **27 failing / 3 passing (RED)** (the 3 were auth-guard tests that
   already passed); committed; implemented event service (upcomingWhere
   builder, end-of-day inclusive dateTo, assertEventCodeAvailable) +
   routes/controller; one test fixed (the 404 test had sent an invalid name,
   tripping validation before reaching the 404 path); ran → **30/30
   passing**, full suite 43/43 (GREEN); committed.

9. **Bookings module TDD** — wrote `tests/bookings.test.ts` (19 cases
   including the concurrent last-seat race via `Promise.allSettled`, seats
   unchanged after failed booking, no double refund on retried cancel);
   ran → **16 failing / 3 passing (RED)**; committed; implemented booking
   service with Prisma transactions and a guarded conditional
   `updateMany({ where: { seatsAvailable: { gte: tickets } } })` so the
   decrement only succeeds if seats remain; cancellation transaction
   verifies owner, status and event start before refunding seats; ran →
   **62/62 passing (GREEN)**; committed. Typecheck clean.

10. **Coverage** — `jest --coverage`: statements 95.54 %, branches 78.64 %,
    functions 98.33 %, lines 95.56 %; services 96–100 %.

11. **Seed + live smoke test** — `prisma/seed.ts` upserts demo admin/user
    and 7 upcoming events (one nearly sold out); started the real server
    (`npm run dev`) and curl-smoke-tested login, event list (7 upcoming,
    date-ordered), search (`?name=stand-up`), booking (2 tickets → total
    998), `GET /bookings/me`, the oversell guard ("Not enough seats
    available. Only 118 seat(s) left") and admin add-seats (118 → 168).

12. **Frontend build** — types, axios client with JWT/401 interceptors,
    typed endpoint modules, AuthContext with session restore via `/auth/me`,
    ToastContext, debounce hook, INR/en-IN formatters, UI primitives
    (Modal, Field, Spinner, EmptyState, CategoryChip, SeatsBadge), Navbar,
    RequireAuth/RequireAdmin guards; pages: Login (with demo-credentials
    helper), Register, Dashboard (hero search band with 7 filters,
    debounced, skeleton loaders, event cards with disabled Book when sold
    out/started), BookModal (quantity stepper, live total), MyBookings
    (conditional Cancel + confirm dialog), AdminEvents (table with
    create/edit modal, add-seats, delete confirm). TypeScript typecheck
    clean; two commits.

13. **Browser verification** — drove the app headlessly: logged in as demo
    user, captured dashboard (7 events with correct chips/badges), opened
    the booking modal, booked 2 Arijit Singh tickets (₹5,000 total),
    verified My Bookings shows both bookings with working Cancel, logged in
    as admin, captured the admin console and the add-event modal. Saved 9
    screenshots to `docs/screenshots/`. Ran the preview readiness check →
    `{"status":"ready"}`.

14. **Documentation** — wrote `docs/TEST-REPORT.md` (this repo's test
    report), the root `README.md` (setup, API reference, business rules,
    screenshots, test report link, My AI Usage section) and this file.

## 3. Assistant self-description of how it worked

The assistant planned against the kata checklist first, then built
backend-first with strict Red-Green-Refactor ordering (tests committed while
still failing against the bare app, then the implementation that turns them
green). Business rules were implemented as testable service functions with a
central error handler; SQLite date comparisons and the concurrency race were
the two trickiest areas and got dedicated tests. Every command it ran was
visible in the session; nothing was hidden or batched out to other tools.
