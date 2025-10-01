"use client";

import { useMemo, useState } from "react";

import { z } from "zod";

import { Button } from "@/components/ui/Button";
import { trpc } from "@/lib/trpc";

type Feedback = {
  kind: "success" | "error";
  userId: string;
  message: string;
};

const inviteByCodeSchema = z.object({
  code: z
    .string()
    .min(1, "Enter an invitation code.")
    .refine((value) => value.includes("-"), "Invalid code format."),
});

export function UsersClient() {
  const utils = trpc.useUtils();
  const usersQuery = trpc.user.list.useQuery();
  const connectionsQuery = trpc.buddy.listConnections.useQuery();
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const sendInviteMutation = trpc.buddy.sendInvite.useMutation({
    onSuccess: async (_, variables) => {
      await utils.buddy.listConnections.invalidate();
      setFeedback({
        kind: "success",
        userId: variables.partnerId,
        message: "Invitation sent!",
      });
    },
    onError: (error, variables) => {
      setFeedback({
        kind: "error",
        userId: variables.partnerId,
        message: error.message,
      });
    },
    onSettled: () => {
      setPendingUserId(null);
    },
  });

  const [code, setCode] = useState("");
  const [codeState, setCodeState] = useState<{ status: "idle" | "loading"; message: string | null; kind: "success" | "error" | null }>({
    status: "idle",
    message: null,
    kind: null,
  });

  const connectionStatusByUserId = useMemo(() => {
    const summary = connectionsQuery.data;
    if (!summary) {
      return new Map<string, { label: string; disabled: boolean }>();
    }

    const map = new Map<string, { label: string; disabled: boolean }>();

    for (const pair of summary.accepted) {
      map.set(pair.buddy.id, { label: "Already your buddy", disabled: true });
    }

    for (const invite of summary.pendingOutgoing) {
      map.set(invite.buddy.id, { label: "Invitation pending", disabled: true });
    }

    for (const invite of summary.pendingIncoming) {
      map.set(invite.buddy.id, { label: "They invited you", disabled: true });
    }

    return map;
  }, [connectionsQuery.data]);

  const handleInvite = async (partnerId: string) => {
    setFeedback(null);
    setPendingUserId(partnerId);
    sendInviteMutation.mutate({ partnerId });
  };

  const handleInviteByCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCodeState({ status: "idle", message: null, kind: null });

    const parsed = inviteByCodeSchema.safeParse({ code });
    if (!parsed.success) {
      setCodeState({
        status: "idle",
        kind: "error",
        message: parsed.error.issues[0]?.message ?? "Invalid code",
      });
      return;
    }

    const [prefix, partnerId] = parsed.data.code.split("-");
    if (prefix !== "AB" || !partnerId) {
      setCodeState({ status: "idle", kind: "error", message: "Invalid buddy code." });
      return;
    }

    try {
      setCodeState({ status: "loading", message: null, kind: null });
      await sendInviteMutation.mutateAsync({ partnerId });
      setCodeState({ status: "idle", kind: "success", message: "Invitation sent!" });
      setCode("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send invite";
      setCodeState({ status: "idle", kind: "error", message });
    }
  };

  if (usersQuery.status === "pending") {
    return <p className="text-sm text-slate-400">Loading accountabuddies…</p>;
  }

  if (usersQuery.status === "error") {
    return <p className="text-sm text-red-400">Unable to fetch users.</p>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-4 text-sm text-slate-100">
        <h2 className="text-base font-semibold text-slate-100">Invite by code</h2>
        <p className="mt-1 text-xs text-slate-400">
          Ask your buddy for their AccountaBuddy code and paste it below. Codes are short-lived and tie directly to their account.
        </p>
        <form onSubmit={handleInviteByCode} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.trim())}
            placeholder="e.g. AB-user123"
            className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
          />
          <Button type="submit" disabled={codeState.status === "loading" || !code}>
            {codeState.status === "loading" ? "Sending…" : "Send invite"}
          </Button>
        </form>
        {codeState.message && (
          <p
            className={
              codeState.kind === "success"
                ? "mt-2 text-xs text-emerald-300"
                : "mt-2 text-xs text-red-400"
            }
          >
            {codeState.message}
          </p>
        )}
      </section>

      {usersQuery.data.length === 0 ? (
        <p className="text-sm text-slate-400">No other users yet. Invite a buddy using their code!</p>
      ) : (
        <ul className="space-y-3">
      {usersQuery.data.map((user) => {
        const status = connectionStatusByUserId.get(user.id);
        const isPending = pendingUserId === user.id;
        const isDisabled = Boolean(status?.disabled || isPending || sendInviteMutation.isPending);
        const userFeedback = feedback && feedback.userId === user.id ? feedback : null;

        return (
          <li
            key={user.id}
            className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-100 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p className="font-medium">{user.name ?? user.email}</p>
              <p className="text-slate-400">{user.email}</p>
              {status && (
                <p className="text-xs text-slate-400">{status.label}</p>
              )}
              {userFeedback && (
                <p
                  className={
                    userFeedback.kind === "success"
                      ? "text-xs text-emerald-300"
                      : "text-xs text-red-400"
                  }
                >
                  {userFeedback.message}
                </p>
              )}
            </div>
            <Button
              onClick={() => handleInvite(user.id)}
              variant="outline"
              disabled={isDisabled}
            >
              {isPending ? "Sending…" : status?.label === "They invited you" ? "Accept from buddies page" : "Invite to buddy"}
            </Button>
          </li>
          );
        })}
        </ul>
      )}
    </div>
  );
}
