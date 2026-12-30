// @vitest-environment node
// Fonction Edge coach-ai exécutée ici avec un faux coach et une fausse base : recherche d'un geste et enregistrement des exercices (4.74).
import { build } from 'esbuild';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

const UID = '11111111-2222-3333-4444-555555555555';
let handler; let uid; let rows; let quotaCalls; let quotaMax; let searchBodies; let answer; let env;
const PAGE = 'https://www.pubmed.ncbi.nlm.nih.gov/123/';
const NEW = { name: 'Tir <b>poulie</b> basse', category: 'Jambes', muscle: 'Quadriceps', muscle2: '', unit: 'kg', timed: false, equip: 'Poulie', like: 'squat', start: 5, goal: 9999, sets: 3, reps: 10, icon: '⚽', how: 'Tire.', caution: '', move: 'Debout de profil.' };
const J = (b, status = 200) => new Response(JSON.stringify(b), { status });

beforeAll(async () => {
  const out = await build({
    entryPoints: ['supabase/functions/coach-ai/index.ts'], bundle: true, write: false, format: 'esm', platform: 'neutral',
    plugins: [{ name: 'faux', setup(b) {
      b.onResolve({ filter: /^npm:/ }, a => ({ path: a.path, namespace: 'faux' }));
      b.onLoad({ filter: /.*/, namespace: 'faux' }, () => ({ contents: `
        export default class A { constructor() { this.messages = { create: r => globalThis.__ai(r, 'final') }; this.beta = { messages: { create: r => globalThis.__ai(r, r.tools ? 'search' : 'final') } }; } }
        A.RateLimitError = class extends Error {}; A.AuthenticationError = class extends Error {}; A.APIError = class extends Error {};` }));
    } }],
  });
  globalThis.Deno = { env: { get: k => env[k] }, serve: h => { handler = h; } };
  await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
});
beforeEach(() => {
  uid = UID; rows = []; quotaCalls = 0; quotaMax = 60; searchBodies = [];
  env = { ANTHROPIC_API_KEY: 'x', SUPABASE_URL: 'https://base.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service-secret' };
  answer = { possible: true, title: 'Tir', summary: 'Ok.', caution: '', exercises: ['squat', 'rdl', 'lunge'].map(catalogId => ({ catalogId, role: 'control', why: 'Appui.' })), created: [{ role: 'speed', why: 'Geste.', exercise: NEW }],
    sources: [{ title: 'Vraie', url: 'http://pubmed.ncbi.nlm.nih.gov/123', finding: 'Vu.' }, { title: 'Inventée', url: 'https://pubmed.ncbi.nlm.nih.gov/999/', finding: 'Faux.' }] };
  globalThis.__ai = async (r, kind) => {
    if (kind === 'search') { searchBodies.push(JSON.stringify(r.messages)); return { stop_reason: 'end_turn', content: [{ type: 'web_search_tool_result', content: [{ type: 'web_search_result', url: PAGE, title: 'P' }] }, { type: 'text', text: 'Compte rendu.' }] }; }
    return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(answer) }], usage: {}, model: 'm' };
  };
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) return J({ id: uid });
    if (u.includes('ai_take_quota3')) { quotaCalls += JSON.parse(init.body).p_cost; return J(quotaCalls > quotaMax ? 'user' : 'ok'); }
    if (u.includes('/shared_exercises')) {
      if (init.method === 'POST') { rows.push(JSON.parse(init.body)); return new Response('', { status: 201 }); }
      const key = /name_key=eq\.([^&]*)/.exec(u);
      if (key) return J(rows.filter(r => r.name_key === decodeURIComponent(key[1])));
      const n = rows.filter(r => r.created_by === uid).length;
      return new Response(JSON.stringify(rows.map(r => ({ id: r.id }))), { status: 200, headers: { 'content-range': `0-0/${n}` } });
    }
    throw new Error(`adresse imprévue ${u}`);
  };
});
const call = async body => { const r = await handler(new Request('https://f.test', { method: 'POST', headers: { Authorization: 'Bearer t', apikey: 'anon' }, body: JSON.stringify(body) })); return { status: r.status, ...(await r.json()) }; };
const ASK = { task: 'research', activity: 'football', gesture: 'tir puissant', details: '', profile: 'douleurs à ménager : Genou droit', catalog: 'squat | Squat\nrdl | Roumain\nlunge | Fente', library: 'x_pullup_neutral | Tractions' };

