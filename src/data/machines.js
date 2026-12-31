// Exercices sur machine et ce qu'on y règle pour s'installer (5.2, demande de Gabin).
// Les valeurs sont gardées dans l'exercice : quest.machine = [{ id, value, label? }] ; absent = jamais noté, [] = rien à régler.
import { EXERCISE_CATALOG } from './catalog';

export const PARTS = {
  siege: 'Hauteur du siège', recul: 'Recul du siège', dossier: 'Dossier', tibias: 'Coussin des tibias', cuisses: 'Coussin des cuisses',
  poitrine: 'Appui de poitrine', epaules: 'Coussins d’épaules', bras: 'Appui des bras', bassin: 'Coussin du bassin', dos: 'Appui du dos', genoux: 'Appui des genoux',
  depart: 'Position de départ', ouverture: 'Ouverture de départ', plateau: 'Plateau des pieds', pieds: 'Appui des pieds', poignees: 'Poignées',
  barre: 'Hauteur de la barre', securites: 'Sécurités', banc: 'Inclinaison du banc', poulie: 'Hauteur de la poulie',
  selle: 'Hauteur de la selle', recul_selle: 'Recul de la selle', guidon: 'Hauteur du guidon', cale: 'Cale-pieds', volet: 'Volet d’air',
};

const SMITH = ['barre', 'securites'];
const SMITH_BENCH = ['barre', 'securites', 'banc'];
const PRESS = ['siege', 'dossier', 'depart', 'poignees'];
const ROW = ['siege', 'poitrine', 'poignees'];
const LEG_PRESS = ['dossier', 'recul', 'epaules', 'securites'];
const FLY = ['siege', 'dossier', 'depart'];
const PULLDOWN = ['cuisses', 'siege'];
const SEAT_CABLE = ['siege', 'pieds'];
const ROMAN = ['cuisses', 'pieds'];
const PREACHER = ['siege', 'bras'];
const CABLE = ['poulie'];

export const MACHINE_PARTS = {
  // dos
  lat_pulldown: PULLDOWN, fp_close_pulldown: PULLDOWN, x_pulldown_wide: PULLDOWN, x_pulldown_neutral: PULLDOWN, x_pulldown_single: PULLDOWN,
  fp_vertical_traction: PULLDOWN, fp_hammer_pulldown: PULLDOWN, fp_high_row: ['siege', 'cuisses', 'poitrine'],
  fp_seated_row: SEAT_CABLE, x_row_cable_seated_single: SEAT_CABLE, x_row_seated_wide: SEAT_CABLE,
  fp_low_row_machine: ROW, fp_hammer_row: ROW, x_row_machine_under: ROW, x_row_tbar_chest: ['poitrine', 'pieds', 'poignees'],
  fp_pullover_machine: ['siege', 'depart'], fp_assisted_pullup: ['poignees', 'genoux'], fp_assisted_dip: ['poignees', 'genoux'],
  fp_lumbar_machine: ['siege', 'dos', 'pieds', 'depart'], fp_back_extension: ROMAN, x_back_ext_single: ROMAN, x_back_ext_db: ROMAN, x_side_bend_roman: ROMAN,
  fp_shrug_machine: ['poignees'], fp_deadlift_machine: ['poignees', 'depart'], fp_inverted_row: ['barre'], x_row_smith: SMITH, x_shrug_smith: SMITH,
  // pectoraux, épaules
  fp_chest_press: PRESS, fp_hammer_chest: ['siege', 'dossier'], fp_hammer_incline: ['siege', 'dossier'], fp_decline_press_machine: ['siege', 'dossier'],
  x_lever_incline_single: ['siege', 'dossier'], x_lever_lying_press: ['banc', 'depart'], x_chest_press_stand: ['poignees', 'depart'],
  fp_pec_deck: FLY, fp_reverse_pec_deck: ['siege', 'poitrine', 'depart'], x_reverse_pec_single: ['siege', 'poitrine', 'depart'],
  fp_machine_shoulder: PRESS, fp_hammer_shoulder: ['siege', 'dossier'], fp_lateral_machine: ['siege', 'bras'],
  fp_smith_bench: SMITH_BENCH, fp_smith_incline: SMITH_BENCH, x_bench_smith_decline: SMITH_BENCH, x_smith_close: SMITH_BENCH,
  fp_smith_shoulder: SMITH_BENCH, x_smith_ohp_single: SMITH_BENCH,
  // jambes
  leg_press: LEG_PRESS, fp_leg_press_h: LEG_PRESS, x_single_leg_press: LEG_PRESS, fp_leg_press_45: ['dossier', 'plateau', 'securites'], x_single_leg_press_45: ['dossier', 'plateau', 'securites'],
  fp_calf_press: LEG_PRESS, fp_leg_ext: ['dossier', 'tibias', 'depart'], fp_leg_curl_seat: ['dossier', 'tibias', 'cuisses', 'depart'],
  fp_leg_curl_lying: ['tibias', 'depart'], fp_standing_leg_curl: ['tibias', 'genoux', 'depart'],
  fp_adductors: ['ouverture', 'dossier', 'pieds'], fp_abductors: ['ouverture', 'dossier', 'pieds'],
  fp_calf_standing: ['epaules'], fp_calf_seated: ['cuisses'], fp_hip_thrust_machine: ['dossier', 'bassin', 'plateau'],
  fp_multihip: ['plateau', 'tibias', 'depart'], x_kickback_machine: ['poitrine', 'plateau', 'depart'], x_reverse_hyper: ['poignees', 'tibias'],
  fp_hack_squat: ['epaules', 'plateau', 'securites'], x_reverse_hack: ['epaules', 'plateau', 'securites'], x_pendulum_squat: ['epaules', 'plateau', 'securites'],
  fp_belt_squat: ['depart', 'securites'], x_lever_rdl: ['poignees', 'depart'],
  fp_smith_squat: SMITH, x_bulgarian_smith: SMITH, x_smith_front_squat: SMITH, x_smith_lunge: SMITH, x_smith_sumo_rdl: SMITH, x_calf_smith: SMITH,
  // bras
  fp_preacher_machine: PREACHER, fp_biceps_machine: PREACHER, fp_triceps_machine: ['siege', 'dossier', 'bras'], fp_dip_machine: ['siege', 'cuisses', 'poignees'],
  fp_preacher_bar: PREACHER, x_curl_hammer_preacher: PREACHER, x_curl_db_preacher: PREACHER, x_curl_ez_reverse_preacher: PREACHER,
  // abdos
  fp_ab_machine: ['siege', 'pieds', 'poitrine'], fp_rotary_torso: ['siege', 'depart', 'poitrine'], hs_oblique_crunch: ['siege', 'tibias'], tg_total_abdominal: ['siege', 'pieds', 'dos'],
  cable_crunch: CABLE,
  // poulies avec un siège ou un banc (les autres poulies : hauteur de la poulie)
  x_cable_press_seated: ['poulie', 'siege', 'dossier'], x_cable_press_incline: ['poulie', 'banc'], x_cable_fly_bench: ['poulie', 'banc'],
  x_cable_bench_kickback: ['poulie'], x_seated_face_pull: ['poulie', 'cuisses'], x_row_cable_high_single: ['poulie', 'banc'],
  // cardio
  fp_bike: ['selle', 'recul_selle', 'guidon'], fp_assault_bike: ['selle', 'recul_selle'], fp_recumbent: ['recul', 'dossier'],
  fp_rower: ['cale', 'volet'], fp_skierg: ['volet'], fp_versaclimber: ['poignees'],
};

