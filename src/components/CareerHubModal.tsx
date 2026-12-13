import { RACE_TRACKS } from '../systems/vehiclePhysics';
import { useState } from 'react';
import type { CareerState, PlayerRecords, RivalRecordEntry } from '../types/game';
import { CAREER_RANKS, computeLevelFromXp, STORY_MILESTONES } from '../systems/careerProgression';
import { RIVAL_DRIVERS, isRivalUnlocked } from '../systems/rivalSystem';
import {
  MISSION_CATALOG,
  type MissionCategory,
  type MissionProgressEntry,
  getLeaderboardSummary,
} from '../systems/missionSystem';
import {
  buildDatedChallenges,
  DRIFT_ZONES,
  evaluateAchievements,
} from '../systems/championshipAndChallenges';
import { computeRefuelCost, computeRepairCost } from '../systems/worldSystems';
import type { WeatherType } from '../systems/weatherSystem';

interface Props {
  career: CareerState;
  records: PlayerRecords;
  rivalRecords: Record<string, RivalRecordEntry>;
  missions: Record<string, MissionProgressEntry>;
  activeMissionId: string | null;
  claimedChallengeIds: string[];
  cash: number;
  fuel: number;
  condition: number;
  ownedCarsCount: number;
  weather: WeatherType;
  selectedTrackId?: string;
  trackBestTimes?: Record<string, number>;
  onSelectTrack?: (trackId: string) => void;
  nearGasStation: boolean;
  nearDealershipGarage: boolean;
  onClose: () => void;
  onActivateMission: (missionId: string) => void;
  onStartRivalChallenge: (rivalId: string) => void;
  onClaimChallenge: (challengeId: string, cashReward: number, xpReward: number, repReward: number) => void;
  onRefuel: () => void;
  onRepair: () => void;
  onOpenGarage: () => void;
  onCycleWeather: () => void;
}

type TabKey = 'career' | 'missions' | 'rivals' | 'events' | 'challenges';

