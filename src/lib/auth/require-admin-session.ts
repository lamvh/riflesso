import "server-only";

import { cookies } from "next/headers";

import { ADMIN_SESSION_COOKIE, isValidSessionToken } from "./admin-session-token";

/** True when this request carries a valid dashboard sign-in. */
export async function hasAdminSession(): Promise<boolean> {
  const store = await cookies();
  return isValidSessionToken(store.get(ADMIN_SESSION_COOKIE)?.value);
}

/**
 * Guard for every dashboard server action. Server actions can be invoked by
 * POSTing to any route, so the proxy's path matcher alone does not cover them.
 */
export async function requireAdminSession(): Promise<void> {
  if (!(await hasAdminSession())) throw new Error("Not signed in — sign in to the dashboard again");
}
