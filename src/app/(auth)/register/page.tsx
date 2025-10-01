import Link from "next/link";

import { AuthForm } from "@/components/forms/AuthForm";
import { buttonVariants } from "@/components/ui/buttonVariants";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-16">
        <AuthForm mode="register" />
        <p className="text-sm text-slate-400">
          Already have an account?{" "}
          <Link className={buttonVariants({ variant: "ghost" })} href="/login">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
