import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { politique } from "@/lib/securite";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CLE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Pages personnelles et envois : session tenue à jour, et politique de sécurité signée pour chaque visite. */
export async function middleware(req: NextRequest) {
  const page = /^\/(compte|equipe|avance|suivi)(\/|$)/.test(req.nextUrl.pathname);
  const nonce = page ? btoa(crypto.randomUUID()) : null;
  const csp = nonce ? politique(SUPABASE, nonce, process.env.NODE_ENV === "development") : null;
  const suivant = () => {
    const entetes = new Headers(req.headers);
    if (csp) entetes.set("Content-Security-Policy", csp); // Next y lit le nonce pour signer ses scripts
    return NextResponse.next({ request: { headers: entetes } });
  };
  let res = suivant();

  if (SUPABASE && CLE && req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const db = createServerClient(SUPABASE, CLE, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (liste) => {
          liste.forEach(({ name, value }) => req.cookies.set(name, value));
          res = suivant();
          liste.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    await db.auth.getUser();
  }
  if (csp) {
    res.headers.set("Content-Security-Policy", csp);
    res.headers.set("Cache-Control", "private, no-store");
  }
  return res;
}

export const config = { matcher: ["/compte/:path*", "/equipe/:path*", "/avance/:path*", "/suivi/:path*", "/auth/:path*", "/api/:path*"] };
