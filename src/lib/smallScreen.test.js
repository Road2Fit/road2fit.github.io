import { describe, expect, it, vi } from 'vitest';
import { smallScreenHeight } from './smallScreen';

const withHeight = (offsetHeight, innerHeight) => {
  const el = { style: {}, offsetHeight, remove: vi.fn() };
  const doc = { createElement: () => el, documentElement: { appendChild: vi.fn() } };
  return { el, h: smallScreenHeight(doc, { innerHeight }) };
};

describe('hauteur visible avec la barre d’adresse', () => {
  it('barre cachée : garde la hauteur avec la barre affichée, la page ne dépasse donc jamais', () => {
    const { el, h } = withHeight(700, 756);
    expect(h).toBe(700);
    expect(el.style.cssText).toContain('100svh');
    expect(el.remove).toHaveBeenCalled();
  });
  it('navigateur ancien sans svh : hauteur de la fenêtre', () => {
    expect(withHeight(0, 640).h).toBe(640);
  });
});
