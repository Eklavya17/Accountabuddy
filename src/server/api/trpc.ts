import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";

import type { SessionWithUser } from "@/types/session";

import type { Context } from "./context";

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape }) {
    return shape;
  },
});

type AuthenticatedContext = {
  session: SessionWithUser;
  prisma: Context["prisma"];
};

/**
 * Factory helper for building routers that share the common context and transformers.
 */
export const createTRPCRouter = t.router;
/**
 * Procedure helper for unauthenticated endpoints.
 */
export const publicProcedure = t.procedure;

/**
 * Middleware that ensures a session with a user id exists before proceeding.
 */
const enforceUserIsAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.session || !ctx.session.user?.id) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  return next({
    ctx: {
      session: ctx.session,
      prisma: ctx.prisma,
    } satisfies AuthenticatedContext,
  });
});

/**
 * Procedure helper for endpoints that require an authenticated user.
 */
export const protectedProcedure = t.procedure.use(enforceUserIsAuthed);

export type { AuthenticatedContext };
