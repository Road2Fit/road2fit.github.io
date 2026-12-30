// Banc de test de l'interface : l'application complète tourne dans un faux navigateur (jsdom),
// avec une horloge et un hasard figés, pour des tests rapides et reproductibles.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TextDecoder, TextEncoder } from 'node:util';
import { JSDOM } from 'jsdom';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import * as esbuild from 'esbuild';
import { DEMO_STATE } from './demo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const FIXED_NOW = new Date(2026, 9, 21, 10, 0, 0).getTime();
export const sleep = ms => new Promise(r => setTimeout(r, ms));

let bundle = null;
/** Compile l'application (src/main.jsx) en un seul script, une fois pour tous les tests. */
export async function buildApp() {
  if (!bundle) {
    const r = await esbuild.build({
      entryPoints: [path.join(ROOT, 'src/main.jsx')],
      outfile: path.join(ROOT, 'tests/ui/.sortie.js'),
      bundle: true, format: 'iife', write: false, jsx: 'automatic', jsxImportSource: 'art-jsx', alias: { 'art-jsx/jsx-runtime': path.join(ROOT, 'src/jsx/jsx-runtime.js') }, logLevel: 'error',
      loader: { '.js': 'jsx', '.css': 'empty', '.png': 'dataurl' },
      define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.PROD': 'false' },
    });
    bundle = r.outputFiles.find(f => f.path.endsWith('.js')).text;
  }
  return bundle;
}

const PRELUDE = `
(function () {
  const RealDate = Date; const FIXED = ${FIXED_NOW};
  const vt = { now: 0, seq: 0, timers: new Map() };
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length === 0) super(FIXED + vt.now); else super(...a); }
    static now() { return FIXED + vt.now; }
  }
  window.Date = FakeDate;
  const realSet = window.setTimeout.bind(window), realClear = window.clearTimeout.bind(window);
  const realSetI = window.setInterval.bind(window), realClearI = window.clearInterval.bind(window);
  // Minuteries longues (>= 200 ms) : horloge virtuelle, avancée à la main par les tests.
  window.setTimeout = (fn, ms, ...a) => { ms = Number(ms) || 0; if (ms < 200) return realSet(fn, ms, ...a); const id = -(++vt.seq); vt.timers.set(id, { id, fn: () => fn(...a), due: vt.now + ms, every: 0 }); return id; };
  window.setInterval = (fn, ms, ...a) => { ms = Number(ms) || 0; if (ms < 200) return realSetI(fn, ms, ...a); const id = -(++vt.seq); vt.timers.set(id, { id, fn: () => fn(...a), due: vt.now + ms, every: ms }); return id; };
  window.clearTimeout = id => { if (id < 0) vt.timers.delete(id); else realClear(id); };
  window.clearInterval = id => { if (id < 0) vt.timers.delete(id); else realClearI(id); };
  window.__advance = ms => {
    const target = vt.now + ms;
    for (;;) {
      let next = null;
      for (const t of vt.timers.values()) if (t.due <= target && (!next || t.due < next.due || (t.due === next.due && t.id > next.id))) next = t;
      if (!next) break;
      vt.now = next.due;
      if (next.every) next.due += next.every; else vt.timers.delete(next.id);
      try { next.fn(); } catch (e) { console.error(e); }
    }
    vt.now = target;
  };
  let s = 1234567;
  Math.random = function () { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();
`;

/**
 * Démarre l'application. `storage` : contenu initial du localStorage. `fetchImpl` : faux réseau.
 * Les erreurs de la page sont collectées dans `h.errors`.
 */
