import { useMemo, useState } from 'react';
import { Art } from '../Art';
import { goalProgress } from '../../coach/goal';
import { MAX_EXTRA_GOALS, extraGoals, sameGoal, methodKind } from '../../coach/goals';
import { setupGoal } from '../../coach/goalSetup';
import { SPORTS, sportInfo } from '../../data/sports';
import { getCoachSettings, COACH_ARENAS } from '../../coach/settings';
import { GOAL_GROUPS, GOAL_GUIDES, METHOD_SOURCES } from '../../data/methodSources';
import { formatDayFr, getTodayISODate } from '../../lib/dates';

const field = 'w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white';
const PROFILE_FOR = { strength: ['puissance', 'Force'], muscle: ['hypertrophie', 'Prise de muscle'], reps: ['endurance', 'Endurance de force'] };
const EXERCISE_KINDS = ['strength', 'reps'];
const fmtKg = v => String(v).replace('.', ',');

/**
 * « Mon objectif » : la personne donne un objectif au coach (force sur un exercice, muscle sur un groupe, répétitions,
 * poids, forme générale) ; le coach oriente les séances (formes de séries, séries en plus) d'après les études.
 */
export function CoachGoal({ gameState, setGameState }) {
  const today = getTodayISODate();
  const coach = getCoachSettings(gameState);
  const goal = coach.mainGoal && coach.mainGoal.kind ? coach.mainGoal : null;
  const [editing, setEditing] = useState(false); // false | true (objectif principal) | 'extra' (objectif en plus, 4.60)
  const extras = extraGoals(coach);
  const [editIdx, setEditIdx] = useState(-1); // objectif en plus en cours de modification (4.60.1), -1 = nouveau
  // formulaire prérempli avec un objectif existant (« Modifier » / « Changer »)
  const formOf = g => ({ kind: g ? g.kind : 'strength', questId: (g && g.questId) || '', arena: (g && g.arena) || '', target: g && g.target ? String(g.target) : '', load: g && g.load ? fmtKg(g.load) : '', sport: (g && g.sport) || sportInfo(coach.sport).id, gesture: (g && g.gesture) || null, gestureSport: g && g.gesture ? g.sport : '', deadline: (g && g.deadline) || '' });
  const [form, setForm] = useState(() => formOf(null));
  const strength = (gameState.quests || []).filter(q => q.type === 'strength' && q.goalMode !== 'free_mode');
  const prog = useMemo(() => (goal ? goalProgress(gameState, goal, today) : null), [gameState.quests, gameState.weightHistory, gameState.coach, today]);
  const setCoach = patch => setGameState(prev => ({ ...prev, coach: { ...getCoachSettings(prev), ...patch } }));

  const save = () => {
    const q = strength.find(x => x.id === form.questId);
    const kind = form.kind;
    if (EXERCISE_KINDS.includes(kind) && !q) return;
    if (kind === 'muscle' && !form.arena) return;
    const target = Number(String(form.target).replace(',', '.')) || 0;
    // 4.65 (Gabin : « 3 répétitions à 100 kg en squat ») : charge visée pour un objectif de répétitions
    const load = kind === 'reps' && q && q.unit === 'kg' ? Math.round((Number(String(form.load).replace(',', '.')) || 0) * 4) / 4 : 0;
    const sp = sportInfo(form.sport);
    // 4.60.1 (Gabin : « pas d'objectif chiffré, juste faire mieux petit à petit ») : sans chiffre visé, le but est de progresser
    const text = kind === 'strength' ? `${q.name}${target ? ` : ${target} kg (max)` : ' : plus de force, petit à petit'}`
      : kind === 'reps' ? `${q.name}${target ? ` : ${target} répétition${target > 1 ? 's' : ''}` : ' : plus de répétitions'}${load ? ` à ${fmtKg(load)} kg` : target ? '' : ', petit à petit'}`
        : kind === 'muscle' ? `Plus de muscle : ${form.arena}`
          : kind === 'weight' ? `Poids : ${target} kg`
            : kind === 'sport' ? `Progresser ${sp.au}`
              : kind === 'general' ? 'Forme générale' : GOAL_GUIDES[kind].label;
    if (kind === 'weight' && !target) return;
    const cur = (gameState.weightHistory || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
    const g0 = { kind, text, questId: q && EXERCISE_KINDS.includes(kind) ? q.id : undefined, arena: kind === 'muscle' ? form.arena : undefined, target: target || undefined, load: load || undefined, sport: kind === 'sport' ? sp.id : undefined, deadline: form.deadline || undefined, startWeight: kind === 'weight' ? (cur ? Number(cur.weightKg) : Number(gameState.userWeightKg) || undefined) : undefined, createdAt: today };
    // 4.74 : objectif sur un geste trouvé par le coach : gardé tant qu'on ne change ni le type ni le sport
    const kept = kind === 'sport' && form.gesture && form.sport === form.gestureSport ? { ...g0, text: form.gesture.label, gesture: form.gesture } : null;
    const idx = editing === 'extra' ? editIdx : -1;
    const mode = editing;
    setGameState(prev => {
      // 4.65 : sport, explosivité, souplesse, santé : le programme se met en place (exercices ajoutés, sauts réglés)
      const { state: st, goal: g } = kept ? { state: prev, goal: kept } : setupGoal(prev, g0, today);
      const c = getCoachSettings(st);
      const ex = extraGoals(c);
      let patch;
      // 4.60 : objectif en plus (perdre du poids ET progresser aux tractions…) : le coach assemble tout
      if (mode === 'extra' && idx >= 0) patch = { goals: ex.map((x, i) => (i === idx ? g : x)).filter((x, i) => i === idx || !sameGoal(x, g)) };
      else if (mode === 'extra') patch = { goals: [...ex.filter(x => !sameGoal(x, g)), g].slice(-MAX_EXTRA_GOALS) };
      else patch = { mainGoal: g, goals: ex.filter(x => !sameGoal(x, g)) };
      return { ...st, coach: { ...c, ...patch } };
    });
    setEditing(false);
  };

  if (!goal || editing) {
    return (
      <section className="rounded-2xl border border-slate-700 bg-slate-900 p-4 space-y-3" data-testid="coach-goal">
        <h3 className="font-black text-white"><Art name="target" />{editing === 'extra' ? (editIdx >= 0 ? 'Modifier cet objectif' : 'Un objectif en plus') : goal ? 'Changer mon objectif' : 'Ton objectif'}</h3>
        {!editing ? (
          <button type="button" onClick={() => setEditing(true)} data-testid="goal-add" className="w-full py-2.5 rounded-xl bg-pink-600 text-white text-sm font-black">Choisir mon objectif</button>
        ) : (
          <div className="space-y-2">
            <select value={form.kind} onChange={e => setForm(f => ({ ...f, kind: e.target.value }))} aria-label="Type d’objectif" data-testid="goal-kind" className={field}>
              {GOAL_GROUPS.map(grp => (
                <optgroup key={grp} label={grp}>
                  {Object.entries(GOAL_GUIDES).filter(([, g]) => g.group === grp).map(([k, g]) => <option key={k} value={k}>{g.label}</option>)}
                </optgroup>
              ))}
            </select>
            {GOAL_GUIDES[form.kind] && GOAL_GUIDES[form.kind].help && <p className="text-xs text-slate-400" data-testid="goal-help">{GOAL_GUIDES[form.kind].help}</p>}
            {EXERCISE_KINDS.includes(form.kind) && (
              <select value={form.questId} onChange={e => setForm(f => ({ ...f, questId: e.target.value }))} aria-label="Exercice" data-testid="goal-quest" className={field}>
                <option value="">Choisis l’exercice…</option>
                {strength.map(q => <option key={q.id} value={q.id}>{q.name}</option>)}
              </select>
            )}
            {form.kind === 'muscle' && (
              <select value={form.arena} onChange={e => setForm(f => ({ ...f, arena: e.target.value }))} aria-label="Groupe musculaire" data-testid="goal-arena" className={field}>
                <option value="">Choisis le groupe…</option>
                {COACH_ARENAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            )}
            {form.kind === 'sport' && (
              <select value={form.sport} onChange={e => setForm(f => ({ ...f, sport: e.target.value }))} aria-label="Sport" data-testid="goal-sport" className={field}>
                {SPORTS.map(s => <option key={s.id} value={s.id}>{s.icon} {s.cap}</option>)}
              </select>
            )}
            {['strength', 'reps', 'weight'].includes(form.kind) && (
              <label className="block text-xs font-bold text-slate-400">{form.kind === 'strength' ? 'Max visé (kg pour 1 répétition), facultatif' : form.kind === 'reps' ? 'Répétitions visées en une série, facultatif' : 'Poids visé (kg)'}
                <input inputMode="decimal" placeholder={form.kind === 'weight' ? '' : 'Vide = progresser petit à petit'} value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} data-testid="goal-target" className={field} />
              </label>
            )}
            {form.kind === 'reps' && (strength.find(x => x.id === form.questId) || {}).unit === 'kg' && (
              <label className="block text-xs font-bold text-slate-400">À quelle charge ? (kg), facultatif
                <input inputMode="decimal" placeholder="Ex. 100" value={form.load} onChange={e => setForm(f => ({ ...f, load: e.target.value }))} data-testid="goal-load" className={field} />
              </label>
            )}
            <label className="block text-xs font-bold text-slate-400">Pour quand ? (facultatif)
              <input type="date" min={today} value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} className={field} />
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={save} data-testid="goal-save" className="flex-1 py-2.5 rounded-xl bg-pink-600 text-white text-sm font-black">Enregistrer</button>
              <button type="button" onClick={() => setEditing(false)} className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-sm font-bold">Annuler</button>
            </div>
          </div>
        )}
      </section>
    );
  }

  const guide = GOAL_GUIDES[goal.kind] || GOAL_GUIDES.general;
  const sugg = PROFILE_FOR[methodKind(goal)];
  const packNames = (goal.gesture ? (goal.gesture.ids || []).map(id => (gameState.quests || []).find(q => q.catalogId === id)) : (goal.questIds || []).map(id => (gameState.quests || []).find(q => q.id === id))).filter(Boolean).map(q => q.name);
  return (
    <section className="rounded-2xl border border-emerald-500/40 bg-slate-900 p-4 space-y-3" data-testid="coach-goal">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-emerald-300 uppercase tracking-wide">Mon objectif</p>
          <h3 className="font-black text-white">{goal.text}</h3>
          {goal.deadline && <p className="text-xs text-slate-400">Pour le {formatDayFr(goal.deadline)}{prog && prog.weeksLeft !== null ? ` · encore ${prog.weeksLeft} semaine${prog.weeksLeft > 1 ? 's' : ''}` : ''}</p>}
        </div>
        <button type="button" onClick={() => { setForm(formOf(goal)); setEditing(true); }} className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold">Changer</button>
      </div>
      {prog && prog.label && (
        <div className="space-y-1" data-testid="goal-progress">
          <p className="text-sm text-slate-200">{prog.label}</p>
          {prog.pct !== null && <div className="h-2 rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${prog.pct}%` }} /></div>}
        </div>
      )}
      {packNames.length > 0 && <p className="text-xs text-slate-300" data-testid="goal-pack"><span className="font-black">Exercices de ton objectif :</span> {packNames.join(', ')}.</p>}
      <div className="space-y-1">
        <p className="text-xs font-black text-slate-300">Comment le coach t’y emmène</p>
        <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">{guide.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
      </div>
      {sugg && coach.workProfile !== sugg[0] && (
        <button type="button" onClick={() => setCoach({ workProfile: sugg[0] })} data-testid="goal-profile" className="w-full py-2 rounded-xl bg-slate-800 text-emerald-200 text-xs font-black">Passer mon profil de travail en « {sugg[1]} »</button>
      )}
      <details className="text-xs text-slate-400">
        <summary className="font-bold text-slate-300 cursor-pointer">Ce que disent les études</summary>
        <ul className="mt-2 space-y-1.5">
          {guide.sources.map(id => METHOD_SOURCES[id]).filter(Boolean).map(s => (
            <li key={s.ref}><span className="font-bold text-slate-200">{s.mark} {s.ref}</span> : {s.finding} <a href={s.url} target="_blank" rel="noreferrer" className="text-sky-300 underline">lien</a></li>
          ))}
        </ul>
        <p className="mt-2 text-slate-500">✔ chiffres lus dans le résumé publié ; ◐ référence réelle, chiffres d’un résumé secondaire. Des repères, pas un avis médical.</p>
      </details>
      {/* 4.60 : objectifs en plus (ex. perdre du poids + progresser aux tractions) */}
      <div className="space-y-2 border-t border-slate-800 pt-3" data-testid="goal-extras">
        <p className="text-xs font-black text-slate-300">Objectifs en plus</p>
        {extras.map((x, i) => {
          const p = goalProgress(gameState, x, today);
          return (
            <div key={`${x.kind}-${x.questId || x.arena || i}`} className="flex items-start gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2" data-testid="goal-extra">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white">{x.text}</p>
                {p && p.label && <p className="text-xs text-slate-400">{p.label}</p>}
                {x.gesture && <p className="text-xs text-slate-400" data-testid="goal-gesture">{(x.gesture.ids || []).map(id => (gameState.quests || []).find(q => q.catalogId === id)).filter(Boolean).map(q => q.name).join(', ')}</p>}
              </div>
              <button type="button" onClick={() => { setForm(formOf(x)); setEditIdx(i); setEditing('extra'); }} aria-label={`Modifier l’objectif ${x.text}`} data-testid="goal-extra-edit" className="shrink-0 px-2 py-1 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold">Modifier</button>
              <button type="button" onClick={() => setCoach({ goals: extras.filter(y => y !== x) })} aria-label={`Retirer l’objectif ${x.text}`} data-testid="goal-extra-remove" className="shrink-0 text-xs text-slate-500 hover:text-rose-300">✕</button>
            </div>
          );
        })}
        {extras.length < MAX_EXTRA_GOALS && (
          <button type="button" onClick={() => { setForm(formOf(null)); setEditIdx(-1); setEditing('extra'); }} data-testid="goal-extra-add" className="w-full py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-black">+ Ajouter un objectif</button>
        )}
        {extras.length > 0 && <p className="text-xs text-slate-500">Le coach assemble tout : un exercice visé revient dans chaque séance où il a sa place, en premier.</p>}
      </div>
      <button type="button" onClick={() => { if (window.confirm('Retirer cet objectif ?')) setCoach({ mainGoal: extras[0] || null, goals: extras.slice(1) }); }} className="text-xs text-slate-500 hover:text-rose-300">Retirer l’objectif</button>
    </section>
  );
}
