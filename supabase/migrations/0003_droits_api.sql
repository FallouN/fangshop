-- Le projet n'ouvre aucune table par défaut : on donne seulement ce qu'il faut. La sécurité par ligne filtre ensuite chaque ligne.
grant select on public.boutique_chapters, public.boutique_archetypes, public.boutique_products, public.boutique_variants,
  public.boutique_stock, public.boutique_fabrics, public.boutique_product_fabrics, public.boutique_reglages to anon, authenticated;

grant select on public.boutique_customers, public.boutique_measurements, public.boutique_orders, public.boutique_order_lines,
  public.boutique_points, public.boutique_staff, public.boutique_audit_log, public.boutique_payments, public.boutique_expenses to authenticated;

grant update on public.boutique_orders, public.boutique_products, public.boutique_variants, public.boutique_stock,
  public.boutique_fabrics, public.boutique_product_fabrics, public.boutique_chapters, public.boutique_archetypes,
  public.boutique_reglages, public.boutique_customers to authenticated;

grant insert on public.boutique_measurements, public.boutique_products, public.boutique_variants, public.boutique_stock,
  public.boutique_fabrics, public.boutique_product_fabrics, public.boutique_expenses to authenticated;

-- Fonctions internes : appelées seulement par la base elle-même, jamais par l'API.
revoke all on function public.boutique_commande_statut() from public, anon, authenticated;
revoke all on function public.boutique_reglage(text) from public, anon, authenticated;
