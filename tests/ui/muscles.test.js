// Suivi des muscles : mode simplifié (5 grands groupes) / optimisé (14 muscles), dans les options et dans l'assistant d'accueil.
import { afterEach, describe, expect, it } from 'vitest';
import { DEMO_STATE } from './demo';
import { advance, clickEl, clickText, launch, pageText, setInput } from './harness';

const open = [];
afterEach(() => { while (open.length) open.pop().close(); });
const TIMEOUT = 120000;
const NEUTRAL = { __classic: '1' };
const saved = h => JSON.parse(h.w.localStorage.getItem('rondoudou_save_v1'));
const byTest = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const next = async h => { await clickEl(h, byTest(h, 'ob-next')); if (byTest(h, 'ob-avatar')) await clickEl(h, byTest(h, 'ob-next')); }; // l'étape avatar (4.44) est passée
const fill = async (h, id, v) => setInput(h, h.doc.getElementById(id), v);

describe('suivi des muscles : deux modes', () => {
  it('dans les options : bascule simplifié ⇄ optimisé, les filtres d’exercices suivent', async () => {
    const h = await launch({ storage: { ...NEUTRAL, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true }) } });
    open.push(h);
    await advance(h, 300);
    await clickText(h, 'Exercices');
    await advance(h, 300);
    expect(pageText(h)).not.toContain('Triceps');
    const more = h.doc.querySelector('button[aria-label="Réglages et données"]');
    await clickEl(h, more);
    expect(byTest(h, 'muscle-mode-simple').getAttribute('aria-pressed')).toBe('true');
    await clickEl(h, byTest(h, 'muscle-mode-optimized'));
    await advance(h, 400);
    expect(saved(h).muscleMode).toBe('optimized');
    expect(byTest(h, 'muscle-mode-optimized').getAttribute('aria-pressed')).toBe('true');
    // on referme le menu : les filtres de l'onglet sont maintenant les muscles précis
    const close = h.doc.querySelector('button[aria-label="Fermer"]');
    if (close) await clickEl(h, close);
    await advance(h, 300);
    await clickEl(h, h.doc.querySelector('[data-testid="profile-button"]'));
    const t = pageText(h);
    for (const m of ['Biceps', 'Triceps', 'Quadriceps']) expect(t, m).toContain(m);
    await clickEl(h, h.doc.querySelector('[data-testid="profile-sheet"] button[aria-label="Fermer"]'));
    // retour au mode simple
    await clickEl(h, h.doc.querySelector('button[aria-label="Réglages et données"]'));
    await clickEl(h, byTest(h, 'muscle-mode-simple'));
    await advance(h, 400);
    expect(saved(h).muscleMode).toBe('simple');
    expect(h.errors).toEqual([]);
  }, TIMEOUT);

  it('assistant d’accueil : étape « Ton avatar » (4.44), choix enregistré', async () => {
    const h = await launch({ empty: true, storage: NEUTRAL });
    open.push(h);
    await advance(h, 300);
    await fill(h, 'ob-name', 'Léa');
    const raw = () => clickEl(h, byTest(h, 'ob-next'));
    await raw();
    await fill(h, 'ob-age', '28'); await fill(h, 'ob-h', '168'); await fill(h, 'ob-w', '64'); await fill(h, 'ob-t', '60');
    for (let i = 0; i < 8 && !byTest(h, 'ob-avatar'); i++) await raw();
    expect(byTest(h, 'ob-avatar')).toBeTruthy();
    expect(byTest(h, 'avatar-preview').querySelectorAll('svg').length).toBeGreaterThan(0);
    await clickEl(h, byTest(h, 'avatar-hair-curly'));
    await clickEl(h, byTest(h, 'avatar-topColor-lime'));
    expect(byTest(h, 'avatar-hair-curly').getAttribute('aria-pressed')).toBe('true');
    for (let i = 0; i < 4 && !byTest(h, 'ob-finish'); i++) await clickEl(h, byTest(h, 'ob-next'));
    expect(byTest(h, 'ob-done').textContent).toContain('Avatar : personnalisé');
    await clickEl(h, byTest(h, 'ob-finish'));
    await advance(h, 400);
    expect(saved(h).avatar).toMatchObject({ hair: 'curly', topColor: 'lime' });
    expect(h.errors).toEqual([]);
  }, TIMEOUT);

  it('dans l’assistant d’accueil : choix du mode, enregistré sur le compte', async () => {
    const h = await launch({ empty: true, storage: NEUTRAL });
    open.push(h);
    await advance(h, 300);
    await fill(h, 'ob-name', 'Léa');
    await clickEl(h, byTest(h, 'level-advanced'));
    await next(h);
    await fill(h, 'ob-age', '28'); await fill(h, 'ob-h', '168'); await fill(h, 'ob-w', '64'); await fill(h, 'ob-t', '60');
    await next(h);
    expect(byTest(h, 'muscle-mode-choice')).toBeTruthy();
    await clickEl(h, byTest(h, 'goal-force'));
    await clickEl(h, byTest(h, 'mode-optimized'));
    await next(h);
    await next(h);
    await clickEl(h, byTest(h, 'ex-barbell_curl'));
    await clickEl(h, byTest(h, 'ex-squat'));
    await next(h);
    await next(h); // sport : aucun
    await next(h); // sauvegarde : plus tard
    await clickEl(h, byTest(h, 'ob-finish'));
    await advance(h, 400);
    const s = saved(h);
    expect(s.muscleMode).toBe('optimized');
    expect(s.quests.length).toBe(2);
    expect(h.errors).toEqual([]);
  }, TIMEOUT);

  it('par défaut, l’assistant garde le mode simplifié', async () => {
    const h = await launch({ empty: true, storage: NEUTRAL });
    open.push(h);
    await advance(h, 300);
    await fill(h, 'ob-name', 'Max');
    await next(h);
    await fill(h, 'ob-w', '75');
    for (let i = 0; i < 8 && !byTest(h, 'ob-finish'); i++) await next(h);
    await clickEl(h, byTest(h, 'ob-finish'));
    await advance(h, 400);
    expect(saved(h).muscleMode).toBe('simple');
  }, TIMEOUT);
});