// Par défaut l'appli de test s'ouvre sur le lien PRIVÉ (?rondoudou = édition Rondoudou, comme avant). `__classic` dans `storage` = lien public (version classique Road2Fit).
export async function launch({ storage: storage0 = {}, fetchImpl, empty = false, openCoach = false, gate = false } = {}) {
  const { __classic, ...rest } = storage0;
  let storage = rest;
  const START_URL = __classic ? 'https://road2fit.github.io/' : 'https://road2fit.github.io/?rondoudou';
  // sans précision, l'application de test démarre avec les données de démonstration (l'application réelle démarre vide)
  if (!empty && !('rondoudou_save_v1' in storage) && !('rondoufit:account' in storage)) storage = { ...storage, rondoudou_save_v1: JSON.stringify(DEMO_STATE) };
  const code = await buildApp();
  const errors = [];
  const dom = new JSDOM('<!doctype html><html lang="fr"><body><div id="root"></div></body></html>', {
    url: START_URL, runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const w = dom.window;
  Object.defineProperty(w, 'indexedDB', { value: new IDBFactory(), configurable: true });
  w.IDBKeyRange = IDBKeyRange;
  w.TextEncoder = TextEncoder;
  w.TextDecoder = TextDecoder;
  for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
  if (!gate) w.localStorage.setItem('rondoufit:sansCompte', '1'); // la première page (compte) a ses propres tests : tests/ui/compte.test.js
  w.fetch = fetchImpl || (() => Promise.reject(new TypeError('Failed to fetch')));
  w.scrollTo = () => {};
  w.Element.prototype.scrollIntoView = () => {};
  const ctx2d = new Proxy(function () {}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true, apply: () => undefined });
  w.HTMLCanvasElement.prototype.getContext = () => ctx2d;
  w.Path2D = w.Path2D || function Path2D() {};
  w.HTMLCanvasElement.prototype.toBlob = function (cb) { cb(new w.Blob(['x'], { type: 'image/png' })); };
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,AAAA';
  w.confirm = () => true; w.alert = () => {}; w.prompt = () => null;
  w.URL.createObjectURL = () => 'blob:fake'; w.URL.revokeObjectURL = () => {};
  w.addEventListener('error', e => errors.push('ERREUR PAGE: ' + (e.error?.stack || e.message)));
  w.console.error = (...a) => { errors.push('console.error: ' + a.map(String).join(' ').slice(0, 300)); };
  w.console.warn = () => {};
  w.console.log = () => {};
  w.eval(PRELUDE);
  w.eval(code);
  await sleep(120);
  // écrans chargés à la demande : tous préchargés ici (dans l'appli, ils le sont quelques secondes après l'ouverture)
  if (w.__r2fWarm) { await w.__r2fWarm(); await sleep(30); }
  // L'appli s'ouvre sur le Coach ; la plupart des parcours partent de la page Exercices
  const h = { dom, w, doc: w.document, errors, close: () => w.close() };
  const tab = w.document.querySelector('[data-tab="quests"]');
  if (tab && !openCoach) { await clickEl(h, tab); }
  return h;
}

export const rootHtml = h => h.doc.getElementById('root').innerHTML;
export const pageText = h => h.doc.body.textContent;

/** Fait avancer l'horloge virtuelle (minuteries longues) et laisse React / les promesses se terminer. */
export async function advance(h, ms = 300) {
  await sleep(25);
  h.w.__advance(ms);
  await sleep(25);
}

/** Plus petits éléments dont le texte contient `text`. */
export function findByText(h, text, selector = 'button, a, [role=button], div, span, label') {
  const hits = [...h.doc.querySelectorAll(selector)].filter(el => (el.textContent || '').replace(/\s+/g, ' ').includes(text));
  return hits.filter(el => !hits.some(o => o !== el && el.contains(o)));
}

export async function clickEl(h, el) {
  el.dispatchEvent(new h.w.MouseEvent('click', { bubbles: true, cancelable: true, view: h.w }));
  await advance(h);
}

/** Déplie les « Pourquoi ? / Ajuster » de la prochaine séance du coach (repliés par défaut). */
export async function expandCoachDetails(h) {
  for (const b of [...h.doc.querySelectorAll('button')].filter(x => x.getAttribute('aria-label') === 'Pourquoi ? / Ajuster' && x.getAttribute('aria-expanded') === 'false')) await clickEl(h, b);
}

export async function clickText(h, text) {
  let [el] = findByText(h, text);
  // actions rangées dans le bouton « + » (course, exercice…) ou dans le menu ⚙️ (exporter, réinitialiser…)
  if (!el) {
    const fab = h.doc.querySelector('button[aria-label="Ajouter"]');
    if (fab) { await clickEl(h, fab); [el] = findByText(h, text); }
  }
  if (!el && !h.doc.querySelector('[data-testid="quest-sheet"]')) {
    const tile = h.doc.querySelector('[data-testid="quest-tile"]');
    if (tile) { await clickEl(h, tile); [el] = findByText(h, text); if (!el) { const x = h.doc.querySelector('[data-testid="quest-sheet"] button[aria-label="Fermer"]'); if (x) await clickEl(h, x); } }
  }
  if (!el && !h.doc.querySelector('[data-testid="profile-sheet"]')) {
    const pb = h.doc.querySelector('[data-testid="profile-button"]');
    if (pb) { await clickEl(h, pb); [el] = findByText(h, text); if (!el) { const x = h.doc.querySelector('[data-testid="profile-sheet"] button[aria-label="Fermer"]'); if (x) await clickEl(h, x); } }
  }
  if (!el) {
    const more = h.doc.querySelector('button[aria-label="Réglages et données"]');
    if (more) { await clickEl(h, more); [el] = findByText(h, text); }
  }
  if (!el) throw new Error('Texte introuvable : ' + text);
  await clickEl(h, el.closest('button, a, [role=button]') || el);
}

export async function setInput(h, el, value) {
  const proto = el.tagName === 'SELECT' ? h.w.HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? h.w.HTMLTextAreaElement.prototype : h.w.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new h.w.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  if (el.tagName !== 'SELECT') el.dispatchEvent(new h.w.Event('change', { bubbles: true }));
  await advance(h);
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const SKIP = /Exporter|Importer|Réinitialiser|tout effacer|Oui, |☁️|⏳|⚠️|Réessayer/i;

/** « Singe » : N actions au hasard (clics, saisies) pour débusquer les plantages. */
export async function monkey(h, seed, steps) {
  const rand = rng(seed);
  let done = 0;
  for (let i = 0; i < steps; i++) {
    const cands = [...h.doc.querySelectorAll('button:not([disabled]), input[type=checkbox], input[type=range], select, input[type=number], input[type=text], input[type=date], textarea')]
      .filter(el => !(el.tagName === 'BUTTON' && SKIP.test(el.textContent || '')))
      .filter(el => el.type !== 'file');
    if (!cands.length) break;
    const el = cands[Math.floor(rand() * cands.length)];
    if (el.tagName === 'BUTTON' || el.type === 'checkbox') await clickEl(h, el);
    else if (el.tagName === 'SELECT') { const o = el.options[Math.floor(rand() * el.options.length)]; if (o) await setInput(h, el, o.value); }
    else if (el.type === 'range') await setInput(h, el, String(Math.floor(rand() * 10)));
    else if (el.type === 'date') await setInput(h, el, `2026-10-${String(1 + Math.floor(rand() * 28)).padStart(2, '0')}`);
    else if (el.type === 'number') await setInput(h, el, String(Math.floor(rand() * 120)));
    else await setInput(h, el, ['Test', 'Tractions', '12', 'x'][Math.floor(rand() * 4)]);
    done++;
  }
  return done;
}

/**
 * Faux Supabase : comptes (inscription avec code d'invitation, connexion, renouvellement, déconnexion) et table `saves`
 * avec la règle « chacun ne voit que sa ligne » (le jeton désigne l'utilisateur) et la version optimiste (PATCH ... version=eq.N).
 */
export const SUPABASE_URL = 'https://fake-project.supabase.co';
export function fakeSupabase({ invite = 'MOTSECRET', confirmEmail = false } = {}) {
  const users = new Map(); // email -> { id, password }
  const tokens = new Map(); // access_token -> user id
  const saves = new Map(); // user id -> { data, version }
  const srv = { users, saves, photos: new Map(), history: new Map(), profiles: new Map(), friendships: new Map(), attempts: new Map(), bravos: new Set(), calls: [], offline: false, expireAll: false, n: 0 };
  const res = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
  const session = (email, id) => {
    const access_token = `at_${id}_${++srv.n}`;
    tokens.set(access_token, id);
    return { access_token, refresh_token: `rt_${id}_${srv.n}`, expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: { id, email } };
  };
  srv.fetch = async (url, opts = {}) => {
    url = String(url);
    if (!url.startsWith(SUPABASE_URL)) return res(404, {});
    if (srv.offline) throw new TypeError('Failed to fetch');
    const u = new URL(url);
    const method = opts.method || 'GET';
    const body = opts.body ? JSON.parse(opts.body) : null;
    srv.calls.push(`${method} ${u.pathname}${u.search}`);
    const bearer = (opts.headers && (opts.headers.Authorization || '')).replace('Bearer ', '');
    if (u.pathname === '/auth/v1/signup') {
      if ((body.data && body.data.invite) !== invite) return res(500, { msg: 'Database error saving new user' });
      if (users.has(body.email)) return res(422, { msg: 'User already registered' });
      if (body.password.length < 6) return res(422, { msg: 'Password should be at least 6 characters' });
      const id = `u${users.size + 1}`;
      users.set(body.email, { id, password: body.password });
      return confirmEmail ? res(200, { id, email: body.email }) : res(200, session(body.email, id));
    }
    if (u.pathname === '/auth/v1/token') {
      if (u.searchParams.get('grant_type') === 'password') {
        const usr = users.get(body.email);
        if (!usr || usr.password !== body.password) return res(400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
        return res(200, session(body.email, usr.id));
      }
      const m = /^rt_(u\d+)_/.exec(body.refresh_token || '');
      if (!m || srv.expireAll) return res(400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' });
      const email = [...users.entries()].find(([, v]) => v.id === m[1])[0];
      return res(200, session(email, m[1]));
    }
    if (u.pathname === '/auth/v1/logout') return res(204, null);
    if (u.pathname === '/auth/v1/recover') return res(200, {});
    if (u.pathname === '/rest/v1/saves') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT expired' });
      const filter = u.searchParams.get('user_id');
      const own = filter === `eq.${uid}`; // règle RLS : seulement SA ligne
      if (method === 'GET') {
        const row = own ? saves.get(uid) : null;
        return res(200, row ? [{ data: row.data, version: row.version }] : []);
      }
      if (method === 'POST') {
        if (body.user_id !== uid) return res(403, { message: 'new row violates row-level security policy' });
        if (saves.has(uid)) return res(409, { code: '23505', message: 'duplicate key' });
        saves.set(uid, { data: body.data, version: 1 });
        return res(201, [{ version: 1 }]);
      }
      if (method === 'PATCH') {
        const row = own ? saves.get(uid) : null;
        const want = Number((u.searchParams.get('version') || '').replace('eq.', ''));
        if (!row || row.version !== want) return res(200, []);
        const hist = srv.history.get(uid) || [];
        hist.unshift({ id: ++srv.n, version: row.version, data: row.data, saved_at: new Date().toISOString() }); // déclencheur : copie de l'ancienne version
        srv.history.set(uid, hist.slice(0, 21));
        saves.set(uid, { data: body.data, version: body.version });
        return res(200, [{ version: body.version }]);
      }
      if (method === 'DELETE') { if (own) saves.delete(uid); return res(204, null); }
    }
    if (u.pathname === '/rest/v1/saves_history' && method === 'GET') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT expired' });
      if (u.searchParams.get('user_id') !== `eq.${uid}`) return res(200, []);
      const want = (u.searchParams.get('id') || '').replace('eq.', '');
      const rows = (srv.history.get(uid) || []).filter(r => !want || String(r.id) === want);
      return res(200, rows.map(r => ({ id: r.id, version: r.version, saved_at: r.saved_at, data: r.data })));
    }
    if (u.pathname === '/rest/v1/photos') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT expired' });
      if (u.searchParams.get('user_id') !== `eq.${uid}`) return method === 'GET' ? res(200, []) : res(200, []); // règle RLS
      const mine = srv.photos.get(uid) || new Map();
      srv.photos.set(uid, mine);
      const idq = u.searchParams.get('id');
      const id = idq ? idq.replace('eq.', '') : null;
      if (method === 'GET') {
        const rows = [...mine.entries()].filter(([k]) => !id || k === id).map(([k, r]) => ({ id: k, data: r.data, version: r.version }));
        return res(200, rows);
      }
      if (method === 'POST') {
        if (mine.has(body.id)) return res(409, { code: '23505' });
        mine.set(body.id, { data: body.data, version: 1 });
        return res(201, [{ version: 1 }]);
      }
      if (method === 'PATCH') {
        const row = mine.get(id);
        const want = Number((u.searchParams.get('version') || '').replace('eq.', ''));
        if (!row || row.version !== want) return res(200, []);
        mine.set(id, { data: body.data, version: body.version });
        return res(200, [{ version: body.version }]);
      }
      if (method === 'DELETE') { mine.delete(id); return res(204, null); }
    }
    // ---- Signalements d'analyse vidéo (reproduit docs/supabase-signalements-video.sql : chacun écrit les siens) ----
    if (u.pathname === '/rest/v1/form_flags') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT' });
      if (method === 'POST') {
        if (body.user_id !== uid) return res(403, { message: 'row-level security' });
        if (JSON.stringify(body.data).length >= 3000000) return res(400, { message: 'form_flags_size' });
        srv.formFlags = [...(srv.formFlags || []), { user_id: uid, data: body.data }];
        return res(201, null);
      }
      return res(200, (srv.formFlags || []).filter(x => x.user_id === uid));
    }
    // ---- Phase « 10 testeurs » (reproduit docs/supabase-phase1.sql) : suppression de compte, signalements, erreurs ----
    if (u.pathname === '/rest/v1/rpc/delete_my_account') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT' });
      const email = [...users.entries()].find(([, v]) => v.id === uid)[0];
      users.delete(email);
      saves.delete(uid); srv.photos.delete(uid); srv.history.delete(uid); srv.profiles.delete(uid); srv.friendships.delete(uid);
      srv.feedback = (srv.feedback || []).filter(x => x.user_id !== uid);
      srv.deleted = [...(srv.deleted || []), uid];
      for (const [t, id] of tokens) if (id === uid) tokens.delete(t);
      return res(204, null);
    }
    if (u.pathname === '/rest/v1/feedback') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT' });
      if (method === 'POST') {
        if (!['bug', 'idee', 'autre'].includes(body.kind) || String(body.message || '').length < 3) return res(400, { message: 'check' });
        srv.feedback = [...(srv.feedback || []), { ...body, user_id: uid }];
        return res(201, null);
      }
    }
    if (u.pathname === '/rest/v1/app_errors') {
      srv.appErrors = [...(srv.appErrors || []), ...(Array.isArray(body) ? body : [body])];
      return res(201, null);
    }
    // ---- Catalogue commun : exercices créés par le coach (lecture seule) ----
    if (u.pathname === '/rest/v1/shared_exercises') {
      if (!tokens.get(bearer)) return res(401, { message: 'JWT' });
      return res(200, srv.sharedEx || []);
    }
    // ---- Coach intelligent (supabase/functions/coach-ai) : srv.ai(task, body) renvoie le JSON produit, ou lance { status, error } ----
    if (u.pathname === '/functions/v1/coach-ai') {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { error: 'auth' });
      srv.aiCalls = [...(srv.aiCalls || []), body];
      if (!srv.ai) return res(503, { error: 'not_configured' });
      try { return res(200, { ok: true, data: await srv.ai(body.task, body) }); } catch (e) { return res(e.status || 500, { error: e.error || 'server' }); }
    }
    // ---- Séance à deux (reproduit docs/supabase-seance-a-deux.sql) ----
    if (u.pathname.startsWith('/rest/v1/rpc/duo_')) {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT expired' });
      const bad = message => res(400, { code: 'P0001', message });
      const added = (a, b) => (srv.friendships.get(a) || new Set()).has(b);
      srv.duos = srv.duos || [];
      const fn = u.pathname.replace('/rest/v1/rpc/', '');
      if (fn === 'duo_invite') {
        if (!body.p_to || body.p_to === uid || !added(uid, body.p_to) || !added(body.p_to, uid)) return bad('DUO_NOT_MUTUAL');
        srv.duos.forEach(d => { if (d.date === body.p_date && ['pending', 'accepted'].includes(d.status) && ((d.from === uid && d.to === body.p_to) || (d.from === body.p_to && d.to === uid))) d.status = 'cancelled'; });
        const id = `duo${++srv.n}`;
        srv.duos.push({ id, from: uid, to: body.p_to, date: body.p_date, theme: body.p_theme || 'auto', status: 'pending', part: body.p_part || {}, plan: null });
        return res(200, id);
      }
      if (fn === 'duo_list') {
        return res(200, srv.duos.filter(d => d.from === uid || d.to === uid).map(d => {
          const other = d.from === uid ? d.to : d.from;
          const p = srv.profiles.get(other);
          return { id: d.id, mine: d.from === uid, other, other_name: (p && p.share && p.summary && p.summary.name) || '', date: d.date, theme: d.theme, status: d.status, part: d.to === uid ? d.part : {}, plan: d.plan, updated_at: '', change: d.change || null, change_mine: d.change_by === uid, change_rev: d.change_rev || 0, change_state: d.change_state || null };
        }));
      }
      if (fn === 'duo_answer') {
        const d = srv.duos.find(x => x.id === body.p_id && x.to === uid && x.status === 'pending');
        if (!d) return bad('DUO_NOT_FOUND');
        d.status = body.p_accept ? 'accepted' : 'declined';
        d.plan = body.p_accept ? body.p_plan : null;
        d.part = {};
        return res(204, null);
      }
      if (fn === 'duo_propose') {
        const d = srv.duos.find(x => x.id === body.p_id && (x.from === uid || x.to === uid) && x.status === 'accepted' && (x.change_rev || 0) === body.p_rev);
        if (!d) return bad('DUO_CHANGED');
        Object.assign(d, { change: body.p_plan, change_by: uid, change_rev: (d.change_rev || 0) + 1, change_state: 'pending' });
        return res(204, null);
      }
      if (fn === 'duo_change_answer') {
        const d = srv.duos.find(x => x.id === body.p_id && (x.from === uid || x.to === uid) && x.status === 'accepted' && x.change_state === 'pending' && x.change_rev === body.p_rev);
        if (!d || (body.p_accept && d.change_by === uid)) return bad('DUO_CHANGED');
        if (body.p_accept) d.plan = d.change;
        d.change = null;
        d.change_rev += 1;
        d.change_state = body.p_accept ? 'accepted' : d.change_by === uid ? null : 'refused';
        return res(204, null);
      }
      if (fn === 'duo_cancel') {
        srv.duos.forEach(d => { if (d.id === body.p_id && (d.from === uid || d.to === uid) && ['pending', 'accepted'].includes(d.status)) d.status = 'cancelled'; });
        return res(204, null);
      }
    }
    // ---- Photos entre amis (reproduit docs/supabase-photos-amis.sql) ----
    if (u.pathname === '/rest/v1/shared_photos' || ['/rest/v1/rpc/friend_last_photo', '/rest/v1/rpc/photos_tagged_me', '/rest/v1/rpc/my_mutual_friends'].includes(u.pathname)) {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT expired' });
      srv.sharedPhotos = srv.sharedPhotos || new Map();
      const sp = srv.sharedPhotos;
      const added = (a, b) => (srv.friendships.get(a) || new Set()).has(b);
      const mutual = () => [...(srv.friendships.get(uid) || new Set())].filter(f => added(f, uid));
      if (u.pathname === '/rest/v1/rpc/my_mutual_friends') return res(200, mutual());
      if (u.pathname === '/rest/v1/rpc/friend_last_photo') {
        const r = sp.get(`${body.p_user}:last:last`);
        const p = srv.profiles.get(body.p_user);
        return res(200, r && p && p.share && added(uid, body.p_user) ? [{ photo_id: 'last', date: r.date, note: r.note, data: r.data, updated_at: r.updated_at }] : []);
      }
      if (u.pathname === '/rest/v1/rpc/photos_tagged_me') {
        return res(200, [...sp.values()].filter(r => r.kind === 'tag' && r.tagged.includes(uid)).map(r => ({ id: r.id, photo_id: r.photo_id, date: r.date, note: r.note, data: r.data, owner_name: ((srv.profiles.get(r.owner) || {}).summary || {}).name || '', created_at: r.created_at })));
      }
      const idq = (u.searchParams.get('id') || '').replace('eq.', '');
      if (method === 'GET') return res(200, [...sp.values()].filter(r => r.owner === uid && (!u.searchParams.get('kind') || `eq.${r.kind}` === u.searchParams.get('kind'))).map(r => ({ photo_id: r.photo_id, tagged: r.tagged })));
      if (method === 'DELETE') { const r = sp.get(decodeURIComponent(idq)); if (r && r.owner === uid) sp.delete(r.id); return res(204, null); }
      if (method === 'POST') {
        // règles RLS : sa propre ligne, id cohérent, tags seulement des amis mutuels
        if (body.owner !== uid || body.id !== `${uid}:${body.kind}:${body.photo_id}`) return res(403, { message: 'row-level security' });
        if (body.kind === 'tag' && !body.tagged.every(t => mutual().includes(t))) return res(403, { message: 'row-level security' });
        const prev = sp.get(body.id);
        sp.set(body.id, { ...body, created_at: prev ? prev.created_at : new Date(Date.now() + (++srv.n)).toISOString() });
        return res(201, null);
      }
    }
    // ---- Amis (reproduit docs/supabase-amis.sql) ----
    if (u.pathname === '/rest/v1/profiles' || u.pathname.startsWith('/rest/v1/rpc/friend_')) {
      const uid = tokens.get(bearer);
      if (!uid) return res(401, { message: 'JWT expired' });
      const bad = message => res(400, { code: 'P0001', message });
      const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const makeCode = () => { let n = ++srv.n * 7919 + 12345; let c = ''; for (let i = 0; i < 7; i++) { c += ALPHA[n % 32]; n = Math.floor(n / 32) + 31 * (i + 1); } return c; };
      if (u.pathname === '/rest/v1/profiles') {
        if (method === 'GET') {
          const p = srv.profiles.get(uid);
          return res(200, p && u.searchParams.get('user_id') === `eq.${uid}` ? [{ friend_code: p.friend_code, share: p.share, summary: p.summary }] : []);
        }
        if (body.user_id !== uid) return res(403, { message: 'new row violates row-level security policy' });
        const prev = srv.profiles.get(uid);
        const p = { friend_code: prev ? prev.friend_code : makeCode(), share: body.share !== false, summary: body.summary, updated_at: body.updated_at || new Date().toISOString() };
        srv.profiles.set(uid, p);
        return res(201, [{ friend_code: p.friend_code, share: p.share }]);
      }
      const fn = u.pathname.replace('/rest/v1/rpc/', '');
      if (fn === 'friend_add') {
        const att = srv.attempts.get(uid) || 0;
        if (att >= 8) return bad('FRIEND_LOCKED');
        const code = String(body.p_code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const hit = [...srv.profiles.entries()].find(([, p]) => p.friend_code === code && p.share);
        if (!hit) { srv.attempts.set(uid, att + 1); return bad('FRIEND_NOT_FOUND'); }
        if (hit[0] === uid) return bad('FRIEND_SELF');
        const mine = srv.friendships.get(uid) || new Set();
        mine.add(hit[0]);
        srv.friendships.set(uid, mine);
        return res(200, { user_id: hit[0], summary: hit[1].summary, updated_at: hit[1].updated_at });
      }
      if (fn === 'friend_list') {
        const mine = srv.friendships.get(uid) || new Set();
        return res(200, [...mine].map(id => srv.profiles.get(id) && srv.profiles.get(id).share ? { user_id: id, summary: srv.profiles.get(id).summary, updated_at: srv.profiles.get(id).updated_at, added_at: '2026-10-21T10:00:00Z' } : null).filter(Boolean));
      }
      if (fn === 'friend_remove') { (srv.friendships.get(uid) || new Set()).delete(body.p_user); return res(204, null); }
      // reproduit docs/supabase-bravo.sql (srv.noBravo = base pas encore à jour)
      const lastDay = id => { const p = srv.profiles.get(id); return p && p.summary && p.summary.lastSession ? p.summary.lastSession.date : null; };
      const follows = id => (srv.friendships.get(uid) || new Set()).has(id) && srv.profiles.get(id) && srv.profiles.get(id).share;
      if (fn === 'friend_bravo' && !srv.noBravo) {
        const key = `${body.p_user}|${body.p_day}|${uid}`;
        if (body.p_on === false) { srv.bravos.delete(key); return res(204, null); }
        if (!follows(body.p_user) || lastDay(body.p_user) !== body.p_day) return bad('BRAVO_NOT_FOUND');
        srv.bravos.add(key);
        return res(204, null);
      }
      if (fn === 'friend_bravos' && !srv.noBravo) {
        return res(200, [...srv.profiles.keys()].filter(id => id === uid || follows(id)).map(id => { const from = [...srv.bravos].map(k => k.split('|')).filter(k => k[0] === id && k[1] === lastDay(id)); return { user_id: id, day: lastDay(id), total: from.length, mine: from.some(k => k[2] === uid) }; }).filter(r => r.total));
      }
      if (fn === 'friend_regenerate_code') {
        const p = srv.profiles.get(uid);
        if (p) p.friend_code = makeCode();
        for (const set of srv.friendships.values()) set.delete(uid);
        return res(200, p ? p.friend_code : null);
      }
    }
    return res(404, {});
  };
  srv.addUser = (email, password = 'motdepasse1') => {
    const id = `u${users.size + 1}`;
    users.set(email, { id, password });
    return { id, session: session(email, id) };
  };
  return srv;
}

