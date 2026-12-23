"use client";
import { useEffect, useState } from "react";
import { supabaseNavigateur } from "@/lib/supabase/client";
import { Acces } from "./Acces";
import { MonCompte } from "./MonCompte";

export type Arch = { slug: string; name: string };

export function EspaceCompte({ archetypes, image }: { archetypes: Arch[]; image: string | null }) {
  const db = supabaseNavigateur();
  const [connecte, setConnecte] = useState<boolean | null>(null);

  useEffect(() => {
    void db.auth.getUser().then(({ data }) => setConnecte(Boolean(data.user)));
    const { data } = db.auth.onAuthStateChange((_e, s) => setConnecte(Boolean(s?.user)));
    return () => data.subscription.unsubscribe();
  }, [db]);

  if (connecte === null) return <div className="page" aria-busy="true" />;
  return connecte ? <MonCompte archetypes={archetypes} /> : <Acces image={image} />;
}
