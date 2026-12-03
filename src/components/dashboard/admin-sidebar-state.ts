"use client";

import { useSyncExternalStore } from "react";

import { SIDEBAR_ATTRIBUTE as ATTRIBUTE, SIDEBAR_KEY } from "./admin-sidebar-script";

/*
 * The desktop sidebar can be collapsed to its icons. The choice is remembered
 * in this browser and lives as `data-admin-sidebar="collapsed"` on <html>:
 * CSS reads it (the `sidebar-collapsed:` variant and `--admin-sidebar-w` in
 * globals.css), so the layout never waits on React and a reload never flashes
 * the wide sidebar first.
 */

const isCollapsed = () => document.documentElement.getAttribute(ATTRIBUTE) === "collapsed";

export function toggleSidebar() {
  const collapse = !isCollapsed();
  if (collapse) document.documentElement.setAttribute(ATTRIBUTE, "collapsed");
  else document.documentElement.removeAttribute(ATTRIBUTE);
  try {
    localStorage.setItem(SIDEBAR_KEY, collapse ? "collapsed" : "expanded");
  } catch {
    /* Private mode: the choice lasts for this page only. */
  }
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [ATTRIBUTE] });
  return () => observer.disconnect();
}

/** For labels and aria-expanded only; the layout itself follows the attribute in CSS. */
export const useSidebarCollapsed = () => useSyncExternalStore(subscribe, isCollapsed, () => false);
