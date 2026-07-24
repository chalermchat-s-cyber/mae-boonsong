import { NextResponse } from "next/server";

import type { LoginProvider } from "@/app/admin/_data";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: claimsData, error: authError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (authError || !userId) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const profile = await prisma.profile.findUnique({
    where: { id: userId },
    select: { id: true, displayName: true, createdAt: true },
  });
  if (!profile) return NextResponse.json({ error: "profile not found" }, { status: 404 });

  const claims = claimsData.claims;
  const providerName = String(claims.app_metadata?.provider ?? "email");
  const provider: LoginProvider =
    providerName === "google" || providerName === "facebook"
      ? providerName
      : "email";

  return NextResponse.json({
    user: {
      id: profile.id,
      name: profile.displayName || String(claims.email ?? ""),
      email: String(claims.email ?? ""),
      orders: 0,
      spent: 0,
      subscriber: false,
      joined: profile.createdAt.toISOString().slice(0, 10),
      provider,
      lastLogin: "",
      lastDevice: "",
    },
    // Order migration is the next backend slice; never leak the old demo user's
    // purchases into a newly authenticated account.
    orders: [],
  });
}
