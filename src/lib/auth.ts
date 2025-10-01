import { getServerSession, type Session } from "next-auth";

import { authOptions } from "@/server/auth/config";

/**
 * Convenience wrapper to fetch the current authenticated session on the server.
 */
export const getServerAuthSession = () => getServerSession(authOptions);

export type { Session };
