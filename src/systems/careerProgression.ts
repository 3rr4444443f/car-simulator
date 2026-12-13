import type { CareerRankDefinition, CareerState, StoryMilestone } from '../types/game';

export const CAREER_RANKS: CareerRankDefinition[] = [
  { rank: 1, title: 'Rookie Driver', badge: 'RCK-01', minXp: 0, minRep: 0, cashReward: 0, unlocksLabel: 'Street Checkpoints & Free Roam' },
  { rank: 2, title: 'Street Regular', badge: 'STR-02', minXp: 250, minRep: 40, cashReward: 400, unlocksLabel: 'Daily Street Contracts' },
  { rank: 3, title: 'Skilled Driver', badge: 'SKL-03', minXp: 650, minRep: 100, cashReward: 650, unlocksLabel: 'Rival Tier I & Drift Zones' },
  { rank: 4, title: 'Night Runner', badge: 'NGT-04', minXp: 1200, minRep: 180, cashReward: 950, unlocksLabel: 'Drag Strip Qualifier Access' },
  { rank: 5, title: 'Underground Racer', badge: 'UGR-05', minXp: 1950, minRep: 280, cashReward: 1300, unlocksLabel: 'Rival Tier II & High-Stakes Contracts' },
  { rank: 6, title: 'Drift Specialist', badge: 'DRF-06', minXp: 2900, minRep: 400, cashReward: 1750, unlocksLabel: 'Drift Championship Circuit' },
  { rank: 7, title: 'Street Legend', badge: 'LGD-07', minXp: 4100, minRep: 550, cashReward: 2300, unlocksLabel: 'Rival Tier III & Special Contracts' },
  { rank: 8, title: 'Elite Driver', badge: 'ELT-08', minXp: 5600, minRep: 730, cashReward: 3000, unlocksLabel: 'Pro Tuning Tier & Police Escape Ops' },
  { rank: 9, title: 'City Champion', badge: 'CHP-09', minXp: 7400, minRep: 940, cashReward: 4000, unlocksLabel: 'Championship Finals & Rival Ace' },
  { rank: 10, title: 'Underground Icon', badge: 'ICN-10', minXp: 9600, minRep: 1200, cashReward: 6000, unlocksLabel: 'Full Underground Crown & Icon Badge' },
];

export const STORY_MILESTONES: StoryMilestone[] = [
  {
    id: 'story_ch1',
    chapter: 'Chapter I',
    title: 'First Shift on the Grid',
    dialogue: 'Every name in the city starts with clean deliveries and late-night fuel runs. Prove your car holds together.',
    requiredRank: 1,
    requiredRep: 15,
    bonusCash: 250,
    bonusXp: 100,
  },
  {
    id: 'story_ch2',
    chapter: 'Chapter II',
    title: 'Smoke Under the Lamps',
    dialogue: 'Word is spreading on the avenues—your rear tires leave stories behind. The underground crews are watching.',
    requiredRank: 3,
    requiredRep: 100,
    bonusCash: 600,
    bonusXp: 220,
  },
  {
    id: 'story_ch3',
    chapter: 'Chapter III',
    title: 'Sirens & Neon',
    dialogue: 'High-heat runs and 1v1 wagers separate weekend cruisers from real night runners.',
    requiredRank: 5,
    requiredRep: 280,
    bonusCash: 1200,
    bonusXp: 400,
  },
  {
    id: 'story_ch4',
    chapter: 'Chapter IV',
    title: 'Crown of the District',
    dialogue: 'Rival captains and championship contenders line up for your plate. Own the streets or yield to them.',
    requiredRank: 8,
    requiredRep: 730,
    bonusCash: 2500,
    bonusXp: 750,
  },
];

export const INITIAL_CAREER_STATE: CareerState = {
  xp: 0,
  rep: 0,
  level: 1,
  rankIndex: 0,
  claimedRankRewards: [1],
  completedStoryIds: [],
  stats: {
    careerEarnings: 0,
    missionsCompleted: 0,
    racesWon: 0,
    racesLost: 0,
    rivalsDefeated: 0,
    roadblocksSmashed: 0,
    combosBanked: 0,
    policeEscapes: 0,
  },
};

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  let level = 1;
  let threshold = 0;
  let step = 150;

  while (xp >= threshold + step && level < 99) {
    threshold += step;
    level += 1;
    step = Math.round(step * 1.18);
  }

  const intoLevel = Math.max(0, xp - threshold);
  const progressPct = Math.min(100, Math.max(0, Math.round((intoLevel / step) * 100)));
  return {
    level,
    currentLevelXp: intoLevel,
    nextLevelXp: step,
    progressPct,
  };
}

export function resolveRankIndex(xp: number, rep: number): number {
  let idx = 0;
  for (let i = 0; i < CAREER_RANKS.length; i++) {
    const r = CAREER_RANKS[i];
    if (xp >= r.minXp && rep >= r.minRep) {
      idx = i;
    }
  }
  return idx;
}

export function applyCareerGain(
  prev: CareerState,
  xpGain: number,
  repGain: number,
  cashEarned = 0
): {
  nextCareer: CareerState;
  unlockedRank: CareerRankDefinition | null;
  rankCashBonus: number;
  newlyCompletedStories: StoryMilestone[];
} {
  const nextXp = Math.max(0, prev.xp + Math.round(xpGain));
  const nextRep = Math.max(0, prev.rep + Math.round(repGain));
  const resolvedIdx = resolveRankIndex(nextXp, nextRep);
  const rankIndex = Math.max(prev.rankIndex, resolvedIdx);

  const claimedSet = new Set(prev.claimedRankRewards);
  let rankCashBonus = 0;
  let unlockedRank: CareerRankDefinition | null = null;

  for (let i = 0; i <= rankIndex; i++) {
    const rankDef = CAREER_RANKS[i];
    if (!claimedSet.has(rankDef.rank)) {
      claimedSet.add(rankDef.rank);
      rankCashBonus += rankDef.cashReward;
      if (i > prev.rankIndex) {
        unlockedRank = rankDef;
      }
    }
  }

  const completedStorySet = new Set(prev.completedStoryIds);
  const newlyCompletedStories: StoryMilestone[] = [];
  let storyCashBonus = 0;
  let storyXpBonus = 0;

  for (const milestone of STORY_MILESTONES) {
    if (
      !completedStorySet.has(milestone.id) &&
      rankIndex + 1 >= milestone.requiredRank &&
      nextRep >= milestone.requiredRep
    ) {
      completedStorySet.add(milestone.id);
      newlyCompletedStories.push(milestone);
      storyCashBonus += milestone.bonusCash;
      storyXpBonus += milestone.bonusXp;
    }
  }

  const finalXp = nextXp + storyXpBonus;
  const finalLevel = computeLevelFromXp(finalXp).level;
  const finalRankIdx = Math.max(rankIndex, resolveRankIndex(finalXp, nextRep));

  const nextCareer: CareerState = {
    xp: finalXp,
    rep: nextRep,
    level: finalLevel,
    rankIndex: finalRankIdx,
    claimedRankRewards: Array.from(claimedSet),
    completedStoryIds: Array.from(completedStorySet),
    stats: {
      ...prev.stats,
      careerEarnings: prev.stats.careerEarnings + Math.max(0, Math.round(cashEarned)),
    },
  };

  return {
    nextCareer,
    unlockedRank,
    rankCashBonus: rankCashBonus + storyCashBonus,
    newlyCompletedStories,
  };
}

