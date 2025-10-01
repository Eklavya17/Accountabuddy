import Link from "next/link";

import { buttonVariants } from "@/components/ui/buttonVariants";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-24 text-center">
        <h1 className="text-4xl font-bold sm:text-5xl">
          Stay accountable with a two-person work pact.
        </h1>
        <p className="text-lg text-slate-300">
          AccountaBuddy helps you and a partner commit mock cash to your goals,
          clock into focused sessions, and build momentum together.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link className={buttonVariants()} href="/register">
            Get started
          </Link>
          <Link className={buttonVariants({ variant: "outline" })} href="/login">
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
