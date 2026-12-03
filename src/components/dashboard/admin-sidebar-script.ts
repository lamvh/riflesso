/*
 * Shared by the inline pre-paint script (server) and the toggle (client), so
 * it carries no "use client": see admin-sidebar-state.ts.
 */
export const SIDEBAR_KEY = "riflesso-admin-sidebar";
export const SIDEBAR_ATTRIBUTE = "data-admin-sidebar";

/** Runs inline before the dashboard paints, so a collapsed sidebar never flashes wide on reload. */
export const ADMIN_SIDEBAR_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(SIDEBAR_KEY)})==="collapsed")document.documentElement.setAttribute(${JSON.stringify(SIDEBAR_ATTRIBUTE)},"collapsed")}catch(e){}})()`;
