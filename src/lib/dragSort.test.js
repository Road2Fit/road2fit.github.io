import { describe, expect, it } from 'vitest';
import { moveTo, targetIndex } from './dragSort';

const rows = [60, 60, 200, 60].map((h, i, l) => ({ h, top: l.slice(0, i).reduce((n, x) => n + x + 8, 0) }));
describe('changer l’ordre en glissant', () => {
  it('déplace un élément', () => {
    expect(moveTo(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveTo(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  });
  it('passe une ligne quand son milieu est franchi, même si les hauteurs diffèrent', () => {
    expect(targetIndex(rows, 0, 0)).toBe(0);
    expect(targetIndex(rows, 0, 30)).toBe(0);
    expect(targetIndex(rows, 0, 45)).toBe(1);
    expect(targetIndex(rows, 0, 150)).toBe(1); // grande ligne : pas encore son milieu
    expect(targetIndex(rows, 0, 190)).toBe(2);
    expect(targetIndex(rows, 0, 2000)).toBe(3);
    expect(targetIndex(rows, 3, -2000)).toBe(0);
  });
  it('ne dépasse jamais les bornes (test de max en premier, 2e passage à la fin)', () => {
    expect(targetIndex(rows, 2, -2000, 1, 2)).toBe(1);
    expect(targetIndex(rows, 1, 2000, 1, 2)).toBe(2);
  });
});
