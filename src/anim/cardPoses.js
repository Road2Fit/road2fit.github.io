// « Ma carte » (4.85, demande de Gabin) : la posture du personnage, au choix. « base » = debout, bras le long du corps.
// Angles des bras (vue de face) : 0° = vers l'extérieur, 90° = vers le bas, −90° = vers le haut ; armL = bras gauche.
// Premier tableau = cadre [x, y, largeur, hauteur] : les pieds sont toujours à la même hauteur, avec la place d'un chapeau.
const C = 160;
const front = (box, pose, scene = {}) => ({ box, title: 'Mon personnage', view: 'front', keys: [pose, pose], equip: [], follow: [], hands: 'grip', trace: false, noFloor: true, ...scene, pose });
const side = (box, pose, scene = {}) => ({ box, title: 'Mon personnage', keys: [pose, pose], equip: [], follow: [], hands: 'grip', trace: false, noFloor: true, ...scene, pose });
const wide = { foot: [C + 27, 193] };

const SCENES = {
  base: front([117, 13, 86, 194], { c: C, hipY: 112, arm: [81, 84] }, { hands: 'open' }),
  biceps: front([104, 13, 112, 194], { c: C, hipY: 113, ...wide, arm: [-8, -112] }),
  flex: front([109, 13, 102, 194], { c: C, hipY: 113, ...wide, arm: [-14, -118], armL: [48, 140], lean: -5, tilt: 6 }),
  hero: front([112, 13, 96, 194], { c: C, hipY: 113, foot: [C + 30, 193], arm: [42, 140] }),
  crossed: front([122, 13, 76, 194], { c: C, hipY: 112, foot: [C + 20, 194], arm: [80, 190], armL: [76, 197], foreK: 1.5 }),
  victory: front([104, 8, 112, 199], { c: C, hipY: 113, foot: [C + 30, 193], arm: [-52, -72] }),
  fist: front([114, 4, 94, 203], { c: C, hipY: 112, foot: [C + 24, 193], footL: [C - 30, 190], arm: [-78, -88], armL: [48, 140], lean: 6 }),
  boxing: front([113, 16, 92, 191], { c: C, hipY: 117, foot: [C + 30, 190], footL: [C - 24, 194], arm: [62, -118], armL: [48, -104], lean: 4, tilt: -4 }),
  bolt: front([101, 11, 123, 196], { c: C, hipY: 115, foot: [C + 34, 191], footL: [C - 26, 194], arm: [-6, -160], armL: [-38, -38], lean: 10, tilt: -8 }),
  barbell: front([90, -3, 140, 210], { c: C, hipY: 113, foot: [C + 28, 193], arm: [-62, -82] }, { follow: [{ k: 'hbar' }] }),
  run: side([102, 8, 112, 176], { hip: [160, 108], torso: -76, hand: [189, 62], farHand: [135, 88], foot: [186, 146], footBend: -1, farFoot: [113, 158], farFootBend: -1, toe: -20, farToe: 70 }),
};

export const CARD_POSES = [
  ['base', 'Naturel'], ['biceps', 'Double biceps'], ['flex', 'Un biceps'], ['hero', 'Héros'], ['crossed', 'Bras croisés'], ['victory', 'Victoire'],
  ['fist', 'Poing levé'], ['boxing', 'Garde de boxe'], ['bolt', 'Éclair'], ['barbell', 'Barre levée'], ['run', 'En course'],
].map(([id, label]) => ({ id, label }));

/** Posture enregistrée → identifiant connu (sinon « base »). */
export const cleanPose = id => (CARD_POSES.some(p => p.id === id) ? id : 'base');
export const poseScene = id => SCENES[cleanPose(id)];
