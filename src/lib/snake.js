/** Route en lacets : `n` étapes, `per` par rangée, une rangée sur deux repart en sens inverse. Fonction pure.
 *  Rend { pts: [{x, y, len}], d, H, total } (len = distance depuis le départ, pour allumer la route jusque-là). */
export function snakeRoad(n, { per = 7, W = 336, x0 = 36, y0 = 40, dy = 64 } = {}) {
  const dx = (W - 2 * x0) / (per - 1);
  const r = dy / 2;
  const row = (per - 1) * dx;
  const bend = Math.PI * r;
  const pts = Array.from({ length: n }, (_, i) => {
    const k = Math.floor(i / per); const c = i % per;
    return { x: x0 + (k % 2 ? per - 1 - c : c) * dx, y: y0 + k * dy, len: k * (row + bend) + c * dx };
  });
  const last = pts[n - 1];
  const rows = Math.floor((n - 1) / per) + 1;
  let d = `M${x0} ${y0}`;
  for (let k = 0; k < rows; k++) {
    const end = k === rows - 1 ? last.x : k % 2 ? x0 : W - x0;
    d += `H${end}`;
    if (k < rows - 1) d += `A${r} ${r} 0 0 ${k % 2 ? 0 : 1} ${end} ${y0 + (k + 1) * dy}`;
  }
  return { pts, d, H: y0 * 2 + (rows - 1) * dy, total: last.len };
}
