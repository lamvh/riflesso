/**
 * True inside a Cloudflare Worker. `next dev` runs on Node, where the
 * bindings are local simulations, so callers that would write through a
 * binding (R2, Images) only use it when this holds.
 */
export const onCloudflareWorkers = () =>
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
