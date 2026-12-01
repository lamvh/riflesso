/**
 * Runs once when the server starts.
 *
 * On some networks a TCP connect to Cloudflare (R2, the r2.dev host) takes
 * about a second, while Node gives each address only 250ms before trying the
 * next and then fails with ETIMEDOUT. The `dev` / `start` scripts pass
 * --network-family-autoselection-attempt-timeout, but Next runs the app in a
 * child process, so the same limit is set here where it always applies.
 * Workers have no such setting; the guard skips it there.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const net = await import("node:net");
  if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
    net.setDefaultAutoSelectFamilyAttemptTimeout(2000);
  }
}
