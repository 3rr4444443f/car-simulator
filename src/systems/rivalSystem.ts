import type { RivalDriver, RivalRecordEntry } from '../types/game';

export const RIVAL_DRIVERS: RivalDriver[] = [
  {
    id: 'rival_kaelen',
    name: 'Kaelen Vance',
    crew: 'Gridline Collective',
    vehicleName: 'V8 Muscle GT',
    vehicleId: 'muscle',
    skillLevel: 3,
    personality: 'Late Braker',
    difficulty: 'Contender',
    repRequired: 0,
    cashReward: 750,
    xpReward: 220,
    repReward: 65,
    rivalSpeedMultiplier: 0.94,
    introLine: 'Show me you can hold a clean line through the city blocks without spinning out.',
    defeatLine: 'Alright, you earned that pass. The next crew up won’t brake as late as I did.',
  },
  {
    id: 'rival_nadia',
    name: 'Nadia "Slide" Okafor',
    crew: 'Apex Sideways',
    vehicleName: 'Apex Drift RS',
    vehicleId: 'drift',
    skillLevel: 5,
    personality: 'Sideways Aggressor',
    difficulty: 'Pro',
    repRequired: 120,
    cashReward: 1200,
    xpReward: 360,
    repReward: 110,
    rivalSpeedMultiplier: 1.02,
    introLine: 'Grip is safe, kid—angle is style. Let’s see if you stay planted at full boost.',
    defeatLine: 'Clean exit out of the corners. Your name just moved up the night board.',
  },
  {
    id: 'rival_soren',
    name: 'Soren Kestrel',
    crew: 'Midnight Syndicate',
    vehicleName: 'Valkyrie Hyper',
    vehicleId: 'hyper',
    skillLevel: 7,
    personality: 'Apex Precision',
    difficulty: 'Ace',
    repRequired: 300,
    cashReward: 1850,
    xpReward: 540,
    repReward: 165,
    rivalSpeedMultiplier: 1.09,
    introLine: 'Every tenth of a second counts on these avenues. Blink once and you’re chasing taillights.',
    defeatLine: 'Nobody has out-paced my line this month. You’re officially on the radar.',
  },
  {
    id: 'rival_dante',
    name: 'Dante Thorne',
    crew: 'Crown Sovereign',
    vehicleName: 'Valkyrie Hyper',
    vehicleId: 'hyper',
    skillLevel: 10,
    personality: 'Relentless Finisher',
    difficulty: 'Kingpin',
    repRequired: 600,
    cashReward: 2800,
    xpReward: 850,
    repReward: 250,
    rivalSpeedMultiplier: 1.16,
    introLine: 'This city has one undisputed driver at midnight. Take the crown if you can hold it.',
    defeatLine: 'Unbelievable run. The streets belong to you tonight.',
  },
];

export function createInitialRivalRecords(): Record<string, RivalRecordEntry> {
  const map: Record<string, RivalRecordEntry> = {};
  for (const r of RIVAL_DRIVERS) {
    map[r.id] = { wins: 0, losses: 0, bestTimeSec: null };
  }
  return map;
}

export function isRivalUnlocked(
  rival: RivalDriver,
  playerRep: number,
  rivalRecords: Record<string, RivalRecordEntry>,
  index: number
): boolean {
  if (playerRep < rival.repRequired) return false;
  if (index === 0) return true;
  const prevRival = RIVAL_DRIVERS[index - 1];
  return (rivalRecords[prevRival.id]?.wins ?? 0) > 0;
}

export function computeRivalTargetSpeed(
  rival: RivalDriver,
  baseSpeed: number,
  playerSpeed: number,
  distanceToPlayer: number,
  isBoosting = false
): number {
  const clampedGap = Math.max(-60, Math.min(60, distanceToPlayer));
  let bandAdjust = 0;

  if (clampedGap > 18) {
    bandAdjust = Math.min(10, (clampedGap - 18) * 0.22);
  } else if (clampedGap < -16) {
    bandAdjust = -Math.min(7, (Math.abs(clampedGap) - 16) * 0.16);
  }

  let personalityBonus = 0;
  if (rival.personality === 'Relentless Finisher' && clampedGap > 6) {
    personalityBonus = 3.5;
  } else if (rival.personality === 'Sideways Aggressor' && isBoosting) {
    personalityBonus = 2.0;
  } else if (rival.personality === 'Late Braker' && playerSpeed > baseSpeed) {
    personalityBonus = 1.5;
  }

  const floorSpeed = Math.max(12, playerSpeed * 0.65);
  const rawTarget = (baseSpeed * rival.rivalSpeedMultiplier) + bandAdjust + personalityBonus;
  return Math.max(floorSpeed, rawTarget);
}
