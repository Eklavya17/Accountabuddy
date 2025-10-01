# AccountaBuddy MVP Skeleton

This repository contains the initial file and folder layout for the AccountaBuddy accountability platform. Each file currently holds only lightweight placeholders so you can fill in the implementation as the MVP evolves.

## Key Areas

- `src/app`: Next.js App Router pages and API routes.
- `src/server`: Backend logic, including tRPC routers and Auth configuration.
- `src/lib`: Shared helpers such as database and authentication utilities.
- `src/components`: Reusable UI building blocks.
- `prisma`: Database schema and migrations.
- Root config files: Tooling configuration (Next.js, TypeScript, Tailwind, etc.).

Refer to comments inside each file for a short description of its intended purpose.

## Roadmap Snapshot

The next major milestone is a **Buddy Goal Planning** feature that lets two users coordinate shared goals in addition to individual stakes. Planned work includes:

- Buddy invitations and acceptance flow so partners can link accounts.
- Shared goal model with ownership, due dates, and progress notes.
- Dashboard and dedicated buddy page surfacing joint goals alongside personal sessions.
- Additional validation, authorization, and end-to-end tests covering the new lifecycle.

See `docs/progress.md` for the detailed status log and expanded task list.
