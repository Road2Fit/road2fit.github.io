import { ProMuscleList } from '../components/ProMuscleList';
import { Suspense, useEffect, useRef, useState } from 'react';
import { safeLazy } from '../lib/safeLazy';
import { QuestChart } from '../components/QuestChart';
import { MaxCard } from '../components/MaxCard';
import { MaximaSources } from '../components/MaximaSources';
import { MaximaTable } from '../components/MaximaTable';
import { estimateQuestMax } from '../lib/maxima';
import { coachStep } from '../coach/settings';
import { getTodayISODate } from '../lib/dates';
import { Art } from '../components/Art';
import { ExoPic, PosePic } from '../components/ExoPic';
import { Spark } from '../components/GoalBar';
import { currentText, goalLeft, goalLoadText, goalSpan, sparkValues } from '../lib/goalSpan';
import { ARENA_GROUPS } from '../data/arenas';
import { assistText } from '../lib/assist';
import { Plus, Trash2 } from '../icons';
import { cardioHasElevation, formatPaceAndSpeed } from '../lib/calories';
import { evaluateQuestProgress } from '../lib/progress';
import { MachineSettings } from '../components/MachineSettings';
import { withMachine } from '../data/machines';
import { doneEntries, getSetDetailsArray, isTimedQuest, repUnit } from '../lib/quests';
import { cleanText, pick } from '../edition';
import { arenaLabel, hasArena } from '../data/muscles';
import { fmtCm, perfBest, perfOf, perfTarget } from '../data/perfMeasure';

const MiniMovement = safeLazy(() => import('../components/MiniMovement'));
const fmtSpan = n => String(Math.round((Number(n) || 0) * 10) / 10).replace('.', ',');

