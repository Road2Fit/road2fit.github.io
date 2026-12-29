import { describe, expect, it, vi } from 'vitest';
import { pressHero } from './heroPress';
import { applyUiPrefs, readUiPrefs } from './uiPrefs';

const hero = () => { const anims = []; return { dataset: {}, anims, animate: (k, o) => { const a = { k, o }; anims.push(a); return a; } }; };

describe('grand rond : l’action attend la fin de l’animation (4.84)', () => {
  it('s’enfonce et envoie son onde, puis lance une seule fois', () => {
    vi.useFakeTimers();
    const el = hero(); const fn = vi.fn();
    pressHero(el, fn);
    pressHero(el, fn); // deuxième toucher pendant l'animation : ignoré
    expect(el.anims).toHaveLength(2);
    expect(fn).not.toHaveBeenCalled();
    el.anims[1].onfinish();
    vi.advanceTimersByTime(3000);
    expect(fn).toHaveBeenCalledTimes(1);
    pressHero(el, fn); // réutilisable ensuite ; animation jamais finie : la sécurité lance quand même
    vi.advanceTimersByTime(3000);
    expect(fn).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
  it('sans animation possible : action tout de suite', () => { const fn = vi.fn(); pressHero({}, fn); pressHero(null, fn); expect(fn).toHaveBeenCalledTimes(2); });
});

describe('un seul style : le néon (4.84)', () => {
  it('un ancien choix « classique » est ignoré', () => {
    const root = { dataset: {}, style: {} };
    vi.stubGlobal('document', { documentElement: root });
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ theme: 'classic', neon: 'blue' }) });
    applyUiPrefs(readUiPrefs());
    expect(root.dataset).toMatchObject({ theme: 'neon', neon: 'blue' });
    vi.unstubAllGlobals();
  });
});
