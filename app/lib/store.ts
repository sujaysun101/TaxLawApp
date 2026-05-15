"use client";

export type Mode = "professional" | "study";

export interface StudyProgress {
  ruleId: string;
  seen: boolean;
  correct: boolean | null;
  lastSeen: number;
}

export interface AppState {
  mode: Mode;
  progress: Record<string, StudyProgress>;
}

const STORAGE_KEY = "filex_state";

export function loadState(): AppState {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return JSON.parse(raw);
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function defaultState(): AppState {
  return { mode: "professional", progress: {} };
}

export function markSeen(
  progress: Record<string, StudyProgress>,
  ruleId: string
): Record<string, StudyProgress> {
  return {
    ...progress,
    [ruleId]: {
      ruleId,
      seen: true,
      correct: progress[ruleId]?.correct ?? null,
      lastSeen: Date.now(),
    },
  };
}

export function markAnswer(
  progress: Record<string, StudyProgress>,
  ruleId: string,
  correct: boolean
): Record<string, StudyProgress> {
  return {
    ...progress,
    [ruleId]: {
      ruleId,
      seen: true,
      correct,
      lastSeen: Date.now(),
    },
  };
}
