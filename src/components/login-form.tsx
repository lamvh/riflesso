"use client";

import { useActionState } from "react";

import { signIn, type SignInState } from "@/lib/auth/admin-auth-actions";

const INITIAL: SignInState = { error: null };

const FIELD =
  "mt-[6px] block h-[40px] w-full rounded-[6px] border border-line bg-paper px-[12px] text-[14px] text-ink outline-none focus:border-ink";

/** Username + password form for the single dashboard account. */
export function LoginForm({ next, configured }: { next: string; configured: boolean }) {
  const [state, action, pending] = useActionState(signIn, INITIAL);
  const error =
    state.error ?? (configured ? null : "Sign-in is not configured — set ADMIN_USERNAME and ADMIN_PASSWORD");

  return (
    <form action={action} className="mt-[28px] flex flex-col gap-[16px]">
      <input type="hidden" name="next" value={next} />
      <label className="text-[13px] font-medium">
        Username
        <input name="username" autoComplete="username" required autoFocus className={FIELD} />
      </label>
      <label className="text-[13px] font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={FIELD}
        />
      </label>
      {error && (
        <p role="alert" className="text-[13px] leading-[140%] text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || !configured}
        className="h-[40px] cursor-pointer rounded-[6px] border border-ink bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-ink/85 disabled:cursor-default disabled:border-line disabled:bg-hover disabled:text-subtle"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
