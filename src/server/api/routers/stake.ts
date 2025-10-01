import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "../trpc";

/**
 * Stake router manages accountability commitments and monetary stakes.
 */
export const stakeRouter = createTRPCRouter({
	/**
	 * Fetches the most recent stake record for the authenticated user.
	 */
	getMyStake: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session!.user!.id;

		return ctx.prisma.stake.findFirst({
			where: { userId },
			orderBy: { createdAt: "desc" },
		});
	}),

	/**
	 * Creates or updates the user's active stake with the provided commitment details.
	 */
	upsertStake: protectedProcedure
		.input(
			z.object({
				goal: z.string().min(1),
				amountCents: z.number().min(0),
				plannedDurationMinutes: z.number().min(0).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session!.user!.id;

			const stake = await ctx.prisma.stake.findFirst({ where: { userId } });

			if (stake) {
				return ctx.prisma.stake.update({
					where: { id: stake.id },
					data: {
						goal: input.goal,
						amountCents: input.amountCents,
						plannedDurationMinutes: input.plannedDurationMinutes,
					},
				});
			}

			return ctx.prisma.stake.create({
				data: {
					userId,
					goal: input.goal,
					amountCents: input.amountCents,
					plannedDurationMinutes: input.plannedDurationMinutes,
				},
			});
		}),
});
