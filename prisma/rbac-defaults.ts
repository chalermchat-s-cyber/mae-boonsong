export const PERMISSIONS = [
  "dashboard.read",
  "product.read",
  "product.create",
  "product.update",
  "product.delete",
  "taxonomy.read",
  "taxonomy.manage",
  "order.read",
  "order.update",
  "order.refund",
  "stock.read",
  "stock.adjust",
  "customer.read",
  "customer.update",
  "promotion.read",
  "promotion.manage",
  "media.read",
  "media.manage",
  "settings.read",
  "settings.manage",
  "user.read",
  "user.manage",
  "role.read",
  "role.manage",
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number];

const allExcept = (...excluded: PermissionKey[]) =>
  PERMISSIONS.filter((permission) => !excluded.includes(permission));

export const DEFAULT_ROLES: Record<
  string,
  { name: string; description: string; permissions: readonly PermissionKey[] }
> = {
  superadmin: {
    name: "Superadmin",
    description: "Full system access; cannot be managed by ordinary admins",
    permissions: PERMISSIONS,
  },
  admin: {
    name: "Admin",
    description: "Store administration without role or superadmin management",
    permissions: allExcept("role.manage"),
  },
  warehouse: {
    name: "Warehouse",
    description: "Inventory and fulfilment operations",
    permissions: [
      "dashboard.read",
      "product.read",
      "order.read",
      "order.update",
      "stock.read",
      "stock.adjust",
      "media.read",
    ],
  },
  "customer-support": {
    name: "Customer support",
    description: "Customer and order support",
    permissions: [
      "dashboard.read",
      "product.read",
      "order.read",
      "order.update",
      "customer.read",
      "customer.update",
      "promotion.read",
    ],
  },
  "content-manager": {
    name: "Content manager",
    description: "Catalog, promotion, and media management",
    permissions: [
      "dashboard.read",
      "product.read",
      "product.create",
      "product.update",
      "taxonomy.read",
      "taxonomy.manage",
      "promotion.read",
      "promotion.manage",
      "media.read",
      "media.manage",
      "settings.read",
    ],
  },
  customer: {
    name: "Customer",
    description: "Storefront customer",
    permissions: [],
  },
};

