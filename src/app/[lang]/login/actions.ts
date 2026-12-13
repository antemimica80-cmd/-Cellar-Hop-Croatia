"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error" | "not_configured" };

export async function sendLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { status: "not_configured" };

  const email = String(formData.get("email") ?? "").trim();
  const lang = String(formData.get("lang") ?? "hr");
  if (!email.includes("@")) return { status: "error" };

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // Winery accounts are created by the admin (invite), never by self sign-up.
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/confirm?next=/${lang}/dashboard`,
    },
  });

  // Same answer whether or not the address exists, so accounts cannot be probed.
  if (error && error.status !== 422 && error.status !== 400) return { status: "error" };
  return { status: "sent" };
}
