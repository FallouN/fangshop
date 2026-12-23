import { NextResponse } from "next/server";
import { supabaseServeur } from "@/lib/supabase/server";

/** Retour du lien reçu par mail (confirmation, mot de passe oublié). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const suite = url.searchParams.get("suite");
  const dest = suite && /^\/(?!\/)[a-z0-9/_-]*$/i.test(suite) ? suite : "/compte";
  if (code) {
    const db = await supabaseServeur();
    await db.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(dest, url.origin));
}
