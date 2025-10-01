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
