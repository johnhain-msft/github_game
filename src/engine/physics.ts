/**
 * Top-down movement (Zelda-like). Fixed timestep, pure, deterministic: no DOM,
 * no clocks, RNG injected. Axis-separated collision against walls; uncleared
 * encounter gates are SOLID — a lesson literally blocks the corridor — and
 * trigger on bump, so no route skips them (provable: with gates closed the
 * exit must be unreachable).
 */

import { createRng, type Rng } from "./rng";
import {
  TILE,
  type ParsedLevel,
  isSolidTile,
  isWalkableTile,
  tileAt,
} from "./tilemap";
import type { Facing, InputSample, StepEvent, Vec } from "./types";

export const DT = 1 / 60;

const SPEED = 92; // px/s
const BOT_SPEED = 34;
const HURT_IFRAME_STEPS = 60;
const KNOCKBACK = 46;

export interface PlayerBody {
  pos: Vec; // center
  w: number;
  h: number;
  facing: Facing;
  iframes: number;
  /** walk-cycle phase accumulator (for the renderer) */
  walk: number;
  moving: boolean;
  /** power modifiers, set by the app from the save's powers */
  speedMul: number;
  magnet: boolean;
}

export interface Bot {
  id: string;
  bot: string;
  pos: Vec;
  dir: Vec;
  home: Vec;
  range: number;
  alive: boolean;
  turnCooldown: number;
}

export interface Sim {
  level: ParsedLevel;
  player: PlayerBody;
  bots: Bot[];
  /** entity indexes already consumed (coins) */
  used: Set<number>;
  /** encounter entity indexes already cleared (gate dissolves) */
  cleared: Set<number>;
  /** tile key "tx,ty" -> encounter entity index, for uncleared gates (solid) */
  gateTiles: Map<string, number>;
  checkpoint: Vec;
  time: number;
  exited: boolean;
  rng: Rng;
}

const DIRS: Vec[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export interface SimOpts {
  speedMul?: number;
  magnet?: boolean;
  /** coin entity indexes already collected in a previous visit — never respawn */
  takenCoins?: Iterable<number>;
}

export function createSim(
  level: ParsedLevel,
  cleared: Iterable<number> = [],
  seed = 7,
  opts: SimOpts = {},
): Sim {
  const rng = createRng(seed);
  const clearedSet = new Set(cleared);
  const gateTiles = new Map<string, number>();
  for (const e of level.entities)
    if (e.spec.kind === "encounter" && !clearedSet.has(e.index))
      gateTiles.set(`${e.tx},${e.ty}`, e.index);
  const bots: Bot[] = level.entities
    .filter((e) => e.spec.kind === "bot")
    .map((e, i) => ({
      id: `bot${e.index}`,
      bot: (e.spec as { bot: string }).bot,
      pos: { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE / 2 },
      dir: { ...DIRS[i % DIRS.length] },
      home: { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE / 2 },
      range: ((e.spec as { range?: number }).range ?? 3) * TILE,
      alive: true,
      turnCooldown: 0,
    }));
  return {
    level,
    player: {
      pos: { ...level.spawn },
      w: 10,
      h: 10,
      facing: "down",
      iframes: 0,
      walk: 0,
      moving: false,
      speedMul: opts.speedMul ?? 1,
      magnet: opts.magnet ?? false,
    },
    bots,
    used: new Set(opts.takenCoins ?? []),
    cleared: clearedSet,
    gateTiles,
    checkpoint: { ...level.spawn },
    time: 0,
    exited: false,
    rng,
  };
}

export function clearGate(sim: Sim, index: number): void {
  sim.cleared.add(index);
  for (const [k, v] of sim.gateTiles) if (v === index) sim.gateTiles.delete(k);
}

/** solid = any solid tile OR an uncleared encounter gate tile */
function solidAt(sim: Sim, tx: number, ty: number): boolean {
  if (isSolidTile(tileAt(sim.level, tx, ty))) return true;
  return sim.gateTiles.has(`${tx},${ty}`);
}

/** returns the gate index the rect overlaps while colliding, if any */
function rectVsSolid(
  sim: Sim,
  x: number,
  y: number,
  w: number,
  h: number,
): { hit: boolean; gate: number | null } {
  const x0 = Math.floor((x - w / 2) / TILE);
  const x1 = Math.floor((x + w / 2 - 0.01) / TILE);
  const y0 = Math.floor((y - h / 2) / TILE);
  const y1 = Math.floor((y + h / 2 - 0.01) / TILE);
  let hit = false;
  let gate: number | null = null;
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) {
      if (!solidAt(sim, tx, ty)) continue;
      hit = true;
      const g = sim.gateTiles.get(`${tx},${ty}`);
      if (g !== undefined) gate = g;
    }
  return { hit, gate };
}

