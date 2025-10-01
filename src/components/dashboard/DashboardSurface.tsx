import { type ReactNode } from "react";

import { cn } from "@/utils/cn";

type DashboardSurfaceProps = {
	children: ReactNode;
	className?: string;
	containerClassName?: string;
};

/**
 * Provides the light, softly textured backdrop used across the dashboard views.
 * Wrap the main dashboard content with this surface to inherit the Square-inspired aesthetic
 * without altering global body styles.
 */
export function DashboardSurface({ children, className, containerClassName }: DashboardSurfaceProps) {
	return (
		<div
			className={cn(
				"relative min-h-screen w-full bg-surface/80 text-neutral-900",
				"before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-dashboard-spotlight before:opacity-80",
				"after:pointer-events-none after:absolute after:-right-24 after:top-32 after:-z-10 after:h-96 after:w-96 after:rounded-full after:bg-primary-200/40 after:blur-3xl",
				className,
			)}
		>
			<div
				className={cn(
					"relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-20 pt-16 sm:px-10 lg:px-16",
					containerClassName,
				)}
			>
				{children}
			</div>
		</div>
	);
}
