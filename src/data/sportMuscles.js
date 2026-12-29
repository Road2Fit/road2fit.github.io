import { fullName } from './shortNames';
// 4.67 (Gabin : « compter les séances de sport dans l'équilibre des muscles, au prorata de ce que ça utilise, pour tous les
// sports et le cardio ») : muscles sollicités par chaque activité cardio / sport du catalogue.
// Poids par muscle précis (les 14 du mode avancé) : 1 = très sollicité, 0,5 = sollicité, 0,25 = un peu.
// Les muscles cités viennent des études de SPORT_MUSCLE_SOURCES (plus bas) quand il y en a (course, vélo, volley) ;
// pour les activités sans étude, c'est un repère d'après le geste (biomécanique simple), signalé comme tel.
// ⚠️ Aucune étude ne convertit une heure de sport en « séries de musculation » : SETS_PER_HOUR est un repère de l'appli,
// volontairement bas (le sport fait travailler les muscles, mais il les fait beaucoup moins grossir qu'une série proche de l'échec).

/** Séries « équivalentes » comptées par heure de sport pour un muscle de poids 1, à effort moyen (ressenti 6). */
export const SETS_PER_HOUR = 1.5;

const P = {
  run: { Mollets: 1, Quadriceps: 1, 'Ischio-jambiers': 0.5, Fessiers: 0.5, Hanches: 0.25 }, // Hamner 2010 : quadriceps et mollets en premier
  sprint: { Mollets: 1, Quadriceps: 1, 'Ischio-jambiers': 1, Fessiers: 1, Hanches: 0.25 },
  trail: { Quadriceps: 1, Mollets: 1, Fessiers: 0.5, 'Ischio-jambiers': 0.5, Hanches: 0.25 },
  walk: { Mollets: 0.5, Quadriceps: 0.25, Fessiers: 0.25 },
  hike: { Quadriceps: 0.5, Fessiers: 0.5, Mollets: 0.5, 'Ischio-jambiers': 0.25 },
  uphill: { Fessiers: 1, Quadriceps: 0.5, Mollets: 0.5, 'Ischio-jambiers': 0.25 },
  nordic: { Quadriceps: 0.25, Fessiers: 0.25, Mollets: 0.5, Dos: 0.25, Triceps: 0.25, Épaules: 0.25 },
  stairs: { Quadriceps: 1, Fessiers: 1, Mollets: 0.5, 'Ischio-jambiers': 0.25 },
  bike: { Quadriceps: 1, // Naruse 2023 : le vélo fait grossir les vastes, pas les mollets
    Fessiers: 0.5, 'Ischio-jambiers': 0.25, Mollets: 0.25 },
  ebike: { Quadriceps: 0.5, Fessiers: 0.25 },
  assault: { Quadriceps: 1, Fessiers: 0.5, Épaules: 0.25, Dos: 0.25, Triceps: 0.25, Pectoraux: 0.25 },
  elliptical: { Quadriceps: 0.5, Fessiers: 0.5, 'Ischio-jambiers': 0.25, Mollets: 0.25, Dos: 0.25, Épaules: 0.25 },
  row: { Quadriceps: 1, Dos: 1, Fessiers: 0.5, 'Ischio-jambiers': 0.5, Lombaires: 0.5, Biceps: 0.25, 'Avant-bras': 0.25 },
  skierg: { Dos: 1, Triceps: 0.5, Abdominaux: 0.5, Épaules: 0.25, Quadriceps: 0.25, Fessiers: 0.25 },
  rope: { Mollets: 1, Quadriceps: 0.25, Épaules: 0.25, 'Avant-bras': 0.25 },
  hiit: { Quadriceps: 0.5, Fessiers: 0.5, Abdominaux: 0.5, Pectoraux: 0.25, Épaules: 0.25, Mollets: 0.25 },
  boxing: { Épaules: 1, Triceps: 0.5, Obliques: 0.5, Pectoraux: 0.25, Abdominaux: 0.25, Mollets: 0.25 },
  volley: { Quadriceps: 1, // Rokito 1998 : deltoïde antérieur et coiffe très actifs à l'attaque et au service ; sauts = jambes
    Mollets: 1, Épaules: 1, Fessiers: 0.5, Abdominaux: 0.5, Obliques: 0.25, Dos: 0.25, Pectoraux: 0.25, Lombaires: 0.25 },
  beachVolley: { Quadriceps: 1, Mollets: 1, Fessiers: 1, Épaules: 1, Abdominaux: 0.5, Obliques: 0.25, Dos: 0.25, 'Ischio-jambiers': 0.25 },
  football: { Quadriceps: 1, 'Ischio-jambiers': 1, Hanches: 1, Fessiers: 0.5, Mollets: 0.5, Abdominaux: 0.25, Obliques: 0.25 },
  basket: { Quadriceps: 1, Mollets: 1, Fessiers: 0.5, 'Ischio-jambiers': 0.5, Hanches: 0.5, Épaules: 0.25, Abdominaux: 0.25 },
  handball: { Quadriceps: 1, Épaules: 1, Fessiers: 0.5, 'Ischio-jambiers': 0.5, Mollets: 0.5, Hanches: 0.5, Obliques: 0.5, Triceps: 0.25, Pectoraux: 0.25 },
  rugby: { Quadriceps: 1, Fessiers: 1, 'Ischio-jambiers': 0.5, Dos: 0.5, Épaules: 0.5, Pectoraux: 0.5, Lombaires: 0.5, Abdominaux: 0.5, Hanches: 0.25 },
  teamLight: { Quadriceps: 0.5, Mollets: 0.5, Fessiers: 0.5, Épaules: 0.25, 'Ischio-jambiers': 0.25 },
  racket: { Quadriceps: 0.5, Fessiers: 0.5, Mollets: 0.5, Hanches: 0.5, Épaules: 0.5, Obliques: 0.5, 'Avant-bras': 0.5, Pectoraux: 0.25, 'Ischio-jambiers': 0.25 },
  pingpong: { Quadriceps: 0.25, Mollets: 0.25, Épaules: 0.25, 'Avant-bras': 0.25, Obliques: 0.25 },
  hockey: { Quadriceps: 1, Fessiers: 1, Hanches: 1, 'Ischio-jambiers': 0.5, Obliques: 0.5, Lombaires: 0.25, 'Avant-bras': 0.25 },
  bat: { Obliques: 0.5, Épaules: 0.5, Quadriceps: 0.25, Fessiers: 0.25, 'Avant-bras': 0.25 },
  swim: { Dos: 1, Épaules: 1, Triceps: 0.5, Pectoraux: 0.5, Abdominaux: 0.25, Quadriceps: 0.25, Fessiers: 0.25 },
  waterpolo: { Épaules: 1, Dos: 1, Quadriceps: 0.5, Hanches: 0.5, Pectoraux: 0.5, Triceps: 0.5, Abdominaux: 0.25 },
  aqua: { Quadriceps: 0.25, 'Ischio-jambiers': 0.25, Fessiers: 0.25, Épaules: 0.25 },
  paddle: { Dos: 1, Épaules: 0.5, Obliques: 0.5, Biceps: 0.25, 'Avant-bras': 0.25, Abdominaux: 0.25 },
  sup: { Dos: 0.5, Obliques: 0.5, Abdominaux: 0.5, Épaules: 0.25, Quadriceps: 0.25, Mollets: 0.25 },
  surf: { Dos: 0.5, Épaules: 0.5, Triceps: 0.25, Lombaires: 0.25, Quadriceps: 0.25 },
  windsurf: { 'Avant-bras': 0.5, Dos: 0.5, Lombaires: 0.25, Quadriceps: 0.25, Abdominaux: 0.25 },
  climb: { Dos: 1, 'Avant-bras': 1, Biceps: 0.5, Épaules: 0.5, Abdominaux: 0.25, Mollets: 0.25 },
  ferrata: { 'Avant-bras': 0.5, Dos: 0.5, Quadriceps: 0.5, Fessiers: 0.25, Mollets: 0.25 },
  mountain: { Quadriceps: 1, Fessiers: 0.5, Mollets: 0.5, 'Ischio-jambiers': 0.25, Lombaires: 0.25 },
  ski: { Quadriceps: 1, Fessiers: 0.5, Hanches: 0.5, Abdominaux: 0.25, Mollets: 0.25 },
  skiXc: { Quadriceps: 0.5, Fessiers: 0.5, Dos: 0.5, Triceps: 0.5, Abdominaux: 0.5, Épaules: 0.25, Mollets: 0.25 },
  skate: { Quadriceps: 1, Fessiers: 1, Hanches: 1, Mollets: 0.25 },
  dance: { Mollets: 0.5, Quadriceps: 0.5, Fessiers: 0.5, Abdominaux: 0.25 },
  step: { Quadriceps: 1, Fessiers: 0.5, Mollets: 0.5 },
  parkour: { Quadriceps: 1, Fessiers: 0.5, Mollets: 0.5, Dos: 0.5, Épaules: 0.5, Triceps: 0.25, 'Avant-bras': 0.25 },
  ropes: { Épaules: 1, 'Avant-bras': 0.5, Abdominaux: 0.5, Biceps: 0.25, Quadriceps: 0.25 },
  sled: { Quadriceps: 1, Fessiers: 1, Mollets: 0.5, 'Ischio-jambiers': 0.25 },
  trampoline: { Mollets: 0.5, Quadriceps: 0.5, Abdominaux: 0.25 },
  horse: { Hanches: 0.5, Abdominaux: 0.25, Quadriceps: 0.25, Lombaires: 0.25 },
  board: { Quadriceps: 0.25, Mollets: 0.25, Fessiers: 0.25 },
  calm: { Fessiers: 0.25, Mollets: 0.25 },
  golf: { Obliques: 0.5, Lombaires: 0.25, Fessiers: 0.25 },
  classe: { Quadriceps: 0.25, Fessiers: 0.25, Abdominaux: 0.25, Épaules: 0.25 },
};

