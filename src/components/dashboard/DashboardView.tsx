import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Fragment } from "react";

import { Button } from "@/components/ui/Button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import {
	type GroupedGoals,
	type GoalStatusValue,
	type RouterOutputs,
	type SharedGoal,
	isGoalOverdue,
} from "@/lib/trpc";
import { cn } from "@/utils/cn";

import { DashboardPanel, DashboardSurface, MetricCard, ProgressBar, SectionHeader } from ".";

type QueryStatus = "error" | "pending" | "success";

type ActiveSession = RouterOutputs["session"]["getActiveSession"];
type SessionHistoryEntry = RouterOutputs["session"]["getSessionHistory"][number];
type StakePayload = RouterOutputs["stake"]["getMyStake"];
type BuddySummary = RouterOutputs["buddy"]["listConnections"];

type DashboardViewProps = {
	heroStats: {
		activeBuddies: number;
		activeGoals: number;
		overdueGoals: number;
		completedGoals: number;
		openInvites: number;
		totalGoals: number;
		focusMinutes: number;
	};
	session: {
		status: QueryStatus;
		activeSession: ActiveSession;
		isClocking: boolean;
		onClockIn: () => void;
		onClockOut: () => void;
		error?: string | null;
	};
	stake: {
		status: QueryStatus;
		stake: StakePayload;
	};
	history: {
		status: QueryStatus;
		sessions: SessionHistoryEntry[];
	};
	buddies: {
		status: QueryStatus;
		summary?: BuddySummary;
		counts: {
			incoming: number;
			outgoing: number;
		};
	};
	goals: {
		status: QueryStatus;
		grouped: GroupedGoals | null;
		total: number;
	};
};

const goalStatusLabels: Record<GoalStatusValue, string> = {
	PLANNED: "Planned",
	IN_PROGRESS: "In progress",
	COMPLETED: "Completed",
	ARCHIVED: "Archived",
};

const goalKindLabels: Record<SharedGoal["kind"], string> = {
	SHARED: "Shared goal",
	INDIVIDUAL: "Personal wagers",
};

