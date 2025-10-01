import { cva } from "class-variance-authority";

/**
 * Shared Tailwind variants for the primary button component and Link styling.
 */
export const buttonVariants = cva(
	"inline-flex items-center justify-center rounded-full text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-25 disabled:pointer-events-none disabled:opacity-40",
	{
		variants: {
			variant: {
				default:
					"bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 text-white shadow-[0_20px_40px_rgba(37,99,235,0.35)] hover:from-blue-400 hover:via-indigo-500 hover:to-purple-500",
				primary:
					"bg-primary-500 text-white shadow-dashboard-pop hover:bg-primary-600",
				secondary:
					"bg-surface-strong text-neutral-800 shadow-dashboard-card hover:shadow-dashboard-pop",
				muted:
					"border border-neutral-200 bg-surface-subtle text-neutral-600 hover:border-neutral-300 hover:text-neutral-800 hover:bg-surface-strong",
				outline:
					"border border-white/15 bg-white/5 text-slate-100 shadow-[0_10px_30px_rgba(15,23,42,0.45)] hover:border-white/40 hover:bg-white/10",
				ghost: "text-slate-300 hover:text-white hover:bg-white/10",
				soft: "bg-slate-100/10 text-slate-200 hover:bg-slate-100/20",
			},
			size: {
				default: "h-11 px-6",
				sm: "h-9 px-4 text-xs",
				lg: "h-12 px-8 text-base", 
				icon: "h-10 w-10",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);
