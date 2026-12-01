import { describe, expect, it } from 'vitest';
import { PERCENT_TABLE, bodyweightFactor, estimateOneRm, estimateQuestMax, formatDuration, repsInReserve, riegel, workingLoads } from './maxima';

const TODAY = '2026-10-21';
const entry = (id, date, sets, value, extra = {}) => ({ id, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, rpe: 8, note: '', ...extra });
const bench = history => ({ id: 'q_b', name: 'Développé Couché Barre', type: 'strength', unit: 'kg', startValue: 40, currentValue: 70, history });

describe('estimation du 1RM à partir d’une série', () => {
  it('1 répétition = la charge elle-même', () => {
    expect(estimateOneRm(100, 1)).toMatchObject({ mean: 100, min: 100, max: 100, confidence: 'bonne' });
  });

  it('5 reps à 100 kg : valeurs connues des équations (Epley 116,7 ; Brzycki 112,5)', () => {
    const e = estimateOneRm(100, 5);
    expect(e.min).toBeGreaterThan(110);
    expect(e.max).toBeLessThan(120);
    expect(e.mean).toBeGreaterThan(112);
    expect(e.mean).toBeLessThan(118);
    expect(e.confidence).toBe('bonne');
  });

  it('plus la série est longue, moins l’estimation est fiable ; au-delà de 15 reps, pas d’estimation', () => {
    expect(estimateOneRm(60, 8).confidence).toBe('moyenne');
    expect(estimateOneRm(60, 12).confidence).toBe('faible');
    expect(estimateOneRm(60, 16)).toBeNull();
    expect(estimateOneRm(0, 5)).toBeNull();
  });

  it('l’effort ressenti ajoute des répétitions en réserve (3 au maximum)', () => {
    expect(repsInReserve(10)).toBe(0);
    expect(repsInReserve(8)).toBe(2);
    expect(repsInReserve(5)).toBe(3);
  });

  it('tableau de charges : X répétitions en gardant Y en réserve, arrondi au pas de la machine', () => {
    expect(PERCENT_TABLE.find(([p]) => p === 80)[1]).toBe(8);
    const t = workingLoads(100, 2.5);
    const huit = t.find(l => l.reps === 8 && l.rir === 2); // 10 répétitions effectives ≈ 75 %
    expect(huit.pct).toBeGreaterThanOrEqual(73);
    expect(huit.pct).toBeLessThanOrEqual(77);
    expect(huit.kg % 2.5).toBe(0);
    // avec un k personnel (k = 60, comme les tractions de Maxime) : 3 rép à RIR 2 = 1 / (1 + 5/60) ≈ 92 %
    expect(workingLoads(100, 2.5, 60).find(l => l.reps === 3).pct).toBe(92);
  });
  it('k personnel : 1RM = charge × (1 + reps / k)', () => {
    expect(estimateOneRm(100, 5, 50).mean).toBeCloseTo(110, 5);
  });
});

