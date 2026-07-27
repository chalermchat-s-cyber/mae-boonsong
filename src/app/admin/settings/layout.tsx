import { redirect } from "next/navigation";

import {
  AuthorizationError,
  requirePermission,
} from "@/lib/auth/authorization";

/** Blocks direct navigation to store settings without settings.read. */
export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requirePermission("settings.read");
  } catch (error) {
    if (error instanceof AuthorizationError) redirect("/admin");
    throw error;
  }
  return children;
}
