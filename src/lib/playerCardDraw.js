// Dessin de la carte : une seule fonction, pour l'écran ET pour l'image partagée (donc toujours identiques).
import { NAME_RATIO } from './brand';

export const CARD_W = 640;
export const CARD_H = 1036;

const round = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

/** `data` = { level, rank, name, scores } ; `C` = couleurs du thème (readColors) ; `body` = { image, box } du personnage (ou null). JAMAIS le poids. `brand` = images des deux logos (ou null). */
export function drawPlayerCard(g, data, C, body, k = 1, brand = null) {
  const disp = C.display ? `${C.display}, ${C.font}` : C.font;
  const big = size => `${C.display ? 400 : 900} ${size}px ${disp}`;
  const fit = (s, size, max) => { let z = size; g.font = big(z); while (z > 24 && g.measureText(s).width > max) { z -= 2; g.font = big(z); } };
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = C.bg; g.fillRect(0, 0, CARD_W, CARD_H);
  g.save();
  g.shadowColor = C.accent; g.shadowBlur = 34 * k;
  g.strokeStyle = C.accent; g.lineWidth = 7;
  round(g, 24, 24, CARD_W - 48, CARD_H - 48, 44); g.stroke();
  g.restore();
  g.save();
  round(g, 28, 28, CARD_W - 56, CARD_H - 56, 40); g.clip();
  g.fillStyle = '#111111'; g.fillRect(0, 0, CARD_W, CARD_H);
  g.globalAlpha = 0.2;
  const halo = g.createLinearGradient(0, 0, 360, 560);
  halo.addColorStop(0, C.accent); halo.addColorStop(1, '#111111');
  g.fillStyle = halo; g.fillRect(0, 0, CARD_W, CARD_H);
  g.globalAlpha = 1;
  if (body) { // les pieds restent à la même hauteur, au-dessus de « MA CARTE ROAD2FIT » ; une posture large est un peu réduite pour tenir dans la carte
    const z = Math.min(585 / 194, 384 / body.box[2]); const w = body.box[2] * z; const h = body.box[3] * z;
    g.drawImage(body.image, Math.min(424, 608 - w / 2) - w / 2, 638 - h, w, h);
  }
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = C.accent; g.font = big(170); g.fillText(String(data.level), 62, 196);
  g.fillStyle = C.key; fit(data.rank, 52, 230); g.fillText(data.rank, 64, 254);
  g.fillStyle = C.key; g.font = `800 25px ${C.font}`; g.fillText('MA CARTE ROAD2FIT', 64, 660);
  g.fillStyle = '#ffffff'; fit(data.name, 72, 240); g.fillText(data.name, 64, 728);
  data.scores.forEach((s, i) => {
    const x = i % 2 ? 344 : 64; const y = 806 + Math.floor(i / 2) * 60;
    g.textAlign = 'left'; g.fillStyle = '#dddddd'; g.font = `600 28px ${C.font}`; g.fillText(s.label, x, y);
    g.textAlign = 'right'; g.fillStyle = C.accent; g.font = big(50); g.fillText(s.value === null ? '–' : String(s.value), x + 232, y + 4);
  });
  // un seul logo par endroit (côte à côte, c'était trop chargé) : l'icône en écusson sous le rang, le nom seul en bas
  g.globalAlpha = 0.35; g.fillStyle = C.accent; g.fillRect(64, 902, CARD_W - 128, 2); g.globalAlpha = 1;
  if (brand) {
    const h = 100; const w = h * NAME_RATIO;
    g.drawImage(brand.icon, 60, 288, 112, 112); g.drawImage(brand.name, (CARD_W - w) / 2, 957 - h / 2, w, h);
  } else { g.textAlign = 'center'; g.fillStyle = C.accent; g.font = big(50); g.fillText('ROAD2FIT', CARD_W / 2, 974); }
  g.restore();
}