export function QuestsTab({
  arenaLevels = [], filteredQuests, gameState, setGameState, handleDeleteQuest, openCreateQuestModal, openEditQuestModal,
  openLevelUpModal, openLogModal, questFilter, setActiveTab, setQuestFilter,
  setSelectedChartQuestId,
}) {
  const [openId, setOpenIdRaw] = useState(null);
  const [showChart, setShowChart] = useState(false);
  const [showMax, setShowMax] = useState(false);
  const setOpenId = id => { setOpenIdRaw(id); setShowChart(false); setShowMax(false); };
  // courbe ou maximum : un seul à la fois, sous la fiche, et la page descend jusqu'à lui
  const partRef = useRef(null);
  const togglePart = part => { setShowChart(v => part === 'chart' && !v); setShowMax(v => part === 'max' && !v); };
  useEffect(() => {
    const el = partRef.current;
    if ((showChart || showMax) && el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [showChart, showMax, openId]);
  const [showTable, setShowTable] = useState(false); // « Mes maxima » (4.51.4)
  // maximum de l'exercice (effort ressenti toujours pris en compte) et record réel noté à la main
  const saveRecord = (id, rec) => setGameState && setGameState(prev => ({ ...prev, maxRecords: { ...(prev.maxRecords || {}), [id]: { ...rec, date: getTodayISODate() } } }));
  const clearRecord = id => setGameState && setGameState(prev => { const { [id]: _r, ...rest } = prev.maxRecords || {}; return { ...prev, maxRecords: rest }; });
  const openQuest = openId ? gameState.quests.find(q => q.id === openId) : null;
  // fiche complète d'un exercice (objectif, progression, noter la séance, geste, courbe, réglages) : dans la fenêtre
  const renderCard = quest => {
            const evalState = evaluateQuestProgress(quest);
            const lastEntry =
              doneEntries(quest).slice(-1)[0] || null;
            const goalMode = quest.goalMode || 'sets_reps';
            const goalSets = Math.max(1, Number(quest.goalSets) || 3);
            const goalReps = Math.max(
              1,
              Number(quest.goalReps) || Number(quest.goalValue) || 6
            );
            const currentSetsArray =
              quest.type === 'strength'
                ? getSetDetailsArray(quest, goalSets, goalReps)
                : [];
            const questLevel = Number(quest.level) || 1;
            const left = lastEntry ? goalLeft(quest) : null; // jamais fait : rien n'est « réussi »
            const span = goalSpan(quest);
            const now = currentText(quest);

            return (
              <div key={quest.id} className={`quest-poster ${evalState.isBossDefeated ? 'is-done' : ''}`}>
                <div className="qp-fig">
                  {quest.type === 'strength'
                    ? <Suspense fallback={null}><MiniMovement catalogId={quest.catalogId} name={quest.name} fill label="Voir le mouvement" fallback={<span className="qp-icon">{quest.icon}</span>} /></Suspense>
                    : <PosePic posture="run" className="h-full" />}
                </div>
                <div className="px-4 pt-3 pb-4">
                  <h3 className="disp text-3xl leading-none text-white">{quest.name}</h3>
                  <p className="mt-1 text-sm text-slate-300" data-testid="quest-goal">
                    {quest.type === 'strength'
                      ? goalMode === 'weight_only' ? `Objectif ${quest.goalValue} kg`
                        : goalMode === 'reps_only' ? `Objectif ${goalReps} ${repUnit(quest)}`
                        : goalMode === 'free_mode' ? 'Entraînement libre'
                        : `Objectif ${goalSets} × ${goalReps} ${repUnit(quest)}`
                      : goalMode === 'free_mode' ? 'Entraînement libre' : `Objectif ${quest.goalValue} ${quest.unit}`}
                    {goalLoadText(quest) ? ` · ${goalLoadText(quest)}` : ''}
                  </p>

                  {span ? (
                    <div className="mt-3" data-testid="goal-bar" role="img" aria-label={`Départ ${span.startText}, maintenant ${span.nowText}, objectif ${span.goalText}`}>
                      <div className="flex items-end justify-between gap-3">
                        <span>
                          <span className="block text-xs font-bold text-slate-400">{lastEntry ? 'Aujourd’hui' : 'Départ'}</span>
                          <span className="disp c-neon leading-none whitespace-nowrap"><span className="text-6xl">{fmtSpan(span.now)}</span> <span className="text-2xl">{span.unit}</span></span>
                        </span>
                        <span className="text-right">
                          <span className="block text-xs font-bold text-slate-400">Niveau {questLevel + 1}</span>
                          <span className="disp c-key leading-none whitespace-nowrap"><span className="text-4xl">{span.goalText}</span> <span className="text-lg">{span.unit.length <= 4 ? span.unit : ''}</span></span>
                        </span>
                      </div>
                      <div className="mt-2 flex"><span className="goal-track qp-track"><span className="goal-fill" style={{ width: `${span.pct}%` }} /></span></div>
                    </div>
                  ) : now && <p className="mt-3 disp c-neon leading-none"><span className="text-6xl">{now.value}</span> <span className="text-2xl">{now.unit}</span></p>}
                  {left && <p className="mt-2 text-sm text-slate-200" data-testid="quest-left"><b className="c-neon">✓ {goalSets} × {goalReps} réussis</b> ({left.now}). Il reste : <b className="c-key">{left.goal}</b>.</p>}

                  {goalMode === 'sets_reps' && currentSetsArray.some(r => Number(r) > 0) && (
                    <div className="mt-3 flex flex-wrap gap-1.5" data-testid="quest-sets" role="img" aria-label={`Tes séries : ${currentSetsArray.join(', ')} ${repUnit(quest)}`}>
                      {Array.from({ length: Math.max(goalSets, currentSetsArray.length) }, (_, i) => {
                        const r = Number(currentSetsArray[i]) || 0;
                        return <span key={i} className="qp-set disp" data-on={(lastEntry && r >= goalReps) || undefined}>{r || '–'}</span>;
                      })}
                    </div>
                  )}

                  {evalState.isBossDefeated && (
                    <button type="button" onClick={() => { setOpenId(null); openLevelUpModal(quest); }} className="mt-3 w-full py-2.5 px-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 bg-amber-400 text-slate-950">
                      <Art name="crown" size={18} bare />
                      <span>Objectif atteint ! Passer au niveau {questLevel + 1}</span>
                    </button>
                  )}

                  <MachineSettings key={quest.id} quest={quest} onSave={setGameState ? rows => setGameState(prev => withMachine(prev, quest.id, rows)) : null} className="mt-3" />

                  <button onClick={() => { setOpenId(null); openLogModal(quest); }} data-hero data-key className="mt-4 w-full py-3.5 rounded-2xl bg-pink-600 text-white text-xl font-black">Noter la séance</button>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => togglePart('chart')} aria-label="Voir la courbe de progression" aria-pressed={showChart} data-testid="quest-chart-toggle" className="qp-act"><Art name="chart" size={22} bare /><span>Courbe</span></button>
                    <button type="button" onClick={() => togglePart('max')} aria-label="Mon maximum" aria-pressed={showMax} data-testid="quest-max-toggle" className="qp-act"><Art name="gauge" size={22} bare /><span>Maximum</span></button>
                    <button type="button" onClick={() => { setOpenId(null); openEditQuestModal(quest); }} title="Ajuster l'objectif" className="qp-act"><Art name="pencil" size={22} bare /><span>Ajuster</span></button>
                  </div>

                  <details className="mt-2 group" data-testid="quest-more">
                    <summary className="text-sm font-bold text-slate-400 py-2">Plus de détails</summary>
                    <div className="space-y-2 text-sm text-slate-300">
                      <p>Niveau {questLevel} · {arenaLabel(quest)}</p>
                      <ProMuscleList item={quest} />
                      {goalMode !== 'free_mode' && <p>Départ : <b className="text-white">{quest.startValue} {quest.type === 'strength' && quest.unit !== 'kg' ? repUnit(quest) : quest.unit}</b>{quest.unit === 'reps' && !isTimedQuest(quest) && Number(quest.startAssistanceKg) ? ` · ${assistText(quest.startAssistanceKg)}` : ''}</p>}
                      {quest.type === 'strength' && quest.unit === 'reps' && !isTimedQuest(quest) && Number(quest.currentAssistanceKg) !== 0 && <p>En ce moment : <b className="text-white">{assistText(quest.currentAssistanceKg)}</b></p>}
                      {quest.type === 'cardio' && quest.unit === 'km' && quest.durationMin && (
                        <p>Allure : <b className="text-white">{formatPaceAndSpeed(quest.currentValue, quest.durationMin).pace}</b> ({formatPaceAndSpeed(quest.currentValue, quest.durationMin).speed}){cardioHasElevation(quest.cardioMode) ? ` · D+ ${quest.elevationM || 0} m` : ''}</p>
                      )}
                      <p>{lastEntry ? <>Dernière séance : {lastEntry.calories || 45} kcal{lastEntry.note ? ` · ${cleanText(lastEntry.note)}` : ''}</> : 'Aucune séance notée'}</p>
                      {perfOf(quest) && (() => { const b = perfBest(quest); const t = perfTarget(quest); return <p className="font-bold text-white" data-testid="quest-perf">{perfOf(quest).label} : {t && t.cm ? `prochaine ${fmtCm(t.cm)}` : ''}{t && t.cm && b ? ' · ' : ''}{b ? `record ${fmtCm(b.cm)}` : t && t.cm ? '' : 'à noter à ta prochaine séance'}</p>; })()}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      {!evalState.isBossDefeated && (
                        <button type="button" onClick={() => { setOpenId(null); openLevelUpModal(quest); }} className="flex-1 min-h-[2.75rem] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-800 text-slate-100">
                          <Art name="crown" size={18} bare />
                          <span>Passer au niveau {questLevel + 1} sans attendre</span>
                        </button>
                      )}
                      <button onClick={() => { setOpenId(null); handleDeleteQuest(quest.id); }} title="Supprimer cet exercice" aria-label="Supprimer cet exercice" className="ml-auto w-11 h-11 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </details>
                </div>
              </div>
            );
  };

  return (
    <div className="space-y-4" data-swipe="muscles">
      {gameState.quests.length > 0 && (
        <button type="button" onClick={() => setShowTable(true)} data-testid="maxima-open"
          className="tap-free w-full flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-left">
          <span className="text-xl">🏆</span>
          <span className="flex-1">
            <span className="block text-sm font-black text-white">Mes maxima</span>
            <span className="block text-[11px] text-slate-300">Ton max sur chaque exercice, et tes records réels</span>
          </span>
          <span className="text-slate-400">›</span>
        </button>
      )}
      {showTable && !openQuest && <MaximaTable gameState={gameState} questFilter={questFilter} onClose={() => setShowTable(false)} onOpen={id => { setOpenIdRaw(id); setShowChart(false); setShowMax(true); }} />}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1 md:flex-wrap md:overflow-visible md:mx-0 md:px-0" role="group" aria-label="Filtrer par muscle" data-testid="muscle-filters" data-swipe-tabs="muscles">
        <button
          onClick={() => setQuestFilter('all')}
          aria-pressed={questFilter === 'all'}
          className={`scroll-mt-3 shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-bold transition ${
            questFilter === 'all'
              ? 'bg-pink-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          {pick('Toutes les Arènes', 'Tous les groupes')} ({gameState.quests.length})
        </button>
        {ARENA_GROUPS.filter(g => questFilter === g.id || gameState.quests.some(q => hasArena(q, g.id))).map(g => (
          <button
            key={g.id}
            onClick={() => setQuestFilter(g.id)}
            aria-pressed={questFilter === g.id}
            className={`scroll-mt-3 shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              questFilter === g.id
                ? 'bg-pink-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            {g.icon} {g.label}
          </button>
        ))}
      </div>

      {gameState.quests.length === 0 ? (
        <div className="bg-slate-900/70 border border-pink-500/30 rounded-2xl p-8 text-center space-y-3">
          <p className="text-4xl">👋</p>
          <p className="text-lg font-black text-white">Bienvenue !</p>
          <p className="text-sm text-slate-300">Ajoute ton premier exercice : le coach te proposera ensuite tes séances, avec les charges et les répétitions.</p>
          <button
            onClick={openCreateQuestModal}
            className="px-4 py-2.5 rounded-xl text-sm font-black bg-pink-600 hover:bg-pink-500 text-white inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Ajouter mon premier exercice
          </button>
        </div>
      ) : filteredQuests.length === 0 ? (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-bold text-slate-300">
            Aucun exercice actif dans cette catégorie.
          </p>
          <button
            onClick={openCreateQuestModal}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-pink-600 hover:bg-pink-500 text-white inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Ajouter un exercice
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5" data-testid="quest-list" data-swipe-move>
          {filteredQuests.map(quest => {
            const done = evaluateQuestProgress(quest).isBossDefeated;
            const cur = currentText(quest);
            return (
              <div key={quest.id} className="relative">
                <button type="button" onClick={() => setOpenId(quest.id)} data-testid="quest-tile" aria-label={quest.name}
                  className={`w-full h-full flex flex-col rounded-2xl border overflow-hidden text-left ${done ? 'bg-slate-900 border-amber-400/70' : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'}`}>
                  <ExoPic catalogId={quest.catalogId} name={quest.name} play className="w-full h-28 bg-slate-950" fallback={<span className="w-full h-full flex items-center justify-center text-5xl">{quest.icon}</span>} />
                  <span className="flex-1 w-full px-2.5 pt-1.5 pb-2 flex flex-col">
                    <span className="flex-1 text-sm font-bold text-white leading-tight line-clamp-2">{quest.name}</span>
                    <span className="mt-1 h-8 flex items-center justify-between gap-1">
                      {cur ? <span className="disp c-neon text-3xl leading-none whitespace-nowrap" data-testid="quest-now">{cur.value} <span className="text-base">{cur.unit}</span></span> : <span className="text-xs text-slate-500">pas encore fait</span>}
                      <Spark values={sparkValues(quest)} />
                    </span>
                  </span>
                </button>
                {/* objectif atteint (record battu) : une coupe ; la toucher ouvre la validation du niveau suivant */}
                {done && (
                  <button type="button" onClick={() => openLevelUpModal(quest)} aria-label={`Valider le record : ${quest.name}`} data-testid="quest-record"
                    className="tap-free absolute -top-2 -right-2 w-10 h-10 rounded-full bg-amber-400 border-2 border-slate-950 flex items-center justify-center shadow-lg animate-pulse">
                    <Art name="trophy" size={22} bare />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {openQuest && (
        <div className="fixed inset-0 z-[55] bg-slate-950/80 backdrop-blur-sm overflow-y-auto" onClick={() => setOpenId(null)}>
          {/* min-h-full + flex à l'intérieur : la fiche reste en bas (ou au centre) mais défile entièrement quand elle est plus haute que l'écran */}
          <div className="min-h-full flex items-end sm:items-center justify-center px-3 pt-6 pb-3">
          <div className="relative w-full max-w-lg" onClick={e => e.stopPropagation()} role="dialog" aria-label={openQuest.name} data-testid="quest-sheet">
            <button type="button" onClick={() => setOpenId(null)} aria-label="Fermer" className="nav-btn absolute z-10 top-3 right-3 font-black">✕</button>
            {renderCard(openQuest)}
            <div ref={partRef}>
            {showMax && (
              <div className="mt-2 space-y-2" data-testid="quest-max">
                <MaxCard quest={openQuest} result={estimateQuestMax(openQuest, gameState, { useRpe: true, today: getTodayISODate() })} step={coachStep(openQuest, Number(openQuest.currentValue) || 0)}
                  onSave={rec => saveRecord(openQuest.id, rec)} onClear={() => clearRecord(openQuest.id)} />
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3"><MaximaSources /></div>
              </div>
            )}
            {showChart && <div className="mt-2 bg-slate-900 border border-slate-800 rounded-2xl p-3" data-testid="quest-chart"><QuestChart quest={openQuest} /></div>}
            </div>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
