import { UserData } from '../types/nesma';

const STORAGE_KEY = 'nesma_hayat_state_v2';
const THEME_KEY = 'nesma_hayat_theme_v1';
const SOURCE_DATA_URL = '/assets/aistudio/nesma_hayat_data_2026-10-31_d65162d7.json';

export async function loadInitialUserData(): Promise<{ data: UserData; isRestoredFromLocal: boolean }> {
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as UserData;
      if (parsed && parsed.user && Array.isArray(parsed.checkins) && Array.isArray(parsed.notes)) {
        return { data: parsed, isRestoredFromLocal: true };
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  const fresh = await fetchSourceUserData();
  saveUserData(fresh);
  return { data: fresh, isRestoredFromLocal: false };
}

export async function fetchSourceUserData(): Promise<UserData> {
  const res = await fetch(SOURCE_DATA_URL);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = (await res.json()) as UserData;
  return {
    ...json,
    innerSafetySummaries: json.innerSafetySummaries || [],
    scheduledRelaxation: json.scheduledRelaxation || [],
  };
}

export function saveUserData(data: UserData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Unable to persist data to localStorage:', err);
  }
}

export async function resetUserDataToSource(): Promise<UserData> {
  localStorage.removeItem(STORAGE_KEY);
  const fresh = await fetchSourceUserData();
  saveUserData(fresh);
  return fresh;
}

const ENTRY_FLOW_KEY = 'nesma_hayat_entry_completed_v1';

export function loadSavedTheme(): boolean {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function saveTheme(isDark: boolean): void {
  try {
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  } catch {
    // ignore storage errors
  }
}

export function loadEntryFlowCompleted(): boolean {
  try {
    return localStorage.getItem(ENTRY_FLOW_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveEntryFlowCompleted(completed: boolean): void {
  try {
    if (completed) {
      localStorage.setItem(ENTRY_FLOW_KEY, 'true');
    } else {
      localStorage.removeItem(ENTRY_FLOW_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

