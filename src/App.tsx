import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { soundEngine } from './systems/soundEngine';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type {
  BuildingBox,
  CameraMode,
  CarState,
  CashCrate,
  ControlsState,
  MissionCheckpoint,
  PlayerRecords,
  PoliceCar,
  RaceState,
  SkidMark,
  TimeOfDay,
  TrafficCar,
  UpgradeLevels,
} from './types/game';
import {
  generateCityBuildings,
  POLICE_ROADBLOCKS,
  stepVehiclePhysics,
  RACE_TRACKS,
  type RaceTrackDef,
} from './systems/vehiclePhysics';
import { CarModel } from './components/CarModel';
import { CityWorld } from './components/CityWorld';
import { CameraRig } from './components/CameraRig';
import { TrafficAndPolice } from './components/TrafficAndPolice';
import { SkidMarks } from './components/SkidMarks';
import { ParticleEffects } from './components/ParticleEffects';
import { HUD } from './components/HUD';
import type { CashPopup } from './components/HUD';
import { GarageModal } from './components/GarageModal';
import { CareerHubModal } from './components/CareerHubModal';
import { CAREER_RANKS, applyCareerGain } from './systems/careerProgression';
import type { RivalDriver } from './types/game';
import { RIVAL_DRIVERS, computeRivalTargetSpeed } from './systems/rivalSystem';
import { loadCareerBundle, saveCareerBundle } from './systems/careerPersistence';
import {
  MISSION_CATALOG,
  createInitialMissionMap,
  syncMissionUnlocks,
  type MissionProgressEntry,
} from './systems/missionSystem';
import { WEATHER_SEQUENCE, type WeatherType } from './systems/weatherSystem';
import {
  INITIAL_PEDESTRIANS,
  WORLD_SPOTS,
  computeRefuelCost,
  computeRepairCost,
  stepPedestrians,
} from './systems/worldSystems';
import { engineAudio } from './audio/engineAudio';

const SAVE_KEY = 'car_simulator_save_v1';
const RECORDS_KEY = 'car_simulator_records_v1';
const MAX_SKID_MARKS = 180;

const INITIAL_RECORDS: PlayerRecords = {
  bestDriftScore: 0,
  fastestRaceSec: null,
  peakCash: 1000,
};

const INITIAL_CAR: CarState = {
  position: [0, 0, 14],
  vy: 0,
  rotation: 0,
  wheelSpin: 0,
  speed: 0,
  rpm: 900,
  gear: 0,
  steeringAngle: 0,
  pitch: 0,
  roll: 0,
  fuel: 100,
  engineOn: true,
  headlights: true,
  leftBlinker: false,
  rightBlinker: false,
  isDrifting: false,
  isBoosting: false,
  isAirborne: false,
  driftScore: 0,
  comboCount: 0,
  comboPoints: 0,
  comboTimer: 0,
  impactIntensity: 0,
  cash: 1000,
  wantedLevel: 0,
  heatTimer: 0,
  selectedCarId: 'starter',
  ownedCars: ['starter'],
  paintColor: '#e11d48',
  neonColor: '#22d3ee',
  upgrades: { engine: 1, turbo: 1, tires: 1 },
  visualMods: { spoiler: false, widebody: false, rimColor: '#cbd5e1' },
};

const INITIAL_POLICE: PoliceCar[] = [
  { id: 1, x: -42, z: -42, rotation: 0, speed: 0, active: false },
  { id: 2, x: 52, z: 48, rotation: 0, speed: 0, active: false },
  { id: 3, x: -58, z: 54, rotation: 0, speed: 0, active: false },
];

const INITIAL_CRATES: CashCrate[] = [
  { id: 1, x: 4.5, z: -28, respawnTimer: 0 },
  { id: 2, x: -4.5, z: -88, respawnTimer: 0 },
  { id: 3, x: 38, z: 4.5, respawnTimer: 0 },
  { id: 4, x: 96, z: -4.5, respawnTimer: 0 },
  { id: 5, x: -4.5, z: 44, respawnTimer: 0 },
  { id: 6, x: 4.5, z: 98, respawnTimer: 0 },
  { id: 7, x: -48, z: 4.5, respawnTimer: 0 },
  { id: 8, x: -96, z: -4.5, respawnTimer: 0 },
];

const INITIAL_RACE: RaceState = {
  active: false,
  gateIndex: 0,
  rivalX: 2.5,
  rivalZ: 28,
  rivalRotation: 0,
  rivalGateIndex: 0,
  wager: 300,
  prize: 900,
  elapsedSec: 0,
};

function loadSavedCar(): CarState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return INITIAL_CAR;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_CAR,
      cash: typeof parsed.cash === 'number' ? parsed.cash : INITIAL_CAR.cash,
      selectedCarId: parsed.selectedCarId || INITIAL_CAR.selectedCarId,
      ownedCars: Array.isArray(parsed.ownedCars) ? parsed.ownedCars : INITIAL_CAR.ownedCars,
      paintColor: parsed.paintColor || INITIAL_CAR.paintColor,
      neonColor: parsed.neonColor || INITIAL_CAR.neonColor,
      upgrades: parsed.upgrades || INITIAL_CAR.upgrades,
      visualMods: {
        ...INITIAL_CAR.visualMods,
        ...(parsed.visualMods || {}),
      },
    };
  } catch {
    return INITIAL_CAR;
  }
}

