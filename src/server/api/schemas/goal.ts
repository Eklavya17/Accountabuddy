import { z } from "zod";

/**
 * Common string helpers shared across goal-related schemas.
 */
const trimmedString = z.string().trim();

const optionalTrimmedString = trimmedString.transform((value) => value || undefined).optional();

/**
 * Optional due date that must live in the future when provided.
 */
const optionalFutureDate = z
	.coerce
	.date()
	.superRefine((value, context) => {
		const now = new Date();
		const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

		if (value < startOfToday) {
			context.addIssue({
				code: z.ZodIssueCode.custom,
				message: "Due date cannot be in the past.",
			});
		}
	})
	.optional();

const goalKindSchema = z.enum(["SHARED", "INDIVIDUAL"] as const);

const individualGoalDetailsSchema = z
	.object({
		initiatorGoal: trimmedString.min(1, "Describe your personal goal."),
		partnerGoal: trimmedString.min(1, "Describe your buddy's goal."),
		initiatorWagerCents: z
			.coerce
			.number()
			.min(0.01, "Your wager must be at least $0.01.")
			.max(1_000_000, "Your wager is unreasonably high.")
			.transform((value) => Math.round(value * 100)),
		partnerWagerCents: z
			.coerce
			.number()
			.min(0.01, "Buddy wager must be at least $0.01.")
			.max(1_000_000, "Buddy wager is unreasonably high.")
			.transform((value) => Math.round(value * 100)),
	})
	.strict();

/**
 * Schema for creating a shared buddy goal.
 */
export const createGoalInputSchema = z
	.object({
		pairId: trimmedString.min(1, "Buddy pair is required."),
		title: trimmedString.min(1, "Title is required.").max(120, "Title must be 120 characters or fewer."),
		description: optionalTrimmedString,
		dueDate: optionalFutureDate,
		stakeId: optionalTrimmedString,
		kind: goalKindSchema.default("SHARED"),
		individualDetails: individualGoalDetailsSchema.optional(),
	})
	.strict()
	.superRefine((value, context) => {
		if (value.kind === "INDIVIDUAL") {
			if (!value.individualDetails) {
				context.addIssue({
					code: z.ZodIssueCode.custom,
					message: "Provide personal goal details for each participant.",
					path: ["individualDetails"],
				});
			}
			if (value.stakeId) {
				context.addIssue({
					code: z.ZodIssueCode.custom,
					message: "Shared stake is not supported for individual wagers.",
					path: ["stakeId"],
				});
			}
		}
	});

/**
 * Schema for updating the status of a goal.
 */
export const updateGoalStatusInputSchema = z
	.object({
		goalId: trimmedString.min(1, "Goal id is required."),
		status: z.enum(["PLANNED", "IN_PROGRESS", "COMPLETED", "ARCHIVED"] as const),
		note: optionalTrimmedString,
	})
	.strict();

/**
 * Schema for adding a standalone progress note.
 */
export const addGoalProgressNoteInputSchema = z
	.object({
		goalId: trimmedString.min(1, "Goal id is required."),
		note: trimmedString.min(1, "Note cannot be empty.").max(1000, "Note must be 1000 characters or fewer."),
	})
	.strict();

export type CreateGoalInput = z.infer<typeof createGoalInputSchema>;
export type UpdateGoalStatusInput = z.infer<typeof updateGoalStatusInputSchema>;
export type AddGoalProgressNoteInput = z.infer<typeof addGoalProgressNoteInputSchema>;
export type GoalStatusValue = UpdateGoalStatusInput["status"];
