"use client";

import { useMemo } from "react";

import { DashboardView } from "@/components/dashboard/DashboardView";
import { trpc, groupGoalsByActivity } from "@/lib/trpc";

export function DashboardClient() {
	const utils = trpc.useUtils();

	const stakeQuery = trpc.stake.getMyStake.useQuery();
	const activeSessionQuery = trpc.session.getActiveSession.useQuery(undefined, {
		refetchInterval: 10_000,
	});
	const historyQuery = trpc.session.getSessionHistory.useQuery({ limit: 5 });
	const buddySummaryQuery = trpc.buddy.listConnections.useQuery(undefined, {
		refetchInterval: 30_000,
	});
	const sharedGoalsQuery = trpc.goal.listSharedGoals.useQuery(undefined, {
		refetchInterval: 30_000,
	});

	const clockInMutation = trpc.session.clockIn.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.session.getActiveSession.invalidate(),
				utils.session.getSessionHistory.invalidate(),
			]);
		},
	});

	const clockOutMutation = trpc.session.clockOut.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.session.getActiveSession.invalidate(),
				utils.session.getSessionHistory.invalidate(),
			]);
		},
	});

	const buddySummary = buddySummaryQuery.data;
	const acceptedCount = buddySummary?.accepted.length ?? 0;
	const incomingCount = buddySummary?.pendingIncoming.length ?? 0;
	const outgoingCount = buddySummary?.pendingOutgoing.length ?? 0;
	const openInviteCount = incomingCount + outgoingCount;

	const groupedGoals = useMemo(() => {
		if (!sharedGoalsQuery.data) {
			return null;
		}
		return groupGoalsByActivity(sharedGoalsQuery.data);
	}, [sharedGoalsQuery.data]);

	const totalGoalCount = sharedGoalsQuery.data?.length ?? 0;

	const sessionError = clockInMutation.error?.message ?? clockOutMutation.error?.message ?? null;
	const isClocking = clockInMutation.isPending || clockOutMutation.isPending;

	const focusMinutes = useMemo(() => {
		if (!historyQuery.data) {
			return 0;
		}
		return historyQuery.data.reduce((acc, entry) => {
			if (!entry.endedAt) {
				return acc;
			}
			const duration = (entry.endedAt.getTime() - entry.startedAt.getTime()) / 60000;
			return duration > 0 ? acc + duration : acc;
		}, 0);
	}, [historyQuery.data]);

	const heroStats = {
		activeBuddies: acceptedCount,
		activeGoals: groupedGoals?.active.length ?? 0,
		overdueGoals: groupedGoals?.overdue.length ?? 0,
		completedGoals: groupedGoals?.completed.length ?? 0,
		openInvites: openInviteCount,
		totalGoals: totalGoalCount,
		focusMinutes,
	};

	return (
		<DashboardView
			heroStats={heroStats}
			session={{
				status: activeSessionQuery.status,
				activeSession: activeSessionQuery.data,
				isClocking,
				onClockIn: () => clockInMutation.mutate(),
				onClockOut: () => clockOutMutation.mutate(),
				error: sessionError,
			}}
			stake={{
				status: stakeQuery.status,
				stake: stakeQuery.data,
			}}
			history={{
				status: historyQuery.status,
				sessions: historyQuery.data ?? [],
			}}
			buddies={{
				status: buddySummaryQuery.status,
				summary: buddySummary,
				counts: {
					incoming: incomingCount,
					outgoing: outgoingCount,
				},
			}}
			goals={{
				status: sharedGoalsQuery.status,
				grouped: groupedGoals,
				total: totalGoalCount,
			}}
		/>
	);
}
