// 4.58 (Gabin : curl poignets avec un haltère, main gauche puis main droite à chaque série) : séance guidée d'un exercice
// fait un côté après l'autre.
import { afterEach, describe, expect, it } from 'vitest';
import { clickEl, clickText, launch, runGuided } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const q = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));

const entry = (id, date, sets, value) => ({ id, date, value, sets: sets.length, reps: Math.max(...sets), setDetails: sets, validatedSets: 0, goalSets: 3, goalReps: 15, assistanceKg: 0, rpe: 7, calories: 20, note: '' });
const wrist = (extra = {}) => ({
  id: 'q_wrist', catalogId: 'fp_wrist_curl', name: 'Curl Poignets (Avant-Bras)', category: 'Épaules & Bras', type: 'strength', unit: 'kg', goalMode: 'sets_reps',
  level: 1, icon: '✊', startValue: 8, currentValue: 8, goalValue: 14, goalSets: 3, goalReps: 15, setDetails: [12, 12, 12],
  history: [entry('h0', '2026-10-17', [12, 12, 12], 8)], ...extra,
});
const SAVE = quests => ({ xp: 100, quests, weightHistory: [], unlockedAchievements: [], claimedChallenges: [], soundEnabled: false, rankTrials: [4, 8, 14, 22, 35, 50] });

const start = async quests => {
  const h = await launch({ storage: { rondoudou_save_v1: JSON.stringify(SAVE(quests)), rondoudou_local_ts: '1' }, openCoach: true });
  open.push(h);
  await clickEl(h, q(h, 'start-today') || q(h, 'start-early'));
  if (q(h, 'feel-ok')) await clickEl(h, q(h, 'feel-ok'));
  if (q(h, 'warm-done')) await clickText(h, 'Passer l’échauffement');
  return h;
};

describe('un côté puis l’autre', () => {
  it('choisi pendant la séance : main gauche puis main droite à chaque série, les deux côtés enregistrés, choix gardé', async () => {
    const h = await start([wrist()]);
    expect(q(h, 'set-side')).toBeNull(); // curl poignets à la barre : les deux mains ensemble
    await clickEl(h, q(h, 'set-uni-toggle'));
    expect(q(h, 'set-side').textContent).toMatch(/Main gauche\s*\(1\/2\)/);
    expect(q(h, 'set-done').textContent).toMatch(/Main gauche : faite/);
    const label = q(h, 'set-label').textContent;
    await clickEl(h, q(h, 'set-done'));
    // pas de repos entre les deux mains : même série, main droite
    expect(q(h, 'guided-rest')).toBeNull();
    expect(q(h, 'set-label').textContent).toBe(label);
    expect(q(h, 'set-side').textContent).toMatch(/Main droite\s*\(2\/2\)/);
    expect(q(h, 'set-side').textContent).toMatch(/Main gauche : \d+ reps/);
    expect(q(h, 'set-uni-toggle')).toBeNull(); // pas de changement au milieu d'une série
    await clickEl(h, q(h, 'set-done'));
    expect(q(h, 'guided-rest')).toBeTruthy();
    const r = await runGuided(h);
    expect(r).toBe('summary');
    await clickText(h, 'Enregistrer la séance');
    const s = saved(h);
    const qw = s.quests.find(x => x.id === 'q_wrist');
    const last = qw.history[qw.history.length - 1];
    expect(last.sideReps).toHaveLength(last.setDetails.length);
    last.sideReps.forEach((p, i) => expect(Math.min(...p)).toBe(last.setDetails[i]));
    expect(qw.unilateral).toBe(true); // gardé pour la prochaine fois
    expect(h.errors).toEqual([]);
  }, 120000);

  it('curl poignets haltère du catalogue : une main puis l’autre d’office', async () => {
    const h = await start([wrist({ id: 'q_wdb', catalogId: 'fp_wrist_curl_db', name: 'Curl Poignets Haltère (une main puis l’autre)' })]);
    expect(q(h, 'set-side').textContent).toMatch(/Main gauche/);
    expect(h.errors).toEqual([]);
  }, 120000);
});
