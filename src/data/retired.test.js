// 4.78 : noms courts, doublons retirés, aucune séance perdue.
import { describe, expect, it } from 'vitest';
import { EXERCISE_CATALOG } from './catalog';
import { RETIRED } from './moveLibrary';
import { followRenames } from './retired';
import { allNames, fullName } from './shortNames';
import { mergeStates } from '../sync/merge';
import { normalizeState } from './state';
import { isTimedCatalog } from '../lib/quests';

const byId = id => EXERCISE_CATALOG.find(c => c.id === id);
const start = { id: 's', date: '2026-12-01', value: 10, note: 'Point de départ' };
const seance = { id: 'h1', date: '2026-12-02', value: 12, setDetails: [10, 10] };
const q = (id, catalogId, name, history) => ({ id, catalogId, name, history });

describe('noms courts', () => {
  it('aucune parenthèse, aucun nom en double', () => {
    expect(EXERCISE_CATALOG.filter(c => /[()]/.test(c.name)).map(c => c.name)).toEqual([]);
    const names = EXERCISE_CATALOG.map(c => c.name.toLowerCase());
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });
  it('le nom complet sert encore aux règles et à la recherche, la planche reste chronométrée', () => {
    const p = byId('fp_plank');
    expect(p.name).toBe('Gainage Planche');
    expect(isTimedCatalog(p)).toBe(true);
    expect(fullName(p.name)).toMatch(/en secondes/);
    expect(allNames(p)).toContain(p.aka);
    expect(fullName('Mon exercice à moi')).toBe('Mon exercice à moi');
  });
});

describe('doublons retirés', () => {
  it('chaque doublon a disparu du catalogue et mène à un exercice qui existe', () => {
    for (const [a, b] of Object.entries(RETIRED)) { expect(byId(a), a).toBeUndefined(); expect(byId(b), b).toBeTruthy(); }
  });
  it('suivi seul : il devient l’exercice gardé, avec tout son historique', () => {
    const s = followRenames({ quests: [q('a', 'x_wrist_flex_ecc', 'Curl Poignets, Descente Lente', [start, seance])] });
    expect(s.quests[0]).toMatchObject({ id: 'a', catalogId: 'fp_wrist_curl_db', name: 'Curl Poignets Haltère', history: [start, seance] });
  });
  it('les deux suivis : retiré seulement sans séance ; l’objectif suit l’exercice gardé', () => {
    const keep = q('b', 'fp_wrist_curl_db', 'Curl Poignets Haltère', [start]);
    const empty = followRenames({ quests: [q('a', 'x_wrist_flex_ecc', 'x', [start]), keep], coach: { mainGoal: { kind: 'strength', questId: 'a' }, goals: [{ kind: 'sport', questIds: ['a', 'b'] }] } });
    expect(empty.quests.map(x => x.id)).toEqual(['b']);
    expect(empty.coach.mainGoal.questId).toBe('b');
    expect(empty.coach.goals[0].questIds).toEqual(['b']);
    const full = followRenames({ quests: [q('a', 'x_wrist_flex_ecc', 'x', [seance]), keep] });
    expect(full.quests.map(x => x.id)).toEqual(['a', 'b']);
    expect(full.quests[0].history).toEqual([seance]);
  });
  it('doublon sans séance mais avec un record, une séance préparée ou un programme : gardé', () => {
    const quests = [q('a', 'x_pause_squat', 'x', []), q('b', 'squat', 'Squat Barre', [])];
    for (const extra of [{ maxRecords: { a: { kg: 80 } } }, { coach: { plan: { questIds: ['a'] } } }, { coach: { program: { weeks: [{ sessions: [{ exercises: [{ questId: 'a' }] }] }] } } }, { coach: { exStyles: { '2026-12-30': { a: 'iso' } } } }]) {
      expect(followRenames({ quests, ...extra }).quests.map(x => x.id)).toEqual(['a', 'b']);
    }
  });
  it('deux doublons du même exercice : celui qui a des séances est gardé ; historique abîmé : rien ne casse', () => {
    const s = followRenames({ quests: [q('a', 'x_pullup_band', 'x', []), q('b', 'x_pullup_weighted', 'y', [seance])] });
    expect(s.quests).toHaveLength(1);
    expect(s.quests[0]).toMatchObject({ id: 'b', catalogId: 'pullups', history: [seance] });
    expect(followRenames({ quests: [q('a', 'x_pause_squat', 'x', { abc: 1 }), q('b', 'squat', 'Squat Barre', [])] }).quests).toHaveLength(2);
  });
  it('objectifs devenus identiques : un seul reste', () => {
    const s = followRenames({ quests: [q('a', 'x_pause_squat', 'x', []), q('b', 'squat', 'Squat Barre', [])], coach: { mainGoal: { kind: 'strength', questId: 'a' }, goals: [{ kind: 'strength', questId: 'b' }, { kind: 'strength', questId: 'a' }] } });
    expect(s.coach.mainGoal.questId).toBe('b');
    expect(s.coach.goals).toEqual([]);
  });
  it('un nom choisi par la personne est gardé ; relancé, plus rien ne change', () => {
    const s = followRenames({ quests: [q('a', 'fp_plank', 'Ma planche', [seance]), q('c', 'fp_plank', byId('fp_plank').aka, [])] });
    expect(s.quests.map(x => x.name)).toEqual(['Ma planche', 'Gainage Planche']);
    expect(followRenames(s)).toBe(s);
  });
  it('1re synchro après la mise à jour : le réglage fait sur l’autre appareil est gardé, sa séance aussi', () => {
    const old = goal => ({ quests: [{ ...q('p', 'fp_plank', byId('fp_plank').aka, []), goalValue: goal }], userWeightKg: 80 });
    const local = normalizeState({ ...old(30), userWeightKg: 81 });
    const remote = normalizeState({ ...old(60), quests: [{ ...old(60).quests[0], history: [seance] }] });
    const m = mergeStates(normalizeState(old(30)), local, remote, { preferLocal: true });
    expect(m.quests).toHaveLength(1);
    expect(m.quests[0]).toMatchObject({ name: 'Gainage Planche', goalValue: 60 });
    expect(m.quests[0].history.map(h => h.id)).toContain('h1');
    expect(m.userWeightKg).toBe(81);
  });
});
