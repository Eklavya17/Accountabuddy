"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/Button";

import { ClientAuthGuard } from "./ClientAuthGuard";

type AppShellProps = {
	children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
	return (
		<ClientAuthGuard
			fallback={
				<div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
					Loading your workspace...
				</div>
			}
		>
			{(session) => (
				<div className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-50">
					<div className="pointer-events-none absolute inset-0">
						<div className="absolute -left-32 top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
						<div className="absolute right-[-10%] top-[-10%] h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />
						<div className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-500/10 blur-3xl" />
					</div>
					<div className="relative">
						<header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
							<div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
								<div className="flex items-center gap-8">
									<Link href="/dashboard" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
										<span className="rounded-full bg-gradient-to-r from-blue-500 to-purple-500 px-3 py-1 text-xs font-semibold uppercase text-white/90">
											AB
										</span>
										<span>AccountaBuddy</span>
									</Link>
									<nav className="hidden items-center gap-3 text-sm font-medium text-slate-300 md:flex">
										<Link className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white" href="/dashboard">
											Dashboard
										</Link>
										<Link className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white" href="/buddies">
											Buddy goals
										</Link>
										<Link className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white" href="/users">
											Users
										</Link>
										<Link className="rounded-full px-4 py-2 transition hover:bg-white/10 hover:text-white" href="/profile">
											Profile
										</Link>
									</nav>
								</div>
								<div className="flex items-center gap-4">
									{session.user.email && (
										<span className="hidden text-sm text-slate-300 sm:inline">
											{session.user.email}
										</span>
									)}
									<Button
										variant="outline"
										size="sm"
										onClick={async () => {
											await signOut({ callbackUrl: "/" });
										}}
									>
										Sign out
									</Button>
								</div>
							</div>
						</header>
						<main className="mx-auto max-w-6xl px-6 py-12">{children}</main>
					</div>
				</div>
			)}
		</ClientAuthGuard>
	);
}
