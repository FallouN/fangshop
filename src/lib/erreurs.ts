/** Message d'erreur lisible : ceux de la base (P0001) sont déjà écrits pour la personne. */
export function messageErreur(e: { code?: string; message?: string } | null | undefined, defaut = "Ça n'a pas marché. Réessaie dans un instant."): string {
  if (!e) return defaut;
  if (e.code === "P0001" && e.message) return e.message;
  const m = `${e.code ?? ""} ${e.message ?? ""}`;
  if (/invalid.?login.?credentials|invalid_credentials/i.test(m)) return "Adresse ou mot de passe incorrect.";
  if (/email.?not.?confirmed/i.test(m)) return "Confirme d'abord ton adresse avec le lien reçu par mail.";
  if (/already registered|user_already_exists/i.test(m)) return "Un compte existe déjà avec cette adresse. Connecte toi.";
  if (/not.?authorized|email_address_not_authorized/i.test(m)) return "Les comptes ouvrent bientôt. En attendant, tu peux commander sans compte.";
  if (/password should be|weak_password/i.test(m)) return "Choisis un mot de passe plus long, au moins 10 caractères.";
  if (/same_password|different from the old/i.test(m)) return "Choisis un mot de passe différent de l'ancien.";
  if (/rate.?limit|too many/i.test(m)) return "Trop d'essais. Attends quelques minutes.";
  if (/totp|mfa_verification/i.test(m)) return "Code incorrect. Attends le code suivant et réessaie.";
  if (/unable to validate email|validation_failed|invalid format/i.test(m)) return "Vérifie ton adresse mail.";
  if (/failed to fetch|network/i.test(m)) return "Pas de connexion. Vérifie ton réseau puis réessaie.";
  return defaut;
}
