import type { CareerState, PlayerRecords } from '../types/game';

export interface DragRunRecord {
  bestReactionMs: number | null;
  bestQuarterSec: number | null;
  wins: number;
}

export interface DriftZone {
  id: string;
  name: string;
  district: string;
  targetScore: number;
  cashReward: number;
  xpReward: number;
  repReward: number;
}

export const DRIFT_ZONES: DriftZone[] = [
  { id: 'dz_avenue', name: 'Central Neon Strip', district: 'Downtown Grid', targetScore: 500, cashReward: 550, xpReward: 170, repReward: 55 },
  { id: 'dz_boulevard', name: 'Southside Sweepers', district: 'South Boulevard', targetScore: 950, cashReward: 950, xpReward: 290, repReward: 95 },
  { id: 'dz_apex', name: 'Midnight Apex Circuit', district: 'Outer Ring', targetScore: 1600, cashReward: 1500, xpReward: 460, repReward: 150 },
];

export interface ChallengeItem {
  id: string;
  cadence: 'Daily' | 'Weekly';
  title: string;
  metric: 'missionsCompleted' | 'racesWon' | 'combosBanked' | 'roadblocksSmashed' | 'careerEarnings';
  target: number;
  cashReward: number;
  xpReward: number;
  repReward: number;
}

export interface AchievementItem {
  id: string;
  title: string;
  badge: string;
  description: string;
  unlocked: boolean;
}

export function buildDatedChallenges(dateKey = '2026-12-12'): ChallengeItem[] {
  const seedShift = dateKey.split('-').reduce((acc, n) => acc + Number(n || 0), 0) % 3;
  return [
    {
      id: `daily_${dateKey}_1`,
      cadence: 'Daily',
      title: seedShift === 0 ? 'Complete 2 Street Deliveries' : seedShift === 1 ? 'Complete 2 Missions' : 'Complete 3 Street Deliveries',
      metric: 'missionsCompleted',
      target: seedShift === 2 ? 3 : 2,
      cashReward: 400,
      xpReward: 120,
      repReward: 35,
    },
    {
      id: `daily_${dateKey}_2`,
      cadence: 'Daily',
      title: 'Bank 3 Combo Chains',
      metric: 'combosBanked',
      target: 3,
      cashReward: 350,
      xpReward: 110,
      repReward: 30,
    },
    {
      id: `weekly_${dateKey}_1`,
      cadence: 'Weekly',
      title: 'Win 3 Street / Rival Races',
      metric: 'racesWon',
      target: 3,
      cashReward: 1400,
      xpReward: 420,
      repReward: 130,
    },
    {
      id: `weekly_${dateKey}_2`,
      cadence: 'Weekly',
      title: 'Earn $2,500 in Career Payouts',
      metric: 'careerEarnings',
      target: 2500,
      cashReward: 1600,
      xpReward: 480,
      repReward: 150,
    },
  ];
}

export function evaluateAchievements(
  career: CareerState,
  records: PlayerRecords,
  ownedCarsCount: number
): AchievementItem[] {
  return [
    {
      id: 'ach_first_victory',
      title: 'First Victory',
      badge: '1ST-WIN',
      description: 'Win your first street race or rival challenge.',
      unlocked: career.stats.racesWon >= 1 || career.stats.rivalsDefeated >= 1,
    },
    {
      id: 'ach_drift_beginner',
      title: 'Drift Beginner',
      badge: 'DRF-I',
      description: 'Score at least 300 points in a single drift.',
      unlocked: records.bestDriftScore >= 300,
    },
    {
      id: 'ach_drift_master',
      title: 'Drift Master',
      badge: 'DRF-MAX',
      description: 'Reach 1,500+ points in a single drift.',
      unlocked: records.bestDriftScore >= 1500,
    },
    {
      id: 'ach_delivery_expert',
      title: 'Delivery Expert',
      badge: 'DLV-PRO',
      description: 'Complete 5 delivery/career missions.',
      unlocked: career.stats.missionsCompleted >= 5,
    },
    {
      id: 'ach_speed_demon',
      title: 'Speed Demon',
      badge: 'SPD-99',
      description: 'Set a recorded race time under 45.0s.',
      unlocked: records.fastestRaceSec !== null && records.fastestRaceSec <= 45,
    },
    {
      id: 'ach_street_legend',
      title: 'Street Legend',
      badge: 'LGD-07',
      description: 'Reach Career Rank 7 (Street Legend) or higher.',
      unlocked: career.rankIndex >= 6,
    },
    {
      id: 'ach_career_champion',
      title: 'Career Champion',
      badge: 'CHP-09',
      description: 'Reach Career Rank 9 (City Champion) or higher.',
      unlocked: career.rankIndex >= 8,
    },
    {
      id: 'ach_garage_collector',
      title: 'Garage Collector',
      badge: 'GAR-ALL',
      description: 'Own all 4 vehicles in your garage.',
      unlocked: ownedCarsCount >= 4,
    },
  ];
}
