import { cn } from "@/utils/cn";

type ProgressBarProps = {
	value: number;
	max?: number;
	className?: string;
	indicatorClassName?: string;
	label?: string;
};

export function ProgressBar({ value, max = 100, className, indicatorClassName, label }: ProgressBarProps) {
	const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

	return (
		<div className={cn("space-y-2", className)}>
			{label && <span className="text-xs font-medium uppercase tracking-[0.24em] text-neutral-400">{label}</span>}
			<div className="h-3 rounded-full bg-neutral-100">
				<div
					className={cn(
						"h-full rounded-full bg-gradient-to-r from-primary-400 via-primary-500 to-accent-400 shadow-[0_10px_25px_rgba(99,102,241,0.35)] transition-all",
						indicatorClassName,
					)}
					style={{ width: `${percentage}%` }}
				/>
			</div>
		</div>
	);
}
