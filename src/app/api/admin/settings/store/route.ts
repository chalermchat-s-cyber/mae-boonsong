import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import {
  getStoreConfiguration,
  parseStoreConfiguration,
  STORE_CONFIGURATION_KEY,
} from "@/lib/store-configuration";

function apiError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("store configuration failed", error);
  return NextResponse.json(
    { error: "Unable to process store configuration." },
    { status: 500 },
  );
}

/** Returns store, shipping, and subscription settings to an administrator. */
export async function GET() {
  try {
    await requirePermission("settings.read");
    return NextResponse.json(await getStoreConfiguration());
  } catch (error) {
    return apiError(error);
  }
}

/**
 * Validates and persists store, shipping, and subscription settings as one
 * document so storefront previews and server-side checkout use one version.
 */
export async function PATCH(req: Request) {
  try {
    await requirePermission("settings.manage");
    const input = await req.json();
    if (
      !input ||
      typeof input !== "object" ||
      !("section" in input) ||
      !("value" in input) ||
      !["store", "shipping", "subscription"].includes(String(input.section))
    ) {
      return NextResponse.json(
        { error: "Invalid settings section." },
        { status: 422 },
      );
    }
    const current = await getStoreConfiguration();
    const candidate =
      input.section === "store"
        ? { ...current, store: input.value }
        : input.section === "shipping"
          ? { ...current, shipping: input.value }
          : { ...current, subscriptionDiscounts: input.value };
    const configuration = parseStoreConfiguration(candidate);

    if (
      input.section === "store" &&
      (!input.value ||
        typeof input.value !== "object" ||
        typeof input.value.name !== "string" ||
        typeof input.value.email !== "string" ||
        typeof input.value.phone !== "string" ||
        !input.value.name.trim() ||
        !input.value.email.trim() ||
        !input.value.phone.trim())
    ) {
      return NextResponse.json(
        { error: "Store name, email, and phone are required." },
        { status: 422 },
      );
    }
    await prisma.storeSetting.upsert({
      where: { key: STORE_CONFIGURATION_KEY },
      create: { key: STORE_CONFIGURATION_KEY, value: configuration },
      update: { value: configuration },
    });
    return NextResponse.json(configuration);
  } catch (error) {
    return apiError(error);
  }
}
