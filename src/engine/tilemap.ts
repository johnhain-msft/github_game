/** ASCII tile maps: parsing, tile semantics, entity extraction. 1 char = 1 tile (16px). Top-down. */

import type { EntitySpec, LevelData, Vec } from "./types";

export const TILE = 16;

export type TileKind =
  | "floor"
  | "floor2" // decorated floor — walkable, renders with detail
  | "wall"
  | "window" // wall variant with a lit window
  | "crate"
  | "desk"
  | "plant"
  | "lamp"
  | "hazard";

/** everything that blocks movement */
export function isSolidTile(k: TileKind): boolean {
  return k !== "floor" && k !== "floor2" && k !== "hazard";
}

/** everything a path may walk on */
export function isWalkableTile(k: TileKind): boolean {
  return k === "floor" || k === "floor2";
}

export interface PlacedEntity {
  spec: EntitySpec;
  /** tile coords */
  tx: number;
  ty: number;
  /** unique per level: index in placement order */
  index: number;
}

/**
 * Stable save key for an entity: its tile position. Placement indexes shift
 * whenever a map is edited (adding a district renumbered every coin on the
 * street and hid NPCs behind stale "collected" indexes); coordinates survive.
 */
export function entityKey(e: { tx: number; ty: number }): string {
  return `${e.tx},${e.ty}`;
}

export interface ParsedLevel {
  data: LevelData;
  width: number;
  height: number;
  tiles: TileKind[][];
  entities: PlacedEntity[];
  spawn: Vec; // pixel coords (center of spawn tile)
}

const BASE_TILES: Record<string, TileKind> = {
  "#": "wall",
  "!": "window",
  "*": "crate",
  "=": "desk",
  "&": "plant",
  "|": "lamp",
  "^": "hazard",
  ",": "floor2",
  ".": "floor",
  " ": "floor",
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
      row.push("floor");
      if (spec.kind === "spawn") {
        spawn = { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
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
  if (tx < 0 || tx >= lvl.width || ty < 0 || ty >= lvl.height) return "wall"; // level edges are walls
  return lvl.tiles[ty][tx];
}
