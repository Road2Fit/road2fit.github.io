// Noms courts des exercices (4.78, demande de Gabin) : pas de parenthèses dans un nom si elles ne sont pas essentielles.
// Le nom complet reste dans `aka` : la recherche, la dictée, les programmes et les règles d'après le nom le trouvent toujours.
// « (en secondes) » devient `timed: true` : l'exercice reste chronométré, l'écran affiche déjà des secondes.

/** Noms qui ne se déduisent pas en retirant seulement la parenthèse (elle distinguait deux exercices, ou disait la distance). */
const NAMES = {
  fp_back_extension: 'Extensions Lombaires au Banc',
  fp_pushdown: 'Extension Triceps Poulie Corde',
  fp_wrist_curl: 'Curl Poignets Barre',
  fp_multihip: 'Multi-Hanche Machine',
  fp_rowing_out: 'Aviron en Extérieur',
  hx_sled_push: 'Poussée de Traîneau 25 m',
  hx_sled_pull: 'Tirage de Traîneau à la Corde 25 m',
  hx_farmers_carry: 'Marche du Fermier 50 m',
  hx_sandbag_lunges: 'Fentes Sac de Sable 25 m',
  x_carry_kb: 'Marche du Fermier Kettlebells 40 m',
  x_carry_trapbar: 'Marche du Fermier Trap Bar 40 m',
  x_carry_suitcase_db: 'Marche Valise Haltère 40 m',
  x_carry_suitcase_kb: 'Marche Valise Kettlebell 40 m',
  x_push_deficit: 'Pompes sur Poignées',
  x_mob_knee_wall: 'Mobilité Cheville au Mur',
};
const strip = name => name.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();

const FULL = {}; // nom court (minuscules) → nom complet
const put = (name, aka) => { FULL[name.toLowerCase()] = aka; return aka; };
/** Nom complet d'un exercice d'après son nom court : à utiliser dans toute règle qui lit le nom (repos, douleurs, barre, côtés…). */
export const fullName = name => FULL[String(name || '').trim().toLowerCase()] || String(name || '');

/** Exercice du catalogue avec son nom court (inchangé s'il n'a pas de parenthèse). */
export function shorten(c) {
  if (!c || c.aka || !/\(/.test(c.name)) return c;
  const name = NAMES[c.id] || strip(c.name);
  return { ...c, name, aka: put(name, c.name), ...(/\(en secondes\)/i.test(c.name) ? { timed: true } : {}) };
}
/** Tout ce que le nom dit, version longue comprise (recherche, règles d'après le nom). */
export const allNames = c => (c && c.aka ? `${c.name} ${c.aka}` : (c && c.name) || '');
