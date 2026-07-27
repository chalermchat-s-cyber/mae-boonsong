import { redirect } from "next/navigation";

import {
  AuthorizationError,
  requirePermission,
} from "@/lib/auth/authorization";

/** Blocks direct navigation to user administration without user.read. */
export default async function UsersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    await requirePermission("user.read");
  } catch (error) {
    if (error instanceof AuthorizationError) redirect("/admin");
    throw error;
  }
  return children;
}
