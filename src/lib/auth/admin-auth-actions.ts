"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_S,
  adminCredentials,
  createSessionToken,
  credentialsMatch,
  safeNextPath,
} from "./admin-session-token";

export type SignInState = { error: string | null };

/** Checks the typed account against the environment and, on a match, sets the session cookie. */
export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  if (!adminCredentials()) {
    return { error: "Sign-in is not configured — set ADMIN_USERNAME and ADMIN_PASSWORD" };
  }

  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!(await credentialsMatch(username, password))) {
    return { error: "Wrong username or password" };
  }

  const token = await createSessionToken();
  if (!token) return { error: "Sign-in is not configured" };

  (await cookies()).set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE_S,
  });
  redirect(safeNextPath(formData.get("next")));
}

export async function signOut() {
  (await cookies()).delete(ADMIN_SESSION_COOKIE);
  redirect("/login");
}