describe('maximum d’un exercice', () => {
  it('moyenne des séances récentes : la plus récente et la plus courte pèse le plus', () => {
    const q = bench([entry('a', '2026-10-01', [8, 8, 8], 60), entry('b', '2026-10-15', [5, 5, 4], 75)]);
    const r = estimateQuestMax(q, { weightHistory: [] }, { today: TODAY });
    expect(r.kind).toBe('load');
    expect(r.basis).toMatchObject({ reps: 5, load: 75, date: '2026-10-15' });
    expect(r.sessions).toBe(2);
    // entre la séance à 60 kg (≈ 75) et celle à 75 kg (≈ 86,5), plus près de la seconde
    expect(r.estimate).toBeGreaterThan(80);
    expect(r.estimate).toBeLessThan(87);
    expect(r.allTime).toBeGreaterThan(r.estimate);
    expect(r.fromRecent).toBe(true);
    expect(r.confidence).toBe('bonne');
  });

  it('sans séance récente, utilise l’ancienne meilleure et le signale', () => {
    const q = bench([entry('a', '2026-03-01', [5, 5, 5], 70)]);
    const r = estimateQuestMax(q, {}, { today: TODAY });
    expect(r.fromRecent).toBe(false);
    expect(r.estimate).toBeGreaterThan(75);
  });

  it('avec l’effort ressenti, l’estimation monte (séance à RPE 8 = 2 répétitions en réserve)', () => {
    const q = bench([entry('a', '2026-10-15', [5, 5, 5], 70, { rpe: 8 })]);
    const sans = estimateQuestMax(q, {}, { today: TODAY }).estimate;
    const avec = estimateQuestMax(q, {}, { today: TODAY, useRpe: true }).estimate;
    expect(avec).toBeGreaterThan(sans);
  });

  it('exercice assisté : charge réelle = poids du corps − aide, et aide estimée pour 1 répétition', () => {
    const q = {
      id: 'q_d', name: 'Dips Assistés', type: 'strength', unit: 'reps', startAssistanceKg: 20, currentAssistanceKg: 10,
      history: [entry('a', '2026-10-15', [8, 8, 8], 8, { assistanceKg: 20 })],
    };
    const r = estimateQuestMax(q, { weightHistory: [{ date: '2026-10-01', weightKg: 80 }] }, { today: TODAY });
    expect(r.kind).toBe('assisted');
    expect(r.basis.load).toBe(60); // 80 − 20
    expect(r.bodyweight).toBe(80);
    expect(r.estimate).toBeGreaterThan(70);
    expect(r.assistFor1).toBeCloseTo(80 - r.estimate, 5);
    expect(r.assistFor1).toBeLessThan(10);
  });

  it('au poids du corps : pompes = 64 % du poids du corps, lest estimé pour 1 répétition', () => {
    expect(bodyweightFactor('Pompes')).toBe(0.64);
    expect(bodyweightFactor('Pompes sur les genoux')).toBe(0.49);
    expect(bodyweightFactor('Tractions')).toBe(1);
    const q = { id: 'q_t', name: 'Tractions Pronation', type: 'strength', unit: 'reps', history: [entry('a', '2026-10-15', [10, 8, 6], 10)] };
    const r = estimateQuestMax(q, { userWeightKg: 80 }, { today: TODAY });
    expect(r.kind).toBe('bodyweight');
    expect(r.extraFor1).toBeGreaterThan(15); // 10 tractions ≈ +20 kg possible sur 1 répétition
  });

  it('exercice chronométré : meilleure tenue observée', () => {
    const q = { id: 'q_p', name: 'Gainage Planche (en secondes)', type: 'strength', unit: 'reps', timed: true, history: [entry('a', '2026-10-10', [60, 75, 70], 75), entry('b', '2026-10-17', [80, 70, 65], 80)] };
    const r = estimateQuestMax(q, {}, { today: TODAY });
    expect(r.kind).toBe('timed');
    expect(r.best).toEqual({ seconds: 80, date: '2026-10-17' });
  });
});

describe('cardio : formule de Riegel', () => {
  it('25 min sur 5 km → environ 52 min 07 s sur 10 km', () => {
    expect(riegel(25, 5, 10)).toBeCloseTo(52.12, 1);
    expect(formatDuration(riegel(25, 5, 10))).toBe('52 min 07 s');
  });

  it('prédit d’après la meilleure sortie et n’affiche le marathon que pour une base d’au moins 10 km', () => {
    const q = { id: 'q_c', name: 'Course', type: 'cardio', unit: 'km', history: [{ id: 'a', date: '2026-10-10', value: 5, durationMin: 28 }, { id: 'b', date: '2026-10-17', value: 5, durationMin: 26 }] };
    const r = estimateQuestMax(q, {}, { today: TODAY });
    expect(r.base).toMatchObject({ km: 5, min: 26 });
    expect(r.predictions.map(p => p.km)).toEqual([5, 10, 21.1]);
    const long = { ...q, history: [{ id: 'a', date: '2026-10-10', value: 12, durationMin: 70 }] };
    expect(estimateQuestMax(long, {}, { today: TODAY }).predictions.map(p => p.km)).toEqual([5, 10, 21.1, 42.2]);
  });

  it('un record réel saisi à la main peut servir de base', () => {
    const q = { id: 'q_c', name: 'Course', type: 'cardio', unit: 'km', history: [{ id: 'a', date: '2026-10-10', value: 5, durationMin: 30 }] };
    const r = estimateQuestMax(q, { maxRecords: { q_c: { distanceKm: 5, minutes: 24, date: '2026-10-20' } } }, { today: TODAY });
    expect(r.base).toMatchObject({ min: 24, source: 'record' });
  });
});