export function DashboardView({ heroStats, session, stake, history, buddies, goals }: DashboardViewProps) {
	const focusHours = heroStats.focusMinutes / 60;
	const focusHoursLabel = focusHours >= 1 ? `${focusHours.toFixed(1)} hrs` : `${heroStats.focusMinutes.toFixed(0)} min`;

	const completionMax = goals.total > 0 ? goals.total : 1;
	const completedCount = goals.grouped?.completed.length ?? 0;

	const activeSessionStartedAt = session.activeSession ? new Date(session.activeSession.startedAt) : null;
	const activeSessionDurationMinutes = activeSessionStartedAt
		? Math.max(Math.round((Date.now() - activeSessionStartedAt.getTime()) / 60000), 0)
		: 0;

	return (
		<DashboardSurface>
			<div className="space-y-14">
				<header className="space-y-8 rounded-3xl border border-neutral-200/70 bg-white/95 p-10 shadow-dashboard-soft">
					<div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
						<div className="space-y-4">
							<p className="text-xs font-semibold uppercase tracking-[0.35em] text-neutral-400">Accountability dashboard</p>
							<h1 className="font-heading text-4xl font-semibold text-neutral-900 sm:text-5xl">
								Stay aligned with every commitment
							</h1>
							<p className="max-w-2xl text-base text-neutral-500">
								Bring wagers, focus sessions, and buddy goals into one clean control center inspired by the Square dashboard. Keep your accountability loop tight and actionable.
							</p>
						</div>
						<div className="flex flex-wrap gap-3">
							<Link href="/buddies" className={buttonVariants({ variant: "primary", size: "sm" })}>
								Invite a buddy
							</Link>
							<Link href="/buddies#plan-challenge" className={buttonVariants({ variant: "secondary", size: "sm" })}>
								Plan a challenge
							</Link>
						</div>
					</div>

					<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
						<MetricCard label="Active buddies" value={heroStats.activeBuddies} description="Partners in your circle" tone="info" />
						<MetricCard
							label="Goals in motion"
							value={heroStats.activeGoals}
							description={`${heroStats.overdueGoals} overdue • ${heroStats.completedGoals} done`}
							tone="default"
						/>
						<MetricCard
							label="Pending invites"
							value={heroStats.openInvites}
							description="Follow up to activate"
							tone={heroStats.openInvites > 0 ? "warning" : "default"}
						/>
						<MetricCard label="Focus logged" value={focusHoursLabel} description="From recent sessions" tone="positive" />
					</div>
				</header>

				<section className="grid gap-6 xl:grid-cols-[2fr,1fr]">
					<DashboardPanel variant="muted" className="space-y-8">
						<SectionHeader
							title="Shared goal board"
							description={
								goals.status === "pending"
									? "Syncing your goal progress with buddies"
								: goals.total > 0
									? `Tracking ${goals.total} goals across your accountability circle.`
									: "Create a goal with a buddy to start tracking together."
							}
							actions={
								<Link href="/buddies" className={buttonVariants({ variant: "primary", size: "sm" })}>
									Manage goals
								</Link>
							}
						/>

						{goals.status === "pending" && <p className="text-sm text-neutral-500">Loading shared goals…</p>}
						{goals.status === "error" && <p className="text-sm text-rose-500">Unable to load shared goals.</p>}
						{goals.status === "success" && goals.total === 0 && (
							<p className="rounded-2xl border border-dashed border-neutral-200 bg-surface-subtle px-4 py-6 text-sm text-neutral-500">
								No shared goals yet. Draft a challenge with a buddy to populate this board.
							</p>
						)}

						{goals.status === "success" && goals.grouped && goals.total > 0 && (
							<Fragment>
								<ProgressBar value={completedCount} max={completionMax} label="Completion rate" />
								<div className="grid gap-5 lg:grid-cols-3">
									{(
										[
											{ key: "overdue" as const, title: "Needs attention", goals: goals.grouped.overdue, tone: "warning" as const },
											{ key: "active" as const, title: "In progress", goals: goals.grouped.active, tone: "info" as const },
											{ key: "completed" as const, title: "Wrapped", goals: goals.grouped.completed, tone: "positive" as const },
										] as const
									).map((column) => (
										<div
											key={column.key}
											className="flex flex-col gap-4 rounded-2xl border border-neutral-200/70 bg-white/95 p-5 shadow-dashboard-soft"
										>
											<div className="flex items-center justify-between gap-2">
												<h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-neutral-400">{column.title}</h3>
												<span
													className={cn(
														"rounded-full px-3 py-1 text-xs font-medium",
														column.tone === "warning" && "bg-amber-100 text-amber-600",
														column.tone === "info" && "bg-primary-100 text-primary-600",
														column.tone === "positive" && "bg-emerald-100 text-emerald-600",
													)}
											>
												{column.goals.length}
											</span>
											</div>
											<div className="space-y-4">
												{column.goals.length === 0 && (
													<p className="rounded-2xl border border-dashed border-neutral-200 bg-surface-subtle px-4 py-4 text-sm text-neutral-500">
														Nothing here yet.
													</p>
												)}
												{column.goals.map((goal) => (
													<GoalCard key={goal.id} goal={goal} />
												))}
											</div>
										</div>
									))}
								</div>
							</Fragment>
						)}
					</DashboardPanel>

					<div className="flex flex-col gap-6">
						<DashboardPanel className="space-y-6">
							<SectionHeader
								title="Today’s work session"
								description={
									session.status === "pending"
										? "Checking if you’re currently clocked in"
									: session.activeSession
										? `Started ${formatDistanceToNow(new Date(session.activeSession.startedAt), { addSuffix: true })}`
										: "No active session yet. Clock in to start tracking."
								}
								actions={
									<div className="flex flex-wrap gap-3">
										<Button onClick={session.onClockIn} disabled={Boolean(session.activeSession) || session.isClocking} variant="primary">
											{session.isClocking && !session.activeSession ? "Starting…" : "Clock in"}
										</Button>
										<Button
											variant="muted"
											onClick={session.onClockOut}
											disabled={!session.activeSession || session.isClocking}
										>
											{session.isClocking && session.activeSession ? "Closing…" : "Clock out"}
										</Button>
									</div>
								}
							/>

							{session.error && (
								<p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">{session.error}</p>
							)}

							{session.activeSession && activeSessionStartedAt && (
								<div className="grid gap-4 sm:grid-cols-2">
									<MetricCard label="Started" value={activeSessionStartedAt.toLocaleTimeString()} description={activeSessionStartedAt.toLocaleDateString()} />
									<MetricCard label="Elapsed" value={`${activeSessionDurationMinutes} min`} description="Elapsed focus time" tone="info" />
								</div>
							)}
						</DashboardPanel>

						<DashboardPanel variant="muted" className="space-y-4">
							<SectionHeader title="Buddy snapshot" description="Where your accountability circle stands right now." />
							{buddies.status === "pending" && <p className="text-sm text-neutral-500">Loading buddy information…</p>}
							{buddies.status === "error" && <p className="text-sm text-rose-500">Unable to load buddy information.</p>}
							{buddies.status === "success" && buddies.summary && (
								<div className="grid gap-4">
									<MetricCard
										label="Accepted"
										value={buddies.summary.accepted.length}
										description={
											buddies.summary.accepted.length > 0
												? buddies.summary.accepted
													.map((pair) => pair.buddy.name ?? pair.buddy.email)
													.slice(0, 2)
													.join(", ") + (buddies.summary.accepted.length > 2 ? " and more" : "")
											: "Invite someone to start"
										}
										tone="positive"
									/>
									<MetricCard label="Incoming" value={buddies.counts.incoming} description="Awaiting your response" tone="warning" />
									<MetricCard label="Outgoing" value={buddies.counts.outgoing} description="We’ll nudge them soon" tone="info" />
									<Link href="/buddies" className={buttonVariants({ variant: "secondary" })}>
										Manage buddies
									</Link>
								</div>
							)}
						</DashboardPanel>

						<DashboardPanel variant="muted" className="space-y-4">
							<SectionHeader title="Recent sessions" description="Your last focus blocks and their timestamps." />
							{history.status === "pending" && <p className="text-sm text-neutral-500">Fetching recent sessions…</p>}
							{history.status === "error" && <p className="text-sm text-rose-500">Unable to load your session history.</p>}
							{history.status === "success" && history.sessions.length === 0 && (
								<p className="rounded-2xl border border-dashed border-neutral-200 bg-white px-4 py-5 text-sm text-neutral-500">
									No sessions logged yet. Clock in to capture your next deep work block.
								</p>
							)}
							{history.status === "success" && history.sessions.length > 0 && (
								<ul className="space-y-4">
									{history.sessions.map((entry) => (
										<li
											key={entry.id}
											className="flex items-center justify-between rounded-2xl border border-neutral-200/70 bg-white/95 px-4 py-4 shadow-sm"
										>
											<div className="space-y-1">
												<p className="text-sm font-semibold text-neutral-900">
													{entry.status === "ACTIVE" ? "Active session" : "Completed"}
												</p>
												<p className="text-xs text-neutral-500">
													Started {new Date(entry.startedAt).toLocaleTimeString()} • {new Date(entry.startedAt).toLocaleDateString()}
												</p>
											</div>
											<span className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-400">
												{entry.endedAt ? `Ended ${new Date(entry.endedAt).toLocaleTimeString()}` : "In progress"}
											</span>
										</li>
									))}
								</ul>
							)}
						</DashboardPanel>

						<DashboardPanel variant="muted" className="space-y-4">
							<SectionHeader title="Your current stake" description="Keep the commitment visible to stay locked in." />
							{stake.status === "pending" && <p className="text-sm text-neutral-500">Loading your stake details…</p>}
							{stake.status === "error" && <p className="text-sm text-rose-500">Unable to load stake information.</p>}
							{stake.status === "success" && stake.stake && (
								<div className="space-y-4 rounded-2xl border border-neutral-200/70 bg-white/95 p-5 shadow-inner">
									<p className="text-base font-semibold text-neutral-900">{stake.stake.goal}</p>
									<p className="text-sm text-neutral-500">
										Amount committed: <span className="font-semibold text-neutral-900">${(stake.stake.amountCents / 100).toFixed(2)}</span>
									</p>
									{stake.stake.plannedDurationMinutes && (
										<p className="text-sm text-neutral-500">Planned duration: {stake.stake.plannedDurationMinutes} minutes</p>
									)}
								</div>
							)}
							{stake.status === "success" && !stake.stake && (
								<p className="rounded-2xl border border-dashed border-neutral-200 bg-surface-subtle px-4 py-5 text-sm text-neutral-500">
									No stake yet. Head to your profile to create a mock commitment.
								</p>
							)}
						</DashboardPanel>
					</div>
				</section>
			</div>
		</DashboardSurface>
	);
}

