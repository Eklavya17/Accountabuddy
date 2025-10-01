"use client";

import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import {
	trpc,
	type GoalStatusValue,
	type SharedGoal,
	type GroupedGoals,
	groupGoalsByActivity,
	isGoalOverdue,
} from "@/lib/trpc";

const goalStatusLabels: Record<GoalStatusValue, string> = {
	PLANNED: "Planned",
	IN_PROGRESS: "In progress",
	COMPLETED: "Completed",
	ARCHIVED: "Archived",
};

const goalStatusOptions: GoalStatusValue[] = ["PLANNED", "IN_PROGRESS", "COMPLETED", "ARCHIVED"];

type GoalKindValue = SharedGoal["kind"];

const goalKindLabels: Record<GoalKindValue, string> = {
	SHARED: "Shared goal",
	INDIVIDUAL: "Personal wagers",
};

const panelClass =
	"rounded-3xl border border-white/10 bg-white/5 p-6 shadow-[0_25px_60px_rgba(2,6,23,0.55)] backdrop-blur-xl";

const innerPanelClass =
	"rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-[0_20px_45px_rgba(2,6,23,0.55)]";

const statCardClass =
	"rounded-2xl border border-white/20 bg-white/10 p-4 text-sm text-slate-100 shadow-[0_15px_40px_rgba(15,23,42,0.45)]";

const formatCurrency = (amountCents: number | null | undefined) => {
	if (amountCents == null) {
		return "—";
	}

	return `$${(amountCents / 100).toFixed(2)}`;
};

type ActionResult = { success: true } | { success: false; error: string };

type Banner = { kind: "success" | "error"; message: string };

type GoalStats = {
	total: number;
	active: number;
	overdue: number;
	completed: number;
};

type GoalCardProps = {
	goal: SharedGoal;
	onUpdateStatus: (goalId: string, status: GoalStatusValue, note?: string) => Promise<ActionResult>;
	onAddNote: (goalId: string, note: string) => Promise<ActionResult>;
	isUpdating: boolean;
	isAddingNote: boolean;
};

