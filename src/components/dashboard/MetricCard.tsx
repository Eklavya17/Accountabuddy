import { type ReactNode } from "react";

import { cn } from "@/utils/cn";

type MetricCardTone = "default" | "positive" | "warning" | "critical" | "info";

type MetricCardProps = {
	label: string;
	value: ReactNode;
	description?: string;
	tone?: MetricCardTone;
	icon?: ReactNode;
	trend?: ReactNode;
	className?: string;
};

const TONE_BG: Record<MetricCardTone, string> = {
	default: "bg-white",
	positive: "bg-emerald-50",
	warning: "bg-amber-50",
	critical: "bg-rose-50",
	info: "bg-primary-50",
};

const TONE_ACCENT: Record<MetricCardTone, string> = {
	default: "text-neutral-500",
	positive: "text-emerald-500",
	warning: "text-amber-500",
	critical: "text-rose-500",
	info: "text-primary-500",
};

export function MetricCard({ label, value, description, tone = "default", icon, trend, className }: MetricCardProps) {
	return (
		<div
			className={cn(
				"relative overflow-hidden rounded-3xl border border-neutral-200/70 p-6 shadow-dashboard-soft",
				TONE_BG[tone],
				className,
			)}
		>
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-1">
					<p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-400">{label}</p>
					<div className="text-3xl font-semibold text-neutral-900">{value}</div>
					{description && <p className="text-sm text-neutral-500">{description}</p>}
				</div>
				{icon && <div className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", TONE_BG[tone], "shadow-sm")}>{icon}</div>}
			</div>
			{trend && <div className={cn("mt-4 text-xs font-medium", TONE_ACCENT[tone])}>{trend}</div>}
		</div>
	);
}
