"use client";

import { formatDistanceToNow } from "date-fns";

import { Button } from "@/components/ui/Button";
import { trpc } from "@/lib/trpc";
import { cn } from "@/utils/cn";

export function DashboardClient() {
	const utils = trpc.useUtils();
	const stakeQuery = trpc.stake.getMyStake.useQuery();
	const activeSessionQuery = trpc.session.getActiveSession.useQuery(undefined, {
		refetchInterval: 10_000,
	});
	const historyQuery = trpc.session.getSessionHistory.useQuery({ limit: 5 });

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

	const activeSession = activeSessionQuery.data;
	const isClocking = clockInMutation.isPending || clockOutMutation.isPending;

	return (
		<div className="space-y-8">
			<section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
				<h2 className="text-lg font-semibold text-slate-100">Your current stake</h2>
				{stakeQuery.status === "pending" && (
					<p className="mt-3 text-sm text-slate-400">Loading stake details...</p>
				)}
				{stakeQuery.status === "success" && stakeQuery.data && (
					<div className="mt-4 space-y-2 text-slate-200">
						<p className="text-base font-medium">Goal: {stakeQuery.data.goal}</p>
						<p>
							Amount: ${(stakeQuery.data.amountCents / 100).toFixed(2)} mock dollars
						</p>
						{stakeQuery.data.plannedDurationMinutes && (
							<p>Planned duration: {stakeQuery.data.plannedDurationMinutes} minutes</p>
						)}
					</div>
				)}
				{stakeQuery.status === "success" && !stakeQuery.data && (
					<p className="mt-3 text-sm text-slate-400">
						No stake yet. Head to your profile to set a goal and mock commitment.
					</p>
				)}
			</section>

			<section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h2 className="text-lg font-semibold text-slate-100">Work session</h2>
						<p className="text-sm text-slate-400">
							{activeSession
								? `Started ${formatDistanceToNow(new Date(activeSession.startedAt), {
										addSuffix: true,
									})}`
								: "No active session."}
						</p>
					</div>
					<div className="flex gap-3">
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
					<p className="mt-3 text-sm text-red-400">
						{(clockInMutation.error ?? clockOutMutation.error)?.message ?? "Something went wrong."}
					</p>
				)}
			</section>

			<section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
				<h2 className="text-lg font-semibold text-slate-100">Recent sessions</h2>
				{historyQuery.status === "pending" && (
					<p className="mt-3 text-sm text-slate-400">Fetching recent sessions...</p>
				)}
				{historyQuery.status === "success" && historyQuery.data.length === 0 && (
					<p className="mt-3 text-sm text-slate-400">No sessions logged yet.</p>
				)}
				{historyQuery.status === "success" && historyQuery.data.length > 0 && (
					<ul className="mt-4 space-y-3">
						{historyQuery.data.map((session) => (
							<li
								key={session.id}
								className={cn(
									"flex flex-col gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-4 text-sm text-slate-200",
									session.status === "ACTIVE" && "border-blue-500",
								)}
							>
								<span className="font-medium">
									{session.status === "ACTIVE" ? "Active" : "Completed"}
								</span>
								<span>
									Started: {new Date(session.startedAt).toLocaleString()}
								</span>
								{session.endedAt ? (
									<span>Ended: {new Date(session.endedAt).toLocaleString()}</span>
								) : (
									<span>In progress…</span>
								)}
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
