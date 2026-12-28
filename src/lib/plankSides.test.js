// 4.72 (Gabin) : planche au centre seulement, ou aussi sur le bras droit et le bras gauche (obliques).
import { describe, expect, it } from 'vitest';
import { canZones, cleanZones, guessZones, isPlank, readZones, zoneParts } from './unilateral';
import { computeExerciseTarget } from '../coach/targets';
import { coachBalance } from '../coach/advice';
import { proBalance } from '../coach/proBalance';
import { setMuscleMode } from '../data/muscles';
import { compareWithPreviousSession } from './progress';
import { rebuildEntry } from './history';
import { dayCardData } from './dayCard';
import { recordSpokenSession } from './voiceRecord';
import { parseSpokenWorkout } from '../voice/parser';
import { aiDictationItems } from '../ai/dictation';
import { applyActions, normalizeActions } from '../ai/actions';
import { INITIAL_STATE } from '../data/initialState';

const TODAY = '2026-12-28';
const entry = (date, setDetails, extra = {}) => ({ id: `h_${date}`, date, value: Math.max(...setDetails), sets: setDetails.length, reps: Math.max(...setDetails), setDetails, goalSets: 3, goalReps: 60, assistanceKg: 0, rpe: 7, calories: 20, note: '', ...extra });
const plank = (history = [], extra = {}) => ({ id: 'q_pl', catalogId: 'fp_plank', name: 'Gainage Planche (en secondes)', category: 'Abdominaux', type: 'strength', unit: 'reps', timed: true, goalMode: 'sets_reps', startValue: 30, currentValue: 45, goalValue: 90, goalSets: 3, goalReps: 60, setDetails: [45, 45, 45], history, ...extra });
const ON = { center: 1, right: 1, left: 1 };
const CRL = ['center', 'right', 'left'];
const state = quests => ({ ...INITIAL_STATE, quests });

describe('planche : quels exercices, quelles zones', () => {
  it('la planche de base oui ; latéral, calisthénie, pompes non', () => {
    expect(isPlank({ catalogId: 'fp_plank' })).toBe(true);
    ['fp_side_plank', 'cal_planche', 'cal_pseudo_planche', 'bench_press'].forEach(id => expect(isPlank({ catalogId: id }), id).toBe(false));
    expect(isPlank({ catalogId: 'custom', name: 'Gainage' })).toBe(true);
    expect(isPlank({ catalogId: 'custom', name: 'Gainage latéral' })).toBe(false);
    expect(canZones({ catalogId: 'hs_oblique_crunch' })).toBe(true);
  });
  it('séries sans zone = au centre ; rien sur les côtés = rien à noter', () => {
    expect(cleanZones(plank(), ['center', 'right', 'left', null], 4)).toEqual([...CRL, 'center']);
    expect(cleanZones(plank(), ['center', 'center'], 2)).toBeNull();
    expect(cleanZones({ catalogId: 'bench_press' }, CRL, 3)).toBeNull();
    expect(guessZones(3)).toEqual(CRL);
    expect(guessZones(4)).toEqual(['center', 'center', 'right', 'left']);
  });
});

describe('objectif de la prochaine séance', () => {
  it('pas coché : 3 séries comme avant ; coché : centre, bras droit, bras gauche avec une durée à part', () => {
    const h = [entry('2026-12-20', [45, 45, 45])];
    const off = computeExerciseTarget(plank(h), { today: TODAY });
    expect(off.zones).toBeUndefined();
    expect(off.targetReps).toEqual([50, 50, 50]);
    const on = computeExerciseTarget(plank(h, { zones: ON }), { today: TODAY });
    expect(on.zones).toEqual(CRL);
    expect(on.targetReps).toEqual([50, 35, 35]);
    expect(on.reason).toMatch(/Côtés : 35 s/);
  });
  it('les côtés, plus courts, ne freinent pas le centre ; chacun progresse de 5 s d’après le bras le plus faible', () => {
    const h = [entry('2026-12-20', [50, 35, 30], { setZones: CRL })];
    expect(computeExerciseTarget(plank(h, { zones: ON }), { today: TODAY }).targetReps).toEqual([55, 35, 35]);
    // décoché ensuite : on repart de la durée au centre
    expect(computeExerciseTarget(plank(h), { today: TODAY }).targetReps).toEqual([55, 55, 55]);
  });
  it('très dur : même durée sur les côtés ; jamais au-dessus de l’objectif ; que des côtés la dernière fois', () => {
    const dur = [entry('2026-12-20', [50, 30, 30], { setZones: CRL, rpe: 9 })];
    expect(computeExerciseTarget(plank(dur, { zones: ON }), { today: TODAY }).targetReps.slice(1)).toEqual([30, 30]);
    const max = [entry('2026-12-20', [60, 60, 60], { setZones: CRL })];
    expect(computeExerciseTarget(plank(max, { zones: ON }), { today: TODAY }).targetReps).toEqual([60, 60, 60]);
    const cotes = [entry('2026-12-15', [40, 40, 40]), entry('2026-12-20', [30, 30], { setZones: ['right', 'left'] })];
    expect(computeExerciseTarget(plank(cotes, { zones: ON }), { today: TODAY }).targetReps).toEqual([45, 35, 35]);
  });
});

