import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_SESSION_COOKIE, isValidSessionToken } from "@/lib/auth/admin-session-token";

/**
 * Keeps the dashboard and its upload route behind the sign-in. Pages redirect
 * to /login (and come back afterwards); API calls get a 401. Server actions
 * check the session themselves too — see require-admin-session.ts.
 */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (await isValidSessionToken(token)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const login = new URL("/login", request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/api/media/:path*"],
};
