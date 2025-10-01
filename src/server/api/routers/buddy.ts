import { BuddyPairStatus, GoalStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";

import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
	respondToBuddyInviteInputSchema,
	sendBuddyInviteInputSchema,
} from "../schemas/buddy";

/**
 * Buddy router manages invitations and accepted accountability partnerships.
 */
export const buddyRouter = createTRPCRouter({
	/**
	 * Returns a categorized view of the authenticated user's buddy connections.
	 */
	listConnections: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session.user.id;

		const pairs = await ctx.prisma.buddyPair.findMany({
			where: {
				OR: [{ initiatorId: userId }, { partnerId: userId }],
			},
			include: {
				initiator: {
					select: {
						id: true,
						name: true,
						email: true,
					},
				},
				partner: {
					select: {
						id: true,
						name: true,
						email: true,
					},
				},
				goals: {
					select: {
						id: true,
						title: true,
						status: true,
						dueDate: true,
						createdAt: true,
					},
					orderBy: { createdAt: "desc" },
				},
			},
			orderBy: { createdAt: "desc" },
		});

		const summary = {
			accepted: [] as Array<{
				id: string;
				status: BuddyPairStatus;
				createdAt: Date;
				updatedAt: Date;
				establishedAt: Date | null;
				buddy: {
					id: string;
					name: string | null;
					email: string;
				};
				goals: Array<{
					id: string;
					title: string;
					status: GoalStatus;
					dueDate: Date | null;
					createdAt: Date;
				}>;
			}>,
			pendingIncoming: [] as Array<{
				id: string;
				createdAt: Date;
				buddy: {
					id: string;
					name: string | null;
					email: string;
				};
			}>,
			pendingOutgoing: [] as Array<{
				id: string;
				createdAt: Date;
				buddy: {
					id: string;
					name: string | null;
					email: string;
				};
			}>,
		};

		for (const pair of pairs) {
			const isInitiator = pair.initiatorId === userId;
			const buddy = isInitiator ? pair.partner : pair.initiator;

			if (pair.status === BuddyPairStatus.ACCEPTED) {
				summary.accepted.push({
					id: pair.id,
					status: pair.status,
					createdAt: pair.createdAt,
					updatedAt: pair.updatedAt,
					establishedAt: pair.establishedAt,
					buddy,
					goals: pair.goals,
				});
				continue;
			}

			if (pair.status === BuddyPairStatus.PENDING) {
				const target = {
					id: pair.id,
					createdAt: pair.createdAt,
					buddy,
				};

				if (isInitiator) {
					summary.pendingOutgoing.push(target);
				} else {
					summary.pendingIncoming.push(target);
				}
			}
		}

		return summary;
	}),

	/**
	 * Sends a buddy invitation to another user, enforcing unique pending pairs.
	 */
	sendInvite: protectedProcedure
		.input(sendBuddyInviteInputSchema)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;

			if (userId === input.partnerId) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "You cannot invite yourself as a buddy.",
				});
			}

			const partner = await ctx.prisma.user.findUnique({
				where: { id: input.partnerId },
				select: { id: true },
			});

			if (!partner) {
				throw new TRPCError({ code: "NOT_FOUND", message: "User not found." });
			}

			const existing = await ctx.prisma.buddyPair.findFirst({
				where: {
					OR: [
						{ initiatorId: userId, partnerId: input.partnerId },
						{ initiatorId: input.partnerId, partnerId: userId },
					],
				},
			});

			if (existing) {
				if (existing.status === BuddyPairStatus.ACCEPTED) {
					throw new TRPCError({
						code: "CONFLICT",
						message: "You're already paired with this user.",
					});
				}

				if (existing.status === BuddyPairStatus.PENDING) {
					throw new TRPCError({
						code: "CONFLICT",
						message: "An invitation is already pending between you and this user.",
					});
				}

				if (existing.status === BuddyPairStatus.DECLINED && existing.initiatorId === userId) {
					return ctx.prisma.buddyPair.update({
						where: { id: existing.id },
						data: {
							status: BuddyPairStatus.PENDING,
							establishedAt: null,
						},
					});
				}
			}

			return ctx.prisma.buddyPair.create({
				data: {
					initiatorId: userId,
					partnerId: input.partnerId,
				},
			});
		}),

	/**
	 * Responds to an inbound invitation by accepting or declining it.
	 */
	respondToInvite: protectedProcedure
		.input(respondToBuddyInviteInputSchema)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session.user.id;

			const pair = await ctx.prisma.buddyPair.findUnique({
				where: { id: input.pairId },
			});

			if (!pair || pair.partnerId !== userId) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Invitation not found.",
				});
			}

			if (pair.status !== BuddyPairStatus.PENDING) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "This invitation has already been handled.",
				});
			}

			const status = input.action === "ACCEPT" ? BuddyPairStatus.ACCEPTED : BuddyPairStatus.DECLINED;

			return ctx.prisma.buddyPair.update({
				where: { id: pair.id },
				data: {
					status,
					establishedAt: status === BuddyPairStatus.ACCEPTED ? new Date() : null,
				},
			});
		}),
});
