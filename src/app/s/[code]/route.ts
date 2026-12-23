import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/** Lien suivi d'un post ou d'une story : compte le clic, puis envoie sur la bonne page. Aucun cookie posé. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const base = new URL(req.url).origin;
  if (!/^[a-z0-9-]{2,30}$/i.test(code)) return NextResponse.redirect(new URL("/", base));
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data } = await db.rpc("boutique_lien", { p_code: code });
  const vers = new URL(typeof data === "string" && data.startsWith("/") && !data.startsWith("//") ? data : "/", base);
  if (data) vers.searchParams.set("s", code.toLowerCase());
  return NextResponse.redirect(vers, { status: 302, headers: { "Cache-Control": "no-store" } });
}
