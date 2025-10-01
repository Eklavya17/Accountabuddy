import { SessionStatus } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "../trpc";

/**
 * Work session router handles starting, stopping, and listing focus sessions for a user.
 */
export const workSessionRouter = createTRPCRouter({
	/**
	 * Returns the most recent active session if the user is currently clocked in.
	 */
	getActiveSession: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session!.user!.id;

		return ctx.prisma.workSession.findFirst({
			where: {
				userId,
				status: SessionStatus.ACTIVE,
			},
			orderBy: { startedAt: "desc" },
		});
	}),

	/**
	 * Retrieves a paginated list of prior sessions for activity history charts.
	 */
	getSessionHistory: protectedProcedure
		.input(z.object({ limit: z.number().min(1).max(50).default(10) }).optional())
		.query(async ({ ctx, input }) => {
			const userId = ctx.session!.user!.id;
			const limit = input?.limit ?? 10;

			return ctx.prisma.workSession.findMany({
				where: { userId },
				orderBy: { startedAt: "desc" },
				take: limit,
			});
		}),

	/**
	 * Starts a new active session, optionally linking it to a chosen stake.
	 */
	clockIn: protectedProcedure
		.input(z.object({ stakeId: z.string().optional() }).optional())
		.mutation(async ({ ctx, input }) => {
			const userId = ctx.session!.user!.id;

			const existing = await ctx.prisma.workSession.findFirst({
				where: {
					userId,
					status: SessionStatus.ACTIVE,
				},
			});

			if (existing) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "You already have an active session.",
				});
			}

			const stakeId = input?.stakeId
				? input.stakeId
				: (await ctx.prisma.stake.findFirst({ where: { userId } }))?.id ?? null;

			return ctx.prisma.workSession.create({
				data: {
					userId,
					stakeId: stakeId ?? undefined,
					status: SessionStatus.ACTIVE,
				},
			});
		}),

	/**
	 * Ends the current active session and stamps it with a completion timestamp.
	 */
	clockOut: protectedProcedure.mutation(async ({ ctx }) => {
		const userId = ctx.session!.user!.id;

		const active = await ctx.prisma.workSession.findFirst({
			where: {
				userId,
				status: SessionStatus.ACTIVE,
			},
			orderBy: { startedAt: "desc" },
		});

		if (!active) {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "No active session to stop.",
			});
		}

		return ctx.prisma.workSession.update({
			where: { id: active.id },
			data: {
				status: SessionStatus.COMPLETED,
				endedAt: new Date(),
			},
		});
	}),
});
