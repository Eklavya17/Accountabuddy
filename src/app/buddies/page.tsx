import { redirect } from "next/navigation";

import { AppShell } from "@/components/navigation/AppShell";
import { getServerAuthSession } from "@/lib/auth";

import { BuddiesClient } from "./BuddiesClient";

export default async function BuddiesPage() {
	const session = await getServerAuthSession();

	if (!session) {
		redirect("/login");
	}

	return (
		<AppShell>
			<div className="space-y-6">
				<div>
					<h1 className="text-2xl font-semibold text-slate-100">Buddy goals</h1>
					<p className="text-sm text-slate-400">
						Manage invitations, accept partners, and track shared accountability goals.
					</p>
				</div>
				<BuddiesClient />
			</div>
		</AppShell>
	);
}
