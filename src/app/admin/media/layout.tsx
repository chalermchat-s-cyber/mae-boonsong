import { redirect } from "next/navigation";

import {
  AuthorizationError,
  requirePermission,
} from "@/lib/auth/authorization";

/** Blocks direct navigation to the media module without media.read. */
export default async function MediaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requirePermission("media.read");
  } catch (error) {
    if (error instanceof AuthorizationError) redirect("/admin");
    throw error;
  }
  return children;
}
