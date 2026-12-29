// 4.78 : la vue principale montre le geste ; le ballon du slam est vraiment lancé ; l'haltère tourne en rotation de l'avant-bras.
import { describe, expect, it } from 'vitest';
import { ALL_SCENES } from './registry';
import { FACES, FACE_FIRST } from './lib/faces';
import { poseAt, solveFront, solvePose } from './skeleton';

const E = id => ALL_SCENES.find(e => e.id === id);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('gestes 4.78', () => {
  it('geste qui s’ouvre, croise ou tourne : jamais de profil en premier, le profil reste en 2e vue', () => {
    for (const id of [...Object.keys(FACES), ...FACE_FIRST, 'x_band_ext_rotation_90', 'x_cable_ext_rotation_90']) {
      expect(['front', 'top'], id).toContain(E(id).scene.view);
      expect(E(id).alts.some(a => !a.scene.view), id).toBe(true);
    }
  });
  it('vues de face : les mains demandées sont atteintes, les deux vues durent pareil', () => {
    for (const [id, { scene }] of Object.entries(FACES)) for (const k of scene.keys) {
      const f = solveFront(k); if (k.hand) expect(dist(f.R.wrist, k.hand), id).toBeLessThan(6);
      if (k.handL) expect(dist(f.L.wrist, k.handL), id).toBeLessThan(6);
      expect(E(id).alts[0].scene.loop, id).toBe(scene.loop);
    }
  });
  it('slam : le ballon quitte les mains, touche le sol, ne saute jamais d’un endroit à l’autre', () => {
    const { keys } = E('ply_mb_slam').scene; let prev = null; let away = 0; let low = 0;
    for (let i = 0; i <= 600; i++) {
      const j = solvePose(poseAt(keys, i / 600)); const b = j.bar;
      if (prev) expect(dist(prev, b), `image ${i}`).toBeLessThan(6);
      expect(b[1]).toBeLessThan(193); away = Math.max(away, dist(b, j.wrist)); low = Math.max(low, b[1]); prev = b;
    }
    expect(away).toBeGreaterThan(20); expect(low).toBeGreaterThan(187);
    expect(dist(solvePose(poseAt(keys, 0)).bar, solvePose(poseAt(keys, 1)).bar)).toBeLessThan(1);
  });
  it('rotation de l’avant-bras : l’avant-bras ne bouge pas, l’haltère fait près d’un demi-tour', () => {
    const { keys } = E('x_pronation').scene; const a = solveFront(poseAt(keys, 0)).R; const b = solveFront(poseAt(keys, 1)).R;
    expect(dist(a.wrist, b.wrist)).toBeLessThan(1);
    expect(Math.abs(a.turn - b.turn)).toBeGreaterThan(150);
  });
});
