import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Figure } from './Figure';
import { ALL_SCENES } from './registry';
import { footAngle, poseAt, solvePose } from './skeleton';

const views = ALL_SCENES.flatMap(e => [{ id: e.id, scene: e.scene }, ...(e.alts || []).map(a => ({ id: `${e.id}#${a.key}`, scene: a.scene }))]);
const sceneOf = id => views.find(v => v.id === id).scene;
const draw = (id, u) => renderToStaticMarkup(createElement(Figure, { scene: sceneOf(id), pose: poseAt(sceneOf(id).keys, u), muscleText: '' }));
const D = 180 / Math.PI;

describe('4.68.1 : pieds, avant / arrière, barre sur le dos (retours de Gabin)', () => {
  it('aucun pied ne se retourne, à chaque image de chaque exercice (les deux jambes)', () => {
    const errs = new Set();
    for (const { id, scene } of views) {
      if (scene.view) continue;
      for (let i = 0; i <= 60; i++) {
        const p = poseAt(scene.keys, i / 60); const j = solvePose(p); const m = scene.supine ? -1 : 1;
        const rel = (k, a, t) => { const x = m * (Math.atan2(t[1] - a[1], t[0] - a[0]) - Math.atan2(a[1] - k[1], a[0] - k[0])) * D; return ((x + 260) % 360 + 360) % 360 - 260; };
        const bad = r => r > -12 || r < -150;
        if (p.toeBend === undefined && bad(rel(j.knee, j.ankle, j.toe))) errs.add(id);
        if (j.farToe && p.farToeBend === undefined && bad(rel(j.farKnee, j.farAnkle, j.farToe))) errs.add(`${id} (jambe arrière)`);
      }
    }
    expect([...errs]).toEqual([]);
  });

  it('relevé de jambes : jambe à l’horizontale, la pointe du pied est au-dessus du talon', () => {
    const j = solvePose(poseAt(sceneOf('hanging_leg_raises').keys, 1));
    expect(j.toe[1]).toBeLessThan(j.ankle[1]);
    expect(footAngle(180, [0, 0], [40, 0])).not.toBeCloseTo(180, 0); // ce pied-là était retourné
  });

  it('de profil, le bras et la jambe du fond sont plus transparents', () => {
    for (const id of ['fp_hammer_curl', 'fp_walking_lunge', 'squat']) expect(draw(id, 0.5).match(/<g opacity="0\.62">/g)).toHaveLength(2);
  });

  it('squat, squat Smith et fentes barre : de face, la barre est dessinée derrière le corps', () => {
    for (const id of ['squat', 'fp_smith_squat', 'fp_barbell_lunge']) expect(sceneOf(`${id}#front`).barBack, id).toBe(true);
    expect(sceneOf('fp_front_squat#front').barBack).toBeFalsy(); // front squat : devant, c'est voulu
  });
});
