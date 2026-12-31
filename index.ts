import type { MathRootState, ClassLevel } from '../../types';

export const CURRENT_SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'mathroot_opensquare_state_v1';

/**
 * StorageAdapter interface designed so a cloud backend (e.g., Supabase)
 * can be plugged in later without rewriting UI components or learning engines.
 */
export interface StorageAdapter {
  readonly kind: 'localStorage' | 'memory' | 'supabase';
  load(): { state: MathRootState; warning: string | null };
  save(state: MathRootState): { ok: boolean; error?: string };
  clear(): void;
}

export function createDefaultState(): MathRootState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: {
      displayName: 'Student',
      selectedClass: 8,
      onboarded: false,
      joinedAt: Date.now(),
      dailyGoalMinutes: 20,
    },
    settings: {
      theme: 'light',
      soundEnabled: false,
      showWorkedExamplesByDefault: false,
      reducedMotion: false,
      autoAdvanceOnCorrect: false,
    },
    skillProgress: {},
    attemptHistory: [],
    diagnosticHistory: [],
    practiceHistory: [],
    activeDiagnostic: null,
    lastActiveChapterId: null,
    lastActiveSkillId: null,
    storageWarning: null,
  };
}

function isValidClassLevel(v: unknown): v is ClassLevel {
  return v === 6 || v === 7 || v === 8 || v === 9 || v === 10;
}

/**
 * Safely validates and migrates arbitrary parsed JSON into a compliant MathRootState.
 * Never throws on corrupted or partially missing fields.
 */
export function sanitizeAndMigrateState(raw: unknown): {
  state: MathRootState;
  migrated: boolean;
  recovered: boolean;
} {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { state: defaults, migrated: false, recovered: true };
  }

  const obj = raw as Record<string, unknown>;
  const rawVersion = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 0;
  const migrated = rawVersion !== CURRENT_SCHEMA_VERSION;

  const rawProfile =
    obj.profile && typeof obj.profile === 'object' ? (obj.profile as Record<string, unknown>) : {};
  const rawSettings =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};

  const state: MathRootState = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    profile: {
      displayName:
        typeof rawProfile.displayName === 'string' && rawProfile.displayName.trim()
          ? rawProfile.displayName.trim().slice(0, 48)
          : defaults.profile.displayName,
      selectedClass: isValidClassLevel(rawProfile.selectedClass)
        ? rawProfile.selectedClass
        : defaults.profile.selectedClass,
      onboarded: Boolean(rawProfile.onboarded),
      joinedAt: typeof rawProfile.joinedAt === 'number' ? rawProfile.joinedAt : defaults.profile.joinedAt,
      dailyGoalMinutes:
        typeof rawProfile.dailyGoalMinutes === 'number' &&
        rawProfile.dailyGoalMinutes >= 5 &&
        rawProfile.dailyGoalMinutes <= 180
          ? rawProfile.dailyGoalMinutes
          : defaults.profile.dailyGoalMinutes,
    },
    settings: {
      theme:
        rawSettings.theme === 'dark' || rawSettings.theme === 'light' || rawSettings.theme === 'system'
          ? rawSettings.theme
          : defaults.settings.theme,
      soundEnabled:
        typeof rawSettings.soundEnabled === 'boolean'
          ? rawSettings.soundEnabled
          : defaults.settings.soundEnabled,
      showWorkedExamplesByDefault:
        typeof rawSettings.showWorkedExamplesByDefault === 'boolean'
          ? rawSettings.showWorkedExamplesByDefault
          : defaults.settings.showWorkedExamplesByDefault,
      reducedMotion:
        typeof rawSettings.reducedMotion === 'boolean'
          ? rawSettings.reducedMotion
          : defaults.settings.reducedMotion,
      autoAdvanceOnCorrect:
        typeof rawSettings.autoAdvanceOnCorrect === 'boolean'
          ? rawSettings.autoAdvanceOnCorrect
          : defaults.settings.autoAdvanceOnCorrect,
    },
    skillProgress:
      obj.skillProgress && typeof obj.skillProgress === 'object' && !Array.isArray(obj.skillProgress)
        ? (obj.skillProgress as MathRootState['skillProgress'])
        : {},
    attemptHistory: Array.isArray(obj.attemptHistory)
      ? (obj.attemptHistory as MathRootState['attemptHistory']).slice(-500)
      : [],
    diagnosticHistory: Array.isArray(obj.diagnosticHistory)
      ? (obj.diagnosticHistory as MathRootState['diagnosticHistory']).slice(-100)
      : [],
    practiceHistory: Array.isArray(obj.practiceHistory)
      ? (obj.practiceHistory as MathRootState['practiceHistory']).slice(-100)
      : [],
    activeDiagnostic:
      obj.activeDiagnostic && typeof obj.activeDiagnostic === 'object'
        ? (obj.activeDiagnostic as MathRootState['activeDiagnostic'])
        : null,
    lastActiveChapterId:
      typeof obj.lastActiveChapterId === 'string' ? obj.lastActiveChapterId : null,
    lastActiveSkillId: typeof obj.lastActiveSkillId === 'string' ? obj.lastActiveSkillId : null,
    storageWarning: null,
  };

  return { state, migrated, recovered: false };
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'localStorage' as const;
  private key: string;

  constructor(key: string = STORAGE_KEY) {
    this.key = key;
  }

  load(): { state: MathRootState; warning: string | null } {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return { state: createDefaultState(), warning: null };
      }
      const raw = window.localStorage.getItem(this.key);
      if (!raw) {
        return { state: createDefaultState(), warning: null };
      }
      const parsed = JSON.parse(raw);
      const { state, recovered } = sanitizeAndMigrateState(parsed);
      if (recovered) {
        return {
          state,
          warning: 'Saved progress appeared corrupted and was safely reset to defaults.',
        };
      }
      return { state, warning: null };
    } catch {
      return {
        state: createDefaultState(),
        warning: 'Could not read previously saved browser data. Starting with a fresh session.',
      };
    }
  }

  save(state: MathRootState): { ok: boolean; error?: string } {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return { ok: false, error: 'Browser storage unavailable.' };
      }
      const payload = JSON.stringify({ ...state, storageWarning: null });
      window.localStorage.setItem(this.key, payload);
      return { ok: true };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to save progress to browser storage.';
      return { ok: false, error: msg };
    }
  }

  clear(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(this.key);
      }
    } catch {
      // Ignore storage removal errors in restricted browsing modes
    }
  }
}

export function exportStateAsJson(state: MathRootState): string {
  return JSON.stringify(
    {
      exportedBy: 'MathRoot by Open Square',
      exportedAt: new Date().toISOString(),
      data: { ...state, storageWarning: null },
    },
    null,
    2
  );
}

export function importStateFromJson(jsonText: string): {
  ok: boolean;
  state?: MathRootState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText);
    const candidate = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
    const { state, recovered } = sanitizeAndMigrateState(candidate);
    if (recovered) {
      return { ok: false, error: 'The selected file does not contain valid MathRoot backup data.' };
    }
    return { ok: true, state };
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please choose a valid MathRoot export.' };
  }
}

export const defaultStorageAdapter = new LocalStorageAdapter();
