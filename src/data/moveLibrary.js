// Bibliothèque de mouvements (4.69) : ≈ 470 exercices et étirements ajoutés au catalogue, chacun avec son animation
// (src/anim/lib/*.js, mêmes identifiants) et ses conseils (famille de src/anim/info.js ou src/anim/info-lib.js).
// L'inventaire des mouvements s'appuie sur la base d'exercices MoveKit (https://movekit.com), licence CC BY 4.0 :
// noms, textes et dessins ci-dessous sont ceux de Road2Fit ; le crédit affiché dans l'appli est obligatoire (LIBRARY_CREDIT).
// Une ligne = id | nom | catégorie | matériel | famille | dosage | options
//   catégorie : D dos, P pectoraux, J jambes, E épaules et bras, A abdominaux
//   dosage : k<départ>-<objectif>x<reps> en kg ; r<départ>-<objectif>x<reps> en répétitions ; t<départ>-<objectif> en secondes ;
//            w<départ>-<objectif> = charge pour un trajet (marche chargée)
//   options : u = un côté puis l'autre ; <n>s = nombre de séries (3 par défaut)
export const LIBRARY_CREDIT = { text: 'Inventaire des mouvements : MoveKit (movekit.com), licence CC BY 4.0', en: 'Exercise data by MoveKit, licensed under CC BY 4.0', url: 'https://movekit.com', license: 'https://creativecommons.org/licenses/by/4.0/' };

import { allNames, shorten } from './shortNames';

const CATS = { D: 'Dos', P: 'Pectoraux', J: 'Jambes', E: 'Épaules & Bras', A: 'Abdominaux' };
const ICONS = { D: '🦍', P: '🛡️', J: '🦵', E: '💪', A: '🍫' };
const EQUIPS = {
  BB: 'Barre', DB: 'Haltères', KB: 'Kettlebell', BW: 'Poids du corps', EL: 'Élastique', SG: 'Sangles (TRX)', PO: 'Poulie', MA: 'Machine guidée',
  HP: 'Machine à plaques', SM: 'Smith', PL: 'Disque', BC: 'Banc', GB: 'Gros ballon', GL: 'Disques glissants', TB: 'Trap bar', BT: 'Barre de traction',
  BD: 'Barres à dips', ST: 'Marche / support', MB: 'Médecine-ball', SD: 'Sac à dos', SV: 'Serviette', RM: 'Rouleau', BA: 'Bâton',
};

