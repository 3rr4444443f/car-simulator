import type { CareerState, PlayerRecords } from '../types/game';

export type MissionCategory =
  | 'Street Racing'
  | 'Drifting'
  | 'Deliveries'
  | 'Stunts'
  | 'Police Challenges'
  | 'Special Contracts';

export type MissionStatus = 'Locked' | 'Available' | 'Active' | 'Completed' | 'Failed';
export type PerformanceMedal = 'Bronze' | 'Silver' | 'Gold';

export interface MissionObjective {
  id: string;
  label: string;
  target: number;
  current: number;
  metric:
    | 'races_won'
    | 'drift_score'
    | 'combo_banked'
    | 'deliveries_done'
    | 'roadblocks_smashed'
    | 'police_escapes'
    | 'rivals_defeated';
}

export interface MissionDefinition {
  id: string;
  name: string;
  category: MissionCategory;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  requiredRank: number;
  startLabel: string;
  destinationLabel: string;
  timeLimitSec: number | null;
  cashReward: number;
  xpReward: number;
  repReward: number;
  medalThresholds: { silver: number; gold: number };
  objective: Omit<MissionObjective, 'current'>;
}

export interface MissionProgressEntry {
  status: MissionStatus;
  current: number;
  elapsedSec: number;
  bestMedal: PerformanceMedal | null;
  rewardClaimed: boolean;
}

export const MISSION_CATALOG: MissionDefinition[] = [
  {
    id: 'm_delivery_01',
    name: 'First Shift Courier',
    category: 'Deliveries',
    description: 'Complete 2 street checkpoint deliveries to establish reliable route timing.',
    difficulty: 'Easy',
    requiredRank: 1,
    startLabel: 'South Spawn Grid',
    destinationLabel: 'City Checkpoints',
    timeLimitSec: 120,
    cashReward: 450,
    xpReward: 140,
    repReward: 45,
    medalThresholds: { silver: 75, gold: 45 },
    objective: { id: 'obj_del_1', label: 'Complete delivery checkpoints', target: 2, metric: 'deliveries_done' },
  },
  {
    id: 'm_drift_01',
    name: 'Neon Corner Slide',
    category: 'Drifting',
    description: 'Link handbrake slides and build at least 450 drift points in one run.',
    difficulty: 'Easy',
    requiredRank: 1,
    startLabel: 'Main Avenue',
    destinationLabel: 'Any Drift Zone',
    timeLimitSec: 90,
    cashReward: 500,
    xpReward: 160,
    repReward: 50,
    medalThresholds: { silver: 750, gold: 1200 },
    objective: { id: 'obj_drf_1', label: 'Reach drift score', target: 450, metric: 'drift_score' },
  },
  {
    id: 'm_race_01',
    name: 'Midnight Greenlight',
    category: 'Street Racing',
    description: 'Win a 1v1 midnight street race from the purple start grid.',
    difficulty: 'Medium',
    requiredRank: 2,
    startLabel: 'Race Grid (0, 28)',
    destinationLabel: '5-Gate Street Circuit',
    timeLimitSec: 95,
    cashReward: 950,
    xpReward: 260,
    repReward: 85,
    medalThresholds: { silver: 38, gold: 28 },
    objective: { id: 'obj_rac_1', label: 'Win 1v1 street race', target: 1, metric: 'races_won' },
  },
  {
    id: 'm_stunt_01',
    name: 'Chain Reaction',
    category: 'Stunts',
    description: 'Bank 2 combo multiplier chains using drifts, ramps, crates, or near misses.',
    difficulty: 'Medium',
    requiredRank: 2,
    startLabel: 'City Grid',
    destinationLabel: 'Ramps & Cash Crates',
    timeLimitSec: 110,
    cashReward: 700,
    xpReward: 220,
    repReward: 70,
    medalThresholds: { silver: 4, gold: 7 },
    objective: { id: 'obj_stn_1', label: 'Bank combo multiplier chains', target: 2, metric: 'combo_banked' },
  },
  {
    id: 'm_police_01',
    name: 'Battering Ram',
    category: 'Police Challenges',
    description: 'Smash through 2 police roadblock barricades at 4+ star wanted heat.',
    difficulty: 'Hard',
    requiredRank: 4,
    startLabel: 'High-Heat Avenues',
    destinationLabel: 'Roadblock Barricades',
    timeLimitSec: 130,
    cashReward: 1250,
    xpReward: 380,
    repReward: 125,
    medalThresholds: { silver: 3, gold: 5 },
    objective: { id: 'obj_pol_1', label: 'Smash police roadblocks', target: 2, metric: 'roadblocks_smashed' },
  },
  {
    id: 'm_special_01',
    name: 'Syndicate Call-Out',
    category: 'Special Contracts',
    description: 'Defeat a named rival driver in a head-to-head underground showdown.',
    difficulty: 'Extreme',
    requiredRank: 5,
    startLabel: 'Underground Circuit',
    destinationLabel: 'Rival Finish Line',
    timeLimitSec: 105,
    cashReward: 2000,
    xpReward: 600,
    repReward: 190,
    medalThresholds: { silver: 35, gold: 26 },
    objective: { id: 'obj_spc_1', label: 'Defeat a rival driver', target: 1, metric: 'rivals_defeated' },
  },
];

export function createInitialMissionMap(career: CareerState): Record<string, MissionProgressEntry> {
  const rankNum = career.rankIndex + 1;
  const map: Record<string, MissionProgressEntry> = {};
  for (const m of MISSION_CATALOG) {
    map[m.id] = {
      status: rankNum >= m.requiredRank ? 'Available' : 'Locked',
      current: 0,
      elapsedSec: 0,
      bestMedal: null,
      rewardClaimed: false,
    };
  }
  return map;
}

export function syncMissionUnlocks(
  entries: Record<string, MissionProgressEntry>,
  career: CareerState
): Record<string, MissionProgressEntry> {
  const rankNum = career.rankIndex + 1;
  const next: Record<string, MissionProgressEntry> = { ...entries };
  for (const m of MISSION_CATALOG) {
    const cur = next[m.id] ?? {
      status: 'Locked' as MissionStatus,
      current: 0,
      elapsedSec: 0,
      bestMedal: null,
      rewardClaimed: false,
    };
    if (cur.status === 'Locked' && rankNum >= m.requiredRank) {
      next[m.id] = { ...cur, status: 'Available' };
    }
  }
  return next;
}

export function computeMedal(def: MissionDefinition, elapsedSec: number, value: number): PerformanceMedal {
  if (def.category === 'Drifting' || def.category === 'Stunts') {
    if (value >= def.medalThresholds.gold) return 'Gold';
    if (value >= def.medalThresholds.silver) return 'Silver';
    return 'Bronze';
  }
  if (elapsedSec > 0 && elapsedSec <= def.medalThresholds.gold) return 'Gold';
  if (elapsedSec > 0 && elapsedSec <= def.medalThresholds.silver) return 'Silver';
  return 'Bronze';
}

export function getLeaderboardSummary(career: CareerState, records: PlayerRecords) {
  return [
    { label: 'Best Race Time', value: records.fastestRaceSec !== null ? `${records.fastestRaceSec.toFixed(1)}s` : '—' },
    { label: 'Highest Drift Score', value: `${Math.round(records.bestDriftScore).toLocaleString()} pts` },
    { label: 'Missions Completed', value: `${career.stats.missionsCompleted}` },
    { label: 'Races Won', value: `${career.stats.racesWon}` },
    { label: 'Career Earnings', value: `$${career.stats.careerEarnings.toLocaleString()}` },
  ];
}
