import { createTRPCRouter } from "./trpc";
import { userRouter } from "./routers/user";
import { stakeRouter } from "./routers/stake";
import { workSessionRouter } from "./routers/session";

/**
 * Combined application router wiring together all domain-specific routers.
 */
export const appRouter = createTRPCRouter({
	user: userRouter,
	stake: stakeRouter,
	session: workSessionRouter,
});

export type AppRouter = typeof appRouter;