const plain = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Ce qui se règle sur la machine de cet exercice : [{ id, label }], ou null si ce n'est pas une machine. */
export function machineParts(q) {
  if (!q) return null;
  const found = EXERCISE_CATALOG.find(x => x.id === q.catalogId); // lu à chaque fois : les exercices partagés s'ajoutent au catalogue après le démarrage
  const c = found || {};
  let ids = MACHINE_PARTS[q.catalogId] || (c.equip === 'Poulie' ? CABLE : null);
  if (!ids && (!found || c.shared)) {
    // exercice créé par la personne ou par le coach : d'après le mouvement proche, sinon d'après son nom et son matériel
    const t = plain(`${q.name || ''} ${c.name || ''} ${c.equip || ''}`);
    ids = MACHINE_PARTS[c.like] || (/smith/.test(t) ? SMITH : /poulie|cable/.test(t) ? CABLE : /machine|\bpresse\b|hammer strength|technogym/.test(t) ? ['siege', 'dossier', 'poignees'] : null);
  }
  return ids ? ids.map(id => ({ id, label: PARTS[id] })) : null;
}

/** Réglages notés, dans l'ordre de la machine, avec leur nom : [{ id, label, value }]. */
export function machineValues(q) {
  const list = q && Array.isArray(q.machine) ? q.machine : [];
  const order = (machineParts(q) || []).map(p => p.id);
  const at = id => (order.includes(id) ? order.indexOf(id) : 99);
  return list.filter(x => x && x.id && String(x.value || '').trim())
    .map(x => ({ id: x.id, label: x.label || PARTS[x.id] || 'Réglage', value: String(x.value).trim() }))
    .sort((a, b) => at(a.id) - at(b.id));
}

/** Nom court pour la barre : « Coussin des tibias » → « Tibias », « Hauteur du siège » → « Siège ». */
export const shortPart = label => { const t = String(label).replace(/^(Coussins? (des |du |d’)|Hauteur (du |de la )|Position de |Appui (des |du |de )|Inclinaison du )/, ''); return t.charAt(0).toUpperCase() + t.slice(1); };

export const machineText = q => machineValues(q).map(x => `${x.label} : ${x.value}`).join(' · ');

/** Liste propre à enregistrer : lignes vides retirées, textes courts. */
export function cleanMachine(rows) {
  const out = [];
  (rows || []).forEach(r => {
    const value = String((r && r.value) ?? '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (!r || !r.id || !value || out.some(x => x.id === r.id)) return;
    const label = String(r.label || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    out.push(PARTS[r.id] ? { id: r.id, value } : { id: String(r.id).slice(0, 40), label: label || 'Autre réglage', value });
  });
  return out.slice(0, 12);
}

export const withMachine = (state, questId, rows) => ({ ...state, quests: (state.quests || []).map(q => (q.id === questId ? { ...q, machine: cleanMachine(rows) } : q)) });

/** Un cran de plus / de moins : nombres (« 4 » → « 5 ») et lettres (« C » → « D ») ; vide → 1. */
export function stepValue(v, d) {
  const t = String(v ?? '').trim();
  if (!t) return d > 0 ? '1' : '';
  if (/^-?\d+([.,]\d+)?$/.test(t)) { const n = Math.round((Number(t.replace(',', '.')) + d) * 10) / 10; return n < 0 ? '0' : String(n).replace('.', ','); }
  if (/^[a-z]$/i.test(t)) { const c = String.fromCharCode(t.charCodeAt(0) + d); return /^[a-z]$/i.test(c) ? c : t; }
  return t;
}
