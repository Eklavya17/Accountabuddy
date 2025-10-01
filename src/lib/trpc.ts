"use client";

import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { useMemo } from "react";
import superjson from "superjson";

import type { AppRouter } from "@/server/api/root";

/**
 * React bindings for the tRPC router, shared across the app.
 */
export const trpc = createTRPCReact<AppRouter>();

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;

/**
 * Domain-specific type aliases used by client components that consume the buddy/goal APIs.
 */
export type BuddyConnectionSummary = RouterOutputs["buddy"]["listConnections"];
export type AcceptedBuddyConnection = BuddyConnectionSummary["accepted"][number];
export type PendingBuddyInvitation = BuddyConnectionSummary["pendingIncoming"][number];
export type OutgoingBuddyInvitation = BuddyConnectionSummary["pendingOutgoing"][number];

export type SharedGoal = RouterOutputs["goal"]["listSharedGoals"][number];
export type GoalParticipant = SharedGoal["participants"][number];
export type GoalTimelineEntry = SharedGoal["updates"][number];
export type GoalStatusValue = SharedGoal["status"];

/**
 * Convenience helper that surfaces the most recent timeline entry for a goal if one exists.
 */
export const getLatestGoalUpdate = (goal: SharedGoal | null | undefined): GoalTimelineEntry | null => {
	if (!goal || goal.updates.length === 0) {
		return null;
	}

	return goal.updates[0] ?? null;
};

/**
 * Determines whether a goal is overdue relative to the provided reference date.
 */
export const isGoalOverdue = (goal: SharedGoal, referenceDate: Date = new Date()): boolean => {
	if (!goal.dueDate || goal.status === "COMPLETED" || goal.status === "ARCHIVED") {
		return false;
	}

	return goal.dueDate.getTime() < referenceDate.getTime();
};

/**
 * Groups shared goals into buckets that power dashboard summaries and tabs.
 */
export const groupGoalsByActivity = (goals: SharedGoal[], referenceDate: Date = new Date()) => {
	return goals.reduce(
		(acc, goal) => {
			if (goal.status === "COMPLETED" || goal.status === "ARCHIVED") {
				acc.completed.push(goal);
				return acc;
			}

			if (isGoalOverdue(goal, referenceDate)) {
				acc.overdue.push(goal);
				return acc;
			}

			acc.active.push(goal);
			return acc;
		},
		{ overdue: [] as SharedGoal[], active: [] as SharedGoal[], completed: [] as SharedGoal[] },
	);
};

export type GroupedGoals = ReturnType<typeof groupGoalsByActivity>;

/**
 * Resolve the best base URL for API calls depending on the current runtime environment.
 */
export const getBaseUrl = () => {
	if (typeof window !== "undefined") return "";
	if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
	return `http://localhost:${process.env.PORT ?? 3000}`;
};

/**
 * Instantiate a tRPC client configured with batching and superjson transforms.
 */
export const createTRPCClient = () =>
	trpc.createClient({
		links: [
			httpBatchLink({
				url: `${getBaseUrl()}/api/trpc`,
				transformer: superjson,
			}),
		],
	});

/**
 * Memoized hook that exposes a stable tRPC client instance for React Query providers.
 */
export const useTRPCClient = () => {
	const client = useMemo(() => createTRPCClient(), []);
	return client;
};
