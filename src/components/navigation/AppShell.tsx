"use client";

import type { ReactNode } from "react";

import { ClientAuthGuard } from "./ClientAuthGuard";
import { Sidebar } from "./Sidebar";

type AppShellProps = {
	children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
	return (
		<ClientAuthGuard
			fallback={
				<div className="flex min-h-screen items-center justify-center bg-neutral-100 text-neutral-800">
					Loading your workspace...
				</div>
			}
		>
			{(session) => (
				<div className="flex min-h-screen bg-white text-neutral-900">
					<Sidebar />
					<main className="flex-1 bg-neutral-50 p-8">{children}</main>
				</div>
			)}
		</ClientAuthGuard>
	);
}
