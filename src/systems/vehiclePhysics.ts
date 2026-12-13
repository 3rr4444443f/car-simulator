import type {
  BuildingBox,
  CarState,
  CashCrate,
  ControlsState,
  PoliceCar,
  RampObj,
  TrafficCar,
} from '../types/game';

export const CAR_CATALOG = [
  { id: 'starter', name: 'Nganya-01 Volt', price: 0, maxSpeed: 46, accel: 21, turnSpeed: 2.2, bodyStyle: 'sedan' as const },
  { id: 'muscle', name: 'Simba V8-Pulse', price: 800, maxSpeed: 56, accel: 28, turnSpeed: 2.05, bodyStyle: 'muscle' as const },
  { id: 'drift', name: 'Kifaru Drift-X', price: 1600, maxSpeed: 62, accel: 31, turnSpeed: 2.65, bodyStyle: 'coupe' as const },
  { id: 'rally', name: 'Savanna Aero-4', price: 2200, maxSpeed: 66, accel: 35, turnSpeed: 2.75, bodyStyle: 'coupe' as const },
  { id: 'hyper', name: 'Nyati-X1 Hyper', price: 3000, maxSpeed: 74, accel: 39, turnSpeed: 2.5, bodyStyle: 'hyper' as const },
  { id: 'interceptor', name: 'Nairobi Enforcer GT', price: 4200, maxSpeed: 78, accel: 41, turnSpeed: 2.45, bodyStyle: 'muscle' as const },
  { id: 'phantom', name: 'Kilimanjaro Phantom-Z', price: 6500, maxSpeed: 84, accel: 45, turnSpeed: 2.7, bodyStyle: 'hyper' as const },
];

export const CITY_RAMPS: RampObj[] = [
  { x: 16, z: -158, rotation: 0, width: 12, length: 34, height: 9.5 },
  { x: 16, z: 158, rotation: Math.PI, width: 12, length: 34, height: 9.5 },
  { x: 0, z: -80, rotation: 0, width: 8, length: 12, height: 2.8 },
  { x: 0, z: 80, rotation: Math.PI, width: 8, length: 12, height: 2.8 },
];

export const POLICE_ROADBLOCKS: { x: number; z: number; axis: 'x' | 'z' }[] = [
  { x: 0, z: -60, axis: 'x' },
  { x: 92, z: -40, axis: 'z' },
  { x: 0, z: 60, axis: 'x' },
  { x: -92, z: 40, axis: 'z' },
];

export interface RaceTrackDef {
  id: string;
  name: string;
  difficulty: 'Standard' | 'Technical' | 'Pro';
  prize: number;
  start: { x: number; z: number };
  gates: [number, number][];
}

export const RACE_TRACKS: RaceTrackDef[] = [
  {
    id: 'downtown_sprint',
    name: 'Uhuru & Kenyatta Circuit',
    difficulty: 'Standard',
    prize: 650,
    start: { x: 0, z: 20 },
    gates: [
      [0, -40],
      [56, -40],
      [56, 40],
      [0, 40],
      [-56, 40],
      [-56, -40],
      [0, -40],
    ],
  },
  {
    id: 'expressway_sprint',
    name: 'Nairobi Expressway Sprint',
    difficulty: 'Technical',
    prize: 1100,
    start: { x: 0, z: -115 },
    gates: [
      [0, -40],
      [0, 40],
      [0, 120],
      [128, 120],
      [128, -40],
      [56, -40],
      [0, -120],
    ],
  },
  {
    id: 'neon_outer_ring',
    name: 'CBD Grand Perimeter',
    difficulty: 'Pro',
    prize: 1400,
    start: { x: 0, z: 20 },
    gates: [
      [0, -120],
      [128, -120],
      [128, 120],
      [-128, 120],
      [-128, -120],
      [0, -120],
    ],
  },
  {
    id: 'harbor_hairpins',
    name: 'Moi & Kimathi Drift Run',
    difficulty: 'Technical',
    prize: 850,
    start: { x: -56, z: 20 },
    gates: [
      [-56, -40],
      [56, -40],
      [56, 40],
      [-56, 40],
      [-56, -120],
      [56, -120],
    ],
  },
];

export const STREET_RACE_START = { x: 0, z: 20 };

export const STREET_RACE_GATES: [number, number][] = [
  [0, -40],
  [56, -40],
  [56, 40],
  [0, 40],
  [-56, 40],
  [-56, -40],
  [0, -40],
];

