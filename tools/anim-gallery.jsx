// Outil de développement : affiche, pour chaque scène, les images de départ et de fin (npm run dev → /tools/anim-gallery.html?q=texte&from=0&n=24).
import { createRoot } from 'react-dom/client';
import { Figure } from '../src/anim/Figure';
import { poseAt } from '../src/anim/skeleton';
import { ALL_SCENES } from '../src/anim/registry';
import { movementFor } from '../src/anim/resolve';
import { Art, ART_NAMES } from '../src/components/Art';
import '../src/styles.css';

const params = new URLSearchParams(location.search);
const q = (params.get('q') || '').toLowerCase();
const from = Number(params.get('from') || 0);
const n = Number(params.get('n') || 12);
const flat = ALL_SCENES.flatMap(s => [s, ...(s.alts || []).map(a => ({ id: s.id + '#' + a.key, name: s.name + ' — ' + a.label, scene: a.scene }))]);
const ids = (params.get('ids') || '').split(',').filter(Boolean); // ?ids=a,b&steps=7 : tout le geste, étape par étape
const steps = Math.max(2, Number(params.get('steps')) || 3);
const list = ids.length ? flat.filter(s => ids.includes(s.id.split('#')[0])) : flat.filter(s => !q || (s.id + ' ' + s.name).toLowerCase().includes(q)).slice(from, from + n);

function App() {
  return (
    <div style={{ padding: 4, display: "grid", gap: 4, gridTemplateColumns: `repeat(${params.get("cols") || 3}, 1fr)` }} className="text-slate-200">
      {list.map(s => (
        <div key={s.id} className="border border-slate-700 rounded p-1">
          <p className="text-[9px] font-bold truncate">{s.id} · {s.name}</p>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${steps}, 1fr)`, gap: 2 }}>
            {Array.from({ length: steps }, (_, k) => <Figure key={k} scene={s.scene} pose={poseAt(s.scene.keys, k / (steps - 1))} muscleText={(movementFor(s.id.split('#')[0]) || { info: {} }).info?.m || ''} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
// ?art=1 : planche de toutes les icônes de l'appli
const ArtSheet = () => (
  <div style={{ padding: 8, display: 'grid', gap: 6, gridTemplateColumns: 'repeat(10, 1fr)' }} className="text-slate-300 text-xs text-center">
    {ART_NAMES.map(n => <div key={n}><Art name={n} size={60} bare /><div>{n}</div><Art name={n} size={18} bare /></div>)}
  </div>
);
createRoot(document.getElementById('root')).render(params.get('art') ? <ArtSheet /> : <App />);
