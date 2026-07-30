import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { getDashboardOverview } from "@/lib/dashboard-overview";

/** Returns live revenue, inventory, subscription, and order overview metrics. */
export async function GET() {
  try {
    await requirePermission("dashboard.read");
    return NextResponse.json(await getDashboardOverview());
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("dashboard overview failed", error);
    return NextResponse.json(
      { error: "Unable to load dashboard overview." },
      { status: 500 },
    );
  }
}