const REVERSE_MAX = -18;
const BRAKE = 42;
const DRAG = 0.985;
const GRAVITY = 26;
const COMBO_WINDOW = 4.6;

export function generateCityBuildings(): BuildingBox[] {
  const list: BuildingBox[] = [];
  const palette = ['#0f172a', '#1e293b', '#172554', '#1e1b4b'];

  // Clean city blocks bounded strictly between the road avenues:
  // X avenues at: -128, -56, 0, +56, +128
  // Z avenues at: -120, -40, +40, +120
  const blockCentersX = [-164, -92, -28, 36, 92, 164];
  const blockCentersZ = [-160, -80, 0, 80, 160];

  for (let ix = 0; ix < blockCentersX.length; ix++) {
    for (let iz = 0; iz < blockCentersZ.length; iz++) {
      const bx = blockCentersX[ix];
      const bz = blockCentersZ[iz];

      // Reserve spaces for iconic landmarks (KICC at -28,-16; GTC at -92,-78; Times Tower at 86,74)
      if ((bx === -28 && bz === 0) || (bx === -92 && bz === -80) || (bx === 92 && bz === 80)) {
        continue;
      }

      const seed = Math.abs(ix * 17 + iz * 31);
      const isCentral = Math.abs(bx) <= 92 && Math.abs(bz) <= 80;
      const h = (isCentral ? 26 : 14) + (seed % 6) * 8;
      const halfW = bx === 36 ? 9.5 : 14;
      const halfD = 18;

      list.push({
        x: bx,
        z: bz,
        halfW,
        halfD,
        h,
        color: palette[seed % palette.length],
      });
    }
  }
  return list;
}
export function stepVehiclePhysics(
  state: CarState,
  controls: ControlsState,
  buildings: BuildingBox[],
  traffic: TrafficCar[],
  policeFleet: PoliceCar[],
  crates: CashCrate[],
  dt: number,
  isWet = false
): CarState {
  const clampedDt = Math.min(dt, 0.05);
  const spec = CAR_CATALOG.find((c) => c.id === state.selectedCarId) ?? CAR_CATALOG[0];

  const maxSpeed = spec.maxSpeed + (state.upgrades.engine - 1) * 6.2;
  const accel = spec.accel + (state.upgrades.engine - 1) * 4.0;
  const turnSpeed = (spec.turnSpeed + (state.upgrades.tires - 1) * 0.25) * (isWet ? 1.08 : 1.0);
  const nitroBoost = 1.48 + (state.upgrades.turbo - 1) * 0.18;

  let {
    speed,
    rotation,
    steeringAngle,
    fuel,
    engineOn,
    wantedLevel,
    heatTimer,
    cash,
    vy,
    driftScore,
    wheelSpin,
    comboCount,
    comboPoints,
    comboTimer,
  } = state;
  let [x, y, z] = state.position;
  let isAirborne = state.isAirborne;
  let impactIntensity = Math.max(0, state.impactIntensity - clampedDt * 3.2);

  if (fuel <= 0) engineOn = false;

  const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
  steeringAngle += (targetSteer * 0.55 - steeringAngle) * Math.min(1, clampedDt * 10);

  const isBoosting = Boolean(engineOn && controls.forward && controls.nitro && fuel > 0);

  let accelInput = 0;
  if (engineOn && controls.forward) {
    const boost = isBoosting ? nitroBoost : 1.0;
    speed += accel * boost * clampedDt;
    accelInput = 1;
    if (!isAirborne) {
      fuel = Math.max(0, fuel - clampedDt * (isBoosting ? 0.38 : 0.10));
    }
  } else if (controls.backward) {
    if (speed > 1) {
      speed -= BRAKE * clampedDt;
      accelInput = -1;
    } else if (engineOn && !isAirborne) {
      speed -= accel * 0.65 * clampedDt;
      accelInput = -0.5;
    }
  } else {
    speed *= Math.pow(DRAG, clampedDt * 60);
    if (Math.abs(speed) < 0.05) speed = 0;
  }

  if (controls.handbrake && !isAirborne) {
    speed *= Math.pow(isWet ? 0.955 : 0.92, clampedDt * 60);
  }

  const maxAllowed = isBoosting ? maxSpeed * 1.26 : maxSpeed;
  speed = Math.max(REVERSE_MAX, Math.min(maxAllowed, speed));

  const speedFactor = Math.min(1, Math.abs(speed) / 8);
  const reverseSign = speed >= 0 ? 1 : -1;
  const driftMultiplier = controls.handbrake && Math.abs(speed) > 10 && !isAirborne ? 1.45 : 1.0;
  if (!isAirborne || Math.abs(speed) > 2) {
    rotation += steeringAngle * turnSpeed * speedFactor * reverseSign * driftMultiplier * clampedDt;
  }

  let nx = x - Math.sin(rotation) * speed * clampedDt;
  let nz = z - Math.cos(rotation) * speed * clampedDt;

  if (!isAirborne) {
    wheelSpin = (wheelSpin - (speed * clampedDt) / 0.38) % (Math.PI * 2);
  }

  nx = Math.max(-145, Math.min(145, nx));
  nz = Math.max(-145, Math.min(145, nz));

  for (const r of CITY_RAMPS) {
    const dist = Math.hypot(nx - r.x, nz - r.z);
    if (dist < 5.5 && !isAirborne && Math.abs(speed) > 18) {
      vy = Math.min(16, Math.abs(speed) * 0.34);
      isAirborne = true;
    }
  }

  let ny = y;
  if (isAirborne || y > 0) {
    ny += vy * clampedDt;
    vy -= GRAVITY * clampedDt;
    if (ny <= 0) {
      ny = 0;
      vy = 0;
      if (isAirborne && Math.abs(speed) > 16) {
        const landingBonus = Math.abs(speed * 3.6) > 110 ? 200 : 130;
        comboCount = Math.min(10, comboCount + 1);
        comboPoints += landingBonus;
        comboTimer = COMBO_WINDOW;
      }
      isAirborne = false;
    }
  }

  // Smashable Gold Cash Crates
  for (const crate of crates) {
    if (crate.respawnTimer > 0) continue;
    if (Math.hypot(nx - crate.x, nz - crate.z) < 2.5 && ny < 1.6) {
      crate.respawnTimer = 18;
      impactIntensity = Math.max(impactIntensity, 0.5);
      comboCount = Math.min(10, comboCount + 1);
      comboPoints += 150;
      comboTimer = COMBO_WINDOW;
    }
  }

  let crashed = false;
  const carRadius = 1.6;
  for (const b of buildings) {
    if (ny > b.h) continue;
    const minX = b.x - b.halfW - carRadius;
    const maxX = b.x + b.halfW + carRadius;
    const minZ = b.z - b.halfD - carRadius;
    const maxZ = b.z + b.halfD + carRadius;

    if (nx > minX && nx < maxX && nz > minZ && nz < maxZ) {
      const penLeft = Math.abs(nx - minX);
      const penRight = Math.abs(maxX - nx);
      const penTop = Math.abs(nz - minZ);
      const penBottom = Math.abs(maxZ - nz);
      const minPen = Math.min(penLeft, penRight, penTop, penBottom);

      if (minPen === penLeft) nx = minX;
      else if (minPen === penRight) nx = maxX;
      else if (minPen === penTop) nz = minZ;
      else nz = maxZ;

      if (Math.abs(speed) > 8) {
        impactIntensity = Math.min(1, Math.abs(speed) / 40);
        crashed = true;
      }
      speed *= -0.35;
      driftScore = 0;
    }
  }

  // 4+ Star Police Roadblock Barricades
  if (wantedLevel >= 4 && ny < 1.4) {
    for (const rb of POLICE_ROADBLOCKS) {
      const hitX = rb.axis === 'x' ? Math.abs(nx - rb.x) < 4.8 && Math.abs(nz - rb.z) < 1.3 : Math.abs(nx - rb.x) < 1.3 && Math.abs(nz - rb.z) < 4.8;
      if (hitX && Math.abs(speed) > 10) {
        impactIntensity = Math.max(impactIntensity, 0.75);
        speed *= 0.68;
      }
    }
  }

  // Traffic collision & close high-speed near-miss combo chain
  for (const t of traffic) {
    const dist = Math.hypot(nx - t.x, nz - t.z);
    if (dist < 2.6 && ny < 1.5) {
      if (Math.abs(speed) > 6) {
        impactIntensity = Math.min(1, Math.max(impactIntensity, Math.abs(speed) / 36));
        crashed = true;
      }
      speed *= -0.4;
      nx += ((nx - t.x) / (dist || 1)) * 0.6;
      nz += ((nz - t.z) / (dist || 1)) * 0.6;
      wantedLevel = Math.min(5, wantedLevel + 1);
      heatTimer = 13.5;
      driftScore = 0;
    } else if (dist >= 2.6 && dist < 4.8 && Math.abs(speed) > 19 && !isAirborne) {
      const nearMissGain = Math.round(45 * clampedDt * 12);
      if (nearMissGain > 0) {
        if (comboTimer <= 0.1) comboCount = Math.min(10, comboCount + 1);
        comboPoints += nearMissGain;
        comboTimer = COMBO_WINDOW;
      }
    }
  }

  if (crashed && comboPoints > 0) {
    comboCount = 0;
    comboPoints = 0;
    comboTimer = 0;
  }

  // Center speed trap triggers wanted heat at high speed
  if (Math.hypot(nx, nz) < 8 && Math.abs(speed) > 23.6 && !isAirborne) {
    wantedLevel = Math.min(5, Math.max(wantedLevel, 1));
    heatTimer = 13.5;
  }

  // Check pursuing police fleet
  let closestCopDist = Infinity;
  for (const cop of policeFleet) {
    if (!cop.active) continue;
    const d = Math.hypot(nx - cop.x, nz - cop.z);
    if (d < closestCopDist) closestCopDist = d;
  }

  if (wantedLevel > 0) {
    if (closestCopDist < 3.4 && Math.abs(speed) < 6 && !isAirborne) {
      const fine = Math.min(cash, wantedLevel * 150);
      cash -= fine;
      wantedLevel = 0;
      heatTimer = 0;
      comboCount = 0;
      comboPoints = 0;
      comboTimer = 0;
    } else if (closestCopDist > 46) {
      heatTimer = Math.max(0, heatTimer - clampedDt);
      if (heatTimer === 0) wantedLevel = 0;
    } else {
      heatTimer = 12;
    }
  }

  // Refuel on green gas station pad at (28, -28)
  if (Math.hypot(nx - 28, nz + 28) < 6 && Math.abs(speed) < 1.5 && !isAirborne) {
    fuel = Math.min(100, fuel + clampedDt * 28);
  }

  const absSpeed = Math.abs(speed);
  const isDrifting = !isAirborne && controls.handbrake && absSpeed > 12 && Math.abs(steeringAngle) > 0.15;

  if (isDrifting) {
    driftScore += Math.round(absSpeed * clampedDt * (isWet ? 30 : 22));
    comboTimer = COMBO_WINDOW;
  } else if (state.isDrifting && driftScore >= 30) {
    const driftCash = Math.floor(driftScore / 7);
    comboCount = Math.min(10, comboCount + 1);
    comboPoints += driftCash;
    comboTimer = COMBO_WINDOW;
    driftScore = 0;
  } else if (!isDrifting) {
    driftScore = 0;
  }

  // Tick down combo timer and bank multiplied cash when complete
  if (comboPoints > 0 && !isDrifting && !isAirborne) {
    comboTimer = Math.max(0, comboTimer - clampedDt);
    if (comboTimer === 0) {
      const mult = Math.max(1, comboCount);
      cash += comboPoints * mult;
      comboPoints = 0;
      comboCount = 0;
    }
  }

  const gearStep = maxSpeed / 6;
  const gear = speed < -0.2 ? -1 : absSpeed < 0.2 ? 0 : Math.min(6, Math.floor(absSpeed / gearStep) + 1);
  const gearMin = gear <= 1 ? 0 : (gear - 1) * gearStep;
  const gearRatio = gear <= 0 ? 0 : Math.min(1, (absSpeed - gearMin) / gearStep);
  const rpm = engineOn ? Math.round(900 + gearRatio * 5800 + (controls.forward ? 500 : 0)) : 0;

  const targetPitch = isAirborne ? Math.max(-0.35, Math.min(0.35, vy * 0.025)) : -accelInput * 0.035;
  const targetRoll = isAirborne ? 0 : -steeringAngle * speedFactor * 0.07;

  return {
    ...state,
    position: [nx, ny, nz],
    vy,
    rotation,
    wheelSpin,
    speed,
    rpm,
    gear,
    steeringAngle,
    pitch: state.pitch + (targetPitch - state.pitch) * clampedDt * 8,
    roll: state.roll + (targetRoll - state.roll) * clampedDt * 8,
    fuel,
    engineOn,
    isDrifting,
    isBoosting,
    isAirborne,
    driftScore,
    comboCount,
    comboPoints,
    comboTimer,
    impactIntensity,
    cash,
    wantedLevel,
    heatTimer,
  };
}









