"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { signOut } from "@/lib/auth/admin-auth-actions";
import { DEFAULT_LOGO_URL } from "@/lib/content/site-content-types";
import { CHANGE_AREAS, plural, type ChangeArea } from "@/lib/dashboard/admin-changes";
import {
  VIEW_HREF,
  VIEW_LABEL,
  adminTotals,
  navCount,
  viewFromPath,
  type View,
} from "@/lib/dashboard/admin-views";
import { canOptimizeImage, isPublishableSrc } from "@/lib/media-src";
import {
  HIDEABLE_PARTS,
  isPartShown,
  toggledParts,
  type HideablePart,
} from "@/lib/content/site-visibility";

import { useAdmin } from "./admin-store";
import { GROUPS, HEALTH_DOT, VIEW_ICON } from "./dashboard-nav-config";
import { ThemeToggle } from "./ui/theme-toggle";
import { refreshConnectionHealth, useConnectionHealth } from "./use-connection-health";
import { openCommandPalette } from "./command-palette-events";
import { SaveStatusIndicator } from "./save-status";
import { EyeIcon, EyeOffIcon, SearchMarkIcon, SidebarIcon } from "./ui/icons";
import { toggleSidebar, useSidebarCollapsed } from "./admin-sidebar-state";

/**
 * The wordmark renders at the site's locked dimensions. Its file comes from
 * Site settings, so an edit to the logo previews here as it is typed.
 */
const WORDMARK_WIDTH = 116;
const WORDMARK_HEIGHT = 20;


/**
 * Menu items that double as a quick switch for the public page they manage, so
 * hiding it does not mean a trip to Site settings → Visibility.
 */
const QUICK_HIDE: Partial<Record<View, HideablePart>> = {
  artists: "page:artists",
  policy: "page:policy",
};



/** How often the sidebar re-probes the services while the dashboard is open. */
const HEALTH_POLL_MS = 5 * 60 * 1000;

