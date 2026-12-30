// Clé sous laquelle la progression est enregistrée dans le navigateur de l'appareil.
// (Ne pas la changer : elle contient déjà les données des appareils existants.)
export const STORAGE_KEY = "rondoudou_save_v1";

// Comptes dans l'application (édition « amis ») : projet Supabase. L'adresse et la clé « anon » (publique) viennent du tableau de bord
// Supabase → Project Settings → API. Ne JAMAIS mettre ici la clé secrète « service_role ».
// Sans ces valeurs (ou avec rondoufit:supabase = {"disabled":true}), l'appli reste utilisable mais sans sauvegarde en ligne.
const SUPABASE_DEFAULT = { url: 'https://vvsmienmspftdzqykhnt.supabase.co', anonKey: 'sb_publishable_D0cEBEyEtCTA6Ys1xsQKoA_-uN-BEEN' }; // clé « publishable » : publique par conception
function readSupabase() {
  // Réglage de test sur l'appareil (clé rondoufit:supabase) : permet d'essayer un autre projet sans republier l'appli.
  try {
    const o = JSON.parse(localStorage.getItem('rondoufit:supabase') || 'null');
    if (o && o.disabled) return { url: '', anonKey: '' }; // (tests) service de comptes coupé
    if (o && o.url && o.anonKey) return { url: String(o.url), anonKey: String(o.anonKey) };
  } catch (e) { /* rien */ }
  return SUPABASE_DEFAULT;
}
export const SUPABASE = readSupabase();
// (tests) rondoufit:sansCompte = "1" : l'appli s'ouvre sans la première page « J'ai un compte / Créer un compte »
export const GATE_OFF = (() => { try { return localStorage.getItem('rondoufit:sansCompte') === '1'; } catch (e) { return false; } })();
export const supabaseReady = c => !!(c && c.url && c.anonKey);
