/** Save persistence — localStorage with a Node guard so tests can import anything. */

import { migrateSave, newSave, type SaveData } from "../engine/progress";

const KEY = "push-to-start.save.v1";

export function loadSave(): SaveData {
  if (typeof window === "undefined") return newSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return newSave();
    return migrateSave(JSON.parse(raw));
  } catch {
    return newSave();
  }
}

export function persistSave(save: SaveData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(save));
}

export function wipeSave(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}
