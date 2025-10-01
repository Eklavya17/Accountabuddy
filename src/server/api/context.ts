import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type Context = {
	session: Awaited<ReturnType<typeof getServerAuthSession>>;
	prisma: typeof prisma;
};

/**
 * Lazily resolves the tRPC context for each request, wiring session data and Prisma.
 */
export const createTRPCContext = async () => {
	const session = await getServerAuthSession();

	return {
		session,
		prisma,
	} satisfies Context;
};
