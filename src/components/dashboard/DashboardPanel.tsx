import { type ComponentPropsWithoutRef, type ElementType, type ReactNode } from "react";

import { cn } from "@/utils/cn";

type DashboardPanelProps<T extends ElementType> = {
	as?: T;
	children: ReactNode;
	className?: string;
	padding?: "md" | "lg";
	variant?: "solid" | "muted" | "transparent";
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children" | "className" | "padding" | "variant">;

const VARIANT_CLASSES: Record<NonNullable<DashboardPanelProps<ElementType>["variant"]>, string> = {
	solid: "border border-neutral-200/70 bg-surface-strong shadow-dashboard-card",
	muted: "border border-neutral-100/80 bg-surface rounded-3xl shadow-dashboard-soft",
	transparent: "border border-transparent bg-white/80 backdrop-blur-xl shadow-dashboard-soft",
};

const PADDING_MAP: Record<NonNullable<DashboardPanelProps<ElementType>["padding"]>, string> = {
	md: "p-6 sm:p-7",
	lg: "p-7 sm:p-9",
};

export function DashboardPanel<T extends ElementType = "section">({
	as,
	children,
	className,
	padding = "lg",
	variant = "solid",
	...rest
}: DashboardPanelProps<T>) {
	const Component = (as ?? "section") as ElementType;

	return (
		<Component
			className={cn(
				"dashboard-panel relative overflow-hidden rounded-3xl transition-shadow duration-200",
				VARIANT_CLASSES[variant],
				PADDING_MAP[padding],
				"hover:shadow-dashboard-pop",
				className,
			)}
			{...rest}
		>
			{children}
		</Component>
	);
}
