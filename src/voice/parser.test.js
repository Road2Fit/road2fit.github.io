// 4.64 (Gabin) : « 12 pompes » = une série de 12 ; exercices décrits avec d'autres mots ; chiffres rattachés au bon exercice.
import { describe, expect, it } from 'vitest';
import { parseSpokenWorkout } from './parser';

const read = t => parseSpokenWorkout(t, []).map(i => [i.name, i.setDetails]);

describe('dictée : séries et exercices décrits', () => {
  it('un seul nombre = une seule série', () => {
    expect(read('12 pompes en bonus')).toEqual([['Pompes Classiques', [12]]]);
    expect(read("j'ai fait 10 tractions")).toEqual([['Tractions Pronation', [10]]]);
    expect(read('3 séries de 10 pompes')).toEqual([['Pompes Classiques', [10, 10, 10]]]);
  });
  it('« lever de jambes qui travaillent les abdos » = relevé de jambes, pas des crunchs', () => {
    expect(read("j'ai fait des levers de jambes qui travaillent les abdos 3 fois 10")).toEqual([['Relevé de Jambes Suspendu', [10, 10, 10]]]);
    expect(read('3x10 de surélévations de jambes suspendues')).toEqual([['Relevé de Jambes Suspendu', [10, 10, 10]]]);
    expect(read('lever de jambes au sol 3x12')).toEqual([['Relevé de Jambes au Sol', [12, 12, 12]]]);
  });
  it('« tirer sur la barre pour monter le menton au-dessus » = tractions', () => {
    expect(read("l'exercice où on tire sur la barre pour monter le menton au-dessus de la barre 3x8")).toEqual([['Tractions Pronation', [8, 8, 8]]]);
  });
  it('les chiffres dits avant un exercice lui appartiennent', () => {
    expect(read('développé couché 4x8 à 60 kilos et 12 pompes')).toEqual([['Développé Couché Barre', [8, 8, 8, 8]], ['Pompes Classiques', [12]]]);
    expect(read('squat 5x5 à 100 kg, 15 pompes puis 3 séries de 8 tractions')).toEqual([['Squat Barre', [5, 5, 5, 5, 5]], ['Pompes Classiques', [15]], ['Tractions Pronation', [8, 8, 8]]]);
  });
});