function loadSavedRecords(): PlayerRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return INITIAL_RECORDS;
    const parsed = JSON.parse(raw);
    return {
      bestDriftScore: typeof parsed.bestDriftScore === 'number' ? parsed.bestDriftScore : 0,
      fastestRaceSec: typeof parsed.fastestRaceSec === 'number' ? parsed.fastestRaceSec : null,
      peakCash: typeof parsed.peakCash === 'number' ? parsed.peakCash : 1000,
    };
  } catch {
    return INITIAL_RECORDS;
  }
}

const INITIAL_TRAFFIC: TrafficCar[] = [
  { id: 1, x: -3.2, z: -60, rotation: Math.PI, speed: 12, axis: 'z', dir: 1, color: '#3b82f6' },
  { id: 2, x: 3.2, z: 75, rotation: 0, speed: 14, axis: 'z', dir: -1, color: '#eab308' },
  { id: 3, x: -80, z: 3.2, rotation: -Math.PI / 2, speed: 13, axis: 'x', dir: 1, color: '#a855f7' },
  { id: 4, x: 85, z: -3.2, rotation: Math.PI / 2, speed: 11, axis: 'x', dir: -1, color: '#14b8a6' },
  { id: 5, x: -3.2, z: 24, rotation: Math.PI, speed: 13, axis: 'z', dir: 1, color: '#f97316' },
  { id: 6, x: 3.2, z: -38, rotation: 0, speed: 15, axis: 'z', dir: -1, color: '#ec4899' },
  { id: 7, x: 32, z: 3.2, rotation: -Math.PI / 2, speed: 12, axis: 'x', dir: 1, color: '#22c55e' },
  { id: 8, x: -46, z: -3.2, rotation: Math.PI / 2, speed: 14, axis: 'x', dir: -1, color: '#6366f1' },
];

const MISSIONS: MissionCheckpoint[] = [
  { x: 0, z: -75, reward: 300, speedBonus: 150, label: 'North Avenue Express Drop' },
  { x: 84, z: 0, reward: 350, speedBonus: 150, label: 'Eastside VIP Courier' },
  { x: 0, z: 84, reward: 300, speedBonus: 150, label: 'South Boulevard Taxi Fare' },
  { x: -84, z: 0, reward: 400, speedBonus: 200, label: 'West District Rush Delivery' },
];

const SKY_PRESETS: Record<
  TimeOfDay,
  { bg: string; fogNear: number; fogFar: number; ambient: number; sun: number; sunColor: string }
> = {
  night: { bg: '#070b14', fogNear: 42, fogFar: 155, ambient: 0.42, sun: 1.55, sunColor: '#93c5fd' },
  sunset: { bg: '#28101c', fogNear: 48, fogFar: 170, ambient: 0.62, sun: 2.25, sunColor: '#fb923c' },
  day: { bg: '#38bdf8', fogNear: 68, fogFar: 220, ambient: 0.88, sun: 2.45, sunColor: '#fffbeb' },
};

function BloomComposer({ isNight, weather }: { isNight: boolean; weather: WeatherType }) {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomRef = useRef<UnrealBloomPass | null>(null);

  useEffect(() => {
    const composer = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, size.width), Math.max(1, size.height)),
      isNight ? 0.55 : 0.28,
      0.55,
      0.78
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composer.setSize(Math.max(1, size.width), Math.max(1, size.height));

    composerRef.current = composer;
    bloomRef.current = bloomPass;

    return () => {
      composer.dispose();
      composerRef.current = null;
      bloomRef.current = null;
    };
  }, [gl, scene, camera]);

  useEffect(() => {
    const w = Math.max(1, size.width);
    const h = Math.max(1, size.height);
    composerRef.current?.setSize(w, h);
    bloomRef.current?.setSize(w, h);
  }, [size.width, size.height]);

  useEffect(() => {
    if (!bloomRef.current) return;
    const isWet = weather === 'Rain' || weather === 'Thunderstorms';
    bloomRef.current.strength = isNight ? (isWet ? 0.72 : 0.55) : isWet ? 0.38 : 0.24;
    bloomRef.current.threshold = isNight ? 0.74 : 0.85;
  }, [isNight, weather]);

  useFrame((_, dt) => {
    composerRef.current?.render(Math.min(dt, 0.05));
  }, 1);

  return null;
}

