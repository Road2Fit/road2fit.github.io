import { describe, expect, it } from 'vitest';
import { EXERCISE_CATALOG } from './catalog';
import { MACHINE_PARTS, PARTS, cleanMachine, machineParts, machineText, machineValues, stepValue, withMachine } from './machines';
import { applyExercise, exerciseLabel, normalizeExercise } from '../ai/settingsActions';
import { exercisesText } from '../ai/context';
import { mergeStates } from '../sync/merge';

const leg = { id: 'q1', catalogId: 'fp_leg_curl_seat', name: 'Leg Curl Assis', type: 'strength', unit: 'kg', history: [] };

describe('réglages de machine', () => {
  it('la liste ne cite que des exercices du catalogue et des réglages connus', () => {
    const ids = new Set(EXERCISE_CATALOG.map(c => c.id));
    expect(Object.keys(MACHINE_PARTS).filter(id => !ids.has(id))).toEqual([]);
    expect(Object.values(MACHINE_PARTS).flat().filter(p => !PARTS[p])).toEqual([]);
    Object.values(MACHINE_PARTS).forEach(l => expect(new Set(l).size).toBe(l.length));
  });
  it('toutes les machines du catalogue ont leurs réglages ; pas les haltères ni le poids du corps', () => {
    const missing = EXERCISE_CATALOG.filter(c => ['Machine guidée', 'Machine à plaques', 'Hammer Strength', 'Smith', 'Poulie'].includes(c.equip) && !machineParts({ catalogId: c.id }));
    expect(missing.map(c => c.id)).toEqual([]);
    ['pullups', 'bench_press', 'incline_db_press', 'running_endurance'].forEach(id => expect(machineParts({ catalogId: id })).toBeNull());
  });
  it('exercice créé par la personne : d’après son nom', () => {
    expect(machineParts({ catalogId: 'custom_strength', name: 'Machine à fessiers' }).map(p => p.id)).toContain('siege');
    expect(machineParts({ catalogId: 'custom_strength', name: 'Tirage poulie' }).map(p => p.id)).toEqual(['poulie']);
    expect(machineParts({ catalogId: 'custom_strength', name: 'Curl haltères' })).toBeNull();
  });
  it('enregistre, relit dans l’ordre, ignore les lignes vides ; crans + et −', () => {
    const s = withMachine({ quests: [leg] }, 'q1', [{ id: 'tibias', value: ' C ' }, { id: 'dossier', value: '4' }, { id: 'cuisses', value: '' }, { id: 'r_1', label: '', value: '2' }]);
    expect(machineText(s.quests[0])).toBe('Dossier : 4 · Coussin des tibias : C · Autre réglage : 2');
    expect(cleanMachine([])).toEqual([]);
    expect(['', '4', 'C', '0', 'haut'].map(v => stepValue(v, 1))).toEqual(['1', '5', 'D', '1', 'haut']);
    expect(['', '4', 'A', '0'].map(v => stepValue(v, -1))).toEqual(['', '3', 'A', '0']);
  });
  it('coach IA : note, efface, garde les autres, et relit', () => {
    const st = withMachine({ quests: [leg] }, 'q1', [{ id: 'dossier', value: '4' }, { id: 'tibias', value: '2' }]);
    const o = normalizeExercise({ questId: 'q1', machine: { siege: 3, tibias: null, 'Coussin des cuisses': 'B' } }, st);
    const n = applyExercise(st, o, '2026-12-31');
    expect(machineValues(n.quests[0]).map(x => [x.id, x.value])).toEqual([['dossier', '4'], ['cuisses', 'B'], ['siege', '3']]);
    expect(exerciseLabel(o, st)).toContain('hauteur du siège 3, coussin des tibias effacé');
    expect(exercisesText(n)).toContain('réglages machine : Dossier : 4');
  });
  it('synchro : deux réglages notés sur deux appareils sont réunis', () => {
    const base = { quests: [{ ...leg, machine: [{ id: 'dossier', value: '4' }] }] };
    const a = withMachine(base, 'q1', [{ id: 'dossier', value: '4' }, { id: 'tibias', value: '2' }]);
    const b = withMachine(base, 'q1', [{ id: 'dossier', value: '4' }, { id: 'cuisses', value: '1' }]);
    expect(mergeStates(base, a, b).quests[0].machine.map(x => x.id).sort()).toEqual(['cuisses', 'dossier', 'tibias']);
  });
});
