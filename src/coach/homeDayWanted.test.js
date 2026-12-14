// 4.64.2 (Gabin : « 3 séances par semaine, mardi à la maison » validé avec le coach IA, mais aucune séance mardi : il venait de
// faire une séance le lundi et le planning (48 h entre deux séances) sautait le mardi). Un jour à la maison demandé est prévu.
import { describe, expect, it } from 'vitest';
import { DEMO_STATE } from '../../tests/ui/demo';
import { coachPlanWeek } from './planning';
import { nextSessionOf } from './sessionDiff';

const T = '2026-12-14'; // lundi
const coach = { ...DEMO_STATE.coach, sessionsPerWeek: 3, splitMode: 'auto', volleyDays: [4, 5], place: 'both', equipment: [],
  gymSlots: { 0: { start: '11:00', end: '12:30' }, 2: { start: '18:00', end: '19:30' }, 4: { start: '18:00', end: '19:30' } }, homeDays: ['2026-12-15'] };
const withSessions = dates => DEMO_STATE.quests.map((q, i) => (q.type !== 'strength' ? q
  : { ...q, history: [...q.history, ...dates.map((d, k) => ({ ...q.history[q.history.length - 1], id: `t${i}_${k}`, date: d }))] }));

describe('jour à la maison demandé', () => {
  it('séance faite lundi : mardi à la maison est quand même prévu, 3 séances en tout', () => {
    const s = { ...DEMO_STATE, quests: withSessions(['2026-12-13', '2026-12-14']), coach };
    const w = coachPlanWeek(s, T, T);
    expect(w.planned).toEqual(['2026-12-15', '2026-12-17']);
    const n = nextSessionOf(s, T);
    expect(n.date || n.iso).toBe('2026-12-15');
    expect(n.home).toBe(true);
  });
  it('sans jour à la maison : la règle des 48 h reste', () => {
    const s = { ...DEMO_STATE, quests: withSessions(['2026-12-13', '2026-12-14']), coach: { ...coach, homeDays: [] } };
    expect(coachPlanWeek(s, T, T).planned).not.toContain('2026-12-15');
  });
  it('jour à la maison annulé (gymSkips) : pas forcé', () => {
    const s = { ...DEMO_STATE, quests: withSessions(['2026-12-14']), coach: { ...coach, gymSkips: ['2026-12-15'] } };
    expect(coachPlanWeek(s, T, T).planned).not.toContain('2026-12-15');
  });
});
