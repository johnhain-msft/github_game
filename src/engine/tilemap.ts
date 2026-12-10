/** ASCII tile maps: parsing, tile semantics, entity extraction. 1 char = 1 tile (16px). */

import type { EntitySpec, LevelData, Vec } from "./types";

export const TILE = 16;

export type TileKind = "empty" | "solid" | "oneway" | "hazard";

export interface PlacedEntity {
  spec: EntitySpec;
  /** tile coords */
  tx: number;
  ty: number;
  /** unique per level: index in placement order */
  index: number;
}

export interface ParsedLevel {
  data: LevelData;
  width: number;
  height: number;
  tiles: TileKind[][];
  entities: PlacedEntity[];
  spawn: Vec; // pixel coords
}

const BASE_TILES: Record<string, TileKind> = {
  "#": "solid",
  "=": "oneway",
  "^": "hazard",
  ".": "empty",
  " ": "empty",
};

export function parseLevel(data: LevelData): ParsedLevel {
  const height = data.map.length;
  const width = Math.max(...data.map.map((r) => r.length));
  const tiles: TileKind[][] = [];
  const entities: PlacedEntity[] = [];
  let spawn: Vec | null = null;
  let index = 0;

  for (let ty = 0; ty < height; ty++) {
    const row: TileKind[] = [];
    const line = data.map[ty];
    for (let tx = 0; tx < width; tx++) {
      const ch = tx < line.length ? line[tx] : " ";
      const base = BASE_TILES[ch];
      if (base !== undefined) {
        row.push(base);
        continue;
      }
      const spec = data.legend[ch];
      if (!spec)
        throw new Error(
          `level ${data.id}: unknown map char '${ch}' at ${tx},${ty}`,
        );
      row.push("empty");
      if (spec.kind === "spawn") {
        spawn = { x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 1 };
      } else {
        entities.push({ spec, tx, ty, index: index++ });
      }
    }
    tiles.push(row);
  }
  if (!spawn) throw new Error(`level ${data.id}: no spawn char`);
  return { data, width, height, tiles, entities, spawn };
}

export function tileAt(lvl: ParsedLevel, tx: number, ty: number): TileKind {
  if (tx < 0 || tx >= lvl.width) return "solid"; // level edges are walls
  if (ty < 0) return "empty";
  if (ty >= lvl.height) return "hazard"; // falling off the map hurts + respawns
  return lvl.tiles[ty][tx];
}

export function isSolid(k: TileKind): boolean {
  return k === "solid";
}