const TEXT = `
x_pistol_pole|Pistol Squat avec Appui (poteau)|J|BW|pistol|r4-10x6|u
x_band_squat|Squat avec Mini-Bande|J|EL|squatBody|r10-20x15
x_banded_barbell_squat|Squat Barre avec Élastiques|J|BB|squat|k30-90x6
x_box_squat|Box Squat Barre (squat sur caisse)|J|BB|squat|k30-90x6
x_box_squat_body|Box Squat au Poids du Corps|J|BW|squatBody|r10-20x15
x_bulgarian_barbell|Squat Bulgare Barre|J|BB|bulgarian|k20-60x8|u
x_bulgarian_body|Squat Bulgare au Poids du Corps|J|BC|bulgarian|r6-15x10|u
x_bulgarian_goblet|Squat Bulgare Goblet|J|DB|bulgarian|k8-24x10|u
x_bulgarian_smith|Squat Bulgare Smith Machine|J|SM|bulgarian|k20-60x8|u
x_bulgarian_kb_pole|Squat Bulgare Kettlebell avec Appui|J|KB|bulgarian|k8-24x10|u
x_barbell_step_knee|Step-Up Barre avec Montée de Genou|J|BB|stepUp|k20-50x8|u
x_front_rack_step_knee|Step-Up Barre Devant avec Montée de Genou|J|BB|stepUp|k20-45x8|u
x_step_up_body|Step-Up au Poids du Corps|J|ST|stepUp|r8-15x12|u
x_step_up_knee|Step-Up avec Montée de Genou|J|ST|stepUp|r8-15x12|u
x_step_down|Step-Down (descente lente d’une marche)|J|ST|stepDown|r6-12x10|u
x_hack_squat_barbell|Hack Squat à la Barre|J|BB|deadlift|k30-80x8
x_reverse_lunge_barbell|Fentes Arrière Barre|J|BB|lunge|k20-60x8|u
x_walking_lunge_barbell|Fentes Marchées Barre|J|BB|lunge|k20-60x10
x_zercher_squat|Squat Zercher|J|BB|squatFront|k20-70x8
x_cossack|Squat Cosaque (Cossack Squat)|J|BW|cossack|r6-12x10
x_cossack_db|Squat Cosaque avec Haltère|J|DB|cossack|k6-16x8
x_db_front_squat|Front Squat Haltères|J|DB|squatFront|k8-22x10
x_db_squat|Squat Haltères (bras le long du corps)|J|DB|squatBody|k10-28x10
x_db_overhead_squat|Squat Haltères Bras Tendus au-dessus de la Tête|J|DB|olyOverheadSquat|k4-12x8
x_db_lateral_lunge|Fentes Latérales Haltères|J|DB|lateralLunge|k6-18x10|u
x_lateral_lunge|Fentes Latérales|J|BW|lateralLunge|r8-15x10|u
x_trx_lateral_lunge|Fentes Latérales aux Sangles|J|SG|lateralLunge|r8-15x10|u
x_db_reverse_lunge|Fentes Arrière Haltères|J|DB|lunge|k8-22x10|u
x_kb_walking_lunge|Fentes Marchées Kettlebells|J|KB|lunge|k8-24x10
x_front_foot_elevated|Split Squat Pied Avant Surélevé|J|DB|lunge|k6-20x10|u
x_plate_lunge|Fentes avec Disque|J|PL|lunge|k5-20x10|u
x_split_squat_hold|Split Squat Tenu en Bas (en secondes)|J|BW|lungeBody|t15-45|u
x_lunge_twist|Fentes avec Rotation du Buste|J|BW|lungeBody|r8-16x12
x_high_knees|Montées de Genoux (High Knees)|J|BW|highKnees|r20-60x40
x_jumping_jack|Jumping Jacks|J|BW|jumpingJack|r20-60x40
x_sprinter_lunge|Fente du Sprinteur|J|BW|sprinterLunge|r6-12x10|u
x_squat_thrust|Squat Thrust (burpee sans pompe)|J|BW|squatThrust|r6-15x12
x_squat_calf_raise|Squat et Montée sur Pointes|J|BW|squatCalf|r10-20x15
x_single_leg_press_45|Presse à Cuisses 45° Une Jambe|J|HP|legPress|k30-100x10|u
x_single_leg_press|Presse à Cuisses Horizontale Une Jambe|J|MA|legPress|k20-70x10|u
x_sissy_squat|Sissy Squat|J|BW|sissySquat|r5-15x10
x_sissy_squat_db|Sissy Squat avec Haltère|J|DB|sissySquat|k4-12x8
x_pendulum_squat|Pendulum Squat (machine)|J|HP|pendulumSquat|k20-100x10
x_reverse_hack|Hack Squat Inversé (face à la machine)|J|HP|reverseHack|k30-110x10
x_smith_front_squat|Front Squat Smith Machine|J|SM|squatSmith|k20-70x8
x_smith_lunge|Split Squat Smith Machine|J|SM|lunge|k20-60x10|u
x_goblet_prying|Goblet Squat Tenu, Bascule des Hanches|J|KB|gobletPrying|k6-16x8
x_balance_reach|Équilibre sur une Jambe, Pied qui Va Loin|J|BW|balanceReach|r5-10x8|u
x_trx_squat|Squat aux Sangles|J|SG|squatBody|r10-20x15
x_trx_squat_row|Squat et Tirage aux Sangles|J|SG|squatRow|r8-15x12
ply_x_trx_jump_squat|Squat Sauté aux Sangles|J|SG|plyoSquatJump|r4-8x5
x_trx_pistol|Pistol Squat aux Sangles|J|SG|pistol|r4-10x6|u
x_trx_reverse_lunge|Fentes Arrière aux Sangles|J|SG|lungeBody|r8-15x10|u
x_trx_lunge|Fente Pied Arrière dans la Sangle|J|SG|lungeBody|r6-12x10|u
x_trx_burpee|Burpee Une Jambe aux Sangles|J|SG|strapBurpee|r3-8x6|u
x_trx_crossing_lunge|Fente Croisée aux Sangles|J|SG|curtsy|r6-12x10|u
x_trx_sprinter|Départ de Sprinteur aux Sangles|J|SG|sprinterLunge|r6-12x10|u
ply_x_two_to_one|Réception sur Une Jambe (appel deux pieds)|J|BW|twoToOne|r3-6x5|u
ply_x_snap_down|Snap Down (réception éclair)|J|BW|snapDown|r3-6x5
ply_x_bounds|Foulées Bondissantes|J|BW|bounds|r6-12x8
ply_x_single_leg_bound|Bonds sur Une Jambe|J|BW|bounds|r3-6x5|u
ply_x_skater|Sauts du Patineur (Skater)|J|BW|skater|r6-12x10
ply_x_side_hop|Petits Sauts Latéraux sur Un Pied|J|BW|sideHop|r8-15x10|u
x_band_monster_walk|Marche Latérale avec Mini-Bande (Monster Walk)|J|EL|bandWalk|r10-20x15
x_band_hip_abduction|Abduction de Hanche à l’Élastique|J|EL|hipAbduction|r10-20x15|u
x_hip_abduction|Abduction de Hanche Debout|J|BW|hipAbduction|r12-25x15|u
x_cable_hip_abduction|Abduction de Hanche Poulie|J|PO|hipAbduction|k4-14x15|u
x_split_squat_barbell|Split Squat Barre|J|BB|lunge|k20-60x8|u
x_reverse_lunge|Fentes Arrière|J|BW|lungeBody|r8-15x12|u
x_deficit_reverse_lunge|Fentes Arrière Surélevées|J|DB|lunge|k6-20x10|u
x_db_forward_lunge|Fentes Avant Haltères|J|DB|lunge|k8-22x10
x_goblet_forward_lunge|Fentes Avant Goblet|J|DB|lunge|k8-22x10
x_goblet_reverse_lunge|Fentes Arrière Goblet|J|DB|lunge|k8-22x10|u
x_goblet_split_squat|Split Squat Goblet|J|DB|lunge|k8-22x10|u
x_goblet_curtsy|Fente Révérence Goblet (Curtsy)|J|DB|curtsy|k6-18x10|u
x_kb_curtsy|Fente Révérence Kettlebell|J|KB|curtsy|k8-20x10|u
x_walking_lunge_body|Fentes Marchées au Poids du Corps|J|BW|lungeBody|r10-24x16
x_db_sumo_squat|Squat Sumo Haltère|J|DB|goblet|k12-36x12
x_hip_thrust_bstance|Hip Thrust Appui Décalé (B-Stance)|J|BB|hipThrust|k20-70x10|u
x_hip_thrust_fig4|Hip Thrust Cheville sur le Genou|J|BC|hipThrust|r8-15x12|u
x_hip_thrust_heels|Hip Thrust Talons Surélevés|J|BB|hipThrust|k20-80x10
x_hip_thrust_single|Hip Thrust Une Jambe Haltère|J|DB|hipThrust|k6-24x10|u
x_hip_thrust_kb|Hip Thrust Kettlebell|J|KB|hipThrust|k12-32x12
x_bridge_band|Pont Fessier avec Mini-Bande|J|EL|gluteBridge|r12-25x15
x_bridge_barbell|Pont Fessier Barre|J|BB|gluteBridge|k30-100x10
x_bridge_feet_up|Pont Fessier Pieds Surélevés|J|DB|gluteBridge|k6-24x12
x_bridge_single|Pont Fessier Une Jambe|J|BW|gluteBridge|r8-15x12|u
x_frog_pump|Pont Fessier Grenouille (Frog Pump)|J|BW|gluteBridge|r15-30x20
x_trx_hip_press|Pont Fessier aux Sangles|J|SG|strapHipPress|r8-15x12
x_band_good_morning|Good Morning à l’Élastique|J|EL|goodMorning|r10-20x15
x_good_morning_body|Good Morning au Poids du Corps|J|BW|goodMorning|r10-20x15
x_good_morning_db|Good Morning Haltère|J|DB|goodMorning|k6-20x12
x_hinge_drill|Flexion de Hanches Dos au Mur|J|BW|hingeDrill|r8-15x12
x_band_pull_through|Pull-Through à l’Élastique|J|EL|hipPull|r10-20x15
x_cable_pull_through|Pull-Through Poulie|J|PO|hipPull|k14-45x12
x_band_rdl|Soulevé de Terre Roumain à l’Élastique|J|EL|rdl|r10-20x15
x_kb_rdl|Soulevé de Terre Roumain Kettlebell|J|KB|rdl|k12-28x10
x_deficit_rdl|Soulevé de Terre Roumain Surélevé Barre|J|BB|rdl|k30-90x8
x_deficit_rdl_db|Soulevé de Terre Roumain Surélevé Haltères|J|DB|rdl|k10-28x10
x_kickstand_rdl|Soulevé de Terre Roumain Appui Décalé|J|DB|rdl|k8-26x10|u
x_lever_rdl|Soulevé de Terre Roumain Machine|J|HP|rdl|k30-100x10
x_stiff_leg_barbell|Soulevé de Terre Jambes Tendues Barre|J|BB|rdl|k30-80x8
x_stiff_leg_db|Soulevé de Terre Jambes Tendues Haltères|J|DB|rdl|k10-28x10
x_smith_sumo_rdl|Soulevé de Terre Roumain Sumo Smith|J|SM|rdl|k30-90x10
x_db_cross_rdl|Soulevé de Terre Roumain Croisé Haltère|J|DB|rdl|k8-22x10|u
x_deadlift_body|Soulevé de Terre sans Charge (apprentissage)|J|BW|deadlift|r10-20x12
x_deadlift_db|Soulevé de Terre Haltères|J|DB|deadlift|k12-32x10
x_deadlift_deficit|Soulevé de Terre Surélevé (déficit)|J|BB|deadlift|k40-110x5
x_deadlift_snatch|Soulevé de Terre Prise Large (prise d’arraché)|J|BB|deadlift|k40-90x5
x_kb_sumo_deadlift|Soulevé de Terre Sumo Kettlebell|J|KB|deadliftSumo|k16-40x12
x_kb_swing|Kettlebell Swing|J|KB|kbSwing|k12-28x15
x_sl_rdl|Soulevé de Terre Une Jambe|J|BW|slRdl|r6-15x10|u
x_sl_rdl_db|Soulevé de Terre Une Jambe Haltère|J|DB|slRdl|k6-22x10|u
x_sl_rdl_kb_deficit|Soulevé de Terre Une Jambe Surélevé Kettlebell|J|KB|slRdl|k8-20x8|u
x_trx_hinge|Flexion de Hanches aux Sangles|J|SG|hingeDrill|r10-20x15
x_trx_sl_hinge|Soulevé de Terre Une Jambe aux Sangles|J|SG|slRdl|r6-15x10|u
x_cable_bench_kickback|Kickback Fessier Poulie sur Banc|J|PO|gluteKickback|k4-16x12|u
x_kickback_machine|Kickback Fessier Machine Debout|J|MA|kickbackMachine|k15-60x12|u
x_reverse_hyper|Reverse Hyper (extension de hanches, machine)|J|HP|reverseHyper|k10-60x12
x_back_ext_single|Extension Lombaire Une Jambe|D|BC|backExtension|r5-12x10|u
x_fire_hydrant|Fire Hydrant (genou sur le côté)|J|BW|fireHydrant|r10-20x15|u
x_quad_hip_ext|Extension de Hanche à Quatre Pattes|J|BW|quadHipExt|r10-20x15|u
x_clamshell|Coquillage (Clamshell)|J|BW|clamshell|r12-25x15|u
x_clamshell_band|Coquillage avec Mini-Bande|J|EL|clamshell|r10-20x15|u
x_copenhagen|Gainage Copenhague Adducteurs (en secondes)|J|BC|copenhagen|t8-30|u
x_sl_balance|Équilibre sur Une Jambe (en secondes)|J|BW|slBalance|t20-60|u
x_nordic|Nordic Hamstring (ischios, descente lente)|J|BW|nordic|r3-8x5
x_nordic_assisted|Nordic Hamstring Aidé avec les Mains|J|BW|nordic|r4-10x6
x_band_leg_curl|Leg Curl Allongé à l’Élastique|J|EL|legCurlFloor|r10-20x15
x_db_leg_curl_bench|Leg Curl Haltère sur Banc|J|DB|legCurlFloor|k4-14x12
x_db_leg_curl_floor|Leg Curl Haltère au Sol|J|DB|legCurlFloor|k3-10x12
x_slider_leg_curl|Leg Curl Disques Glissants|J|GL|bridgeCurl|r5-12x10
x_swiss_leg_curl|Leg Curl sur Gros Ballon|J|GB|bridgeCurl|r6-15x12
x_trx_leg_curl|Leg Curl aux Sangles|J|SG|bridgeCurl|r6-15x12
x_clean_press_barbell|Épaulé et Développé Barre (Clean & Press)|E|BB|cleanPress|k20-50x5
x_clean_press_db_single|Épaulé et Développé Un Bras Haltère|E|DB|cleanPress|k8-22x6|u
x_clean_press_kb|Épaulé et Développé Kettlebells|E|KB|cleanPress|k8-20x6
x_db_snatch|Arraché Haltère Un Bras (DB Snatch)|J|DB|dbSnatch|k8-22x6|u
x_thruster_barbell|Thruster Barre|J|BB|thruster|k20-45x8
x_thruster_db|Thruster Haltères|J|DB|thruster|k6-18x10
x_thruster_kb|Thruster Kettlebells|J|KB|thruster|k8-20x10
x_man_maker|Man Maker Haltères|J|DB|manMaker|k5-14x6
x_devil_press|Devil Press Haltères|J|DB|devilPress|k6-18x8
x_floor_press_barbell|Développé au Sol Barre (Floor Press)|P|BB|floorPress|k30-80x8
x_floor_press_db|Développé au Sol Haltères|P|DB|floorPress|k8-28x10
x_floor_press_kb|Développé au Sol Kettlebells|P|KB|floorPress|k8-24x10
x_bench_high_incline|Développé Très Incliné Haltères (45-60°)|P|DB|benchIncline|k8-24x10
x_bench_high_incline_neutral|Développé Très Incliné Haltères Prise Neutre|P|DB|benchIncline|k8-24x10
x_bench_wide|Développé Couché Prise Large|P|BB|benchBarbell|k30-80x8
x_bench_reverse|Développé Couché Prise Inversée|P|BB|benchBarbell|k20-60x8
x_bench_neutral_db|Développé Couché Haltères Prise Neutre|P|DB|benchDb|k10-30x10
x_bench_single_db|Développé Couché Un Haltère|P|DB|benchDb|k8-26x10|u
x_bench_kb|Développé Couché Kettlebells|P|KB|benchDb|k8-24x10
x_bench_kb_incline|Développé Incliné Kettlebells|P|KB|benchIncline|k8-20x10
x_bench_db_decline|Développé Décliné Haltères|P|DB|benchDecline|k10-30x10
x_bench_smith_decline|Développé Décliné Smith Machine|P|SM|benchDecline|k30-90x8
x_fly_db_decline|Écartés Haltères Décliné|P|DB|fly|k5-16x12
x_push_deficit|Pompes Surélevées (mains sur poignées)|P|BW|pushUp|r5-15x12
x_push_knee|Pompes sur les Genoux|P|BW|pushUp|r6-20x15
x_push_wide|Pompes Mains Larges|P|BW|pushUp|r6-20x15
x_push_incline_close|Pompes Inclinées Mains Serrées|E|ST|pushUpDiamond|r6-18x12
x_push_incline_wide|Pompes Inclinées Mains Larges|P|ST|pushUpIncline|r8-20x15
x_push_incline_reverse|Pompes Inclinées Mains Inversées|P|ST|pushUpIncline|r5-15x10
x_push_db_close|Pompes Serrées sur Haltère|E|DB|pushUpDiamond|r5-15x10
x_push_plus|Pompes Plus (omoplates)|D|BW|pushUpPlus|r6-15x12
x_push_swiss|Pompes Pieds sur Gros Ballon|P|GB|pushUp|r5-15x10
x_trx_push|Pompes Pieds dans les Sangles|P|SG|pushUp|r5-15x10
x_trx_atomic|Pompes Atomiques aux Sangles|P|SG|pushUp|r4-12x8
ply_x_push_depth|Pompes en Contrebas (pliométrie)|P|BW|depthPushUp|r3-6x5
ply_x_push_kb|Pompes Sautées sur Kettlebell|P|KB|sidePushUp|r4-8x6
ply_x_ball_overhead|Lancer de Ballon au-dessus de la Tête|D|MB|ballOverhead|r4-10x6
ply_x_spike_throw|Lancer d’Attaque à Un Bras (ballon 1 kg)|D|MB|spikeThrow|r5-10x8|u
ply_x_reverse_throw|Lancer Inversé vers l’Arrière (ballon 1 kg)|E|MB|reverseThrow|r6-12x10|u
x_cable_press_stand|Développé Debout Poulies|P|PO|cablePress|k7-25x12
x_cable_press_single|Développé Debout Un Bras Poulie|P|PO|cablePress|k7-25x12|u
x_chest_press_stand|Chest Press Debout Machine|P|HP|standPress|k40-100x8
x_cable_press_seated|Développé Assis Poulies|P|PO|cablePress|k8-30x12
x_cable_press_incline|Développé Incliné Poulies|P|PO|cablePressUp|k7-24x12
x_cable_press_decline|Développé Poulies Vers le Bas|P|PO|cablePress|k8-30x12
x_cable_fly_mid|Écartés Poulies à Hauteur de Poitrine|P|PO|cableFly|k5-18x12
x_cable_fly_low|Écartés Poulies Basses|P|PO|cableFlyUp|k4-14x12
x_cable_fly_single|Écarté Un Bras Poulie|P|PO|cableFly|k5-16x12|u
x_cable_fly_bench|Écartés Assis Poulies|P|PO|cableFly|k5-18x12
x_lever_incline_single|Développé Incliné Un Bras Machine|P|HP|chestPressIncline|k10-40x10|u
x_lever_lying_press|Développé Couché Machine à Plaques|P|HP|leverLying|k30-100x10
x_trx_chest_press|Développé aux Sangles (pompes suspendues)|P|SG|strapPress|r6-15x12
x_trx_chest_press_single|Développé Un Bras aux Sangles|P|SG|strapPress|r4-10x8|u
x_trx_chest_press_leg|Développé aux Sangles Un Pied Levé|P|SG|strapPress|r5-12x10
x_trx_fly|Écartés aux Sangles|P|SG|strapFly|r5-12x10
x_trx_clock_press|Développé Alterné aux Sangles (Clock Press)|P|SG|strapPress|r4-12x8
x_band_kickback|Kickback Triceps à l’Élastique|E|EL|kickback|r10-20x15
x_cable_kickback_tri|Kickback Triceps Poulie|E|PO|kickback|k3-10x15|u
x_cable_oh_bar|Extension Triceps Nuque Poulie Barre|E|PO|overheadExt|k10-30x12
x_cable_oh_rope_high|Extension Triceps Penché Poulie Haute Corde|E|PO|overheadExt|k10-30x12
x_cable_oh_single|Extension Triceps Nuque Un Bras Poulie|E|PO|overheadExt|k4-14x12|u
x_pushdown_single|Pushdown Triceps Un Bras Poulie|E|PO|pushdown|k5-15x12|u
x_pushdown_reverse|Pushdown Triceps Prise Inversée|E|PO|pushdown|k8-24x12
x_cable_cross_ext|Extension Triceps Câbles Croisés|E|PO|pushdown|k4-12x12
x_skull_db|Barre au Front Haltères|E|DB|skull|k5-14x12
x_skull_db_decline|Barre au Front Haltères Décliné|E|DB|skull|k5-14x12
x_oh_ext_seated|Extension Triceps Nuque Assis Haltère|E|DB|overheadExt|k8-24x12
x_oh_ext_single|Extension Triceps Nuque Un Bras Haltère|E|DB|overheadExt|k4-12x12|u
x_jm_press|JM Press Barre|E|BB|jmPress|k20-50x8
x_tate_press|Tate Press Haltères|E|DB|tatePress|k5-14x12
x_smith_close|Développé Couché Prise Serrée Smith|E|SM|benchClose|k30-80x8
x_support_hold|Appui Tendu aux Barres Parallèles (en secondes)|E|BD|supportHold|t10-45
x_trx_tri_stand|Extension Triceps aux Sangles|E|SG|strapTriceps|r6-15x12
x_trx_tri_kneel|Extension Triceps aux Sangles à Genoux|E|SG|strapTriceps|r8-15x12
x_antigravity_press|Développé Antigravité (poitrine sur banc incliné)|E|DB|antigravity|k2-8x12
x_band_d2|Diagonale d’Épaule à l’Élastique|E|EL|bandD2|r8-15x12|u
x_band_ext_rotation|Rotation Externe Épaules à l’Élastique|E|EL|extRotation|r12-20x15
x_band_int_rotation|Rotation Interne Épaule à l’Élastique|E|EL|intRotation|r12-20x15|u
x_band_ext_rotation_90|Rotation Externe Bras Levé à l’Élastique (90/90)|E|EL|extRotation90|r8-15x12|u
x_cable_ext_rotation_90|Rotation Externe Bras Levé à la Poulie (90/90)|E|PO|extRotation90|k2-10x12|u
x_band_int_rotation_90|Rotation Interne Bras Levé à l’Élastique (90/90)|E|EL|intRotation90|r8-15x12|u
x_band_face_pull|Face Pull à l’Élastique|E|EL|facePull|r12-20x15
x_band_lateral_raise|Élévations Latérales à l’Élastique|E|EL|lateralRaise|r10-20x15
x_band_ohp|Développé Épaules à l’Élastique|E|EL|overheadBarbell|r8-20x12
x_barbell_front_raise|Élévations Frontales Barre|E|BB|frontRaise|k10-25x12
x_kb_front_raise|Élévations Frontales Kettlebell|E|KB|frontRaise|k6-14x12
x_plate_front_raise|Élévations Frontales Disque|E|PL|frontRaise|k5-15x12
x_cable_front_raise|Élévations Frontales Poulie|E|PO|frontRaise|k5-16x12
x_incline_front_raise|Élévations Frontales Banc Incliné|E|DB|frontRaise|k3-9x12
x_barbell_rear_row|Rowing Arrière d’Épaules Barre|E|BB|rearFly|k20-50x12
x_chest_rear_row|Rowing Arrière d’Épaules Poitrine en Appui|E|DB|rearFly|k5-16x12
x_incline_rear_fly|Oiseau sur Banc Incliné Haltères|E|DB|rearFly|k3-10x15
x_lying_rear_raise|Oiseau Un Bras Allongé sur Banc|E|DB|rearFly|k2-8x15|u
x_seated_rear_fly|Oiseau Assis Haltères|E|DB|rearFly|k3-10x15
x_reverse_pec_single|Pec Deck Inversé Un Bras|E|MA|reversePecDeck|k8-25x15|u
x_cable_rear_fly|Oiseau Poulies Croisées|E|PO|reversePecDeck|k3-10x15
x_cable_rear_row|Rowing Arrière d’Épaule Un Bras Poulie|E|PO|facePull|k5-18x12|u
x_half_kneeling_face_pull|Face Pull Un Genou au Sol|E|PO|facePull|k10-30x15
x_seated_face_pull|Face Pull Assis|E|PO|facePull|k10-30x15
x_behind_neck_press|Développé Nuque Barre|E|BB|overheadBarbell|k20-45x10
x_bradford_press|Bradford Press Barre|E|BB|bradford|k15-35x10
x_cable_ohp|Développé Épaules Poulies|E|PO|dbShoulder|k5-18x12
x_cable_upright_row|Tirage Menton Poulie|E|PO|uprightRow|k15-40x12
x_db_upright_row|Tirage Menton Haltères|E|DB|uprightRow|k6-16x12
x_db_upright_row_single|Tirage Menton Un Bras Haltère|E|DB|uprightRow|k6-16x12|u
x_cuban_press|Cuban Press Haltères|E|DB|cubanPress|k2-8x12
x_halo_db|Halo Haltère (tour de tête)|E|DB|halo|k5-14x10
x_halo_kb|Halo Kettlebell (tour de tête)|E|KB|halo|k6-16x10
x_db_push_press|Push Press Haltères|E|DB|pushPress|k8-24x6
x_kb_push_press|Push Press Kettlebells|E|KB|pushPress|k8-24x6
x_seated_lateral_raise|Élévations Latérales Assis Haltères|E|DB|lateralRaise|k3-12x12
x_seated_full_lateral|Élévations Latérales Complètes Assis|E|DB|lateralRaise|k2-8x12
x_db_ohp_stand|Développé Épaules Haltères Debout|E|DB|dbShoulder|k8-22x10
x_db_ohp_neutral|Développé Épaules Haltères Prise Neutre|E|DB|dbShoulder|k8-22x10
x_db_ohp_single|Développé Épaule Un Bras Haltère Debout|E|DB|dbShoulder|k8-22x10|u
x_db_ohp_alternate|Développé Épaules Alterné Haltères|E|DB|dbShoulder|k8-20x10
x_kb_press_seated|Développé Épaules Kettlebells Assis|E|KB|dbShoulder|k8-20x10
x_kb_press_two|Développé Épaules Kettlebells Debout|E|KB|dbShoulder|k8-20x10
x_kb_press_side|Développé Épaule Un Bras Kettlebell|E|KB|dbShoulder|k8-20x10|u
x_barbell_ohp_seated|Développé Militaire Barre Assis|E|BB|overheadBarbell|k20-55x8
x_smith_ohp_single|Développé Épaule Un Bras Smith|E|SM|overheadSmith|k10-30x10|u
x_z_press|Z Press Barre (assis au sol)|E|BB|overheadBarbell|k15-40x8
x_landmine_press|Développé Landmine à Deux Mains|E|BB|landminePress|k10-40x10
x_landmine_press_single|Développé Landmine Un Bras|E|BB|landminePress|k5-25x10|u
x_lateral_to_front|Élévation Latérale puis Frontale|E|DB|lateralToFront|k2-8x10
x_leaning_cable_lateral|Élévation Latérale Penché Poulie|E|PO|lateralRaise|k3-10x12|u
x_leaning_db_lateral|Élévation Latérale Penché Haltère|E|DB|lateralRaise|k4-12x12|u
x_lying_lateral|Élévation Latérale Allongé sur le Côté|E|DB|lateralRaise|k2-7x15|u
x_incline_lateral_single|Élévation Latérale Un Bras Banc Incliné|E|DB|lateralRaise|k2-8x12|u
x_side_plank_raise|Élévation Latérale en Appui sur le Côté|E|DB|lateralRaise|k2-6x10|u
x_pullover_front_raise|Pull-over et Élévation Frontale Haltère|E|DB|pullFrontRaise|k4-12x12
x_overhead_hold|Bras Tendus Haltères au-dessus de la Tête (en secondes)|E|DB|overheadHold|t15-45
x_pike_pushup|Pompes Piquées (Pike Push-Up)|E|BW|pikePushUp|r4-15x10
x_trx_face_pull|Face Pull aux Sangles|E|SG|strapRear|r8-15x12
x_trx_i|Élévations en I aux Sangles|E|SG|strapRear|r6-15x10
x_trx_y|Élévations en Y aux Sangles|E|SG|strapRear|r6-15x10
x_trx_t|Élévations en T aux Sangles|E|SG|strapRear|r6-15x10
x_trx_w|Élévations en W aux Sangles|E|SG|strapRear|r6-15x10
x_trx_scarecrow|Épouvantail aux Sangles (rotation externe)|E|SG|strapRear|r6-12x10
x_trx_split_fly|Écarté Un Bras Haut, Un Bras Bas aux Sangles|E|SG|strapSplitFly|r4-10x8
x_trx_inverted_press|Pompes en Équilibre aux Sangles|E|SG|hspu|r1-6x3
x_row_underhand|Rowing Barre Prise Inversée|D|BB|barbellRow|k30-80x8
x_row_yates|Rowing Yates Barre|D|BB|barbellRow|k30-90x8
x_row_pendlay|Rowing Pendlay|D|BB|barbellRow|k30-80x6
x_row_smith|Rowing Smith Machine|D|SM|barbellRow|k30-80x10
x_row_bench_stand|Rowing Barre Debout sur Banc|D|BB|barbellRow|k20-60x10
x_row_seal|Rowing Barre à Plat Ventre (Seal Row)|D|BB|rowMachine|k20-60x10
x_row_db_bent|Rowing Deux Haltères Buste Penché|D|DB|barbellRow|k8-28x10
x_row_db_chest|Rowing Haltères Poitrine en Appui|D|DB|rowMachine|k8-28x10
x_row_tbar_chest|Rowing T-Bar Poitrine en Appui (machine)|D|HP|tBarRow|k15-60x10
x_row_landmine_single|Rowing Landmine Un Bras|D|BB|tBarRow|k10-40x10|u
x_row_meadows|Rowing Meadows (landmine de côté)|D|BB|tBarRow|k10-40x10|u
x_row_backpack|Rowing avec Sac à Dos|D|SD|barbellRow|k5-20x12
x_row_kb|Rowing Deux Kettlebells|D|KB|barbellRow|k8-28x10
x_row_kb_single|Rowing Un Bras Kettlebell|D|KB|dbRow|k8-32x10|u
x_row_kb_bench|Rowing Un Bras Kettlebell sur Banc|D|KB|dbRow|k8-32x10|u
x_row_gorilla|Rowing Gorille Kettlebells|D|KB|gorillaRow|k12-32x12
x_row_renegade|Rowing Renégat Haltères|D|DB|renegadeRow|k6-20x10
x_row_cable_stand|Rowing Debout Poulie|D|PO|seatedRow|k20-60x12
x_row_cable_single|Rowing Debout Un Bras Poulie|D|PO|seatedRow|k10-35x12|u
x_row_cable_seated_single|Rowing Assis Un Bras Poulie|D|PO|seatedRow|k12-40x10|u
x_row_cable_high_single|Rowing Un Bras Poulie Haute, Poitrine en Appui|D|PO|highRow|k10-35x12|u
x_row_seated_wide|Rowing Assis Poulie Prise Large|D|PO|seatedRow|k30-70x10
x_row_machine_under|Rowing Machine Prise Supination|D|MA|rowMachine|k25-75x10
x_row_band|Rowing Debout à l’Élastique|D|EL|seatedRow|r10-20x15
x_row_towel|Rowing à la Serviette (porte)|D|SV|strapRow|r8-20x12
x_pulldown_wide|Tirage Vertical Prise Large|D|PO|pulldown|k30-75x10
x_pulldown_neutral|Tirage Vertical Prise Neutre|D|PO|pulldown|k30-75x10
x_pulldown_single|Tirage Vertical Un Bras|D|PO|pulldown|k12-35x10|u
x_band_pulldown_kneel|Tirage Vertical à l’Élastique à Genoux|D|EL|pulldown|r10-20x15
x_band_straight_arm|Pulldown Bras Tendus à l’Élastique|D|EL|pulloverCable|r10-20x15
x_band_pullover|Pull-over Debout à l’Élastique|D|EL|pulloverCable|r10-20x15
x_pullover_barbell|Pull-over Barre|D|BB|pullover|k10-30x12
x_pullup_wide|Tractions Prise Large|D|BT|pullUp|r3-10x8
x_pullup_neutral|Tractions Prise Neutre|D|BT|pullUp|r3-10x8
x_pullup_lsit|Tractions en L-Sit|D|BT|pullUp|r2-8x5
x_pullup_top_hold|Traction Tenue en Haut (en secondes)|D|BT|pullTopHold|t3-15
x_pullup_weighted_band|Tractions Lestées avec Élastique|D|BT|pullUpBandLest|r2-6x3
x_pullup_scap|Tractions Scapulaires (épaules seulement)|D|BT|scapPull|r5-12x10
x_pullup_foot|Tractions Pieds au Sol|D|BT|pullUp|r6-15x10
x_trx_row|Rowing aux Sangles|D|SG|strapRow|r8-15x12
x_trx_row_single|Rowing Un Bras aux Sangles|D|SG|strapRow|r5-12x10|u
x_trx_inverted_row|Rowing Allongé aux Sangles|D|SG|strapRow|r6-15x10
x_trx_power_pull|Tirage Un Bras avec Élan aux Sangles|D|SG|strapRow|r5-12x8|u
x_jefferson_body|Jefferson Curl au Poids du Corps|D|BW|jefferson|r5-10x8
x_jefferson_barbell|Jefferson Curl Barre|D|BB|jefferson|k5-20x8
x_jefferson_db|Jefferson Curl Haltères|D|DB|jefferson|k2-10x8
x_jefferson_kb|Jefferson Curl Kettlebell|D|KB|jefferson|k4-16x8
x_back_ext_db|Extension Lombaire avec Haltère|D|DB|backExtension|k4-16x12
x_superman_db|Superman Haltères (en secondes)|D|DB|superman|t10-30
x_shrug_band|Shrugs à l’Élastique|D|EL|shrugs|r12-25x15
x_shrug_behind|Shrugs Barre Derrière le Dos|D|BB|shrugs|k30-90x12
x_shrug_cable|Shrugs Poulies|D|PO|shrugs|k15-45x12
x_shrug_db_seated|Shrugs Haltères Assis|D|DB|shrugs|k12-34x12
x_shrug_kb|Shrugs Kettlebells|D|KB|shrugs|k12-32x15
x_shrug_smith|Shrugs Smith Machine|D|SM|shrugs|k40-120x12
x_shrug_trapbar|Shrugs Trap Bar|D|TB|shrugs|k40-140x12
x_rack_pull|Rack Pull (soulevé de terre partiel)|D|BB|deadlift|k50-130x5
x_snatch_high_pull|Tirage Haut Prise d’Arraché|D|BB|highPull|k20-50x5
x_prone_yt|Y et T à Plat Ventre|D|BW|proneYT|r6-15x10
x_curl_backpack|Curl avec Sac à Dos|E|SD|curl|k4-14x12
x_curl_band|Curl à l’Élastique|E|EL|curl|r10-20x15
x_curl_drag|Drag Curl Barre|E|BB|curl|k15-35x10
x_curl_bayesian|Curl Bayésien Poulie (bras en arrière)|E|PO|curl|k4-14x12|u
x_curl_rope|Curl Marteau Poulie à la Corde|E|PO|curlHammer|k10-30x12
x_curl_close|Curl Barre Prise Serrée|E|BB|curl|k15-40x10
x_curl_wide|Curl Barre Prise Large|E|BB|curl|k15-40x10
x_curl_cross|Curl Marteau Croisé Haltères|E|DB|curlHammer|k6-18x10
x_curl_hammer_preacher|Curl Marteau au Pupitre|E|DB|curlPreacher|k5-15x10|u
x_curl_hammer_incline|Curl Marteau Banc Incliné|E|DB|curlIncline|k5-15x10
x_curl_db_preacher|Curl Haltère au Pupitre|E|DB|curlPreacher|k5-15x10|u
x_curl_bench_preacher|Curl Haltère Bras sur Banc Incliné|E|DB|curlPreacher|k5-15x10|u
x_curl_ez_reverse_preacher|Curl Inversé au Pupitre Barre EZ|E|BB|reverseCurl|k10-25x12
x_curl_kb|Curl Kettlebells|E|KB|curl|k6-16x10
x_curl_goblet|Curl Haltère à Deux Mains|E|DB|curl|k8-24x12
x_curl_seated|Curl Haltères Assis|E|DB|curl|k5-16x10
x_curl_spider|Spider Curl (poitrine sur banc incliné)|E|DB|curl|k5-14x12
x_curl_zottman|Curl Zottman Haltères|E|DB|curl|k5-14x10
x_curl_towel_iso|Curl Isométrique à la Serviette (en secondes)|E|SV|curl|t10-30|u
x_trx_curl|Curl aux Sangles|E|SG|strapCurl|r6-15x12
x_trx_curl_single|Curl Un Bras aux Sangles|E|SG|strapCurl|r4-10x8|u
x_trx_curl_reverse|Curl Inversé aux Sangles|E|SG|strapCurl|r6-12x10
x_trx_curl_inverted|Curl Allongé aux Sangles|E|SG|strapCurl|r5-12x10
x_curl_reverse_barbell|Curl Inversé Barre|E|BB|reverseCurl|k10-30x12
x_curl_reverse_cable|Curl Inversé Poulie|E|PO|reverseCurl|k8-25x12
x_wrist_curl_cable|Curl Poignets Poulie|E|PO|wristCurl|k8-25x15
x_wrist_ext_db|Extension des Poignets Haltère|E|DB|wristExt|k2-8x15|u
x_pronation|Rotation de l’Avant-Bras Haltère|E|DB|pronation|k1-6x12|u
x_carry_kb|Marche du Fermier Kettlebells (par 40 m)|E|KB|carry|w12-32
x_carry_trapbar|Marche du Fermier Trap Bar (par 40 m)|E|TB|carry|w40-120
x_plate_pinch|Pince de Disques (en secondes)|E|PL|platePinch|t10-40
x_towel_hang|Suspension à la Serviette (en secondes)|E|BT|towelHang|t8-30
x_wrist_roller|Rouleau de Poignets|E|PL|wristRoller|k1-6x5
x_neck_curl|Flexion du Cou avec Disque|D|PL|neckCurl|k1-5x15
x_neck_extension|Extension du Cou avec Disque|D|PL|neckExt|k1-6x15
x_band_chop|Rotation du Buste à l’Élastique|A|EL|chopSide|r8-20x12|u
x_cable_chop_horizontal|Rotation du Buste Poulie (bûcheron horizontal)|A|PO|chopSide|k6-22x12|u
x_cable_chop_low|Bûcheron Poulie Basse (de bas en haut)|A|PO|chopUp|k5-18x12|u
x_trx_rotation|Rotation du Buste aux Sangles|A|SG|strapRotation|r6-15x12
x_bear_crawl|Marche de l’Ours (Bear Crawl)|A|BW|bearCrawl|r10-30x20
x_bicycle_crunch|Crunch Vélo (Bicycle)|A|BW|bicycle|r12-30x20
x_bird_dog|Bird Dog (bras et jambe opposés)|D|BW|birdDog|r8-16x12
x_dead_bug|Dead Bug|A|BW|deadBug|r8-16x12
x_dead_bug_db|Dead Bug avec Haltères|A|DB|deadBug|k2-8x10
x_body_saw|Body Saw sur Disques Glissants|A|GL|bodySaw|r5-15x10
x_trx_body_saw|Body Saw aux Sangles|A|SG|bodySaw|r5-15x10
x_russian_twist|Russian Twist|A|BW|russianTwist|r12-30x20
x_russian_twist_db|Russian Twist avec Charge|A|DB|russianTwist|k3-12x16
x_side_bend_db|Flexion Latérale Haltère|A|DB|sideBend|k8-24x12|u
x_side_bend_cable|Flexion Latérale Poulie|A|PO|sideBend|k8-28x12|u
x_side_bend_roman|Flexion Latérale au Banc à Lombaires|A|BC|sideBendUp|r6-15x12|u
x_decline_situp|Sit-Ups Banc Décliné|A|BC|situp|r8-20x12
x_decline_crunch_db|Crunch Décliné avec Haltère|A|DB|crunchDecline|k2-10x12
x_situp_db|Sit-Ups avec Haltère|A|DB|situp|k4-14x12
x_situp_press|Sit-Ups et Développé Haltères|A|DB|situpPress|k3-12x10
x_v_up|V-Ups (abdos portefeuille)|A|BW|vUp|r5-15x10
x_teaser|Teaser (Pilates)|A|BW|teaser|r4-10x6
x_dip_knee_raise|Relevé de Genoux aux Barres Parallèles|A|BD|captain|r6-15x12
x_dip_leg_raise_db|Relevé de Jambes Lesté aux Barres Parallèles|A|BD|captain|r4-12x8
x_hanging_knee_raise|Relevé de Genoux Suspendu|A|BT|hangingLegRaise|r5-15x12
x_hand_plank|Planche Bras Tendus (en secondes)|A|BW|plank|t20-60
x_side_plank_db|Gainage Latéral avec Haltère (en secondes)|A|DB|sidePlank|t15-45|u
x_trx_plank|Planche aux Sangles (en secondes)|A|SG|plank|t15-60
x_trx_side_plank|Gainage Latéral aux Sangles (en secondes)|A|SG|sidePlank|t10-40|u
x_trx_knee_tuck|Genoux Poitrine aux Sangles|A|SG|kneeTuck|r6-15x12
x_trx_pike|Pike aux Sangles|A|SG|strapPike|r4-12x8
x_trx_mountain|Mountain Climbers aux Sangles|A|SG|mountain|r12-40x24
x_trx_rollout|Rollout aux Sangles|A|SG|abWheel|r5-12x10
x_carry_suitcase_db|Marche Valise Haltère (par 40 m)|A|DB|suitcase|w12-36|u
x_carry_suitcase_kb|Marche Valise Kettlebell (par 40 m)|A|KB|suitcase|w12-32|u
x_windmill_db|Windmill Haltère (moulin)|A|DB|windmill|k4-14x6|u
x_windmill_kb|Windmill Kettlebell (moulin)|A|KB|windmill|k6-16x6|u
x_getup_kb|Relevé Turc Kettlebell (Turkish Get-Up)|A|KB|getUp|k4-16x2|u
x_getup_db|Relevé Turc Haltère|A|DB|getUp|k3-14x2|u
x_band_pallof|Pallof Press à l’Élastique|A|EL|pallof|r8-15x12|u
x_calf_soleus|Mollets Genoux Fléchis (soléaire)|J|BW|calfSeated|r12-25x20
x_calf_donkey|Mollets Buste Penché (Donkey Calf)|J|BW|calfStanding|r12-25x20
x_calf_single_db|Mollets Une Jambe Haltère|J|DB|calfStanding|k6-22x12|u
x_calf_eccentric|Mollets Une Jambe au Poids du Corps|J|ST|calfStanding|r6-15x12|u
x_calf_kb|Mollets Debout Kettlebells|J|KB|calfStanding|k8-28x15
x_calf_seated_db|Mollets Assis Haltères|J|DB|calfSeated|k8-26x15
x_calf_smith|Mollets Debout Smith Machine|J|SM|calfStanding|k30-100x15
x_heel_toe_walk|Marche Pointes puis Talons|J|BW|heelToeWalk|r20-60x40
x_tib_wall|Relevé de Pointes Dos au Mur (tibias)|J|BW|tibialis|r12-25x20
x_tib_db|Relevé de Pointes Haltère (tibias)|J|DB|tibialis|k3-12x15
x_tib_band|Relevé de Pointes à l’Élastique (tibias)|J|EL|tibialis|r12-25x20
x_slider_adductor|Adducteurs sur Disque Glissant|J|GL|sliderAdductor|r5-12x10|u
x_mob_ankle_band|Mobilité Cheville avec Élastique|J|EL|mAnkle|r8-12x10|u 2s
x_mob_knee_wall|Genou au Mur (mobilité cheville)|J|BW|mAnkle|r8-12x10|u 2s
x_mob_ankle_circles|Cercles de Cheville|J|BW|mAnkleCircle|r8-12x10|u 2s
x_mob_ankle_eversion|Rotation de Cheville vers l’Extérieur|J|EL|mAnkleSide|r10-15x12|u 2s
x_mob_hip_rock|Avancée de Bassin en Fente|J|BW|mHipFlexor|r8-12x10|u 2s
x_mob_trx_hip|Étirement Avant de Hanche aux Sangles|J|SG|mHipFlexor|r6-10x8|u 2s
x_mob_spiderman|Spiderman (ouverture de hanches)|J|BW|mSpiderman|r6-12x10|2s
x_mob_greatest|Fente avec Rotation (World’s Greatest Stretch)|J|BW|mGreatest|r4-8x6|u 2s
x_mob_thomas|Étirement de Hanche au Bord du Banc|J|BC|mThomas|r5-10x6|u 2s
x_mob_9090|Hanches 90/90 (essuie-glaces)|J|BW|m9090|r8-16x12|2s
x_mob_hip_rotation|Rotation de Hanche Assis|J|BW|m9090|r8-12x10|u 2s
x_mob_knee_hug|Genou contre Poitrine|J|BW|mKneeHug|r6-12x10|2s
x_mob_hip_circles|Cercles de Hanches|J|BW|mHipCircle|r8-12x10|2s
x_mob_groin|Étirement Papillon (adducteurs)|J|BW|mGroin|r6-12x10|2s
x_mob_frog|Étirement Grenouille|J|BW|mFrog|r6-12x10|2s
x_mob_leg_swing|Balancés de Jambe Avant-Arrière|J|BW|mLegSwing|r10-15x12|u 2s
x_mob_leg_swing_side|Balancés de Jambe Latéraux|J|BW|mLegSwingSide|r10-15x12|u 2s
x_mob_squat_stand|Squat Mains aux Pieds puis Jambes Tendues|J|BW|mSquatStand|r5-10x8|2s
x_mob_ham_sweep|Balayage des Ischios (en marchant)|J|BW|mHamSweep|r6-12x10|2s
x_mob_trx_ham|Étirement des Ischios aux Sangles|J|SG|mHamHinge|r6-10x8|u 2s
x_mob_knee_rom|Flexion et Extension du Genou Assis|J|BW|mKneeRom|r10-20x15|u 2s
x_mob_cobra|Cobra (extension du dos)|D|BW|mCobra|r6-10x8|2s
x_mob_press_up|Extension du Dos Bras Tendus|D|BW|mCobra|r6-10x10|2s
x_mob_reach_up|Bras au Ciel (grande inspiration)|E|BW|mReachUp|r5-10x8|2s
x_mob_side_stretch|Étirement Latéral Debout|A|BW|mSide|r5-10x8|2s
x_mob_ball_stretch|Étirement du Dos sur Gros Ballon|D|GB|mBall|r5-10x8|2s
x_mob_open_book|Livre Ouvert (rotation du dos)|D|BW|mOpenBook|r6-10x8|u 2s
x_mob_mermaid|Sirène (étirement latéral, Pilates)|A|BW|mSide|r4-8x6|u 2s
x_mob_quad_rotation|Rotation du Dos à Quatre Pattes|D|BW|mQuadRot|r6-10x8|u 2s
x_mob_needle|Enfiler l’Aiguille (rotation du dos)|D|BW|mNeedle|r6-10x8|u 2s
x_mob_cat_camel|Chat-Vache (mobilité du dos)|D|BW|mCatCamel|r6-12x10|2s
x_mob_pelvic_tilt|Bascule du Bassin Allongé|A|BW|mPelvic|r8-15x12|2s
x_mob_roller|Extension du Haut du Dos sur Rouleau|D|RM|mThoracic|r6-12x10|2s
x_mob_seated_ext|Extension du Haut du Dos sur Chaise|D|BW|mThoracic|r6-12x10|2s
x_mob_arm_circles|Cercles de Bras|E|BW|mArmCircle|r10-20x15|2s
x_mob_band_dislocate|Passage d’Épaules à l’Élastique|E|EL|mDislocate|r6-12x10|2s
x_mob_stick_dislocate|Passage d’Épaules au Bâton|E|BA|mDislocate|r6-12x10|2s
x_mob_wall_open|Ouverture de Poitrine au Mur|P|BW|mChest|r5-10x8|u 2s
x_mob_trx_chest|Étirement des Pectoraux aux Sangles|P|SG|mChest|r5-10x8|2s
x_mob_shoulder_flexion|Mobilité d’Épaules Bras au-dessus de la Tête|E|BW|mShoulderFlex|r8-12x10|2s
x_mob_shoulder_rolls|Roulements d’Épaules|D|BW|mShoulderRoll|r10-15x12|2s
x_mob_wrist_ext|Étirement du Dessus de l’Avant-Bras|E|BW|mWrist|r4-8x6|u 2s
x_mob_wrist_flex|Étirement du Dessous de l’Avant-Bras|E|BW|mWrist|r4-8x6|u 2s
x_mob_chin_tuck|Rentrer le Menton (posture du cou)|D|BW|mChin|r8-12x10|2s
x_mob_neck_side|Étirement Latéral du Cou (en secondes)|D|BW|mNeckSide|t20-30|u 2s
`;

