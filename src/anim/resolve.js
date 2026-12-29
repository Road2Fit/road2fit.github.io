import { EXERCISE_CATALOG, normSearch } from '../data/catalog';
import { EQUIP_TIPS, FAMILIES, INFO_FAMILY, NAME_RULES } from './info';
import { LIB_FAMILIES } from './info-lib';
import { liveId } from '../data/moveLibrary';
import { ALL_SCENES } from './registry';

const BY_ID = Object.fromEntries(ALL_SCENES.map(s => [s.id, s]));
const CAT = Object.fromEntries(EXERCISE_CATALOG.map(c => [c.id, c]));

/** Identifiant d'exercice animé correspondant à un exercice (catalogue d'abord, puis reconnaissance du nom). */
export function animationIdFor({ catalogId: asked, name } = {}) {
  const catalogId = liveId(asked);
  if (catalogId && BY_ID[catalogId]) return catalogId;
  // exercice du catalogue commun : animation de l'exercice le plus proche indiqué par le coach (`like`)
  const shared = catalogId && EXERCISE_CATALOG.find(c => c.id === catalogId && c.like);
  if (shared && BY_ID[liveId(shared.like)]) return liveId(shared.like);
  const n = normSearch(name || '');
  if (!n) return null;
  const exact = EXERCISE_CATALOG.find(c => (normSearch(c.name) === n || (c.aka && normSearch(c.aka) === n)) && BY_ID[c.id]);
  if (exact) return exact.id;
  for (const [re, id] of NAME_RULES) if (re.test(n) && BY_ID[id]) return id;
  return null;
}

// Mouvement de la bibliothèque rattaché à une famille classique : le texte cite le matériel de la famille (« la barre »,
// « les haltères ») ; on le remplace par ce que la personne tient vraiment.
const HELD = {
  Barre: ['la barre', 'barre'], Smith: ['la barre', 'barre'], Haltères: ['la charge', 'charge'], Poulie: ['la poignée', 'poignée'],
  Élastique: ['les mains', 'mains'], 'Sangles (TRX)': ['les mains', 'mains'], 'Poids du corps': ['les mains', 'mains'], 'Barre de traction': ['la barre', 'barre'],
};
export function neutralTexts(f, equip) {
  const [full, bare] = HELD[equip] || ['la charge', 'charge'];
  const cap = w => w[0].toUpperCase() + w.slice(1);
  const band = equip === 'Élastique';
  const t = str => {
    let x = str;
    if (equip !== 'Haltères') x = x.replace(/les haltères/g, full).replace(/l’haltère/g, full).replace(/Haltères/g, cap(bare));
    if (bare !== 'barre') x = x.replace(/la corde \(ou la barre\)/g, full).replace(/la barre/g, full).replace(/\bBarre\b/g, cap(bare)).replace(/\bbarre\b/g, bare);
    if (band) x = x.replace(/la corde/g, full).replace(/la charge/g, full).replace(/Charge trop lourde( \([^)]*\))?/g, 'Élastique trop dur').replace(/le câble/g, 'l’élastique').replace(/vers la machine/g, 'vers l’élastique');
    return x;
  };
  return { g: f.g.map(t), e: f.e.map(t), p: f.p.map(t) };
}

/** Textes d'un mouvement : ceux de sa famille, ajustés à la scène (bibliothèque 4.69).
 *  - `note` de la scène = installation propre à CE mouvement (elle remplace celle de la famille, qui peut citer un autre matériel) ;
 *  - scène qui s'enchaîne (cycle) ou tenue alors que la famille décrit un aller-retour : étiquettes adaptées. */
function infoFor(id, s, cat) {
  const fam = FAMILIES[INFO_FAMILY[id]];
  if (!fam) return null;
  let out = fam;
  if (s.note) out = { ...out, s: Array.isArray(s.note) ? s.note : [s.note] };
  if (cat.lib && !LIB_FAMILIES[INFO_FAMILY[id]]) out = { ...out, ...neutralTexts(out, cat.equip) };
  if (s.scene.hold && !out.hold) out = { ...out, hold: true, cycle: false, eff: 0, p: ['Tiens la position', 'Relâche'] };
  else if (s.scene.loop === 'cycle' && !out.cycle && !s.scene.hold) out = { ...out, cycle: true, eff: 0, p: ['Enchaîne en cycle', 'Enchaîne en cycle'] };
  return out;
}

/** Tout ce qu'il faut pour afficher un mouvement : scène, texte, matériel. */
export function movementFor(id) {
  const s = BY_ID[id];
  if (!s) return null;
  const cat = CAT[id] || {};
  return {
    id,
    mob: !!cat.mob,
    name: cat.name || s.name,
    category: cat.category || '',
    equip: cat.equip || '',
    scene: s.scene,
    alts: s.alts || [],
    info: infoFor(id, s, cat),
    equipTips: EQUIP_TIPS[cat.equip] || [],
  };
}

/** Liste des exercices animés, pour le sélecteur « Voir un autre exercice ». */
export function animatedList() {
  return ALL_SCENES.map(s => ({ id: s.id, name: (CAT[s.id] || {}).name || s.name, category: (CAT[s.id] || {}).mob ? 'Mobilité' : (CAT[s.id] || {}).category || 'Autres' }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}
