import { config } from "dotenv";

import { DEFAULT_ROLES, PERMISSIONS } from "./rbac-defaults";

config({ path: ".env.local" });
config();

const { prisma } = await import("../src/lib/prisma");

for (const key of PERMISSIONS) {
  const [resource, action] = key.split(".");
  await prisma.permission.upsert({
    where: { key },
    update: { resource, action },
    create: { key, resource, action },
  });
}

for (const [key, definition] of Object.entries(DEFAULT_ROLES)) {
  const role = await prisma.role.upsert({
    where: { key },
    update: {
      name: definition.name,
      description: definition.description,
      system: true,
      active: true,
    },
    create: {
      key,
      name: definition.name,
      description: definition.description,
      system: true,
    },
  });

  const permissions = await prisma.permission.findMany({
    where: { key: { in: [...definition.permissions] } },
    select: { id: true },
  });

  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
    prisma.rolePermission.createMany({
      data: permissions.map(({ id }) => ({
        roleId: role.id,
        permissionId: id,
      })),
      skipDuplicates: true,
    }),
  ]);
}

console.log(
  `Seeded ${Object.keys(DEFAULT_ROLES).length} roles and ${PERMISSIONS.length} permissions`,
);
await prisma.$disconnect();
