// 4.76 (Gabin, 29/12/2026) : les exercices d'une journée s'affichent dans l'ordre où ils ont été faits.
// `entry.at` (ms) = heure de la première série en séance guidée, sinon moment de l'enregistrement (+ rang dans la phrase dictée).
// Avant 4.76 : l'heure d'enregistrement est lue dans l'identifiant de l'entrée.

/** Heure qui sert à ranger une entrée dans sa journée (0 si inconnue). */
export function entryTime(e) {
  if (Number(e && e.at) > 0) return Number(e.at);
  const id = String((e && e.id) || '');
  const ms = /_(1\d{12})(?:_|$)/.exec(id);
  if (ms) return Number(ms[1]);
  const coach = /^h_coach_([a-z0-9]{8})_(\d+)$/.exec(id); // séance racontée au coach IA : heure en base 36, puis rang
  return coach ? parseInt(coach[1], 36) + Number(coach[2]) : 0;
}

/** Exercices d'un jour ({ entry, … }) dans l'ordre de réalisation ; ordre d'origine gardé à égalité. */
export function inOrder(items) {
  const pos = x => Number(x.entry.circuit && x.entry.circuit.pos) || 0;
  const same = (a, b) => a.entry.circuit && b.entry.circuit && a.entry.circuit.id === b.entry.circuit.id;
  return items.slice().sort((a, b) => (same(a, b) ? pos(a) - pos(b) : entryTime(a.entry) - entryTime(b.entry)));
}

/** Séance guidée : { questId: heure de la 1re série encore validée } ; sans heure (coché après coup), juste après l'exercice d'avant. */
export function guidedOrder(g) {
  const first = {};
  (g.times || []).forEach(({ q, j, t }) => {
    const d = g.data && g.data[q];
    if (d && d.done && d.done[j] && Number(t) > 0) first[q] = Math.min(first[q] || Infinity, Number(t));
  });
  const out = {};
  let last = Number(g.startedAt) || Date.now();
  (g.items || []).forEach(it => {
    last = first[it.questId] || last + 1;
    const id = it.baseId || it.questId;
    const d = g.data && g.data[it.questId];
    if (d && d.done && d.done.some(Boolean)) out[id] = Math.min(out[id] || Infinity, last);
  });
  return out;
}
