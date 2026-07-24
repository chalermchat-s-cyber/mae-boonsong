import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export class AuthorizationError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

export type AuthorizationContext = {
  userId: string;
  roles: string[];
  permissions: string[];
};

export async function getAuthorizationContext(): Promise<AuthorizationContext> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) throw new AuthorizationError(401, "unauthorized");

  // The database status blocks suspended users immediately, even while an
  // already-issued Supabase access token has not expired yet.
  const profile = await prisma.profile.findUnique({
    where: { id: userId },
    select: { status: true },
  });
  if (!profile || profile.status === "SUSPENDED") {
    throw new AuthorizationError(403, "account suspended");
  }

  const assignments = await prisma.userRole.findMany({
    where: {
      userId,
      role: { active: true },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: {
      role: {
        select: {
          key: true,
          permissions: {
            select: { permission: { select: { key: true } } },
          },
        },
      },
    },
  });

  const roles = assignments.map(({ role }) => role.key);
  const permissions = [
    ...new Set(
      assignments.flatMap(({ role }) =>
        role.permissions.map(({ permission }) => permission.key),
      ),
    ),
  ];
  return { userId, roles, permissions };
}

export async function requirePermission(
  permission: string,
): Promise<AuthorizationContext> {
  const context = await getAuthorizationContext();
  if (
    !context.roles.includes("superadmin") &&
    !context.permissions.includes(permission)
  ) {
    throw new AuthorizationError(403, "forbidden");
  }
  return context;
}
