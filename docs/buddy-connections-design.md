# Buddy Connections Feature Design

_Last updated: October 1, 2025_

## 1. Problem Statement
Users need a first-class way to discover and connect with accountability partners before they can plan shared goals. Today the product assumes buddy pairs already exist, blocking teams from inviting new members, managing requests, or bootstrapping goals collaboratively. The feature should introduce a complete buddy lifecycle: discovering teammates, sending/receiving invites, approving/declining, and creating shared goals once paired.

## 2. Goals & Success Criteria
- **Invite flow:** Authenticated users can invite another registered user to become a buddy. The recipient can accept or decline.
- **Connection overview:** Both parties see pending and accepted buddies with clear statuses and timestamps.
- **Goal enablement:** Once a pair is accepted, either member can create shared goals tied to that partnership.
- **Feedback:** All critical actions (send, accept, decline, create goal) return meaningful UI feedback and handle error states gracefully.
- **Security:** Only authenticated users can act. Users cannot invite themselves or spam duplicates.
- **Observability:** Basic metrics and events exist to monitor adoption (invite sent, accepted, declined, goal created).

### Non-Goals
- Email notifications or external messaging
- Real-time websockets for invite updates (polling/invalidations are acceptable)
- Deleting buddies or revoking partnerships after acceptance (can be a follow-up)

## 3. User Stories
1. **As a registered user**, I can browse other users and send an invite to pair with them.
2. **As an invited user**, I can view incoming requests, accept or decline, and see confirmation.
3. **As a paired buddy**, I can review my partnerships, inspect goal stats, and launch the “create shared goal” flow.
4. **As a product owner**, I can verify that the invite lifecycle is covered by automated tests and documented for team onboarding.

## 4. Current State Assessment
- **API:** tRPC routers (`buddyRouter`, `goalRouter`) already expose endpoints for listing connections, sending invites, responding, and creating goals. Validation is centralized via Zod schemas.
- **UI:** `/users` exposes invite buttons, `/buddies` shows pending/accepted lists and allows goal creation. However, the user experience is incomplete: stake selection is manual, empty states need clarity, and there is no dedicated design documentation. Testing is missing.
- **Docs:** `progress.md` mentions buddy features, but there is no formal design spec outlining workflows or acceptance criteria.

## 5. Proposed Experience
### 5.1 Entry Points
- **Users Directory (`/users`):** Primary place to send new invites. Shows invite status, disables actions when pending/connected.
- **Buddy Hub (`/buddies`):** Central dashboard for pending incoming/outgoing invites, accepted pairs, goal creation, and goal management.
- **Dashboard Snapshot (`/dashboard`):** Surface counts for accepted/pending buddies and quick links to the Buddy Hub.

### 5.2 Flows
1. **Send Invite**
   - CTA “Invite to buddy” visible for eligible users.
   - Mutation `buddy.sendInvite` async call with loading state, success toast, error banner for conflicts (duplicate, already paired).

2. **Respond to Invite**
   - Incoming invites list with accept/decline buttons. Buttons disabled while mutation pending.
   - Success states update lists via React Query invalidations.

3. **Create Shared Goal**
   - Form restricted to accepted pairs. Enhancements: replace manual stake ID with dropdown of user-owned stakes; show due date helper text.
   - On submit, goal list refreshes and success banner shown.

4. **Review Goals**
   - Goals grouped by status (overdue/active/completed). Provide quick filters and top-level stats per buddy pair.

### 5.3 Edge Cases & Validation
- Self-invite protection.
- Duplicate pending invite detection (any direction).
- Decline -> re-invite allowed after cooldown (already handled by API returning to pending).
- Goal creation only inside ACCEPTED pairs.
- Stake selection only among participants.

## 6. Technical Implementation
### 6.1 Frontend
- Refine `UsersClient` and `BuddiesClient` components to ensure complete UX (stake selector, error messaging, loading skeletons).
- Introduce shared UI primitives: toast/banner utilities, skeleton loaders, select components.
- Guard all authenticated pages with `ClientAuthGuard` (already done) to prevent flicker.

### 6.2 Backend
- Existing tRPC routers remain primary API layer; no schema changes required.
- Add analytics/event hooks (optional) via a lightweight telemetry utility that logs to console for now (future integration with actual analytics).

### 6.3 Data & Prisma
- Diagram existing tables (`User`, `BuddyPair`, `Goal`, `GoalParticipant`, `GoalUpdate`, `Stake`). No schema changes anticipated.
- Ensure indexes support frequent lookups: `BuddyPair.initiatorId_partnerId` (unique), `Goal.pairId` (already present), `GoalUpdate.goalId`.

## 7. Testing Strategy
- **Unit/Integration (Vitest + Prisma Test Client):**
  - buddyRouter: send invite, duplicate handling, accept invite, decline invite.
  - goalRouter: create goal success, unauthorized pair, invalid stake.
- **Component Tests (React Testing Library):**
  - UsersClient: renders states, disables buttons accordingly.
  - BuddiesClient: handles banners, create goal form validation, status update flow.
- **E2E (Playwright or Cypress):**
  - Happy path from invite to goal creation using seeded users.

## 8. Telemetry & Metrics
- Track counts for invites sent/accepted/declined, goals created per pair.
- Expose metrics via simple logging wrapper initially; integrate with external analytics later.

## 9. Rollout Plan
1. Finalize UX polish and testing instrumentation.
2. Merge behind feature flag if needed (`NEXT_PUBLIC_FEATURE_BUDDY_GOALS` for gating UI).
3. Deploy to staging, run smoke tests with seeded accounts.
4. Collect feedback, update docs, enable in production.

## 10. Documentation
- Update `README.md` with buddy workflow instructions, local testing steps, and seeded credentials.
- Keep `docs/progress.md` in sync with milestone completion.
- Add “How-To” doc: `docs/howto/buddy-workflow.md` (future task).

## 11. Open Questions
- Should we allow invite messaging (personal note) at send time?
- Do we need rate limiting to prevent invite spam?
- How should we handle breaking a buddy connection (unpairing)?
- Are goals shared across multiple buddies or strictly one-to-one pairs?

---
**Next Steps:** Implement UX refinements, add automated tests, and update documentation per this design before declaring the buddy goal checkpoint complete.
