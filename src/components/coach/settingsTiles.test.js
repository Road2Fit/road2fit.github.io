import { describe, expect, it } from 'vitest';
import { settingsTiles } from './CoachSettingsPage';
import { MINUTES, nextMinutes } from './WeekSettings';
import { getCoachSettings } from '../../coach/settings';

const tiles = (state, extra = {}) => {
  const coach = getCoachSettings(state);
  return Object.fromEntries(settingsTiles({ gameState: state, coach, today: '2027-01-01', w0: {}, weight: 80, ...extra }).map(t => [t.id, t]));
};

describe('tuiles des réglages du coach (5.9)', () => {
  it('compte vide : ce qui est désactivé est gris, l’objectif est à choisir', () => {
    const t = tiles({ quests: [], coach: { volleyDays: [], matchDates: [] } });
    expect(t.objectif).toMatchObject({ value: 'à choisir', hot: true });
    for (const id of ['douleurs', 'sauts', 'cardio', 'competitions', 'rappels', 'ia', 'programme']) expect(t[id].off, id).toBe(true);
    expect(t.corps.value).toBe('80 kg');
    expect(t.lieu.value).toBe('En salle');
  });
  it('valeurs actuelles, compétitions passées ignorées', () => {
    const t = tiles({
      quests: [], aiConsent: true,
      coach: {
        volleyDays: [4], sport: 'volley', matchDates: ['2026-12-20', '2027-01-23', '2027-01-16'], profile: { heightCm: 180 }, aiReview: true, reminders: true,
        place: 'home', plyo: { perWeek: 2 }, cardio: { on: true, perWeek: 3, minutes: 30, days: [1, 2] }, experience: { level: 'advanced' },
        mainGoal: { kind: 'strength', text: 'Squat Barre : 120 kg' }, goals: [{ kind: 'weight', text: 'x' }], program: { name: 'Bloc force', askTakeOver: true },
      },
    }, { w0: { cycle: { n: 3, len: 4 } } });
    expect(t.objectif.value).toBe('Squat Barre : 120\u00a0kg + 1');
    expect(t.corps.value).toBe('1,80 m · 80 kg');
    expect(t.niveau.value).toBe('Avancé');
    expect(t.lieu.value).toBe('Chez moi');
    expect(t.style.value).toContain('sem. 3/4');
    expect(t.sauts).toMatchObject({ title: 'Sauts et volley', value: '2 par semaine' });
    expect(t.cardio.value).toBe('2 × 30 min'); // jours choisis : ils priment
    expect(t.competitions.value).toBe('16 janv. + 1');
    expect(t.ia.value).toBe('relit tes séances');
    expect(t.programme).toMatchObject({ value: 'réponds au coach', hot: true });
  });
  it('durée : de valeur en valeur, sans dépasser les bouts', () => {
    expect(nextMinutes(60, 1)).toBe(75);
    expect(nextMinutes(45, -1)).toBe(0);
    expect(nextMinutes(50, 1)).toBe(60);
    expect(nextMinutes(50, -1)).toBe(45);
    expect(nextMinutes(MINUTES[MINUTES.length - 1], 1)).toBeNull();
    expect(nextMinutes(0, -1)).toBeNull();
  });
});
