// Génère src/data/proMuscles.generated.js : portions musculaires (mode « Pro », 4.66) de chaque exercice du catalogue,
// d'après sa famille de mouvement (src/anim/info.js) et src/data/proByFamily.js. À relancer si on ajoute un exercice :
//   npx vite-node tools/make-pro-muscles.mjs
import fs from 'node:fs';
import { EXERCISE_CATALOG } from '../src/data/catalog.js';
import { INFO_FAMILY } from '../src/anim/info.js';
import { PRO_BY_FAMILY } from '../src/data/proByFamily.js';

const out = {};
for (const c of EXERCISE_CATALOG) {
  const fam = INFO_FAMILY[c.id] || (c.like && INFO_FAMILY[c.like]);
  if (fam && PRO_BY_FAMILY[fam]) out[c.id] = PRO_BY_FAMILY[fam];
}
const NL = String.fromCharCode(10);
const text = ['// FICHIER GÉNÉRÉ par tools/make-pro-muscles.mjs : ne pas modifier à la main.', '// catalogId → { portion : 1 (principal) | 0.5 (secondaire) }',
  'export const PRO_BY_CATALOG_ID = {', ...Object.keys(out).sort().map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(out[k]) + ','), '};', ''].join(NL);
fs.writeFileSync(new URL('../src/data/proMuscles.generated.js', import.meta.url), text);
console.log(Object.keys(out).length + ' exercices avec leurs portions');
