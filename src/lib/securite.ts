/**
 * Politique de sécurité du contenu : le navigateur refuse tout script, image ou envoi vers une adresse qui n'est pas dans la liste.
 * Les pages personnelles n'acceptent que les scripts signés pour cette visite (nonce). Les pages publiques sont en cache,
 * donc les mêmes pour tous : elles gardent les petits scripts de démarrage de Next.
 */
export function politique(supabase: string, nonce: string | null, dev = false): string {
  const scripts = nonce ? `'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'` : "'self' 'unsafe-inline' 'wasm-unsafe-eval'";
  return [
    "default-src 'self'",
    `script-src ${scripts}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase}`.trim(),
    "font-src 'self'",
    `media-src 'self' blob: ${supabase}`.trim(),
    `connect-src 'self' blob: ${supabase}${dev ? " ws:" : ""}`.trim(),
    "worker-src 'self' blob:",
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-src 'none'", "frame-ancestors 'none'",
  ].join("; ");
}
