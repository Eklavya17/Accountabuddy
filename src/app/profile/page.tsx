import { redirect } from "next/navigation";

import { AppShell } from "@/components/navigation/AppShell";
import { getServerAuthSession } from "@/lib/auth";

import { ProfileClient } from "./ProfileClient";

export default async function ProfilePage() {
  const session = await getServerAuthSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">Profile</h1>
          <p className="text-sm text-slate-400">
            Update your accountability goal and mock cash commitment.
          </p>
        </div>
        <ProfileClient />
      </div>
    </AppShell>
  );
}
