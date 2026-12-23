// Bibliothèque de mouvements (4.69) : { id: { scene, note, s?, alts? } }, réunie ici et ajoutée au registre (registry.js).
import { LEGS } from './legs';
import { HIPS } from './hips';
import { CHEST, TRICEPS } from './push';
import { SHOULDERS } from './shoulders';
import { BACK, LOWBACK, TRAPS } from './pull';
import { BICEPS, FOREARMS, NECK } from './arms';
import { CORE } from './core';
import { ADDUCT, CALVES, MOBILITY, TIBIALIS } from './mob';

export const LIBRARY = { ...LEGS, ...HIPS, ...CHEST, ...TRICEPS, ...SHOULDERS, ...BACK, ...LOWBACK, ...TRAPS, ...BICEPS, ...FOREARMS, ...NECK, ...CORE, ...CALVES, ...TIBIALIS, ...ADDUCT, ...MOBILITY };