/** Profil de chaque activité (identifiant du catalogue, sinon mode cardio). */
const BY_ID = {
  running_endurance: 'run', fp_treadmill: 'run', running_interval: 'sprint', brisk_walk: 'walk', incline_walk: 'uphill',
  fp_hiking: 'hike', fp_trail: 'trail', fp_orienteering: 'trail', fp_nordic: 'nordic', fp_snowshoe: 'hike', fp_mountaineering: 'mountain',
  fp_stairs: 'stairs', fp_climbmill: 'stairs',
  fp_bike: 'bike', fp_recumbent: 'bike', fp_road_bike: 'bike', fp_mtb: 'bike', fp_city_bike: 'bike', fp_spinning: 'bike', fp_aquabike: 'bike', fp_ebike: 'ebike',
  fp_assault_bike: 'assault', fp_elliptical: 'elliptical', fp_arc_trainer: 'elliptical', fp_versaclimber: 'stairs', fp_rower: 'row', fp_rowing_out: 'row', fp_skierg: 'skierg', fp_jumprope: 'rope',
  fp_hiit: 'hiit', fp_circuit: 'hiit', fp_boxing: 'boxing', fp_cardio_boxing: 'boxing',
  volleyball: 'volley', fp_beach_volley: 'beachVolley',
  fp_football: 'football', fp_futsal: 'football', fp_beach_soccer: 'football', fp_gaelic: 'football',
  fp_basket: 'basket', fp_basket3x3: 'basket', fp_netball: 'basket', fp_korfball: 'basket',
  fp_handball: 'handball', fp_tchoukball: 'handball',
  fp_rugby15: 'rugby', fp_rugby7: 'rugby', fp_american_football: 'rugby',
  fp_ultimate: 'teamLight', fp_dodgeball: 'teamLight', fp_kinball: 'teamLight',
  fp_field_hockey: 'hockey', fp_ice_hockey: 'hockey', fp_roller_hockey: 'hockey', fp_floorball: 'hockey', fp_lacrosse: 'hockey',
  fp_baseball: 'bat', fp_cricket: 'bat',
  fp_tennis: 'racket', fp_badminton: 'racket', fp_squash: 'racket', fp_padel: 'racket', fp_pickleball: 'racket', fp_pelote: 'racket',
  fp_tabletennis: 'pingpong', fp_petanque: 'calm',
  fp_swim: 'swim', fp_open_water: 'swim', fp_waterpolo: 'waterpolo', fp_aquagym: 'aqua', fp_aquajogging: 'aqua', fp_snorkeling: 'calm',
  fp_kayak: 'paddle', fp_sup: 'sup', fp_surf: 'surf', fp_windsurf: 'windsurf', fp_sailing: 'windsurf',
  fp_climbing: 'climb', fp_via_ferrata: 'ferrata', fp_parkour: 'parkour',
  fp_ski_alpine: 'ski', fp_snowboard: 'ski', fp_ski_xc: 'skiXc', fp_ice_skating: 'skate', fp_roller: 'skate',
  fp_skateboard: 'board', fp_scooter: 'board', fp_horse: 'horse', fp_golf: 'golf',
  fp_step: 'step', fp_zumba: 'dance', fp_aerobic: 'dance', fp_dance: 'dance', fp_trampoline: 'trampoline',
  fp_battle_ropes: 'ropes', fp_sled: 'sled', fp_group_class: 'classe',
};
const BY_MODE = { run: 'run', interval: 'sprint', walk: 'walk', incline_walk: 'uphill', hike: 'hike', trail: 'trail', nordic: 'nordic',
  bike: 'bike', assault_bike: 'assault', elliptical: 'elliptical', rower: 'row', stairs: 'stairs', skierg: 'skierg', jumprope: 'rope',
  hiit: 'hiit', boxing: 'boxing', volleyball: 'volley', group_class: 'classe' };
