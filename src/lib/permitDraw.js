// Dessin du permis : une seule fonction, pour l'écran ET pour l'image partagée (donc toujours identiques).
export const PERMIT_W = 640;
export const PERMIT_H = 940;

const round = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

/** `data` = { level, rank, name, scores } ; `C` = couleurs du thème (readColors) ; `body` = image du personnage (ou null). JAMAIS le poids. */
export function drawPermit(g, data, C, body, k = 1) {
  const disp = C.display ? `${C.display}, ${C.font}` : C.font;
  const big = size => `${C.display ? 400 : 900} ${size}px ${disp}`;
  const fit = (s, size, max) => { let z = size; g.font = big(z); while (z > 24 && g.measureText(s).width > max) { z -= 2; g.font = big(z); } };
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = C.bg; g.fillRect(0, 0, PERMIT_W, PERMIT_H);
  g.save();
  g.shadowColor = C.accent; g.shadowBlur = 34 * k;
  g.strokeStyle = C.accent; g.lineWidth = 7;
  round(g, 24, 24, PERMIT_W - 48, PERMIT_H - 48, 44); g.stroke();
  g.restore();
  g.save();
  round(g, 28, 28, PERMIT_W - 56, PERMIT_H - 56, 40); g.clip();
  g.fillStyle = '#111111'; g.fillRect(0, 0, PERMIT_W, PERMIT_H);
  g.globalAlpha = 0.2;
  const halo = g.createLinearGradient(0, 0, 360, 560);
  halo.addColorStop(0, C.accent); halo.addColorStop(1, '#111111');
  g.fillStyle = halo; g.fillRect(0, 0, PERMIT_W, PERMIT_H);
  g.globalAlpha = 1;
  // la route, sous les pieds du personnage
  const cx = 410;
  g.fillStyle = '#1f1f1f';
  g.beginPath(); g.moveTo(cx - 46, 420); g.lineTo(cx + 46, 420); g.lineTo(cx + 250, 960); g.lineTo(cx - 250, 960); g.fill();
  g.strokeStyle = C.accent; g.lineWidth = 6;
  g.beginPath(); g.moveTo(cx - 46, 420); g.lineTo(cx - 250, 960); g.moveTo(cx + 46, 420); g.lineTo(cx + 250, 960); g.stroke();
  if (body) { const h = 640; const w = (h * body.width) / body.height; g.drawImage(body, cx - w / 2, 62, w, h); }
  const shade = g.createLinearGradient(0, 560, 0, 690);
  shade.addColorStop(0, 'rgba(13,13,13,0)'); shade.addColorStop(1, 'rgba(13,13,13,1)');
  g.fillStyle = shade; g.fillRect(0, 560, PERMIT_W, 400);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = C.accent; g.font = big(170); g.fillText(String(data.level), 62, 196);
  g.fillStyle = C.key; fit(data.rank, 52, 230); g.fillText(data.rank, 64, 254);
  g.fillStyle = C.key; g.font = `800 25px ${C.font}`; g.fillText('PERMIS ROAD2FIT', 64, 676);
  g.fillStyle = '#ffffff'; fit(data.name, 72, 500); g.fillText(data.name, 64, 744);
  data.scores.forEach((s, i) => {
    const x = i % 2 ? 344 : 64; const y = 806 + Math.floor(i / 2) * 60;
    g.textAlign = 'left'; g.fillStyle = '#dddddd'; g.font = `600 28px ${C.font}`; g.fillText(s.label, x, y);
    g.textAlign = 'right'; g.fillStyle = C.accent; g.font = big(50); g.fillText(s.value === null ? '–' : String(s.value), x + 232, y + 4);
  });
  g.restore();
}
