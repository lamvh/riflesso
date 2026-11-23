"use server";

import { requireAdminSession } from "@/lib/auth/require-admin-session";

import type { ConnectionReport } from "./external-connection-types";
import { checkAllConnections } from "./external-connection-checks";

/**
 * Server action behind the Settings → Connections panel. Read-only: it probes
 * each service and reports, it never writes.
 *
 * Signed-in editors only. It reveals hosts and missing variable names, never keys.
 */
export async function checkExternalConnections(): Promise<ConnectionReport> {
  await requireAdminSession();
  return checkAllConnections();
}
