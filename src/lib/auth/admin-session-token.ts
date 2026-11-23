/**
 * Dashboard sign-in: one hard-coded account whose username and password come
 * from the environment (ADMIN_USERNAME / ADMIN_PASSWORD). A signed-in browser
 * carries a cookie `<expiry>.<signature>`, HMAC-SHA256 signed with a key built
 * from ADMIN_SESSION_SECRET (or, when unset, from the credentials themselves —
 * so changing the password signs every browser out).
 *
 * Web Crypto only, no Node APIs: this file runs in the proxy, in server
 * actions and in route handlers, on Node and on Cloudflare Workers alike.
 */

export const ADMIN_SESSION_COOKIE = "riflesso_admin";

/** How long one sign-in lasts. */
export const ADMIN_SESSION_MAX_AGE_S = 60 * 60 * 24 * 7;

type AdminCredentials = { username: string; password: string; secret: string };

/** The configured account, or null when either value is missing — sign-in is then closed. */
export function adminCredentials(): AdminCredentials | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) return null;
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() || `${username}:${password}`;
  return { username, password, secret };
}

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function sign(secret: string, message: string): Promise<string> {
  const key = await hmacKey(secret);
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

/** Compare two strings in time that does not depend on where they differ. */
function sameString(a: string, b: string): boolean {
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}

/**
 * True when the typed pair matches the configured account. Both sides are
 * HMAC'd first so the comparison runs over equal-length digests.
 */
export async function credentialsMatch(username: string, password: string): Promise<boolean> {
  const account = adminCredentials();
  if (!account) return false;
  const [typed, expected] = await Promise.all([
    sign(account.secret, `${username}\u0000${password}`),
    sign(account.secret, `${account.username}\u0000${account.password}`),
  ]);
  return sameString(typed, expected);
}

/** A fresh cookie value for the configured account. */
export async function createSessionToken(now = Date.now()): Promise<string | null> {
  const account = adminCredentials();
  if (!account) return null;
  const expiry = String(now + ADMIN_SESSION_MAX_AGE_S * 1000);
  return `${expiry}.${await sign(account.secret, `${account.username}.${expiry}`)}`;
}

/** True when the cookie value was signed by this deployment and has not expired. */
export async function isValidSessionToken(token: string | undefined, now = Date.now()): Promise<boolean> {
  const account = adminCredentials();
  if (!account || !token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const expiry = token.slice(0, dot);
  const expiresAt = Number(expiry);
  if (!Number.isFinite(expiresAt) || expiresAt <= now) return false;
  const expected = await sign(account.secret, `${account.username}.${expiry}`);
  return sameString(token.slice(dot + 1), expected);
}

/**
 * Only same-site paths survive as a post-login destination; anything else
 * (absolute URLs, `//host`, back-slashes) falls back to the dashboard.
 */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return "/dashboard";
  }
  return raw;
}
