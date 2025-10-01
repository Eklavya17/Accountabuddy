"use client";

import { trpc } from "@/lib/trpc";

export function UsersClient() {
  const usersQuery = trpc.user.list.useQuery();

  if (usersQuery.status === "pending") {
    return <p className="text-sm text-slate-400">Loading accountabuddies…</p>;
  }

  if (usersQuery.status === "error") {
    return <p className="text-sm text-red-400">Unable to fetch users.</p>;
  }

  if (usersQuery.data.length === 0) {
    return <p className="text-sm text-slate-400">No other users yet. Invite a buddy!</p>;
  }

  return (
    <ul className="space-y-3">
      {usersQuery.data.map((user) => (
        <li
          key={user.id}
          className="rounded-lg border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-100"
        >
          <p className="font-medium">{user.name ?? user.email}</p>
          <p className="text-slate-400">{user.email}</p>
        </li>
      ))}
    </ul>
  );
}
