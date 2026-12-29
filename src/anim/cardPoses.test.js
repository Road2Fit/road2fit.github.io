import { describe, expect, it } from 'vitest';
import { CARD_POSES, cleanPose, poseScene } from './cardPoses';
import { solveFront, solvePose } from './skeleton';

describe('postures de « Ma carte » (4.85)', () => {
  it('10 postures en plus de la posture naturelle, toutes différentes', () => {
    expect(CARD_POSES).toHaveLength(11);
    expect(new Set(CARD_POSES.map(p => JSON.stringify(poseScene(p.id).pose))).size).toBe(11);
  });
  it('une posture inconnue redevient « base »', () => {
    expect(cleanPose('__proto__')).toBe('base');
    expect(cleanPose(undefined)).toBe('base');
    expect(poseScene('x')).toBe(poseScene('base'));
  });
  it('tout le personnage tient dans son cadre', () => {
    CARD_POSES.forEach(({ id }) => {
      const { box: [x, y, w, h], pose, view } = poseScene(id);
      const j = view === 'front' ? solveFront(pose) : null;
      const lean = ((pose.lean || 0) * Math.PI) / 180;
      const turn = ([a, b]) => { const dx = a - pose.c; const dy = b - pose.hipY; return [pose.c + dx * Math.cos(lean) - dy * Math.sin(lean), pose.hipY + dx * Math.sin(lean) + dy * Math.cos(lean)]; };
      const pts = j ? [turn(j.headC), ...[j.L, j.R].flatMap(s => [turn(s.elbow), turn(s.wrist), s.knee, s.ankle])] : Object.values(solvePose(pose)).filter(Boolean);
      pts.forEach(([a, b]) => { expect(a, id).toBeGreaterThan(x + 3); expect(a, id).toBeLessThan(x + w - 3); expect(b, id).toBeGreaterThan(y + 3); expect(b, id).toBeLessThan(y + h - 3); });
    });
  });
});
