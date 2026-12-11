// The one persistence layer: live attempts from this browser, in localStorage. Browser-only (call from effects/handlers).
import type { Attempt } from "./types";

const KEY = "unmuddle:attempts";

export function loadAttempts(): Attempt[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveAttempt(a: Attempt) {
  localStorage.setItem(KEY, JSON.stringify([...loadAttempts(), a]));
}

export function clearAttempts() {
  localStorage.removeItem(KEY);
}

/** Calls cb with all attempts whenever another tab changes them (the 'storage' event never fires in the writing tab). Returns unsubscribe. */
export function onAttemptsChange(cb: (all: Attempt[]) => void) {
  const handler = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb(loadAttempts());
  };
  addEventListener("storage", handler);
  return () => removeEventListener("storage", handler);
}
