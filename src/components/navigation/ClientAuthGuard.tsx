"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import type { SessionWithUser } from "@/types/session";

type ClientAuthGuardProps = {
  children: (session: SessionWithUser) => ReactNode;
  fallback?: ReactNode;
  redirectTo?: string;
};

export function ClientAuthGuard({
  children,
  fallback,
  redirectTo = "/login",
}: ClientAuthGuardProps) {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(redirectTo);
    }
  }, [redirectTo, router, status]);

  if (status === "loading") {
    return (
      fallback ?? (
        <div className="flex items-center justify-center py-10 text-sm text-slate-400">
          Checking your session...
        </div>
      )
    );
  }

  if (!session?.user?.id) {
    return null;
  }

  return <>{children({ ...session, user: session.user } as SessionWithUser)}</>;
}