export const LIBRARY_FAMILY = {};
export const MOVE_LIBRARY = TEXT.trim().split('\n').map(line => {
  const [id, name, cat, eq, family, dose, opt = ''] = line.split('|');
  LIBRARY_FAMILY[id] = family;
  const mob = id.startsWith('x_mob_');
  const [, kind, a, b, , r] = /^([krtw])(\d+)-(\d+)(x(\d+))?$/.exec(dose);
  const start = Number(a), goal = Number(b);
  const sets = Number((/(\d)s/.exec(opt) || [])[1]) || (kind === 'w' ? 4 : 3);
  return shorten({
    id, name, category: CATS[cat], equip: EQUIPS[eq], type: 'strength', unit: kind === 'k' || kind === 'w' ? 'kg' : 'reps',
    defaultGoalMode: kind === 'w' ? 'weight_only' : 'sets_reps', defaultStart: start, defaultGoal: goal, defaultGoalSets: sets,
    defaultGoalReps: kind === 't' ? Math.round((start + goal) / 2) : kind === 'w' ? 1 : Number(r), defaultStartAssistance: 0, defaultGoalAssistance: 0,
    icon: mob ? '🧘' : ICONS[cat], lib: true, ...(mob ? { mob: true } : {}), ...(/u/.test(opt) ? { unilateral: true } : {}),
  });
});