// exercice perso sans fiche : d'après son nom
const BY_NAME = [
  [/beach/i, 'beachVolley'], [/volley/i, 'volley'], [/foot|soccer/i, 'football'], [/basket/i, 'basket'], [/hand/i, 'handball'],
  [/rugby/i, 'rugby'], [/tennis de table|ping/i, 'pingpong'], [/tennis|badminton|squash|padel/i, 'racket'], [/hockey/i, 'hockey'],
  [/nata|nage|swim/i, 'swim'], [/escalade|grimpe|bloc/i, 'climb'], [/boxe|box|judo|karat|lutte|mma|combat|taekwondo/i, 'boxing'],
  [/danse|dance|zumba/i, 'dance'], [/ski/i, 'ski'], [/v[ée]lo|cycl|bike|spinning/i, 'bike'], [/rame|aviron|row/i, 'row'],
  [/marche|walk/i, 'walk'], [/course|run|footing|jogging/i, 'run'],
];

export const SPORT_PROFILES = P;
export const SPORT_PROFILE_OF_ID = BY_ID;

/** Muscles sollicités par une activité { catalogId, cardioMode, name } : { muscle : poids } ({} si inconnue). */
export function sportMusclesOf(q) {
  if (!q) return {};
  const key = BY_ID[q.catalogId] || BY_ID[q.cardioMode] || BY_MODE[q.cardioMode] || (BY_NAME.find(([re]) => re.test(fullName(q.name))) || [])[1];
  return key ? P[key] : {};
}

