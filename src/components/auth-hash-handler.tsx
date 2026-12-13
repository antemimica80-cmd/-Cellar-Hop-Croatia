"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Supabase invite emails sign people in with tokens in the URL hash (#access_token=…),
 * which the server never sees. Store that session in cookies and continue to the dashboard.
 */
export function AuthHashHandler() {
  const router = useRouter();
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (!access_token || !refresh_token || !process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    createClient()
      .auth.setSession({ access_token, refresh_token })
      .then(({ error }) => {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        if (!error) router.replace("/hr/dashboard");
      });
  }, [router]);
  return null;
}
