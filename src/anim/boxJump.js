// Box jump (4.68) : trajectoires image par image de la démo validée par Gabin (élan des bras vers l'arrière, puis vers l'avant
// et le haut ; poussée sur la pointe ; vol parabolique ; réception accroupie ; on se redresse ; on redescend un pied après l'autre).
import { track } from './flow';
import { G, wood } from './kit';

const TO = 1.32; const LA = 1.82; const F = 0; const BH = 111; const B0 = 34; const B1 = 212; const EPS = 1e-3; const DUR = 5.2;
const GR = 1190; const Y0 = -236; const Y1 = -262; const V0 = (Y1 - Y0 - 0.5 * GR * 0.25) / 0.5; const V1 = V0 + GR * 0.5;
// [seconde, valeur, pente] ; longueurs : 222 unités = 1 mètre, sol = 0, vers le haut = négatif
const K = {
  px: [[0, 6], [0.4, 6], [1.0, -26], [TO, 26, 260], [LA, 158, 170], [2.05, 172], [2.75, 189], [3.05, 189], [3.45, 128], [3.72, 92], [4.05, 58], [4.45, 22], [4.8, 6], [DUR, 6]],
  py: [[0, -213], [0.4, -213], [1.0, -138], [1.08, -138], [TO, Y0, V0], [LA, Y1, V1], [2.04, -226], [2.75, -213 - BH], [3.05, -213 - BH], [3.42, -262], [3.72, -207], [4.05, -209], [4.45, -210], [4.8, -213], [DUR, -213]],
  lean: [[0, 2], [0.4, 2], [1.0, 44], [1.08, 43], [TO, 8], [1.55, 16], [LA, 30], [2.04, 40], [2.75, 2], [3.05, 2], [3.42, 20], [3.75, 12], [4.2, 5], [4.8, 2], [DUR, 2]],
  head: [[0, 2], [0.4, 4], [1.0, 8], [TO, -4], [1.55, 14], [LA, 16], [2.04, 14], [2.75, 2], [3.1, 14], [3.6, 24], [4.2, 14], [4.8, 2], [DUR, 2]],
  arm: [[0, 3], [0.4, 3], [0.55, 14], [1.0, -62], [1.08, -62], [TO, 118], [1.5, 122], [LA, 82], [2.06, 58], [2.75, 3], [3.05, 3], [3.4, 28], [3.75, 12], [4.1, -8], [4.5, 9], [4.8, 3], [DUR, 3]],
  elb: [[0, 14], [0.4, 14], [1.0, 18], [1.1, 26], [TO, 48], [1.55, 62], [LA, 52], [2.1, 62], [2.75, 14], [3.05, 14], [3.4, 40], [3.8, 28], [4.8, 14], [DUR, 14]],
  walk: [[0, 0], [3.2, 0], [3.5, 14], [4.4, 14], [4.7, 0], [DUR, 0]],
  nx: [[0, B0], [TO, B0], [1.45, 52], [1.62, 134], [LA, B1], [3.08, B1], [3.2, 172], [3.34, 98], [3.5, 90], [3.7, 88], [4.4, 88], [4.6, 58], [4.75, B0], [DUR, B0]],
  ny: [[0, F], [TO, F, 0], [1.45, -96], [1.6, -154], [1.7, -146], [LA, F - BH], [LA + EPS, F - BH, 0], [3.08, F - BH, 0], [3.2, F - BH - 17], [3.33, F - BH - 12], [3.46, -78], [3.7, F], [4.4, F, 0], [4.57, -10], [4.75, F], [DUR, F]],
  np: [[0, 0], [1.1, 0], [1.2, 14], [TO, 62], [1.48, 42], [1.66, 2], [LA, 9], [1.92, 0], [3.0, 0], [3.12, 26], [3.4, 20], [3.68, 34], [3.86, 0], [4.32, 0], [4.42, 26], [4.6, 14], [4.78, 0], [DUR, 0]],
  fx: [[0, B0], [TO, B0], [1.45, 50], [1.62, 130], [LA, B1], [3.66, B1], [3.8, 168], [3.93, 98], [4.05, 72], [4.26, B0], [DUR, B0]],
  fy: [[0, F], [TO, F, 0], [1.45, -90], [1.6, -150], [1.7, -143], [LA, F - BH], [LA + EPS, F - BH, 0], [3.66, F - BH, 0], [3.78, F - BH - 17], [3.92, F - BH - 12], [4.05, -70], [4.26, F], [DUR, F]],
  fp: [[0, 0], [1.1, 0], [1.2, 14], [TO, 62], [1.48, 44], [1.66, 4], [LA, 9], [1.92, 0], [3.4, 0], [3.66, 30], [3.86, 24], [4.22, 30], [4.4, 0], [DUR, 0]],
};
const U = 0.42; const X0 = 118; const BX = 122;
const px = (x, y) => [X0 + x * U, G + y * U];
const rad = d => (d * Math.PI) / 180;
// la boule du pied est posée ; la cheville s'en déduit d'après l'inclinaison du pied
const ankle = (x, y, p) => px(x - (28.5 * Math.cos(rad(p)) - 14.3 * Math.sin(rad(p))), y - (28.5 * Math.sin(rad(p)) + 14.3 * Math.cos(rad(p))));
const bendOf = (x, y, p) => (y > -4 || (Math.abs(y + BH) < 3 && x > BX) ? Math.max(0, Math.min(62, p)) : Math.max(0, Math.min(20, p * 0.3)));

export function boxJump() {
  const N = 130; const keys = [];
  for (let i = 0; i <= N; i++) {
    const t = (DUR * i) / N; const g = k => track(K[k], t);
    const py = t >= TO && t <= LA ? Y0 + V0 * (t - TO) + 0.5 * GR * (t - TO) ** 2 : g('py');
    const a = g('arm'); const e = g('elb'); const w = g('walk');
    keys.push({
      raw: true, hip: px(g('px'), py), torso: -90 + g('lean'), look: g('head') - 2, arm: [90 - a, 90 - a - e], farArm: [85 - a + w, 81 - a - e + w],
      foot: ankle(g('nx'), g('ny'), g('np')), footBend: -1, toe: g('np'), toeBend: bendOf(g('nx'), g('ny'), g('np')),
      farFoot: ankle(g('fx'), g('fy'), g('fp')), farToe: g('fp'), farToeBend: bendOf(g('fx'), g('fy'), g('fp')),
    });
  }
  keys.linear = true;
  return { keys, trace: 'hip', loop: 'cycle', equip: [wood(X0 + BX * U, G - BH * U, 54, BH * U)], follow: [] };
}
