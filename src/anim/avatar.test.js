// 4.39 / 4.68 : avatar des animations. Personnage par défaut fixe ; chaque option se dessine dans toutes les vues.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Figure } from './Figure';
import { movementFor, animatedList } from './resolve';
import { poseAt } from './skeleton';
import { AVATAR_DEFAULT, AVATAR_WOMAN, changeLook, BODIES, BOTTOMS, HAIRS, SKINS, TOPS, cleanAvatar, lookFor, setAvatar } from './avatar';

const DEF = { skin: '#e9ab84', shirt: '#3d7bf0', shorts: '#3a4150', shoe: '#e5e7eb', hair: '#6b4630', hairStyle: 'short', top: 'tank', bottom: 'shorts', body: 'm' };
const draw = (scene, avatar, u = 0.5) => renderToStaticMarkup(createElement(Figure, { scene, pose: poseAt(scene.keys, u), avatar, muscleText: 'Pectoraux, triceps' }));

// une scène de chaque vue : profil, face, dos, dessus
function scenes() {
  const out = {};
  for (const { id } of animatedList()) {
    const mv = movementFor(id);
    [mv.scene, ...(mv.alts || []).map(a => a.scene)].forEach(sc => {
      const k = sc.view === 'top' ? 'top' : sc.view === 'front' ? (sc.back ? 'back' : 'front') : 'side';
      if (!out[k]) out[k] = sc;
    });
    if (Object.keys(out).length === 4) break;
  }
  return out;
}

