"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { trpc } from "@/lib/trpc";

export function ProfileClient() {
  const stakeQuery = trpc.stake.getMyStake.useQuery();
  const upsertMutation = trpc.stake.upsertStake.useMutation({
    onSuccess: () => {
      stakeQuery.refetch();
    },
  });

  const [goal, setGoal] = useState("");
  const [amount, setAmount] = useState("");
  const [plannedMinutes, setPlannedMinutes] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (stakeQuery.data) {
      setGoal(stakeQuery.data.goal ?? "");
      setAmount((stakeQuery.data.amountCents / 100).toString());
      setPlannedMinutes(stakeQuery.data.plannedDurationMinutes?.toString() ?? "");
    }
  }, [stakeQuery.data]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);

    const amountValue = Number.parseFloat(amount);
    const minutesValue = plannedMinutes ? Number.parseInt(plannedMinutes, 10) : undefined;

    if (!Number.isFinite(amountValue) || amountValue < 0) {
      setMessage("Mock stake amount must be 0 or more.");
      return;
    }

    try {
      await upsertMutation.mutateAsync({
        goal,
        amountCents: Math.round(amountValue * 100),
        plannedDurationMinutes: minutesValue,
      });
      setMessage("Stake saved!");
    } catch (error) {
      setMessage((error as Error).message ?? "Unable to save stake");
    }
  };

  if (stakeQuery.status === "pending") {
    return <p className="text-sm text-slate-400">Loading your stake…</p>;
  }

  if (stakeQuery.status === "error") {
    return <p className="text-sm text-red-400">Unable to load your stake right now.</p>;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex max-w-xl flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-6 text-slate-50"
    >
      <h2 className="text-lg font-semibold">Update your mock stake</h2>
      <label className="flex flex-col gap-1 text-sm">
        Goal
        <input
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          required
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-blue-500 focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Amount (mock dollars)
        <input
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          type="number"
          min={0}
          step="0.01"
          required
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-blue-500 focus:outline-none"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Planned duration (minutes)
        <input
          value={plannedMinutes}
          onChange={(event) => setPlannedMinutes(event.target.value)}
          type="number"
          min={0}
          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 focus:border-blue-500 focus:outline-none"
        />
      </label>
      {message && <p className="text-sm text-blue-300">{message}</p>}
      <Button type="submit" disabled={upsertMutation.isPending}>
        Save stake
      </Button>
    </form>
  );
}
