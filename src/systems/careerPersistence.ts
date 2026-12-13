import type { CareerState, PlayerRecords, RivalRecordEntry } from '../types/game';
import { INITIAL_CAREER_STATE, resolveRankIndex, computeLevelFromXp } from './careerProgression';
import { createInitialRivalRecords } from './rivalSystem';

export const CAREER_SAVE_V2_KEY = 'car_simulator_career_v2';
const LEGACY_SAVE_KEY = 'car_simulator_save_v1';
const LEGACY_RECORDS_KEY = 'car_simulator_records_v1';

export interface PersistedCareerBundle {
  version: 2;
  career: CareerState;
  rivalRecords: Record<string, RivalRecordEntry>;
}

function readLegacyRecords(): PlayerRecords {
  try {
    const raw = localStorage.getItem(LEGACY_RECORDS_KEY);
    if (!raw) return { bestDriftScore: 0, fastestRaceSec: null, peakCash: 1000 };
    const parsed = JSON.parse(raw);
    return {
      bestDriftScore: typeof parsed.bestDriftScore === 'number' ? parsed.bestDriftScore : 0,
      fastestRaceSec: typeof parsed.fastestRaceSec === 'number' ? parsed.fastestRaceSec : null,
      peakCash: typeof parsed.peakCash === 'number' ? parsed.peakCash : 1000,
    };
  } catch {
    return { bestDriftScore: 0, fastestRaceSec: null, peakCash: 1000 };
  }
}

function readLegacyCash(): number {
  try {
    const raw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return 1000;
    const parsed = JSON.parse(raw);
    return typeof parsed.cash === 'number' ? parsed.cash : 1000;
  } catch {
    return 1000;
  }
}

export function loadCareerBundle(): PersistedCareerBundle {
  const defaultRivals = createInitialRivalRecords();
  try {
    const raw = localStorage.getItem(CAREER_SAVE_V2_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const rawCareer = parsed?.career ?? {};
      const xp = typeof rawCareer.xp === 'number' && Number.isFinite(rawCareer.xp) ? Math.max(0, rawCareer.xp) : 0;
      const rep = typeof rawCareer.rep === 'number' && Number.isFinite(rawCareer.rep) ? Math.max(0, rawCareer.rep) : 0;
      const level = computeLevelFromXp(xp).level;
      const rankIndex = Math.max(
        typeof rawCareer.rankIndex === 'number' ? rawCareer.rankIndex : 0,
        resolveRankIndex(xp, rep)
      );

      const mergedRivals: Record<string, RivalRecordEntry> = { ...defaultRivals };
      if (parsed?.rivalRecords && typeof parsed.rivalRecords === 'object') {
        for (const key of Object.keys(defaultRivals)) {
          const entry = parsed.rivalRecords[key];
          if (entry && typeof entry === 'object') {
            mergedRivals[key] = {
              wins: typeof entry.wins === 'number' ? Math.max(0, entry.wins) : 0,
              losses: typeof entry.losses === 'number' ? Math.max(0, entry.losses) : 0,
              bestTimeSec:
                typeof entry.bestTimeSec === 'number' && Number.isFinite(entry.bestTimeSec)
                  ? entry.bestTimeSec
                  : null,
            };
          }
        }
      }

      const legacyRecs = readLegacyRecords();
      const legacyCash = readLegacyCash();
      const inferredEarnings = Math.max(0, Math.max(legacyCash, legacyRecs.peakCash) - 1000);

      const career: CareerState = {
        ...INITIAL_CAREER_STATE,
        xp,
        rep,
        level,
        rankIndex,
        claimedRankRewards: Array.isArray(rawCareer.claimedRankRewards)
          ? rawCareer.claimedRankRewards.filter((n: unknown): n is number => typeof n === 'number')
          : INITIAL_CAREER_STATE.claimedRankRewards,
        completedStoryIds: Array.isArray(rawCareer.completedStoryIds)
          ? rawCareer.completedStoryIds.filter((s: unknown): s is string => typeof s === 'string')
          : [],
        stats: {
          ...INITIAL_CAREER_STATE.stats,
          ...(rawCareer.stats || {}),
          careerEarnings:
            typeof rawCareer.stats?.careerEarnings === 'number'
              ? Math.max(rawCareer.stats.careerEarnings, inferredEarnings)
              : inferredEarnings,
        },
      };

      return { version: 2, career, rivalRecords: mergedRivals };
    }
  } catch {
    // Fall back safely to migrated legacy state
  }

  const legacyRecs = readLegacyRecords();
  const legacyCash = readLegacyCash();
  const migratedCareer: CareerState = {
    ...INITIAL_CAREER_STATE,
    stats: {
      ...INITIAL_CAREER_STATE.stats,
      careerEarnings: Math.max(0, Math.max(legacyCash, legacyRecs.peakCash) - 1000),
    },
  };

  return {
    version: 2,
    career: migratedCareer,
    rivalRecords: defaultRivals,
  };
}

export function saveCareerBundle(bundle: PersistedCareerBundle): void {
  try {
    localStorage.setItem(CAREER_SAVE_V2_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors
  }
}
