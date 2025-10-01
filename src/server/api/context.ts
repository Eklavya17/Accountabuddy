import { getServerAuthSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { SessionWithUser } from "@/types/session";

export type Context = {
	session: SessionWithUser | null;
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
