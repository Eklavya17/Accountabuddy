"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

import { Button } from "@/components/ui/Button";

type AppShellProps = {
	children: React.ReactNode;
};

export function AppShell({ children }: AppShellProps) {
	const { data: session } = useSession();

	return (
		<div className="min-h-screen bg-slate-950 text-slate-50">
			<header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
				<div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
					<div className="flex items-center gap-6">
						<Link href="/dashboard" className="text-lg font-semibold">
							AccountaBuddy
						</Link>
						<nav className="hidden gap-4 text-sm md:flex">
							<Link className="hover:text-blue-300" href="/dashboard">
								Dashboard
							</Link>
							<Link className="hover:text-blue-300" href="/users">
								Users
							</Link>
							<Link className="hover:text-blue-300" href="/profile">
								Profile
							</Link>
						</nav>
					</div>
								<div className="flex items-center gap-3">
									{session?.user?.email && (
										<span className="hidden text-sm text-slate-300 sm:inline">
											{session.user.email}
										</span>
									)}
									{session ? (
										<Button
											variant="outline"
											size="sm"
											onClick={async () => {
												await signOut({ callbackUrl: "/" });
											}}
										>
											Sign out
										</Button>
									) : null}
								</div>
				</div>
			</header>
			<main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
		</div>
	);
}