describe('fonction coach-ai : recherche d’un geste', () => {
  it('sources réellement trouvées seulement, brouillon signé, rien d’écrit, profil absent de la recherche web, 5 demandes comptées', async () => {
    const r = await call(ASK);
    expect(r.status).toBe(200);
    expect(r.data.sources.map(s => s.url)).toEqual([PAGE]);
    expect(r.data.exercises[0]).toMatchObject({ catalogId: 'squat' });
    expect(r.data.exercises[3].sig).toMatch(/^[0-9a-f]{64}$/);
    expect(rows).toEqual([]);
    expect(quotaCalls).toBe(5);
    expect(searchBodies.join()).not.toContain('Genou');
  });
  it('adresse avec ?id= : une autre étude du même site n’est pas acceptée ; les marqueurs de suivi ne gênent pas', async () => {
    const real = 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0111111';
    const ai = globalThis.__ai;
    globalThis.__ai = async (r, kind) => (kind === 'search' ? { stop_reason: 'end_turn', content: [{ type: 'web_search_result', url: real }, { type: 'text', text: 'Vu.' }] } : ai(r, kind));
    answer.sources = ['0111111&utm_source=x', '9999999'].map(n => ({ title: n, url: `https://journals.plos.org/plosone/article?id=10.1371/journal.pone.${n}`, finding: 'x' }));
    expect((await call(ASK)).data.sources.map(s => s.url)).toEqual([real]);
  });
  it('recherche en plusieurs tours : le texte de chaque tour est gardé, même si le suivant échoue ; trop longue : dit clairement', async () => {
    const ai = globalThis.__ai; let n = 0; let final = '';
    globalThis.__ai = async (r, kind) => {
      if (kind !== 'search') { final = JSON.stringify(r.messages); return ai(r, kind); }
      n += 1;
      if (n === 2) throw new Error('Request timed out.');
      return { stop_reason: 'pause_turn', content: [{ type: 'web_search_result', url: PAGE }, { type: 'text', text: 'Premier tour.' }] };
    };
    expect((await call(ASK)).status).toBe(200);
    expect(final).toContain('Premier tour.');
    globalThis.__ai = async () => { throw new Error('Request timed out.'); };
    expect(await call(ASK)).toMatchObject({ status: 504, error: 'research_timeout' });
  });
  it('liste ratée (essai réel du tennis : un seul exercice « je le retire ») : refaite une fois sans nouvelle recherche, sinon erreur claire', async () => {
    const good = JSON.stringify(answer); let finals = 0; let second = good; let first;
    const bad = JSON.stringify({ ...answer, exercises: [{ catalogId: 'x_pullup_neutral', role: 'control', why: 'Ce mouvement n’est pas dans la liste retenue, je le retire.' }, { catalogId: 'inconnu', role: 'control', why: 'x' }], created: [] });
    const empty = JSON.stringify({ ...answer, exercises: [], created: [] });
    first = bad;
    const ai = globalThis.__ai;
    globalThis.__ai = async (r, kind) => {
      if (kind === 'search') return ai(r, kind);
      finals += 1;
      return { stop_reason: 'end_turn', content: [{ type: 'text', text: finals === 1 ? first : second }], usage: {}, model: 'm' };
    };
    const r = await call(ASK);
    expect(r.data.exercises.map(e => e.catalogId || 'nouveau')).toEqual(['squat', 'rdl', 'lunge', 'nouveau']);
    expect([finals, searchBodies.length]).toEqual([2, 1]);
    finals = 0; first = empty; // 2e essai réel du tennis : liste vide sans refus
    expect((await call(ASK)).data.exercises).toHaveLength(4);
    finals = 0; second = bad;
    expect(await call(ASK)).toMatchObject({ status: 502, error: 'bad_output' });
    expect(finals).toBe(2);
    finals = 1; second = JSON.stringify({ ...answer, possible: false, exercises: [], created: [], summary: 'Ce n’est pas un sport.' });
    expect((await call(ASK)).data).toMatchObject({ exercises: [], summary: 'Ce n’est pas un sport.' });
    expect(finals).toBe(2);
  });
  it('brouillon de plus de 48 h refusé ; base illisible : rien d’écrit', async () => {
    const d = (await call(ASK)).data.exercises[3];
    const real = Date.now; Date.now = () => real() + 49 * 3600000;
    try { expect((await call({ task: 'save_exercises', drafts: [d] })).data.items[0].error).toBe('expired'); } finally { Date.now = real; }
    const f = globalThis.fetch;
    globalThis.fetch = async (u, i) => (String(u).includes('created_by=eq') ? new Response('', { status: 500 }) : f(u, i));
    expect((await call({ task: 'save_exercises', drafts: [d] })).status).toBe(503);
    expect(rows).toEqual([]);
  });
  it('limite du mois de la personne, compteur en panne : rien de payé, jamais l’ancien compteur (5.0)', async () => {
    const f = globalThis.fetch; let reply = () => new Response(JSON.stringify('user_month'), { status: 200 }); const urls = [];
    globalThis.fetch = async (u, i) => { urls.push(String(u)); return String(u).includes('ai_take_quota3') ? reply() : f(u, i); };
    expect(await call(ASK)).toMatchObject({ status: 429, error: 'quota_month' });
    reply = () => new Response('', { status: 404 });
    expect(await call(ASK)).toMatchObject({ status: 500, error: 'quota_unavailable' });
    expect(searchBodies).toHaveLength(0);
    expect(urls.some(u => /ai_take_quota2|ai_take_quota$/.test(u))).toBe(false);
  });
  it('limite du jour atteinte : aucune recherche payée', async () => {
    quotaMax = 3;
    const r = await call(ASK);
    expect(r).toMatchObject({ status: 429, error: 'quota' });
    expect(searchBodies).toEqual([]);
  });
  it('enregistrer : fiche nettoyée ; brouillon modifié ou d’un autre compte refusé ; pas de doublon', async () => {
    const d = (await call(ASK)).data.exercises[3];
    const before = quotaCalls;
    const bad = await call({ task: 'save_exercises', drafts: [{ draft: d.draft.replace('Tire', 'Pirate'), sig: d.sig }, { draft: d.draft, sig: '' }] });
    expect(bad.data.items.map(i => i.error)).toEqual(['bad_draft', 'bad_draft']);
    uid = '99999999-2222-3333-4444-555555555555';
    expect((await call({ task: 'save_exercises', drafts: [d] })).data.items[0].error).toBe('bad_draft');
    expect(rows).toEqual([]);
    uid = UID;
    const ok = await call({ task: 'save_exercises', drafts: [d] });
    expect(ok.data.items[0].exercise.name).not.toMatch(/[<>]/);
    expect(ok.data.items[0].exercise).toMatchObject({ goal: 500, move: 'Debout de profil.' });
    expect((await call({ task: 'save_exercises', drafts: [d] })).data.items[0].already).toBe(true);
    expect(rows).toHaveLength(1);
    expect(quotaCalls).toBe(before);
  });
  it('sans clé de service : aucune signature acceptée', async () => {
    env.SUPABASE_SERVICE_ROLE_KEY = undefined;
    const r = await call({ task: 'save_exercises', drafts: [{ draft: '{"name":"x"}', sig: '' }] });
    expect((r.data ? r.data.items[0].error : r.error)).toBeTruthy();
    expect(rows).toEqual([]);
  });
});
