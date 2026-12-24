import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { COOKIE_PAYS } from "@/lib/prix";
import { politique } from "@/lib/securite";

const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CLE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Pages personnelles et envois : session tenue à jour, et politique de sécurité signée pour chaque visite. */
export async function middleware(req: NextRequest) {
  const session = /^\/(compte|equipe|avance|suivi|auth|api)(\/|$)/.test(req.nextUrl.pathname);
  const page = /^\/(compte|equipe|avance|suivi)(\/|$)/.test(req.nextUrl.pathname);
  const nonce = page ? btoa(crypto.randomUUID()) : null;
  const csp = nonce ? politique(SUPABASE, nonce, process.env.NODE_ENV === "development") : null;
  const suivant = () => {
    const entetes = new Headers(req.headers);
    if (csp) entetes.set("Content-Security-Policy", csp); // Next y lit le nonce pour signer ses scripts
    return NextResponse.next({ request: { headers: entetes } });
  };
  let res = suivant();

  if (session && SUPABASE && CLE && req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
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
  // Le pays vient de l'hébergeur, d'après la connexion. Il ne sert qu'à afficher : la commande le relit elle même.
  const pays = req.headers.get("x-vercel-ip-country");
  if (pays && /^[A-Z0-9]{2}$/.test(pays) && req.cookies.get(COOKIE_PAYS)?.value !== pays) res.cookies.set(COOKIE_PAYS, pays, { path: "/", sameSite: "lax", secure: req.nextUrl.protocol === "https:" });
  if (csp) {
    res.headers.set("Content-Security-Policy", csp);
    res.headers.set("Cache-Control", "private, no-store");
  }
  return res;
}

/** Toutes les pages, sauf les fichiers (images, vidéos, scripts). */
export const config = { matcher: ["/((?!_next/|photos/|models/|fonts/|video/|audio/|.*\\.[a-z0-9]+$).*)"] };