describe('muscles travaillés', () => {
  it('un bras + l’autre = une série d’obliques, le centre reste aux abdominaux', () => {
    const e = entry('2026-12-26', [45, 30, 30], { setZones: CRL });
    expect(zoneParts(plank(), e).map(p => [p.quest.catalogId, p.n])).toEqual([['fp_plank', 1], ['fp_side_plank', 1]]);
    expect(zoneParts(plank(), entry('2026-12-26', [45, 45, 45])).map(p => p.n)).toEqual([3]);
    const four = ['2026-12-05', '2026-12-12', '2026-12-19', '2026-12-26'].map(d => entry(d, [45, 30, 30], { setZones: CRL }));
    try {
      setMuscleMode('optimized');
      const rows = coachBalance(state([plank(four)]), TODAY).rows;
      expect(rows.find(r => r.arena === 'Obliques').avg).toBe(1);
      expect(rows.find(r => r.arena === 'Abdominaux').avg).toBe(1);
      expect(proBalance(state([plank(four)]), TODAY).rows.find(r => r.id === 'obliques').avg).toBe(1);
    } finally { setMuscleMode('simple'); }
  });
});

describe('Journal', () => {
  it('correction : cocher, décocher ; la note suit', () => {
    const e = entry('2026-12-26', [45, 30, 30], { note: 'Séries : 45 - 30 - 30 s' });
    const on = rebuildEntry(plank(), e, { setDetails: ['45', '30', '30'], setZones: CRL, note: e.note }, 80);
    expect(on.setZones).toEqual(CRL);
    expect(on.note).toMatch(/centre 45 · oblique droit 30 · oblique gauche 30/);
    const off = rebuildEntry(plank(), on, { setZones: null, note: on.note }, 80);
    expect(off.setZones).toBeUndefined();
    expect(off.note).toBe(e.note);
  });
  it('comparée à une planche sans les côtés : seulement le centre, pas de faux progrès ni de fausse baisse', () => {
    const before = entry('2026-12-20', [45, 45, 45]);
    const c = compareWithPreviousSession(plank(), entry('2026-12-26', [50, 30, 30], { setZones: CRL }), before);
    expect(c.short).toBe('+5 s');
    const back = compareWithPreviousSession(plank(), before, entry('2026-12-10', [45, 30, 30], { setZones: CRL }));
    expect(back.improved).toBe(false);
  });
  it('affiche de la journée : durée de chaque côté et obliques colorés', () => {
    const e = entry('2026-12-26', [45, 30, 30], { setZones: CRL });
    const d = dayCardData({ date: e.date, totalKcal: 20, totalSets: 3, totalReps: 105, items: [{ entry: e, quest: plank([e]), setsArr: e.setDetails, comparison: { isFirst: true } }] });
    const txt = JSON.stringify(d).replace(/\u00a0/g, ' ');
    expect(txt).toMatch(/45 s · droite 30 s · gauche 30 s/);
    expect(txt).toMatch(/Obliques/);
  });
});

describe('séance racontée', () => {
  it('lecture des côtés', () => {
    expect(readZones('45 au centre 30 sur le bras droit et 30 sur le bras gauche')).toEqual(CRL);
    expect(readZones('30 a droite 30 a gauche')).toEqual(['right', 'left']);
    expect(readZones('45 secondes')).toEqual([]);
  });
  it('dictée locale : une série par côté', () => {
    const say = t => parseSpokenWorkout(t, [plank()], 80)[0];
    const a = say('gainage planche une série de 45 secondes au centre, une série de 30 secondes sur le bras droit et une série de 30 secondes sur le bras gauche');
    expect([a.setDetails, a.setZones]).toEqual([[45, 30, 30], CRL]);
    const b = say('gainage 40 secondes au centre, bras droit et bras gauche');
    expect([b.setDetails, b.setZones]).toEqual([[40, 40, 40], CRL]);
    const c = say('gainage 3 séries de 45 secondes');
    expect([c.setDetails, c.setZones]).toEqual([[45, 45, 45], undefined]);
  });
  it('coach IA : zone par série, enregistrée ; réglage de la prochaine séance accepté', () => {
    const st = state([plank()]);
    const items = aiDictationItems({ items: [{ kind: 'strength', questId: 'q_pl', sets: [[45, 'center'], [30, 'right'], [30, 'left']].map(([seconds, zone]) => ({ reps: 0, kg: 0, assistKg: 0, seconds, kind: 'work', zone })) }] }, st);
    expect(items[0].setZones).toEqual(CRL);
    const e = recordSpokenSession(st, items, TODAY).state.quests[0].history.slice(-1)[0];
    expect(e.setZones).toEqual(CRL);
    const acts = normalizeActions([{ type: 'exercise', args: { questId: 'q_pl', zones: ON } }], st, TODAY);
    expect(applyActions(st, acts, TODAY).quests[0].zones).toEqual(ON);
  });
});
