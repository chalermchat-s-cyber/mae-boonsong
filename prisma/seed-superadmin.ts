import { createClient, type User } from "@supabase/supabase-js";
import { config } from "dotenv";

config({ path: ".env.local" });
config();

const { prisma } = await import("../src/lib/prisma");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.SUPERADMIN_PASSWORD;
const resetPassword = process.env.SUPERADMIN_RESET_PASSWORD === "true";
const displayName =
  process.env.SUPERADMIN_DISPLAY_NAME?.trim() || "PETTO Superadmin";

if (!url || !serviceRoleKey || !email) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, or SUPERADMIN_EMAIL",
  );
}
if (password && password.length < 12) {
  throw new Error("SUPERADMIN_PASSWORD must contain at least 12 characters");
}

// Preflight Prisma/RBAC before changing the privileged Auth account.
const superadminRole = await prisma.role.findUnique({
  where: { key: "superadmin" },
  select: { id: true },
});
if (!superadminRole) {
  throw new Error("RBAC is not seeded. Run `bun run db:seed:rbac` first.");
}

const supabase = createClient(url, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});

async function findUserByEmail(): Promise<User | null> {
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw error;
    const user = data.users.find(
      (candidate) => candidate.email?.toLowerCase() === email,
    );
    if (user) return user;
    if (data.users.length < 1000) return null;
  }
}

const existing = await findUserByEmail();
let user: User;

if (existing) {
  const { data, error } = await supabase.auth.admin.updateUserById(existing.id, {
    ...(resetPassword && password ? { password } : {}),
    email_confirm: true,
    app_metadata: {
      ...existing.app_metadata,
      role: "superadmin",
      roles: ["superadmin"],
    },
    user_metadata: {
      ...existing.user_metadata,
      display_name: displayName,
    },
  });
  if (error) throw error;
  user = data.user;
} else {
  if (!password) {
    throw new Error("SUPERADMIN_PASSWORD is required when creating a new user");
  }
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "superadmin", roles: ["superadmin"] },
    user_metadata: { display_name: displayName },
  });
  if (error) throw error;
  user = data.user;
}

await prisma.$transaction(async (tx) => {
  await tx.profile.upsert({
    where: { id: user.id },
    update: { displayName },
    create: { id: user.id, displayName },
  });
  await tx.userRole.upsert({
    where: {
      userId_roleId: {
        userId: user.id,
        roleId: superadminRole.id,
      },
    },
    update: { expiresAt: null },
    create: {
      userId: user.id,
      roleId: superadminRole.id,
    },
  });
});

console.log(
  `${existing ? "Updated" : "Created"} superadmin ${email} (${user.id})`,
);
await prisma.$disconnect();