function GoalCard({ goal, onUpdateStatus, onAddNote, isUpdating, isAddingNote }: GoalCardProps) {
	const [selectedStatus, setSelectedStatus] = useState<GoalStatusValue>(goal.status);
	const [note, setNote] = useState("");
	const [localError, setLocalError] = useState<string | null>(null);

	useEffect(() => {
		setSelectedStatus(goal.status);
	}, [goal.status]);

	useEffect(() => {
		setNote("");
	}, [goal.id]);

	const handleStatusSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setLocalError(null);

		const result = await onUpdateStatus(goal.id, selectedStatus, note.trim() ? note.trim() : undefined);

		if (result.success) {
			setNote("");
		} else {
			setLocalError(result.error);
		}
	};

	const handleAddNote = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setLocalError(null);

		const trimmed = note.trim();
		if (!trimmed) {
			setLocalError("Add a note before submitting.");
			return;
		}

		const result = await onAddNote(goal.id, trimmed);

		if (result.success) {
			setNote("");
		} else {
			setLocalError(result.error);
		}
	};

	return (
		<li className="space-y-4 rounded-3xl border border-white/10 bg-slate-950/50 p-6 shadow-[0_20px_50px_rgba(2,6,23,0.6)] backdrop-blur-xl">
			<div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
				<div>
					<div className="flex flex-wrap items-center gap-2">
						<h3 className="text-lg font-semibold text-white">{goal.title}</h3>
						<span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs uppercase tracking-wide text-slate-200">
							{goalKindLabels[goal.kind as GoalKindValue]}
						</span>
					</div>
					<p className="text-sm text-slate-300">Status: {goalStatusLabels[goal.status]}</p>
					{goal.dueDate && (
						<p className="text-sm text-slate-300">
							Due {new Date(goal.dueDate).toLocaleDateString()}
						</p>
					)}
				</div>
				<div className="text-sm text-slate-400">
					<p>
						Participants: {goal.participants
							.map((participant: SharedGoal["participants"][number]) => participant.user.name ?? participant.user.email)
							.join(", ")}
					</p>
					<p>Pair ID: {goal.pairId}</p>
				</div>
			</div>

			{goal.description && <p className="text-sm text-slate-200">{goal.description}</p>}

			{goal.kind === "INDIVIDUAL" && (
				<div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-5">
					<h4 className="text-sm font-semibold text-white">Personal commitments</h4>
					<ul className="space-y-3 text-xs text-slate-300">
						{goal.participants.map((participant: SharedGoal["participants"][number]) => (
							<li key={participant.user.id} className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/60 p-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<span className="font-medium text-white">
										{participant.user.name ?? participant.user.email}
									</span>
									<span className="text-slate-300">
										{formatCurrency(participant.wagerAmountCents)} wager
									</span>
								</div>
								<p className="text-slate-200">
									{participant.personalGoal ?? "No goal recorded yet."}
								</p>
							</li>
						))}
					</ul>
				</div>
			)}

			<div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-5">
				<h4 className="text-sm font-semibold text-white">Timeline</h4>
				{goal.updates.length === 0 ? (
					<p className="text-xs text-slate-400">No updates yet.</p>
				) : (
					<ul className="space-y-3 text-xs text-slate-300">
						{goal.updates.slice(0, 3).map((update: SharedGoal["updates"][number]) => (
							<li key={update.id} className="space-y-1 rounded-2xl border border-white/10 bg-slate-950/60 p-3">
								<div className="flex items-center justify-between">
									<span className="font-medium text-white">{update.status ? goalStatusLabels[update.status as GoalStatusValue] : "Progress note"}</span>
									<span className="text-slate-400">
										{formatDistanceToNow(new Date(update.recordedAt), { addSuffix: true })}
									</span>
								</div>
								<p className="text-slate-200">{update.note}</p>
							</li>
						))}
						{goal.updates.length > 3 && (
							<li className="text-[11px] uppercase tracking-wide text-slate-500">
								+ {goal.updates.length - 3} more update(s)…
							</li>
						)}
					</ul>
				)}
			</div>

			<form onSubmit={handleStatusSubmit} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-slate-950/40 p-5 text-sm">
				<div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
					<label className="flex flex-col text-xs uppercase tracking-wide text-slate-300 md:flex-row md:items-center md:gap-3">
						<span>Update status</span>
						<select
							value={selectedStatus}
							onChange={(event) => setSelectedStatus(event.target.value as GoalStatusValue)}
							className="mt-1 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:border-blue-400 focus:outline-none md:mt-0"
						>
							{goalStatusOptions.map((option) => (
								<option key={option} value={option}>
									{goalStatusLabels[option]}
								</option>
							))}
						</select>
					</label>
					<Button type="submit" disabled={isUpdating}>
						{isUpdating ? "Saving…" : "Save status"}
					</Button>
				</div>
				<label className="flex flex-col gap-2 text-xs text-slate-300">
					<span className="uppercase tracking-wide">Progress note (optional)</span>
					<textarea
						value={note}
						onChange={(event) => setNote(event.target.value)}
						rows={3}
						className="rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:border-blue-400 focus:outline-none"
					/>
				</label>
			</form>

			<form onSubmit={handleAddNote} className="flex justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/40 px-5 py-4">
				<div className="text-xs text-slate-300">
					Need to log the note? We&apos;ll share it with your buddy instantly.
				</div>
				<Button type="submit" variant="outline" disabled={isAddingNote}>
					{isAddingNote ? "Adding…" : "Add note"}
				</Button>
			</form>

			{localError && <p className="text-xs text-red-400">{localError}</p>}
		</li>
	);
}

