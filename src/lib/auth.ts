import { getServerSession, type Session } from "next-auth";

import { authOptions } from "@/server/auth/config";
import type { SessionWithUser } from "@/types/session";

/**
 * Convenience wrapper to fetch the current authenticated session on the server.
 */
export const getServerAuthSession = async () =>
	(await getServerSession(authOptions)) as SessionWithUser | null;

export type { Session };
export type { SessionWithUser } from "@/types/session";
