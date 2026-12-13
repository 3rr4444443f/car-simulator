export type CameraMode = 'chase' | 'cockpit';
export type TimeOfDay = 'night' | 'sunset' | 'day';

export interface UpgradeLevels {
  engine: number; // 1..3
  turbo: number;  // 1..3
  tires: number;  // 1..3
}

export interface VisualMods {
  spoiler: boolean;
  widebody: boolean;
  rimColor: string;
}

export interface CarState {
  position: [number, number, number];
  vy: number;
  rotation: number;
  wheelSpin: number;
  speed: number;
  rpm: number;
  gear: number;
  steeringAngle: number;
  pitch: number;
  roll: number;
  fuel: number;
  engineOn: boolean;
  headlights: boolean;
  leftBlinker: boolean;
  rightBlinker: boolean;
  isDrifting: boolean;
  isBoosting: boolean;
  isAirborne: boolean;
  driftScore: number;
  comboCount: number;
  comboPoints: number;
  comboTimer: number;
  impactIntensity: number;
  cash: number;
  wantedLevel: number;
  heatTimer: number;
  selectedCarId: string;
  ownedCars: string[];
  paintColor: string;
  neonColor: string;
  upgrades: UpgradeLevels;
  visualMods: VisualMods;
}

export interface ControlsState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  nitro: boolean;
}

export interface BuildingBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  h: number;
  color: string;
}

export interface TrafficCar {
  id: number;
  x: number;
  z: number;
  rotation: number;
  speed: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  color: string;
}

export interface PoliceCar {
  id: number;
  x: number;
  z: number;
  rotation: number;
  speed: number;
  active: boolean;
}

export interface CashCrate {
  id: number;
  x: number;
  z: number;
  respawnTimer: number;
}

export interface MissionCheckpoint {
  x: number;
  z: number;
  reward: number;
  speedBonus: number;
  label: string;
}

export interface RaceState {
  active: boolean;
  gateIndex: number;
  rivalX: number;
  rivalZ: number;
  rivalRotation: number;
  rivalGateIndex: number;
  wager: number;
  prize: number;
  elapsedSec: number;
}

export interface PlayerRecords {
  bestDriftScore: number;
  fastestRaceSec: number | null;
  peakCash: number;
}

export interface SkidMark {
  x: number;
  z: number;
  rotation: number;
}

export interface CareerRankDefinition {
  rank: number;
  title: string;
  badge: string;
  minXp: number;
  minRep: number;
  cashReward: number;
  unlocksLabel: string;
}

export interface StoryMilestone {
  id: string;
  chapter: string;
  title: string;
  dialogue: string;
  requiredRank: number;
  requiredRep: number;
  bonusCash: number;
  bonusXp: number;
}

export interface PlayerStats {
  careerEarnings: number;
  missionsCompleted: number;
  racesWon: number;
  racesLost: number;
  rivalsDefeated: number;
  roadblocksSmashed: number;
  combosBanked: number;
  policeEscapes: number;
}

export interface CareerState {
  xp: number;
  rep: number;
  level: number;
  rankIndex: number; // 0..9
  claimedRankRewards: number[];
  completedStoryIds: string[];
  stats: PlayerStats;
}

export type RivalPersonality = 'Apex Precision' | 'Sideways Aggressor' | 'Late Braker' | 'Relentless Finisher';

export interface RivalDriver {
  id: string;
  name: string;
  crew: string;
  vehicleName: string;
  vehicleId: string;
  skillLevel: number; // 1..10
  personality: RivalPersonality;
  difficulty: 'Contender' | 'Pro' | 'Ace' | 'Kingpin';
  repRequired: number;
  cashReward: number;
  xpReward: number;
  repReward: number;
  rivalSpeedMultiplier: number;
  introLine: string;
  defeatLine: string;
}

export interface RivalRecordEntry {
  wins: number;
  losses: number;
  bestTimeSec: number | null;
}

export interface ActiveRivalChallenge {
  rivalId: string;
  rivalX: number;
  rivalZ: number;
  rivalRotation: number;
  rivalGateIndex: number;
  playerGateIndex: number;
  elapsedSec: number;
  wager: number;
  prize: number;
}

export interface RampObj {
  x: number;
  z: number;
  width: number;
  length: number;
  height?: number;
  rotation: number;
}

