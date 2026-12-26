// 4.69.1 (Gabin : 4 km de marche inclinée à 10 % en 60 min donnaient 165 kcal = à plat)
import { describe, expect, it } from 'vitest';
import { aiDictationItems } from '../ai/dictation';
import { customCardioSession } from '../coach/cardio';
import { EXERCISE_CATALOG } from '../data/catalog';
import { parseSpokenWorkout } from '../voice/parser';
import { calculateCardioCalories } from './calories';
import { rebuildEntry } from './history';
import { recordSpokenSession } from './voiceRecord';

const W = 82.5;
const say = (t, quests = []) => parseSpokenWorkout(t, quests, W);
const incl = t => say(t).find(i => /Inclin/.test(i.name));
// 4 km à 10 % : ACSM (0,1 + 1,8 × 0,10) × 4000 m = 1 120 ml/kg → × 82,5 kg × 5 kcal/L = 462 kcal
const KCAL = 462;

describe('cardio raconté : distance, durée, vitesse et pente', () => {
  it('la phrase de Gabin : 4 km à 10 % en 60 min = 462 kcal, pas 165', () => {
    expect(incl("j'ai fait 4 km de marche inclinée à 10 % en 60 minutes")).toMatchObject({ distanceKm: 4, durationMin: 60, slopePct: 10, elevationM: 400, calories: KCAL, summary: '4 km en 60 min · 4 km/h · pente 10 % (D+ 400 m)' });
  });
  it('deux valeurs suffisent, dites de plusieurs façons', () => {
    for (const t of [
      'marche inclinée 60 minutes à 4 km/h à 10 %',
      'marche inclinée 1 heure à 4 km heure pente de 10',
      "une heure de marche inclinée à 10 pour cent à 4 kilomètres à l'heure",
      'marche inclinée 4 km à 4 km/h pente 10 %',
      'marche inclinée pendant 1h vitesse 4 inclinaison 10',
      '4 km de marche inclinée en 60 minutes avec 400 m de dénivelé',
    ]) expect({ t, ...incl(t) }).toMatchObject({ t, distanceKm: 4, durationMin: 60, elevationM: 400, calories: KCAL, estimated: false });
    expect(incl('67 minutes de marche inclinée à 10 % à 4 km/h')).toMatchObject({ distanceKm: 4.47, durationMin: 67, elevationM: 447 });
    expect(incl('marche inclinée 45 min à 4,5 km/h et 12,5 %')).toMatchObject({ distanceKm: 3.38, durationMin: 45, slopePct: 12.5 });
  });
  it('ce qui n’est pas dit est estimé et signalé ; jamais une marche « sur place »', () => {
    const a = incl('marche inclinée 60 minutes à 10 %');
    expect(a).toMatchObject({ durationMin: 60, distanceKm: 5.2, estimated: true });
    expect(a.summary).toMatch(/estimés.*pente 10 %/);
    expect(incl('4 km de marche inclinée en 60 minutes').summary).toMatch(/pente non dite/);
    expect(calculateCardioCalories({ cardioMode: 'incline_walk', distanceKm: 0, durationMin: 60, userWeightKg: W })).toBeGreaterThan(150);
  });
  it('course, vélo, sports : pas de pente inventée', () => {
    expect(say('course 5 km en 28 minutes')[0]).toMatchObject({ distanceKm: 5, durationMin: 28, elevationM: 0, summary: '5 km en 28 min' });
    expect(say('course 30 minutes à 10 km/h')[0]).toMatchObject({ distanceKm: 5, durationMin: 30 });
    expect(say('course 5 km en 30 minutes à 80 % de ma fréquence cardiaque')[0]).toMatchObject({ distanceKm: 5, slopePct: 0, elevationM: 0 });
    expect(say('course 5 km en 30 minutes à 5 % de pente')[0]).toMatchObject({ slopePct: 5, elevationM: 250 });
    expect(say('volley 2 heures')[0]).toMatchObject({ durationMin: 120, summary: '120 min' });
  });
  it('au milieu d’une séance : la distance dite juste avant la marche est à elle', () => {
    const items = say('développé couché 4x8 à 60 kg et 4 km de marche inclinée à 10 % en 60 minutes');
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ weightKg: 60, setDetails: [8, 8, 8, 8] });
    expect(items[1]).toMatchObject({ distanceKm: 4, durationMin: 60, calories: KCAL });
  });
  it('lue par le coach IA : même résultat, puis enregistrée avec la distance et la pente', () => {
    const state = { userWeightKg: W, xp: 0, quests: [] };
    const items = aiDictationItems({ items: [{ kind: 'cardio', questId: '', catalogId: 'incline_walk', customName: '', sets: [], durationMin: 60, distanceKm: 4, speedKmh: 0, slopePct: 10, elevationM: 0, rpe: 0, note: '' }] }, state);
    expect(items[0]).toMatchObject({ distanceKm: 4, elevationM: 400, calories: KCAL });
    const q = recordSpokenSession(state, items, '2026-12-26').state.quests[0];
    expect(q.history[0]).toMatchObject({ value: 60, durationMin: 60, distanceKm: 4, elevationM: 400, calories: KCAL });
    // corrigée ensuite dans le Journal : 67 min, la distance et la pente restent
    expect(rebuildEntry(q, q.history[0], { value: 67 }, W)).toMatchObject({ value: 67, durationMin: 67, distanceKm: 4, elevationM: 400, calories: KCAL });
    // ancienne entrée sans distance ni pente : on peut les ajouter
    expect(rebuildEntry(q, { value: 60, durationMin: 60, elevationM: 0 }, { distanceKm: 4, elevationM: 400 }, W).calories).toBe(KCAL);
  });
  it('prochaine séance dictée : la pente est gardée', () => {
    expect(customCardioSession({ iso: '2026-12-27', name: 'Marche', cardioMode: 'incline_walk', catalogId: 'incline_walk', minutes: 60, distanceKm: 4, slopePct: 10 })).toMatchObject({ slopePct: 10, steps: [{ target: { text: '4 km en 60 min, pente 10 %' } }] });
    expect(EXERCISE_CATALOG.some(c => c.id === 'incline_walk')).toBe(true);
  });
});