export function DashboardSidebar() {
  const { state, dispatch, changes } = useAdmin();
  const { overall } = useConnectionHealth();
  useEffect(() => {
    const timer = setInterval(() => void refreshConnectionHealth(), HEALTH_POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const togglePart = (part: HideablePart) => {
    const label = HIDEABLE_PARTS.find((entry) => entry.key === part)?.label ?? "Page";
    const willHide = isPartShown(state.settings, part);
    dispatch({
      type: "settings/set",
      patch: { hiddenParts: toggledParts(state.settings, part) },
    });
    dispatch({
      type: "toast",
      message: willHide ? `${label} hidden from visitors` : `${label} is back on the site`,
    });
  };
  const current = viewFromPath(usePathname());
  const collapsed = useSidebarCollapsed();
  const totals = adminTotals(state);
  const typed = state.settings.logoUrl.trim();
  const logo = isPublishableSrc(typed) ? typed : DEFAULT_LOGO_URL;

  return (
    <aside className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-md lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[var(--admin-sidebar-w)] lg:flex-col lg:overflow-x-hidden lg:transition-[width] lg:duration-200 lg:border-r lg:border-b-0 lg:bg-paper lg:backdrop-blur-none">
      <div className="relative flex h-[52px] items-center justify-between gap-[10px] px-[16px] lg:block lg:h-auto lg:border-b lg:border-line lg:px-[20px] lg:pt-[26px] lg:pb-[22px] lg:sidebar-collapsed:px-[12px]!">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand the sidebar" : "Collapse the sidebar to icons"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-[22px] right-[14px] hidden h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[6px] text-graphite transition-colors hover:bg-hover hover:text-ink lg:flex lg:sidebar-collapsed:static! lg:sidebar-collapsed:mx-auto"
        >
          <SidebarIcon size={16} />
        </button>
        {/* In the dark theme the black wordmark sits on a paper plaque, so the
            locked asset itself is never recoloured. */}
        <Link
          href="/dashboard"
          className="flex w-fit lg:sidebar-collapsed:hidden! admin-dark:rounded-[6px] admin-dark:bg-[#f2f0eb] admin-dark:px-[8px] admin-dark:py-[5px]"
        >
          <Image
            src={logo}
            alt={state.settings.logoAlt || "Riflesso"}
            width={WORDMARK_WIDTH}
            height={WORDMARK_HEIGHT}
            priority
            unoptimized={!canOptimizeImage(logo)}
            className="h-[20px] w-auto"
          />
        </Link>
        <p className="hidden font-serif text-[14px] leading-none text-graphite italic lg:mt-[12px] lg:block lg:sidebar-collapsed:hidden!">
          Content admin
        </p>
        {/* Mobile: the header's search and save status move up beside the logo. */}
        <div className="flex items-center gap-[6px] lg:hidden">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Search the dashboard"
            className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[8px] border border-line bg-paper text-graphite shadow-sheet"
          >
            <SearchMarkIcon size={15} />
          </button>
          <SaveStatusIndicator compact />
          <form action={signOut}>
            <button
              type="submit"
              className="h-[34px] cursor-pointer rounded-[8px] border border-line bg-paper px-[10px] font-sans text-[12px] font-medium text-graphite shadow-sheet hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      <nav
        aria-label="Dashboard"
        className="hidden gap-[2px] px-[12px] pb-[12px] lg:flex lg:flex-1 lg:flex-col lg:gap-[22px] lg:overflow-y-auto lg:pt-[18px] lg:pb-[20px]"
      >
        {GROUPS.map((group) => (
          <div key={group.label ?? "top"} className="flex gap-[2px] lg:flex-col">
            {group.label && (
              <p className="hidden px-[10px] pb-[8px] font-sans text-[11px] leading-none font-bold tracking-[0.12em] text-graphite uppercase lg:block lg:sidebar-collapsed:hidden!">
                {group.label}
              </p>
            )}
            {group.views.map((view) => {
              const active = view === current;
              const count = navCount(view, totals);
              /* Overview and Media hold nothing publishable of their own. */
              const pending = CHANGE_AREAS.includes(view as ChangeArea)
                ? changes[view as ChangeArea]
                : 0;
              const quickPart = QUICK_HIDE[view];
              const pageShown = !quickPart || isPartShown(state.settings, quickPart);
              const Icon = VIEW_ICON[view];
              return (
                <div key={view} className="relative flex shrink-0">
                  <Link
                    href={VIEW_HREF[view]}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? VIEW_LABEL[view] : undefined}
                    className={`group/nav relative flex h-[36px] flex-1 items-center gap-[10px] rounded-[8px] px-[10px] lg:sidebar-collapsed:justify-center lg:sidebar-collapsed:px-0! font-sans text-[14px] leading-none whitespace-nowrap transition-colors ${
                      quickPart ? "pr-[40px]" : ""
                    } ${
                      active
                        ? "bg-seamless font-bold text-ink"
                        : "font-medium text-body hover:bg-hover hover:text-ink"
                    }`}
                  >
                    {/* The active screen is marked by a short ink rule at the
                        sidebar edge, like a ribbon in a book. */}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-[9px] bottom-[9px] -left-[12px] hidden w-[3px] rounded-r-full bg-ink lg:block"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={active ? "text-ink" : "text-graphite group-hover/nav:text-ink"}
                    >
                      <Icon size={16} />
                    </span>
                    <span
                      className={`flex-1 lg:sidebar-collapsed:hidden! ${pageShown ? "" : "text-graphite line-through decoration-1"}`}
                    >
                      {VIEW_LABEL[view]}
                    </span>
                    {pending > 0 && (
                      <span
                        title={`${plural(pending, "unsaved change")}`}
                        className="h-[7px] w-[7px] rounded-full bg-draft lg:sidebar-collapsed:absolute! lg:sidebar-collapsed:top-[5px] lg:sidebar-collapsed:right-[7px]"
                      >
                        <span className="sr-only">{plural(pending, "unsaved change")}</span>
                      </span>
                    )}
                    {view === "status" && overall && (
                      <span
                        title={HEALTH_DOT[overall][1]}
                        className={`h-[8px] w-[8px] rounded-full lg:sidebar-collapsed:absolute! lg:sidebar-collapsed:top-[5px] lg:sidebar-collapsed:right-[7px] ${HEALTH_DOT[overall][0]} ${
                          overall === "error" ? "motion-safe:animate-pulse" : ""
                        }`}
                      >
                        <span className="sr-only">{HEALTH_DOT[overall][1]}</span>
                      </span>
                    )}
                    {count !== null && (
                      <span
                        className={`min-w-[22px] rounded-full px-[6px] py-[3px] text-center lg:sidebar-collapsed:hidden! font-sans text-[11px] font-bold tabular-nums ${
                          active ? "bg-paper text-ink" : "bg-seamless text-graphite"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </Link>
                  {/* Beside the link, not inside it: a button inside <a> is invalid. */}
                  {quickPart && (
                    <button
                      type="button"
                      aria-pressed={!pageShown}
                      aria-label={
                        pageShown
                          ? `Hide the ${VIEW_LABEL[view]} page from visitors`
                          : `Show the ${VIEW_LABEL[view]} page to visitors`
                      }
                      title={
                        pageShown
                          ? "Visible on the site — click to hide"
                          : "Hidden from visitors — click to show"
                      }
                      onClick={() => togglePart(quickPart)}
                      className={`absolute top-1/2 right-[5px] flex h-[26px] w-[26px] lg:sidebar-collapsed:hidden! -translate-y-1/2 cursor-pointer items-center justify-center rounded-[6px] transition-colors hover:bg-paper ${
                        pageShown ? "text-graphite hover:text-ink" : "text-draft"
                      }`}
                    >
                      {pageShown ? <EyeIcon /> : <EyeOffIcon />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="hidden items-center justify-between border-t border-line px-[20px] pt-[14px] lg:flex lg:sidebar-collapsed:hidden!">
        <span className="font-sans text-[12px] font-medium text-graphite">Theme</span>
        <ThemeToggle />
      </div>
      <div className="hidden items-center gap-[10px] px-[20px] py-[16px] lg:flex lg:sidebar-collapsed:hidden!">
        <span
          aria-hidden="true"
          className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-ink font-serif text-[14px] text-paper"
        >
          A
        </span>
        <p className="min-w-0 flex-1 font-sans text-[13px] leading-none font-bold">Admin</p>
        <form action={signOut}>
          <button
            type="submit"
            title="Sign out"
            className="cursor-pointer rounded-[6px] px-[8px] py-[6px] font-sans text-[12px] font-medium text-graphite transition-colors hover:bg-hover hover:text-ink"
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );
}
