import { pick } from '../edition';
// ==========================================
// ÉTAT DE DÉPART : application vide (aucun exercice, aucune pesée). Tout nouveau champ doit avoir sa valeur ici.
// ==========================================
export const INITIAL_STATE = {
  heroName: pick('Dresseur Rondoudou', ''),
  startWeightKg: pick(84, 75),
  userWeightKg: pick(82, 75),
  targetWeightKg: 75,
  coach: { sessionsPerWeek: 2, sessionMinutes: 60, volleyDays: pick([4, 5], []), matchDates: [], deloadWeeks: [], cycleWeeks: 0, cycleStart: null, weeklyClaimed: [], splitMode: 'auto', gymSlots: {}, gymSkips: [] },
  weightHistory: [],
  muscleMode: 'simple',                         // suivi des muscles : 'simple' (5 grands groupes), 'optimized' (14 muscles précis) ou 'pro' (14 muscles + portions, 4.66)
  onboarded: false,
  voiceNextSeen: false,
  gameBest: 0,                                  // record du jeu pendant le repos (4.28 : sauvegardé et montré aux amis)
  friendsPhotoShare: false,                     // montrer ma dernière photo de séance à mes amis (choix explicite, désactivé au départ)
  taggedSeenAt: '',                             // date ISO de la dernière visite de Souvenirs (pastille des photos où l'on m'a tagué)                         // onglet « Prochaine séance » de la dictée ouvert au moins une fois (sinon pastille sur le micro)
  aiConsent: false,
  friendsOn: false,                             // amis activés (vaut pour tous les appareils du compte)                             // coach intelligent (API Claude) activé par la personne                             // l'assistant d'accueil a été fait (ou passé)
  xp: 0,
  streak: 0,
  soundEnabled: true,
  xpWeeks: {},                                  // EXP gagnée par semaine (clé = lundi AAAA-MM-JJ), pour la courbe du Bilan
  xpDaily: { date: '', earned: 0 },             // EXP gagnée aujourd'hui (plafond du jour)
  rankTrials: [],                               // niveaux des rangs dont l'épreuve est réussie
  cosmetics: { theme: pick('rose', 'ardoise'), accessory: 'none', title: '' },
  avatar: null, // avatar des animations (4.39, anim/avatar.js) : null = personnage par défaut
  avatarOwned: [],
  bodyHero: false,                              // 4.80 : personnage dans le grand rond de l'accueil (option, éteinte par défaut)
  cardPose: 'base',                             // 4.85 : posture du personnage sur « Ma carte » (anim/cardPoses.js)
  bodyHeroNoAsk: false,                         // « Ne plus me demander » après la personnalisation du personnage
  privacyConsent: null, // 4.47 : { version, at } : accord sur la politique de confidentialité (comptes en ligne) // objets achetés dans la boutique de l'avatar (4.40, anim/shop.js)
  animFlags: [],                                // animations signalées comme fausses : { id, animId, view, name, at }
  sessionTimes: [],                             // 4.75 : durée réelle des séances guidées ({ id, date, min, est, set, change, start }, coach/sessionTiming.js)
  maxRecords: {},                               // records réels saisis dans l'onglet « Mes maxima » (clé = id de l'exercice)
  unlockedAchievements: [],
  claimedChallenges: [],
  quests: []
};
