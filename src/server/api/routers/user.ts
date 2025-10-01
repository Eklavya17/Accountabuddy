import { TRPCError } from "@trpc/server";
import { hash } from "bcrypt";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";

/**
 * User router responsible for registration, self lookups, and directory listings.
 */
export const userRouter = createTRPCRouter({
	/**
	 * Registers a new account and returns the minimal user payload for the client.
	 */
	register: publicProcedure
		.input(
			z.object({
				email: z.string().email(),
				password: z.string().min(8, "Password must be at least 8 characters"),
				name: z.string().min(1, "Name is required"),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const existing = await ctx.prisma.user.findUnique({
				where: { email: input.email.toLowerCase() },
			});

			if (existing) {
				throw new TRPCError({ code: "CONFLICT", message: "User already exists" });
			}

			const passwordHash = await hash(input.password, 12);

			const user = await ctx.prisma.user.create({
				data: {
					email: input.email.toLowerCase(),
					name: input.name,
					passwordHash,
				},
				select: {
					id: true,
					email: true,
					name: true,
				},
			});

			return user;
		}),

	/**
	 * Returns the authenticated user's profile along with their most recent stake.
	 */
	getSelf: protectedProcedure.query(async ({ ctx }) => {
		const userId = ctx.session!.user!.id;

		const user = await ctx.prisma.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				name: true,
				stakes: {
					orderBy: { createdAt: "desc" },
					take: 1,
				},
			},
		});

		return user;
	}),

	/**
	 * Lists other users for display in the teammate directory, excluding the current user.
	 */
	list: protectedProcedure.query(async ({ ctx }) => {
		const currentId = ctx.session!.user!.id;

		return ctx.prisma.user.findMany({
			where: {
				NOT: { id: currentId },
			},
			select: {
				id: true,
				name: true,
				email: true,
			},
			orderBy: { createdAt: "desc" },
		});
	}),
});
