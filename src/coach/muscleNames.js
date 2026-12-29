// Noms courts des muscles d'une séance, sous le grand rond (4.93, G22C choisi par Gabin : savoir en 1 seconde ce qu'on va travailler).
const SHORT = {
  Pectoraux: 'Pecs', Dos: 'Dos', Lombaires: 'Lombaires', 'Épaules': 'Épaules', Biceps: 'Biceps', Triceps: 'Triceps', 'Avant-bras': 'Avant-bras',
  Quadriceps: 'Cuisses', 'Ischio-jambiers': 'Ischios', Fessiers: 'Fessiers', Mollets: 'Mollets', Hanches: 'Hanches', Abdominaux: 'Abdos', Obliques: 'Obliques', 'Cœur': 'Cœur',
};
const ARMS = ['Biceps', 'Triceps', 'Avant-bras'];
const LEGS = ['Cuisses', 'Ischios', 'Fessiers', 'Mollets', 'Hanches', 'Jambes'];
const CORE = ['Abdos', 'Obliques'];
const merge = (list, group, name) => (list.filter(n => group.includes(n)).length > 1
  ? list.reduce((out, n) => (group.includes(n) ? (out.includes(name) ? out : [...out, name]) : [...out, n]), []) : list);

/** Muscles principaux (dans l'ordre de la séance) → 4 noms au plus si possible : on regroupe bras, abdos puis jambes ; aucun n'est oublié. */
export function muscleNames(main, max = 4) {
  let out = [...new Set((main || []).map(m => SHORT[m] || m).filter(Boolean))];
  [[ARMS, 'Bras'], [CORE, 'Abdos'], [LEGS, 'Jambes'], [['Dos', 'Lombaires'], 'Dos']].forEach(([g, name]) => { if (out.length > max) out = merge(out, g, name); });
  return out;
}
