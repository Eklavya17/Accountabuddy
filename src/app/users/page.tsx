import { redirect } from "next/navigation";

import { AppShell } from "@/components/navigation/AppShell";
import { getServerAuthSession } from "@/lib/auth";

import { UsersClient } from "./UsersClient";

export default async function UsersDirectoryPage() {
  const session = await getServerAuthSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Find a buddy</h1>
          <p className="text-sm text-slate-400">
            Connect with other people staking their productivity.
          </p>
        </div>
        <UsersClient />
      </div>
    </AppShell>
  );
}