function SimulationLoop({
  car,
  setCar,
  setRecords,
  controlsRef,
  cameraMode,
  timeOfDay,
  buildings,
  checkpoint,
  policeFleet,
  setPoliceFleet,
  race,
  setRace,
  paused,
  onCompleteCheckpoint,
  onCashGain,
  onGameplayEvent,
  activeTrack = RACE_TRACKS[0],
  activeRival = null,
  weather = 'Clear',
}: {
  car: CarState;
  setCar: React.Dispatch<React.SetStateAction<CarState>>;
  setRecords: React.Dispatch<React.SetStateAction<PlayerRecords>>;
  controlsRef: React.MutableRefObject<ControlsState>;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  weather?: WeatherType;
  buildings: BuildingBox[];
  checkpoint: MissionCheckpoint;
  policeFleet: PoliceCar[];
  setPoliceFleet: React.Dispatch<React.SetStateAction<PoliceCar[]>>;
  race: RaceState;
  setRace: React.Dispatch<React.SetStateAction<RaceState>>;
  paused: boolean;
  onCompleteCheckpoint: () => void;
  onCashGain: (label: string, amount: number, tone?: 'good' | 'bad') => void;
  onGameplayEvent?: (kind: 'delivery' | 'race_win' | 'race_loss' | 'combo' | 'impact', value?: number, raceTimeSec?: number) => void;
  activeTrack?: RaceTrackDef;
  activeRival?: RivalDriver | null;
}) {
  const [traffic, setTraffic] = useState<TrafficCar[]>(INITIAL_TRAFFIC);
  const [skidMarks, setSkidMarks] = useState<SkidMark[]>([]);
  const cratesRef = useRef<CashCrate[]>(INITIAL_CRATES.map((c) => ({ ...c })));
  const smashedRoadblocksRef = useRef<Set<number>>(new Set());
  const nearMissCooldownRef = useRef(new Map());
  const sky = SKY_PRESETS[timeOfDay];

  useFrame((_, dt) => {
    if (paused) {
      engineAudio.update(900, car.engineOn, false, false, 0, false);
      return;
    }
    const clampedDt = Math.min(dt, 0.05);

    for (const c of cratesRef.current) {
      if (c.respawnTimer > 0) c.respawnTimer = Math.max(0, c.respawnTimer - clampedDt);
    }

    if (car.wantedLevel < 4 && smashedRoadblocksRef.current.size > 0) {
      smashedRoadblocksRef.current.clear();
    }

    setTraffic((prev) =>
      prev.map((t) => {
        if (t.axis === 'z') {
          let nz = t.z + t.dir * t.speed * clampedDt;
          if (nz > 130) nz = -130;
          if (nz < -130) nz = 130;
          return { ...t, z: nz };
        } else {
          let nx = t.x + t.dir * t.speed * clampedDt;
          if (nx > 130) nx = -130;
          if (nx < -130) nx = 130;
          return { ...t, x: nx };
        }
      })
    );

    const updatedFleet = policeFleet.map((cop, index) => {
      const shouldBeActive =
        (car.wantedLevel >= 1 && index === 0) ||
        (car.wantedLevel >= 2 && index === 1) ||
        (car.wantedLevel >= 4 && index === 2);
      if (!shouldBeActive) {
        return { ...cop, speed: 0, active: false };
      }
      const dx = car.position[0] - cop.x;
      const dz = car.position[2] - cop.z;
      const targetRot = Math.atan2(-dx, -dz);
      const chaseSpeed = 27 + car.wantedLevel * 3.8 + index * 2.2;
      return {
        ...cop,
        x: cop.x - Math.sin(targetRot) * chaseSpeed * clampedDt,
        z: cop.z - Math.cos(targetRot) * chaseSpeed * clampedDt,
        rotation: targetRot,
        speed: chaseSpeed,
        active: true,
      };
    });
    setPoliceFleet(updatedFleet);

    if (race.active) {
      const target = activeTrack.gates[race.rivalGateIndex];
      const dx = target[0] - race.rivalX;
      const dz = target[1] - race.rivalZ;
      const dist = Math.hypot(dx, dz);
      const targetRot = Math.atan2(-dx, -dz);
      const currentRival = activeRival ?? RIVAL_DRIVERS[0];
      const distanceToPlayer = Math.hypot(
        race.rivalX - car.position[0],
        race.rivalZ - car.position[2]
      );
      const rivalSpeed = computeRivalTargetSpeed(
        currentRival,
        50,
        Math.abs(car.speed),
        distanceToPlayer,
        Boolean(car.isBoosting)
      );
      const nx = race.rivalX - Math.sin(targetRot) * rivalSpeed * clampedDt;
      const nz = race.rivalZ - Math.cos(targetRot) * rivalSpeed * clampedDt;

      if (dist < 5.5) {
        if (race.rivalGateIndex + 1 >= activeTrack.gates.length) {
          setRace(INITIAL_RACE);
          onCashGain('RIVAL WON RACE', 0, 'bad');
          onGameplayEvent?.('race_loss', 1);
        } else {
          setRace((r) => ({
            ...r,
            elapsedSec: r.elapsedSec + clampedDt,
            rivalX: nx,
            rivalZ: nz,
            rivalRotation: targetRot,
            rivalGateIndex: r.rivalGateIndex + 1,
          }));
        }
      } else {
        setRace((r) => ({
          ...r,
          elapsedSec: r.elapsedSec + clampedDt,
          rivalX: nx,
          rivalZ: nz,
          rivalRotation: targetRot,
        }));
      }
    }

    setCar((prev) => {
      const next = stepVehiclePhysics(
        prev,
        controlsRef.current,
        buildings,
        traffic,
        updatedFleet,
        cratesRef.current,
        clampedDt,
        weather === 'Rain' || weather === 'Thunderstorms'
      );
      engineAudio.update(
        next.rpm,
        next.engineOn,
        controlsRef.current.forward,
        next.isDrifting,
        next.wantedLevel,
        next.isBoosting
      );

      let extraCash = 0;
      let updatedCar = next;

      // Near-miss high-speed overtake bonus around traffic
      if (Math.abs(next.speed) > 15) {
        const nowSec = performance.now() / 1000;
        for (const t of traffic) {
          const lastHit = nearMissCooldownRef.current.get(t.id) ?? 0;
          if (nowSec - lastHit < 1.4) continue;
          const dist = Math.hypot(next.position[0] - t.x, next.position[2] - t.z);
          if (dist >= 2.35 && dist <= 4.6) {
            nearMissCooldownRef.current.set(t.id, nowSec);
            extraCash += 35;
            updatedCar = {
              ...updatedCar,
              comboCount: (updatedCar.comboCount ?? 0) + 1,
              comboPoints: (updatedCar.comboPoints ?? 0) + 150,
              comboTimer: 4.0,
            };
            soundEngine.playTone(740, 0.11, 'triangle', 0.16);
            onCashGain('NEAR MISS', 35, 'good');
            break;
          }
        }
      }

      if (next.wantedLevel >= 4 && Math.abs(next.speed) > 10) {
        POLICE_ROADBLOCKS.forEach((rb, idx) => {
          if (smashedRoadblocksRef.current.has(idx)) return;
          if (Math.hypot(next.position[0] - rb.x, next.position[2] - rb.z) < 5.2) {
            smashedRoadblocksRef.current.add(idx);
            extraCash += 125;
            engineAudio.playImpact(0.75);
            onCashGain('ROADBLOCK SMASHED', 125, 'good');
          }
        });
      }

      if (next.driftScore > 0) {
        setRecords((rec) =>
          next.driftScore > rec.bestDriftScore
            ? { ...rec, bestDriftScore: Math.round(next.driftScore) }
            : rec
        );
      }

      if (next.impactIntensity > prev.impactIntensity + 0.15) {
        engineAudio.playImpact(next.impactIntensity);
        if (prev.comboPoints > 0 && next.comboPoints === 0) {
          onCashGain('COMBO SHATTERED', 0, 'bad');
        }
      }

      if (next.isDrifting) {
        setSkidMarks((prevMarks) => [
          ...prevMarks.slice(-(MAX_SKID_MARKS - 1)),
          { x: next.position[0], z: next.position[2], rotation: next.rotation },
        ]);
      }

      if (race.active) {
        const gate = activeTrack.gates[race.gateIndex];
        if (Math.hypot(next.position[0] - gate[0], next.position[2] - gate[1]) < 6.0) {
          if (race.gateIndex + 1 >= activeTrack.gates.length) {
            const prize = Math.round(race.prize * 1.15);
            const finalTime = Number(race.elapsedSec.toFixed(1));
            setRecords((rec) => ({
              ...rec,
              fastestRaceSec:
                rec.fastestRaceSec === null ? finalTime : Math.min(rec.fastestRaceSec, finalTime),
            }));
            setRace(INITIAL_RACE);
            engineAudio.playComboChime(5);
            onCashGain(`1ST PLACE (${finalTime}s)`, prize, 'good');
            return { ...next, cash: next.cash + prize + extraCash };
          } else {
            engineAudio.playComboChime(2);
            soundEngine.playGateHit();
            setRace((r) => ({ ...r, gateIndex: r.gateIndex + 1 }));
          }
        }
      }

      if (Math.hypot(next.position[0] - checkpoint.x, next.position[2] - checkpoint.z) < 4.5) {
        onCompleteCheckpoint();
        onGameplayEvent?.('delivery', 1);
        const fastBonus = Math.abs(next.speed * 3.6) >= 90 ? checkpoint.speedBonus : 0;
        const totalPay = Math.round((checkpoint.reward + fastBonus) * 1.15);
        engineAudio.playComboChime(3);
        onCashGain(fastBonus > 0 ? 'EXPRESS BONUS' : 'JOB COMPLETE', totalPay, 'good');
        return { ...next, cash: next.cash + totalPay + extraCash };
      }

      const comboChain = Math.max(1, prev.comboCount || 1);
      const comboMultiplierBonus = 1 + Math.min(8, comboChain - 1) * 0.15;
      const baseDelta = next.cash - prev.cash;
      const scaledDelta = baseDelta > 0 ? Math.round(baseDelta * comboMultiplierBonus) : 0;
      const comboBonusCash = Math.max(0, scaledDelta - Math.max(0, baseDelta));

      if (baseDelta > 0) {
        engineAudio.playComboChime(comboChain);
        onCashGain(`x${comboChain} COMBO BANKED`, scaledDelta, 'good');
        onGameplayEvent?.('combo', comboChain);
      }

      const updatedCash = next.cash + extraCash + comboBonusCash;
      if (updatedCash > 0) {
        setRecords((rec) =>
          updatedCash > rec.peakCash ? { ...rec, peakCash: updatedCash } : rec
        );
      }

      return extraCash > 0 ? { ...updatedCar, cash: updatedCash } : updatedCar;
    });
  });

  return (
    <>
      <color attach="background" args={[sky.bg]} />
      <fog attach="fog" args={[weather === 'Rain' || weather === 'Thunderstorms' ? '#334155' : weather === 'Fog' ? '#94a3b8' : sky.bg, weather === 'Rain' || weather === 'Thunderstorms' || weather === 'Fog' ? sky.fogNear * 0.72 : sky.fogNear, weather === 'Rain' || weather === 'Thunderstorms' || weather === 'Fog' ? sky.fogFar * 0.68 : sky.fogFar]} />
      <hemisphereLight args={[sky.sunColor, '#18181b', sky.ambient * 0.85]} />
      <ambientLight intensity={sky.ambient * 0.45} />
      <directionalLight position={[42, 64, 24]} intensity={sky.sun} color={sky.sunColor} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-95} shadow-camera-right={95} shadow-camera-top={95} shadow-camera-bottom={-95} shadow-camera-near={5} shadow-camera-far={220} shadow-bias={-0.0004} />
      <CameraRig car={car} mode={cameraMode} />
      <CityWorld
          activeTrack={activeTrack}
        buildings={buildings}
        checkpoint={checkpoint}
        isNight={timeOfDay === 'night'}
        crates={cratesRef.current}
        race={race}
      />
      <SkidMarks marks={skidMarks} />
      <ParticleEffects car={car} weather={weather} />
      <TrafficAndPolice
        traffic={traffic}
        policeFleet={policeFleet}
        wantedLevel={car.wantedLevel}
        race={race}
      />
      <CarModel car={car} />
      <BloomComposer isNight={timeOfDay === 'night'} weather={weather} />
    </>
  );
}

