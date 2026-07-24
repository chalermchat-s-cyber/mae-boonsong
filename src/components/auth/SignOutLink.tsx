"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

export function SignOutLink() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        await createClient().auth.signOut();
        router.replace("/signin");
        router.refresh();
      }}
      className="inline-flex items-center gap-1.5 text-sm text-stone transition-colors hover:text-rust"
    >
      <LogOut className="size-4" aria-hidden /> ออกจากระบบ
    </button>
  );
}

