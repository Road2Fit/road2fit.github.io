// Affiche de la journée : tout doit tenir, rien ne doit manquer, rien de personnel ne doit sortir.
import { describe, expect, it } from 'vitest';
import { dayCardData, layoutDayCard, setsText, shapesFor } from './dayCard';
import { compareWithPreviousSession } from './progress';

const C = { bg: '#000', panel: '#111', line: '#222', soft: '#999', text: '#fff', accent: '#cf3', key: '#f36', good: '#3d9', gold: '#fb2', font: 'sans-serif', display: '' };
const measure = (s, size) => s.length * size * 0.56;
const quest = (name, o = {}) => ({ id: name, name, category: 'Pectoraux', type: 'strength', unit: 'kg', ...o });
const item = (q, entry, prev) => ({ quest: q, entry: { note: 'NOTE PRIVÉE 82 kg', calories: 40, ...entry }, setsArr: q.type === 'cardio' ? [] : entry.setDetails, comparison: compareWithPreviousSession(q, entry, prev) });
const dayOf = items => ({ date: '2026-12-26', items, totalKcal: 40 * items.length, totalSets: items.reduce((s, x) => s + x.setsArr.length, 0), totalReps: items.reduce((s, x) => s + x.setsArr.reduce((a, b) => a + b, 0), 0) });
const many = n => dayOf(Array.from({ length: n }, (_, i) => item(quest(`Exercice Très Long Numéro ${i + 1} (Barre)`), { setDetails: [10, 10, 9, 8], value: 62.5 }, { setDetails: [10, 10, 9, 8], value: 60 })));
const words = card => card.shapes.filter(s => s.t === 'text');

describe('textes', () => {
  it('séries, charges et progrès en quelques lettres', () => {
    expect(setsText([10, 10, 10])).toBe('3\u00a0×\u00a010');
    expect(setsText([8, 8, 6])).toBe('8-8-6');
    expect(setsText([20, 20], true)).toBe('2\u00a0×\u00a020\u00a0s');
    const d = dayCardData(many(1));
    expect(d.blocks[0].rows[0]).toMatchObject({ result: '10-10-9-8 · 62,5 kg', gain: '+2,5 kg' });
    expect(d.stats.map(s => s[1])).toEqual(['kcal', 'séries', 'kg soulevés', 'répétitions']);
    expect(d.wins).toBe('1 progrès');
  });

  it('circuit : dans l’ordre dit, une valeur par tour ; le cardio à part', () => {
    const c = pos => ({ circuit: { id: 'c1', rounds: 5, min: 25, pos } });
    const reps = (n, r, pos, o) => item(quest(n, { unit: 'reps', ...o }), { setDetails: Array(5).fill(r), value: r, assistanceKg: 0, ...c(pos) });
    const run = item(quest('Course', { type: 'cardio', unit: 'km', category: 'Course & Cardio', cardioMode: 'run' }), { value: 6.2, durationMin: 75, elevationM: 80 });
    const d = dayCardData(dayOf([reps('Tractions', 5, 1), reps('Pompes', 10, 0), reps('Suspension à la Barre (en secondes)', 15, 2, { timed: true }), run]));
    expect(d.blocks.map(b => b.title)).toEqual(['Circuit · 5\u00a0tours · 25\u00a0min', 'Cardio et sport']);
    expect(d.blocks[0].rows.map(r => [r.name, r.result])).toEqual([['Pompes', '10\u00a0reps'], ['Tractions', '5\u00a0reps'], ['Suspension à la Barre', '15\u00a0s']]);
    expect(d.blocks[1].rows[0].result).toBe('6,2\u00a0km · 1\u00a0h\u00a015\u00a0min'.replace('\u00a0min', '') + ' · 80\u00a0m D+');
    expect(d.main).toContain('Cœur');
  });

  it('ni note ni poids du corps sur l’affiche', () => {
    expect(JSON.stringify(dayCardData(many(3)))).not.toMatch(/PRIV|82/);
  });
});

describe('mise en page', () => {
  it('de 1 à 30 exercices, sur petit et grand écran : tous présents, dans le cadre, sans se chevaucher', () => {
    const modes = new Set();
    for (const H of [1300, 1600, 1780, 2050]) for (const n of [1, 2, 4, 6, 8, 10, 12, 14, 17, 20, 25, 30]) {
      const card = layoutDayCard(dayCardData(many(n)), { H, C, maps: [], measure, name: n % 2 ? 'Alexandrine-Joséphine' : '' });
      modes.add(card.mode);
      const t = words(card);
      const names = t.filter(s => /^Exercice/.test(s.s));
      expect(names).toHaveLength(n);
      if (n <= 14 && H >= 1600) expect(card.H).toBeLessThanOrEqual(H + 1);
      const boxes = t.map(s => { const w = measure(s.s, s.size); const x = s.a === 'end' ? s.x - w : s.a === 'middle' ? s.x - w / 2 : s.x; return { s: s.s, x0: x, x1: x + w, y0: s.y - s.size * 0.7, y1: s.y }; });
      boxes.forEach(b => { expect(b.x0, `${n}/${H} ${b.s}`).toBeGreaterThanOrEqual(12); expect(b.x1, `${n}/${H} ${b.s}`).toBeLessThanOrEqual(988); expect(b.y1).toBeLessThanOrEqual(card.H); });
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => { expect(a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.y0 < b.y1 - 1 && b.y0 < a.y1 - 1, `${n}/${H} « ${a.s} » sur « ${b.s} »`).toBe(false); }));
    }
    expect([...modes].sort()).toEqual(['big', 'cols', 'one']);
  });
});

describe('logos', () => {
  it('le logo du nom seul en haut, l’icône seule en bas', () => {
    [1, 6, 14].forEach(n => {
      const card = layoutDayCard(dayCardData(many(n)), { H: 1700, C, maps: [], measure });
      const logos = card.shapes.filter(s => s.t === 'image');
      expect(logos.map(s => s.src)).toEqual(['name', 'body', 'icon']);
      const [name, , icon] = logos;
      expect(name.x + name.w).toBeLessThan(560); expect(name.y + name.h).toBeLessThan(168);
      expect(icon.y + icon.h).toBeLessThanOrEqual(card.H);
      card.shapes.filter(s => s.t === 'text').forEach(s => expect(s.y).toBeLessThanOrEqual(icon.y));
    });
  });
});

describe('le rond (4.94)', () => {
  const lay = (d, o) => layoutDayCard(dayCardData(d), { H: 2000, C, maps: [{ Pectoraux: [[1, 1, 1, 1]] }], measure, ...o });
  it('le prénom et la date en haut ; sans prénom, la date seule', () => {
    expect(words(lay(many(11), { name: 'Léa' })).map(s => s.s)).toEqual(expect.arrayContaining(['Léa', 'Samedi 26 décembre']));
    expect(words(lay(many(11))).map(s => s.s)).toEqual(expect.arrayContaining(['Samedi', '26 décembre']));
  });
  it('le personnage allumé, ou la silhouette simple s’il n’a pas pu être dessiné, jamais les deux', () => {
    const card = lay(many(6));
    const kinds = body => { const s = shapesFor(card, body); return [s.some(x => x.src === 'body'), s.some(x => x.t === 'ellipse')]; };
    expect(kinds({})).toEqual([true, false]);
    expect(kinds(null)).toEqual([false, true]);
  });
  it('la charge en grand, les séries à côté', () => {
    expect(dayCardData(many(1)).blocks[0].rows[0]).toMatchObject({ main: '62,5 kg', sub: '10-10-9-8' });
  });
});