describe('répétitions effectives et k personnel (méthode inspirée de Forge)', () => {
  it('ressenti noté : reps + en réserve ; plus de 3 en réserve → série pas utilisée', () => {
    const facile = bench([entry('a', '2026-10-15', [5, 5, 5], 70, { rpe: 6 })]); // 4 en réserve
    expect(estimateQuestMax(facile, {}, { today: TODAY, useRpe: true }).empty).toBe(true);
    expect(estimateQuestMax(facile, {}, { today: TODAY }).empty).toBeFalsy(); // sans le ressenti (coach) : comptée à l'échec
  });
  it('plus de 12 répétitions effectives : pas de max, la meilleure série est donnée', () => {
    const q = bench([entry('a', '2026-10-15', [15, 14], 30, { rpe: 9 })]);
    const r = estimateQuestMax(q, {}, { today: TODAY, useRpe: true });
    expect(r.empty).toBe(true);
    expect(r.bestSet).toMatchObject({ reps: 15 });
  });
  it('record réel noté : k personnel réglé dessus, les équations restent comparables', () => {
    const q = bench([entry('a', '2026-10-10', [5, 5, 5], 80, { rpe: 10 })]);
    const state = { maxRecords: { q_b: { kg: 90, date: '2026-10-12' } } };
    const r = estimateQuestMax(q, state, { today: TODAY, useRpe: true });
    // k = 5 / (90/80 − 1) = 40 → la série redonne 90 kg
    expect(r.k).toBe(40);
    expect(r.estimate).toBeCloseTo(90, 0);
    expect(r.estimateGeneric).toBeGreaterThan(91); // les équations (≈ k 30) prédisaient plus
  });
  it('4.52.2 : ressenti pas donné → la séance compte, comme faite à l’échec ; la MEILLEURE séance fait le max', () => {
    const q = bench([entry('a', '2026-10-15', [5, 5, 5], 80, { rpe: 7, rpeSet: false }), entry('b', '2026-10-17', [6, 6], 70, { rpe: 9, rpeSet: true })]);
    const r = estimateQuestMax(q, {}, { today: TODAY, useRpe: true });
    expect(r.sessions).toBe(2);
    expect(r.basis.load).toBe(80); // 80 × 5 (≈ 93) bat 70 × 6 + 1 en réserve (≈ 86)
    const seule = bench([entry('a', '2026-10-15', [5, 5, 5], 80, { rpe: 7, rpeSet: false })]);
    expect(estimateQuestMax(seule, {}, { today: TODAY, useRpe: true }).empty).toBeFalsy();
  });
  it('4.52.2 (hip thrust de Gabin) : 4 × 8 à 30 kg aujourd’hui après des séances plus légères → max ≈ 38 kg, pas 31', () => {
    const q = bench([entry('a', '2026-10-01', [10, 10, 10], 20), entry('b', '2026-10-10', [10, 10, 10], 22.5), entry('c', TODAY, [8, 8, 8, 8], 30)]);
    const r = estimateQuestMax(q, {}, { today: TODAY, useRpe: true });
    expect(r.estimate).toBeGreaterThanOrEqual(37);
    expect(r.estimate).toBeLessThanOrEqual(40);
    expect(r.basis.load).toBe(30);
  });
});