describe('bilan du coach en mode optimisé', () => {
  it('silhouette, cibles par muscle et études derrière les repères', async () => {
    const h = await launch({ storage: { ...NEUTRAL, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, muscleMode: 'optimized' }) } });
    open.push(h);
    await advance(h, 400);
    await clickEl(h, h.doc.querySelector('[data-tab="coach"]'));
    await advance(h, 1000);
    await clickEl(h, h.doc.querySelector('[data-testid="coach-page-equilibre"]'));
    expect(pageText(h)).toContain('Équilibre des groupes musculaires');
    expect(byTest(h, 'toggle-sources')).toBeNull(); // replié : le schéma seul
    await clickEl(h, byTest(h, 'balance-details'));
    await clickEl(h, byTest(h, 'toggle-sources'));
    expect(byTest(h, 'sources-list').textContent).toContain('Schoenfeld 2017');
    expect(byTest(h, 'sources-list').textContent).toContain('estimations prudentes');
    expect(h.errors).toEqual([]);
  }, TIMEOUT);

  it('en mode simplifié aussi : silhouette colorée par grand groupe (les bras prennent la couleur de « Épaules & Bras »)', async () => {
    const h = await launch({ storage: { ...NEUTRAL, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true }) } });
    open.push(h);
    await advance(h, 400);
    await clickEl(h, h.doc.querySelector('[data-tab="coach"]'));
    await advance(h, 1000);
    await clickEl(h, h.doc.querySelector('[data-testid="coach-page-equilibre"]'));
    await clickEl(h, byTest(h, 'balance-details'));
    const map = byTest(h, 'muscle-map');
    expect(map).toBeTruthy();
    const titles = [...map.querySelectorAll('ellipse title')].map(t => t.textContent);
    expect(titles.some(t => t.startsWith('Épaules & Bras'))).toBe(true);
    expect(titles.some(t => t.startsWith('Biceps'))).toBe(false);
    const fill = name => [...map.querySelectorAll('ellipse')].find(e => e.querySelector('title').textContent.startsWith(name)).getAttribute('fill');
    const colors = new Set([...map.querySelectorAll('ellipse')].filter(e => e.querySelector('title').textContent.startsWith('Jambes')).map(e => e.getAttribute('fill')));
    expect(colors.size).toBe(1); // quadriceps, ischios, fessiers, mollets : une seule couleur, celle des jambes
    expect(fill('Jambes')).toBeTruthy();
    expect(h.errors).toEqual([]);
  }, TIMEOUT);
});