/**
 * Doublons retirés en 4.78 (demande de Gabin) : même geste et même matériel qu'un autre exercice, avec seulement un tempo, une aide, un lest
 * ou un détail de position en plus (l'appli règle déjà ça : façon de travailler, lest, aide). Ancien identifiant → exercice gardé.
 */
export const RETIRED = {
  x_wrist_flex_ecc: 'fp_wrist_curl_db', x_wrist_ext_ecc: 'x_wrist_ext_db', x_pause_squat: 'squat', x_rkc_plank: 'fp_plank', x_speed_rdl: 'fp_rdl',
  ai_traction_isometrique_en_haut_lockout: 'x_pullup_top_hold', x_pullup_weighted: 'pullups', x_pullup_band: 'pullups', x_db_front_squat_heels: 'x_db_front_squat', x_band_pulldown_seated: 'x_band_pulldown_kneel',
  x_towel_leg_curl: 'x_slider_leg_curl', x_fly_incline_twist: 'fp_incline_fly', x_row_cable_supinate: 'x_row_cable_stand',
};

export const liveId = id => RETIRED[id] || id;

/** Étirements et mobilité : jamais dans une séance automatique. */
export const isMobility = id => /^x_mob_/.test(String(id || ''));
/** Mouvements qui ne comptent pas dans les séries par muscle (mobilité, cou, tibias : aucun des muscles suivis). */
export const noVolume = id => /^x_(mob|neck|tib)_/.test(String(id || ''));
/** Jamais mis d'office dans une séance : sauts (jours de pliométrie seulement) et mouvements sans volume (la personne ou le coach IA les ajoute). */
export const manualOnly = id => /^ply_/.test(String(id || '')) || noVolume(id);