// 4.56.1 (Gabin : « squat 100 kg et gainage 110 s notés, et le max affiché n'est pas ça ; ma meilleure performance est
// forcément mon maximum »)
describe('la meilleure performance est le max', () => {
  const T = '2026-11-27';
  const squat = (history, extra = {}) => ({ id: 'q_s', name: 'Squat Barre', type: 'strength', unit: 'kg', startValue: 40, currentValue: 52.5, history, ...extra });
  const old = [entry('a', '2026-11-02', [7, 7, 7], 60, { setLoads: [50, 50, 60], rpe: 8 }), entry('b', '2026-11-08', [8, 8, 8], 52.5, { rpe: 8 })];
  it('test de max réussi noté avec un ressenti très bas : il compte quand même (un essai réussi est un max)', () => {
    const test = entry('t', '2026-11-26', [1, 1, 1, 1, 1, 1], 100, { setLoads: [67.5, 70, 72.5, 80, 90, 100], rpe: 1, rpeSet: true, method: 'max_test' });
    const r = estimateQuestMax(squat([...old, test]), {}, { useRpe: true, today: T });
    expect(r.estimate).toBe(100);
    expect(r.basis.test).toBe(true);
  });
  it('record réel noté au-dessus des séances : c’est lui le max ; en dessous : les séances gardent la main', () => {
    const r = estimateQuestMax(squat(old), { maxRecords: { q_s: { kg: 100, date: '2026-11-26' } } }, { useRpe: true, today: T });
    expect(r.estimate).toBe(100);
    expect(r.fromRecord).toBe(true);
    const low = estimateQuestMax(squat(old), { maxRecords: { q_s: { kg: 50, date: '2026-11-26' } } }, { useRpe: true, today: T });
    expect(low.fromRecord).toBe(false);
    expect(low.estimate).toBeGreaterThan(60);
    // record seul, sans séance exploitable : il fait le max
    const only = estimateQuestMax(squat([]), { maxRecords: { q_s: { kg: 100, date: '2026-11-26' } } }, { useRpe: true, today: T });
    expect(only.empty).toBeFalsy();
    expect(only.estimate).toBe(100);
  });
  it('4.58.1 : test de max à 3 reps (60, 65, 67,5 kg × 3) enregistré comme record de 1 rep : max ≈ 73-75 kg, pas 70', () => {
    const hist = [entry('w', '2026-11-22', [8, 8, 8, 8], 40, { rpe: 9, rpeSet: true }),
      entry('t', '2026-11-28', [3, 3, 3], 67.5, { setLoads: [60, 65, 67.5], setKinds: ['max', 'max', 'max'], rpe: 9, rpeSet: true, method: 'max_test' })];
    const b = { ...bench(hist), currentValue: 40 };
    const st = { maxRecords: { q_b: { kg: 67.5, date: '2026-11-28' } } }; // ancien enregistrement (avant la correction)
    const r = estimateQuestMax(b, st, { useRpe: true, today: '2026-11-29' });
    expect(r.estimate).toBeGreaterThanOrEqual(72.5);
    expect(r.estimate).toBeLessThanOrEqual(76);
    expect(r.fromRecord).toBe(false);
    expect(r.k).toBeNull(); // un 3RM ne calibre pas le k comme un vrai 1RM
    expect(r.basis).toMatchObject({ reps: 3, load: 67.5, test: true });
    // même chose sans record noté
    expect(estimateQuestMax(b, {}, { useRpe: true, today: '2026-11-29' }).estimate).toBe(r.estimate);
  });
  it('gainage : 110 s noté en record réel, séances à 95 s → 110 s', () => {
    const plank = { id: 'q_p', name: 'Gainage Planche (en secondes)', type: 'strength', unit: 'reps', timed: true, history: [entry('g', '2026-11-26', [95], 95, { method: 'max_test' })] };
    const r = estimateQuestMax(plank, { maxRecords: { q_p: { seconds: 110, date: '2026-11-26' } } }, { useRpe: true, today: T });
    expect(r.best).toMatchObject({ seconds: 110, record: true });
    expect(estimateQuestMax(plank, {}, { useRpe: true, today: T }).best.seconds).toBe(95);
  });
});

describe('exercice au poids du corps : lest max et reps max sans aide (4.60.2)', () => {
  it('tractions : 8 reps sans aide au test de max, 10 reps avec 20 kg d’aide', async () => {
    const { bodyweightMax } = await import('./maxima');
    const pull = { id: 'q_p', name: 'Tractions Pronation', type: 'strength', unit: 'reps', startAssistanceKg: 25, currentAssistanceKg: 10, history: [
      entry('a', '2026-11-22', [10, 10, 10, 8], 0, { assistanceKg: 20, rpe: 9, rpeSet: true }),
      entry('t', '2026-11-26', [8], 0, { assistanceKg: 0, method: 'max_test', rpe: 10, rpeSet: true }),
    ] };
    const st = { weightHistory: [{ date: '2026-11-20', weightKg: 85 }] };
    const r = estimateQuestMax(pull, st, { useRpe: true, today: '2026-12-01' });
    const b = bodyweightMax(pull, r);
    expect(b.best).toEqual({ reps: 8, date: '2026-11-26' }); // les 10 avec aide ne comptent pas
    expect(b.reps).toBeGreaterThanOrEqual(8);
    expect(b.reps).toBeLessThanOrEqual(9);
    expect(b.extra).toBeGreaterThan(15); // lest possible pour 1 rep
    expect(b.help).toBe(0);
    expect(bodyweightMax({ ...pull, unit: 'kg' }, { ...r, kind: 'load' })).toBeNull();
  });
});