describe('mini silhouette en haut de page', () => {
  it('dans le profil (toucher l’icône en haut à gauche), dans les deux modes', async () => {
    const opt = await launch({ storage: { ...NEUTRAL, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, muscleMode: 'optimized' }) } });
    open.push(opt);
    await advance(opt, 400);
    await clickEl(opt, opt.doc.querySelector('[data-testid="profile-button"]'));
    expect(byTest(opt, 'muscle-map-mini')).toBeTruthy();
    expect(byTest(opt, 'muscle-map')).toBeNull();
    const sim = await launch({ storage: { ...NEUTRAL, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true }) } });
    open.push(sim);
    await advance(sim, 400);
    await clickEl(sim, sim.doc.querySelector('[data-testid="profile-button"]'));
    expect(byTest(sim, 'muscle-map-mini')).toBeTruthy();
    expect(opt.errors).toEqual([]);
  }, TIMEOUT);
});

describe('changer d’exercice : tous les exercices du muscle', () => {
  it('Lombaires : tous listés, même d’une autre unité ; un exercice d’une autre unité devient un nouvel exercice', async () => {
    const { EXERCISE_CATALOG } = await import('../../src/data/catalog');
    const { fineGroupOf } = await import('../../src/data/muscles');
    const lombaires = EXERCISE_CATALOG.filter(c => c.type === 'strength' && !c.mob && fineGroupOf({ ...c, catalogId: c.id }) === 'Lombaires'); // la mobilité a son propre filtre (4.69)
    expect(lombaires.length).toBeGreaterThan(1);
    const h = await launch({ storage: { ...NEUTRAL, rondoudou_save_v1: JSON.stringify({ ...DEMO_STATE, onboarded: true, muscleMode: 'optimized' }) } });
    open.push(h);
    await advance(h, 400);
    await clickText(h, 'Ajuster'); // 1er exercice : Tractions (répétitions)
    await advance(h, 300);
    await clickText(h, 'Changer d’exercice');
    await advance(h, 300);
    const chip = [...h.doc.querySelectorAll('button')].filter(b => /Lombaires/.test(b.textContent) && b.className.includes('rounded-full') && !b.className.includes('Niv'))
      .find(b => b.closest('[data-testid]') === null || true);
    await clickEl(h, [...h.doc.querySelectorAll('button')].find(b => b.textContent.trim() === 'Lombaires'));
    for (const c of lombaires) expect(byTest(h, `pick-${c.id}`), c.id).toBeTruthy();
    // un exercice en kg alors que Tractions se mesure en répétitions : proposé comme nouvel exercice
    const kg = lombaires.find(c => c.unit === 'kg');
    expect(kg).toBeTruthy();
    await clickEl(h, byTest(h, `pick-${kg.id}`));
    expect(byTest(h, 'swap-other').textContent).toContain('nouvel exercice');
    await clickEl(h, byTest(h, 'swap-other-create'));
    await advance(h, 300);
    expect(h.doc.body.textContent).toContain(kg.name);
    expect(h.errors).toEqual([]);
  }, TIMEOUT);
});
