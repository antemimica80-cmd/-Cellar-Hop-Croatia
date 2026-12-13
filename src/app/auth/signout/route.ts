import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const lang = String(form.get("lang") ?? "hr").replace(/[^a-z]/g, "") || "hr";
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL(`/${lang}`, request.nextUrl.origin), { status: 303 });
}
