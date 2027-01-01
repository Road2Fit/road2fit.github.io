// Notes de version (« Nouveautés ») : la plus récente EN PREMIER. À compléter à chaque publication, en français simple :
// ce qui change pour la personne qui utilise l'appli, pas le détail technique. `version` doit être unique.
export const PATCH_NOTES = [
  {
    version: '5.9.1',
    date: '2027-01-01',
    title: 'Le logo ramène à la séance',
    items: ['Touche le logo R2F en haut de l’écran : tu reviens à ta séance, où que tu sois dans l’appli.'],
  },
  {
    version: '5.9',
    date: '2027-01-01',
    title: 'Réglages en tuiles et nouvel accueil',
    items: [
      'Coach → Réglages tient presque sur un écran : une tuile par réglage, avec ta valeur actuelle. Touche-la pour la changer.',
      'Ma semaine : touche un jour, puis choisis salle, sport ou repos. La durée et le nombre de séances sont juste en dessous.',
      'Rien n’a disparu : les calories sont dans « Mon corps », les exercices pour ton sport avec les sauts, les sources dans « Coach IA ».',
      'Corrigé : le pull-over à la poulie ne passe plus en premier. Le coach met les gros exercices d’abord et regroupe ceux à la poulie.',
      'La page de connexion a un nouveau décor : une route néon qui file vers l’horizon.',
    ],
  },
  {
    version: '5.8',
    date: '2027-01-01',
    title: 'L’appli apprend du coach IA',
    items: [
      'Quand le coach IA corrige une séance, l’appli retient la correction et l’applique ensuite toute seule, sans internet.',
      'Le coach IA relit donc surtout tes premières séances. Il revient si tes objectifs, tes douleurs ou tes exercices changent, et pour un contrôle toutes les 6 semaines.',
      'Dans la mémoire du coach, tu vois ce que l’appli applique toute seule et tu peux l’effacer. Annuler une correction annule aussi la règle.',
      'Tu veux quand même un avis ? Le bouton est dans « Avis du coach ».',
    ],
  },
  {
    version: '5.7',
    date: '2027-01-01',
    title: 'Le coach relit ses séances et les corrige',
    items: [
      'Objectif de force sur un exercice : le coach te prévoit des séries lourdes sur cet exercice, même pendant un cycle « hypertrophie ». La note de la séance en tient compte.',
      'Avant de te montrer une séance, le coach la critique : charge, séries de la semaine par muscle, sauts, exercice qui manque. Il corrige et t’explique pourquoi dans « Avis du coach ».',
      'Si tu l’acceptes, le coach IA la relit aussi et retient ses conclusions pour les séances suivantes. Tu peux annuler ses corrections, effacer ses conclusions ou couper la relecture.',
      'Séance que tu as modifiée : le coach propose ses corrections, rien ne change sans ton accord.',
    ],
  },
  {
    version: '5.6',
    date: '2027-01-01',
    title: 'Glisse tes exercices pour changer l’ordre',
    items: [
      'Dans « Modifier les exercices », attrape un exercice par les points à gauche et glisse-le vers le haut ou le bas. Les autres s’écartent, et la liste défile toute seule près des bords de l’écran.',
      'Les flèches « Monter » et « Descendre » sont retirées.',
    ],
  },
  {
    version: '5.5.1',
    date: '2027-01-01',
    title: '« Modifier les exercices » ne change plus rien tout seul',
    items: [
      'Toucher « Modifier les exercices » garde la séance telle quelle : mêmes séries, mêmes charges et même façon de travailler. Avant, le pull-over rapide redevenait un exercice normal, plus lourd.',
      'Les supersets des séances courtes sont gardés aussi.',
      'Pull-over rapide : les boutons du crayon (charge, séries, reps) changent exactement ce qui est affiché.',
    ],
  },
  {
    version: '5.5',
    date: '2027-01-01',
    title: 'Lancers de ballon : oui ou non',
    items: [
      'Nouveau réglage dans Coach → Réglages → Où tu t’entraînes : « Lancers de ballon possibles ». Mets « Non » si ça fait trop de bruit ou gêne les autres dans ta salle.',
      'Sur « Non », le coach ne propose plus de lancers. Au volley, un pull-over à la poulie, léger et très rapide, prend la place du lancer en début de séance.',
      'Tes exercices de lancer restent dans ta liste : tu peux toujours en mettre un toi-même. Le coach IA peut aussi changer ce réglage.',
    ],
  },
  {
    version: '5.4',
    date: '2027-01-01',
    title: 'Exercices à la poulie redessinés',
    items: [
      'Rotation externe bras levé, à la poulie et à l’élastique : animation refaite. Le coude reste fixe à hauteur d’épaule, l’avant-bras part vers la machine et monte à la verticale. Une vue de dos est ajoutée.',
      'Tirages verticaux et crunch à la poulie : la personne est maintenant face à la machine, comme en salle. Les tirages ont une vue de dos.',
      'Pallof press : on voit la machine sur le côté, de dessus et de face.',
      'Nouvelles vues de dessus pour les développés à la poulie et la rotation externe coude au corps, vue de face pour les face pulls assis et à genou.',
      'Tirage menton : les coudes s’arrêtent à hauteur d’épaule.',
    ],
  },
  {
    version: '5.3.2',
    date: '2027-01-01',
    title: '« Compétition » au lieu de « match »',
    items: [
      'Le coach parle maintenant de « compétition » partout : réglages, semaine, conseils et avis. Ça convient à tous les sports, pas seulement à ceux qui ont des matchs.',
      'Tes dates déjà enregistrées ne changent pas.',
    ],
  },
  {
    version: '5.3.1',
    date: '2027-01-01',
    title: 'Tirage et poussée équilibrés d’office',
    items: [
      'Le coach équilibre lui-même tirage (dos) et poussée (pectoraux, épaules), au lieu de te demander de le faire.',
      'Si ta durée voulue est plus courte que ton créneau de salle, il te le dit clairement. Il ne parle plus de séance « allégée » dans ce cas.',
      'Séances de 90 min : un peu plus de contenu, jusqu’à 9 exercices.',
    ],
  },
  {
    version: '5.3',
    date: '2027-01-01',
    title: 'Le coach fait des choix',
    items: [
      'Les séances que le coach compose seul visent au moins 8 sur 10. Avant, il empilait tout et se mettait lui-même 6,5.',
      '8 exercices au maximum, selon tes objectifs et ce que tu as le moins travaillé. Ce qui attend passe en priorité les fois suivantes.',
      'Si tu changes la séance ou imposes un thème, il le fait, et te prévient si c’est moins bien.',
      'La note est plus juste : commencer par les sauts ou ton objectif n’est plus compté comme une erreur.',
      'Les études utilisées sont dans la liste des sources du coach.',
    ],
  },
  {
    version: '5.2.1',
    date: '2026-12-31',
    title: 'Abducteurs : l’animation corrigée',
    items: [
      'Machine à abducteurs : l’animation se voit maintenant de dos, avec les fessiers en rouge et les coussins à l’extérieur des genoux. La vue de face reste disponible.',
      'Tous les exercices d’abducteurs montrent le côté des hanches et les fessiers, plus les cuisses.',
      'Exercices d’adducteurs vus de face : c’est l’intérieur des cuisses qui s’allume.',
    ],
  },
  {
    version: '5.2',
    date: '2026-12-31',
    title: 'Les réglages de tes machines',
    items: [
      'Siège, dossier, coussins… Note les crans de chaque machine la première fois, et retrouve-les en t’installant.',
      'Pendant la séance, ils s’affichent avant ta première série. Ensuite, ils restent dans le menu « … ».',
      'Ils sont aussi dans la fiche de l’exercice. Tu peux ajouter un réglage à toi, ou dire « rien à régler ».',
      'Machines guidées, Smith, poulies, vélo, rameur : chacune propose ses propres réglages.',
      'Tu peux aussi le dire au coach IA : « mon siège est au cran 4 au leg curl ».',
    ],
  },
  {
    version: '5.1.1',
    date: '2026-12-30',
    title: 'Ajouter un exercice, ce n’est pas l’avoir fait',
    items: [
      'Un exercice ajouté (par toi, le coach ou une séance à deux) n’apparaît plus comme fait aujourd’hui.',
      'Ceux déjà ajoutés sont corrigés aussi : journal, résumé du jour et totaux ne comptent que tes vraies séries.',
    ],
  },
  {
    version: '5.1',
    date: '2026-12-30',
    title: 'Ton compte dès la première page',
    items: [
      'L’appli s’ouvre sur « J’ai un compte, me connecter » ou « Créer un compte ». Plus besoin de chercher dans les réglages.',
      'Nouveau téléphone : connecte-toi et tes données reviennent, sans refaire les questions du début.',
      'Tu avais déjà des séances sans compte ? Elles restent accessibles, et rejoignent ton compte quand tu le crées.',
    ],
  },
  {
    version: '5.0.1',
    date: '2026-12-30',
    title: 'Une adresse pour nous écrire',
    items: [
      'Une question sur tes données ? L’adresse de contact est dans « Confidentialité et mentions légales ».',
    ],
  },
  {
    version: '5.0',
    date: '2026-12-30',
    title: 'L’appli se prépare à accueillir plus de monde',
    items: [
      'Créer un compte demande maintenant d’avoir 15 ans ou plus.',
      'Coach IA : 30 demandes par jour et 300 par mois et par personne, pour qu’il y en ait pour tous. Une recherche d’exercices compte toujours pour 5.',
      'Chaque compte a une place pour environ 500 photos. Si elle est pleine, tes nouvelles photos restent sur ton téléphone.',
      'Les rapports d’erreur s’effacent tout seuls au bout de 3 mois, les messages et signalements au bout de 12 mois.',
      'La page « Confidentialité et mentions légales » est plus précise : hébergeurs et services utilisés.',
    ],
  },
  {
    version: '4.99',
    date: '2026-12-30',
    title: 'Séance à deux : modifie-la et propose-la à ton ami',
    items: [
      'Ajoute, retire, échange un exercice ou change tes séries, puis touche « Envoyer » dans ta prochaine séance.',
      'Ton ami voit ce qui change et accepte ou refuse. S’il accepte, vous avez de nouveau la même séance.',
      'Les invitations et les modifications s’affichent sur l’écran principal, en plus de l’onglet Amis.',
      'Tant qu’il n’a pas répondu, sa séance ne bouge pas.',
      'Mettez l’appli à jour tous les deux.',
    ],
  },
  {
    version: '4.98.1',
    date: '2026-12-30',
    title: 'Changer un exercice ne change plus les autres',
    items: [
      'Échanger un exercice dans ta prochaine séance ne recalcule plus les charges et les répétitions des autres.',
      'Une séance à deux modifiée reste une séance à deux : mêmes séries et même repos.',
      'À deux, tes répétitions et tes charges sont maintenant exactement celles que le coach te propose d’habitude, même avec un objectif de force.',
    ],
  },
  {
    version: '4.98',
    date: '2026-12-30',
    title: 'Séance à deux : pour vos deux objectifs',
    items: [
      'La séance réunit les exercices de vos deux objectifs, placés en premier.',
      'Mêmes exercices et mêmes séries, mais chacun ses répétitions et ses charges.',
      'Repos plus long et identique pour vous deux : le temps de récupérer et de laisser passer l’autre.',
      'Tu choisis la durée en invitant ton ami. Le nombre d’exercices s’y adapte, sans maximum. Mettez l’appli à jour tous les deux.',
      'Les sauts sont possibles. L’haltérophilie et les figures aussi, si vous les avez tous les deux.',
    ],
  },
  {
    version: '4.97',
    date: '2026-12-30',
    title: 'Annuler une séance marche partout',
    items: [
      'Programme de ton coach : une séance annulée disparaît bien du jour, et attend le prochain jour libre.',
      'Une séance à deux passe maintenant avant le programme de ton coach, le jour où elle est prévue.',
      'Le coach IA annule aussi les séances ajoutées en plus et les séances personnalisées.',
      'Après une annulation, le coach vérifie que la séance a bien disparu et te dit quelle est la prochaine.',
    ],
  },
  {
    version: '4.96',
    date: '2026-12-30',
    title: 'Trois exercices de plus',
    items: [
      'Traction Tenue en Haut : on reste menton au-dessus de la barre, avec ou sans lest.',
      'Tractions Lestées avec Élastique : un lest à la ceinture, un élastique qui aide en bas.',
      'Chest Press Debout Machine : la presse à pectoraux qui se fait debout.',
      'Les trois ont leur animation et comptent dans l’équilibre des muscles.',
    ],
  },
  {
    version: '4.95',
    date: '2026-12-29',
    title: 'Glisse d’un onglet à l’autre',
    items: [
      'Sur les pages à plusieurs onglets, glisse le doigt à gauche ou à droite pour passer à l’onglet voisin : Coach, Souvenirs / Amis, « Parle à ton coach », personnage, dictée, analyse vidéo.',
      'Dans Exercices, glisser passe d’un groupe de muscles au suivant.',
    ],
  },
  {
    version: '4.94',
    date: '2026-12-29',
    title: 'Le résumé de ta séance fait peau neuve',
    items: [
      'Dans le Journal, le résumé d’une séance reprend le grand rond de l’accueil : le corps de face et de dos, avec les muscles travaillés allumés.',
      'Ton prénom est écrit en haut, sur l’écran et sur l’image que tu partages. Tu peux le changer dans « Mon compte ».',
      'Chaque exercice a sa petite carte : la charge en grand, les séries à côté et ton progrès.',
    ],
  },
  {
    version: '4.93.1',
    date: '2026-12-29',
    title: 'Les muscles ressortent mieux',
    items: ['Dans le grand rond, ton personnage passe en noir et blanc : seuls les muscles du jour sont en couleur. Le titre est aussi plus loin du bord.', 'Le bouton « Parle à ton coach » a la même matière que les autres cartes.'],
  },
  {
    version: '4.93',
    date: '2026-12-29',
    title: 'Tes muscles du jour s’allument',
    items: [
      'Le grand rond montre le corps de face et de dos avec les muscles du jour allumés en néon, et leurs noms juste en dessous.',
      'Les boutons importants ressemblent à une enseigne au néon : framboise pour lancer, couleur du néon pour valider.',
      'Équilibre des muscles : couleur du néon = bonne dose, blanc = en cours (avec les séries qui restent), framboise = oublié.',
    ],
  },
  {
    version: '4.92',
    date: '2026-12-29',
    title: 'Un look plus soigné',
    items: [
      'Nouvelle matière « asphalte » : des cartes mates éclairées par le haut, sans contours, et une nouvelle écriture plus nette.',
      'Le personnage est éclairé comme en studio, avec le reflet du néon au sol.',
      'Prochaine séance : jour, thème, façon de travailler et lieu tiennent en quatre lignes. Touche une ligne pour la changer.',
      'Tous les messages ont le même style : barre orange = à faire, framboise = attention, couleur du néon = bonne nouvelle ou question.',
      'À l’ouverture, le logo s’allume comme un vrai néon.',
    ],
  },
  {
    version: '4.91.2',
    date: '2026-12-29',
    title: 'L’accueil ne défile plus',
    items: [
      'Dans Chrome, la page Séance tient de nouveau dans l’écran, même avec la barre d’adresse.',
      'Un seul message à la fois au-dessus du grand rond : le suivant arrive quand tu as répondu.',
      'Sur un petit écran, le grand rond rapetisse au lieu de faire défiler la page.',
    ],
  },
  {
    version: '4.91.1',
    date: '2026-12-29',
    title: 'Images partagées plus légères',
    items: [
      'Sur ta carte et sur le résumé de séance, l’icône et le logo R2F ne sont plus côte à côte : chacun a sa place.',
    ],
  },
  {
    version: '4.91',
    date: '2026-12-29',
    title: 'Les logos sur tes images',
    items: [
      'Quand tu partages ta carte ou le résumé de ta séance, l’icône de l’appli et le logo R2F sont dessus.',
    ],
  },
  {
    version: '4.90',
    date: '2026-12-29',
    title: 'Nouvelle icône et logo R2F',
    items: [
      'L’icône de l’appli change : un haltère vert, la route en pointillés à la place de la barre et un repère d’étape au milieu.',
      'En haut de l’appli, le nom est maintenant un logo néon : R2F, pour Road2Fit.',
      'Sur Android, l’icône déjà installée se met à jour toute seule, parfois après quelques jours. Sur iPhone, il faut retirer l’icône de l’écran d’accueil puis la remettre : vérifie d’abord que tu es connecté à ton compte, pour retrouver tes données.',
    ],
  },
  {
    version: '4.89',
    date: '2026-12-29',
    title: 'Nouveau logo',
    items: [
      'Road2Fit a une nouvelle icône : un grand R en néon, un haltère framboise et la route.',
      'Sur Android, l’icône déjà installée se met à jour toute seule, parfois après quelques jours. Sur iPhone, il faut retirer l’icône de l’écran d’accueil puis la remettre : vérifie d’abord que tu es connecté à ton compte, pour retrouver tes données.',
    ],
  },
  {
    version: '4.88',
    date: '2026-12-29',
    title: 'Ton coach, en personne',
    items: [
      '« Parle à ton coach » s’ouvre en plein écran : le coach t’accueille et te dit ta prochaine séance. Le gros micro est en bas, près du pouce.',
      'Ses propositions sont en images : ce qui change dans ta séance, avant → après, avec la nouvelle durée.',
      'Onglet « Changements » : une route où chaque changement est une étape, que tu peux annuler.',
      'Onglet « Mémoire » : ce que le coach retient de toi, effacer la discussion, couper le coach intelligent.',
    ],
  },
  {
    version: '4.87.1',
    date: '2026-12-29',
    title: 'Objectif de sport plus clair',
    items: [
      'On lit maintenant « Progresser au volley », « en natation »… Les objectifs déjà enregistrés sont corrigés tout seuls.',
      'À la place de « À mesurer », tu vois combien d’exercices de ton programme tu as faits ces 4 semaines, avec le geste du sport.',
    ],
  },
  {
    version: '4.87',
    date: '2026-12-29',
    title: 'Cinq écrans redessinés',
    items: [
      'Fiche d’un exercice : le mouvement en grand, ta charge en gros, tes séries et un seul gros bouton. Le reste est dans « Plus de détails ».',
      'Mon personnage : il reste affiché en grand pendant que tu le modifies, les choix sont en images près du pouce, et tu peux le tourner.',
      'Objectifs : ton objectif principal en affiche, avec la date estimée. Touche un autre objectif pour le voir en grand.',
      'Réglages : tout tient en tuiles, avec leur état visible d’un coup d’œil.',
      'Début de séance : remplis la batterie du doigt pour dire comment tu te sens.',
    ],
  },
  {
    version: '4.86',
    date: '2026-12-29',
    title: 'Des cases à cocher néon',
    items: [
      'Partout dans l’appli, les cases à cocher prennent la couleur de ton néon, et elles sont plus grandes.',
      'Les curseurs, les calendriers et la barre de défilement suivent aussi : plus de bleu qui dénote.',
    ],
  },
  {
    version: '4.85',
    date: '2026-12-29',
    title: 'Prends la pose',
    items: [
      'Ma carte : choisis la posture de ton personnage parmi 10 (double biceps, bras croisés, victoire, garde de boxe, barre levée…).',
      'Ta posture est gardée, et c’est elle qui part sur l’image partagée.',
      'Accueil : un appui long ne sélectionne plus le texte.',
    ],
  },
  {
    version: '4.84',
    date: '2026-12-29',
    title: 'Le grand rond réagit à nouveau',
    items: [
      'Lancer une séance : le grand rond s’enfonce, rebondit et envoie son onde de lumière avant d’ouvrir la séance, même sur un téléphone lent.',
      'La même animation existe maintenant pour le cardio du jour.',
      'Un seul style pour tout le monde : le néon de salle. Tu choisis toujours sa couleur dans les réglages.',
    ],
  },
  {
    version: '4.83',
    date: '2026-12-29',
    title: 'Le nom de l’appli sur ta carte',
    items: [
      '« Ma carte Road2Fit » est écrit au-dessus de ton prénom, à l’écran et sur l’image partagée.',
    ],
  },
  {
    version: '4.82',
    date: '2026-12-29',
    title: 'Tes amis avec leur personnage, objectifs plus clairs',
    items: [
      'Amis : chaque vignette montre le personnage de ton ami, avec sa tenue et ses objets.',
      'Tes amis voient donc aussi le tien, si tu partages ton profil. Celui d’un ami apparaît dès qu’il a mis l’appli à jour.',
      'Fiche d’un exercice : l’objectif affiche l’aide ou la charge à atteindre (avant : celle d’aujourd’hui), et ce qu’il te reste à faire.',
    ],
  },
  {
    version: '4.81',
    date: '2026-12-29',
    title: 'Ton profil et ta carte',
    items: [
      'Profil : ton personnage en grand dans son cercle, avec ton niveau, tes pièces et tes chiffres clés.',
      '« Mon permis » devient « Ma carte » : une carte de joueur à partager.',
    ],
  },
  {
    version: '4.80',
    date: '2026-12-29',
    title: 'Ta route, en images',
    items: [
      'La route partout : ta semaine, ton mois (Souvenirs), tes objectifs et tes trophées s’allument au fur et à mesure que tu avances.',
      'Pendant la séance : grande animation, « étape franchie » après chaque série, ressenti sur un compteur de vitesse (fais glisser l’aiguille puis Valider).',
      'Profil : ton personnage sur sa route, et « Mon permis », une carte à partager. Tu peux aussi le mettre sur l’accueil (⚙️).',
      'Amis : leurs dernières séances en affiches, avec un bouton « Bravo ».',
      'Plus lisible : exercices et Journal en images, muscles du plus oublié au plus travaillé, calories en une barre, pesée sur une règle, messages en bas à glisser sur le côté.',
    ],
  },
  {
    version: '4.79',
    date: '2026-12-29',
    title: 'Quatre nouvelles vues de face',
    items: [
      'Curl Zottman : on voit les mains tourner en haut du mouvement, puis la descente paumes vers le bas.',
      'Rotation du dos à quatre pattes et Enfiler l’aiguille : vue de face, le buste tourne vraiment.',
      'Rotation de cheville vers l’extérieur : vue de face sur le pied, exercice montré assis sur une chaise.',
    ],
  },
  {
    version: '4.78',
    date: '2026-12-29',
    title: 'Animations plus claires, noms plus courts, moins de doublons',
    items: [
      'Slam au médecine-ball : le ballon est vraiment lancé au sol, puis ramassé. Rotations bras levé : coude plié à 90° dès le départ.',
      'Rotation de l’avant-bras avec haltère : nouvelle vue de face, on voit l’haltère tourner.',
      'Écartés, sangles, rotations du buste, oiseau… : plus de 25 exercices s’ouvrent maintenant sur la vue la plus parlante (face, dos ou dessus), la vue de côté reste en second.',
      'Noms raccourcis : plus de parenthèses. La recherche et la dictée comprennent toujours les anciens noms.',
      '12 exercices en double retirés (curl poignets descente lente, tractions lestées…). Si tu en suivais un, tes séances sont gardées.',
    ],
  },
  {
    version: '4.77',
    date: '2026-12-29',
    title: 'Animations corrigées',
    items: [
      'Bûcheron à la poulie : la machine est sur le côté, tu tires en diagonale jusqu’à la cuisse opposée en tournant le buste.',
      'Lancer de ballon au-dessus de la tête : le ballon part de derrière la tête, rebondit et revient dans les mains.',
      'Rotations bras levé (élastique et poulie) : vue de trois quarts, on voit le coude rester fixe et l’avant-bras tourner.',
    ],
  },
  {
    version: '4.76',
    date: '2026-12-29',
    title: 'Ta journée dans l’ordre où tu l’as faite',
    items: [
      'Journal : l’affiche de la journée et son détail montrent les exercices dans l’ordre de réalisation (séance guidée : heure de la première série ; sinon l’ordre où tu les as notés ou dictés).',
      'Le cardio et les circuits prennent aussi leur vraie place dans la journée.',
      'Pour les séances guidées d’avant aujourd’hui, l’ordre n’avait pas été enregistré : elles restent affichées comme avant.',
    ],
  },
  {
    version: '4.75',
    date: '2026-12-29',
    title: 'Des durées de séance réglées sur ton rythme',
    items: [
      'Pendant la séance guidée, l’appli mesure le temps que tu prends vraiment : séries et repos, changement d’exercice, mise en route.',
      'La durée annoncée s’ajuste un peu après chaque séance. Une longue pause ou une séance écourtée ne la fausse pas.',
      'À la fin de la séance, tu vois la durée réelle et la durée estimée.',
      'Ton rythme est affiché dans Coach → Réglages, où tu peux aussi couper cette adaptation.',
    ],
  },
  {
    version: '4.74',
    date: '2026-12-29',
    title: 'Le coach cherche les meilleurs exercices pour ton geste',
    items: [
      'Demande par exemple « trouve-moi les meilleurs exercices pour le tir au foot » : le coach IA cherche sur internet (environ une minute) et te montre les pages consultées.',
      'Il propose un programme et l’effet sur ta prochaine séance. Rien ne change tant que tu n’as pas touché « Appliquer », et tu peux annuler.',
      'Les exercices retenus passent en priorité dans les séances où ils ont leur place.',
      'S’il manque un exercice, il est ajouté et son animation est demandée. En attendant, l’appli montre un mouvement proche.',
      'Une recherche compte pour 5 des 60 demandes du jour au coach IA.',
    ],
  },
  {
    version: '4.73',
    date: '2026-12-28',
    title: 'Volley : le geste d’attaque',
    items: [
      '5 nouveaux exercices avec leur animation : lancer d’attaque à un bras, lancer inversé vers l’arrière, rotation externe bras levé (à l’élastique ou à la poulie), rotation interne bras levé à l’élastique.',
      'Nouvel exercice → Volley : les 13 exercices du geste d’attaque sont en tête de liste.',
      'Si tu réponds Oui à « Volley : priorité au geste d’attaque ? », chaque séance haut du corps ou corps entier commence par un lancer et contient 2 de ces exercices. Pas de lancer la veille d’un match.',
      'Le coach IA connaît cette liste et te la propose en premier pour progresser au volley.',
      'Dans « Nouvel exercice », le petit logo à droite de chaque nom lance l’animation sans choisir l’exercice.',
    ],
  },
  {
    version: '4.72',
    date: '2026-12-28',
    title: 'Planche : centre, bras droit, bras gauche',
    items: [
      'Gainage planche : coche « Avec les obliques » pour faire une série au centre, une sur le bras droit et une sur le bras gauche.',
      'La case est sur la prochaine séance, au début de l’exercice et dans le résumé de fin. Dans le résumé, touche une série pour changer son côté.',
      'Chaque côté a sa propre durée, qui progresse séparément du centre.',
      'Les séries sur les côtés comptent pour les obliques dans l’équilibre des muscles et sur l’image de ta journée.',
      'Tu peux aussi corriger une ancienne séance dans le Journal, ou le dire au micro : « 45 secondes au centre, 30 bras droit, 30 bras gauche ».',
    ],
  },
  {
    version: '4.71',
    date: '2026-12-26',
    title: 'Ta séance sur un seul écran, à partager',
    items: [
      'Journal : touche un jour, toute ta séance tient sur un seul écran : muscles travaillés, chiffres du jour, chaque exercice et tes progrès.',
      '« Partager » envoie cette image à qui tu veux (message, réseaux…). Une capture d’écran marche aussi.',
      'Petite ou énorme séance, circuit, cardio : l’affichage s’adapte pour que tout reste visible.',
      'Ton poids et tes notes n’apparaissent jamais sur l’image.',
      'La comparaison complète, Corriger et Supprimer sont dans « Détail et corrections ».',
    ],
  },
  {
    version: '4.70',
    date: '2026-12-26',
    title: 'Raconte tes circuits',
    items: [
      'Dictée et coach IA : les circuits, tours et supersets sont compris. « Un circuit que j’ai fait 5 fois : 10 pompes, 5 tractions, 5 dips, 15 secondes de dead hang, 10 relevés de jambes » = 5 séries de chaque.',
      'Dis-le comme tu veux : « 5 tours de… », « le tout 5 fois », « 4 supersets de… », « en 25 minutes ». Un circuit au milieu d’une séance normale marche aussi.',
      'Le circuit est affiché en entier avant de valider, puis dans ton Journal. Ses calories tiennent compte des repos courts.',
      'Un circuit ne change pas tes charges habituelles ni les objectifs de ta prochaine séance.',
      'Dead hang (suspension à la barre) : reconnu par son nom, ou si tu dis « accroché à la barre sans faire de traction ».',
    ],
  },
  {
    version: '4.69.1',
    date: '2026-12-26',
    title: 'Marche inclinée : les bonnes calories',
    items: [
      'Dictée et coach IA : la pente, la vitesse et la distance que tu dis comptent enfin dans les calories. 4 km à 10 % en 60 minutes à 82 kg : environ 460 kcal au lieu de 165.',
      'Deux informations suffisent (distance et durée, ou vitesse et durée) : l’appli calcule la troisième. Ce qu’elle a compté est écrit sous l’exercice avant de valider.',
      'Une sortie déjà enregistrée à corriger ? Journal → touche le jour → Corriger : tu peux ajouter la distance et la pente en %.',
    ],
  },
  {
    version: '4.69',
    date: '2026-12-23',
    title: '470 nouveaux mouvements',
    items: [
      '470 mouvements en plus, chacun avec son animation et ses conseils : élastiques, sangles TRX, kettlebells, barre, haltères, machines, poids du corps.',
      'Nouveau filtre « Mobilité » quand tu ajoutes un exercice : 45 étirements et mouvements d’échauffement.',
      'Sept animations corrigées : fentes marchées, squat bulgare, rowing T-bar, écartés à la poulie, pieds à la barre, élévations latérales à la machine, triceps à la poulie.',
      'Le coach IA connaît ces mouvements : demande-lui par exemple « un exercice avec élastique pour les fessiers ». Le coach ne les ajoute pas tout seul.',
      'À la maison, tu peux dire que tu as des élastiques, des sangles ou un gros ballon. Côté cardio : Arc Trainer et VersaClimber.',
    ],
  },
  {
    version: '4.68.1',
    date: '2026-12-22',
    title: 'Animations plus lisibles',
    items: [
      'Curl marteau et tous les autres exercices : l’avant-bras passe bien devant le bras.',
      'De profil, le bras et la jambe du fond sont plus transparents : on voit tout de suite ce qui est devant.',
      'Relevé de jambes suspendu et tous les autres exercices : les pieds ne se retournent plus.',
      'Squat barre, squat Smith et fentes barre : la barre est derrière les épaules, de face comme de profil.',
    ],
  },
  {
    version: '4.68',
    date: '2026-12-22',
    title: 'Toutes les animations redessinées',
    items: [
      'Tous les exercices ont un nouveau dessin : personnage détaillé, muscles qui se contractent, barres, machines et caisses plus réalistes.',
      'Tu choisis ton personnage, homme ou femme, dans Profil → Mon avatar. Tout ce que tu as acheté à la boutique fonctionne sur les deux.',
      'Le personnage respire : bouche ouverte quand il faut inspirer, lèvres serrées quand il faut souffler.',
      'Les gestes ont été revus un par un. Exemples corrigés : bras du box jump qui partent vers l’avant, sauts, haltérophilie, muscle-up, burpees.',
    ],
  },
  {
    version: '4.67',
    date: '2026-12-21',
    title: 'Ton sport compte dans l’équilibre des muscles',
    items: [
      'Tes séances de sport et de cardio (volley, foot, course, vélo, natation…) comptent maintenant dans Coach → Équilibre, au prorata des muscles qu’elles font travailler et de leur durée.',
      'Exemple : 2 h de volley comptent surtout pour les quadriceps, les mollets et les épaules, un peu pour les abdos et le dos. Chaque ligne indique « dont … sport ».',
      'Quand ta musculation et ton sport atteignent déjà la cible d’un muscle, le coach y met une série de moins.',
      'Tous les sports et le cardio de l’appli sont pris en compte. « Comment c’est compté ? » montre les muscles de chaque activité et les études.',
    ],
  },
  {
    version: '4.66',
    date: '2026-12-21',
    title: 'Suivi des muscles : mode Pro',
    items: [
      'Le suivi des muscles a maintenant 3 niveaux (⚙️ → Suivi des muscles) : Basique (5 groupes), Avancé (14 muscles) et Pro.',
      'En Pro, chaque muscle est découpé en portions : deltoïde avant, latéral, arrière et coiffe ; grand dorsal, milieu du dos et haut des trapèzes ; haut et bas des pecs ; vastes et droit fémoral ; grand et moyen fessier ; gastrocnémiens et soléaire…',
      'Tous les exercices ont été revus un par un : leur fiche montre les portions travaillées en premier et celles en appui.',
      'Page Équilibre : silhouette détaillée et séries par semaine de chaque portion. Une portion en retard sur le reste du muscle passe en orange, avec un exercice à ajouter.',
      'Le coach IA voit aussi ces portions et peut te conseiller en conséquence. Le coach continue de programmer par muscle, comme le font les études.',
    ],
  },
  {
    version: '4.65',
    date: '2026-12-21',
    title: 'Nouveaux objectifs pour le coach',
    items: [
      'Objectif de répétitions à une charge précise : par exemple « 3 répétitions à 100 kg au squat ». Seules les séries faites à cette charge comptent.',
      'Nouvel objectif « Progresser dans mon sport » : le coach ajoute les exercices de ton sport (force, prévention des blessures, sauts) et en met 2 dans chaque séance.',
      'Trois autres objectifs : explosivité (sauter, sprinter), souplesse (par la musculation en grande amplitude), santé et autonomie. Chacun met en place son programme, appuyé sur des études.',
      'Le choix de l’objectif est rangé en 4 groupes (Un exercice, Mon corps, Ma performance, Ma santé), avec une phrase d’aide.',
    ],
  },
  {
    version: '4.64.5',
    date: '2026-12-20',
    title: 'Le coach IA ajoute vraiment l’exercice à ta séance',
    items: [
      'Quand tu demandes au coach IA d’ajouter un exercice que tu ne fais pas encore (par exemple des élévations latérales), il l’ajoute à tes exercices ET à ta prochaine séance.',
      'Quand il change la liste de ta séance, il ne touche plus au nombre de séries de tes autres exercices. Pour changer des séries, demande-le-lui clairement.',
    ],
  },
  {
    version: '4.64.4',
    date: '2026-12-20',
    title: 'Les sauts suivent le thème de la séance',
    items: ['Quand tu choisis une séance Haut, Push ou Pull, le coach n’y met plus ses exercices de sauts : il les déplace à une autre séance de la semaine. Si tu choisis toi-même « Pliométrie », les sauts restent.'],
  },
  {
    version: '4.64.3',
    date: '2026-12-17',
    title: 'Tape ta charge exacte',
    items: ['Dans le suivi de séance, touche le nombre de la charge (ou du lest) pour taper la valeur exacte, par exemple 52,75 kg. Le − et le + marchent toujours.'],
  },
  {
    version: '4.64.2',
    date: '2026-12-14',
    title: 'Ta séance à la maison est bien prévue',
    items: ['Une séance à la maison demandée pour un jour précis (par toi ou par le coach IA) est toujours prévue, même le lendemain d’une autre séance. Avant, le coach la sautait pour laisser 48 h de repos.'],
  },
  {
    version: '4.64.1',
    date: '2026-12-14',
    title: 'Espaces dans la dictée',
    items: ['Dictée : on peut de nouveau taper un espace au clavier (« 5x3 dips » ne se colle plus en « 5x3dips »).'],
  },
  {
    version: '4.64',
    date: '2026-12-14',
    title: 'La dictée et le coach comprennent mieux ta séance',
    items: [
      '« 12 pompes » ou « j’ai fait 10 tractions » = une seule série de ce nombre (avant : tes séries habituelles).',
      'Les exercices décrits avec tes mots sont reconnus : « lever les jambes qui travaillent les abdos » = relevé de jambes (plus des crunchs), « tirer sur la barre pour monter le menton au-dessus » = tractions, « descendre entre deux barres » = dips…',
      '« … à 60 kg et 12 pompes » : les chiffres dits juste avant un exercice vont bien à cet exercice.',
      'Parle à ton coach : raconte-lui ta séance (« aujourd’hui j’ai fait… ») et il l’enregistre dans ton historique après « Appliquer ». « Annuler » la retire.',
    ],
  },
  {
    version: '4.63',
    date: '2026-12-08',
    title: 'Le coach pendant ta séance',
    items: [
      'Séance guidée : nouveau bouton coach en haut. Parle-lui (micro ou texte) pendant la séance : « trop lourd », « la machine est prise », « j’ai mal à l’épaule », « il me reste 20 minutes », « ajoute du gainage à la fin »…',
      'Il change la séance EN COURS : charge ou aide des séries restantes, nombre de séries ou de reps, retirer, remplacer ou ajouter un exercice. Rien ne change sans « Appliquer », et « Annuler » remet la séance comme avant.',
      'Boutons rapides sans attendre le coach IA : « Trop lourd » / « Trop facile » (environ 5 % sur les séries restantes) et « Machine prise ».',
    ],
  },
  {
    version: '4.62',
    date: '2026-12-08',
    title: 'Le coach montre et vérifie ses changements',
    items: [
      'Avant d’appliquer une proposition du coach IA, tu vois ce qu’elle change dans ta prochaine séance (ex. « Dips : 4 × 8 → 4 × 6 »), ou « Rien ne change dans ta prochaine séance ».',
      'Après « Appliquer », l’appli vérifie que c’est vraiment fait : ✓ si la séance correspond à ta demande, ⚠ sinon (avec quoi faire).',
      '« Changements faits » sous la discussion : la liste de tout ce que le coach a changé, avec la date, et « Annuler » sur chacun (tant qu’un changement plus récent ne l’a pas remplacé).',
    ],
  },
  {
    version: '4.61',
    date: '2026-12-08',
    title: 'Le coach voit sur plusieurs semaines',
    items: [
      'Coach → Objectifs → « Mon plan sur plusieurs semaines » : pour chaque objectif, où tu en es, ton rythme par semaine, la date d’arrivée à ce rythme, le rythme qu’il faudrait pour ta date, et des étapes toutes les 4 semaines.',
      'Les 8 prochaines semaines (profil de travail, semaines allégées) et ta progression sur 12 semaines pour chaque exercice : progresse, stagne ou recule.',
      'Le coach IA voit maintenant tout ça (avant : seulement tes 3 dernières séances par exercice). Il peut te proposer un vrai plan : semaine allégée, cycles, changement pour un exercice qui stagne. Bouton « Demander un plan au coach ».',
    ],
  },
  {
    version: '4.60.6',
    date: '2026-12-04',
    title: 'Crayon corrigé, obliques, un côté puis l’autre',
    items: [
      'Corrigé : avec une forme de séries (repos-pause, dégressive…), le « moins » des séries ou des reps augmentait au lieu de baisser. Les boutons règlent maintenant tes séries principales ; les mini-séries suivent.',
      'Corrigé : « Personnaliser la séance » ne change plus rien d’autre (les sauts perdaient leurs séries et reps). Et le coach ne rajoute plus de série à un exercice que tu as réglé toi-même.',
      'Machines à obliques (Hammer Strength Oblique Crunch, Technogym Total Abdominal) : au crayon, « Répartir les séries » : par exemple 2 séries au centre, 2 oblique droit, 2 oblique gauche. La séance guidée annonce la zone de chaque série et le journal garde le détail.',
      '« Un côté puis l’autre » n’est plus proposé que sur les exercices où ça a du sens (haltères, poulie à une poignée, machines iso-latérales, jambe par jambe, gainage latéral…), plus sur les barres, les tractions, les dips ou les pompes.',
    ],
  },
  {
    version: '4.60.5',
    date: '2026-12-03',
    title: 'Le repos ne s’arrête plus quand tu regardes',
    items: [
      'Pendant un repos, toucher un autre exercice dans la barre du haut (ou « Exercice précédent » dans le menu) le montre seulement : ses séries faites et à faire, avec le chrono du repos qui continue. « Revenir au repos » te ramène au minuteur.',
      'Pour vraiment changer d’exercice, il y a le bouton « Passer à cet exercice ».',
    ],
  },
  {
    version: '4.60.4',
    date: '2026-12-01',
    title: 'Soulevé roumain corrigé',
    items: [
      'Animation du soulevé de terre roumain refaite : la barre glisse contre les cuisses puis le haut des tibias tout le long, les genoux restent un peu fléchis au-dessus des pieds et les hanches partent en arrière, comme dans la vraie vie.',
    ],
  },
  {
    version: '4.60.3',
    date: '2026-12-01',
    title: 'Sauts réglables, reps égalisées',
    items: [
      'Box jump et autres sauts : séries et répétitions se règlent enfin au crayon, même en « Comme la séance ». Ton réglage passe avant la limite de sauts de la séance (les autres sauts se partagent le reste).',
      'Box jump et drop jump : la hauteur de la caisse (ou de chute) se règle au crayon, par 5 cm.',
      'Bouton « Égaliser » au crayon : 11 - 9 - 9 - 9 devient 10 à chaque série. Et la case « Toujours le même nombre de reps à chaque série » le fait pour tous les exercices (le coach IA peut aussi la régler).',
    ],
  },
  {
    version: '4.60.2',
    date: '2026-12-01',
    title: 'Poids du corps : sans aide, ça compte',
    items: [
      'Objectif de répétitions sur un exercice au poids du corps (tractions, dips…) : seules les séries SANS aide ni lest comptent. Tes 10 tractions avec élastique ne passent plus pour ta meilleure série ; tes 8 sans aide du test de max, oui.',
      'Mes maxima : pour ces exercices, deux repères : le lest max estimé pour 1 rep, et le nombre de reps max estimé au poids du corps (avec ton record réel sans aide).',
    ],
  },
  {
    version: '4.60.1',
    date: '2026-12-01',
    title: 'Objectifs : modifier, et progresser sans chiffre',
    items: [
      'Bouton « Modifier » sur chaque objectif en plus : le formulaire s’ouvre déjà rempli, plus besoin de supprimer et recommencer. « Changer » sur l’objectif principal fait pareil.',
      'Force ou répétitions sans chiffre visé : laisse la case vide, l’objectif devient « progresser petit à petit » (le coach IA comprend aussi « juste faire mieux »).',
    ],
  },
  {
    version: '4.60',
    date: '2026-12-01',
    title: 'Plusieurs objectifs',
    items: [
      'En plus de ton objectif principal (perdre du poids, par exemple), tu peux donner au coach jusqu’à 4 objectifs en plus : progresser aux tractions, au développé couché, prendre du muscle sur un groupe… Coach → Réglages → Mon objectif → « + Ajouter un objectif », ou demande-le au coach IA.',
      'Le coach assemble tout : un exercice visé revient dans chaque séance où il a sa place, en premier quand tu es frais, avec la forme de séries de ton objectif ; ton objectif de poids continue de guider le cardio.',
    ],
  },
  {
    version: '4.59',
    date: '2026-12-01',
    title: 'Le même exercice deux fois, et des séries imposées',
    items: [
      'Le coach IA peut remettre un exercice plus loin dans la séance, travaillé autrement : par exemple tractions en séries normales au début, puis tractions en tenues isométriques à la fin. Le 2e passage a son crayon pour le retirer.',
      'En séance guidée, chaque passage se fait à son tour ; le journal les garde dans la même séance de l’exercice. La progression et ton max suivent le premier passage.',
      'Le coach IA impose maintenant exactement ce que tu demandes : « mes dips en 6, 6, 6, 6 » donne 4 séries de 6, et rien ne vient l’écraser ensuite.',
      'Le coach IA voit ta séance personnalisée telle que tu la vois (avant, il ne voyait que la séance prévue d’origine).',
    ],
  },
  {
    version: '4.58.1',
    date: '2026-11-29',
    title: 'Max corrigé après un test à plusieurs reps',
    items: [
      'Un test de max fait à 3 reps (par exemple 67,5 kg × 3 au développé couché) était compté comme un record à 1 rep : ton max sortait trop bas (70 kg). Il est maintenant estimé avec ses vraies répétitions (environ 74 kg dans cet exemple).',
      'Seul un essai réussi à 1 rep devient ton « max réel ».',
    ],
  },
  {
    version: '4.58',
    date: '2026-11-28',
    title: 'Un côté puis l’autre',
    items: [
      'Nouvel exercice : curl poignets avec un haltère, une main puis l’autre.',
      'Séance guidée : pour un exercice fait un côté après l’autre, chaque série se fait main gauche, puis main droite, sans repos entre les deux. Tu notes les répétitions de chaque côté ; la série compte pour le côté le plus faible, et le journal garde le détail.',
      'Pour n’importe quel exercice : « Une main puis l’autre » pendant la séance, ou la case « Un côté puis l’autre » dans le crayon de l’exercice. Ton choix est gardé pour les séances suivantes, et le coach intelligent peut le régler.',
    ],
  },
  {
    version: '4.57',
    date: '2026-11-28',
    title: 'Test de max : 1RM, 3RM ou 5RM au choix',
    items: [
      'Pour chaque exercice testé (en charge ou lesté), le crayon propose « Type de test » : 1RM, 3RM ou 5RM, ou « Le coach choisit ». Ton choix reste pour tes tests suivants.',
      'Les essais, la charge proposée et l’échauffement s’adaptent : en 3RM, trois essais de 3 reps, entre la charge d’un 1RM et celle d’un 5RM.',
      'Un 1RM choisi alors que le coach conseillerait d’attendre est fait quand même, avec un avertissement : c’est toi qui choisis. Le coach intelligent peut aussi le régler pour toi.',
    ],
  },
  {
    version: '4.56.1',
    date: '2026-11-27',
    title: 'Ton record est ton max',
    items: [
      'Mes maxima : ta meilleure performance est maintenant toujours ton max. Un record réel noté (« Mon max réel ») ou un essai réussi au test de max compte, même s’il est au-dessus de ce que donnent tes séances.',
      'Test de max : un essai réussi compte, quel que soit le ressenti noté ensuite. Avant, un ressenti bas écartait toute la séance de test du calcul.',
      'Gainage et autres tenues au test de max : le chrono ne s’arrête plus tout seul au temps prévu. Il affiche le record à battre et continue jusqu’à ce que tu appuies sur Stop.',
    ],
  },
  {
    version: '4.56',
    date: '2026-11-27',
    title: 'Une façon de travailler par exercice',
    items: [
      'Dans la séance, le crayon de chaque exercice a maintenant « Façon de travailler » : normale, pauses iso, tenues iso, excentrique, explosif ou test de max, pour cet exercice et cette séance seulement. Par exemple : une séance normale, sauf un test de max au développé couché.',
      'Un exercice en test de max passe en premier (on teste frais, après l’échauffement), avec son échauffement en montée et ses essais ; le reste de la séance ne change pas.',
      'Un jour « Test de max », un exercice remis en « Normale » n’est pas testé : il se fait après les tests. « Comme la séance » revient au choix du jour.',
      'Le coach intelligent sait le faire aussi : « demain séance normale, mais test de max au développé couché ».',
    ],
  },
  {
    version: '4.55',
    date: '2026-11-27',
    title: 'Sécurité renforcée',
    items: [
      'Audit complet de l’appli d’après les 14 tests d’un pirate : tes données restent limitées à ton compte, aucune clé secrète dans l’appli, aucune requête modifiable.',
      'Protection contre les scripts injectés : même si un texte piégé arrivait dans l’appli (pseudo, exercice partagé…), il ne pourrait ni s’exécuter ni envoyer tes données ailleurs.',
      'Photos de tes amis : seulement de vraies images. Exercices partagés et messages au coach : textes nettoyés, et le coach ignore les ordres cachés dans les données.',
      'Limites anti-abus (coach intelligent, exercices partagés, signalements, messages, photos) et nouveau mot de passe de 8 caractères minimum.',
    ],
  },
  {
    version: '4.54',
    date: '2026-11-22',
    title: 'C’est toi qui décides, le coach règle tout',
    items: [
      'Le coach intelligent peut maintenant régler tous tes paramètres à ta place : salle ou maison, matériel, douleurs, séance à la maison un jour, semaines allégées, périodisation, créneaux de salle, niveau, son, pseudo, mettre un exercice en pause, noter un record réel, la charge ou l’aide de ton test de max. Jusqu’à 10 changements d’un coup.',
      'Si tu demandes quelque chose de déconseillé, il te prévient honnêtement, puis il le fait : c’est toi qui choisis.',
      'Test de max : case « Toujours un vrai test à 1 rep » pour le faire même quand le coach conseille d’attendre (avec un avertissement).',
    ],
  },
  {
    version: '4.53.3',
    date: '2026-11-22',
    title: 'Test de max : les jambes quand tu le choisis',
    items: [
      'Un test de max la veille de ton sport (ou d’un match) laissait les jambes de côté même avec le thème « Bas du corps » choisi. Maintenant, ton thème passe avant : « Bas du corps » ou « Corps entier » met les jambes dans le test, avec un rappel de garder de la marge.',
      'Sans thème choisi, la séance dit pourquoi les jambes sont évitées ce jour-là et comment les tester quand même. Le coach sait aussi le faire quand tu le lui demandes.',
    ],
  },
  {
    version: '4.53.2',
    date: '2026-11-22',
    title: 'Tu changes la charge du test de max',
    items: [
      'Test de max : dans « Pourquoi ? / Ajuster » de chaque exercice, change la charge du test, ou l’aide (jusqu’à « sans aide ») et même un lest pour les tractions et les dips. Le coach garde ton choix jusqu’au test, puis l’oublie.',
      '« Revenir à la proposition du coach » remet sa charge.',
      'Les autres formes de séries (pyramide, série lourde…) gardent aussi leur réglage de charge ou d’aide : on peut toujours modifier.',
    ],
  },
  {
    version: '4.53.1',
    date: '2026-11-22',
    title: 'Ta taille, facile à régler',
    items: [
      'Coach → Réglages → « Mon corps » : taille, âge et sexe. La taille sert d’échelle pour mesurer la hauteur de tes sauts en vidéo, et pour tes calories.',
      'Elle est toujours demandée à l’accueil (étape « Toi »).',
    ],
  },
  {
    version: '4.53',
    date: '2026-11-22',
    title: 'Vidéo : hauteur des sauts et box jump bien compté',
    items: [
      'Box jump filmé : l’appli compte les montées sur la caisse (pieds qui quittent le sol puis y reviennent), plus les flexions avant le saut : 5 sauts au lieu de 8 sur tes vidéos d’aujourd’hui.',
      'Sauts filmés : hauteur estimée d’après ton squelette (caisse du box jump, hauteur moyenne et meilleur saut au saut vertical), avec un bouton « Utiliser » pour la noter dans ta série. C’est une estimation (quelques cm près) : vérifie-la.',
      'Ta taille (Coach → profil) sert d’échelle : renseigne-la pour une mesure plus juste.',
    ],
  },
  {
    version: '4.52.2',
    date: '2026-11-22',
    title: 'Maxima d’après ta meilleure séance ; sport annulé par le coach',
    items: [
      'Max estimé : il vient maintenant de ta MEILLEURE séance des 90 derniers jours (charge et répétitions de sa meilleure série), plus d’une moyenne que tes anciennes séances plus légères tiraient vers le bas. Ex. 4 × 8 à 30 kg au hip thrust → ≈ 38 kg.',
      'Une séance notée sans ressenti compte aussi (comme faite à l’échec, prudemment) : avant, elle était ignorée.',
      'Coach : « pas de volley la semaine prochaine » s’applique vraiment (le sport est annulé ces jours-là, et les jambes reviennent dans tes séances, test de max compris). Même chose pour un sport en plus un jour précis.',
    ],
  },
  {
    version: '4.52.1',
    date: '2026-11-22',
    title: 'Le coach voit tes séances de sport annulées',
    items: [
      'Le coach intelligent ne connaissait que tes jours de sport habituels : un volley annulé (ou ajouté) un jour précis restait annoncé. Il reçoit maintenant ton vrai planning de sport des 14 prochains jours.',
    ],
  },
  {
    version: '4.52',
    date: '2026-11-22',
    title: 'Sauts mesurés en hauteur ou en distance',
    items: [
      'Box jump : on note la hauteur de la caisse (cm) au lieu d’un lest ou d’une aide. Le coach propose la même hauteur, ou +5 cm après une séance notée facile et complète. Drop jump : la hauteur de chute.',
      'Saut en longueur, saut sur une jambe : ta meilleure longueur. Saut vertical, saut d’attaque, saut de contre, squat sauté : ta meilleure hauteur (marque au mur). Facultatif.',
      'Séance guidée : un réglage « caisse » ou « longueur » à la place du lest ; « Mes maxima » montre tes records en cm.',
      'Test de max : box jump en hauteur max (3 essais, la caisse monte de 5 cm), saut en longueur et saut vertical en meilleur saut, faits en premier.',
    ],
  },
  {
    version: '4.51.4',
    date: '2026-11-22',
    title: '« Mes maxima » revient',
    items: [
      'En haut de l’onglet Exercices, « 🏆 Mes maxima » : ton max sur chaque exercice d’un coup d’œil (charge sur 1 rep, lest, temps, course) et tes records réels avec leur date.',
      'Touche un exercice pour voir le détail du calcul ou noter un record réel ; en fermant la fiche, tu reviens au tableau.',
      'C’est le même calcul que celui du coach pour tes charges et tes tests de max.',
    ],
  },
  {
    version: '4.51.3',
    date: '2026-11-22',
    title: 'Test de max : charges justes, et la séance reste un test',
    items: [
      'Charges du test : le coach part de ta meilleure série des 6 dernières semaines (ex. 3 × 8 à 40 kg au développé couché → 5 reps vers 42,5-45 kg), plus d’une moyenne tirée vers le bas par tes vieilles séances plus légères.',
      'Test de 5 reps : 3 essais (le dernier pour un record), comme le test à 1 rep.',
      '« Choisir le jour / modifier » : ta séance reste un test de max (ou garde sa façon de travailler), même en changeant d’exercices ou de jour.',
      'Le thème et la façon de travailler se règlent aussi dans une séance personnalisée ; choisir un thème remplace ta liste par celle du coach (« Revenir à ma liste » pour l’annuler).',
    ],
  },
  {
    version: '4.51.2',
    date: '2026-11-22',
    title: 'Notification de suivi de séance',
    items: [
      'Pendant une séance guidée, si tu quittes l’appli : une notification te montre l’exercice, la série, la charge et le temps de séance.',
      'Pendant le repos, elle affiche le temps qui reste (mis à jour toutes les 5 s) et ce qui vient ensuite, puis vibre à la fin du repos.',
      'Elle disparaît dès que tu reviens dans l’appli, et pour de bon à la fin de la séance ou si tu l’abandonnes.',
    ],
  },
  {
    version: '4.51.1',
    date: '2026-11-22',
    title: 'Notification de repos plus fiable',
    items: [
      'Écran éteint ou autre appli ouverte : la notification « Repos terminé » arrive à l’heure (avant, le téléphone pouvait la retarder).',
      'Elle disparaît toute seule quand tu reviens dans l’appli, à la série suivante, à la fin de la séance ou si tu l’abandonnes.',
    ],
  },
  {
    version: '4.51',
    date: '2026-11-22',
    title: 'Séance à deux avec un ami',
    items: [
      'Onglet Amis → profil d’un ami → « Séance à deux » : choisis le jour et le thème. Tu peux aussi le demander au coach (« prépare une séance avec Paul jeudi »).',
      'Ton ami reçoit l’invitation dans son Coach et dans l’onglet Amis. S’il accepte, la séance s’ajoute ce jour-là chez vous deux.',
      'Vos deux coachs choisissent des exercices que vous pouvez faire tous les deux (d’abord ceux que vous faites déjà), avec les mêmes séries et répétitions, un entre-deux de vos objectifs. Chacun garde ses propres charges.',
      'Partagé avec l’ami invité : tes exercices possibles, ceux à éviter à cause d’une douleur, ton type d’objectif, ton niveau, salle ou maison et ton matériel. Jamais tes charges, ton historique ni ton poids. Il faut vous être ajoutés l’un l’autre comme amis (politique de confidentialité mise à jour).',
      'Test de max : jusqu’à 6 exercices sur des muscles différents, de tous les types. En kg : essais à 1 rep. Lestés (tractions, dips…) : essais lestés, puis une série au maximum au poids du corps. Poids du corps : le plus de répétitions possible. Gainage : le plus longtemps possible. Tu retires ou ajoutes ce que tu veux.',
      'Séance guidée : le lest (dips, tractions lestées) n’est plus enregistré comme 0 kg.',
    ],
  },
  {
    version: '4.50',
    date: '2026-11-22',
    title: 'Séance « Test de max »',
    items: [
      'Demande au coach « prépare-moi une séance pour tester mes max », ou choisis « Test de max » dans la façon de travailler de ta prochaine séance.',
      'Le coach prend 1 à 3 gros exercices que tu pratiques déjà (jambes, poussée, tirage) : échauffement en montée, puis 3 essais à 1 répétition, avec 3 à 4 min de repos. Un essai manqué : il te propose un essai suivant un peu plus léger ; deux manqués : on arrête.',
      'Ton meilleur essai réussi devient ton « max réel », et ta charge d’entraînement habituelle ne change pas.',
      'Si tu t’entraînes depuis moins de 12 semaines, si tu as fait l’exercice moins de 6 fois, ou à partir de 65 ans : test de 5 répétitions maximum à la place, plus sûr, d’où le coach tire ton max.',
    ],
  },
  {
    version: '4.49',
    date: '2026-11-22',
    title: 'Vidéo : envoyer une série bien comptée',
    items: [
      'Sous l’analyse vidéo, nouveau lien « Analyse juste ? L’envoyer comme modèle » : la série bien filmée et bien comptée sert de comparaison avec celles où l’analyse se trompe.',
      'Comme pour un signalement, seul le squelette de ta série part (des points, en chiffres), jamais l’image ni la vidéo.',
    ],
  },
  {
    version: '4.48.5',
    date: '2026-11-22',
    title: 'Durée des séances plus juste',
    items: [
      'La durée estimée comptait un repos complet après la dernière série de chaque exercice : les séances paraissaient bien plus longues qu’en vrai. Elle compte maintenant le temps de chaque série, les repos entre les séries et 1 min pour passer à l’exercice suivant.',
      'Sauts (box jump, saut vertical…) : 1 min 30 de repos au lieu de 3 à 4 min. Changer de saut ne rallonge plus ta séance que de 1 ou 2 min.',
      'Haltérophilie : 2 min 30 à 3 min de repos (avant jusqu’à 4 min) ; épreuves HYROX (traîneau, fermier, sac) : 2 min.',
      'Exercices faits un côté après l’autre (squat bulgare, pistol…) : la durée compte les deux côtés.',
    ],
  },
  {
    version: '4.48.4',
    date: '2026-11-19',
    title: 'Vidéo : téléphone tenu couché',
    items: [
      'Quand tu filmes avec le téléphone couché (l’écran de l’appli reste droit), ton corps apparaît tourné dans la vidéo : l’analyse le remettait mal et se trompait de comptage. Elle se sert maintenant du capteur du téléphone pour savoir où est le haut.',
      'Tu peux donc filmer téléphone droit ou couché, comme tu préfères : choisis le sens où tu prends le plus de place dans l’image.',
    ],
  },
  {
    version: '4.48.3',
    date: '2026-11-19',
    title: 'Vidéo : moins de « fantômes », meilleur comptage',
    items: [
      'Les objets du décor pris pour une personne sont écartés : pendant le film, l’appli ne lâche plus ta personne pour un « fantôme » apparu ailleurs.',
      'Dips filmés de face : comptés d’après la hauteur des épaules (l’angle du coude est mal vu de face).',
      'Développé couché : les fausses reps pendant l’installation sur le banc ne comptent plus.',
      'Extensions lombaires : les reps comptent même quand tu fais une pause en haut entre chaque rep.',
    ],
  },
  {
    version: '4.48.2',
    date: '2026-11-19',
    title: 'Repos : plus de « Série suivante » par erreur',
    items: [
      'Pendant le repos, « Série suivante » demande « Tu es sûr ? » s’il reste du temps : un toucher par erreur ne coupe plus ton repos.',
      'La fin du repos n’arrête plus la deuxième analyse de ta vidéo : l’écran de repos reste jusqu’au résultat, puis jusqu’à ce que tu passes à la suite.',
    ],
  },
  {
    version: '4.48.1',
    date: '2026-11-15',
    title: 'Vidéo : les conseils du coach IA renvoient à la rep',
    items: [
      'Dans l’onglet « Coach IA », un point qui parle d’une rep précise (« rep 3 pas assez ample ») a maintenant le bouton « ▶ Voir » : il ouvre la vidéo directement sur cette rep, comme pour l’algorithme.',
    ],
  },
  {
    version: '4.48',
    date: '2026-11-15',
    title: 'Vidéo : deuxième analyse',
    items: [
      'Après une série filmée, nouveau bouton « Deuxième analyse, plus précise » : l’appli relit ta vidéo image par image (environ 30 images par seconde, contre une dizaine en direct) et recompte.',
      'Elle se lance seulement si tu appuies dessus ; elle prend un peu de temps, laisse l’appli ouverte.',
      'Marche aussi quand la première analyse a échoué. Tu peux revenir à la première analyse.',
    ],
  },
  {
    version: '4.47.9',
    date: '2026-11-15',
    title: 'Vidéo : petits réglages',
    items: [
      'Le bip arrive plus vite après chaque rep.',
      'Avant le début de la série, l’appli cherche bien la personne au premier plan, même si quelqu’un d’autre passe derrière.',
      'Tes signalements gardent toutes les images de la série : je peux mieux les analyser.',
    ],
  },
  {
    version: '4.47.8',
    date: '2026-11-15',
    title: 'Vidéo : vertical aussi bien qu’horizontal',
    items: [
      'L’appli zoome toute seule sur toi avant de chercher ton corps : tu es aussi bien reconnu en filmant à la verticale qu’à l’horizontale, surtout pour les exercices allongés (développé couché…).',
      'Plus besoin de tourner le téléphone : tiens-le comme tu préfères.',
    ],
  },
  {
    version: '4.47.7',
    date: '2026-11-15',
    title: 'Vidéo : comptage corrigé',
    items: [
      'Comptage des reps refait d’après tes 14 signalements : sauts (pogo, box jump, saut vertical) et tractions comptés justes, développé couché bien meilleur.',
      'Quand ton corps est trop mal reconnu, l’appli le dit au lieu de donner un faux nombre.',
      'Revoir la série : nouveau bouton « ×2 » à côté de « Ralenti ».',
      'Zoom et grand angle : restent affichés pendant la série (y toucher recommence la mise en place), seulement si ton téléphone les donne à l’appli.',
    ],
  },
  {
    version: '4.47.6',
    date: '2026-11-14',
    title: 'Dictée sans clavier imposé',
    items: ['Sur téléphone, la dictée ne fait plus surgir le clavier : touche le micro pour parler, ou la case pour écrire.'],
  },
  {
    version: '4.47.5',
    date: '2026-11-14',
    title: 'Sauvegarde plus sûre',
    items: [
      'Corrigé : une page de l’appli restée ouverte longtemps (deuxième onglet, ou appli installée + navigateur) pouvait effacer des séances notées ailleurs.',
      'Une page restée ouverte se met à jour dès qu’une autre page enregistre.',
      'Le serveur garde maintenant une copie de secours à chaque fois qu’une sauvegarde contient moins de séances qu’avant.',
    ],
  },
  {
    version: '4.47.4',
    date: '2026-11-14',
    title: 'Coach IA',
    items: ['Les textes parlent maintenant simplement du « coach IA ».'],
  },
  {
    version: '4.47.3',
    date: '2026-11-14',
    title: 'Rappel photo en haut',
    items: ['Le rappel « pense à ta photo » arrive maintenant en haut de l’écran, sur fond plein : il ne cache plus « Parle à ton coach ».'],
  },
  {
    version: '4.47.2',
    date: '2026-11-13',
    title: 'Dictée : prochaine séance',
    items: ['« Prochaine séance » n’a plus de texte en double au-dessus de la case.'],
  },
  {
    version: '4.47.1',
    date: '2026-11-13',
    title: 'Dictée plus sobre',
    items: ['Dictée : la phrase de test et l’exemple dans la zone de texte sont retirés.'],
  },
  {
    version: '4.47',
    date: '2026-11-13',
    title: 'Prêt pour les premiers testeurs',
    items: [
      'Réglages → « Confidentialité et mentions légales » : ce que l’appli fait de tes données, noir sur blanc. À la création d’un compte, il faut l’accepter ; les comptes existants le confirment une fois.',
      'Réglages → Mon compte → « Supprimer mon compte » : efface ton compte et toutes tes données, en ligne et sur le téléphone.',
      'Réglages → « Signaler un problème / une idée » : ton message arrive directement au créateur de l’appli. Les plantages sont aussi signalés tout seuls (sans tes données).',
      'Coach : une seule question à la fois en haut de la page (la suivante vient après), la page ne défile plus pour rien.',
      'Exercices : sur ordinateur, tous les groupes sont visibles (et la molette fait glisser les rangées). Dictée : sous-titre raccourci.',
    ],
  },
  {
    version: '4.46',
    date: '2026-11-13',
    title: 'Séries et répétitions vérifiées sur tout le catalogue',
    items: [
      'Sauts : ils gardent leur forme (par exemple 3 × 5 au saut vertical, 4 × 4 au box jump) au lieu du 3 × 8 de ton profil. Ceux que tu venais d’ajouter sont corrigés tout seuls.',
      'Même chose pour l’haltérophilie (séries courtes de 1 à 5), les épreuves HYROX (un trajet = une répétition), les figures de calisthénie (muscle-up, pistol…) et les burpees, mountain climbers et wall balls.',
      'Profil Puissance : les 3 à 5 répétitions lourdes ne concernent plus que les gros exercices. L’isolation et la prévention (rotation externe de l’épaule, curl…) restent entre 8 et 12.',
      'Charges légères : quand le plus petit cran ferait plus de +10 % d’un coup (haltère de 4 kg…), le coach monte d’abord les répétitions, puis la charge.',
      'Poirier, L-sit et front lever sont bien chronométrés (en secondes) ; les pompes pseudo-planche se comptent en répétitions.',
    ],
  },
  {
    version: '4.45',
    date: '2026-11-13',
    title: 'Façon de travailler : Auto et Normale',
    items: [
      '« Auto » : le coach gère tout, tu ne touches à rien (c’est le réglage de départ).',
      '« Normale » (séries classiques) se combine maintenant avec les autres : par exemple Normale + Pliométrie = des sauts en début de séance, puis tes séries habituelles.',
      'Le coach intelligent comprend aussi « séance normale avec des sauts » et « laisse le coach décider ».',
    ],
  },
  {
    version: '4.44',
    date: '2026-11-13',
    title: 'Ton avatar dès l’accueil',
    items: [
      'Nouvelle étape « Ton avatar » dans l’assistant d’accueil d’un nouveau compte : peau, silhouette, cheveux, haut, bas et chaussures, avec l’aperçu animé.',
      'Rien d’obligatoire : « Suivant » garde le personnage par défaut. Tout reste modifiable ensuite dans le profil → Mon avatar.',
    ],
  },
  {
    version: '4.43',
    date: '2026-11-13',
    title: 'Séances mixtes et exercices de ton sport',
    items: [
      'Façon de travailler : tu peux en choisir plusieurs à la fois (par exemple pauses iso + explosif). Le coach les répartit : l’explosif sur les gros exercices, les autres en alternance.',
      'Chaque façon est expliquée sous les boutons. Pauses iso = tes répétitions avec un arrêt de 3 à 5 s à chaque rep ; tenues iso = une seule position tenue 20 à 30 s, sans répétitions (plus long).',
      'Pliométrie : des sauts arrivent en début de séance et remplacent un ou deux exercices. Si tu n’en suivais aucun, ceux de ton sport sont ajoutés tout seuls.',
      'La charge reste affichée dans le résumé de chaque exercice (« 4 × 5 · tiens 5 s · 47,5 kg »), même en isométrie ou en explosif.',
      'Nouvel exercice : un onglet avec ton sport (par exemple Volley) liste tous les exercices adaptés, et « Cardio » a son logo cœur.',
    ],
  },
  {
    version: '4.42',
    date: '2026-11-13',
    title: 'Isométrie, excentrique, explosif et pliométrie',
    items: [
      'Prochaine séance (ou un jour de « Ma semaine ») → « Façon de travailler » : Iso (pauses), Tenues, Excentrique, Explosif ou Pliométrie. Le coach adapte chaque exercice : aux tractions en isométrie, par exemple, 5 reps en tenant 5 s en haut, menton au-dessus de la barre.',
      'Pendant la séance guidée : un chrono de tenue (bip à la fin) pour l’isométrie, et le rappel « descente lente » pour l’excentrique.',
      '14 exercices de pliométrie (squat sauté, box jump, sautillements, saut d’attaque et de contre au volley, pompes claquées, médecine-ball…), avec leur animation. Coach → Réglages → « Pliométrie et façons de travailler » : 0 à 3 séances avec des sauts par semaine, toujours en début de séance.',
      'Chaque sport a son programme de performance (carte du sport) : détente au volley et en danse, sprint au football et au rugby, vitesse de service au tennis, départs en natation, économie de course, force des doigts en escalade (isométrie), force des jambes à vélo… Un bouton le met en place. Le coach intelligent comprend « fais-moi des entraînements pour progresser en <ton sport> » et « séance axée sur l’isométrie ».',
      'Les études sur lesquelles le coach s’appuie sont dans la même carte (Markovic 2007, Ramirez-Campillo 2020, Oranchuk 2019, Roig 2009…).',
    ],
  },
  {
    version: '4.41',
    date: '2026-11-13',
    title: 'T-shirt Road2Fit et maillot à ton numéro',
    items: [
      'Nouveau dans la boutique (Motif du haut) : le t-shirt Road2Fit, noir avec l’haltère néon du logo, pour 50 pièces.',
      'Maillot numéro : une fois acheté, écris le numéro que tu veux (jusqu’à 3 caractères, chiffres ou lettres) dans la case « Numéro ».',
      'Les objets de tête (bandeau, bonnet, casquette, bob, casque, couronne…) s’adaptent maintenant à ta coiffure, même avec des cheveux bouclés ou un foulard, et ne cachent plus les yeux.',
    ],
  },
  {
    version: '4.40',
    date: '2026-11-13',
    title: 'La boutique de ton avatar',
    items: [
      'Profil → « Mon avatar » → onglet « Boutique » : 61 objets pour ton personnage (casquettes, bandeaux, lunettes, barbes, chaînes, médaille, montre, gants, ceinture de force, genouillères, chaussettes, motifs de maillot, chaussures dorées, halos…).',
      'Chaque niveau gagné te rapporte des pièces, de plus en plus : +14 au niveau 2, +30 au niveau 10, +50 au niveau 20. Tu commences avec 30 pièces.',
      '« Essayer » montre l’objet sur l’aperçu sans rien dépenser ; « Acheter » le paie et le met ; ensuite « Porter » ou « Retirer » quand tu veux.',
      'Juste pour le style : aucun effet sur ton entraînement. Tes achats sont gardés sur tous tes appareils.',
    ],
  },
  {
    version: '4.39',
    date: '2026-11-13',
    title: 'Ton avatar dans les animations',
    items: [
      'Profil (l’icône en haut à gauche) → « Mon avatar » : habille le personnage des animations d’exercices à ton goût.',
      'Peau, silhouette, cheveux (courts, rasés, bouclés, queue de cheval, chignon, foulard, crâne rasé) et leur couleur, haut (t-shirt, débardeur, manches longues, brassière), bas (short, cycliste, legging, jogging) et chaussures, chacun dans la couleur de ton choix.',
      'Aperçu en direct ; « Personnage par défaut » remet celui d’avant. Les accessoires gagnés avec les niveaux arriveront plus tard.',
    ],
  },
  {
    version: '4.38',
    date: '2026-11-12',
    title: 'Signaler une analyse vidéo fausse',
    items: [
      'Sous l’analyse d’une série filmée : « Cette analyse est fausse ? Signaler une erreur ». Coche ce qui est faux (nombre de reps, menton, mauvaise personne suivie, conseils) et donne le bon nombre de reps.',
      'Seul le squelette de ta série (des points, en chiffres) est envoyé, jamais l’image ni la vidéo. Ces cas servent à corriger l’analyse.',
      'Il faut être connecté à ton compte.',
    ],
  },
  {
    version: '4.37',
    date: '2026-11-12',
    title: 'Push / Pull / Legs et Haut / Bas, même à 3 séances',
    items: [
      'Coach → Réglages → Organisation des séances : Auto, Push / Pull / Legs, Haut / Bas, ou Corps entier + Jambes + Haut. Push / Pull / Legs et Haut / Bas marchent avec 2 à 6 séances par semaine.',
      'À 2 séances en Push / Pull / Legs, la suite continue d’une semaine à l’autre : chaque type revient.',
      'Le coach comprend maintenant « je veux un push pull legs, 3 séances par semaine » et règle le bon rythme (avant, il ne savait pas le faire).',
    ],
  },
  {
    version: '4.36',
    date: '2026-11-12',
    title: 'Choisis le thème de ta séance',
    items: [
      'Sur ta prochaine séance : « Thème de la séance » avec Haut, Bas, Push (pousser : pectoraux, épaules, triceps), Pull (tirer : dos, biceps) ou Complet. Le coach refait la séance avec les bons exercices.',
      'Pour un autre jour : touche-le dans « Ma semaine ». « Auto » rend la main au coach.',
      'Tu peux aussi le demander au coach : « aujourd’hui je veux une séance de pousser, demain de tirer ».',
    ],
  },
  {
    version: '4.35',
    date: '2026-11-12',
    title: 'Un bip à chaque rep validée',
    items: [
      'Analyse vidéo : un bip à chaque rep comptée, que tu entends dans tes écouteurs pendant la série. Pas de bip = rep pas comptée.',
      'Activé au départ ; le haut-parleur en haut de l’écran de la caméra le coupe ou le remet (réglage gardé).',
    ],
  },
  {
    version: '4.34',
    date: '2026-11-12',
    title: 'Trois bugs corrigés',
    items: [
      'Une séance guidée pas terminée par « Enregistrer la séance » restait seulement sur le téléphone (invisible pour tes amis). Le lendemain, elle est maintenant enregistrée toute seule à sa date.',
      'La caméra ne fait plus planter l’appli (écran « Oups ») quand elle ne peut pas se charger : elle est préparée dès le début de la séance, et sinon un message propose de recharger ou de continuer sans filmer.',
      '« Lancer l’analyse du coach » marche à nouveau après avoir réduit puis rouvert la séance, rechargé l’appli ou calibré le menton.',
    ],
  },
  {
    version: '4.33',
    date: '2026-11-12',
    title: 'Corriger ta série pendant le repos',
    items: [
      'Pendant le repos, « Série faite : 12 reps » avec − / + : corrige le nombre de reps (ou de secondes) de la série que tu viens de faire, avec ou sans vidéo. Par exemple 10 si la caméra en a vu 8 et que tu en avais prévu 12.',
    ],
  },
  {
    version: '4.32',
    date: '2026-11-12',
    title: 'Analyse vidéo : moins perdue quand tu sors du cadre',
    items: [
      'Réglé sur ta vidéo d’extensions lombaires : 10 reps comptées sur 10 (avant : 3).',
      'Quand ton corps sort en partie de l’image, la détection pouvait sauter sur un « fantôme » immobile (reflet, matériel). L’analyse garde maintenant la personne qui bouge et suit le meilleur point de ton corps.',
      'Conseil : filme-toi le corps entier dans l’image, ça reste ce qui marche le mieux.',
    ],
  },
  {
    version: '4.31',
    date: '2026-11-12',
    title: 'Me filmer : c’est bien toi qui es suivi',
    items: [
      'Quand d’autres personnes passent ou s’entraînent derrière toi, l’analyse vidéo suit la personne au premier plan (la plus proche du téléphone) et reste sur elle pendant toute la série.',
    ],
  },
  {
    version: '4.30',
    date: '2026-11-12',
    title: 'Me filmer : zoom et grand angle',
    items: [
      'Avant que l’analyse démarre, des boutons − / + en haut à gauche permettent de dézoomer (grand angle, si ton téléphone le permet) ou de zoomer. Le réglage est gardé pour la prochaine fois.',
      'Si le téléphone présente ses objectifs séparément, un bouton « Objectif » passe de l’un à l’autre. Sinon, un petit message te le dit.',
    ],
  },
  {
    version: '4.29',
    date: '2026-11-12',
    title: 'Analyse vidéo : le bon nombre de reps',
    items: [
      'Le comptage a été réglé sur une vraie vidéo de développé couché : les 9 reps sont comptées, et le moment où tu t’assois ou te relèves ne l’est plus.',
      'Une rep compte si ton corps revient à sa place à la fin. Te relever, t’installer ou marcher n’en sont pas. Les pieds mal vus (cachés par le banc) ne font plus rater de vraies reps.',
    ],
  },
  {
    version: '4.28',
    date: '2026-11-12',
    title: 'Ton record au jeu, chez tes amis',
    items: [
      'Onglet Amis : le record de chacun au jeu pendant le repos s’affiche dans la liste et sur son profil.',
      'Ton record est maintenant gardé dans ta sauvegarde : tu le retrouves sur tous tes appareils.',
    ],
  },
  {
    version: '4.27',
    date: '2026-11-12',
    title: 'Repos : les disques à préparer',
    items: [
      'Pendant le repos, le schéma des disques de ta prochaine série (échauffement compris) s’affiche : tu peux préparer ta barre sans attendre.',
      'L’analyse vidéo d’un exercice ne reste plus affichée pendant l’échauffement de l’exercice suivant.',
    ],
  },
  {
    version: '4.26',
    date: '2026-11-12',
    title: 'Analyse vidéo : moins de reps en trop',
    items: [
      'Tractions : une rep ne compte que si tes mains sont sur la barre. Te mettre en place, lâcher la barre ou marcher jusqu’au téléphone ne comptent plus.',
      'Tous les exercices : un mouvement fait au début ou à la fin, ailleurs que l’endroit de tes reps (installation, quelques pas), n’est plus compté.',
    ],
  },
  {
    version: '4.25',
    date: '2026-11-12',
    title: 'Tractions : le menton mieux vu, et calibrable',
    items: [
      'Analyse vidéo des tractions : la barre est maintenant repérée par tes poignets (et non plus le bout des doigts, souvent mal placé) et le menton est mesuré au plus haut de chaque rep. Les reps où ton menton passe la barre ne devraient plus être comptées comme ratées.',
      'Calibration du menton : avant la série, « Calibrer le menton » (garde le menton juste au niveau de la barre 2 secondes). Ou après, si l’analyse se trompe : « Mon menton passait la barre ». L’algorithme et le coach IA se calent sur toi pour les séries suivantes.',
    ],
  },
  {
    version: '4.24',
    date: '2026-11-12',
    title: 'Analyse vidéo : c’est toi qui arrêtes',
    items: [
      'Me filmer : la vidéo ne s’arrête plus toute seule. Fais toutes tes reps, puis touche « Série terminée » : le coach analyse ensuite.',
      'Comptage des reps plus fiable : un mouvement trop bref (un point du squelette qui « saute ») ou quelques pas pour aller jusqu’au téléphone ne comptent plus comme des répétitions.',
    ],
  },
  {
    version: '4.23',
    date: '2026-11-12',
    title: 'Où ça fait mal, et séance à la maison',
    items: [
      '« J’ai mal quelque part » montre le schéma de tes muscles : touche celui qui te fait mal, il passe du vert au rouge. Tous les muscles suivis y sont, avec le côté droit ou gauche (par exemple triceps droit). Les articulations ont aussi leur bouton G / D.',
      'Pas à la salle ? Sur ta prochaine séance, « À la maison » : le coach la refait exceptionnellement avec ce qui se fait chez toi. S’il manque des exercices, il te propose d’en ajouter, réservés à tes séances à la maison. « Revenir en salle » remet la séance d’origine.',
    ],
  },
  {
    version: '4.22',
    date: '2026-11-12',
    title: 'Chez toi ou en salle',
    items: [
      'Coach → Réglages → « Où tu t’entraînes » : en salle, chez toi ou les deux, avec ton matériel (haltères, barre, banc, barre de traction…). Chez toi, le coach ne programme que ce qui est faisable et te propose des remplaçants. Trois nouveaux exercices sans matériel : squat, fentes et pompes mains surélevées.',
      '« J’ai mal quelque part » (Réglages du Coach ou menu de la séance) : les exercices qui sollicitent la zone sont marqués « à ménager », et le changement d’exercice propose d’abord ceux qui l’épargnent.',
      'Rappel de séance : une notification le jour prévu (appli installée), ou tes prochaines séances dans ton agenda avec une alarme.',
      'Bilan : « Tes 4 dernières semaines » en tête (séances faites sur prévues, progrès par exercice). Pour débuter : Lexique → « Les bases », et un repère « première fois » pour choisir ta charge.',
      'L’appli s’ouvre plus vite (écrans chargés à la demande) et te prévient si le stockage du téléphone est plein.',
    ],
  },
  {
    version: '4.21.3',
    date: '2026-11-10',
    title: 'Schéma à la bonne taille',
    items: [
      'Le schéma des disques s’adapte : un peu plus grand sur un grand écran, plus large quand il y a beaucoup de disques, et jamais trop petit pour lire les poids.',
    ],
  },
  {
    version: '4.21.2',
    date: '2026-11-10',
    title: 'Une vraie barre',
    items: [
      'Schéma des disques : la barre a maintenant ses stries (comme une vraie barre) et des butées claires entre la barre et les disques. Schéma plus petit.',
    ],
  },
  {
    version: '4.21.1',
    date: '2026-11-10',
    title: 'La barre entière',
    items: [
      'Le schéma des disques montre la barre entière, bien centrée, avec les mêmes disques de chaque côté, écrits en miroir. Chiffres plus fins, plus lisibles.',
    ],
  },
  {
    version: '4.21',
    date: '2026-11-10',
    title: 'Les disques en schéma',
    items: [
      'Séance guidée : les disques à mettre sur la barre sont maintenant dessinés (la barre, ses disques avec leur poids écrit dessus, « × 2 ») au lieu d’être écrits en texte. Sur la série et sur l’échauffement.',
    ],
  },
  {
    version: '4.20',
    date: '2026-11-10',
    title: 'Revois le moment',
    items: [
      'Série filmée : touche un point relevé par le coach (« ▶ Voir ») pour revoir le moment exact dans la vidéo, en boucle et au ralenti, avec ton squelette par-dessus.',
      'Plusieurs reps concernées ? Passe de l’une à l’autre, ou revois toute la série.',
      '« Garder la vidéo » l’enregistre sur ton téléphone. Sinon, elle est effacée à la série suivante : rien n’est envoyé.',
    ],
  },
  {
    version: '4.19',
    date: '2026-11-10',
    title: 'Le coach regarde ta série',
    items: [
      'Séance guidée : « Me filmer » sur l’écran de la série. Pose ton téléphone (de profil ou de face selon l’exercice) : l’analyse démarre toute seule quand tout ton corps est visible, compte tes reps en direct et s’arrête toute seule à la fin.',
      'Pendant le repos, le coach te dit ce qu’il a vu : profondeur, bras ou hanches tendus, buste, genoux, élan, tempo, fin de série plus lente… avec une correction pour chaque point. Bouton haut-parleur pour l’écouter.',
      'La caméra a compté un autre nombre de reps ? Un bouton corrige la série. Elle se rouvre toute seule à la série suivante du même exercice.',
      'Coach intelligent activé : un onglet « Coach IA » te propose une analyse plus personnalisée, seulement si tu la lances (environ 1 centime).',
      'La vidéo reste sur ton téléphone : rien n’est enregistré ni envoyé. La 1re fois, environ 20 Mo sont téléchargés (Wi-Fi conseillé).',
    ],
  },
  {
    version: '4.18.3',
    date: '2026-11-09',
    title: 'Le tapis de course',
    items: [
      'Jeu du repos : les haltères empilés sont remplacés par un tapis de course. Trop haut pour un saut simple : swipe 2 fois vers le haut pour le double saut.',
    ],
  },
  {
    version: '4.18.2',
    date: '2026-11-09',
    title: 'Double saut',
    items: [
      'Jeu du repos : parfois deux haltères empilés arrivent. Swipe 2 fois vers le haut pour faire un double saut (une astuce s’affiche la première fois).',
    ],
  },
  {
    version: '4.18.1',
    date: '2026-11-09',
    title: 'Jeu du repos plus grand',
    items: [
      'La zone du jeu est deux fois plus haute : plus de place pour glisser le doigt.',
      'Un petit tuto « Swipe » (flèches haut et bas) s’affiche à droite tant que tu n’as pas fait les deux gestes.',
    ],
  },
  {
    version: '4.18',
    date: '2026-11-09',
    title: 'Un petit jeu pendant le repos',
    items: [
      'Séance guidée : touche la manette sur l’écran de repos pour jouer. Glisse vers le haut pour sauter les haltères, vers le bas (doigt posé) pour passer sous les barres de traction.',
      'À la fin du repos, la partie se met en pause et reprend au repos suivant. Ton record est gardé.',
    ],
  },
  {
    version: '4.17',
    date: '2026-11-09',
    title: 'Nouvelle navigation',
    items: [
      'En bas, « Communauté » ouvre directement Souvenirs et Amis.',
      'Bilan, Trophées, Récompenses et Épreuve de rang : touche ton profil en haut à gauche.',
      'L’engrenage en haut à droite regroupe les réglages, la couleur du néon et les Nouveautés, avec une pastille quand il y a du nouveau à lire.',
    ],
  },
  {
    version: '4.16',
    date: '2026-11-09',
    title: 'Photos entre amis',
    items: [
      'Amis : active « Montrer ma dernière photo de séance à mes amis » pour qu’elle apparaisse dans ton profil chez eux (désactivé au départ).',
      'Souvenirs : « Taguer un ami » sur une de tes photos (amis qui t’ont ajouté aussi) : elle apparaît dans ses Souvenirs.',
      'Quand un ami te tague, une pastille s’affiche sur Souvenirs jusqu’à ce que tu l’ouvres.',
    ],
  },
  {
    version: '4.15.1',
    date: '2026-11-09',
    title: 'Prénom visible chez les amis',
    items: [
      'Ton prénom est bien envoyé à tes amis dès l’ouverture de l’appli (avant, il pouvait rester « Ami sans prénom » tant que tu n’avais pas fait de nouvelle séance).',
    ],
  },
  {
    version: '4.15',
    date: '2026-11-09',
    title: 'Dicte ta prochaine séance',
    items: [
      'Le micro a deux onglets : « Séance faite » (comme avant) et « Prochaine séance ». Dicte ou colle la séance que tu veux faire (« jeudi développé couché 4x6 à 55 kg, tractions 3x8 ») : le coach la propose à la place de la sienne, telle quelle.',
      'Tu peux toujours l’ajuster ou revenir à la proposition du coach. « Sans élastique » est bien compris.',
      'Du cardio dicté (« samedi 40 minutes de course ») devient ta séance de cardio de ce jour-là, exactement comme demandé.',
    ],
  },
  {
    version: '4.14.4',
    date: '2026-11-09',
    title: 'Cardio du jour : résumé toujours là',
    items: [
      'Quand le cardio du jour est dans le grand rond, l’encadré « Cardio » reste en haut (avec son résumé) tant que la séance n’est pas faite.',
    ],
  },
  {
    version: '4.14.3',
    date: '2026-11-09',
    title: 'Page Séance symétrique',
    items: [
      'Sur téléphone, « Parle à ton coach » est centré entre le micro et le « + », avec le même écart en bas qu’au-dessus du premier encadré : la page est symétrique autour du grand rond.',
    ],
  },
  {
    version: '4.14.2',
    date: '2026-11-09',
    title: 'Fenêtre de la séance sans défilement',
    items: [
      'La fenêtre de la prochaine séance ne défile plus pour rien : elle remonte juste ce qu’il faut pour que tout tienne, bouton « Lancer » compris.',
    ],
  },
  {
    version: '4.14.1',
    date: '2026-11-09',
    title: '« Parle à ton coach » en bas',
    items: [
      'Sur téléphone, « Parle à ton coach » est collé à la barre des onglets du Coach, et le rond prend la place libérée.',
    ],
  },
  {
    version: '4.14',
    date: '2026-11-09',
    title: 'Maxima plus justes',
    items: [
      'Ton max est la moyenne de tes séances récentes (les plus courtes et les plus récentes comptent le plus), avec tes répétitions en réserve, jusqu’à 12 répétitions.',
      'Une séance sans ressenti ne compte plus dans le max. « Noter la séance » a maintenant un choix de ressenti (facultatif).',
      'Note un vrai record dans « Mon maximum » : l’appli règle un coefficient propre à cet exercice. Le tableau des charges dit quoi mettre pour X répétitions en en gardant Y en réserve.',
    ],
  },
  {
    version: '4.13.4',
    date: '2026-11-08',
    title: 'Page Séance calée tout de suite',
    items: [
      'En revenant sur le Coach, le rond et « Parle à ton coach » sont à leur place dès la première image : plus de bouton qui descend après coup.',
    ],
  },
  {
    version: '4.13.3',
    date: '2026-11-08',
    title: '« Parle à ton coach » reste en place',
    items: [
      'En revenant sur le Coach depuis un autre onglet, « Parle à ton coach » et le rond reprennent leur place (plus besoin de rafraîchir).',
    ],
  },
  {
    version: '4.13.2',
    date: '2026-11-08',
    title: 'Page Séance stable',
    items: [
      'En revenant sur la page Séance, la barre des onglets du Coach ne passe plus par le milieu de l’écran et les boutons ne bougent plus.',
    ],
  },
  {
    version: '4.13.1',
    date: '2026-11-08',
    title: 'Fenêtre de la séance en bas',
    items: [
      'La fenêtre de la prochaine séance est collée en bas de l’écran, comme celle du cardio, et commence sous l’encadré « Séance » : le retoucher la referme.',
    ],
  },
  {
    version: '4.13',
    date: '2026-11-08',
    title: 'Page Séance sans défiler',
    items: [
      'Coach → Séance tient dans l’écran : en haut les encadrés « Séance » (toucher = voir et modifier la prochaine séance) et « Cardio », au milieu le grand rond, dessous « Parle à ton coach ».',
      'Les questions à répondre une fois (ton objectif, as-tu déjà un coach, le cardio…) apparaissent en haut comme des notifications, puis disparaissent : tu les retrouves dans Réglages.',
      'Sur téléphone, les onglets du Coach (Séance, Semaine, Objectifs…) sont en bas, au-dessus de la barre de navigation.',
    ],
  },
  {
    version: '4.12.1',
    date: '2026-11-08',
    title: 'Retrouver sa séance perso',
    items: [
      'Après « Revenir à la proposition du coach », un bouton « Revenir à ma séance perso » la remet comme elle était (pareil pour le réglage d’un exercice : « Revenir à mon réglage »).',
      'Séance perso : l’encadré jour / groupes / exercices à ajouter est rangé derrière un petit crayon.',
    ],
  },
  {
    version: '4.12',
    date: '2026-11-08',
    title: 'Prochaine séance plus compacte',
    items: [
      'Prochaine séance : chaque exercice tient en deux lignes. Le crayon ouvre la charge, les répétitions, les séries, la forme, et Changer / Monter / Descendre / Retirer.',
      'Le titre de la séance dit ce qu’elle travaille : « Haut du corps », « Bas du corps » ou « Corps entier » (plus de 70 % d’exercices en haut ou en bas, sinon corps entier).',
      'Cardio : toucher la carte ouvre le résumé de la séance (étapes, durées, vitesses), avec « Lancer » en bas.',
    ],
  },
  {
    version: '4.11',
    date: '2026-11-08',
    title: 'Ressenti à part, exercice supprimable',
    items: [
      'Séance guidée : à la fin d’un exercice, un écran à part te demande ton ressenti (1 à 10). Une seule fois : ensuite, le chrono du repos s’affiche en grand.',
      'Menu ⋯ de la séance : « Supprimer l’exercice de la séance » le retire complètement (rien n’est enregistré pour lui).',
    ],
  },
  {
    version: '4.10',
    date: '2026-11-08',
    title: 'Les boutons clés ressortent',
    items: [
      'Les boutons les plus importants (Lancer, Reprendre, Série faite, Série suivante, Enregistrer) ont une touche de la couleur complémentaire de ton néon : framboise pour le vert citron, jaune pour le violet, orange pour le bleu…',
      'La couleur que tu as choisie reste la couleur principale : les grands boutons gardent ta couleur avec un liseré, seuls les petits boutons sont pleins de la complémentaire.',
    ],
  },
  {
    version: '4.9.3',
    date: '2026-11-08',
    title: 'Échauffement : la barre fait 20 kg',
    items: [
      'Les exercices à la barre dont le nom ne dit pas « barre » (développé couché prise serrée, push press, jetés, squat bras tendus) sont reconnus : échauffement jamais sous 20 kg, disques indiqués.',
    ],
  },
  {
    version: '4.9.2',
    date: '2026-11-08',
    title: 'Disques à l’échauffement',
    items: [
      'Séance guidée : à l’échauffement d’un exercice à la barre, l’appli dit aussi quels disques mettre de chaque côté.',
      'L’échauffement à la barre ne descend jamais sous la barre seule (20 kg).',
    ],
  },
  {
    version: '4.9.1',
    date: '2026-11-08',
    title: 'Dictée sur Android',
    items: [
      'Sur Android, la dictée répétait chaque mot plusieurs fois (« hier hier j’ai hier j’ai eu… ») : la phrase s’écrit maintenant une seule fois.',
    ],
  },
  {
    version: '4.9',
    date: '2026-11-07',
    title: 'Noter une séance oubliée',
    items: [
      'Dictée : dis « hier », « avant-hier », « mardi », « il y a 3 jours » ou « le 3 novembre » et la séance est notée à ce jour-là (la date s’affiche avant de valider, tu peux la changer).',
      'Dictée : « 1h30 » ou « 2 heures et demie » sont bien compris.',
      'Journal sur téléphone : toucher un jour ouvre son résumé dans une fenêtre.',
    ],
  },
  {
    version: '4.8.3',
    date: '2026-11-07',
    title: 'Cardio bien visible dans ta semaine',
    items: ['« Ma semaine » : les jours de cardio sont encadrés (rose, vert une fois faits) ; seuls les jours de repos restent gris.'],
  },
  {
    version: '4.8.2',
    date: '2026-11-07',
    title: 'Tes jours de cardio',
    items: [
      'Réglages → Cardio : choisis les jours de ton cardio ; le coach ne le met plus que ces jours-là. Tu peux aussi le demander dans « Parle à ton coach ».',
      'Ordinateur : le grand rond de la séance ne se retrouve plus isolé au milieu d’un grand vide après avoir ouvert une fenêtre.',
    ],
  },
  {
    version: '4.8.1',
    date: '2026-11-07',
    title: 'Cardio : ta vitesse et ta distance',
    items: [
      'Chaque étape du cardio donne la vitesse à tenir (km/h et minutes au km) et la distance à faire, plus besoin de montre cardio.',
      'Course : donne un temps récent (ex. 5 km en 28:30) dans Réglages → Cardio, ou laisse le coach le lire dans tes courses notées ; il en tire ta vitesse facile et ta vitesse de fractionné.',
      'Marche : vitesse et au moins 100 pas par minute (25 pas en 15 secondes).',
    ],
  },
  {
    version: '4.8',
    date: '2026-11-07',
    title: 'Le coach entraîne aussi ton cœur',
    items: [
      'Cardio à la demande : marche, course, vélo, rameur ou elliptique, selon ton objectif (perdre du poids, améliorer ton cardio, santé du cœur). À activer sur la page Séance ou dans Réglages → Cardio.',
      'Séances guidées avec minuteur : échauffement, efforts, récupération, son et vibration à chaque étape. Pour débuter la course : alternance course / marche qui s’allonge toute seule.',
      'Les séances sont placées dans ta semaine autour de la muscu et du sport, et leurs calories comptent dans les calories du jour.',
      'Page Équilibre : ton cœur est suivi comme un muscle (minutes de la semaine, repère de l’OMS).',
      'Tu peux aussi demander du cardio ou du running au coach dans la discussion.',
    ],
  },
  {
    version: '4.7.1',
    date: '2026-11-06',
    title: 'Ton niveau en haut',
    items: ['Ton niveau s’affiche à côté de ton prénom, en haut de l’écran.'],
  },
  {
    version: '4.7',
    date: '2026-11-06',
    title: 'Pour ceux qui s’entraînent souvent',
    items: [
      '4 séances par semaine ou plus : le coach passe en haut / bas du corps (4), puis poussée / tirage / jambes (5 et 6), au lieu de n’en prévoir que 2.',
      'Séance guidée : « La dernière fois » sous chaque série, les disques à mettre sur la barre, un record fêté dès qu’il tombe, et « Machine prise ? » dans le menu ⋯ pour changer d’exercice (annulable).',
      'Notification « Repos terminé » quand le téléphone est verrouillé ou l’appli en arrière-plan.',
      'Plus → Importer depuis Hevy ou Strong : récupère ton historique d’une autre appli.',
      'Accueil : aide élastique gardée tant que tu ne fais pas sans aide des séries complètes (tractions, dips), lest possible si tu en fais déjà avec ; l’objectif n’est plus redemandé, une seule cible par exercice.',
    ],
  },
  {
    version: '4.6.2',
    date: '2026-11-06',
    title: 'Nouvelle icône néon',
    items: [
      'Nouvelle icône de l’appli : un haltère en tube néon sur fond noir (onglet du navigateur et appli installée).',
      'Préparation de l’appli Android : le site la reconnaît, elle s’ouvre en plein écran sans barre d’adresse.',
    ],
  },
  {
    version: '4.6.1',
    date: '2026-11-06',
    title: 'Road2Fit en haut sur téléphone',
    items: ['Sur téléphone, « Road2Fit » réapparaît en haut à côté de l’engrenage. Le badge de sauvegarde n’y montre plus que ⚠ pour laisser la place à ton prénom.'],
  },
  {
    version: '4.6',
    date: '2026-11-06',
    title: 'Le grand rond en tube néon',
    items: [
      'Style néon : le grand rond du Coach a un intérieur sombre et un contour qui brille comme un tube néon, avec des ondes qui partent de son bord.',
      'La durée de la séance est sous « Séance du jour », le rond tient entier dans l’écran, même sur un petit téléphone.',
    ],
  },
  {
    version: '4.5.4',
    date: '2026-11-06',
    title: 'Les muscles de la séance dans le rond',
    items: ['Le grand rond du Coach montre le schéma du corps (face et dos) avec les muscles travaillés pendant la séance, à la place de la liste des exercices.'],
  },
  {
    version: '4.5.3',
    date: '2026-11-06',
    title: 'Chrono du gainage',
    items: ['Séance guidée : pour une tenue (gainage, planche…), le chrono s’arrête tout seul au temps prévu de la série, avec un petit son et une vibration, puis passe au repos.'],
  },
  {
    version: '4.5.2',
    date: '2026-11-06',
    title: 'Écrans d’accueil lisibles',
    items: [
      'Style néon : les choix sélectionnés et les boutons de l’assistant d’accueil ont un texte sombre sur la couleur du néon (le blanc était illisible).',
      'Les boutons grisés (pas encore disponibles) sont plus lisibles.',
      'Coach : la page défile tout de suite, les menus ne s’écartent plus du grand rond au début du défilement.',
    ],
  },
  {
    version: '4.5.1',
    date: '2026-11-06',
    title: 'Le grand rond s’anime',
    items: [
      'Quand tu touches « Lancer » ou « Reprendre », tout le rond s’enfonce, rebondit et lance une onde de lumière avant d’ouvrir la séance.',
      'Le rond occupe tout le haut de l’écran : en dessous, seul le titre « Prochaine séance » dépasse.',
    ],
  },
  {
    version: '4.5',
    date: '2026-11-06',
    title: 'Carte ronde et icônes',
    items: [
      'La grande carte de ta séance, en haut du Coach, devient un cercle.',
      'Prochaine séance : touche l’icône pour voir le mouvement, et le crayon pour le « pourquoi » et les réglages de l’exercice (un point orange = modifié par toi).',
    ],
  },
  {
    version: '4.4.3',
    date: '2026-11-06',
    title: 'Fiches d’exercice qui ne défilaient plus',
    items: ['La fiche d’un exercice (et les autres fenêtres) défile de nouveau jusqu’en bas sur téléphone.'],
  },
  {
    version: '4.4.2',
    date: '2026-11-05',
    title: 'Icônes à la bonne taille',
    items: ['Sur un bouton sélectionné (texte plus grand, en majuscules), l’icône grandit avec le texte.'],
  },
  {
    version: '4.4.1',
    date: '2026-11-05',
    title: 'Icônes qui disparaissaient',
    items: [
      'Séance guidée : « Cuit », « Normal » et « En forme » ont le même aspect, chacun avec son icône (celle de « Normal » ne disparaît plus).',
      'Les icônes des boutons sélectionnés (pages du Coach, « Mon poids »…) restent visibles en style néon.',
    ],
  },
  {
    version: '4.4',
    date: '2026-11-05',
    title: 'Nouveau style « néon de salle »',
    items: [
      'Nouveau look sombre façon salle de sport, avec une couleur de néon au choix (8 couleurs, en haut de « Plus »). Le style classique reste disponible dans les réglages.',
      'Toutes les icônes sont redessinées au trait, dans la couleur de ton néon. Le coach a maintenant un cerveau à casquette.',
      'Une grande carte en haut du Coach montre ta prochaine séance avec le bouton « Lancer ». L’avis du coach affiche sa note dans une jauge.',
      'Petites animations partout : changement d’onglet, fenêtres, écrans de la séance guidée, chiffres qui rebondissent.',
      'Séance guidée : les boutons « précédent » et « réduire » utilisent la même flèche.',
    ],
  },
  {
    version: '4.3',
    date: '2026-11-05',
    title: 'Ton poids dans ton profil',
    items: [
      'Le suivi du poids (pesées, courbe, poids visé) est dans ton profil : touche ton icône en haut à gauche, puis « Mon poids ».',
      'L’onglet « Suivi » disparaît : la barre du bas n’a plus que Coach, Exercices, Journal et Plus.',
    ],
  },
  {
    version: '4.2.2',
    date: '2026-11-05',
    title: 'Bouton « précédent » dans la séance',
    items: ['Séance guidée : un bouton ‹ en haut à gauche ramène à l’écran d’avant (une « Série faite » touchée par erreur est annulée).'],
  },
  {
    version: '4.2.1',
    date: '2026-11-05',
    title: 'Prochaine séance épurée',
    items: [
      'Le jour de ta séance, un gros bouton « Lancer la séance du jour » en haut du Coach.',
      'Profil → « Équilibre des muscles » ouvre directement la page Équilibre du Coach.',
      'Le bouton « 40 min » et les petits textes sous « Lancer » disparaissent : tu adaptes ta séance au début du suivi (« Comment te sens-tu ? »).',
    ],
  },
  {
    version: '4.2',
    date: '2026-11-05',
    title: 'Haltérophilie, HYROX, calisthénie',
    items: [
      'Haltérophilie : épaulé-jeté, arraché, épaulé, versions en puissance et suspendues, push press, jetés, squat bras tendus, snatch balance, tirages (16 exercices), avec animation, conseils et repères (ex. l’arraché vaut environ 80 % de l’épaulé-jeté).',
      'HYROX : poussée et tirage de traîneau, marche du fermier, fentes sac de sable, burpee saut en longueur, avec les charges de course (open femmes / hommes).',
      'Calisthénie : muscle-up (barre et anneaux), dips aux anneaux, pompes en équilibre, poirier, L-sit, front lever, planche, pistol squat, tractions et pompes archer, pompes pseudo-planche, dragon flag.',
      'Fenêtres : la page derrière ne défile plus quand une fenêtre est ouverte (téléphone compris).',
    ],
  },
  {
    version: '4.1',
    date: '2026-11-05',
    title: 'Tout sur un exercice au même endroit',
    items: [
      'La courbe et le maximum de chaque exercice sont dans sa fiche (touche son logo, puis les boutons courbe et maximum). Les onglets « Courbes » et « Mes maxima » disparaissent.',
      'Le maximum tient toujours compte de ton effort ressenti, sans case à cocher.',
      'Prochaine séance : une horloge pour la durée, une flamme pour les calories ; les petits textes sont dans le détail de l’avis du coach.',
      '« Comment te sens-tu ? » est maintenant la première page de la séance guidée : « Cuit » allège la séance (−10 % de charge, une série de moins).',
    ],
  },
  {
    version: '4.0.1',
    date: '2026-11-05',
    title: 'Tes photos souvenirs reviennent',
    items: [
      'Si le téléphone a effacé des photos de sa mémoire, l’appli les retélécharge maintenant depuis ta sauvegarde en ligne (elles n’étaient pas perdues).',
      'Sécurité : seule une photo que tu supprimes toi-même est retirée de la sauvegarde.',
    ],
  },
  {
    version: '4.0',
    date: '2026-11-05',
    title: 'Une appli plus simple et plus fluide',
    items: [
      'Séance guidée en plein écran : un écran par série, avec l’animation du mouvement en haut, puis un écran de repos. Un seul bouton pour avancer ; la flèche en haut à gauche réduit la séance.',
      'Série trop dure ou trop facile (2 reps de moins, 3 de plus) : pendant le repos, le coach propose d’ajuster la charge de la suite, d’un geste.',
      'Coach : des pages séparées (Séance, Semaine, Objectifs, Équilibre, Réglages) au lieu d’une longue page.',
      'Exercices : juste les logos et les noms ; un toucher ouvre la fiche complète. Objectif atteint : une coupe apparaît, touche-la pour valider le niveau suivant.',
      'En haut : seulement ton icône, entourée de ta jauge d’EXP ; touche-la pour voir ton profil (niveau, rang, série, bonus, récompenses).',
      '« Parle à ton coach » devient un bouton qui ouvre la discussion ; micro rond au-dessus du « + » pour dicter ta séance ; beaucoup moins de petits textes.',
    ],
  },
  {
    version: '3.9.2',
    date: '2026-11-05',
    title: 'Des repos adaptés à chaque exercice',
    items: [
      'Le repos se calcule pour chaque exercice selon la charge et le nombre de muscles sollicités : par exemple 3 min pour des tractions à 8 répétitions, 4 min pour un squat lourd, 1 min 15 pour un curl.',
      'D’après les revues scientifiques : plus long pour les charges lourdes et les gros exercices, au moins 1 min partout.',
      'Le repos de chaque exercice s’affiche dans la prochaine séance, avec sa raison dans « Pourquoi ? / Ajuster ».',
    ],
  },
  {
    version: '3.9.1',
    date: '2026-11-04',
    title: 'L’échauffement compte',
    items: [
      'Séance guidée : les séries d’échauffement cochées « Fait » s’ajoutent aux calories de la séance.',
      'Plus d’échauffement affiché quand il n’a pas de sens (gainage planche et autres exercices tenus, abdos).',
    ],
  },
  {
    version: '3.9',
    date: '2026-11-04',
    title: 'Programme de ton coach : l’appli prend le relais, ou pas',
    items: [
      'Après avoir enregistré le programme de ton coach, une question : l’appli prend le relais pour la suite, oui ou non ?',
      'Non : tu gardes ton coach ou tu continues seul. À la fin du programme, le coach de l’appli se met en retrait et montre seulement un aperçu de la séance qu’il aurait proposée.',
      'Tu peux changer d’avis à tout moment, depuis la carte du programme ou l’aperçu.',
    ],
  },
  {
    version: '3.8',
    date: '2026-11-04',
    title: 'Journées doubles, séances en plus et alerte de mise à jour',
    items: [
      'Ma semaine : touche un jour pour ajouter une séance de muscu en plus juste ce jour-là (le reste de la semaine ne bouge pas), annuler la salle, ou ajouter ou retirer ton sport.',
      'Journée double : un même jour peut avoir la muscu ET ton sport (ex. salle puis entraînement le jeudi). Le coach retire alors les jambes ce jour-là. Tu peux aussi le demander au coach intelligent.',
      'Profil de travail « Automatique » : si tu veux perdre ou prendre du poids, le coach passe en hypertrophie (charges modérées à lourdes, près de l’échec) pour garder ou construire du muscle. D’après les études, c’est le déficit calorique qui fait perdre le gras, pas les séries longues.',
      'Alerte de mise à jour corrigée : l’appli vérifie aussi quand tu fais défiler la page, et une pastille « Mise à jour à faire » reste en haut tant que tu n’as pas rafraîchi.',
    ],
  },
  {
    version: '3.7',
    date: '2026-11-04',
    title: 'L’argot de la salle compris partout',
    items: [
      'Plus de 200 mots et abréviations de musculation compris par la dictée, la saisie d’un programme, la recherche d’exercice et le coach : DC, SDT, RDL, OHP, bench, pull-up, élév lat, top set, back-off, @8, à l’échec, « 2 plaques de chaque côté » (= 100 kg), barre à vide…',
      'Nouveau : Plus → « Lexique de la salle », pour chercher un mot (pump, sèche, superset, PR, natty…).',
    ],
  },
  {
    version: '3.6.3',
    date: '2026-11-04',
    title: 'Programme d’un coach : lest et nouveaux exercices',
    items: [
      'Programme de ton coach : le lest est compris (« Dips lestés 3x8 +52,5 kg » = 52,5 kg de lest) et suivi dans la séance guidée.',
      'Un exercice inconnu du programme (muscle-up, isométrie…) n’empêche plus d’enregistrer : à l’enregistrement, le coach le trouve dans le catalogue ou le crée pour tout le monde. Il vérifie aussi les lignes douteuses (« Rowing appui poitrine »).',
      'Noms mieux reconnus : « Curl biceps poulie » → curl poulie, « Mollets machine assise » → mollets assis, « Extension lombaire 50 kg » → machine lombaires.',
    ],
  },
  {
    version: '3.6.2',
    date: '2026-11-04',
    title: 'Erreurs fréquentes réalistes',
    items: [
      '« Voir le mouvement » → Erreur fréquente : les mauvaises exécutions sont maintenant réalistes et propres à chaque exercice, sans personnage qui traverse un banc, un siège ou le sol.',
      'Exemples : développé couché → les fesses décollent du banc ; machines → les fesses décollent du siège ; pompes et planche → le bassin s’affaisse ; squat → le buste plonge ; rowing, soulevé de terre → le dos lâche ; tirages → le buste bascule ; curls, développé debout → le buste part en arrière ; crunch → on tire sur la nuque ; tractions, dips → balancement des jambes.',
    ],
  },
  {
    version: '3.6.1',
    date: '2026-11-04',
    title: 'Animations cohérentes entre les vues',
    items: [
      'Sur toutes les animations à plusieurs vues, les mains et les coudes suivent maintenant le même trajet que la vue de profil, au même moment.',
      'Les coudes ne partent plus sur le côté quand ils doivent rester près du corps (développé couché, pompes, dips, rowings, curls…) : leur écart suit la bonne technique de chaque exercice.',
    ],
  },
  {
    version: '3.6',
    date: '2026-11-04',
    title: 'Lest, RIR et nouveaux exercices',
    items: [
      'Exercices au poids du corps lestés (dips, tractions, muscle-up…) : un seul nombre, +10 = 10 kg de lest, −10 = 10 kg d’aide. Le coach fait progresser : moins d’aide, puis du lest. La dictée comprend « dips 3 fois 8 à 10 kilos ».',
      'Le coach comprend le RIR (répétitions en réserve) : « RIR 2 » = ressenti 8/10, à l’oral comme dans la discussion.',
      'Un exercice qui n’existe pas ? Demande-le au coach, dicte-le, ou cherche-le puis « Créer avec le coach » : il fait une recherche sur le web, le range dans le bon groupe musculaire et l’ajoute au catalogue de tous les utilisateurs ; il le propose ensuite dans tes séances comme les autres.',
    ],
  },
  {
    version: '3.5.1',
    date: '2026-11-04',
    title: 'Plus de repos en fin de séance',
    items: [
      'Séance guidée : la dernière série de la séance ne lance plus le minuteur de repos (même si tu coches les séries dans le désordre), et terminer la séance coupe le repos en cours.',
    ],
  },
  {
    version: '3.5',
    date: '2026-11-04',
    title: 'Coach plus clair, trophées de la semaine',
    items: [
      'Coach : l’équilibre des groupes musculaires est juste sous la prochaine séance, avec le schéma seul (« Voir le détail » pour le reste). « Ton objectif », une fois rempli, et « Tu as déjà un coach ? » (bouton « Non ») se rangent dans les réglages.',
      'Les objectifs de la semaine deviennent des trophées qui se renouvellent chaque lundi, dans l’onglet Trophées (avec le nombre de fois où tu les as gagnés).',
      'Programme de ton coach : bouton « Dicter » pour le dire à l’oral au lieu de l’écrire.',
      'Amis : un prénom déjà donné ne peut plus disparaître (un appareil resté sur une vieille copie l’effaçait).',
    ],
  },
  {
    version: '3.4.2',
    date: '2026-11-03',
    title: 'Épreuves de rang plus accessibles',
    items: [
      'Les épreuves ne demandent plus que des jours d’entraînement et des semaines actives (pas forcément d’affilée) : elles avancent à chaque séance et ne reculent jamais.',
      'Elles sont calculées pour ne presque jamais bloquer ton EXP : même en t’entraînant tous les jours, pas plus d’environ 2 500 EXP en attente. Si tu étais bloqué, ouvre « Épreuve de rang » : elle est sûrement déjà réussie.',
    ],
  },
  {
    version: '3.4.1',
    date: '2026-11-03',
    title: 'Amis à jour et épreuves de rang simplifiées',
    items: [
      'Amis : les records que tes amis rentrent dans « Mes maxima » apparaissent maintenant sur leur profil, et leurs changements se publient depuis tous leurs appareils (pas seulement celui où ils ont activé les amis).',
    ],
  },
  {
    version: '3.4',
    date: '2026-11-03',
    title: 'Séries personnalisées',
    items: [
      'Sous chaque exercice de la prochaine séance (« Pourquoi ? / Ajuster » → Forme des séries → Personnalisée), règle chaque série toi-même : répétitions, charge ou aide, repos, type (normale, lourde, allégée, dégressive, mini-série, au maximum).',
      'Le coach retient ta forme et la reprend aux séances suivantes, avec des charges qui suivent ta progression (mêmes écarts entre les séries). « Modifier mes séries » pour la changer.',
    ],
  },
  {
    version: '3.3.2',
    date: '2026-11-03',
    title: 'Micro sur ordinateur',
    items: [
      'Le bouton « Parler » demande maintenant l’accès au micro et continue d’écouter même après un silence (dictée, coach, « Raconte ton passé »).',
      'Si le micro ne peut pas démarrer, l’appli dit pourquoi et quoi faire : micro bloqué (cadenas à gauche de l’adresse → Micro → Autoriser), aucun micro, ou navigateur sans reconnaissance vocale (Opera et Opera GX, Firefox, Brave : utilise Chrome ou Edge, ou Windows + H).',
    ],
  },
  {
    version: '3.3.1',
    date: '2026-11-03',
    title: 'Silhouette des muscles pour tous',
    items: [
      'En mode simplifié aussi, la silhouette montre le travail de chaque groupe (pectoraux, dos, jambes, épaules et bras, abdominaux) : dans le Coach et en petit à côté de ta barre d’EXP.',
    ],
  },
  {
    version: '3.3',
    date: '2026-11-03',
    title: 'Séances variées, objectif et niveau',
    items: [
      'Formes de séries « selon les études » : séries classiques, et une autre forme seulement quand une étude montre un intérêt pour toi (séance courte : dégressives et supersets ; objectif de répétitions : repos-pause). Envie de pyramides, myo-reps, série lourde… ? Demande-les au coach ou choisis « Variée » : il te les propose sans problème.',
      'En haut du Coach, « Ton objectif » : force sur un exercice, muscle sur un groupe, répétitions, poids… Le coach adapte tes séances d’après les études (affichées sous l’objectif).',
      'Dans la séance guidée : chaque série a sa charge, son repos et son explication ; les supersets s’enchaînent tout seuls.',
      'La dictée comprend les séances particulières (échauffement, série lourde, dégressives, mini-séries) et la progression, les maxima et les objectifs fonctionnent avec n’importe quelle forme.',
      'Ton niveau réel (débutant, avancé, expert) dès l’accueil ou dans Coach → Réglages → Mon niveau : le débutant n’a rien à régler, l’avancé indique ses exercices et ses records, l’expert détaille son entraînement (séance type, volume, formes connues, cycles, blessures). Encore plus simple : « Raconte ton passé » (dès l’accueil pour les niveaux avancé et expert, et dans Coach → Réglages), tu racontes à l’oral ce que tu as fait et le coach remplit tout seul ton niveau, tes exercices et tes records.',
    ],
  },
  {
    version: '3.2',
    date: '2026-11-02',
    title: 'Séance en plus et séance ratée',
    items: [
      'Une séance en plus, juste une fois : demande-la au coach (« cette semaine j’en veux une aussi jeudi ») ou ajoute-la dans Réglages. Ton rythme habituel ne change pas.',
      'Séance prévue et pas faite ? En haut du Coach : « Faire cette séance maintenant » lance la séance qui était prévue, et la suite se décale.',
    ],
  },
  {
    version: '3.1',
    date: '2026-11-02',
    title: 'Le coach comprend mieux les jours',
    items: [
      '« Jeudi » veut dire le prochain jeudi : le coach reçoit le calendrier des deux semaines à venir et vérifie que ses réglages donnent bien les dates voulues.',
      'Avec tes jours de salle choisis, la prochaine séance va au prochain jour choisi (avant, le coach préférait parfois un jour plus tard).',
      'Après un changement : « Prochaines séances » s’affiche tout de suite, et « Annuler ce changement » remet tout comme avant en un geste.',
    ],
  },
  {
    version: '3.0.1',
    date: '2026-11-02',
    title: 'Onglets en entier sur ordinateur',
    items: ['Sur ordinateur, l’onglet « Amis » n’est plus coupé : tous les onglets sont visibles (ils passent sur deux lignes si l’écran est étroit).'],
  },
  {
    version: '3.0',
    date: '2026-11-02',
    title: 'Le coach intelligent',
    items: [
      'En haut du Coach : « Parle à ton coach ». Dis-lui en langage courant tes jours, ta durée, ta forme, une douleur… Il t’explique et règle l’appli pour toi (après ton accord).',
      'Il se souvient de ce que tu lui dis (blessure, matériel, contraintes) : « Ce que je retiens de toi ».',
      'La dictée comprend toutes les formulations : charges différentes par série, corrections, ressenti (« la dernière, j’ai galéré »).',
      'Programme de ton coach : colle-le tel quel (message, tableau), il est rangé en semaines et en séances.',
      'Il faut être connecté à ton compte et l’activer une fois. Sans internet, l’appli marche comme avant.',
    ],
  },
  {
    version: '2.9',
    date: '2026-11-02',
    title: 'La dictée de séance, bien en vue',
    items: [
      '« Dicter ma séance » est maintenant en haut du Coach, des Exercices et du Journal, et en premier dans le bouton « + ».',
      'Dis toute ta séance d’une traite (« développé couché 4 fois 8 à 60 kilos, tractions 6 6 5… ») : je remplis les séries pour toi.',
    ],
  },
  {
    version: '2.8',
    date: '2026-11-02',
    title: 'Tu as déjà un coach ? Ajoute son programme',
    items: [
      'Dans le Coach : « Ajouter le programme de mon coach ». Une ligne par exercice, par exemple « Squat 4x8 60kg » ou « Tractions 3x6 aide 10kg ».',
      'Tu peux saisir plusieurs semaines (copie la semaine et change les chiffres) : l’appli suit le programme séance après séance.',
      'Une fois le programme fini, le coach de l’appli propose la suite dans la même logique : même progression (charge, répétitions ou aide), même rythme de semaines allégées.',
      'La partie « Ce que j’ai compris du programme » résume son analyse.',
    ],
  },
  {
    version: '2.7',
    date: '2026-11-02',
    title: 'Nouveautés et rappel de mise à jour',
    items: [
      'Cette fenêtre « Nouveautés » résume chaque mise à jour, et toutes les précédentes sont dans Plus → Nouveautés.',
      'Quand une version plus récente est publiée, un bandeau te le dit et te propose de rafraîchir la page.',
    ],
  },
  {
    version: '2.6',
    date: '2026-11-02',
    title: 'Des logos maison partout',
    items: [
      'Environ 170 logos dessinés pour l’appli remplacent tous les emojis : exercices, muscles, sports, trophées, messages.',
      'Ils s’affichent pareil sur tous les téléphones.',
    ],
  },
  {
    version: '2.5',
    date: '2026-11-02',
    title: 'Icônes en couleur',
    items: ['Navigation, titres et boutons principaux ont leur icône en couleur : l’appli est moins austère.'],
  },
  {
    version: '2.4',
    date: '2026-11-01',
    title: 'Interface plus simple',
    items: [
      'L’appli s’ouvre sur le Coach, avec ta séance du jour en haut.',
      'Cartes d’exercice repliées : nom, objectif, « Noter la séance » ; le reste dans « Détails et réglages ».',
      'Séance guidée : le repos est une bande fixe en bas, la série en cours est encadrée.',
      'Le bouton « Valider » reste visible dans Noter la séance et Ajuster.',
      'Coach : sommaire en haut de page et deux colonnes sur ordinateur.',
    ],
  },
  {
    version: '2.3',
    date: '2026-11-01',
    title: 'Animations des exercices revues',
    items: [
      'Nouveau personnage, muscles en rouge selon l’effort, vues de côté et de face côte à côte.',
      'Une quinzaine de gestes faux corrigés (tractions, banc décliné, lombaires, hip thrust, presses…).',
    ],
  },
  {
    version: '2.2',
    date: '2026-10-31',
    title: 'Amis',
    items: [
      'Un code à 7 caractères pour ajouter des amis et voir leur profil.',
      'Le rang de tes amis à côté de leur nom, un pseudo à choisir dans Mon compte, une liste qui se met à jour seule.',
    ],
  },
];

export const CURRENT_VERSION = PATCH_NOTES[0].version;
