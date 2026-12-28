// 4.77 (signalé par Gabin) : gestes qui étaient faux.
import { describe, expect, it } from 'vitest';
import { ALL_SCENES } from './registry';
import { poseAt, solveFront, solvePose } from './skeleton';

const scene = id => ALL_SCENES.find(s => s.id === id);
const steps = Array.from({ length: 41 }, (_, i) => i / 40);

describe('gestes corrigés en 4.77', () => {
  it('bûcheron : de la poulie haute à l’extérieur de la cuisse opposée, le buste tourne', () => {
    const k = scene('fp_woodchop').scene.keys;
    const [a, b] = [poseAt(k, 0), poseAt(k, 1)].map(p => ({ p, f: solveFront(p) }));
    expect(a.f.R.wrist[0]).toBeGreaterThan(a.f.R.hip[0] + 10);
    expect(a.f.R.wrist[1]).toBeLessThan(a.f.headC[1] + 5);
    expect(b.f.R.wrist[0]).toBeLessThan(b.f.L.hip[0] - 10);
    expect(b.f.R.wrist[1]).toBeGreaterThan(110);
    expect(a.p.twist - b.p.twist).toBeGreaterThan(90);
    for (const u of steps) { const f = solveFront(poseAt(k, u)); expect(Math.hypot(f.R.wrist[0] - f.L.wrist[0], f.R.wrist[1] - f.L.wrist[1])).toBeLessThan(12); }
  });
  it('lancer au-dessus de la tête : armé derrière la tête, ballon jamais téléporté', () => {
    const k = scene('ply_x_ball_overhead').scene.keys;
    const J = steps.concat(steps.map(u => u + 0.0125)).sort((x, y) => x - y).filter(u => u <= 1).map(u => solvePose(poseAt(k, u)));
    expect(Math.min(...J.map(j => j.bar[0] - j.headC[0]))).toBeLessThan(-8);
    J.slice(1).forEach((j, i) => expect(Math.hypot(j.bar[0] - J[i].bar[0], j.bar[1] - J[i].bar[1])).toBeLessThan(75));
    expect(Math.hypot(J[0].bar[0] - J.at(-1).bar[0], J[0].bar[1] - J.at(-1).bar[1])).toBeLessThan(1);
    J.forEach(j => expect(j.bar[1]).toBeLessThanOrEqual(191));
  });
  it.each(['x_band_ext_rotation_90', 'x_cable_ext_rotation_90', 'x_band_int_rotation_90'])('%s : coude levé et immobile, seul l’avant-bras tourne', id => {
    const F = steps.map(u => solveFront(poseAt(scene(id).scene.keys, u)).R);
    F.forEach(r => { expect(Math.abs(r.elbow[1] - r.shoulder[1])).toBeLessThan(3); expect(Math.hypot(r.elbow[0] - F[0].elbow[0], r.elbow[1] - F[0].elbow[1])).toBeLessThan(0.5); });
    const up = id.includes('int') ? F[0] : F.at(-1);
    expect(up.wrist[1]).toBeLessThan(up.elbow[1] - 22);
  });
});
