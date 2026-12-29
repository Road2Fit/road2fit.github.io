// Personnage en image, pour les dessins à partager (« Ma carte », résumé de séance) : un canvas n'a pas accès aux styles de la page.

/** Dessin SVG → { image, box } ; `edit(copie)` peut le retoucher avant. */
export function svgToImage(svg, edit = null) {
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const box = svg.getAttribute('viewBox').split(' ').map(Number);
  copy.setAttribute('width', String(box[2] * 6)); copy.setAttribute('height', String(box[3] * 6));
  copy.removeAttribute('class');
  if (edit) edit(copy);
  return new Promise(ok => {
    const i = new Image();
    i.onload = () => ok({ image: i, box }); i.onerror = () => ok(null);
    i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  });
}

const FW = 430; const FH = 970; const PAD = 24; const GAP = 46;
export const BODY_W = FW * 2 + GAP + PAD * 2;
export const BODY_H = FH + PAD * 2;

const MUSCLE = '#ff8a5c'; // repère des muscles (anim/svg.js), comme dans styles.css
const musclesIn = svg => [...svg.querySelectorAll('g')].filter(g => [...g.children].some(c => c.getAttribute('stroke') === MUSCLE));
const noMuscle = svg => musclesIn(svg).forEach(g => g.remove());
const onlyMuscle = neon => svg => {
  svg.setAttribute('visibility', 'hidden');
  musclesIn(svg).forEach(g => {
    g.setAttribute('visibility', 'visible');
    [...g.children].forEach(c => {
      if (c.getAttribute('stroke') === MUSCLE) { c.setAttribute('fill', neon); c.setAttribute('stroke', '#f4ffe0'); } else { c.setAttribute('stroke', '#101112'); c.setAttribute('opacity', '0.45'); }
    });
  });
};
const layer = () => { const c = document.createElement('canvas'); c.width = BODY_W; c.height = BODY_H; return c; };

/** Face + dos en noir et blanc, muscles du jour en néon (même rendu que le grand rond de l'accueil). Canvas, ou null si c'est impossible. */
export async function litBody(svgs, { neon, light = 0.8 }) {
  const parts = await Promise.all(svgs.map(s => Promise.all([svgToImage(s, noMuscle), svgToImage(s, onlyMuscle(neon))])));
  if (parts.length !== 2 || parts.some(p => !p[0] || !p[1])) return null;
  const at = i => PAD + i * (FW + GAP);
  const grey = layer(); const g = grey.getContext('2d');
  parts.forEach(([base], i) => g.drawImage(base.image, at(i), PAD, FW, FH));
  const px = g.getImageData(0, 0, BODY_W, BODY_H); const d = px.data;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) * light; d[i] = v; d[i + 1] = v; d[i + 2] = v; }
  g.putImageData(px, 0, 0);
  const out = layer(); const o = out.getContext('2d');
  o.shadowColor = 'rgba(255,255,255,0.55)'; o.shadowBlur = 6; o.drawImage(grey, 0, 0);
  o.shadowColor = neon; o.shadowBlur = 22;
  parts.forEach(([, lit], i) => o.drawImage(lit.image, at(i), PAD, FW, FH));
  return out;
}
