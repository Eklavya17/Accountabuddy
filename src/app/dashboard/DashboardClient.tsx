"use client";

import { formatDistanceToNow } from "date-fns";
import Link from "next/link";

import { Button } from "@/components/ui/Button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import {
	trpc,
	type GoalStatusValue,
	type SharedGoal,
	groupGoalsByActivity,
	isGoalOverdue,
} from "@/lib/trpc";
import { cn } from "@/utils/cn";

const goalStatusLabels: Record<GoalStatusValue, string> = {
	PLANNED: "Planned",
	IN_PROGRESS: "In progress",
	COMPLETED: "Completed",
	ARCHIVED: "Archived",
};

const panelClass =
	"rounded-3xl border border-white/10 bg-white/5 p-6 shadow-[0_25px_60px_rgba(2,6,23,0.55)] backdrop-blur-xl";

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

	const groupedGoals = sharedGoalsQuery.data ? groupGoalsByActivity(sharedGoalsQuery.data) : null;
	const activeHighlights = groupedGoals
		? [...groupedGoals.overdue, ...groupedGoals.active].slice(0, 3)
		: [];
	const completedCount = groupedGoals?.completed.length ?? 0;
	const totalGoalCount = sharedGoalsQuery.data?.length ?? 0;

	const activeSession = activeSessionQuery.data;
	const isClocking = clockInMutation.isPending || clockOutMutation.isPending;

	return (
		<div className="space-y-10">
			<section className="rounded-3xl border border-white/10 bg-gradient-to-br from-blue-500/15 via-slate-900/70 to-purple-500/20 p-8 shadow-[0_35px_80px_rgba(2,6,23,0.65)] backdrop-blur-xl">
				<div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
					<div className="space-y-3">
						<p className="text-xs uppercase tracking-[0.4em] text-slate-200/70">Accountability dashboard</p>
						<h1 className="text-3xl font-semibold text-white sm:text-4xl">
							Stay aligned with every commitment
						</h1>
						<p className="max-w-xl text-sm text-slate-200/80">
							Monitor your mock stakes, work sessions, and buddy goals in one place. Fresh data updates frequently so you can keep momentum high.
						</p>
					</div>
					<div className="grid gap-4 sm:grid-cols-3">
						<div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-sm text-slate-100 shadow-[0_15px_40px_rgba(15,23,42,0.45)]">
							<p className="text-xs uppercase tracking-wide text-slate-300/80">Active buddies</p>
							<p className="mt-2 text-3xl font-semibold">{acceptedCount}</p>
						</div>
						<div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-sm text-slate-100 shadow-[0_15px_40px_rgba(15,23,42,0.45)]">
							<p className="text-xs uppercase tracking-wide text-slate-300/80">Goals tracked</p>
							<p className="mt-2 text-3xl font-semibold">{totalGoalCount}</p>
						</div>
						<div className="rounded-2xl border border-white/20 bg-white/10 p-4 text-sm text-slate-100 shadow-[0_15px_40px_rgba(15,23,42,0.45)]">
							<p className="text-xs uppercase tracking-wide text-slate-300/80">Open invites</p>
							<p className="mt-2 text-3xl font-semibold">{openInviteCount}</p>
						</div>
					</div>
				</div>
			</section>

			<section className={panelClass}>
				<div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
					<div className="space-y-2">
						<h2 className="text-xl font-semibold text-white">Work session</h2>
						<p className="text-sm text-slate-300">
							{activeSession
								? `Started ${formatDistanceToNow(new Date(activeSession.startedAt), {
										addSuffix: true,
								  })}`
								: "No active session."}
						</p>
					</div>
					<div className="flex flex-wrap gap-3">
						<Button
							onClick={() => clockInMutation.mutate()}
							disabled={Boolean(activeSession) || isClocking}
						>
							Clock in
						</Button>
						<Button
							variant="outline"
							onClick={() => clockOutMutation.mutate()}
							disabled={!activeSession || isClocking}
						>
							Clock out
						</Button>
					</div>
				</div>
				{(clockInMutation.error || clockOutMutation.error) && (
					<p className="mt-4 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
						{(clockInMutation.error ?? clockOutMutation.error)?.message ?? "Something went wrong."}
					</p>
				)}
			</section>

			<section className={panelClass}>
				<div className="flex flex-col gap-3">
					<h2 className="text-xl font-semibold text-white">Your current stake</h2>
					<p className="text-sm text-slate-300">Keep the commitment visible to stay accountable.</p>
				</div>
				{stakeQuery.status === "pending" && (
					<p className="mt-4 text-sm text-slate-400">Loading stake details...</p>
				)}
				{stakeQuery.status === "success" && stakeQuery.data && (
					<div className="mt-6 grid gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-5 text-sm text-slate-200">
						<p className="text-base font-medium text-white">{stakeQuery.data.goal}</p>
						<p className="text-sm text-slate-300">
							Amount committed: <span className="font-semibold text-white">${(stakeQuery.data.amountCents / 100).toFixed(2)}</span>
						</p>
						{stakeQuery.data.plannedDurationMinutes && (
							<p className="text-sm text-slate-300">
								Planned duration: {stakeQuery.data.plannedDurationMinutes} minutes
							</p>
						)}
					</div>
				)}
				{stakeQuery.status === "success" && !stakeQuery.data && (
					<p className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
						No stake yet. Head to your profile to set a goal and mock commitment.
					</p>
				)}
			</section>

			<section className={panelClass}>
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="space-y-2">
						<h2 className="text-xl font-semibold text-white">Recent sessions</h2>
						<p className="text-sm text-slate-300">Time-stamped history of your latest focus blocks.</p>
					</div>
				</div>
				{historyQuery.status === "pending" && (
					<p className="mt-4 text-sm text-slate-400">Fetching recent sessions...</p>
				)}
				{historyQuery.status === "success" && historyQuery.data.length === 0 && (
					<p className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
						No sessions logged yet.
					</p>
				)}
				{historyQuery.status === "success" && historyQuery.data.length > 0 && (
					<ul className="mt-6 grid gap-4 sm:grid-cols-2">
						{historyQuery.data.map((session) => (
							<li
								key={session.id}
								className={cn(
									"rounded-2xl border border-white/10 bg-slate-950/50 p-5 text-sm text-slate-200 shadow-[0_15px_40px_rgba(2,6,23,0.55)]",
									session.status === "ACTIVE" && "border-blue-400/40",
								)}
							>
								<div className="flex items-center justify-between">
									<span className="text-xs uppercase tracking-wide text-slate-400">
										{session.status === "ACTIVE" ? "Active session" : "Completed"}
									</span>
									<span className="text-xs text-slate-500">{new Date(session.startedAt).toLocaleDateString()}</span>
								</div>
								<p className="mt-3 text-base font-semibold text-white">
									Started {new Date(session.startedAt).toLocaleTimeString()}
								</p>
								{session.endedAt ? (
									<p className="text-sm text-slate-300">Ended {new Date(session.endedAt).toLocaleTimeString()}</p>
								) : (
									<p className="text-sm text-slate-300">In progress… stay focused!</p>
								)}
							</li>
						))}
					</ul>
				)}
			</section>

			<section className={panelClass}>
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="space-y-2">
						<h2 className="text-xl font-semibold text-white">Buddy snapshot</h2>
						<p className="text-sm text-slate-300">Keep tabs on invitations and active partners.</p>
					</div>
					<Link href="/buddies" className={buttonVariants({ variant: "outline", size: "sm" })}>
						Manage buddies
					</Link>
				</div>
				{buddySummaryQuery.status === "pending" && (
					<p className="mt-4 text-sm text-slate-400">Loading buddy data…</p>
				)}
				{buddySummaryQuery.status === "error" && (
					<p className="mt-4 text-sm text-red-400">Unable to load buddy information.</p>
				)}
				{buddySummaryQuery.status === "success" && buddySummaryQuery.data && (
					<div className="mt-6 grid gap-4 sm:grid-cols-3">
						<div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
							<p className="text-xs uppercase tracking-wide text-slate-400">Accepted buddies</p>
							<p className="mt-2 text-3xl font-semibold text-white">{acceptedCount}</p>
							{acceptedCount > 0 && (
								<p className="text-xs text-slate-400/80">
									{buddySummaryQuery.data.accepted
										.map((pair) => pair.buddy.name ?? pair.buddy.email)
										.slice(0, 2)
										.join(", ")}
									{acceptedCount > 2 ? " and more" : ""}
								</p>
							)}
						</div>
						<div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
							<p className="text-xs uppercase tracking-wide text-slate-400">Incoming invites</p>
							<p className="mt-2 text-3xl font-semibold text-white">{incomingCount}</p>
							<p className="text-xs text-slate-400/80">Respond quickly to start planning goals.</p>
						</div>
						<div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
							<p className="text-xs uppercase tracking-wide text-slate-400">Outgoing invites</p>
							<p className="mt-2 text-3xl font-semibold text-white">{outgoingCount}</p>
							<p className="text-xs text-slate-400/80">We&apos;ll ping you when your buddy accepts.</p>
						</div>
					</div>
				)}
			</section>

			<section className={panelClass}>
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="space-y-2">
						<h2 className="text-xl font-semibold text-white">Shared goals</h2>
						<p className="text-sm text-slate-300">Snapshot of the commitments you&apos;re tracking with buddies.</p>
					</div>
					<Link href="/buddies" className={buttonVariants({ size: "sm" })}>
						View full goals
					</Link>
				</div>
				{sharedGoalsQuery.status === "pending" && (
					<p className="mt-4 text-sm text-slate-400">Loading shared goals…</p>
				)}
				{sharedGoalsQuery.status === "error" && (
					<p className="mt-4 text-sm text-red-400">Unable to load shared goals.</p>
				)}
				{sharedGoalsQuery.status === "success" && totalGoalCount === 0 && (
					<p className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
						No shared goals yet. Create one with a buddy from the Buddy page.
					</p>
				)}
				{sharedGoalsQuery.status === "success" && totalGoalCount > 0 && groupedGoals && (
					<div className="mt-6 space-y-6">
						<div className="grid gap-4 sm:grid-cols-3">
							<div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
								<p className="text-xs uppercase tracking-wide text-slate-400">Active</p>
								<p className="mt-2 text-3xl font-semibold text-white">{groupedGoals.active.length}</p>
							</div>
							<div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
								<p className="text-xs uppercase tracking-wide text-amber-200/80">Overdue</p>
								<p className="mt-2 text-3xl font-semibold text-amber-200">{groupedGoals.overdue.length}</p>
							</div>
							<div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
								<p className="text-xs uppercase tracking-wide text-emerald-200/80">Completed</p>
								<p className="mt-2 text-3xl font-semibold text-emerald-200">{completedCount}</p>
							</div>
						</div>

						<ul className="space-y-4">
							{activeHighlights.map((goal) => {
								const latestUpdate = goal.updates[0];
								const overdue = isGoalOverdue(goal);
								return (
									<li
										key={goal.id}
										className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/50 p-5 shadow-[0_15px_40px_rgba(2,6,23,0.55)]"
									>
										<div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
											<div className="space-y-1">
												<p className="text-lg font-semibold text-white">{goal.title}</p>
												<p className="text-xs text-slate-400">
													{goal.participants
														.map((participant: SharedGoal["participants"][number]) => participant.user.name ?? participant.user.email)
														.join(", ")}
												</p>
											</div>
											<span
												className={cn(
													"self-start rounded-full px-4 py-1 text-xs font-semibold",
													overdue
														? "bg-amber-500/15 text-amber-200"
														: "bg-blue-500/15 text-blue-200",
												)}
											>
												{goalStatusLabels[goal.status]}
											</span>
										</div>
										{goal.dueDate && (
											<p className={cn("text-xs", overdue ? "text-amber-200" : "text-slate-400")}>
												Due {new Date(goal.dueDate).toLocaleDateString()}
											</p>
										)}
										{latestUpdate ? (
											<p className="text-xs text-slate-400">
												Last update {formatDistanceToNow(new Date(latestUpdate.recordedAt), { addSuffix: true })}: {latestUpdate.note}
											</p>
										) : (
											<p className="text-xs text-slate-500">No updates yet.</p>
										)}
									</li>
								);
							})}
						</ul>
					</div>
				)}
			</section>
		</div>
	);
}
