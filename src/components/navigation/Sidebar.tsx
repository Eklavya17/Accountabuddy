"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/utils/cn";
import {
	LayoutDashboard,
	Users,
	Goal,
	User,
	Settings,
	LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "../ui/Button";

const mainNav = [
	{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
	{ href: "/buddies", label: "Buddy Goals", icon: Goal },
	{ href: "/users", label: "Users", icon: Users },
	{ href: "/profile", label: "Profile", icon: User },
];

const secondaryNav = [
	{ href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
	const pathname = usePathname();

	return (
		<aside className="flex h-screen w-64 flex-col border-r border-neutral-200 bg-white">
			<div className="border-b border-neutral-200 p-6">
				<Link
					href="/dashboard"
					className="flex items-center gap-2 text-lg font-semibold tracking-tight"
				>
					<span className="rounded-full bg-gradient-to-r from-blue-500 to-purple-500 px-3 py-1 text-xs font-semibold uppercase text-white/90">
						AB
					</span>
					<span>AccountaBuddy</span>
				</Link>
			</div>

			<nav className="flex-1 space-y-4 p-4">
				<div className="space-y-1">
					<h3 className="px-2 text-xs font-semibold uppercase text-neutral-400">
						Main Menu
					</h3>
					{mainNav.map((item) => (
						<Link
							key={item.label}
							href={item.href}
							className={cn(
								"flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-primary-50",
								pathname === item.href &&
									"bg-primary-50 text-primary-600",
							)}
						>
							<item.icon className="h-5 w-5" />
							<span>{item.label}</span>
						</Link>
					))}
				</div>
				<div className="space-y-1">
					<h3 className="px-2 text-xs font-semibold uppercase text-neutral-400">
						Teams
					</h3>
					{/* Placeholder for teams */}
					<div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700">
						<div className="h-5 w-5 rounded-full bg-rose-200" />
						<span>Design Team</span>
					</div>
					<div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700">
						<div className="h-5 w-5 rounded-full bg-sky-200" />
						<span>Engineering</span>
					</div>
				</div>
			</nav>

			<div className="border-t border-neutral-200 p-4">
				<div className="space-y-1">
					{secondaryNav.map((item) => (
						<Link
							key={item.label}
							href={item.href}
							className={cn(
								"flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-primary-50",
								pathname === item.href &&
									"bg-primary-50 text-primary-600",
							)}
						>
							<item.icon className="h-5 w-5" />
							<span>{item.label}</span>
						</Link>
					))}
					<Button
						variant="ghost"
						size="sm"
						className="w-full justify-start px-3 text-neutral-700"
						onClick={async () => {
							await signOut({ callbackUrl: "/" });
						}}
					>
						<LogOut className="mr-3 h-5 w-5" />
						Sign out
					</Button>
				</div>
			</div>
		</aside>
	);
}
