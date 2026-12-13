import type {
  CameraMode,
  CarState,
  ControlsState,
  MissionCheckpoint,
  PlayerRecords,
  PoliceCar,
  RaceState,
  TimeOfDay,
} from '../types/game';
import {
  POLICE_ROADBLOCKS,
  RACE_TRACKS,
  type RaceTrackDef,
} from '../systems/vehiclePhysics';

export interface CashPopup {
  id: number;
  label: string;
  amount: number;
  tone?: 'good' | 'bad';
}

interface Props {
  car: CarState;
  records: PlayerRecords;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  checkpoint: MissionCheckpoint;
  policeFleet: PoliceCar[];
  cashPopup: CashPopup | null;
  radioOn: boolean;
  race: RaceState;
  nearRaceStart: boolean;
  onStartRace: () => void;
  onRespawn: () => void;
  onCycleCamera: () => void;
  onCycleTime: () => void;
  onToggleHeadlights: () => void;
  onToggleEngine: () => void;
  onToggleRadio: () => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
  onOpenGarage: () => void;
  onOpenCareerHub: () => void;
  activeMissionLabel?: string | null;
  careerRankTitle?: string;
  activeTrack?: RaceTrackDef;
  stationPrompt?: { label: string; actionLabel: string; onAction: () => void } | null;
  onSetControl: (key: keyof ControlsState, active: boolean) => void;
}

