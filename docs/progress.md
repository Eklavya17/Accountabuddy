# Project Progress

_Last updated: October 1, 2025_

## Current Snapshot
The AccountaBuddy MVP is scaffolded end-to-end using Next.js 15 (App Router), Prisma, Auth.js, tRPC, and Tailwind. The app supports user registration/sign-in, stake management, and work-session tracking, with typed client/server boundaries and a seeded Postgres database for local development.

## What’s in Place

### Platform & Tooling
- **Project structure** mirrors the App Router conventions (`src/app`, `(auth)` segment, API route handlers) with shared providers and global styles.
- **TypeScript** configured via `tsconfig.json` (strict mode, path aliases) and Next-managed plugin entry.
- **ESLint** initialized (`next/core-web-vitals` + `next/typescript`) and the codebase currently lints cleanly.
- **Tailwind CSS v4** is wired through the updated PostCSS pipeline (`@tailwindcss/postcss` + `autoprefixer`) with global styles in `src/styles/globals.css`.
- **Utility helpers** (`src/utils/cn.ts`, `src/components/ui/buttonVariants.ts`) provide shared styling primitives while respecting server/client boundaries.

### Authentication & Session Management
- **Auth.js credentials provider** configured in `src/server/auth/config.ts`, hashing passwords with bcrypt and persisting sessions via the Prisma adapter.
- **NextAuth API route** (`src/app/api/auth/[...nextauth]/route.ts`) exports the configured handler for Next.js to process sign-in, callbacks, and session fetching.
- **Session helper** (`src/lib/auth.ts`) wraps `getServerSession`, now documented for clarity.
- **Session typing** tightened via shared `SessionWithUser` utilities, ensuring tRPC protected procedures receive strongly-typed user data.
- **AuthForm** component rebuilt with Zod validation, clear error handling, and docstrings, supporting both login and registration modes.

### Database Layer
- **Prisma schema** now covers `User`, `Stake`, `WorkSession`, plus the buddy goal domain (`BuddyPair`, `Goal`, `GoalParticipant`, `GoalUpdate`) with supporting enums and relations.
- **Initial migration** (`prisma/migrations/...`) applied, with Docker Compose providing a Postgres instance.
- **Seed script** (`prisma/seed.js`) populates sample users, stakes, buddy pairs, shared goals, and session data using hashed passwords for quick demos.

### API (tRPC)
- **Context factory** injects Prisma + session with documentation for future contributors.
- **Router helpers** (`createTRPCRouter`, `publicProcedure`, `protectedProcedure`) documented and enforce authentication where needed.
- **User router** supports registration, self profile fetch, and teammate directory listing with comprehensive inline docs.
- **Stake router** handles upsert/get flows for accountability commitments.
- **Work session router** enables clock-in/out and history retrieval, guarding against overlapping sessions.
- **Buddy router** manages invitations, accepts/declines, and returns structured summaries of partnerships.
- **Goal router** allows creating shared goals, logging progress notes, and updating statuses with audit trails.
- **Validation schemas** centralized under `src/server/api/schemas/` keep goal and buddy inputs consistent across routers.

### Client Experience
- **Landing page** highlights the value proposition with CTA buttons styled via the server-safe `buttonVariants` helper.
- **Auth pages** (`/login`, `/register`) reuse `AuthForm` and Link buttons with docstrings for clarity.
- **Dashboard/Profile/Users** pages render client components that consume tRPC hooks for stakes, sessions, and teammate lists.
- **Navigation shell** (`AppShell`) provides authenticated layout chrome with sign-out actions.
- **Client auth guard** shields authenticated shells from flicker, redirecting unauthenticated visitors client-side while showing a branded loading state.
- **Button component** leverages the shared variants while remaining a client component (docstring added).
- **Hydration health** verified after moving client-only helpers out of server components; any residual browser warnings stem from extensions rather than app code.
- **Client data utilities** (`src/lib/trpc.ts`) now expose typed helpers for buddy summaries and shared-goal dashboards.
- **Buddy UI** adds a dedicated `/buddies` route for managing invitations, partnerships, and shared goals, plus dashboard snapshots that surface active/overdue commitments.

### Quality Gates & Documentation
- **Linting** (`npm run lint`) passes; docstrings were added across key helpers and components for onboarding ease.
- **Testing**: Initial Vitest suite (`npm run test`) covers buddy invite acceptance and shared goal creation/listing.
- **Running instructions** previously validated: `npm run dev` (auto-fallback to port 3001 if 3000 occupied).
- **Documentation**: `docs/structure.md` for file layout, and this `progress.md` for milestone tracking.

### Next Priorities

#### Feature: Buddy Goal Planning
Enable paired users to plan, track, and review shared goals alongside individual stakes.

- **User flows**: expose buddy invitations, shared goal creation, and progress timelines in the dashboard/UI (server + data layers are ready).
- **UI updates**: dashboard section for shared goals, dedicated buddy management page, modal/dialog for creating or editing a goal, empty states guiding invite flows.
- **Validation & auth**: surface friendly client-side messages for conflicts (duplicate invite, missing access) and wire optimistic updates for key mutations.
- **Testing**: expand router unit tests and add an end-to-end scenario covering invitation through goal completion.

#### Supporting Workstreams

| Category | Suggested Enhancements |
| --- | --- |
| **Testing & QA** | Introduce unit/integration tests (e.g., Vitest/Testing Library) for existing routers and client components; add Playwright smoke tests for auth flow. |
| **Authorization polish** | Tighten stake/session ownership checks, design buddy-specific permissions, and prepare for password reset flows. |
| **Data validation UX** | Surface inline form feedback (e.g., for stake amounts/time) and optimistic updates for tRPC mutations. |
| **Observability** | Add logging/error monitoring hooks (e.g., Sentry) plus analytics instrumentation for session/goal metrics. |
| **Deployment prep** | Define production Dockerfile/CI pipeline, configure Prisma migrations for prod, and expand `README` with environment variable guidance. |
| **Performance & UX** | Add loading skeletons for dashboard/profile, finalize responsive design, and consider real-time updates (websockets) for session and goal status. |

## Local Run Checklist (Reference)
1. `npm install`
2. `docker compose up -d` (start Postgres)
3. `npx prisma migrate deploy`
4. `npx prisma db seed`
5. `npm run dev` → visit [http://localhost:3000](http://localhost:3000) or the fallback port
6. Sign in with seeded credentials (e.g., `alice@example.com` / `password123`) to explore dashboard actions.

Document any new milestones or architectural changes here so the progress log stays current.
