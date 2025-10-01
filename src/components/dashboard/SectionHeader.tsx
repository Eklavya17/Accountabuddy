import { type ReactNode } from "react";

import { cn } from "@/utils/cn";

type SectionHeaderProps = {
	title: string;
	description?: string;
	actions?: ReactNode;
	align?: "start" | "center";
	className?: string;
};

export function SectionHeader({ title, description, actions, align = "start", className }: SectionHeaderProps) {
	return (
		<div
			className={cn(
				"flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
				align === "center" && "items-center text-center sm:text-left",
				className,
			)}
		>
			<div className={cn("space-y-2", align === "center" && "mx-auto max-w-2xl")}
			>
				<h2 className="font-heading text-2xl font-semibold text-neutral-900 sm:text-3xl">{title}</h2>
				{description && <p className="text-sm text-neutral-500 sm:text-base">{description}</p>}
			</div>
			{actions && <div className="flex flex-wrap items-center gap-3 sm:justify-end">{actions}</div>}
		</div>
	);
}
