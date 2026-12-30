import { afterEach, describe, expect, it } from 'vitest';
import { catalogText, libraryText } from '../ai/context';
import { LIB_FAMILIES } from '../anim/info-lib';
import { FAMILIES } from '../anim/info';
import { LIBRARY } from '../anim/lib/index';
import { mistakesFor, postureOf } from '../anim/mistakes';
import { movementFor } from '../anim/resolve';
import { coachBalance } from '../coach/advice';
import { coachableQuests, needsOf } from '../coach/equipment';
import { coachSuggestExercises } from '../coach/suggest';
import { homeSwapPlan } from '../lib/homeSwap';
import { isTimedCatalog } from '../lib/quests';
import { EXERCISE_CATALOG } from './catalog';
import { INITIAL_STATE } from './initialState';
import { LIBRARY_CREDIT, LIBRARY_FAMILY, MOVE_LIBRARY, manualOnly, noVolume, searchLibrary } from './moveLibrary';
import { setMuscleMode } from './muscles';

const quest = (c, extra = {}) => ({ id: `q_${c.id}`, catalogId: c.id, name: c.name, category: c.category, type: 'strength', unit: c.unit, goalMode: 'both', goalSets: 3, goalReps: 10, startValue: 10, currentValue: 10, goalValue: 20, history: [], ...extra });
const byId = id => EXERCISE_CATALOG.find(c => c.id === id);

afterEach(() => setMuscleMode('simple'));

describe('bibliothèque de mouvements (4.69)', () => {
  it('chaque mouvement a son dessin et sa fiche, rien en trop ; noms uniques dans tout le catalogue', () => {
    expect(MOVE_LIBRARY.length).toBe(466);
    expect(Object.keys(LIBRARY).sort()).toEqual(MOVE_LIBRARY.map(m => m.id).sort());
    for (const m of MOVE_LIBRARY) expect(FAMILIES[LIBRARY_FAMILY[m.id]], m.id).toBeTruthy();
    const names = EXERCISE_CATALOG.map(c => c.name.toLowerCase());
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    expect(Object.keys(LIB_FAMILIES).length).toBeGreaterThan(100);
  });
  it('« (en secondes) » = tenue, et seulement elle ; la fiche se construit pour chacun', () => {
    for (const m of MOVE_LIBRARY) {
      expect(isTimedCatalog(m), m.name).toBe(/en secondes/.test(m.aka || ''));
      const mv = movementFor(m.id);
      expect(mv && mv.info && mv.info.s.length && mv.info.g.length, m.id).toBeTruthy();
    }
  });
  it('le crédit demandé par la licence est complet', () => {
    expect(LIBRARY_CREDIT.text).toMatch(/MoveKit/);
    expect(LIBRARY_CREDIT.text).toMatch(/CC BY 4\.0/);
    expect(LIBRARY_CREDIT.url).toMatch(/^https:\/\/movekit\.com/);
    expect(LIBRARY_CREDIT.license).toMatch(/creativecommons\.org\/licenses\/by\/4\.0/);
  });
  it('coach IA : jamais dans le catalogue commun envoyé, mais trouvée d’après les mots de la personne', () => {
    expect(catalogText()).not.toMatch(/^x_/m);
    expect(searchLibrary('ajoute du kettlebell swing')[0].id).toBe('x_kb_swing');
    expect(libraryText('un étirement pour les hanches')).toMatch(/x_mob_/);
    expect(libraryText('bonjour coach')).toBe('');
    expect(searchLibrary('tractions lestées').map(m => m.id)).not.toContain('x_pullup_weighted');
  });
  it('le coach ne la propose pas tout seul (suggestions, échange à la maison)', () => {
    const state = { ...INITIAL_STATE, quests: [quest(byId('lat_pulldown'))], coach: { ...INITIAL_STATE.coach, place: 'home', equipment: ['dumbbells', 'bands', 'straps'] } };
    const swap = JSON.stringify(homeSwapPlan(state, '2026-12-23') || []);
    expect(swap).not.toMatch(/"x_/);
    expect(JSON.stringify(coachSuggestExercises(state, 'Dos', 8) || [])).not.toMatch(/"x_/);
  });
  it('mobilité et cou : ajoutables, jamais mis d’office, et sans séries comptées pour les muscles', () => {
    const stretch = byId('x_mob_thomas') || MOVE_LIBRARY.find(m => m.mob);
    expect(noVolume(stretch.id) && manualOnly(stretch.id)).toBe(true);
    expect(manualOnly('x_kb_swing')).toBe(false);
    expect(manualOnly('ply_box_jump')).toBe(true);
    const day = '2026-12-20';
    const entry = { id: 'e1', date: day, value: 0, sets: 4, setDetails: [8, 8, 8, 8] };
    const state = { ...INITIAL_STATE, quests: [quest(stretch, { unit: stretch.unit, history: [entry] }), quest(byId('squat'))] };
    expect(coachableQuests(state).map(q => q.catalogId)).toEqual(['squat']);
    expect(JSON.stringify(coachBalance(state, '2026-12-23')).includes('"avg":1')).toBe(false);
  });
  it('matériel : élastiques, sangles et ballon demandés ; salle pour les machines', () => {
    expect(needsOf(byId('x_trx_row'))).toEqual(['straps']);
    expect(needsOf(byId('x_row_band'))).toEqual(['bands']);
    expect(needsOf(byId('x_push_swiss'))).toEqual(['ball']);
    expect(needsOf(byId('x_reverse_lunge'))).toEqual([]);
    expect(needsOf(byId('x_pulldown_wide'))).toEqual(['gym']);
    expect(needsOf(byId('x_floor_press_barbell'))).toContain('barbell');
  });
  it('erreurs fréquentes : adaptées au mouvement (jamais « les fesses décollent du siège » pour une fente)', () => {
    const third = id => mistakesFor(LIBRARY[id].scene, FAMILIES[LIBRARY_FAMILY[id]], id).map(m => m.key)[2];
    expect(postureOf(LIBRARY.x_walking_lunge_barbell.scene, 'x_walking_lunge_barbell')).toBe('legs');
    expect(postureOf(LIBRARY.x_kb_swing.scene, 'x_kb_swing')).toBe('hinge');
    expect(third('x_floor_press_db')).toBeUndefined();
    expect(third('x_mob_cobra')).toBeUndefined();
  });
});
