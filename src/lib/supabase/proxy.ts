import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Keep the UI buildable before deployment secrets are configured.
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getClaims verifies the token and refreshes it when needed.
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const adminPath = path.startsWith("/admin") || path.startsWith("/api/admin");
  const protectedPath = path.startsWith("/profile") || adminPath;

  if (protectedPath && !data?.claims) {
    const signIn = request.nextUrl.clone();
    signIn.pathname = "/signin";
    signIn.searchParams.set("next", path);
    return NextResponse.redirect(signIn);
  }

  if (adminPath && data?.claims) {
    const role = (data.claims.app_metadata as { role?: string } | undefined)?.role;
    if (role !== "admin" && role !== "staff") {
      if (path.startsWith("/api/")) {
        return NextResponse.json({ error: "forbidden" }, { status: 403 });
      }
      const destination = request.nextUrl.clone();
      destination.pathname = "/profile";
      destination.search = "";
      return NextResponse.redirect(destination);
    }
  }

  if (data?.claims && (path === "/signin" || path === "/signup")) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/profile";
    destination.search = "";
    return NextResponse.redirect(destination);
  }

  return response;
}
