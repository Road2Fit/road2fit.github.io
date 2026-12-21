// 4.66 (Gabin : « basique, avancé et pro ; les épaules, les dorsaux… sous-divisés ») : portions musculaires du mode Pro.
import { describe, expect, it } from 'vitest';
import { proMusclesOf, proMainOf, PRO_MUSCLES } from '../data/proMuscles';
import { proBalance, proSuggest, proContextLine } from './proBalance';
import { PRO_BY_CATALOG_ID } from '../data/proMuscles.generated';
import { EXERCISE_CATALOG } from '../data/catalog';
import { setMuscleMode, isOptimized, isPro, COACH_ARENAS } from '../data/muscles';

const h = (id, date, n) => ({ id, date, value: 20, sets: n, reps: 10, setDetails: Array(n).fill(10) });
const q = (id, catalogId, name, category, hist) => ({ id, catalogId, name, category, type: 'strength', unit: 'kg', history: hist });
const TODAY = '2026-12-21';

describe('mode Pro', () => {
  it('Pro programme comme Avancé (mêmes 14 muscles)', () => {
    setMuscleMode('optimized');
    const adv = [...COACH_ARENAS];
    setMuscleMode('pro');
    expect(isOptimized()).toBe(true);
    expect(isPro()).toBe(true);
    expect([...COACH_ARENAS]).toEqual(adv);
    setMuscleMode('simple');
    expect(isOptimized()).toBe(false);
  });
  it('chaque exercice de musculation du catalogue a ses portions', () => {
    const missing = EXERCISE_CATALOG.filter(c => c.type === 'strength' && !PRO_BY_CATALOG_ID[c.id]).map(c => c.id);
    expect(missing).toEqual([]);
  });
  it('élévations latérales → deltoïde latéral ; tractions → grand dorsal ; curl marteau → brachial', () => {
    expect(proMainOf({ catalogId: 'fp_lateral_db', type: 'strength' })).toContain('delt_lat');
    expect(proMainOf({ catalogId: 'pullups', type: 'strength' })).toContain('grand_dorsal');
    const hammer = EXERCISE_CATALOG.find(c => /marteau/i.test(c.name));
    expect(proMainOf({ catalogId: hammer.id, type: 'strength' })).toContain('brachial');
  });
  it('exercice perso sans fiche : portions du muscle principal, marquées « estimation »', () => {
    const l = proMusclesOf({ name: 'Truc maison pour les épaules', category: 'Épaules & Bras', type: 'strength', muscle: 'Épaules' });
    expect(l.every(m => m.approx)).toBe(true);
    expect(l.map(m => m.id)).toEqual(PRO_MUSCLES.filter(m => m.parent === 'Épaules').map(m => m.id));
  });
  it('volume par portion et portion en retard (deltoïde latéral sans élévations)', () => {
    const st = { quests: [
      q('ohp', 'overhead_press', 'Développé Militaire', 'Épaules & Bras', [h('a', '2026-12-10', 4), h('b', '2026-12-17', 4)]),
      q('bp', 'bench_press', 'Développé Couché', 'Pectoraux', [h('c', '2026-12-12', 8), h('d', '2026-12-19', 8)]),
    ] };
    const b = proBalance(st, TODAY);
    const sh = Object.fromEntries(b.byParent['Épaules'].map(r => [r.id, r]));
    expect(sh.delt_ant.avg).toBeGreaterThan(sh.delt_post.avg);
    expect(sh.delt_post.lagging).toBe(true);
    const sug = proSuggest(st, 'delt_post', 2);
    expect(sug.add.length).toBeGreaterThan(0);
    expect(proContextLine(st, TODAY)).toContain('EN RETARD');
  });
});
