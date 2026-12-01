/**
 * Runs once when the server starts. The Node setup lives in its own module so
 * the Edge build of this file never sees `node:net`.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./instrumentation-node");
}