export function BuddiesClient() {
	const utils = trpc.useUtils();
	const connectionsQuery = trpc.buddy.listConnections.useQuery(undefined, {
		refetchInterval: 30_000,
	});
	const goalsQuery = trpc.goal.listSharedGoals.useQuery(undefined, {
		refetchInterval: 30_000,
	});

	const respondMutation = trpc.buddy.respondToInvite.useMutation({
		onSuccess: async () => {
			await utils.buddy.listConnections.invalidate();
		},
	});

	const createGoalMutation = trpc.goal.createGoal.useMutation({
		onSuccess: async () => {
			await utils.goal.listSharedGoals.invalidate();
		},
	});

	const updateGoalStatusMutation = trpc.goal.updateGoalStatus.useMutation({
		onSuccess: async () => {
			await utils.goal.listSharedGoals.invalidate();
		},
	});

	const addProgressNoteMutation = trpc.goal.addProgressNote.useMutation({
		onSuccess: async () => {
			await utils.goal.listSharedGoals.invalidate();
		},
	});

	const [banner, setBanner] = useState<Banner | null>(null);
	const [createForm, setCreateForm] = useState({
		pairId: "",
		kind: "SHARED" as GoalKindValue,
		title: "",
		description: "",
		dueDate: "",
		stakeId: "",
		initiatorGoal: "",
		initiatorWager: "",
		partnerGoal: "",
		partnerWager: "",
	});
	const [createMessage, setCreateMessage] = useState<string | null>(null);

	const acceptedPairs = connectionsQuery.data?.accepted ?? [];
	const firstAcceptedPairId = acceptedPairs[0]?.id ?? "";

	useEffect(() => {
		if (firstAcceptedPairId && !createForm.pairId) {
			setCreateForm((previous) => ({ ...previous, pairId: firstAcceptedPairId }));
		}
	}, [firstAcceptedPairId, createForm.pairId]);

	const groupedGoals = useMemo<GroupedGoals>(() => {
		if (!goalsQuery.data) {
			return { overdue: [], active: [], completed: [] } satisfies GroupedGoals;
		}

		return groupGoalsByActivity(goalsQuery.data);
	}, [goalsQuery.data]);

	const goalStatsByPairId = useMemo(() => {
		const stats = new Map<string, GoalStats>();

		if (!goalsQuery.data) {
			return stats;
		}

		for (const goal of goalsQuery.data) {
			const entry = stats.get(goal.pairId) ?? { total: 0, active: 0, overdue: 0, completed: 0 };
			entry.total += 1;
			if (goal.status === "COMPLETED" || goal.status === "ARCHIVED") {
				entry.completed += 1;
			} else if (isGoalOverdue(goal)) {
				entry.overdue += 1;
			} else {
				entry.active += 1;
			}
			stats.set(goal.pairId, entry);
		}

		return stats;
	}, [goalsQuery.data]);

	const [statusUpdatingGoalId, setStatusUpdatingGoalId] = useState<string | null>(null);
	const [noteSubmittingGoalId, setNoteSubmittingGoalId] = useState<string | null>(null);

	const incomingCount = connectionsQuery.data?.pendingIncoming.length ?? 0;
	const outgoingCount = connectionsQuery.data?.pendingOutgoing.length ?? 0;
	const pendingInviteCount = incomingCount + outgoingCount;
	const totalGoalCount = goalsQuery.data?.length ?? 0;
	const activeGoalCount = groupedGoals.active.length;
	const overdueGoalCount = groupedGoals.overdue.length;
	const goalsInMotionCount = activeGoalCount + overdueGoalCount;

	const inputClass =
		"rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-2.5 text-sm text-slate-100 focus:border-blue-400 focus:outline-none focus:ring-0";

	const handleRespond = async (pairId: string, action: "ACCEPT" | "DECLINE") => {
		setBanner(null);
		try {
			await respondMutation.mutateAsync({ pairId, action });
			setBanner({ kind: "success", message: action === "ACCEPT" ? "Buddy invitation accepted." : "Invitation declined." });
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unable to respond to invitation.";
			setBanner({ kind: "error", message });
		}
	};

	const handleCreateGoal = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setCreateMessage(null);
		setBanner(null);

		if (!createForm.pairId) {
			setCreateMessage("Choose which buddy pair this goal belongs to.");
			return;
		}

		if (!createForm.title.trim()) {
			setCreateMessage("Add a goal title before saving.");
			return;
		}

		const kind = createForm.kind;
		const trimmedTitle = createForm.title.trim();
		const trimmedDescription = createForm.description.trim();

		const payload: Parameters<typeof createGoalMutation.mutateAsync>[0] = {
			pairId: createForm.pairId,
			title: trimmedTitle,
			description: trimmedDescription ? trimmedDescription : undefined,
			dueDate: createForm.dueDate ? new Date(createForm.dueDate) : undefined,
			kind,
		};

		if (kind === "SHARED") {
			payload.stakeId = createForm.stakeId.trim() ? createForm.stakeId.trim() : undefined;
		} else {
			const initiatorGoal = createForm.initiatorGoal.trim();
			const partnerGoal = createForm.partnerGoal.trim();
			const initiatorWagerNumber = Number(createForm.initiatorWager);
			const partnerWagerNumber = Number(createForm.partnerWager);

			if (!initiatorGoal || !partnerGoal) {
				setCreateMessage("Provide a personal goal for you and your buddy.");
				return;
			}

			if (!Number.isFinite(initiatorWagerNumber) || initiatorWagerNumber <= 0) {
				setCreateMessage("Enter a positive wager amount for yourself.");
				return;
			}

			if (!Number.isFinite(partnerWagerNumber) || partnerWagerNumber <= 0) {
				setCreateMessage("Enter a positive wager amount for your buddy.");
				return;
			}

			payload.individualDetails = {
				initiatorGoal,
				partnerGoal,
				initiatorWagerCents: initiatorWagerNumber,
				partnerWagerCents: partnerWagerNumber,
			};
		}

		try {
			await createGoalMutation.mutateAsync(payload);
			const successMessage =
				kind === "SHARED"
					? "Shared goal created!"
					: "Individual wagers created! Remind your buddy to stay accountable.";
			setCreateMessage(successMessage);
			setBanner({ kind: "success", message: successMessage });
			setCreateForm((previous) => ({
				...previous,
				title: "",
				description: "",
				dueDate: "",
				stakeId: "",
				initiatorGoal: "",
				initiatorWager: "",
				partnerGoal: "",
				partnerWager: "",
			}));
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unable to create goal.";
			setCreateMessage(message);
			setBanner({ kind: "error", message });
		}
	};

	const handleUpdateGoalStatus = async (goalId: string, status: GoalStatusValue, note?: string): Promise<ActionResult> => {
		setBanner(null);
		setStatusUpdatingGoalId(goalId);
		try {
			await updateGoalStatusMutation.mutateAsync({ goalId, status, note });
			setBanner({ kind: "success", message: "Goal status updated." });
			return { success: true };
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unable to update goal status.";
			setBanner({ kind: "error", message });
			return { success: false, error: message };
		} finally {
			setStatusUpdatingGoalId(null);
		}
	};

	const handleAddGoalNote = async (goalId: string, note: string): Promise<ActionResult> => {
		setBanner(null);
		setNoteSubmittingGoalId(goalId);
		try {
			await addProgressNoteMutation.mutateAsync({ goalId, note });
			setBanner({ kind: "success", message: "Progress note added." });
			return { success: true };
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unable to add progress note.";
			setBanner({ kind: "error", message });
			return { success: false, error: message };
		} finally {
			setNoteSubmittingGoalId(null);
		}
	};

	return (
		<div className="space-y-10">
			<section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-blue-500/15 via-slate-900/80 to-purple-500/25 p-8 shadow-[0_35px_80px_rgba(2,6,23,0.65)] backdrop-blur-xl">
				<div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
					<div className="space-y-4">
						<p className="text-xs uppercase tracking-[0.4em] text-slate-200/70">Buddy accountability hub</p>
						<h1 className="text-3xl font-semibold text-white sm:text-4xl">
							Pair up with momentum
						</h1>
						<p className="max-w-2xl text-sm text-slate-200/80">
							Build healthy pressure by teaming up with peers, sharing wagers, and checking in on progress together. Use this hub to manage invitations, partnerships, and shared challenges.
						</p>
						<div className="flex flex-wrap gap-3">
							<Link href="/users" className={buttonVariants({ size: "sm" })}>
								Browse directory
							</Link>
							<Link href="#plan-challenge" className={buttonVariants({ size: "sm", variant: "outline" })}>
								Plan a challenge
							</Link>
						</div>
					</div>
					<div className="grid gap-4 sm:grid-cols-3">
						<div className={statCardClass}>
							<p className="text-xs uppercase tracking-wide text-slate-200/80">Active buddies</p>
							<p className="mt-3 text-3xl font-semibold text-white">{acceptedPairs.length}</p>
							<p className="mt-2 text-xs text-slate-200/70">Partners currently teamed up.</p>
						</div>
						<div className={statCardClass}>
							<p className="text-xs uppercase tracking-wide text-slate-200/80">Goals in motion</p>
							<p className="mt-3 text-3xl font-semibold text-white">{goalsInMotionCount}</p>
							<p className="mt-2 text-xs text-slate-200/70">Active or overdue challenges.</p>
						</div>
						<div className={statCardClass}>
							<p className="text-xs uppercase tracking-wide text-slate-200/80">Pending invites</p>
							<p className="mt-3 text-3xl font-semibold text-white">{pendingInviteCount}</p>
							<p className="mt-2 text-xs text-slate-200/70">Awaiting action from you or a buddy.</p>
						</div>
					</div>
				</div>
			</section>

			{banner && (
				<div
					className={
						banner.kind === "success"
							? "rounded-2xl border border-emerald-400/50 bg-emerald-500/15 px-5 py-4 text-sm text-emerald-100 shadow-[0_20px_45px_rgba(52,211,153,0.25)]"
							: "rounded-2xl border border-red-500/50 bg-red-500/15 px-5 py-4 text-sm text-red-100 shadow-[0_20px_45px_rgba(248,113,113,0.25)]"
					}
				>
					{banner.message}
				</div>
			)}

			<section className={panelClass}>
				<div className="flex flex-col gap-2">
					<h2 className="text-xl font-semibold text-white">Invites &amp; partnerships</h2>
					<p className="text-sm text-slate-300">
						Review invitations, accept new teammates, and keep an eye on active partnerships.
					</p>
				</div>
				<div className="mt-6 grid gap-6 lg:grid-cols-2">
					<div className={innerPanelClass}>
						<div className="flex items-start justify-between gap-3">
							<div>
								<h3 className="text-lg font-semibold text-white">Pending invitations</h3>
								<p className="text-sm text-slate-300">
									Incoming {incomingCount} • Outgoing {outgoingCount}
								</p>
							</div>
							<span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-wide text-slate-200">
								{pendingInviteCount} pending
							</span>
						</div>
						<div className="mt-4 space-y-4 text-sm text-slate-100">
							{connectionsQuery.status === "pending" && <p className="text-slate-400">Checking for invitations…</p>}
							{connectionsQuery.status === "error" && <p className="text-red-400">Unable to load invitations.</p>}
							{connectionsQuery.status === "success" && pendingInviteCount === 0 && (
								<p className="text-slate-400">No pending invitations right now.</p>
							)}

							{connectionsQuery.status === "success" && connectionsQuery.data.pendingIncoming.length > 0 && (
								<div className="space-y-3">
									<h4 className="text-xs uppercase tracking-wide text-slate-400">Incoming</h4>
									<ul className="space-y-3">
										{connectionsQuery.data.pendingIncoming.map((invite) => (
											<li
												key={invite.id}
												className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 shadow-[0_15px_35px_rgba(2,6,23,0.45)]"
											>
												<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
													<div>
														<p className="font-medium text-white">{invite.buddy.name ?? invite.buddy.email}</p>
														<p className="text-xs text-slate-400">
															Invited {formatDistanceToNow(new Date(invite.createdAt), { addSuffix: true })}
														</p>
													</div>
													<div className="flex flex-wrap gap-2">
														<Button
															variant="outline"
															onClick={() => handleRespond(invite.id, "DECLINE")}
															disabled={respondMutation.isPending}
														>
															Decline
														</Button>
														<Button onClick={() => handleRespond(invite.id, "ACCEPT")} disabled={respondMutation.isPending}>
															Accept
														</Button>
													</div>
												</div>
											</li>
										))}
									</ul>
								</div>
							)}

							{connectionsQuery.status === "success" && connectionsQuery.data.pendingOutgoing.length > 0 && (
								<div className="space-y-3">
									<h4 className="text-xs uppercase tracking-wide text-slate-400">Outgoing</h4>
									<ul className="space-y-3">
										{connectionsQuery.data.pendingOutgoing.map((invite) => (
											<li
												key={invite.id}
												className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/60 p-4 shadow-[0_15px_35px_rgba(2,6,23,0.45)]"
											>
												<div className="flex flex-col gap-1">
													<p className="font-medium text-white">{invite.buddy.name ?? invite.buddy.email}</p>
													<p className="text-xs text-slate-400">
														Sent {formatDistanceToNow(new Date(invite.createdAt), { addSuffix: true })}
													</p>
												</div>
												<span className="text-xs text-slate-400">Awaiting response</span>
											</li>
										))}
									</ul>
								</div>
							)}
						</div>
					</div>

					<div className={innerPanelClass}>
						<div className="flex items-start justify-between gap-3">
							<div>
								<h3 className="text-lg font-semibold text-white">Buddy partnerships</h3>
								<p className="text-sm text-slate-300">Keep tabs on who you&apos;re paired with and how you&apos;re progressing.</p>
							</div>
							<span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-wide text-slate-200">
								{acceptedPairs.length} partners
							</span>
						</div>
						<div className="mt-4 space-y-3 text-sm text-slate-100">
							{connectionsQuery.status === "pending" && <p className="text-slate-400">Loading buddy partnerships…</p>}
							{connectionsQuery.status === "error" && <p className="text-red-400">Unable to load buddy partnerships.</p>}
							{connectionsQuery.status === "success" && acceptedPairs.length === 0 && (
								<p className="text-slate-400">
									No accepted buddies yet. Send or accept an invitation to get started.
								</p>
							)}
							{connectionsQuery.status === "success" && acceptedPairs.length > 0 && (
								<ul className="space-y-3">
									{acceptedPairs.map((pair) => {
										const stats = goalStatsByPairId.get(pair.id) ?? { total: 0, active: 0, overdue: 0, completed: 0 };
										return (
											<li
												key={pair.id}
												className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 shadow-[0_15px_35px_rgba(2,6,23,0.45)]"
											>
												<div className="flex flex-col gap-1">
													<p className="text-base font-semibold text-white">{pair.buddy.name ?? pair.buddy.email}</p>
													<p className="text-xs text-slate-400">
														Partnered {pair.establishedAt ? formatDistanceToNow(new Date(pair.establishedAt), { addSuffix: true }) : "recently"}
													</p>
												</div>
												<div className="flex flex-wrap gap-2 text-xs text-slate-300">
													<span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
														Total goals: {stats.total}
													</span>
													<span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-blue-100">
														Active {stats.active}
													</span>
													<span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-amber-100">
														Overdue {stats.overdue}
													</span>
													<span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-emerald-100">
														Completed {stats.completed}
													</span>
												</div>
											</li>
										);
									})}
								</ul>
							)}
						</div>
					</div>
				</div>
			</section>

			<section id="plan-challenge" className={panelClass}>
				<div className="flex flex-col gap-2">
					<h2 className="text-xl font-semibold text-white">Plan a buddy challenge</h2>
					<p className="text-sm text-slate-300">
						Design a shared focus or personal wagers to keep everyone accountable.
					</p>
				</div>
				{acceptedPairs.length === 0 ? (
					<p className="mt-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
						Accept a buddy invitation to start planning accountability goals.
					</p>
				) : (
					<form onSubmit={handleCreateGoal} className="mt-6 space-y-5 text-sm text-slate-100">
						<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
							<span>Buddy pair</span>
							<select
								value={createForm.pairId}
								onChange={(event) => setCreateForm((previous) => ({ ...previous, pairId: event.target.value }))}
								className={inputClass}
							>
								<option value="">Select a buddy pair</option>
								{acceptedPairs.map((pair) => (
									<option key={pair.id} value={pair.id}>
										{pair.buddy.name ?? pair.buddy.email}
									</option>
								))}
							</select>
						</label>

						<div className="space-y-2">
							<p className="text-xs uppercase tracking-wide text-slate-300">Goal type</p>
							<div className="flex flex-wrap gap-2">
								<button
									type="button"
									onClick={() => setCreateForm((previous) => ({ ...previous, kind: "SHARED" }))}
									className={buttonVariants({
										size: "sm",
										variant: createForm.kind === "SHARED" ? "default" : "soft",
									})}
								>
									Shared goal
								</button>
								<button
									type="button"
									onClick={() => setCreateForm((previous) => ({ ...previous, kind: "INDIVIDUAL" }))}
									className={buttonVariants({
										size: "sm",
										variant: createForm.kind === "INDIVIDUAL" ? "default" : "soft",
									})}
								>
									Individual wagers
								</button>
							</div>
							<p className="text-xs text-slate-400">
								Shared goals track one commitment. Individual wagers let each buddy declare their own goal and stake.
							</p>
						</div>

						<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
							<span>Challenge title</span>
							<input
								value={createForm.title}
								onChange={(event) => setCreateForm((previous) => ({ ...previous, title: event.target.value }))}
								required
								className={inputClass}
							/>
						</label>

						<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
							<span>Description (optional)</span>
							<textarea
								value={createForm.description}
								onChange={(event) => setCreateForm((previous) => ({ ...previous, description: event.target.value }))}
								rows={3}
								className={`${inputClass} resize-none`}
							/>
						</label>

						<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
							<span>Due date (optional)</span>
							<input
								type="date"
								value={createForm.dueDate}
								onChange={(event) => setCreateForm((previous) => ({ ...previous, dueDate: event.target.value }))}
								className={inputClass}
							/>
						</label>

						{createForm.kind === "SHARED" ? (
							<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
								<span>Attach stake ID (optional)</span>
								<input
									value={createForm.stakeId}
									onChange={(event) => setCreateForm((previous) => ({ ...previous, stakeId: event.target.value }))}
									placeholder="Paste an existing stake ID to link it"
									className={inputClass}
								/>
							</label>
						) : (
							<div className="space-y-4 rounded-2xl border border-white/10 bg-slate-950/50 p-5 shadow-[0_15px_35px_rgba(2,6,23,0.45)]">
								<h3 className="text-sm font-semibold text-white">Set personal wagers</h3>
								<div className="grid gap-5 md:grid-cols-2">
									<div className="space-y-3">
										<p className="text-xs uppercase tracking-wide text-slate-400">Your commitment</p>
										<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
											<span>Personal goal</span>
											<textarea
												value={createForm.initiatorGoal}
												onChange={(event) => setCreateForm((previous) => ({ ...previous, initiatorGoal: event.target.value }))}
												rows={3}
												className={`${inputClass} resize-none`}
											/>
										</label>
										<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
											<span>Wager (USD)</span>
											<input
												type="number"
												min="0.01"
												step="0.01"
												value={createForm.initiatorWager}
												onChange={(event) => setCreateForm((previous) => ({ ...previous, initiatorWager: event.target.value }))}
												placeholder="50"
												className={inputClass}
											/>
										</label>
									</div>
									<div className="space-y-3">
										<p className="text-xs uppercase tracking-wide text-slate-400">Buddy commitment</p>
										<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
											<span>Personal goal</span>
											<textarea
												value={createForm.partnerGoal}
												onChange={(event) => setCreateForm((previous) => ({ ...previous, partnerGoal: event.target.value }))}
												rows={3}
												className={`${inputClass} resize-none`}
											/>
										</label>
										<label className="flex flex-col gap-2 text-xs uppercase tracking-wide text-slate-300">
											<span>Wager (USD)</span>
											<input
												type="number"
												min="0.01"
												step="0.01"
												value={createForm.partnerWager}
												onChange={(event) => setCreateForm((previous) => ({ ...previous, partnerWager: event.target.value }))}
												placeholder="50"
												className={inputClass}
											/>
										</label>
									</div>
								</div>
								<p className="text-xs text-slate-400">
									Both wagers will forfeit to the other buddy if their respective goal is missed.
								</p>
							</div>
						)}

						{createMessage && (
							<p
								className={
									createMessage.startsWith("Shared goal") || createMessage.startsWith("Individual wagers")
										? "text-sm text-emerald-300"
										: "text-sm text-red-400"
								}
							>
								{createMessage}
							</p>
						)}
						<Button type="submit" disabled={createGoalMutation.isPending}>
							{createGoalMutation.isPending ? "Saving…" : "Create challenge"}
						</Button>
					</form>
				)}
			</section>

			<section className={panelClass}>
				<div className="flex flex-col gap-2">
					<h2 className="text-xl font-semibold text-white">Shared goals</h2>
					<p className="text-sm text-slate-300">
						Monitor progress across {totalGoalCount} total challenges with your accountability circle.
					</p>
				</div>

				{goalsQuery.status === "pending" && <p className="mt-6 text-sm text-slate-400">Loading shared goals…</p>}
				{goalsQuery.status === "error" && <p className="mt-6 text-sm text-red-400">Unable to load shared goals.</p>}
				{goalsQuery.status === "success" && goalsQuery.data.length === 0 && (
					<p className="mt-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
						No shared goals yet. Create one with your buddy above.
					</p>
				)}

				{goalsQuery.status === "success" && goalsQuery.data.length > 0 && (
					<div className="mt-6 space-y-8">
						{groupedGoals.overdue.length > 0 && (
							<div className="space-y-4">
								<h3 className="text-sm font-semibold uppercase tracking-wide text-amber-300">
									Overdue
								</h3>
								<ul className="space-y-4">
									{groupedGoals.overdue.map((goal: SharedGoal) => (
										<GoalCard
											key={goal.id}
											goal={goal}
											onUpdateStatus={handleUpdateGoalStatus}
											onAddNote={handleAddGoalNote}
											isUpdating={statusUpdatingGoalId === goal.id && updateGoalStatusMutation.isPending}
											isAddingNote={noteSubmittingGoalId === goal.id && addProgressNoteMutation.isPending}
										/>
									))}
								</ul>
							</div>
						)}

						{groupedGoals.active.length > 0 && (
							<div className="space-y-4">
								<h3 className="text-sm font-semibold uppercase tracking-wide text-blue-300">
									Active
								</h3>
								<ul className="space-y-4">
									{groupedGoals.active.map((goal: SharedGoal) => (
										<GoalCard
											key={goal.id}
											goal={goal}
											onUpdateStatus={handleUpdateGoalStatus}
											onAddNote={handleAddGoalNote}
											isUpdating={statusUpdatingGoalId === goal.id && updateGoalStatusMutation.isPending}
											isAddingNote={noteSubmittingGoalId === goal.id && addProgressNoteMutation.isPending}
										/>
									))}
								</ul>
							</div>
						)}

						{groupedGoals.completed.length > 0 && (
							<div className="space-y-4">
								<h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-300">
									Completed / Archived
								</h3>
								<ul className="space-y-4">
									{groupedGoals.completed.map((goal: SharedGoal) => (
										<GoalCard
											key={goal.id}
											goal={goal}
											onUpdateStatus={handleUpdateGoalStatus}
											onAddNote={handleAddGoalNote}
											isUpdating={statusUpdatingGoalId === goal.id && updateGoalStatusMutation.isPending}
											isAddingNote={noteSubmittingGoalId === goal.id && addProgressNoteMutation.isPending}
										/>
									))}
								</ul>
							</div>
						)}
					</div>
				)}
			</section>
		</div>
	);
}