export function HUD({
  car,
  records,
  cameraMode,
  timeOfDay,
  checkpoint,
  policeFleet,
  cashPopup,
  radioOn,
  race,
  nearRaceStart,
  onStartRace,
  onRespawn,
  onCycleCamera,
  onCycleTime,
  onToggleHeadlights,
  onToggleEngine,
  onToggleRadio,
  sfxMuted = false,
  onToggleSfx,
  onOpenGarage,
  onOpenCareerHub,
  activeMissionLabel,
  careerRankTitle,
  activeTrack = RACE_TRACKS[0],
  stationPrompt,
  onSetControl,
}: Props) {
  const kmh = Math.abs(Math.round(car.speed * 3.6));
  const gearLabel = car.gear === -1 ? 'R' : car.gear === 0 ? 'N' : `D${car.gear}`;
  const distToJob = Math.round(Math.hypot(car.position[0] - checkpoint.x, car.position[2] - checkpoint.z));
  const toMapPct = (val: number) => Math.max(4, Math.min(96, ((val + 145) / 290) * 100));
  const speedStreakOpacity = car.isBoosting ? 0.55 : kmh > 135 ? Math.min(0.4, (kmh - 135) / 140) : 0;

  const activeGate = race.active ? activeTrack.gates[race.gateIndex] : null;
  const radarRoutePoints = [
    `${toMapPct(activeTrack.start.x)},${toMapPct(activeTrack.start.z)}`,
    ...activeTrack.gates.map((g) => `${toMapPct(g[0])},${toMapPct(g[1])}`),
  ].join(' ');
  const playerBehind =
    race.active &&
    (race.rivalGateIndex > race.gateIndex ||
      (race.rivalGateIndex === race.gateIndex &&
        activeGate &&
        Math.hypot(race.rivalX - activeGate[0], race.rivalZ - activeGate[1]) <
          Math.hypot(car.position[0] - activeGate[0], car.position[2] - activeGate[1])));

  const bindPad = (key: keyof ControlsState) => ({
    onPointerDown: () => onSetControl(key, true),
    onPointerUp: () => onSetControl(key, false),
    onPointerLeave: () => onSetControl(key, false),
  });

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between p-4 md:p-6 text-white select-none font-sans overflow-hidden">
      {/* High-Speed & Nitro Edge Vignette */}
      {speedStreakOpacity > 0 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            opacity: speedStreakOpacity,
            background: car.isBoosting
  ? 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(56, 189, 248, 0.28) 0deg 2deg, transparent 2deg 12deg), radial-gradient(circle at center, transparent 48%, rgba(14, 165, 233, 0.5) 100%)'
  : 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255, 255, 255, 0.16) 0deg 1.5deg, transparent 1.5deg 15deg), radial-gradient(circle at center, transparent 55%, rgba(255, 255, 255, 0.28) 100%)',
          }}
        />
      )}

      <div className="flex items-start justify-between gap-4 z-10">
        <div className="space-y-2">
          <div className="pointer-events-auto flex flex-wrap gap-2 bg-zinc-900/80 backdrop-blur-md p-2 rounded-xl border border-zinc-800">
            <button
              onClick={onOpenGarage}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold uppercase tracking-wider"
            >
              Garage [G]
            </button>
            <button
              onClick={onOpenCareerHub}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-extrabold uppercase tracking-wider"
            >
              Career Hub{careerRankTitle ? ` • ${careerRankTitle}` : ''}
            </button>
            <button
              onClick={onCycleCamera}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold uppercase tracking-wider"
            >
              Cam [C]: {cameraMode}
            </button>
            <button
              onClick={onCycleTime}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold uppercase tracking-wider"
            >
              Sky [T]: {timeOfDay}
            </button>
            <button
              onClick={onToggleHeadlights}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider ${
                car.headlights ? 'bg-amber-500 text-black' : 'bg-zinc-800 hover:bg-zinc-700'
              }`}
            >
              Lights [L]
            </button>
            <button
              onClick={onToggleEngine}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider ${
                car.engineOn ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              Engine [I]
            </button>
            <button
              onClick={onToggleRadio}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider ${
                radioOn ? 'bg-fuchsia-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700'
              }`}
            >
              Radio [M]: {radioOn ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={onToggleSfx}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider ${!sfxMuted ? 'bg-cyan-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700'}`}
            >
              {sfxMuted ? 'SFX: Muted' : 'SFX: On'}
            </button>
            <button
              onClick={onRespawn}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold uppercase tracking-wider"
            >
              Reset [R]
            </button>
          </div>
          {stationPrompt && (
            <div className="pointer-events-auto flex items-center gap-3 bg-emerald-950/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-emerald-400/50 text-xs text-emerald-100">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Service Bay</div>
                <div className="font-semibold">{stationPrompt.label}</div>
              </div>
              <button
                onClick={stationPrompt.onAction}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold uppercase tracking-wider"
              >
                {stationPrompt.actionLabel}
              </button>
            </div>
          )}
          {activeMissionLabel && (
            <div className="pointer-events-auto bg-amber-950/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-amber-500/40 text-xs max-w-xs text-amber-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Active Contract</div>
              <div className="font-semibold">{activeMissionLabel}</div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 bg-zinc-950/85 backdrop-blur-md px-4 py-2.5 rounded-xl border border-zinc-800">
            <div className="text-emerald-400 font-black text-xl tabular-nums">
              ${car.cash.toLocaleString()}
            </div>
            {cashPopup && (
              <div
                key={cashPopup.id}
                className={`px-2.5 py-0.5 rounded-lg border text-xs font-black uppercase tracking-wide ${
                  cashPopup.tone === 'bad'
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                    : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                }`}
              >
                {cashPopup.label} {cashPopup.amount > 0 ? `+$${cashPopup.amount}` : ''}
              </div>
            )}
            <div className="h-4 w-px bg-zinc-800" />
            <div className="flex items-center gap-1 text-sm">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={star <= car.wantedLevel ? 'text-rose-500 animate-pulse' : 'text-zinc-700'}
                >
                  ★
                </span>
              ))}
              {car.wantedLevel > 0 && (
                <span className="ml-1.5 text-[11px] font-bold uppercase text-rose-400">
                  {car.wantedLevel >= 4 ? 'ROADBLOCKS! ' : 'Escaping '}({Math.ceil(car.heatTimer)}s)
                </span>
              )}
            </div>
            <div className="h-4 w-px bg-zinc-800 hidden sm:block" />
            <div className="hidden sm:flex items-center gap-3 text-[11px] text-zinc-300 font-semibold">
              <span>Best Drift: <strong className="text-fuchsia-300">{records.bestDriftScore.toLocaleString()}</strong></span>
              <span>Best Race: <strong className="text-cyan-300">{records.fastestRaceSec !== null ? `${records.fastestRaceSec.toFixed(1)}s` : '--'}</strong></span>
            </div>
          </div>

          {race.active ? (
            <div className="bg-fuchsia-600/25 border border-fuchsia-400/60 backdrop-blur-md px-4 py-2 rounded-xl text-xs flex items-center justify-between gap-4">
              <div>
                <span className="text-fuchsia-300 font-black uppercase">{activeTrack.name}</span> • Gate{' '}
                <span className="font-black text-white">
                  {race.gateIndex + 1}/{activeTrack.gates.length}
                </span>{' '}
                • <span className="text-zinc-200 font-bold">{race.elapsedSec.toFixed(1)}s</span> • Prize{' '}
                <span className="text-emerald-300 font-black">${race.prize}</span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded font-black uppercase ${
                  playerBehind ? 'bg-rose-600 text-white' : 'bg-emerald-500 text-black'
                }`}
              >
                {playerBehind ? '2ND PLACE' : '1ST PLACE'}
              </span>
            </div>
          ) : nearRaceStart ? (
            <div className="pointer-events-auto bg-fuchsia-600/30 border border-fuchsia-400 backdrop-blur-md px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-3 animate-pulse">
              <div>
                <span className="font-black uppercase text-fuchsia-200">1v1 Street Race Ready!</span>{' '}
                Wager $300 to win <span className="font-black text-emerald-300">$900</span>
              </div>
              <button
                onClick={onStartRace}
                className="px-3 py-1 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-black font-black uppercase"
              >
                Race [F]
              </button>
            </div>
          ) : (
            <div className="bg-amber-500/15 border border-amber-500/40 backdrop-blur-md px-4 py-2 rounded-xl text-xs">
              <span className="text-amber-300 font-bold uppercase">Job:</span> {checkpoint.label} •{' '}
              <span className="font-bold text-white">{distToJob}m</span> (+${checkpoint.reward} / +${checkpoint.speedBonus} fast)
            </div>
          )}

          {(car.comboPoints > 0 || car.isDrifting || car.isAirborne) && (
            <div className="bg-zinc-950/90 border border-fuchsia-500/50 backdrop-blur-md px-4 py-2 rounded-xl max-w-xs shadow-lg">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider">
                <span className="text-fuchsia-300">
                  {car.isAirborne ? 'BIG AIR STUNT' : car.isDrifting ? 'DRIFT CHAIN' : 'COMBO BANKING'}
                </span>
                <span className="px-2 py-0.5 rounded bg-fuchsia-600 text-white">
                  x{Math.max(1, car.comboCount)}
                </span>
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-black text-white tabular-nums">
                  ${(car.comboPoints + Math.floor(car.driftScore / 7)) * Math.max(1, car.comboCount)}
                </span>
                <span className="text-[10px] text-zinc-400 uppercase font-bold">
                  Don&apos;t Crash!
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400 transition-all duration-75"
                  style={{ width: `${Math.min(100, (car.comboTimer / 4.6) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="hidden sm:block bg-zinc-900/80 backdrop-blur-md px-4 py-2 rounded-xl border border-zinc-800 text-xs text-zinc-300 space-y-1">
          <div><span className="text-white font-bold">WASD / Arrows</span> Drive • <span className="text-white font-bold">G</span> Garage • <span className="text-white font-bold">F</span> 1v1 Race</div>
          <div><span className="text-white font-bold">Space</span> Drift • <span className="text-white font-bold">Shift</span> Nitro • <span className="text-white font-bold">M</span> Radio • <span className="text-white font-bold">R</span> Respawn</div>
          <div><span className="text-white font-bold">T</span> Sky • <span className="text-white font-bold">C</span> Cam • <span className="text-white font-bold">Q / E</span> Blinkers • <span className="text-white font-bold">H</span> Horn</div>
        </div>
      </div>

      <div className="pointer-events-auto flex items-center justify-between md:hidden my-2 z-10">
        <div className="flex gap-2">
          <button {...bindPad('left')} className="w-14 h-14 rounded-2xl bg-zinc-900/85 border border-zinc-700 font-black text-lg active:bg-zinc-700">
            ◀
          </button>
          <button {...bindPad('right')} className="w-14 h-14 rounded-2xl bg-zinc-900/85 border border-zinc-700 font-black text-lg active:bg-zinc-700">
            ▶
          </button>
        </div>
        <div className="flex gap-2">
          <button {...bindPad('handbrake')} className="px-3 h-14 rounded-2xl bg-amber-500/80 text-black font-black text-xs uppercase">
            Drift
          </button>
          <button {...bindPad('nitro')} className="px-3 h-14 rounded-2xl bg-sky-500/80 text-black font-black text-xs uppercase">
            Nitro
          </button>
          <button {...bindPad('backward')} className="w-12 h-14 rounded-2xl bg-rose-600/85 font-black text-xs uppercase">
            Rev
          </button>
          <button {...bindPad('forward')} className="w-14 h-14 rounded-2xl bg-emerald-600/90 font-black text-xs uppercase">
            Gas
          </button>
        </div>
      </div>

      <div className="flex items-end justify-between z-10">
        <div className="relative w-36 h-36 md:w-40 md:h-40 rounded-2xl bg-zinc-950/90 border border-zinc-800 overflow-hidden shadow-2xl">
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-2 bg-zinc-800" />
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-2 bg-zinc-800" />

          <div
            className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${toMapPct(28)}%`, top: `${toMapPct(-28)}%` }}
          />
          <div
            className="absolute w-2.5 h-2.5 rounded-full bg-blue-400 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${toMapPct(-28)}%`, top: `${toMapPct(-28)}%` }}
          />

                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
            <polyline
              fill="none"
              stroke={race.active ? '#22d3ee' : '#e879f9'}
              strokeWidth="1.6"
              strokeDasharray={race.active ? 'none' : '3 2'}
              strokeOpacity="0.65"
              points={radarRoutePoints}
            />
            {activeTrack.gates.map((g, idx) => (
              <circle
                key={idx}
                cx={toMapPct(g[0])}
                cy={toMapPct(g[1])}
                r={race.active && idx === race.gateIndex ? 2.1 : 1.2}
                fill={race.active && idx < race.gateIndex ? '#3f3f46' : '#22d3ee'}
                fillOpacity="0.8"
              />
            ))}
          </svg>
          {!race.active ? (
            <div
              className="absolute w-2.5 h-2.5 rounded-full bg-fuchsia-400 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${toMapPct(activeTrack.start.x)}%`, top: `${toMapPct(activeTrack.start.z)}%` }}
            />
          ) : (
            <>
              {activeGate && (
                <div
                  className="absolute w-3 h-3 rounded-full bg-cyan-400 animate-ping -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${toMapPct(activeGate[0])}%`, top: `${toMapPct(activeGate[1])}%` }}
                />
              )}
              <div
                className="absolute w-2.5 h-2.5 rounded-full bg-fuchsia-500 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${toMapPct(race.rivalX)}%`, top: `${toMapPct(race.rivalZ)}%` }}
              />
            </>
          )}

          <div
            className="absolute w-2.5 h-2.5 rounded-full bg-yellow-300 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${toMapPct(checkpoint.x)}%`, top: `${toMapPct(checkpoint.z)}%` }}
          />

          {car.wantedLevel >= 4 &&
            POLICE_ROADBLOCKS.map((rb, idx) => (
              <div
                key={idx}
                className="absolute w-2 h-2 rotate-45 bg-amber-400 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${toMapPct(rb.x)}%`, top: `${toMapPct(rb.z)}%` }}
              />
            ))}

          {car.wantedLevel > 0 &&
            policeFleet
              .filter((p) => p.active)
              .map((cop) => (
                <div
                  key={cop.id}
                  className="absolute w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${toMapPct(cop.x)}%`, top: `${toMapPct(cop.z)}%` }}
                />
              ))}
          <div
            className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${toMapPct(car.position[0])}%`,
              top: `${toMapPct(car.position[2])}%`,
              transform: `translate(-50%, -50%) rotate(${-car.rotation}rad)`,
            }}
          >
            <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[10px] border-b-white" />
          </div>
          <div className="absolute bottom-1.5 left-2 text-[9px] font-bold uppercase tracking-wider text-zinc-500">
            GPS Radar
          </div>
        </div>

        <div className="bg-zinc-950/85 backdrop-blur-md border border-zinc-800 rounded-2xl p-4 md:p-5 w-64 md:w-72 shadow-2xl">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-4xl md:text-5xl font-black tracking-tight tabular-nums">{kmh}</span>
              <span className="text-xs text-zinc-400 ml-1.5 font-bold">KM/H</span>
            </div>
            <div className="text-xl md:text-2xl font-black text-rose-500 bg-zinc-900 px-3 py-1 rounded-lg border border-zinc-800">
              {gearLabel}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex justify-between text-[10px] text-zinc-400 uppercase font-bold mb-1">
              <span>RPM</span>
              <span>{car.rpm}</span>
            </div>
            <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-all duration-75"
                style={{ width: `${Math.min(100, (car.rpm / 7500) * 100)}%` }}
              />
            </div>
          </div>

          <div className="mt-3">
            <div className="flex justify-between text-[10px] text-zinc-400 uppercase font-bold mb-1">
              <span>Fuel (Green Pad)</span>
              <span>{Math.round(car.fuel)}%</span>
            </div>
            <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all ${car.fuel < 20 ? 'bg-rose-500' : 'bg-emerald-400'}`}
                style={{ width: `${car.fuel}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}