export function CareerHubModal({
  career,
  records,
  rivalRecords,
  missions,
  activeMissionId,
  claimedChallengeIds,
  cash,
  fuel,
  condition,
  ownedCarsCount,
  weather,
  selectedTrackId = 'downtown_sprint',
  trackBestTimes = {},
  onSelectTrack,
  nearGasStation,
  nearDealershipGarage,
  onClose,
  onActivateMission,
  onStartRivalChallenge,
  onClaimChallenge,
  onRefuel,
  onRepair,
  onOpenGarage,
  onCycleWeather,
}: Props) {
  const [tab, setTab] = useState<TabKey>('career');
  const [selectedCategory, setSelectedCategory] = useState<'All' | MissionCategory>('All');

  const currentRank = CAREER_RANKS[career.rankIndex] ?? CAREER_RANKS[0];
  const nextRank = CAREER_RANKS[career.rankIndex + 1] ?? null;
  const levelInfo = computeLevelFromXp(career.xp);
  const challenges = buildDatedChallenges('2026-12-12');
  const achievements = evaluateAchievements(career, records, ownedCarsCount);
  const leaderboard = getLeaderboardSummary(career, records);

  const repairCost = computeRepairCost(condition);
  const refuelCost = computeRefuelCost(fuel);

  const filteredMissions =
    selectedCategory === 'All'
      ? MISSION_CATALOG
      : MISSION_CATALOG.filter((m) => m.category === selectedCategory);

  const getMetricValue = (metric: string): number => {
    switch (metric) {
      case 'missionsCompleted':
        return career.stats.missionsCompleted;
      case 'racesWon':
        return career.stats.racesWon;
      case 'combosBanked':
        return career.stats.combosBanked;
      case 'roadblocksSmashed':
        return career.stats.roadblocksSmashed;
      case 'careerEarnings':
        return career.stats.careerEarnings;
      default:
        return 0;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 md:p-6">
      <div className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950/95 text-white p-4 md:p-6 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold">
              Rise Through The Streets • Career Hub
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight mt-0.5">
              Rank {currentRank.rank}: {currentRank.title}{' '}
              <span className="ml-2 text-xs font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                {currentRank.badge}
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-mono text-sm font-bold">
              ${cash.toLocaleString()}
            </span>
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>

        {/* Quick World Service & Condition Strip */}
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between">
            <div>
              <div className="text-zinc-400">Fuel Level</div>
              <div className="font-mono font-bold text-amber-300">{Math.round(fuel)}%</div>
            </div>
            <button
              onClick={onRefuel}
              disabled={refuelCost === 0 || cash < refuelCost}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 text-emerald-300 font-semibold border border-emerald-400/30"
            >
              {refuelCost === 0 ? 'Full' : `Refuel $${refuelCost}`}
            </button>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between">
            <div>
              <div className="text-zinc-400">Condition</div>
              <div className="font-mono font-bold text-cyan-300">{Math.round(condition)}%</div>
            </div>
            <button
              onClick={onRepair}
              disabled={repairCost === 0 || cash < repairCost}
              className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 text-sky-300 font-semibold border border-sky-400/30"
            >
              {repairCost === 0 ? 'Mint' : `Repair $${repairCost}`}
            </button>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between">
            <div>
              <div className="text-zinc-400">Weather</div>
              <div className="font-semibold text-indigo-300">{weather}</div>
            </div>
            <button
              onClick={onCycleWeather}
              className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 font-semibold border border-indigo-400/30"
            >
              Shift
            </button>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between">
            <div>
              <div className="text-zinc-400">
                {nearGasStation ? 'At Gas Pump' : nearDealershipGarage ? 'At Dealer/Shop' : 'Tuning & Cars'}
              </div>
              <div className="font-semibold text-fuchsia-300">
                {nearGasStation ? 'Pump Ready' : nearDealershipGarage ? 'Bay Ready' : `${ownedCarsCount}/4 Cars`}
              </div>
            </div>
            <button
              onClick={onOpenGarage}
              className="px-2.5 py-1 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 text-fuchsia-200 font-semibold border border-fuchsia-400/30"
            >
              Garage
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
          {(
            [
              ['career', 'Career & Ranks'],
              ['missions', 'Mission Board'],
              ['rivals', 'Rivals & Story'],
              ['events', 'Championships'],
              ['challenges', 'Challenges & Awards'],
            ] as [TabKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs md:text-sm font-bold transition ${
                tab === key
                  ? 'bg-amber-400 text-black'
                  : 'bg-white/5 text-zinc-300 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: CAREER DASHBOARD & 10 RANKS */}
        {tab === 'career' && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-xs text-zinc-400">Player Level</div>
                <div className="text-2xl font-black text-amber-400">Lv. {levelInfo.level}</div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-xs text-zinc-400">Reputation (REP)</div>
                <div className="text-2xl font-black text-cyan-300">{career.rep}</div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  {nextRank ? `Next Rank: ${nextRank.minRep} REP` : 'Max Rank Reached'}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-xs text-zinc-400">Missions & Wins</div>
                <div className="text-2xl font-black text-emerald-300">
                  {career.stats.missionsCompleted} / {career.stats.racesWon}W
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  Rivals Beaten: {career.stats.rivalsDefeated}
                </div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <div className="text-xs text-zinc-400">Best Drift / Race</div>
                <div className="text-lg font-black text-fuchsia-300">
                  {Math.round(records.bestDriftScore)} pts
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  Fastest Race: {records.fastestRaceSec !== null ? `${records.fastestRaceSec.toFixed(1)}s` : '—'}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>Level {levelInfo.level} Progress</span>
                <span>{levelInfo.progressPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
              {nextRank && (
                <div className="mt-2 text-xs text-zinc-300">
                  Next Rank ({nextRank.rank}. {nextRank.title}): Requires{' '}
                  <span className="font-mono text-amber-300">{nextRank.minXp} XP</span> &{' '}
                  <span className="font-mono text-cyan-300">{nextRank.minRep} REP</span> — Bonus{' '}
                  <span className="text-emerald-300 font-semibold">${nextRank.cashReward}</span> •{' '}
                  {nextRank.unlocksLabel}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 mb-2">
                10 Career Ranks Ladder
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {CAREER_RANKS.map((r, idx) => {
                  const unlocked = idx <= career.rankIndex;
                  const isCurrent = idx === career.rankIndex;
                  return (
                    <div
                      key={r.rank}
                      className={`rounded-xl p-3 border text-xs flex items-center justify-between ${
                        isCurrent
                          ? 'bg-amber-500/15 border-amber-400/50'
                          : unlocked
                          ? 'bg-white/5 border-white/15'
                          : 'bg-zinc-900/50 border-white/5 opacity-60'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-sm">
                          {r.rank}. {r.title}{' '}
                          <span className="font-mono text-[10px] text-zinc-400">[{r.badge}]</span>
                        </div>
                        <div className="text-zinc-400 mt-0.5">{r.unlocksLabel}</div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-amber-300">{r.minXp} XP</div>
                        <div className="text-cyan-300">{r.minRep} REP</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FULL MISSION SYSTEM */}
        {tab === 'missions' && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'All',
                  'Street Racing',
                  'Drifting',
                  'Deliveries',
                  'Stunts',
                  'Police Challenges',
                  'Special Contracts',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    selectedCategory === cat
                      ? 'bg-cyan-400 text-black'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredMissions.map((m) => {
                const entry = missions[m.id] ?? {
                  status: career.rankIndex + 1 >= m.requiredRank ? 'Available' : 'Locked',
                  current: 0,
                  elapsedSec: 0,
                  bestMedal: null,
                  rewardClaimed: false,
                };
                const isActive = activeMissionId === m.id && entry.status === 'Active';
                const pct = Math.min(100, Math.round((entry.current / m.objective.target) * 100));

                return (
                  <div
                    key={m.id}
                    className="rounded-xl bg-white/5 border border-white/10 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm">{m.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-cyan-200">
                          {m.category}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                          {m.difficulty} • Rank {m.requiredRank}+
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-200">
                          {isActive ? 'Active' : entry.status}
                        </span>
                        {entry.bestMedal && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300">
                            {entry.bestMedal}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400">{m.description}</p>
                      <div className="text-[11px] text-zinc-300 font-mono">
                        {m.objective.label}: {entry.current}/{m.objective.target} ({pct}%) • Reward: +${m.cashReward} • +{m.xpReward} XP • +{m.repReward} REP
                      </div>
                    </div>

                    <div className="shrink-0">
                      <button
                        disabled={entry.status === 'Locked'}
                        onClick={() => onActivateMission(m.id)}
                        className="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-400 text-black hover:bg-emerald-300 disabled:opacity-40 transition"
                      >
                        {isActive ? 'Tracking' : entry.status === 'Completed' ? 'Replay Contract' : 'Start Mission'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: RIVALS & CAREER STORYLINE */}
        {tab === 'rivals' && (
          <div className="mt-4 space-y-4">
            <div className="space-y-2.5">
              {RIVAL_DRIVERS.map((r, idx) => {
                const unlocked = isRivalUnlocked(r, career.rep, rivalRecords, idx);
                const rec = rivalRecords[r.id] ?? { wins: 0, losses: 0, bestTimeSec: null };
                return (
                  <div
                    key={r.id}
                    className={`rounded-xl border p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                      unlocked ? 'bg-white/5 border-white/15' : 'bg-zinc-900/50 border-white/5 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm">{r.name}</span>
                        <span className="text-xs text-fuchsia-300">[{r.crew}]</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                          {r.vehicleName} • Skill {r.skillLevel}/10 • {r.personality}
                        </span>
                      </div>
                      <p className="text-xs italic text-zinc-300 mt-1">“{r.introLine}”</p>
                      <div className="text-[11px] font-mono text-zinc-400 mt-1">
                        Req: {r.repRequired} REP • Record: {rec.wins}W-{rec.losses}L
                        {rec.bestTimeSec !== null ? ` • Best: ${rec.bestTimeSec.toFixed(1)}s` : ''} • Payout: ${r.cashReward} / +{r.repReward} REP
                      </div>
                    </div>
                    <button
                      disabled={!unlocked}
                      onClick={() => onStartRivalChallenge(r.id)}
                      className="px-3.5 py-2 rounded-lg text-xs font-bold bg-fuchsia-400 text-black hover:bg-fuchsia-300 disabled:opacity-40 shrink-0"
                    >
                      {unlocked ? 'Challenge Rival' : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Career Storyline Milestones
              </h3>
              {STORY_MILESTONES.map((st) => {
                const done = career.completedStoryIds.includes(st.id);
                return (
                  <div key={st.id} className="border-t border-white/10 pt-2 first:border-0 first:pt-0">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>
                        {st.chapter}: {st.title}
                      </span>
                      <span className={done ? 'text-emerald-400' : 'text-zinc-400'}>
                        {done ? 'Unlocked' : `Rank ${st.requiredRank} / ${st.requiredRep} REP`}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{st.dialogue}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: DRIFT CHAMPIONSHIPS & DRAG / LEADERBOARD */}
        {tab === 'events' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Circuit Select & Records</div>
                  <div className="text-xs text-zinc-400">Choose active street race layout & compare lap times</div>
                </div>
                <button
                  onClick={() => {
                    const summary = `Car Simulator Career • Rank ${career.rankIndex + 1} • Best Drift ${records.bestDriftScore.toLocaleString()} • Best Sprint ${records.fastestRaceSec ?? '--'}s`;
                    navigator.clipboard?.writeText(summary);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-amber-300"
                >
                  Copy Leaderboard Card
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {RACE_TRACKS.map((t) => {
                  const active = selectedTrackId === t.id;
                  const best = trackBestTimes[t.id];
                  return (
                    <button
                      key={t.id}
                      onClick={() => onSelectTrack?.(t.id)}
                      className={`text-left p-3 rounded-lg border transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{t.name}</span>
                        <span className="text-emerald-400">${t.prize}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-400">
                        {t.difficulty} • {t.gates.length} Gates • Best: {typeof best === 'number' ? `${best}s` : '--'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <h3 className="text-sm font-bold text-amber-300 mb-2">Drift Championship Zones</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {DRIFT_ZONES.map((dz) => (
                  <div key={dz.id} className="rounded-xl bg-black/40 border border-white/10 p-3 text-xs">
                    <div className="font-bold text-sm">{dz.name}</div>
                    <div className="text-zinc-400">{dz.district}</div>
                    <div className="mt-2 font-mono text-cyan-300">Target: {dz.targetScore} pts</div>
                    <div className="font-mono text-emerald-300">
                      Reward: ${dz.cashReward} • +{dz.xpReward} XP • +{dz.repReward} REP
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <h3 className="text-sm font-bold text-cyan-300 mb-2">
                Quarter-Mile Drag Strip & Personal Leaderboard
              </h3>
              <p className="text-xs text-zinc-400 mb-3">
                Launch along the avenue drag strip and watch your reaction time, quarter-mile pace, and drift/race personal bests below.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {leaderboard.map((item) => (
                  <div key={item.label} className="rounded-lg bg-black/40 border border-white/10 p-2.5">
                    <div className="text-[11px] text-zinc-400">{item.label}</div>
                    <div className="text-sm font-mono font-bold text-white mt-0.5">{item.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: DAILY/WEEKLY CHALLENGES & ACHIEVEMENTS */}
        {tab === 'challenges' && (
          <div className="mt-4 space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Daily & Weekly Challenges (2026-12-12)
              </h3>
              {challenges.map((ch) => {
                const current = getMetricValue(ch.metric);
                const claimed = claimedChallengeIds.includes(ch.id);
                const ready = !claimed && current >= ch.target;
                return (
                  <div
                    key={ch.id}
                    className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-sm">
                        <span className="mr-2 px-2 py-0.5 rounded bg-white/10 text-[11px]">{ch.cadence}</span>
                        {ch.title}
                      </div>
                      <div className="font-mono text-zinc-400 mt-0.5">
                        Progress: {Math.min(current, ch.target)}/{ch.target} • Reward: ${ch.cashReward} / +{ch.xpReward} XP / +{ch.repReward} REP
                      </div>
                    </div>
                    <button
                      disabled={!ready}
                      onClick={() => onClaimChallenge(ch.id, ch.cashReward, ch.xpReward, ch.repReward)}
                      className="px-3 py-1.5 rounded-lg font-bold bg-amber-400 text-black disabled:opacity-40"
                    >
                      {claimed ? 'Claimed' : ready ? 'Claim' : 'In Progress'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">
                Achievements & Badges ({achievements.filter((a) => a.unlocked).length}/{achievements.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {achievements.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-xl border p-3 text-xs ${
                      a.unlocked
                        ? 'bg-emerald-500/10 border-emerald-400/30'
                        : 'bg-white/5 border-white/10 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{a.title}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/40">
                        {a.badge}
                      </span>
                    </div>
                    <p className="text-zinc-400 mt-1">{a.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



