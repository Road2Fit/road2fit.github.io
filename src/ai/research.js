// 4.74 (Gabin : « trouve-moi les exercices optimaux pour le shoot au foot, ou n'importe quel mouvement ») : le coach cherche sur
// internet (fonction Edge, tâche « research »), rend un programme, et l'appli l'installe quand la personne touche Appliquer.
// Les exercices absents arrivent en brouillons signés : ajoutés au catalogue commun seulement à ce moment-là. Une fiche sans
// dessin à elle vaut demande d'animation (sharedExercises.needsAnimation) ; en attendant, le mouvement proche est montré.
import { callAi } from './client';
import { catalogText } from './context';
import { EXERCISE_CATALOG } from '../data/catalog';
import { MOVE_LIBRARY, noVolume } from '../data/moveLibrary';
import { addSharedExercises } from '../data/sharedExercises';
import { HOME_EQUIPMENT, placeOf } from '../coach/equipment';
import { painLabel, painsOf } from '../coach/pains';
import { getExperience } from '../coach/experience';
import { getCoachSettings } from '../coach/settings';

const clean = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
const nameKey = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// les précisions partent dans une recherche web : jamais de santé, d'âge ni de poids (le profil sert seulement au choix final)
const PRIVATE = /douleur|bless|\bmal\b|op[ée]r|genou|[ée]paule|malad|enceinte|\d+\s*(ans|kg|kilos)/i;
const ROLES = ['speed', 'strength', 'control'];

/** Ce qui sert à choisir les exercices : niveau, lieu, matériel, douleurs (jamais utilisé dans la recherche web elle-même). */
export function researchProfile(state) {
  const c = getCoachSettings(state);
  const lvl = (getExperience(state) || {}).level;
  const place = placeOf(c);
  const eq = HOME_EQUIPMENT.filter(e => (c.equipment || []).includes(e.id)).map(e => e.label);
  const pains = painsOf(c).map(painLabel);
  return [
    `niveau ${{ beginner: 'débutant', advanced: 'avancé', expert: 'expert' }[lvl] || 'intermédiaire'}`,
    place === 'home' ? `s’entraîne chez elle (matériel : ${eq.join(', ') || 'aucun'})` : 's’entraîne en salle (tout le matériel)',
    pains.length ? `douleurs à ménager : ${pains.join(', ')}` : 'pas de douleur signalée',
  ].join(' ; ');
}

/** Programme vérifié : exercices connus (ou brouillons signés), sans doublon, sans mobilité ni cardio. null si rien d'utilisable. */
export function normalizeResearch(data, ask) {
  const seen = new Set();
  const items = [];
  (Array.isArray(data && data.exercises) ? data.exercises : []).forEach(e => {
    if (!e || items.length >= 10) return;
    const extra = { role: ROLES.includes(e.role) ? e.role : 'strength', why: clean(e.why, 220) };
    // « nouveau » qui existe déjà sous le même nom : celui de l'appli, pas de doublon dans le catalogue commun
    const twin = !e.catalogId && e.name ? EXERCISE_CATALOG.find(x => x.type === 'strength' && nameKey(x.name) === nameKey(e.name)) : null;
    if (e.catalogId || twin) {
      const c = twin || EXERCISE_CATALOG.find(x => x.id === e.catalogId && x.type === 'strength');
      if (!c || noVolume(c.id) || seen.has(c.id)) return;
      seen.add(c.id);
      items.push({ catalogId: c.id, name: c.name, ...extra });
    } else if (e.draft && e.sig && clean(e.name, 60)) items.push({ name: clean(e.name, 60), draft: String(e.draft), sig: String(e.sig), ...extra });
  });
  if (!items.length) return null;
  const sources = (Array.isArray(data.sources) ? data.sources : []).filter(s => s && /^https?:\/\//.test(String(s.url || ''))).slice(0, 5)
    .map(s => ({ title: clean(s.title, 140), url: String(s.url).slice(0, 400), finding: clean(s.finding, 260) }));
  return { title: clean(data.title, 60) || clean(ask.gesture, 60), sport: ask.sport || 'autre', summary: clean(data.summary, 500), caution: clean(data.caution, 260), items, sources };
}

/** Lance la recherche. @returns {Promise<{ program, reply }>} program null si rien de solide (reply l'explique). */
export async function researchGesture(state, ask) {
  const data = await callAi('research', {
    activity: ask.activity, gesture: ask.gesture, details: PRIVATE.test(ask.details || '') ? '' : ask.details, profile: researchProfile(state),
    catalog: catalogText(), library: MOVE_LIBRARY.filter(c => !noVolume(c.id)).map(c => `${c.id} | ${c.name} | ${c.equip}`).join('\n'),
  }, { timeoutMs: 175000 });
  const program = normalizeResearch(data, ask);
  if (!program) return { program: null, reply: clean(data && data.summary, 500) || 'Je n’ai rien trouvé d’assez solide pour ce geste.' };
  return { program, reply: programText(program) };
}

/** Le programme en clair, dans la discussion. */
export function programText(p) {
  const news = p.items.filter(i => i.draft).length;
  return [
    p.summary,
    p.items.map((i, k) => `${k + 1}. ${i.name}${i.draft ? ' (nouveau)' : ''} : ${i.why}`).join('\n'),
    p.caution ? `Attention : ${p.caution}` : '',
    news ? `${news > 1 ? `Les ${news} exercices nouveaux seront ajoutés` : 'L’exercice nouveau sera ajouté'} au catalogue et ${news > 1 ? 'leur' : 'son'} animation sera demandée.` : '',
  ].filter(Boolean).join('\n\n');
}

/** À « Appliquer » : enregistre les brouillons ; lance une erreur si rien n'a pu être enregistré. @returns {Promise<{ program, notes }>} programme avec les seuls exercices disponibles. */
export async function saveProgram(program) {
  const drafts = program.items.filter(i => i.draft);
  if (!drafts.length) return { program, notes: [] };
  const notes = [];
  // panne ou coupure : l'erreur remonte, la proposition reste à accepter (un nom déjà enregistré est reconnu au nouvel essai)
  const data = await callAi('save_exercises', { drafts: drafts.map(({ draft, sig }) => ({ draft, sig })) });
  const saved = Array.isArray(data && data.items) ? data.items : [];
  if (!saved.length || saved.some(r => r && r.error === 'server')) throw new Error('Les exercices nouveaux n’ont pas pu être enregistrés.');
  const ids = new Map();
  const asked = [];
  drafts.forEach((d, i) => {
    const r = saved[i];
    const [entry] = r && r.id && r.exercise ? addSharedExercises([{ id: r.id, data: r.exercise }]) : [];
    if (entry) { ids.set(d, entry); asked.push(entry.name); }
    else if (r && r.error) notes.push(r.error === 'exercise_limit' ? `« ${d.name} » : limite de 10 nouveaux exercices par jour atteinte.` : `« ${d.name} » n’a pas pu être ajouté (recherche trop ancienne : redemande-la-moi si tu le veux).`);
  });
  if (asked.length) notes.unshift(`Animation demandée pour : ${asked.join(', ')}. En attendant, l’appli montre un mouvement proche.`);
  const items = program.items.map(i => {
    if (!i.draft) return i;
    const c = ids.get(i);
    return c ? { catalogId: c.id, name: c.name, role: i.role, why: i.why } : null;
  }).filter(Boolean);
  return { program: { ...program, items }, notes };
}