export default function App() {
  const buildings = useMemo(() => generateCityBuildings(), []);
  const [car, setCar] = useState<CarState>(loadSavedCar);
  const [records, setRecords] = useState<PlayerRecords>(loadSavedRecords);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('night');
  const [missionIdx, setMissionIdx] = useState(0);
  const [garageOpen, setGarageOpen] = useState(false);
  const [radioOn, setRadioOn] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [policeFleet, setPoliceFleet] = useState<PoliceCar[]>(INITIAL_POLICE);
  const [race, setRace] = useState<RaceState>(INITIAL_RACE);
  const [cashPopup, setCashPopup] = useState<CashPopup | null>(null);
  const popupIdRef = useRef(0);

  const [selectedTrackId, setSelectedTrackId] = useState<string>(RACE_TRACKS[0].id);
  const activeTrack = RACE_TRACKS.find((t) => t.id === selectedTrackId) ?? RACE_TRACKS[0];
  const nearRaceStart =
    !race.active &&
    Math.hypot(car.position[0] - activeTrack.start.x, car.position[2] - activeTrack.start.z) < 7.5;

  const triggerCashPopup = (label: string, amount: number, tone: 'good' | 'bad' = 'good') => {
    popupIdRef.current += 1;
    const id = popupIdRef.current;
    setCashPopup({ id, label, amount, tone });
    setTimeout(() => {
      setCashPopup((current) => (current?.id === id ? null : current));
    }, 1700);
  };

  const handleStartRace = () => {
    if (race.active) return;
    if (car.cash < 300) {
      triggerCashPopup('NEED $300 WAGER', 0, 'bad');
      return;
    }
    engineAudio.playComboChime(4);
    setCar((c) => ({
      ...c,
      cash: c.cash - 300,
      position: [-2.2, 0, activeTrack.start.z],
      rotation: 0,
      speed: 0,
    }));
    setRace({
      active: true,
      gateIndex: 0,
      rivalX: 2.2,
      rivalZ: activeTrack.start.z,
      rivalRotation: 0,
      rivalGateIndex: 0,
      wager: 300,
      prize: activeTrack.prize,
      elapsedSec: 0,
    });
    triggerCashPopup('RACE STARTED!', 0, 'good');
  };

  const controlsRef = useRef<ControlsState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    handbrake: false,
    nitro: false,
  });

  const handleSetControl = (key: keyof ControlsState, active: boolean) => {
    engineAudio.init();
    controlsRef.current[key] = active;
  };

  const handleToggleRadio = () => {
    const active = engineAudio.toggleRadio();
    setRadioOn(active);
  };

  const handleRespawn = () => {
    setRace(INITIAL_RACE);
    setCar((c) => ({
      ...c,
      position: [0, 0, 14],
      vy: 0,
      rotation: 0,
      speed: 0,
      gear: 0,
      rpm: 900,
      pitch: 0,
      roll: 0,
      isAirborne: false,
      isDrifting: false,
      driftScore: 0,
      comboCount: 0,
      comboPoints: 0,
      comboTimer: 0,
      impactIntensity: 0,
      engineOn: true,
      fuel: Math.max(c.fuel, 25),
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          cash: car.cash,
          selectedCarId: car.selectedCarId,
          ownedCars: car.ownedCars,
          paintColor: car.paintColor,
          neonColor: car.neonColor,
          upgrades: car.upgrades,
          visualMods: car.visualMods,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    car.cash,
    car.selectedCarId,
    car.ownedCars,
    car.paintColor,
    car.neonColor,
    car.upgrades,
    car.visualMods,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  const cycleTime = () =>
    setTimeOfDay((t) => (t === 'night' ? 'sunset' : t === 'sunset' ? 'day' : 'night'));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      soundEngine.unlock();
      engineAudio.init();
      const k = e.key.toLowerCase();
      if (k === 'g') {
        setGarageOpen((o) => !o);
        return;
      }
      if (k === 'r') {
        handleRespawn();
        return;
      }
      if (k === 't') {
        cycleTime();
        return;
      }
      if (k === 'm') {
        setRadioOn(engineAudio.toggleRadio());
        return;
      }
      if (k === 'f') {
        handleStartRace();
        return;
      }
      if (k === 'r') { setCar((c) => ({ ...c, position: [activeTrack.start.x, 0, activeTrack.start.z], speed: 0, vy: 0, isAirborne: false, pitch: 0, roll: 0, driftScore: 0 })); triggerCashPopup('CAR RESET', 0, 'good'); return; }
      if (k === 'w' || e.key === 'ArrowUp') controlsRef.current.forward = true;
      if (k === 's' || e.key === 'ArrowDown') controlsRef.current.backward = true;
      if (k === 'a' || e.key === 'ArrowLeft') controlsRef.current.left = true;
      if (k === 'd' || e.key === 'ArrowRight') controlsRef.current.right = true;
      if (e.code === 'Space') controlsRef.current.handbrake = true;
      if (e.key === 'Shift') controlsRef.current.nitro = true;

      if (k === 'c') setCameraMode((m) => (m === 'chase' ? 'cockpit' : 'chase'));
      if (k === 'l') setCar((c) => ({ ...c, headlights: !c.headlights }));
      if (k === 'i') setCar((c) => ({ ...c, engineOn: !c.engineOn }));
      if (k === 'q') setCar((c) => ({ ...c, leftBlinker: !c.leftBlinker, rightBlinker: false }));
      if (k === 'e') setCar((c) => ({ ...c, rightBlinker: !c.rightBlinker, leftBlinker: false }));
      if (k === 'h') engineAudio.playHorn();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') controlsRef.current.forward = false;
      if (k === 's' || e.key === 'ArrowDown') controlsRef.current.backward = false;
      if (k === 'a' || e.key === 'ArrowLeft') controlsRef.current.left = false;
      if (k === 'd' || e.key === 'ArrowRight') controlsRef.current.right = false;
      if (e.code === 'Space') controlsRef.current.handbrake = false;
      if (e.key === 'Shift') controlsRef.current.nitro = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [race.active, car.cash]);

  const handleSelectOrBuyCar = (carId: string, price: number) => {
    setCar((c) => {
      if (c.ownedCars.includes(carId)) {
        return { ...c, selectedCarId: carId, speed: 0 };
      }
      if (c.cash < price) return c;
      return {
        ...c,
        cash: c.cash - price,
        ownedCars: [...c.ownedCars, carId],
        selectedCarId: carId,
        speed: 0,
      };
    });
  };

  const handlePaintCar = (color: string) => {
    setCar((c) => {
      if (c.paintColor === color || c.cash < 100) return c;
      return { ...c, cash: c.cash - 100, paintColor: color };
    });
  };

  const handleSetNeon = (color: string) => {
    setCar((c) => {
      if (c.neonColor === color || c.cash < 150) return c;
      return { ...c, cash: c.cash - 150, neonColor: color };
    });
  };

  const handleUpgrade = (part: keyof UpgradeLevels, cost: number) => {
    setCar((c) => {
      if (c.upgrades[part] >= 3 || c.cash < cost) return c;
      return {
        ...c,
        cash: c.cash - cost,
        upgrades: { ...c.upgrades, [part]: c.upgrades[part] + 1 },
      };
    });
  };

  const handleToggleVisualMod = (mod: 'spoiler' | 'widebody', cost: number) => {
    setCar((c) => {
      const currentVal = Boolean(c.visualMods?.[mod]);
      if (currentVal) {
        return { ...c, visualMods: { ...c.visualMods, [mod]: false } };
      }
      if (c.cash < cost) return c;
      return {
        ...c,
        cash: c.cash - cost,
        visualMods: { ...c.visualMods, [mod]: true },
      };
    });
  };

  const handleSetRimColor = (color: string, cost: number) => {
    setCar((c) => {
      if (c.visualMods?.rimColor === color || c.cash < cost) return c;
      return {
        ...c,
        cash: c.cash - cost,
        visualMods: { ...c.visualMods, rimColor: color },
      };
    });
  };

  const currentMission = MISSIONS[missionIdx % MISSIONS.length];

    const [careerHubOpen, setCareerHubOpen] = useState(false);
  const [weather, setWeather] = useState<WeatherType>('Clear');
  const [condition, setCondition] = useState(100);
  const [claimedChallengeIds, setClaimedChallengeIds] = useState<string[]>([]);
  const initialBundle = useMemo(() => loadCareerBundle(), []);
  const [career, setCareer] = useState(initialBundle.career);
  const [rivalRecords, setRivalRecords] = useState(initialBundle.rivalRecords);
  const [missions, setMissions] = useState<Record<string, MissionProgressEntry>>(() =>
    createInitialMissionMap(initialBundle.career)
  );
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [activeRivalId, setActiveRivalId] = useState<string | null>(null);
  const [trackBestTimes, setTrackBestTimes] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem('car_simulator_track_records_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const pedestriansRef = useRef(INITIAL_PEDESTRIANS);

  useEffect(() => {
    saveCareerBundle({ version: 2, career, rivalRecords });
    setMissions((prev) => syncMissionUnlocks(prev, career));
  }, [career, rivalRecords]);

  const handleActivateMission = (missionId: string) => {
    setActiveMissionId(missionId);
    setMissions((prev) => ({
      ...prev,
      [missionId]: {
        ...(prev[missionId] ?? { current: 0, elapsedSec: 0, bestMedal: null, rewardClaimed: false }),
        status: 'Active',
        current: 0,
        elapsedSec: 0,
        rewardClaimed: false,
      },
    }));
  };
  useEffect(() => {
    const id = window.setInterval(() => {
      pedestriansRef.current = stepPedestrians(
        pedestriansRef.current,
        car.position[0],
        car.position[2],
        0.1
      );
    }, 100);
    return () => window.clearInterval(id);
  }, [car.position]);


  const handleStartRivalChallenge = (rivalId: string) => {
    const rival = RIVAL_DRIVERS.find((r) => r.id === rivalId);
    if (!rival) return;
    setCareerHubOpen(false);
    setActiveRivalId(rivalId);
    handleStartRace();
    setRace((r) => ({ ...r, prize: rival.cashReward }));
    triggerCashPopup(`Rival: ${rival.name}`, 0, 'good');
  };

  const handleClaimChallenge = (challengeId: string, cashReward: number, xpReward: number, repReward: number) => {
    if (claimedChallengeIds.includes(challengeId)) return;
    setClaimedChallengeIds((prev) => [...prev, challengeId]);
    setCar((c) => ({ ...c, cash: c.cash + cashReward }));
    setCareer((prev) => applyCareerGain(prev, xpReward, repReward, cashReward).nextCareer);
    triggerCashPopup('Challenge Reward', cashReward, 'good');
  };

  const handleRefuel = () => {
    const cost = computeRefuelCost(car.fuel);
    if (cost <= 0 || car.cash < cost) return;
    setCar((c) => ({ ...c, cash: c.cash - cost, fuel: 100 }));
    triggerCashPopup('Refueled Tank', -cost, 'bad');
  };

  const handleRepair = () => {
    const cost = computeRepairCost(condition);
    if (cost <= 0 || car.cash < cost) return;
    setCar((c) => ({ ...c, cash: c.cash - cost }));
    setCondition(100);
    triggerCashPopup('Vehicle Repaired', -cost, 'bad');
  };

  const handleCycleWeather = () => {
    setWeather((w) => {
      const idx = WEATHER_SEQUENCE.indexOf(w);
      return WEATHER_SEQUENCE[(idx + 1) % WEATHER_SEQUENCE.length];
    });
  };
  const recordGameplayEvent = (
    kind: 'delivery' | 'race_win' | 'race_loss' | 'combo' | 'impact',
    value = 1,
    raceTimeSec?: number
  ) => {
    if (kind === 'impact') {
      setCondition((prev) => Math.max(15, Number((prev - value).toFixed(1))));
      return;
    }

    const activeRival = activeRivalId ? RIVAL_DRIVERS.find((r) => r.id === activeRivalId) ?? null : null;

    if (kind === 'race_win' && typeof raceTimeSec === 'number') {
      setTrackBestTimes((prevTimes) => {
        const curBest = prevTimes[selectedTrackId];
        const nextTimes = {
          ...prevTimes,
          [selectedTrackId]: typeof curBest === 'number' ? Math.min(curBest, raceTimeSec) : raceTimeSec,
        };
        try {
          localStorage.setItem('car_simulator_track_records_v1', JSON.stringify(nextTimes));
        } catch {}
        return nextTimes;
      });
    }

    if (kind === 'race_win' && activeRival) {
      setRivalRecords((prev) => {
        const cur = prev[activeRival.id] ?? { wins: 0, losses: 0, bestTimeSec: null };
        return {
          ...prev,
          [activeRival.id]: {
            wins: cur.wins + 1,
            losses: cur.losses,
            bestTimeSec:
              typeof raceTimeSec === 'number'
                ? cur.bestTimeSec === null
                  ? raceTimeSec
                  : Math.min(cur.bestTimeSec, raceTimeSec)
                : cur.bestTimeSec,
          },
        };
      });
      setActiveRivalId(null);
    } else if (kind === 'race_loss' && activeRival) {
      setRivalRecords((prev) => {
        const cur = prev[activeRival.id] ?? { wins: 0, losses: 0, bestTimeSec: null };
        return {
          ...prev,
          [activeRival.id]: { ...cur, losses: cur.losses + 1 },
        };
      });
      setActiveRivalId(null);
    }

    const xpGain =
      kind === 'race_win'
        ? activeRival
          ? activeRival.xpReward
          : 220
        : kind === 'delivery'
        ? 110
        : kind === 'combo'
        ? Math.min(240, 45 * Math.max(1, Math.round(value)))
        : 25;

    const repGain =
      kind === 'race_win'
        ? activeRival
          ? activeRival.repReward
          : 70
        : kind === 'delivery'
        ? 35
        : kind === 'combo'
        ? Math.min(80, 15 * Math.max(1, Math.round(value)))
        : 5;

    setCareer((prev) => {
      const gained = applyCareerGain(prev, xpGain, repGain, 0);
      return {
        ...gained.nextCareer,
        stats: {
          ...gained.nextCareer.stats,
          missionsCompleted:
            gained.nextCareer.stats.missionsCompleted + (kind === 'delivery' ? 1 : 0),
          racesWon: gained.nextCareer.stats.racesWon + (kind === 'race_win' ? 1 : 0),
          racesLost: gained.nextCareer.stats.racesLost + (kind === 'race_loss' ? 1 : 0),
          rivalsDefeated:
            gained.nextCareer.stats.rivalsDefeated + (kind === 'race_win' && activeRival ? 1 : 0),
          combosBanked: gained.nextCareer.stats.combosBanked + (kind === 'combo' ? 1 : 0),
        },
      };
    });

    if (activeMissionId) {
      const def = MISSION_CATALOG.find((m) => m.id === activeMissionId);
      if (def) {
        const matchesMetric =
          (def.objective.metric === 'deliveries_done' && kind === 'delivery') ||
          (def.objective.metric === 'races_won' && kind === 'race_win') ||
          (def.objective.metric === 'rivals_defeated' && kind === 'race_win' && Boolean(activeRival)) ||
          (def.objective.metric === 'combo_banked' && kind === 'combo') ||
          (def.objective.metric === 'drift_score' && kind === 'combo');

        if (matchesMetric) {
          const increment = def.objective.metric === 'drift_score' ? Math.max(200, Math.round(value * 300)) : 1;
          setMissions((prev) => {
            const cur = prev[def.id];
            if (!cur || cur.status !== 'Active') return prev;
            const nextVal = cur.current + increment;
            if (nextVal >= def.objective.target && !cur.rewardClaimed) {
              setCar((c) => ({ ...c, cash: c.cash + def.cashReward }));
              setCareer((cPrev) => applyCareerGain(cPrev, def.xpReward, def.repReward, def.cashReward).nextCareer);
              triggerCashPopup(`Contract Complete: ${def.name}`, def.cashReward, 'good');
              return {
                ...prev,
                [def.id]: {
                  ...cur,
                  current: def.objective.target,
                  status: 'Completed',
                  bestMedal: 'Gold',
                  rewardClaimed: true,
                },
              };
            }
            return {
              ...prev,
              [def.id]: { ...cur, current: nextVal },
            };
          });
        }
      }
    }
  };


  const nearGas =
    Math.hypot(car.position[0] - WORLD_SPOTS.gasStation.x, car.position[2] - WORLD_SPOTS.gasStation.z) <=
    WORLD_SPOTS.gasStation.radius;
  const nearGarage =
    Math.hypot(
      car.position[0] - WORLD_SPOTS.dealershipGarage.x,
      car.position[2] - WORLD_SPOTS.dealershipGarage.z
    ) <= WORLD_SPOTS.dealershipGarage.radius;
  const refuelCostNow = computeRefuelCost(car.fuel);
  const repairCostNow = computeRepairCost(condition);

  const stationPrompt = nearGas
    ? {
        label: refuelCostNow > 0 ? `Gas Station • ${refuelCostNow}` : 'Gas Station • Tank Full',
        actionLabel: refuelCostNow > 0 ? 'Refuel' : 'Full',
        onAction: handleRefuel,
      }
    : nearGarage
    ? {
        label: repairCostNow > 0 ? `Service Bay • ${repairCostNow}` : 'Dealership & Tuning',
        actionLabel: repairCostNow > 0 ? 'Repair' : 'Open Garage',
        onAction: repairCostNow > 0 ? handleRepair : () => setGarageOpen(true),
      }
    : null;

  const activeMissionDef = MISSION_CATALOG.find((m) => m.id === activeMissionId) ?? null;
  const activeMissionProgress = activeMissionId ? missions[activeMissionId] : null;
  const activeMissionLabel =
    activeMissionDef && activeMissionProgress?.status === 'Active'
      ? `${activeMissionDef.name} (${activeMissionProgress.current}/${activeMissionDef.objective.target})`
      : null;

  return (
    <div className="h-screen w-screen bg-black overflow-hidden">
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}>
        <SimulationLoop
          car={car}
          weather={weather}
          setCar={setCar}
          setRecords={setRecords}
          controlsRef={controlsRef}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          buildings={buildings}
          checkpoint={currentMission}
          policeFleet={policeFleet}
          setPoliceFleet={setPoliceFleet}
          race={race}
          setRace={setRace}
          paused={garageOpen}
          onCompleteCheckpoint={() => setMissionIdx((i) => i + 1)}
          onCashGain={triggerCashPopup}
          onGameplayEvent={recordGameplayEvent}
          activeTrack={activeTrack}
          activeRival={RIVAL_DRIVERS.find((r) => r.id === activeRivalId) ?? null}
        />
      </Canvas>

      <HUD
        onOpenCareerHub={() => setCareerHubOpen(true)}
        activeMissionLabel={activeMissionLabel}
        careerRankTitle={CAREER_RANKS[career.rankIndex]?.title}
        stationPrompt={stationPrompt}
        activeTrack={activeTrack}
        car={car}
        records={records}
        cameraMode={cameraMode}
        timeOfDay={timeOfDay}
        checkpoint={currentMission}
        policeFleet={policeFleet}
        cashPopup={cashPopup}
        radioOn={radioOn}
        sfxMuted={sfxMuted}
        onToggleSfx={() => { soundEngine.unlock(); const next = !sfxMuted; setSfxMuted(next); soundEngine.setMuted(next); }}
        race={race}
        nearRaceStart={nearRaceStart}
        onStartRace={handleStartRace}
        onRespawn={handleRespawn}
        onCycleCamera={() => setCameraMode((m) => (m === 'chase' ? 'cockpit' : 'chase'))}
        onCycleTime={cycleTime}
        onToggleHeadlights={() => setCar((c) => ({ ...c, headlights: !c.headlights }))}
        onToggleEngine={() => setCar((c) => ({ ...c, engineOn: !c.engineOn }))}
        onToggleRadio={handleToggleRadio}
        onOpenGarage={() => setGarageOpen(true)}
        onSetControl={handleSetControl}
      />

      {garageOpen && (
        <GarageModal
          car={car}
          onClose={() => setGarageOpen(false)}
          onSelectOrBuyCar={handleSelectOrBuyCar}
          onPaintCar={handlePaintCar}
          onSetNeon={handleSetNeon}
          onUpgrade={handleUpgrade}
          onToggleVisualMod={handleToggleVisualMod}
          onSetRimColor={handleSetRimColor}
        />
      )}
      {careerHubOpen && (
        <CareerHubModal
          career={career}
          records={records}
          rivalRecords={rivalRecords}
          missions={missions}
          activeMissionId={activeMissionId}
          claimedChallengeIds={claimedChallengeIds}
          cash={car.cash}
          fuel={car.fuel}
          condition={condition}
          ownedCarsCount={car.ownedCars.length}
          weather={weather}
          selectedTrackId={selectedTrackId}
          trackBestTimes={trackBestTimes}
          onSelectTrack={(trackId) => {
            setSelectedTrackId(trackId);
            const found = RACE_TRACKS.find((t) => t.id === trackId);
            if (found) {
              setRace((r) => ({ ...r, prize: found.prize }));
            }
          }}
          nearGasStation={Math.hypot(car.position[0] - WORLD_SPOTS.gasStation.x, car.position[2] - WORLD_SPOTS.gasStation.z) <= WORLD_SPOTS.gasStation.radius}
          nearDealershipGarage={Math.hypot(car.position[0] - WORLD_SPOTS.dealershipGarage.x, car.position[2] - WORLD_SPOTS.dealershipGarage.z) <= WORLD_SPOTS.dealershipGarage.radius}
          onClose={() => setCareerHubOpen(false)}
          onActivateMission={handleActivateMission}
          onStartRivalChallenge={handleStartRivalChallenge}
          onClaimChallenge={handleClaimChallenge}
          onRefuel={handleRefuel}
          onRepair={handleRepair}
          onOpenGarage={() => {
            setCareerHubOpen(false);
            setGarageOpen(true);
          }}
          onCycleWeather={handleCycleWeather}
        />
      )}

    </div>
  );
}





























