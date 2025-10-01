import { createTRPCRouter } from "./trpc";
import { userRouter } from "./routers/user";
import { stakeRouter } from "./routers/stake";
import { workSessionRouter } from "./routers/session";
import { buddyRouter } from "./routers/buddy";
import { goalRouter } from "./routers/goal";

/**
 * Combined application router wiring together all domain-specific routers.
 */
export const appRouter = createTRPCRouter({
	user: userRouter,
	stake: stakeRouter,
	session: workSessionRouter,
	buddy: buddyRouter,
	goal: goalRouter,
});

export type AppRouter = typeof appRouter;
