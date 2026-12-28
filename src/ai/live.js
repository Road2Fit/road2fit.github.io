// 4.63 : le coach IA pendant la séance guidée : même coach que « Parle à ton coach », avec la séance EN COURS en plus.
import { callAi } from './client';
import { catalogText, coachContext, libraryText } from './context';
import { normalizeActions } from './actions';
import { LIVE_TYPES, liveContext, normalizeLive } from '../coach/liveSession';

/** Vérifie les propositions : actions « en direct » sur la séance, et actions habituelles (douleur, réglages…). */
export function normalizeLiveActions(list, state, today, g) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach(a => {
    if (out.length >= 10 || !a) return;
    const n = LIVE_TYPES.includes(a.type) ? normalizeLive(a, g, state) : normalizeActions([a], state, today)[0];
    if (n && n.type !== 'research') out.push(n); // recherche : seulement dans « Parle à ton coach »
  });
  return out;
}

/** Pose une question au coach pendant la séance. history = [{ role, content }] des échanges de cette séance. */
export async function askLiveCoach(state, g, today, text, history = []) {
  const messages = [...history.slice(-6), { role: 'user', content: String(text || '').trim() }];
  const data = await callAi('coach', { messages, context: `${coachContext(state, today)}\n\n${liveContext(g)}${libraryText(text)}`, catalog: catalogText() });
  return { reply: String((data && data.reply) || '').trim() || 'D’accord.', actions: normalizeLiveActions(data && data.actions, state, today, g) };
}
