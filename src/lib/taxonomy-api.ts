import { NextResponse } from "next/server";

import { AuthorizationError } from "@/lib/auth/authorization";

/**
 * Converts errors shared by the taxonomy APIs into a consistent HTTP response,
 * including authorization failures and duplicate database identifiers.
 */
export function taxonomyError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  ) {
    return NextResponse.json({ error: "รหัสรายการนี้มีอยู่แล้ว" }, { status: 409 });
  }
  throw error;
}

/**
 * Creates a readable identifier for a category or life stage. A short UUID is
 * used when the source contains no Latin characters and produces an empty slug.
 */
export function slugifyTaxonomy(value: string, prefix: string) {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Captures request metadata for AdminAuditLog so an administrator can trace
 * the IP address and user agent associated with a mutation.
 */
export function requestAudit(req: Request) {
  return {
    ipAddress:
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    userAgent: req.headers.get("user-agent") || undefined,
  };
}
