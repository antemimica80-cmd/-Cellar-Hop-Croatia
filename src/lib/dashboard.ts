import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { hasLocale } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";

export type Session = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  email: string;
  isAdmin: boolean;
  lang: string;
};

/** Signed-in winery user or admin; otherwise redirect to login. */
export async function requireSession(lang: string): Promise<Session> {
  await connection();
  if (!hasLocale(lang)) notFound();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) redirect(`/${lang}/login`);
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect(`/${lang}/login`);
  const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", claims.sub).single();
  if (error) console.error(`Profile query failed: ${error.message}`);
  return {
    supabase,
    userId: claims.sub,
    email: (claims.email as string) ?? "",
    isAdmin: profile?.role === "admin",
    lang,
  };
}

/** The winery row, if the caller may edit it (RLS hides it otherwise). */
export async function requireWinery(session: Session, wineryId: string) {
  const { data } = await session.supabase.from("wineries").select("*").eq("id", wineryId).maybeSingle();
  if (!data) notFound();
  return data;
}

export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
