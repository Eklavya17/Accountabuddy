import { redirect } from "next/navigation";

import { AppShell } from "@/components/navigation/AppShell";
import { getServerAuthSession } from "@/lib/auth";

import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getServerAuthSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <AppShell>
      <DashboardClient />
    </AppShell>
  );
}
