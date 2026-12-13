export interface PedestrianAgent {
  id: number;
  x: number;
  z: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
  speed: number;
  minCoord: number;
  maxCoord: number;
  laneOffset: number;
  active: boolean;
}

export const INITIAL_PEDESTRIANS: PedestrianAgent[] = [
  { id: 1, x: 7.4, z: -45, axis: 'z', dir: 1, speed: 2.2, minCoord: -95, maxCoord: 95, laneOffset: 7.4, active: true },
  { id: 2, x: -7.4, z: 52, axis: 'z', dir: -1, speed: 2.0, minCoord: -95, maxCoord: 95, laneOffset: -7.4, active: true },
  { id: 3, x: -55, z: 7.4, axis: 'x', dir: 1, speed: 2.4, minCoord: -95, maxCoord: 95, laneOffset: 7.4, active: true },
  { id: 4, x: 64, z: -7.4, axis: 'x', dir: -1, speed: 2.1, minCoord: -95, maxCoord: 95, laneOffset: -7.4, active: true },
  { id: 5, x: 7.4, z: 22, axis: 'z', dir: -1, speed: 1.9, minCoord: -95, maxCoord: 95, laneOffset: 7.4, active: true },
  { id: 6, x: -24, z: 7.4, axis: 'x', dir: 1, speed: 2.3, minCoord: -95, maxCoord: 95, laneOffset: 7.4, active: true },
];

export function stepPedestrians(
  list: PedestrianAgent[],
  playerX: number,
  playerZ: number,
  dt: number
): PedestrianAgent[] {
  const maxActiveDist = 115;
  return list.map((p) => {
    const dist = Math.hypot(p.x - playerX, p.z - playerZ);
    const active = dist <= maxActiveDist;
    if (!active) {
      return { ...p, active: false };
    }

    let nextCoord = (p.axis === 'z' ? p.z : p.x) + p.dir * p.speed * dt;
    let nextDir: 1 | -1 = p.dir;
    if (nextCoord > p.maxCoord) {
      nextCoord = p.maxCoord;
      nextDir = -1;
    } else if (nextCoord < p.minCoord) {
      nextCoord = p.minCoord;
      nextDir = 1;
    }

    const nearCar = Math.hypot(p.x - playerX, p.z - playerZ) < 4.2;
    const lateralNudge = nearCar ? (p.laneOffset >= 0 ? 0.6 : -0.6) : 0;

    if (p.axis === 'z') {
      return { ...p, x: p.laneOffset + lateralNudge, z: nextCoord, dir: nextDir, active: true };
    }
    return { ...p, x: nextCoord, z: p.laneOffset + lateralNudge, dir: nextDir, active: true };
  });
}

export function computeRepairCost(conditionPct: number): number {
  const clamped = Math.max(0, Math.min(100, conditionPct));
  if (clamped >= 99) return 0;
  return Math.max(50, Math.round(((100 - clamped) / 100) * 650));
}

export function computeRefuelCost(fuelPct: number): number {
  const missing = Math.max(0, 100 - fuelPct);
  if (missing <= 1) return 0;
  return Math.max(15, Math.round((missing / 100) * 140));
}

export const WORLD_SPOTS = {
  gasStation: { x: 28, z: -28, radius: 7.5 },
  dealershipGarage: { x: -28, z: -28, radius: 7.5 },
  carMeet: { x: -42, z: 42, radius: 11.0 },
  dragStripStart: { x: 0, z: 120, radius: 7.5 },
};
