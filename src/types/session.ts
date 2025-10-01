import type { Session } from "next-auth";

export type SessionWithUser = Session & {
  user: NonNullable<Session["user"]> & {
    id: string;
    email: string;
    name?: string | null;
  };
};