describe('avatar des animations', () => {
  it('sans avatar : l’homme de départ (4.68)', () => {
    const L = lookFor(null);
    Object.entries(DEF).forEach(([k, v]) => expect(L[k], k).toBe(v));
    expect(lookFor(AVATAR_DEFAULT)).toEqual(L);
    const sc = movementFor('squat').scene;
    setAvatar(null);
    expect(draw(sc, null)).toBe(draw(sc, AVATAR_DEFAULT));
  });

  it('valeurs inconnues ou absentes → défaut', () => {
    expect(cleanAvatar({ skin: 'zzz', hair: 'scarf' })).toEqual({ ...AVATAR_DEFAULT, hair: 'scarf', items: {} });
    expect(cleanAvatar(null)).toEqual({ ...AVATAR_DEFAULT, items: {} });
  });

  it('chaque option se dessine dans les 4 vues (profil, face, dos, dessus)', () => {
    const sc = scenes();
    expect(Object.keys(sc).sort()).toEqual(['back', 'front', 'side', 'top']);
    const opts = [
      ...SKINS.map(x => ({ skin: x.id })), ...BODIES.map(x => ({ body: x.id })), ...HAIRS.map(x => ({ hair: x.id })),
      ...TOPS.map(x => ({ top: x.id })), ...BOTTOMS.map(x => ({ bottom: x.id })),
    ];
    for (const o of opts) {
      const a = { ...AVATAR_DEFAULT, ...o };
      for (const [k, s] of Object.entries(sc)) {
        const svg = draw(s, a);
        expect(svg, `${JSON.stringify(o)} ${k}`).toMatch(/<svg/);
        expect(svg).not.toMatch(/NaN/);
      }
    }
  });

  it('les couleurs choisies apparaissent dans le dessin', () => {
    const sc = movementFor('squat').scene;
    const svg = draw(sc, { ...AVATAR_DEFAULT, skin: 's6', topColor: 'lime', bottomColor: 'pink', shoeColor: 'white', hairColor: 'plum' });
    ['#6b4129', '#84cc16', '#db5c9a', '#e5e7eb', '#7e2a5e'].forEach(c => expect(svg).toContain(c));
    expect(svg).not.toContain('#3d7bf0');
  });

  it('legging et manches longues couvrent bras et jambes ; brassière laisse le ventre en peau', () => {
    const sc = movementFor('squat').scene;
    const count = (svg, c) => svg.split(c).length - 1;
    const tee = draw(sc, AVATAR_DEFAULT);
    const len = (svg, c) => svg.split('<').filter(t => t.includes(`fill="${c}"`)).join('').length; // longueur des formes de cette couleur
    const long = draw(sc, { ...AVATAR_DEFAULT, top: 'long', bottom: 'leggings' });
    expect(count(long, '#3d7bf0')).toBeGreaterThan(count(tee, '#3d7bf0'));
    expect(len(long, '#3a4150')).toBeGreaterThan(len(tee, '#3a4150'));
    const bra = draw(sc, { ...AVATAR_DEFAULT, top: 'bra' });
    expect(len(bra, '#3d7bf0')).not.toBe(len(tee, '#3d7bf0'));
  });

  it('Homme / Femme : la tenue de départ suit le personnage, une tenue choisie est gardée', () => {
    expect(changeLook(null, 'body', 'f')).toMatchObject(AVATAR_WOMAN);
    expect(changeLook(AVATAR_WOMAN, 'body', 'm')).toMatchObject(AVATAR_DEFAULT);
    const mine = changeLook(null, 'topColor', 'red');
    expect(changeLook(mine, 'body', 'f')).toMatchObject({ ...AVATAR_DEFAULT, topColor: 'red', body: 'f' });
  });

  it('deux dessins dans la page : chacun a ses propres dégradés', () => {
    const sc = movementFor('squat').scene;
    const f = k => createElement(Figure, { key: k, scene: sc, pose: poseAt(sc.keys, 0.5), avatar: AVATAR_DEFAULT });
    const ids = renderToStaticMarkup(createElement('div', null, f(1), f(2))).match(/id="[^"]+"/g);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('boutique de l’avatar (4.40)', () => {
  it('pièces : de plus en plus par niveau ; solde = gagné − prix des objets achetés', async () => {
    const { coinsForLevel, coinsEarned, coinsLeft, canBuy, itemById, ITEMS } = await import('./shop');
    expect(coinsForLevel(1)).toBe(0);
    expect(coinsForLevel(2)).toBe(14);
    expect(coinsForLevel(10)).toBeGreaterThan(coinsForLevel(5));
    expect(coinsEarned(1)).toBe(30);
    expect(coinsEarned(3)).toBe(30 + 14 + 16);
    expect(coinsLeft(3, ['band_red'])).toBe(60 - 40);
    expect(canBuy(itemById('band_red'), 1, [])).toBe(false);
    expect(canBuy(itemById('socks_white'), 1, [])).toBe(true);
    expect(canBuy(itemById('socks_white'), 50, ['socks_white'])).toBe(false);
    expect(new Set(ITEMS.map(i => i.id)).size).toBe(ITEMS.length);
    expect(ITEMS.length).toBeGreaterThanOrEqual(50);
  });

  it('chaque objet se dessine dans les 4 vues, sans erreur', async () => {
    const { ITEMS } = await import('./shop');
    const sc = scenes();
    for (const it of ITEMS) {
      for (const top of ['tee', 'bra']) {
        const a = { ...AVATAR_DEFAULT, top, bottom: 'leggings', items: { [it.slot]: it.id } };
        for (const [k, s] of Object.entries(sc)) {
          const svg = draw(s, a);
          expect(svg, `${it.id} ${k}`).not.toMatch(/NaN|undefined/);
        }
      }
    }
  });

  it('un objet porté apparaît : couleur, motif, halo', () => {
    const side = movementFor('squat').scene;
    expect(draw(side, { ...AVATAR_DEFAULT, items: { head: 'cap_red' } })).toContain('#c2362b');
    const camo = draw(side, { ...AVATAR_DEFAULT, items: { topPattern: 'top_camo' } });
    expect(camo).toMatch(/<pattern id="r2f-camo-/);
    expect(camo).toContain('url(#r2f-camo-');
    expect(draw(side, { ...AVATAR_DEFAULT, items: { aura: 'aura_gold' } })).toContain('url(#r2f-aura-aura_gold');
    expect(cleanAvatar({ items: { head: 'nope', eyes: 'cap_red', waist: 'belt_neon' } }).items).toEqual({ waist: 'belt_neon' });
  });

  it('numéro du maillot nettoyé (3 caractères max) et logo Road2Fit dans les 4 vues', async () => {
    const { cleanNumber } = await import('./avatar');
    expect(cleanNumber(' 10 ')).toBe('10');
    expect(cleanNumber('ABCD')).toBe('ABC');
    expect(cleanNumber('<b>')).toBe('b');
    expect(cleanNumber(null)).toBe('');
    expect(cleanAvatar({ number: '99' }).number).toBe('99');
    expect(cleanAvatar({})).not.toHaveProperty('number');
    const sc = scenes();
    const num = draw(sc.front, { ...AVATAR_DEFAULT, number: '77', items: { topPattern: 'top_number' } });
    expect(num).toContain('>77<');
    for (const [k, s] of Object.entries(sc)) {
      const svg = draw(s, { ...AVATAR_DEFAULT, items: { topPattern: 'top_logo' } });
      expect(svg, k).not.toMatch(/NaN|scale(0)/);
      if (k !== 'top') expect(svg, k).toContain('data-logo="r2f"');
    }
  });
});