// ---- Recherche dans la bibliothèque (coach IA) ----
const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
const STOP = new Set('avec pour dans sans les des une mon mes ton tes son ses sur sous par plus moins faire fait fais veux peux peut exercice exercices seance seances semaine jour jours aujourd hui demain serie series rep reps kilo kilos coach muscle muscles ajoute ajouter mets mettre remplace retire change propose donne quel quels quelle quelles est que qui quoi comment bien bonjour merci stp svp deux trois bras jambe jambes haut bas leger lourd corps poids barre haltere halteres machine poulie banc debout assis'.split(' '));
const stem = w => w.replace(/(es|s|x)$/, '');
let index = null;
/** Mouvements de la bibliothèque dont le nom ou le matériel reprend les mots de la personne (les plus proches d'abord). */
export function searchLibrary(text, max = 40) {
  index = index || MOVE_LIBRARY.map(m => ({ m, words: new Set(plain(`${allNames(m)} ${m.equip} ${m.mob ? 'mobilite etirement etirer souplesse stretching echauffement' : ''}`).split(' ').map(stem)) }));
  const words = [...new Set(plain(text).split(' ').filter(w => w.length >= 3))];
  const strong = words.filter(w => !STOP.has(w)).map(stem);
  const weak = words.filter(w => STOP.has(w)).map(stem);
  if (!strong.length) return [];
  return index.map(({ m, words: w }) => ({ m, s: strong.filter(x => w.has(x)).length, k: weak.filter(x => w.has(x)).length }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s || b.k - a.k).slice(0, max).map(x => x.m);
}
