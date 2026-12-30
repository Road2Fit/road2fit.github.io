import { inOrder } from '../lib/entryOrder';
import { ARENA_GROUPS } from '../data/arenas';
import { getTodayISODate } from '../lib/dates';
import { levelFromXp } from '../lib/levels';
import { compareWithPreviousSession, evaluateQuestProgress } from '../lib/progress';
import { doneEntries, getSetDetailsArray, isTimedQuest } from '../lib/quests';
import { computeCurrentStreak } from '../lib/stats';
import { streakBonusPct } from '../lib/xp';
import { useMemo } from 'react';
import { arenaOf } from '../data/muscles';

export function useDerivedStats({ gameState, selectedDate }) {
  // ==========================================
  // CALCULS DÉRIVÉS
  // ==========================================
  const levelInfo = useMemo(() => levelFromXp(gameState.xp, { passed: gameState.rankTrials || [] }), [gameState.xp, gameState.rankTrials]);

  const currentStreak = useMemo(() => computeCurrentStreak(gameState.quests), [gameState.quests]);

  const arenaLevels = useMemo(() => {
    return ARENA_GROUPS.map(arena => {
      const matchingQuests = gameState.quests.filter(
        q => arenaOf(q) === arena.id
      );
      const levelUpsInGroup = matchingQuests.reduce(
        (sum, q) => sum + Math.max(0, (Number(q.level) || 1) - 1),
        0
      );
      const bossesReady = matchingQuests.filter(q => evaluateQuestProgress(q).isBossDefeated).length;
      const groupLevel = 1 + levelUpsInGroup + bossesReady;
      return {
        ...arena,
        groupLevel,
        questsCount: matchingQuests.length,
        bossesReady
      };
    });
  }, [gameState.quests]);

  const dailySummary = useMemo(() => {
    let strengthKcal = 0;
    let cardioKcal = 0;
    const activities = [];

    gameState.quests.forEach(quest => {
      doneEntries(quest).forEach(entry => {
        if (entry.date === selectedDate) {
          const kcal = Number(entry.calories) || 0;
          if (quest.type === 'cardio') {
            cardioKcal += kcal;
          } else {
            strengthKcal += kcal;
          }
          activities.push({
            ...entry,
            questId: quest.id,
            questName: quest.name,
            questIcon: quest.icon,
            questType: quest.type,
            questUnit: quest.unit,
            questTimed: isTimedQuest(quest),
            goalMode: quest.goalMode || 'sets_reps',
            goalSets: quest.goalSets || 3,
            goalReps: quest.goalReps || quest.goalValue || 6
          });
        }
      });
    });

    return {
      strengthKcal,
      cardioKcal,
      totalKcal: strengthKcal + cardioKcal,
      activities
    };
  }, [gameState.quests, selectedDate]);

  const dailyJournalList = useMemo(() => {
    const byDate = {};

    gameState.quests.forEach(quest => {
      const hist = doneEntries(quest);
      hist.forEach((entry, index) => {
        const dateKey = entry.date || getTodayISODate();
        if (!byDate[dateKey]) {
          byDate[dateKey] = {
            date: dateKey,
            totalKcal: 0,
            totalSets: 0,
            totalReps: 0,
            improvedCount: 0,
            goalsBeatenCount: 0,
            items: []
          };
        }
        const prevEntry = index > 0 ? hist[index - 1] : null;
        const comparison = compareWithPreviousSession(quest, entry, prevEntry);

        const setsArr =
          quest.type === 'strength'
            ? getSetDetailsArray(entry, quest.goalSets || 3, quest.goalReps || 6)
            : [];

        byDate[dateKey].totalKcal += Number(entry.calories) || 0;
        byDate[dateKey].totalSets += setsArr.length;
        if (!isTimedQuest(quest)) byDate[dateKey].totalReps += setsArr.reduce((a, b) => a + b, 0);
        if (comparison.improved) byDate[dateKey].improvedCount += 1;
        if (comparison.goalBeaten) byDate[dateKey].goalsBeatenCount += 1;

        byDate[dateKey].items.push({
          entry,
          quest,
          setsArr,
          comparison
        });
      });
    });

    Object.values(byDate).forEach(d => { d.items = inOrder(d.items); }); // ordre de réalisation (4.76)
    return Object.values(byDate).sort((a, b) => b.date.localeCompare(a.date));
  }, [gameState.quests]);

  const lifetimeStats = useMemo(() => {
    let totalKcal = 0;
    let totalSessions = 0;
    let bossesDefeated = 0;

    gameState.quests.forEach(q => {
      const ev = evaluateQuestProgress(q);
      if (ev.isBossDefeated) bossesDefeated += 1;
      doneEntries(q).forEach(h => {
        totalKcal += Number(h.calories) || 0;
        totalSessions += 1;
      });
    });

    return { totalKcal, totalSessions, bossesDefeated };
  }, [gameState.quests]);

  // Bonus de régularité en cours (semaines d'affilée terminées avec au moins une séance)
  const xpBonusPct = useMemo(() => streakBonusPct(gameState, getTodayISODate()), [gameState.quests]);

  return { levelInfo, currentStreak, arenaLevels, dailySummary, dailyJournalList, lifetimeStats, xpBonusPct };
}