function onHazard(sim: Sim, p: PlayerBody): boolean {
  const x0 = Math.floor((p.pos.x - p.w / 2) / TILE);
  const x1 = Math.floor((p.pos.x + p.w / 2 - 0.01) / TILE);
  const y0 = Math.floor((p.pos.y - p.h / 2) / TILE);
  const y1 = Math.floor((p.pos.y + p.h / 2 - 0.01) / TILE);
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      if (tileAt(sim.level, tx, ty) === "hazard") return true;
  return false;
}

function overlaps(
  a: Vec,
  aw: number,
  ah: number,
  b: Vec,
  bw: number,
  bh: number,
): boolean {
  return (
    Math.abs(a.x - b.x) < (aw + bw) / 2 && Math.abs(a.y - b.y) < (ah + bh) / 2
  );
}

/** Advance one fixed step. Mutates sim, returns events. */
export function step(sim: Sim, input: InputSample): StepEvent[] {
  const ev: StepEvent[] = [];
  const p = sim.player;
  sim.time += DT;
  if (sim.exited) return ev;

  // --- movement intent (normalized diagonals)
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (mx !== 0 && my !== 0) {
    mx *= 0.7071;
    my *= 0.7071;
  }
  p.moving = mx !== 0 || my !== 0;
  const speed = SPEED * p.speedMul;
  if (p.moving) {
    p.walk += DT * 10;
    if (Math.abs(mx) >= Math.abs(my)) p.facing = mx > 0 ? "right" : "left";
    else p.facing = my > 0 ? "down" : "up";
  }

  // --- move X then Y, gates included in solids; bumping a gate reports it
  let bumpedGate: number | null = null;
  if (mx !== 0) {
    p.pos.x += mx * speed * DT;
    const r = rectVsSolid(sim, p.pos.x, p.pos.y, p.w, p.h);
    if (r.hit) {
      const dir = Math.sign(mx);
      for (
        let i = 0;
        i < 64 && rectVsSolid(sim, p.pos.x, p.pos.y, p.w, p.h).hit;
        i++
      )
        p.pos.x -= dir * 0.5;
      if (r.gate !== null) bumpedGate = r.gate;
    }
  }
  if (my !== 0) {
    p.pos.y += my * speed * DT;
    const r = rectVsSolid(sim, p.pos.x, p.pos.y, p.w, p.h);
    if (r.hit) {
      const dir = Math.sign(my);
      for (
        let i = 0;
        i < 64 && rectVsSolid(sim, p.pos.x, p.pos.y, p.w, p.h).hit;
        i++
      )
        p.pos.y -= dir * 0.5;
      if (r.gate !== null) bumpedGate = r.gate;
    }
  }
  if (bumpedGate !== null) {
    const e = sim.level.entities.find((x) => x.index === bumpedGate);
    if (e && e.spec.kind === "encounter")
      ev.push({
        type: "encounter",
        encounterId: e.spec.encounterId,
        index: e.index,
      });
  }

  if (p.iframes > 0) p.iframes--;

  // --- hazards: hurt + respawn at checkpoint
  if (p.iframes === 0 && onHazard(sim, p)) {
    ev.push({ type: "hurt", at: { ...p.pos }, cause: "hazard" });
    p.pos = { ...sim.checkpoint };
    p.iframes = HURT_IFRAME_STEPS;
  }

  // --- bots: wander within range; touching hurts + knocks back
  for (const b of sim.bots) {
    if (!b.alive) continue;
    if (b.turnCooldown > 0) b.turnCooldown--;
    const nx = b.pos.x + b.dir.x * BOT_SPEED * DT;
    const ny = b.pos.y + b.dir.y * BOT_SPEED * DT;
    const tx = Math.floor((nx + b.dir.x * 6) / TILE);
    const ty = Math.floor((ny + b.dir.y * 6) / TILE);
    const outOfRange =
      Math.abs(nx - b.home.x) > b.range || Math.abs(ny - b.home.y) > b.range;
    if (
      solidAt(sim, tx, ty) ||
      tileAt(sim.level, tx, ty) === "hazard" ||
      outOfRange
    ) {
      if (b.turnCooldown === 0) {
        b.dir = { ...DIRS[Math.floor(sim.rng() * 4)] };
        b.turnCooldown = 10;
      }
    } else {
      b.pos.x = nx;
      b.pos.y = ny;
    }
    if (p.iframes === 0 && overlaps(p.pos, p.w, p.h, b.pos, 11, 11)) {
      ev.push({ type: "hurt", at: { ...p.pos }, cause: "bot" });
      const dx = Math.sign(p.pos.x - b.pos.x) || 1;
      const dy = Math.sign(p.pos.y - b.pos.y) || 0;
      p.pos.x += dx * KNOCKBACK * 0.5;
      p.pos.y += dy * KNOCKBACK * 0.5;
      if (rectVsSolid(sim, p.pos.x, p.pos.y, p.w, p.h).hit)
        p.pos = { ...sim.checkpoint };
      p.iframes = HURT_IFRAME_STEPS;
    }
  }

  // --- entities under / adjacent to the player
  for (const e of sim.level.entities) {
    if (sim.used.has(e.index)) continue;
    const c = { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE / 2 };
    // interactables answer from the adjacent tile (you talk BESIDE people, not from inside them)
    const interactable = [
      "door",
      "sign",
      "npc",
      "shop",
      "mirror",
      "shelf",
    ].includes(e.spec.kind);
    const reach =
      e.spec.kind === "coin" && p.magnet ? 44 : interactable ? 26 : 16;
    const touching = overlaps(p.pos, p.w, p.h, c, reach, reach);
    if (!touching) continue;
    const s = e.spec;
    switch (s.kind) {
      case "coin":
        sim.used.add(e.index);
        ev.push({ type: "coin", at: c, index: e.index });
        break;
      case "checkpoint":
        sim.used.add(e.index);
        sim.checkpoint = { ...c };
        ev.push({ type: "checkpoint", at: c });
        break;
      case "exit":
        sim.exited = true;
        ev.push({ type: "exit" });
        break;
      case "door":
        if (input.interactPressed)
          ev.push({
            type: "door",
            target: s.target,
            locked: s.locked,
            label: s.label,
          });
        break;
      case "sign":
        if (input.interactPressed) ev.push({ type: "sign", text: s.text });
        break;
      case "npc":
        if (input.interactPressed)
          ev.push({ type: "npc", npc: s.npc, text: s.text });
        break;
      case "shop":
        if (input.interactPressed) ev.push({ type: "shop" });
        break;
      case "mirror":
        if (input.interactPressed) ev.push({ type: "mirror" });
        break;
      case "shelf":
        if (input.interactPressed) ev.push({ type: "shelf" });
        break;
      case "encounter":
      case "bot":
      case "spawn":
      case "decorspot":
        break;
    }
  }

  return ev;
}