// ---- Séance guidée plein écran (un écran = une série) ----
const gq = (h, id) => h.doc.querySelector(`[data-testid="${id}"]`);
const gclick = async (h, el) => { el.dispatchEvent(new h.w.MouseEvent('click', { bubbles: true })); await advance(h); };
/** Une action dans la séance guidée : série faite, échauffement passé (ou fait si warm: 'do'), repos sauté. Renvoie ce qui a été fait. */
export async function guidedStep(h, { warm = 'skip' } = {}) {
  if (gq(h, 'guided-summary')) return 'summary';
  if (gq(h, 'feel-ok')) { await gclick(h, gq(h, 'feel-ok')); return 'feel'; }
  if (gq(h, 'set-done')) { await gclick(h, gq(h, 'set-done')); return 'set'; }
  if (gq(h, 'rpe-skip')) { await gclick(h, gq(h, 'rpe-skip')); return 'rpe'; } // écran du ressenti : passé
  if (gq(h, 'warm-done')) {
    if (warm === 'do') await gclick(h, gq(h, 'warm-done'));
    else await gclick(h, [...gq(h, 'warmup').querySelectorAll('button')].find(b => /Passer/.test(b.textContent)));
    return 'warm';
  }
  if (gq(h, 'guided-next')) { await gclick(h, gq(h, 'guided-next')); if (gq(h, 'next-confirm-yes')) await gclick(h, gq(h, 'next-confirm-yes')); return 'next'; }
  return 'none';
}
/** Va jusqu'au résumé de la séance guidée ; `onScreen(h)` est appelé avant chaque action. */
export async function runGuided(h, { warm = 'skip', onScreen, max = 200 } = {}) {
  for (let k = 0; k < max; k++) {
    if (onScreen) await onScreen(h);
    const r = await guidedStep(h, { warm });
    if (r === 'summary' || r === 'none') return r;
  }
  return 'max';
}

