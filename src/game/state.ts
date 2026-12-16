/** Save persistence — localStorage with a Node guard so tests can import anything. */

import {
  migrateSave,
  newSave,
  SAVE_V,
  type SaveData,
} from "../engine/progress";
import { entityKey, parseLevel } from "../engine/tilemap";
import { ALL_LEVELS } from "./worlds/registry";

const KEY = "push-to-start.save.v1";

export function loadSave(): SaveData {
  if (typeof window === "undefined") return newSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return newSave();
    return migrateSave(upgradeIndexedSave(JSON.parse(raw)));
  } catch {
    return newSave();
  }
}

/**
 * Pre-v6 saves stored coins/gates as entity placement indexes, which shift
 * whenever a map is edited (the district expansion renumbered Main Street and
 * stale indexes started hiding NPCs). Convert each index to the "tx,ty" key of
 * the entity now at that index in the CURRENT map — but only when that entity
 * is of the expected kind. Unmatched or misattributed indexes are dropped: a
 * coin respawning once beats a vanished Recruiter Bot.
 */
export function upgradeIndexedSave(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = raw as Record<string, unknown> & { v?: number };
  if (typeof r.v === "number" && r.v >= 6) return raw;
  return {
    ...r,
    coinsTaken: indexesToCoords(r.coinsTaken, "coin"),
    clearedGates: indexesToCoords(r.clearedGates, "encounter"),
  };
}

function indexesToCoords(
  m: unknown,
  kind: "coin" | "encounter",
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!m || typeof m !== "object") return out;
  for (const [levelId, entries] of Object.entries(m)) {
    const data = ALL_LEVELS[levelId];
    if (!data || !Array.isArray(entries)) continue;
    const entities = parseLevel(data).entities;
    const coords = entries
      .map((i) =>
        typeof i === "number" && entities[i]?.spec.kind === kind
          ? entityKey(entities[i])
          : null,
      )
      .filter((k): k is string => k !== null);
    if (coords.length) out[levelId] = coords;
  }
  return out;
}

export function persistSave(save: SaveData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...save, v: SAVE_V }));
  } catch {
    // storage denied or full — keep playing on the in-memory save rather
    // than letting a persistence error kill the frame loop
  }
}

export function wipeSave(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}
