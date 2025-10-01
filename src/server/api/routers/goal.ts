import { BuddyPairStatus, GoalKind, GoalRole } from "@prisma/client";
import { TRPCError } from "@trpc/server";

import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
	addGoalProgressNoteInputSchema,
	createGoalInputSchema,
	GoalStatusValue,
	updateGoalStatusInputSchema,
} from "../schemas/goal";

const readableGoalStatus: Record<GoalStatusValue, string> = {
	PLANNED: "Planned",
	IN_PROGRESS: "In progress",
	COMPLETED: "Completed",
	ARCHIVED: "Archived",
};

/**
 * Goal router governs the lifecycle of shared goals between buddy partners.
 */
export const goalRouter = createTRPCRouter({
	/**
	 * Lists all goals the authenticated user participates in, including metadata.
	 */
	listSharedGoals: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session.user.id;

		return ctx.prisma.goal.findMany({
			where: {
				participants: {
					some: { userId },
				},
			},
			include: {
				pair: {
					select: {
						id: true,
						status: true,
						initiatorId: true,
						partnerId: true,
						initiator: {
							select: { id: true, name: true, email: true },
						},
						partner: {
							select: { id: true, name: true, email: true },
						},
					},
				},
				participants: {
					include: {
						user: {
							select: { id: true, name: true, email: true },
						},
					},
				},
				stake: true,
				updates: {
					orderBy: { recordedAt: "desc" },
				},
			},
			orderBy: { createdAt: "desc" },
		});
	}),

	/**
	 * Creates a new shared goal within an accepted buddy pair.
	 */
	createGoal: protectedProcedure
		.input(createGoalInputSchema)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;
      const goalKind = input.kind ?? GoalKind.SHARED;

			const pair = await ctx.prisma.buddyPair.findFirst({
				where: {
					id: input.pairId,
					status: BuddyPairStatus.ACCEPTED,
					OR: [{ initiatorId: userId }, { partnerId: userId }],
				},
				select: {
					initiatorId: true,
					partnerId: true,
				},
			});

			if (!pair) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "You can only create goals within accepted buddy pairs you belong to.",
				});
			}

			let stakeId: string | undefined;

			if (goalKind === GoalKind.SHARED && input.stakeId) {
				const stake = await ctx.prisma.stake.findFirst({
					where: {
						id: input.stakeId,
						userId: { in: [pair.initiatorId, pair.partnerId] },
					},
					select: { id: true },
				});

				if (!stake) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: "Stake not found for this buddy pair.",
					});
				}

				stakeId = stake.id;
			}

			const otherUserId = pair.initiatorId === userId ? pair.partnerId : pair.initiatorId;

			const individualDetails = input.individualDetails;

			if (goalKind === GoalKind.INDIVIDUAL && !individualDetails) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Individual goals require personal commitments for both buddies.",
				});
			}

			const goal = await ctx.prisma.goal.create({
				data: {
					pairId: input.pairId,
					title: input.title,
					description: input.description,
					dueDate: input.dueDate,
					createdById: userId,
					stakeId,
					kind: goalKind,
					participants: {
						create: [
							{
								userId,
								role: GoalRole.OWNER,
								personalGoal: goalKind === GoalKind.INDIVIDUAL ? individualDetails?.initiatorGoal : undefined,
								wagerAmountCents:
									goalKind === GoalKind.INDIVIDUAL ? individualDetails?.initiatorWagerCents ?? undefined : undefined,
							},
							{
								userId: otherUserId,
								role: GoalRole.CONTRIBUTOR,
								personalGoal: goalKind === GoalKind.INDIVIDUAL ? individualDetails?.partnerGoal : undefined,
								wagerAmountCents:
									goalKind === GoalKind.INDIVIDUAL ? individualDetails?.partnerWagerCents ?? undefined : undefined,
							},
						],
					},
				},
				include: {
					pair: {
						select: {
							id: true,
							status: true,
							initiatorId: true,
							partnerId: true,
						},
					},
					participants: {
						include: {
							user: {
								select: { id: true, name: true, email: true },
							},
						},
					},
					stake: true,
					updates: true,
				},
			});

			return goal;
		}),

	/**
	 * Updates the status of a goal and records a timeline entry for the change.
	 */
	updateGoalStatus: protectedProcedure
		.input(updateGoalStatusInputSchema)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;

			const goal = await ctx.prisma.goal.findUnique({
				where: { id: input.goalId },
				select: {
					id: true,
					status: true,
					participants: {
						select: { userId: true },
					},
				},
			});

			const hasAccess = goal?.participants.some((participant: { userId: string }) => participant.userId === userId) ?? false;

			if (!goal || !hasAccess) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "You do not have permission to modify this goal.",
				});
			}

			const note = input.note ?? `Status updated to ${readableGoalStatus[input.status]}`;

			await ctx.prisma.goalUpdate.create({
				data: {
					goalId: goal.id,
					authorId: userId,
					note,
					status: input.status,
				},
			});

			await ctx.prisma.goal.update({
				where: { id: goal.id },
				data: { status: input.status },
			});

			return ctx.prisma.goal.findUnique({
				where: { id: goal.id },
				include: {
					pair: {
						select: {
							id: true,
							status: true,
							initiatorId: true,
							partnerId: true,
						},
					},
					participants: {
						include: {
							user: {
								select: { id: true, name: true, email: true },
							},
						},
					},
					stake: true,
					updates: {
						orderBy: { recordedAt: "desc" },
					},
				},
			});
		}),

	/**
	 * Adds a progress note to a goal without changing its status.
	 */
	addProgressNote: protectedProcedure
		.input(addGoalProgressNoteInputSchema)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;

			const goal = await ctx.prisma.goal.findUnique({
				where: { id: input.goalId },
				select: {
					id: true,
					participants: {
						select: { userId: true },
					},
				},
			});

			const hasAccess = goal?.participants.some((participant: { userId: string }) => participant.userId === userId) ?? false;

			if (!goal || !hasAccess) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "You do not have permission to comment on this goal.",
				});
			}

			await ctx.prisma.goalUpdate.create({
				data: {
					goalId: goal.id,
					authorId: userId,
					note: input.note,
				},
			});

			return ctx.prisma.goal.findUnique({
				where: { id: goal.id },
				include: {
					pair: {
						select: {
							id: true,
							status: true,
							initiatorId: true,
							partnerId: true,
						},
					},
					participants: {
						include: {
							user: {
								select: { id: true, name: true, email: true },
							},
						},
					},
					stake: true,
					updates: {
						orderBy: { recordedAt: "desc" },
					},
				},
			});
		}),
});
