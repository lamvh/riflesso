import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { adminCredentials, safeNextPath } from "@/lib/auth/admin-session-token";
import { hasAdminSession } from "@/lib/auth/require-admin-session";

export const metadata: Metadata = {
  title: "Sign in — Riflesso Studio",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const destination = safeNextPath(Array.isArray(next) ? next[0] : next);
  if (await hasAdminSession()) redirect(destination);

  return (
    <main className="flex min-h-svh items-center justify-center bg-seamless px-[16px] py-[48px] font-sans text-ink">
      <div className="w-full max-w-[360px]">
        <p className="font-sans text-[11px] leading-none font-bold tracking-[0.12em] text-graphite uppercase">
          Riflesso Studio
        </p>
        <h1 className="mt-[10px] font-serif text-[36px] leading-[105%] tracking-[-0.6px]">Content admin</h1>
        <p className="mt-[8px] text-[14px] leading-[140%] text-graphite">Sign in to edit the site.</p>
        <LoginForm next={destination} configured={adminCredentials() !== null} />
      </div>
    </main>
  );
}