/** Études retrouvées sur Europe PMC (21/12/2026). Aucune ne convertit le sport en séries : c'est le repère de l'appli. */
export const SPORT_MUSCLE_SOURCES = [
  { id: 'hamner2010', short: 'Hamner 2010', text: 'Course à pied (simulation de 92 muscles) : les quadriceps et les mollets (soléaire, gastrocnémiens) sont les principaux moteurs. J Biomech, PMID 20691972.' },
  { id: 'naruse2023', short: 'Naruse 2023', text: 'Vélo, 12 semaines : les vastes (quadriceps) grossissent d’environ 7 %, les mollets ne changent pas. Physiol Rep, PMID 37606179.' },
  { id: 'rokito1998', short: 'Rokito 1998', text: 'Volley : à l’attaque et au service, le deltoïde antérieur et la coiffe des rotateurs travaillent fort, moins au service. J Shoulder Elbow Surg, PMID 9658351.' },
  { id: 'konopka2014', short: 'Konopka 2014', text: 'L’endurance fait aussi grossir le muscle, contrairement à l’idée reçue : c’est un vrai travail musculaire, mais on le compte moins qu’une série de musculation. Exerc Sport Sci Rev, PMID 24508740.' },
  { id: 'schumann2022', short: 'Schumann 2022', text: 'Méta-analyse de 43 études : ajouter de l’endurance à la musculation ne freine pas la prise de muscle ni la force maximale. Sports Med, PMID 34757594.' },
  { id: 'wilson2012', short: 'Wilson 2012', text: 'Méta-analyse plus ancienne : endurance + musculation freinait les gains de muscle et de force avec la course, pas avec le vélo, d’autant plus que l’endurance était fréquente et longue. J Strength Cond Res, PMID 22002517.' },
];
