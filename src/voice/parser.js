import { calculateStrengthCalories } from '../lib/calories';
import { completeCardio, readSpeedAndSlope } from '../lib/cardioComplete';
import { EXERCISE_CATALOG } from '../data/catalog';
import { normalizeSlang } from '../data/slang';
import { assistText } from '../lib/assist';
import { isTimedCatalog, isTimedQuest } from '../lib/quests';
import { stripAccents } from '../lib/text';
import { circuitSpans, findRounds, finishCircuits, repsFromSeconds } from '../lib/circuit';
import { hasSides, isPlank, readZones, zoneNote } from '../lib/unilateral';
import { VOICE_DICTIONARY } from './dictionary';

// Distance de Levenshtein pour tolérer les fautes de frappe ou d'écoute ("tracon" vs "traction" = 1)
function levenshteinDistance(a = '', b = '') {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

// Convertit les nombres écrits en toutes lettres par la dictée vocale
function normalizeSpokenNumbers(text = '') {
  return text
    .replace(/,/g, '.')
    .replace(/\b(une|un)\b/gi, '1')
    .replace(/\bdeux\b/gi, '2')
    .replace(/\btrois\b/gi, '3')
    .replace(/\bquatre\b/gi, '4')
    .replace(/\bcinq\b/gi, '5')
    .replace(/\bsix\b/gi, '6')
    .replace(/\bsept\b/gi, '7')
    .replace(/\bhuit\b/gi, '8')
    .replace(/\bneuf\b/gi, '9')
    .replace(/\bdix\b/gi, '10')
    .replace(/\bonze\b/gi, '11')
    .replace(/\bdouze\b/gi, '12')
    .replace(/\btreize\b/gi, '13')
    .replace(/\bquatorze\b/gi, '14')
    .replace(/\bquinze\b/gi, '15')
    .replace(/\bseize\b/gi, '16')
    .replace(/\bvingt\b/gi, '20')
    .replace(/\btrente\b/gi, '30')
    .replace(/\bquarante\b/gi, '40')
    .replace(/\bcinquante\b/gi, '50')
    .replace(/\bsoixante\b/gi, '60')
    .replace(/\bquatre-vingts?\b/gi, '80')
    .replace(/\bcent\b/gi, '100');
}

// Mots courants du langage de salle : ils ne peuvent déclencher un exercice que s'ils sont dits exactement
const VOICE_COMMON_WORDS = new Set([
  'des', 'dos', 'les', 'une', 'avec', 'sans', 'pour', 'dans', 'puis', 'ensuite', 'apres', 'avant',
  'fait', 'faire', 'fais', 'passe', 'passes', 'sport', 'sports', 'salle', 'machine', 'machines',
  'elastique', 'elastiques', 'series', 'serie', 'repetitions', 'repetition', 'kilos', 'kilo',
  'fois', 'minutes', 'minute', 'heure', 'heures', 'kilometres', 'kilometre', 'aide', 'seance',
  'pente', 'pentes', 'inclinaison', 'vitesse', 'allure', 'denivele', 'metres', 'plat', // « pente » n'est pas « pompes » (4.69.1)
  'dis', 'dit', 'dire', 'tour', 'tours', 'round', 'rounds', 'circuit', 'circuits', 'boucle', 'repos', 'recup', 'pause', 'secondes', 'seconde', 'chaque', 'tout', 'enchaine', 'superset', // 4.70
  'matin', 'soir', 'fini', 'fin', 'derniere', 'premier'
]);

// Repère TOUS les exercices présents dans une même phrase et découpe automatiquement
export function parseSpokenWorkout(rawText, existingQuests = [], userWeightKg = 82) {
  if (!rawText || !rawText.trim()) return [];

  // argot de salle traduit d'abord (« dc » → développé couché, « 2 plaques de chaque côté » → 100 kg, « @8 » → RPE 8)
  const textWithDigits = normalizeSpokenNumbers(normalizeSlang(normalizeSpokenNumbers(rawText)));
  // circuits (4.70) : « 5 tours de… », « le tout 5 fois » mis à part (positions gardées), les temps de repos aussi
  const rounds = findRounds(stripAccents(textWithDigits));
  let normText = rounds.text;

  // Construction de la liste complète de cibles (Quêtes perso + Dictionnaire vocal)
  const candidates = [];

  existingQuests.forEach(q => {
    const cleanQName = stripAccents(q.name);
    candidates.push({
      phrase: cleanQName,
      quest: q,
      catalog: VOICE_DICTIONARY.find(d => d.id === q.catalogId) || null
    });
  });

  VOICE_DICTIONARY.forEach(dictItem => {
    const linkedQuest = existingQuests.find(
      q => q.catalogId === dictItem.id || stripAccents(q.name) === stripAccents(dictItem.name)
    );
    dictItem.aliases.forEach(alias => {
      candidates.push({
        phrase: stripAccents(alias),
        quest: linkedQuest || null,
        catalog: dictItem,
        strict: !!dictItem.strict
      });
    });
  });

  // Tri par longueur décroissante pour privilégier "tractions supination" avant "tractions"
  candidates.sort((a, b) => b.phrase.length - a.phrase.length);

  // Découpage en mots avec leur position exacte dans la phrase
  const wordTokens = [];
  const wordRegex = /[a-z0-9]+/g;
  let match;
  while ((match = wordRegex.exec(normText)) !== null) {
    wordTokens.push({
      word: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }

  const anchors = [];
  const usedTokenIndices = new Set();

  // Analyse glissante sur 1, 2 et 3 mots avec tolérance aux fautes (Levenshtein)
  for (let i = 0; i < wordTokens.length; i++) {
    if (usedTokenIndices.has(i)) continue;
    // Ignore les petits mots de liaison ou chiffres purs comme point de départ
    if (/^\d+$/.test(wordTokens[i].word) || wordTokens[i].word.length <= 2) continue;

    let bestMatch = null;

    for (let len = 3; len >= 1; len--) {
      if (i + len > wordTokens.length) continue;
      const sliceTokens = wordTokens.slice(i, i + len);
      const spokenPhrase = sliceTokens.map(t => t.word).join(' ');
      const startsWithCommon = VOICE_COMMON_WORDS.has(sliceTokens[0].word);
      const singular = sliceTokens.map(t => (t.word.length > 4 ? t.word.replace(/s$/, '') : t.word)).join(' '); // « 10 curls » = curl

      for (const cand of candidates) {
        const target = cand.phrase;
        const targetWordsCount = target.split(' ').length;
        if (Math.abs(targetWordsCount - len) > 1) continue;

        const dist = singular === target ? 0 : levenshteinDistance(spokenPhrase, target);
        if (dist > 0 && startsWithCommon) continue;
        // 4.72 : « bras gauche » n'est pas une « marche » mal dite
        if (dist > 0 && sliceTokens.some(t => /^(gauche|droite?)$/.test(t.word))) continue;
        let maxAllowedDist = target.length >= 10 ? 3 : target.length >= 5 ? 2 : 0;
        if (cand.strict) {
          // Exercices du catalogue étendu : tolérance réduite, même première lettre
          maxAllowedDist = target.length >= 12 ? 2 : target.length >= 6 ? 1 : 0;
          if (dist > 0 && spokenPhrase[0] !== target[0]) continue;
        }

        if (dist <= maxAllowedDist) {
          if (!bestMatch || dist < bestMatch.dist || (dist === bestMatch.dist && target.length > bestMatch.targetLen)) {
            bestMatch = {
              cand,
              dist,
              targetLen: target.length,
              startChar: sliceTokens[0].start,
              tokenStart: i,
              tokenEnd: i + len - 1
            };
          }
        }
      }
      if (bestMatch && bestMatch.dist === 0) break;
    }

    if (bestMatch) {
      for (let k = bestMatch.tokenStart; k <= bestMatch.tokenEnd; k++) {
        usedTokenIndices.add(k);
      }
      anchors.push({
        startChar: bestMatch.startChar,
        quest: bestMatch.cand.quest,
        catalog: bestMatch.cand.catalog
      });
    }
  }

  if (anchors.length === 0) return [];

  // Si deux ancres consécutives désignent exactement le même exercice sans chiffre entre elles, on les fusionne
  const cleanedAnchors = [];
  anchors.forEach(a => {
    const prev = cleanedAnchors[cleanedAnchors.length - 1];
    const sameId =
      prev &&
      ((a.quest && prev.quest && a.quest.id === prev.quest.id) ||
        (a.catalog && prev.catalog && a.catalog.id === prev.catalog.id));
    const betweenText = prev ? normText.slice(prev.startChar, a.startChar) : '';
    if (sameId && !/\d/.test(betweenText)) {
      return;
    }
    cleanedAnchors.push(a);
  });

  const spans = circuitSpans(rounds, cleanedAnchors.map(a => a.startChar));
  const isCardioA = a => (a.quest || a.catalog).type === 'cardio';
  // « 5 fois 10 pompes, 5 tractions, 5 dips » sans le mot circuit : trois exercices ou plus, un seul « fois » au début, un nombre chacun
  if (!spans.length && cleanedAnchors.length >= 3 && !cleanedAnchors.some(isCardioA) && !/kg|kilo/.test(normText)) {
    const lead = normText.slice(0, cleanedAnchors[0].startChar).match(/\b(\d+)\s*(?:fois|x|series? de)\s*(?=\d+\s*(?:reps?\s|repetitions?\s|secondes?\s)?(?:de |d )?$)/);
    const each = cleanedAnchors.slice(1).every((a, i) => /^\D*\d+\s*(?:reps?\s|repetitions?\s|secondes?\s|sec\s)?(?:de |d )?$/.test(normText.slice(cleanedAnchors[i].startChar, a.startChar)));
    if (lead && each && !/\d/.test(normText.slice(cleanedAnchors[cleanedAnchors.length - 1].startChar)) && Number(lead[1]) >= 2 && Number(lead[1]) <= 50) {
      const at = lead.index;
      normText = `${normText.slice(0, at)}${' '.repeat(lead[0].length)}${normText.slice(at + lead[0].length)}`;
      spans.push({ id: 'c1', from: at, to: normText.length, end: normText.length, rounds: Number(lead[1]) });
    }
  }
  // « 10 squats », « 10 fentes » sans charge dite dans un circuit = au poids du corps, pas une barre de 40 kg
  cleanedAnchors.forEach((a, i) => {
    const light = a.catalog && { squat: 'home_squat', fp_walking_lunge: 'home_lunge' }[a.catalog.id];
    const s = light && spans.find(x => a.startChar >= x.from && a.startChar < x.to);
    if (!s || /\d\s*(?:kg|kilos?)\b|barre/.test(normText.slice(a.startChar, cleanedAnchors[i + 1] ? cleanedAnchors[i + 1].startChar : normText.length))) return;
    const cat = EXERCISE_CATALOG.find(c => c.id === light);
    if (cat) { a.catalog = cat; a.quest = existingQuests.find(q => q.catalogId === light) || null; }
  });
  const spanOf = a => spans.find(s => a.startChar >= s.from && a.startChar < s.to) || null;
  // durée totale du circuit : « circuit de 20 minutes », « le tout en 25 minutes » (pas la durée d'une course ou d'un gainage)
  spans.forEach(s => {
    const stop = Math.min(...cleanedAnchors.map(a => a.startChar).filter(x => x >= s.end), normText.length);
    const m = normText.slice(s.from, stop).match(/\b(?:en|pendant|de|duree|dure|temps)?\s*(\d+)\s*(?:minutes?|min|mn)\b(?!\s*(?:de|d)\s+[a-z])/);
    if (!m || Number(m[1]) < 4) return;
    const at = s.from + m.index;
    const prev = cleanedAnchors.filter(a => a.startChar < at && a.startChar >= s.from).pop();
    if (prev && (isCardioA(prev) || !/\b(?:en|pendant|duree|dure|temps)\s/.test(m[0]))) return;
    if (!s.min) s.min = Number(m[1]);
    normText = `${normText.slice(0, at)}${' '.repeat(m[0].length)}${normText.slice(at + m[0].length)}`;
  });

  // Extraction des paramètres (kg, élastique, séries, reps, km) pour chaque segment d'exercice
  // 4.64 : « développé couché 4x8 à 60 kg et 12 pompes » : les chiffres dits APRÈS le dernier « et / puis / , » avant un
  // exercice sans chiffres derrière lui sont à cet exercice (avant : coupé au milieu, les pompes prenaient 4x8).
  const leads = cleanedAnchors.map(() => null);
  const leadOf = idx => {
    if (idx === 0) return null;
    const a = cleanedAnchors[idx];
    // « … et 4 km de marche inclinée à 10 % » : la distance ou la durée dite juste avant un cardio est à lui
    if ((a.quest || a.catalog).type === 'cardio') {
      const start = cleanedAnchors[idx - 1].startChar;
      const own = normText.slice(start, a.startChar).match(/\d+(?:\.\d+)?\s*(?:km|kilometres?|bornes?|min|minutes?|h|heures?)(?:\s*\d{1,2})?\s*(?:de |d')\s*$/);
      if (own) return start + own.index;
    }
    const end = idx + 1 < cleanedAnchors.length ? (leads[idx + 1] != null ? leads[idx + 1] : cleanedAnchors[idx + 1].startChar) : normText.length;
    if (/\d/.test(normText.slice(a.startChar, end))) return null;
    const from = cleanedAnchors[idx - 1].startChar;
    const between = normText.slice(from, a.startChar);
    let cut = -1;
    const re = /(?:\s(?:et|puis|plus|ensuite|apres|avec)\s|[,;.])/g;
    let m;
    while ((m = re.exec(between))) cut = m.index + m[0].length;
    if (cut < 0 || !/\d/.test(between.slice(cut))) return null;
    return from + cut;
  };
  // 4.70 : « 10 pompes, 5 tractions, 3 dips » : le nombre dit juste AVANT chaque nom est à lui (dès que c'est le cas du premier exercice
  // de la séance ou du circuit) ; avant, chaque exercice prenait le nombre du suivant.
  const RUN = '\\d+(?:\\s*(?:x|fois|series?(?:\\s*(?:de|d|a))?|\\.|et)?\\s*\\d+)*';
  const TAIL = '\\s*(?:(?:reps?|repetitions?|secondes?|sec|s|minutes?(?:\\s*\\d+)?|min|(?:h|heures?)(?:\\s*(?:et\\s*)?(?:\\d+|demie?|quart))?|km|kilometres?|m|metres?)\\b)?\\s*(?:(?:de|d|du|des|en|au|a la|a l)\\s+)?(?:(?!puis|et|ensuite|plus|avec|apres|sans|fois|series?|reps?|kg|kilos?|pour|sur)[a-z]+\\s+)?$';
  const attached = (from, to, run = RUN) => { const m = normText.slice(from, to).match(new RegExp(`(?:^|[^\\d.])(${run}${TAIL})`)); return m ? to - m[1].length : null; };
  let prefix = false;
  const own = cleanedAnchors.map((a, i) => {
    const span = spanOf(a);
    const prev = cleanedAnchors[i - 1];
    const first = !prev || spanOf(prev) !== span;
    const from = Math.max(prev ? prev.startChar : 0, span ? span.from : 0, !span && prev && spanOf(prev) ? spanOf(prev).end : 0);
    if (first) {
      const at = attached(from, a.startChar);
      prefix = at != null && (i === 0 || !!span || !!spanOf(prev));
      if (!span && i === 0) return null; // tout ce qui précède le premier exercice est à lui (« 1h30 de volley »)
      return prefix ? at : span && i > 0 && span.from > prev.startChar ? span.from : null;
    }
    return prefix ? { from } : null;
  });
  own.forEach((o, i) => {
    if (!o || typeof o === 'number') return;
    const a = cleanedAnchors[i];
    const prevOk = cut => typeof own[i - 1] === 'number' || (i === 1 && own[0] === null) || /\d/.test(normText.slice(o.from, cut));
    own[i] = [RUN, '\\d+\\s*(?:x|fois|series?\\s*(?:de|d))\\s*\\d+', '\\d+'].map(r => attached(o.from, a.startChar, r)).find(cut => cut != null && prevOk(cut)) ?? null;
  });
  for (let i = cleanedAnchors.length - 1; i >= 0; i--) leads[i] = own[i] != null ? own[i] : leadOf(i);
  const items = cleanedAnchors.map((anchor, idx) => {
    const next = idx + 1 < cleanedAnchors.length ? cleanedAnchors[idx + 1].startChar : normText.length;
    const segEnd = leads[idx + 1] != null ? leads[idx + 1] : next;
    // Les chiffres suivent en général le nom de l'exercice : on part du nom s'il y a des chiffres après,
    // sinon on garde l'ancien découpage au milieu des deux exercices.
    const ownText = normText.slice(anchor.startChar, segEnd);
    const segStart =
      leads[idx] != null
        ? leads[idx]
        : idx === 0
          ? 0
          : /\d/.test(ownText)
            ? anchor.startChar
            : Math.floor((cleanedAnchors[idx - 1].startChar + anchor.startChar) / 2);
    const seg = normText.slice(segStart, segEnd);

    const ref = anchor.quest || anchor.catalog;
    const isCardio = ref.type === 'cardio';
    const span = spanOf(anchor);
    const circuit = span ? { id: span.id, rounds: span.rounds, ...(span.min ? { min: span.min } : {}) } : null;

    if (isCardio) {
      const isTimeOnly = ref.unit === 'min';
      const { rest, ...climb } = readSpeedAndSlope(seg);
      const kmMatch = rest.match(/(\d+(?:\.\d+)?)\s*(?:km|kilom[eè]tre|kilom[eè]tres|borne|bornes)/i);
      const mMatch = kmMatch ? null : rest.match(/(\d+)\s*(?:m|metres?)\b/); // « 400 m de course », « 500 mètres de rameur »
      const minMatch = rest.match(/(\d+(?:\.\d+)?)\s*(?:min|minute|minutes)/i);
      const hourMatch = rest.match(/(\d+(?:\.\d+)?)\s*(?:heure|heures|h\b)/i);
      
      let parsedMin = 0;
      // « 1h30 », « 1 heure 30 », « 1 h et quart », « 2 heures et demie »
      const hm = rest.match(/(\d+)\s*(?:h|heures?)\s*(?:et\s*)?(\d{1,2})\b(?!\s*(?:km|kilom|min|sec))/i);
      const half = rest.match(/(\d+)\s*(?:h|heures?)\s*et\s*(demie?|quart)/i);
      if (half) parsedMin += Number(half[1]) * 60 + (/quart/i.test(half[2]) ? 15 : 30);
      else if (hm && !minMatch) parsedMin += Number(hm[1]) * 60 + Number(hm[2]);
      else if (hourMatch) parsedMin += Number(hourMatch[1]) * 60;
      if (minMatch && !half) parsedMin += Number(minMatch[1]);
      
      const known = Number(anchor.quest?.currentValue) || 0;
      const saidKm = kmMatch ? Number(kmMatch[1]) : mMatch ? Number(mMatch[1]) / 1000 : 0;
      const secMatch = parsedMin ? null : rest.match(/(\d+)\s*(?:secondes?|sec)\b/);
      if (secMatch) parsedMin = Number(secMatch[1]) / 60;
      // dans un circuit : distance et durée dites pour UN tour ; une vraie sortie (2 km, 10 min et plus) est à part
      const inCircuit = circuit && saidKm < 2 && parsedMin < 10 && (saidKm > 0 || parsedMin > 0);
      const times = inCircuit ? circuit.rounds : 1;
      const { summary, calories, ...figures } = completeCardio({
        mode: ref.cardioMode || 'run', unit: ref.unit || 'km', userWeightKg,
        said: { ...climb, distanceKm: saidKm * times, durationMin: parsedMin * times, elevationM: climb.elevationM * times },
        fallback: isTimeOnly ? { min: known || 60 } : { km: known || 5 },
      });
      return {
        id: `vp_${idx}_${Date.now()}`,
        questId: anchor.quest?.id || null,
        catalogRef: anchor.catalog,
        name: ref.name,
        category: ref.category || 'Course & Cardio',
        type: 'cardio',
        unit: ref.unit || 'km',
        icon: ref.icon || '🏃',
        ...figures,
        ...(inCircuit ? { circuit } : {}),
        calories,
        summary
      };
    }

    // 1. Aide élastique éventuelle (ex: "élastique 10 kg", "aide de 15 kilos", "assisté à 10 kg")
    const assistMatch = seg.match(/(?:elastique|elas|aide|assiste|delestage)\s*(?:de|a)?\s*(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilos)?/);
    const assistanceKg = assistMatch ? Number(assistMatch[1]) : 0;

    // 2. Charge en kg (hors élastique)
    let segWithoutAssist = assistMatch ? seg.replace(assistMatch[0], ' ') : seg;
    const kgMatch = segWithoutAssist.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilos)/);
    const weightKg = kgMatch ? Number(kgMatch[1]) : (Number(anchor.quest?.currentValue) || 40);
    if (kgMatch) {
      segWithoutAssist = segWithoutAssist.replace(kgMatch[0], ' ');
    }

    // 2bis. Exercice chronométré : « 45 secondes », « 1 minute », « 1 minute 30 »
    const timedEx = anchor.quest ? isTimedQuest(anchor.quest) : isTimedCatalog(anchor.catalog || ref);
    // « 30 secondes de pompes » : exercice compté en répétitions, estimé à 1 répétition pour 3 s
    let fromSec = 0;
    if (!timedEx) {
      const s = segWithoutAssist.match(/(\d+)\s*(?:secondes?|sec)\b/) || (circuit && segWithoutAssist.match(/(\d+)\s*(?:minutes?|min)\b/));
      if (s && !/\d/.test(segWithoutAssist.replace(s[0], ' '))) {
        fromSec = Number(s[1]) * (/min/.test(s[0]) ? 60 : 1);
        segWithoutAssist = segWithoutAssist.replace(s[0], ` ${repsFromSeconds(fromSec)} `);
      }
    }
    if (timedEx) {
      segWithoutAssist = segWithoutAssist
        .replace(/(\d+)\s*minutes?\s*(?:et\s*)?(\d+)\s*(?:secondes?|sec)\b/g, (m, a, b) => String(Number(a) * 60 + Number(b)))
        .replace(/(\d+)\s*minutes?\b/g, (m, a) => String(Number(a) * 60))
        .replace(/(\d+)\s*(?:secondes?|sec)\b/g, '$1');
    }

    // 3. Extraction intelligente des séries et répétitions
    let setDetails = [];
    let ownSets = false; // « 4x8 » dit pour cet exercice : ses séries à lui, pas celles du circuit
    // Format uniforme : "3 séries de 10", "3 x 10", "3 fois 10", "4 par 8"
    const uniformMatch = segWithoutAssist.match(/(\d+)\s*(?:series?\s*(?:de|a)|fois|x|×|par)\s*(\d+)/);
    // Format inversé : "10 répétitions sur 3 séries"
    const reverseUniformMatch = segWithoutAssist.match(/(\d+)\s*(?:repetitions?|reps?)\s*(?:sur|en|x)\s*(\d+)\s*series?/);

    // 4.72 : planche « 45 secondes au centre, 30 sur le bras droit, 30 sur le bras gauche » : une série par côté dit
    const saidZones = isPlank(ref) ? readZones(segWithoutAssist) : [];
    let setZones = null;
    if (hasSides(saidZones)) {
      const nums = (segWithoutAssist.replace(/\d+\s*(?:eres?|ere|er|emes?|e)?\s*series?\b/g, ' ').match(/\d+/g) || []).map(Number).filter(n => n > 0 && n <= 600);
      const usual = Number(anchor.quest?.goalReps || anchor.catalog?.defaultGoalReps || 30);
      if (nums.length <= 1) { setDetails = saidZones.map(() => nums[0] || usual); setZones = saidZones; }
      else if (nums.length === saidZones.length) { setDetails = nums; setZones = saidZones; }
    }

    if (uniformMatch || reverseUniformMatch) ownSets = true;
    if (setZones) {
      ownSets = true;
    } else if (uniformMatch) {
      const sCount = Math.min(12, Math.max(1, Number(uniformMatch[1])));
      const rCount = Math.max(1, Number(uniformMatch[2]));
      setDetails = Array(sCount).fill(rCount);
    } else if (reverseUniformMatch) {
      const rCount = Math.max(1, Number(reverseUniformMatch[1]));
      const sCount = Math.min(12, Math.max(1, Number(reverseUniformMatch[2])));
      setDetails = Array(sCount).fill(rCount);
    } else {
      // Format détaillé : "6, 6 et 4 reps" ou "3 séries : 8 8 6"
      // « 3 séries 10 » : nombre de séries dit à part
      const saidSets = segWithoutAssist.match(/(\d+)\s*series?\b/);
      const cleanedForReps = segWithoutAssist.replace(/(\d+)\s*series?\b/g, ' ');
      const allNums = (cleanedForReps.match(/\d+/g) || [])
        .map(Number)
        .filter(n => n > 0 && n <= (timedEx ? 600 : 100));

      if (allNums.length >= 2) {
        setDetails = allNums.slice(0, 12);
      } else if (allNums.length === 1) {
        // 4.64 (Gabin) : « 12 pompes », « j'ai fait 10 tractions » = UNE série de ce nombre, pas les séries habituelles
        ownSets = !!saidSets;
        setDetails = Array(saidSets ? Math.min(12, Math.max(1, Number(saidSets[1]))) : circuit ? circuit.rounds : 1).fill(allNums[0]);
      } else {
        const defSets = Number(anchor.quest?.goalSets || anchor.catalog?.defaultGoalSets || 3);
        const defReps = Number(anchor.quest?.goalReps || anchor.catalog?.defaultGoalReps || 8);
        setDetails = Array(circuit ? circuit.rounds : defSets).fill(defReps);
      }
    }

    const unit = anchor.quest?.unit || ref.unit || (kgMatch ? 'kg' : 'reps');
    // exercice au poids du corps : « lesté de 10 kg », « dips 3x8 à 10 kilos » = du lest (aide négative, lib/assist.js)
    const assistOrLest = unit === 'reps' && kgMatch && !assistMatch ? -Number(kgMatch[1]) : assistanceKg;
    // ressenti : « RIR 2 » / « 2 reps en réserve » → RPE 8 ; « RPE 8 » tel quel
    const rirMatch = seg.match(/\brir\s*(?:de|a)?\s*(\d)\b/) || seg.match(/(\d)\s*(?:reps?|repetitions?)?\s*en\s*reserve/);
    const rpeMatch = seg.match(/\brpe\s*(?:de|a)?\s*(\d+)\b/);
    const rpe = rirMatch ? Math.max(1, 10 - Number(rirMatch[1])) : rpeMatch ? Math.min(10, Math.max(1, Number(rpeMatch[1]))) : 0;
    const kcal = calculateStrengthCalories({
      unit,
      timed: timedEx,
      weightKg: unit === 'kg' ? weightKg : 0,
      assistanceKg: unit === 'reps' ? assistOrLest : 0,
      setDetails,
      rpe: rpe || 7,
      userWeightKg
    });

    return {
      id: `vp_${idx}_${Date.now()}`,
      questId: anchor.quest?.id || null,
      catalogRef: anchor.catalog,
      name: ref.name,
      category: ref.category || 'Pectoraux',
      type: 'strength',
      unit,
      icon: ref.icon || '🏋️',
      weightKg: unit === 'kg' ? weightKg : Math.max(...setDetails),
      assistanceKg: unit === 'reps' ? assistOrLest : 0,
      setDetails,
      ...(setZones ? { setZones } : {}),
      ...(circuit && !ownSets ? { circuit } : {}),
      ...(rpe ? { rpe } : {}),
      calories: kcal,
      timed: timedEx,
      summary: `${unit === 'kg' ? `${weightKg} kg • ` : ''}[${setDetails.join(' - ')} ${timedEx ? 's' : 'reps'}]${setZones ? ` • ${zoneNote(setZones, setDetails)}` : ''}${fromSec ? ` (estimé pour ${fromSec} s)` : ''}${
        unit === 'reps' && !timedEx && assistOrLest ? ` (${assistText(assistOrLest)})` : ''
      }${rpe ? ` • ressenti ${rpe}/10` : ''}`
    };
  });
  return finishCircuits(items, userWeightKg);
}