/** After fleeing a fight, step the player one tile back from the gate. */
export function retreatFromGate(sim: Sim, index: number): void {
  const e = sim.level.entities.find((x) => x.index === index);
  if (!e) return;
  const gx = e.tx * TILE + TILE / 2;
  const gy = e.ty * TILE + TILE / 2;
  const dx = sim.player.pos.x - gx;
  const dy = sim.player.pos.y - gy;
  if (Math.abs(dx) >= Math.abs(dy)) sim.player.pos.x += Math.sign(dx || 1) * 22;
  else sim.player.pos.y += Math.sign(dy) * 22;
}

/**
 * Walkability graph for proofs & drivers. `gatesOpen` treats uncleared gates
 * as walkable (the "after all lessons" world); closed = the player's reality.
 */
export function bfsPath(
  lvl: ParsedLevel,
  from: Vec,
  toPredicate: (tx: number, ty: number) => boolean,
  gatesOpen: boolean,
  cleared: Iterable<number> = [],
): Array<[number, number]> | null {
  const clearedSet = new Set(cleared);
  const gates = new Set(
    lvl.entities
      .filter((e) => e.spec.kind === "encounter" && !clearedSet.has(e.index))
      .map((e) => `${e.tx},${e.ty}`),
  );
  const walkable = (tx: number, ty: number): boolean => {
    if (!isWalkableTile(tileAt(lvl, tx, ty))) return false;
    if (!gatesOpen && gates.has(`${tx},${ty}`)) return false;
    return true;
  };
  const start: [number, number] = [
    Math.floor(from.x / TILE),
    Math.floor(from.y / TILE),
  ];
  const seen = new Set<string>([start.join(",")]);
  const prev = new Map<string, string>();
  const queue: Array<[number, number]> = [start];
  while (queue.length) {
    const [tx, ty] = queue.shift()!;
    if (toPredicate(tx, ty)) {
      const path: Array<[number, number]> = [];
      let k = `${tx},${ty}`;
      while (k) {
        const [a, b] = k.split(",").map(Number);
        path.unshift([a, b]);
        k = prev.get(k)!;
        if (k === undefined) break;
      }
      return path;
    }
    for (const d of DIRS) {
      const nx = tx + d.x;
      const ny = ty + d.y;
      const key = `${nx},${ny}`;
      if (seen.has(key) || !walkable(nx, ny)) continue;
      seen.add(key);
      prev.set(key, `${tx},${ty}`);
      queue.push([nx, ny]);
    }
  }
  return null;
}
