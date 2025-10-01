# Project Layout Reference

This document captures the high-level structure of the AccountaBuddy codebase so future contributors can quickly understand where each concern lives.

## Root Files

| Path | Purpose |
| --- | --- |
| `package.json` | Defines the Node.js package, npm scripts, and—once added—the runtime dependencies (Next.js, Prisma, etc.). |
| `tsconfig.json` | TypeScript compiler options. Even if the UI is written in JavaScript, Next.js relies on this file for transpilation settings. |
| `next.config.mjs` | Next.js runtime configuration. Use this for rewrites, headers, enabling experimental features, and tweaking the build. |
| `postcss.config.mjs` | Configures the PostCSS pipeline that TailwindCSS and autoprefixer plug into. |
| `tailwind.config.ts` | Tailwind theme and content configuration. Tweak this to extend colors, fonts, spacing, and to tell Tailwind which files to scan. |
| `.env.example` | Template of required environment variables (database connection string, Auth.js secret, site URL). Copy to `.env` during local setup. |

## Directories

### `prisma/`
Contains Prisma ORM assets.
- `schema.prisma` — Define database models for `User`, `Stake`, and `WorkSession` here before generating migrations.

### `src/`
All application code lives under `src/`.

- `src/app/` — Next.js App Router entry points.
  - `providers.tsx` — Client-side wrapper supplying SessionProvider + tRPC/React Query contexts to every page.
  - `layout.tsx` — Root HTML shell shared by all routes. Eventually imports global styles and wraps pages with providers/navigation.
  - `page.tsx` — Landing page shown at `/`.
  - `(auth)/login/page.tsx` — Login screen.
  - `(auth)/register/page.tsx` — Registration screen.
  - `dashboard/page.tsx` — Authenticated home base summarizing active stakes and sessions (renders `DashboardClient` for live data).
    - `dashboard/DashboardClient.tsx` — Client component that consumes tRPC hooks for stakes/sessions and handles clock in/out actions.
  - `profile/page.tsx` — User profile management and accountability history.
    - `profile/ProfileClient.tsx` — Client component for editing the active stake.
  - `users/page.tsx` — Directory for discovering other accountability partners.
    - `users/UsersClient.tsx` — Client component listing other registered users.
  - `api/auth/[...nextauth]/route.ts` — Auth.js server route for sign-in, callbacks, and session handling.
  - `api/trpc/[trpc]/route.ts` — Bridges HTTP requests into the tRPC router.

- `src/components/` — Reusable UI pieces.
  - `forms/AuthForm.tsx` — Shared form logic for login / register.
  - `navigation/AppShell.tsx` — Layout chrome (sidebar / header) for authenticated pages.
  - `ui/Button.tsx` — Design-system button wrapper around Tailwind classes.

- `src/lib/` — Cross-cutting utilities.
  - `prisma.ts` — PrismaClient singleton helper.
  - `auth.ts` — Session helpers and route guards.
  - `trpc.ts` — Client/server helpers for type-safe tRPC calls.

- `src/server/` — Backend-only logic.
  - `api/context.ts` — Creates tRPC context (injects session + Prisma).
  - `api/root.ts` — Combines feature routers into a single `appRouter`.
  - `api/routers/user.ts` — Queries/mutations for user discovery and profiles.
  - `api/routers/stake.ts` — Handles mock cash commitments tied to goals.
  - `api/routers/session.ts` — Clock-in/clock-out work session logic.
  - `auth/config.ts` — Auth.js configuration (providers, callbacks, session strategy).

- `src/styles/globals.css` — Global stylesheet entry point. Import Tailwind base/components/utilities here and add project-wide overrides.

## How to Use This Doc

- When adding a new feature, locate the closest matching folder and extend the relevant placeholder file.
- Keep this document updated if you introduce new top-level directories or reorganize routes/components.
