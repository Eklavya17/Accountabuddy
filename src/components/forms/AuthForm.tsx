"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { z } from "zod";
import { TRPCClientError } from "@trpc/client";

import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/Button";

const loginSchema = z.object({
	email: z.string().email({ message: "Enter a valid email address" }),
	password: z.string().min(8, "Password must be at least 8 characters"),
});

const registerSchema = loginSchema.extend({
	name: z.string().min(1, "Name is required"),
});

type LoginInput = z.infer<typeof loginSchema>;
type RegisterInput = z.infer<typeof registerSchema>;

/**
 * Supported modes for the authentication form component.
 */
type AuthFormProps = {
	mode: "login" | "register";
};

/**
 * Authentication form that handles both login and registration flows using credential auth.
 */
export function AuthForm({ mode }: AuthFormProps) {
	const router = useRouter();
	const isRegister = mode === "register";
	const registerMutation = trpc.user.register.useMutation();
	const [formState, setFormState] = useState({
		name: "",
		email: "",
		password: "",
	});
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	/**
	 * Updates the local form state in response to user input and clears any prior error.
	 */
	const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value } = event.target;
		setFormState((prev) => ({ ...prev, [name]: value }));
		if (error) {
			setError(null);
		}
	};

	/**
	 * Validates the form, optionally registers a new user, and initiates a credentials sign-in.
	 */
	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		const schema = isRegister ? registerSchema : loginSchema;
		const parsed = schema.safeParse(formState);
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message ?? "Invalid input");
			setSubmitting(false);
			return;
		}

		try {
			if (isRegister) {
				const { name, email, password } = parsed.data as RegisterInput;
				await registerMutation.mutateAsync({ name, email, password });
			}

			const { email, password } = parsed.data as LoginInput;
			const result = await signIn("credentials", {
				email,
				password,
				redirect: false,
			});

			if (result?.error) {
				setError("Invalid credentials");
				return;
			}

			router.push("/dashboard");
		} catch (err) {
			const message =
				err instanceof TRPCClientError
					? err.message
				: err instanceof Error
					? err.message
					: "Something went wrong";
			setError(message);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<form
			onSubmit={handleSubmit}
			className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
		>
			<div className="space-y-1">
				<h1 className="text-xl font-semibold text-slate-900">
					{isRegister ? "Create your account" : "Welcome back"}
				</h1>
				<p className="text-sm text-slate-500">
					{isRegister
						? "Sign up to start tracking accountability with your team."
						: "Log in with the credentials you received to continue."}
				</p>
			</div>

			{isRegister && (
				<label className="flex flex-col gap-1 text-sm" htmlFor="name">
					<span className="font-medium text-slate-700">Name</span>
					<input
						id="name"
						name="name"
						type="text"
						value={formState.name}
						onChange={handleChange}
						required
						disabled={submitting}
						className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
					/>
				</label>
			)}

			<label className="flex flex-col gap-1 text-sm" htmlFor="email">
				<span className="font-medium text-slate-700">Email</span>
				<input
					id="email"
					name="email"
					type="email"
					value={formState.email}
					onChange={handleChange}
					required
					disabled={submitting}
					className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
				/>
			</label>

			<label className="flex flex-col gap-1 text-sm" htmlFor="password">
				<span className="font-medium text-slate-700">Password</span>
				<input
					id="password"
					name="password"
					type="password"
					value={formState.password}
					onChange={handleChange}
					required
					disabled={submitting}
					className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
				/>
			</label>

			{error && (
				<p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
					{error}
				</p>
			)}

			<Button type="submit" disabled={submitting} className="w-full">
				{submitting ? "Submitting..." : isRegister ? "Register" : "Log in"}
			</Button>

			<p className="text-center text-xs text-slate-500">
				{submitting ? "Hold tight while we verify everything." : "All fields are required."}
			</p>
		</form>
	);
}