/** Ouvre la fiche d'un exercice (onglet Exercices : la liste ne montre que logo + nom). */
export async function openQuestSheet(h, name) {
  const tiles = [...h.doc.querySelectorAll('[data-testid="quest-tile"]')];
  const t = name ? tiles.find(x => (x.getAttribute('aria-label') || '').includes(name)) : tiles[0];
  if (!t) throw new Error('Exercice introuvable : ' + name);
  await clickEl(h, t);
  return h.doc.querySelector('[data-testid="quest-sheet"]');
}

/** Journal : le jour s'ouvre sur son affiche ; montre le détail (comparaison, Corriger, Supprimer). */
export async function openDayDetail(h) {
  const b = h.doc.querySelector('[data-testid="day-detail-toggle-lg"][aria-expanded="false"]');
  if (b) await clickEl(h, b);
}

/** Déplie le détail de l'avis du coach (notes de la séance, exercices à ajouter pour la compléter). */
export async function openCoachDetails(h) {
  const b = h.doc.querySelector('[data-testid="coach-rating"] button[aria-expanded="false"]');
  if (b) await clickEl(h, b);
}

/** Un doigt qui glisse sur le côté (4.95) ; `startSwipeTabs(h.doc, h.w)` doit être lancé (dans l'appli : main.jsx). */
export async function fingerSwipe(h, el, dx) {
  const fire = (type, x, at, n = 1) => {
    const e = new h.w.Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(e, 'touches', { value: n ? [{ clientX: x, clientY: 300 }] : [] });
    Object.defineProperty(e, 'timeStamp', { value: at });
    el.dispatchEvent(e);
  };
  fire('touchstart', 200, 0);
  fire('touchmove', 200 + dx / 2, 60);
  fire('touchmove', 200 + dx, 120);
  fire('touchend', 0, 150, 0);
  await sleep(80);
}
