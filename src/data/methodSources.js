// Formes de séries et objectifs : études retrouvées en ligne le 02/11/2026.
// ✔ = résultat lu dans le résumé publié ; ◐ = référence réelle, chiffres lus dans un résumé secondaire (à vérifier dans l'article).
// Ne jamais ajouter de source sans l'avoir retrouvée en ligne.
export const METHOD_SOURCES = {
  krzysztofik2019: { mark: '✔', ref: 'Krzysztofik et al. 2019, Int J Environ Res Public Health (revue systématique)', finding: 'Méthodes avancées (dégressives, repos-pause, supersets, pyramides…) : utiles pour varier et gagner du temps, preuves insuffisantes pour des consignes précises.', url: 'https://pubmed.ncbi.nlm.nih.gov/31817252/' },
  advanced2026: { mark: '◐', ref: 'Méta-analyse 2026, adultes entraînés (J Funct Morphol Kinesiol)', finding: 'Pas de supériorité générale des systèmes avancés sur les séries classiques ; petit avantage possible du repos-pause pour le muscle.', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12922048/' },
  coleman2022: { mark: '✔', ref: 'Coleman et al. 2022, Int J Strength Cond (méta-analyse)', finding: 'Dégressives contre séries classiques : différence de muscle négligeable (taille d’effet 0,08), mais plus rapides.', url: 'https://doaj.org/article/11aedadd407647bd869d527e5fdf64a3' },
  sodal2023: { mark: '✔', ref: 'Sødal et al. 2023, Sports Medicine (méta-analyse)', finding: 'Dégressives : autant de muscle que des séries classiques, certaines en deux à trois fois moins de temps.', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10390395/' },
  angleri2017: { mark: '✔', ref: 'Angleri et al. 2017, Eur J Appl Physiol', finding: 'Pyramide montante, dégressives et séries classiques à volume égal pendant 12 semaines : mêmes gains de muscle (+7,5 à 7,8 %) et de force.', url: 'https://bv.fapesp.br/en/publicacao/128339/crescent-pyramid-and-drop-set-systems-do-not-promote-greater' },
  prestes2019: { mark: '✔', ref: 'Prestes et al. 2019, J Strength Cond Res', finding: 'Repos-pause chez des pratiquants entraînés : force comparable, plus d’endurance musculaire et de muscle aux cuisses (petit échantillon).', url: 'https://pubmed.ncbi.nlm.nih.gov/28617715/' },
  enes2021: { mark: '✔', ref: 'Enes et al. 2021, Appl Physiol Nutr Metab', finding: 'À volume égal, repos-pause et dégressives : même muscle que les séries classiques ; plus de force avec le repos-pause.', url: 'https://pubmed.ncbi.nlm.nih.gov/34260860/' },
  latella2019: { mark: '✔', ref: 'Latella et al. 2019, Sports Medicine (méta-analyse, 25 études)', finding: 'Séries fractionnées : la vitesse, la puissance et la force baissent moins au cours de la séance.', url: 'https://pmc.ncbi.nlm.nih.gov/articles/pmid/31506904' },
  davies2021: { mark: '◐', ref: 'Davies et al. 2021 (revue systématique, effets à long terme)', finding: 'Séries fractionnées et classiques : mêmes gains de force, de puissance et de vitesse sur la durée.', url: 'https://edisciplinas.usp.br/pluginfile.php/8499875/mod_resource/content/0/intervalo_entre_repeticoes_forca_hipertrofia_davies_2021.pdf' },
  robbins2010: { mark: '✔', ref: 'Robbins et al. 2010, J Strength Cond Res', finding: 'Supersets de muscles opposés (développé + tirage) : plus de travail par minute que des séries classiques.', url: 'https://vuir.vu.edu.au/6830/' },
  zhang2025: { mark: '◐', ref: 'Zhang et al. 2025 (méta-analyse sur les supersets)', finding: 'Supersets : séances plus courtes, gains de force et de muscle comparables aux séries classiques ; muscles opposés préférables.', url: 'https://www.fisiologiadelejercicio.com/wp-content/uploads/2025/11/The-Acute-and-Chronic-Effects-of-Superset.pdf' },
  wolf2023: { mark: '◐', ref: 'Wolf et al. 2023 et revue 2025 (amplitude et longueur du muscle)', finding: 'Amplitude complète en général préférable ; travailler en position étirée paraît favorable au muscle.', url: 'https://www.strongerbyscience.com/stretch-mediated-hypertrophy/' },
  helms2018: { mark: '✔', ref: 'Helms et al. 2018, Frontiers in Physiology', finding: 'Régler la charge au ressenti (RPE) ou au % du max : mêmes progrès, petit avantage de force possible avec le ressenti.', url: 'https://www.frontiersin.org/articles/10.3389/fphys.2018.00247/text' },
  grgic2017: { mark: '✔', ref: 'Grgic et al. 2017, PeerJ (méta-analyse)', finding: 'Périodisation linéaire ou ondulante : mêmes gains de muscle.', url: 'https://peerj.com/articles/3695' },
  schoenfeld2017: { mark: '✔', ref: 'Schoenfeld, Ogborn et Krieger 2017, J Sports Sci (méta-analyse)', finding: 'Plus de séries par semaine pour un muscle = plus de muscle, de façon graduelle.', url: 'https://researchgate.net/profile/Brad-Schoenfeld/publication/305455324_Dose-response_relationship_between_weekly_resistance_training_volume_and_increases_in_muscle_mass_A_systematic_review_and_meta-analysis/links/59dc0269458515e9ab4527d6/Dose-response-relationship-between-weekly-resistance-training-volume-and-increases-in-muscle-mass-A-systematic-review-and-meta-analysis.pdf' },
  // 4.65 : objectifs sport, explosivité, souplesse, santé (résumés lus sur Europe PMC le 21/12/2026)
  suchomel2016: { mark: '✔', ref: 'Suchomel, Nimphius et Stone 2016, Sports Medicine (revue)', finding: 'Plus de force musculaire va avec de meilleures qualités de force-vitesse et de meilleures performances sportives ; peu de choses remplacent la force.', url: 'https://pubmed.ncbi.nlm.nih.gov/26838985/' },
  lauersen2014: { mark: '✔', ref: 'Lauersen, Bertelsen et Andersen 2014, Br J Sports Med (méta-analyse d’essais)', finding: 'La musculation divise environ par trois le risque de blessure sportive (RR 0,32) ; les étirements n’ont pas d’effet net.', url: 'https://pubmed.ncbi.nlm.nih.gov/24100287/' },
  markovic2007: { mark: '✔', ref: 'Markovic 2007, Br J Sports Med (méta-analyse)', finding: 'La pliométrie améliore nettement la hauteur du saut vertical chez les personnes en bonne santé (ex. +4,7 % au squat jump).', url: 'https://pubmed.ncbi.nlm.nih.gov/17347316/' },
  alizadeh2023: { mark: '✔', ref: 'Alizadeh et al. 2023, Sports Medicine (méta-analyse)', finding: 'La musculation augmente l’amplitude des articulations (taille d’effet 0,73), autant que les étirements ; s’étirer en plus n’est pas forcément utile.', url: 'https://pubmed.ncbi.nlm.nih.gov/36622555/' },
  bull2020: { mark: '✔', ref: 'Bull et al. 2020, Br J Sports Med (recommandations OMS 2020)', finding: 'Renforcement musculaire régulier recommandé à tous les âges.', url: 'https://pubmed.ncbi.nlm.nih.gov/33239350/' },
  sherrington2019: { mark: '✔', ref: 'Sherrington et al. 2019, Cochrane (108 essais, 23 407 personnes de plus de 60 ans)', finding: 'L’exercice réduit les chutes de 23 % ; les exercices d’équilibre et fonctionnels de 24 %.', url: 'https://pubmed.ncbi.nlm.nih.gov/30703272/' },
  peterson2011: { mark: '✔', ref: 'Peterson, Sen et Gordon 2011, Med Sci Sports Exerc (méta-analyse)', finding: 'Chez les plus de 50 ans, la musculation fait gagner en moyenne 1,1 kg de masse maigre.', url: 'https://pubmed.ncbi.nlm.nih.gov/20543750/' },
  byrne2016: { mark: '✔', ref: 'Byrne et al. 2016, Sports Medicine (revue systématique)', finding: 'Avec l’âge, la puissance (force × vitesse) est liée à l’autonomie ; dix études trouvent l’entraînement en puissance supérieur pour la puissance ou les gestes du quotidien.', url: 'https://pubmed.ncbi.nlm.nih.gov/26893098/' },
  robinson2024: { mark: '◐', ref: 'Robinson et al. 2024, Sports Medicine (méta-analyse)', finding: 'Finir les séries plus près de l’échec fait plus de muscle ; la force, elle, progresse de façon semblable sur une large plage.', url: 'https://biolayne.com/reps/issue-32/the-failure-factor-the-relationship-between-proximity-to-failure-and-strength-and-hypertrophy/' },
};

// Ce que le coach met en place pour chaque type d'objectif, et les études sur lesquelles il s'appuie
export const GOAL_GUIDES = {
  strength: {
    label: 'Plus de force sur un exercice', group: 'Un exercice', help: 'Un max visé (ou juste progresser) sur un exercice précis.',
    points: [
      'Séries lourdes (environ 3 à 6 répétitions) en séries classiques : aucune autre forme n’a montré plus de force sur la durée (séries fractionnées : mêmes gains, Davies 2021).',
      'Pas besoin d’aller à l’échec pour la force : garde 1 à 2 répétitions en réserve.',
      'La charge suit ton ressenti et tes meilleures séries (max estimé), séance après séance.',
    ],
    sources: ['robinson2024', 'davies2021', 'helms2018'],
  },
  muscle: {
    label: 'Plus de muscle sur un groupe', group: 'Mon corps', help: 'Faire grossir un groupe : pectoraux, dos, jambes…',
    points: [
      'Une série de plus sur les exercices de ce groupe : le muscle grossit avec le nombre de séries par semaine (repère : 10 ou plus).',
      'Séries proches de l’échec (0 à 2 répétitions en réserve) sur les exercices d’isolation.',
      'Si ta séance est courte : séries dégressives et supersets pour faire ce volume sans l’allonger (même résultat en moins de temps).',
    ],
    sources: ['schoenfeld2017', 'robinson2024', 'sodal2023', 'enes2021'],
  },
  reps: {
    label: 'Plus de répétitions sur un exercice', group: 'Un exercice', help: 'Ex. 15 pompes, ou 3 répétitions à 100 kg au squat.',
    points: [
      'Avec une charge visée et peu de répétitions (ex. 3 à 100 kg) : c’est un objectif de force, travaillé avec des séries lourdes.',
      'Repos-pause sur cet exercice : il a donné plus d’endurance musculaire que des séries classiques (petite étude chez des pratiquants entraînés).',
      'Les répétitions de chaque série montent avant l’aide ou la charge.',
    ],
    sources: ['prestes2019', 'enes2021'],
  },
  weight: {
    label: 'Poids visé (perdre ou prendre)', group: 'Mon corps', help: 'Le coach adapte ton profil de travail et ton cardio.',
    points: [
      'Garder la musculation (au moins 6 séries par semaine et par groupe) pour conserver le muscle pendant la perte de poids.',
      'Si tu manques de temps : supersets, pour des séances plus courtes avec le même travail.',
      'Le déficit vient surtout de l’alimentation : suis tes calories dans le Coach (Poids et santé).',
    ],
    sources: ['zhang2025', 'robbins2010'],
  },
  general: {
    label: 'Forme générale', group: 'Ma santé', help: 'Pas de but précis : rester régulier.',
    points: [
      'Séries classiques : à volume égal, les autres formes donnent des résultats proches ; la régularité compte le plus.',
      'Envie de variété (pyramides, dégressives…) ? Demande-la au coach ou choisis « Variée » dans les réglages : c’est possible, juste pas plus efficace.',
    ],
    sources: ['krzysztofik2019', 'angleri2017', 'grgic2017'],
  },
  sport: {
    label: 'Progresser dans mon sport', group: 'Ma performance', help: 'Les exercices de ton sport : force, sauts, prévention.',
    points: [
      'Le coach ajoute les exercices de ton sport (force et prévention des blessures) et en met 2 dans chaque séance où ils ont leur place.',
      'Si ton sport demande de sauter ou d’accélérer : des séances avec des sauts, au bon nombre par semaine.',
      'La force reste la base : plus de force va avec de meilleures performances, et la musculation réduit les blessures.',
    ],
    sources: ['suchomel2016', 'lauersen2014', 'markovic2007'],
  },
  power: {
    label: 'Plus d’explosivité (sauter, sprinter)', group: 'Ma performance', help: 'Sauter plus haut, partir plus vite.',
    points: [
      'Deux séances par semaine commencent par des sauts (frais, après l’échauffement, nombre de sauts limité).',
      'Le premier gros exercice de chaque séance se fait en version explosive : moins de répétitions, monter le plus vite possible, loin de l’échec.',
      'La force compte aussi : garde tes exercices lourds.',
    ],
    sources: ['markovic2007', 'suchomel2016'],
  },
  mobility: {
    label: 'Gagner en souplesse', group: 'Mon corps', help: 'Plus d’amplitude, par la musculation.',
    points: [
      'Des exercices en grande amplitude (soulevé de terre roumain, squat bulgare, squat goblet, pull-over) : 2 par séance.',
      'Toujours l’amplitude complète, en contrôlant le bas du mouvement : la musculation fait gagner autant de souplesse que les étirements.',
    ],
    sources: ['alizadeh2023'],
  },
  health: {
    label: 'Santé et autonomie (bien vieillir)', group: 'Ma santé', help: 'Garder ses muscles, son équilibre et sa vitalité.',
    points: [
      'Les grands mouvements de la vie de tous les jours : s’accroupir, monter une marche (équilibre), tirer, pousser, gainage. Ceux qui manquent sont ajoutés.',
      'Du renforcement régulier, à tout âge : il garde le muscle et réduit les chutes.',
      'Après 60 ans : un exercice par séance en version « rapide » (monter vite, descendre contrôlé), car la puissance compte pour l’autonomie.',
    ],
    sources: ['bull2020', 'sherrington2019', 'peterson2011', 'byrne2016'],
  },
};
/** Ordre des groupes dans le choix de l'objectif (4.65 : choix rangé, pas une longue liste). */
export const GOAL_GROUPS = ['Un exercice', 'Mon corps', 'Ma performance', 'Ma santé'];
