import type { Metadata } from "next";
import { connection } from "next/server";

import { AdminChrome } from "@/components/dashboard/admin-chrome";
import { AdminProvider } from "@/components/dashboard/admin-store";
import { AutosaveProvider } from "@/components/dashboard/autosave-context";
import { ADMIN_THEME_SCRIPT } from "@/components/dashboard/admin-theme-script";
import { ADMIN_SIDEBAR_SCRIPT } from "@/components/dashboard/admin-sidebar-script";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DatabaseUnreachableNotice } from "@/components/dashboard/database-unreachable-notice";
import { DashboardMobileNav } from "@/components/dashboard/dashboard-mobile-nav";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { loadDashboardContent } from "@/lib/content/load-dashboard-content";

export const metadata: Metadata = {
  title: "Content admin — Riflesso Studio",
  description: "Content dashboard for the Riflesso site.",
  robots: { index: false, follow: false },
};

/**
 * One provider for the whole dashboard, mounted above the router outlet, so the
 * working draft survives navigation between screens. Content is read fresh on
 * every request — drafts included — never from the public cache.
 */
export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const initial = await loadDashboardContent();

  return (
    <AdminProvider initial={initial}>
      <AutosaveProvider>
      <div data-admin className="min-h-svh bg-seamless font-sans text-ink">
        {/* Sets the theme before first paint; see admin-theme.ts. */}
        <script dangerouslySetInnerHTML={{ __html: ADMIN_THEME_SCRIPT }} />
        {/* Folds the sidebar before first paint when it was left collapsed. */}
        <script dangerouslySetInnerHTML={{ __html: ADMIN_SIDEBAR_SCRIPT }} />
        <DashboardSidebar />
        <div className="transition-[padding] duration-200 lg:pl-[var(--admin-sidebar-w)]">
          {initial.source === "unreachable" && <DatabaseUnreachableNotice />}
          <DashboardHeader />
          <main className="mx-auto w-full max-w-[1400px] px-[16px] pt-[20px] pb-[calc(96px+env(safe-area-inset-bottom))] sm:px-[28px] lg:pb-[72px]">
            {children}
          </main>
        </div>
        <DashboardMobileNav />
        <AdminChrome />
      </div>
      </AutosaveProvider>
    </AdminProvider>
  );
}