type GoalCardProps = {
	goal: SharedGoal;
};

function GoalCard({ goal }: GoalCardProps) {
	const latestUpdate = goal.updates[0];
	const overdue = isGoalOverdue(goal);

	return (
		<div className="space-y-3 rounded-2xl border border-neutral-200/70 bg-white px-4 py-4 shadow-sm">
			<div className="flex items-start justify-between gap-3">
				<div className="space-y-1">
					<p className="text-base font-semibold text-neutral-900">{goal.title}</p>
					<p className="text-xs text-neutral-500">
						{goal.participants
							.map((participant) => participant.user.name ?? participant.user.email)
							.join(", ")}
					</p>
				</div>
				<span
					className={cn(
						"rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]",
						overdue ? "bg-amber-100 text-amber-600" : "bg-primary-100 text-primary-600",
					)}
				>
					{goalStatusLabels[goal.status]}
				</span>
			</div>
			<p className="text-xs font-medium uppercase tracking-[0.24em] text-neutral-400">{goalKindLabels[goal.kind]}</p>
			{goal.description && <p className="text-sm text-neutral-600">{goal.description}</p>}
			{goal.dueDate && (
				<p className={cn("text-xs font-medium", overdue ? "text-amber-600" : "text-neutral-500")}>Due {new Date(goal.dueDate).toLocaleDateString()}</p>
			)}
			{latestUpdate ? (
				<p className="text-xs text-neutral-500">
					Last update {formatDistanceToNow(new Date(latestUpdate.recordedAt), { addSuffix: true })}: {latestUpdate.note}
				</p>
			) : (
				<p className="text-xs text-neutral-400">No updates logged yet.</p>
			)}
		</div>
	);
}
