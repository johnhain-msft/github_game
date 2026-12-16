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
  /** entity index on the map — stable handle for kill/retreat */
  index: number;
  /** encounter id it challenges you with on contact; none = legacy shove-bot */
  fight: string | null;
  pos: Vec;
  dir: Vec;
  home: Vec;
  range: number;
  alive: boolean;
  turnCooldown: number;
}

/** a deployed player agent walking the world — invulnerable, non-solid, RNG-FREE */
export type CompanionModule =
  "follow" | "fetch" | "scout" | "greet" | "patrol" | "tidy";

export interface CompanionSpec {
  name: string;
  module: CompanionModule;
  /** jacket-palette index for the sprite swap */
  palette: number;
}

export interface Companion {
  spec: CompanionSpec;
  pos: Vec;
  facing: Facing;
  moving: boolean;
  walk: number;
  /** current BFS path (tile coords), walked head-first */
  path: Array<[number, number]>;
  /** steps until the next replan */
  repath: number;
  /** true while the current path chases a module target (not heel-follow) */
  fetching: boolean;
  /** npc entity indexes already greeted this visit */
  greeted: Set<number>;
  /** tidy spots (by index into tidySpots) already dusted this visit */
  tidied: Set<number>;
  /** cooldowns, in steps */
  pingCd: number;
  alertCd: number;
  /** patrol: which orbit corner we're heading for */
  patrolIdx: number;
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
  companion: Companion | null;
  /** entity indexes the scout module runs ahead to (the app mirrors quest markers) */
  scoutTargets: Set<number>;
  /** tile positions the tidy module dusts (the app passes placed-decor spots) */
  tidySpots: Vec[];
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
  /** deployed agent companion, if any */
  companion?: CompanionSpec;
  /** tile positions (px) the tidy module should visit */
  tidySpots?: Vec[];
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
      index: e.index,
      fight: (e.spec as { fight?: string }).fight ?? null,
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
    companion: opts.companion
      ? {
          spec: opts.companion,
          pos: { x: level.spawn.x - 10, y: level.spawn.y + 6 },
          facing: "down",
          moving: false,
          walk: 0,
          path: [],
          repath: 0,
          fetching: false,
          greeted: new Set(),
          tidied: new Set(),
          pingCd: 0,
          alertCd: 0,
          patrolIdx: 0,
        }
      : null,
    scoutTargets: new Set(),
    tidySpots: opts.tidySpots ?? [],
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

  // --- bots: wander within range. A skirmisher (fight id) challenges you to
  // terminal combat on contact; a legacy shove-bot hurts + knocks back.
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
      if (b.fight) {
        // i-frames keep the challenge from re-firing while the app opens the
        // terminal (and give you a beat to disengage after fleeing)
        p.iframes = HURT_IFRAME_STEPS;
        ev.push({
          type: "botFight",
          encounterId: b.fight,
          botIndex: b.index,
          at: { ...b.pos },
        });
        continue;
      }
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

  // --- the companion (deployed agent): deterministic, RNG-free, a ghost to
  // the world — it can't be hurt, can't trigger gates/doors/exits, and its
  // pathing runs gates-CLOSED so it never collects behind an uncleared lesson
  if (sim.companion) stepCompanion(sim, ev);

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

const COMPANION_SPEED = 70; // trots a little behind the player's 92
const REPATH_STEPS = 30;
const FETCH_RANGE_TILES = 8;

/** nearest available coin the companion can legally reach (BFS, gates closed) */
function fetchPath(sim: Sim, from: Vec): Array<[number, number]> | null {
  const coinTiles = new Map<string, number>();
  for (const e of sim.level.entities)
    if (e.spec.kind === "coin" && !sim.used.has(e.index))
      coinTiles.set(`${e.tx},${e.ty}`, e.index);
  if (!coinTiles.size) return null;
  const path = bfsPath(
    sim.level,
    from,
    (tx, ty) => coinTiles.has(`${tx},${ty}`),
    false,
    sim.cleared,
  );
  if (!path || path.length - 1 > FETCH_RANGE_TILES) return null;
  return path;
}

function stepCompanion(sim: Sim, ev: StepEvent[]): void {
  const c = sim.companion!;
  const p = sim.player;
  const dx = p.pos.x - c.pos.x;
  const dy = p.pos.y - c.pos.y;
  const distToPlayer = Math.hypot(dx, dy);

  // anti-stuck: a respawn/teleport left it far behind — just be at your heel
  if (distToPlayer > TILE * 10) {
    c.pos = { x: p.pos.x - 10, y: p.pos.y + 6 };
    c.path = [];
    c.repath = 0;
    return;
  }

  if (c.pingCd > 0) c.pingCd--;
  if (c.alertCd > 0) c.alertCd--;

  if (c.repath > 0) c.repath--;
  if (c.repath === 0 || !c.path.length) {
    c.repath = REPATH_STEPS;
    let planned: Array<[number, number]> | null = null;
    c.fetching = false;
    if (c.spec.module === "fetch") {
      planned = fetchPath(sim, c.pos);
      if (planned) c.fetching = true;
    } else if (c.spec.module === "scout" && sim.scoutTargets.size) {
      // run ahead to the quest beacon (gates closed — scouts don't cheat)
      const targetTiles = new Map<string, number>();
      for (const e of sim.level.entities)
        if (
          sim.scoutTargets.has(e.index) &&
          !sim.cleared.has(e.index) &&
          !sim.used.has(e.index)
        )
          targetTiles.set(`${e.tx},${e.ty}`, e.index);
      if (targetTiles.size) {
        // stand BESIDE the target (its own tile may be a solid gate)
        const nearTarget = (tx: number, ty: number): boolean =>
          [
            `${tx + 1},${ty}`,
            `${tx - 1},${ty}`,
            `${tx},${ty + 1}`,
            `${tx},${ty - 1}`,
          ].some((k) => targetTiles.has(k));
        planned = bfsPath(sim.level, c.pos, nearTarget, false, sim.cleared);
        if (planned) c.fetching = true;
      }
    } else if (c.spec.module === "greet") {
      // detour to an ungreeted townsperson nearby
      const npcTiles = new Map<string, number>();
      for (const e of sim.level.entities)
        if (e.spec.kind === "npc" && !c.greeted.has(e.index))
          npcTiles.set(`${e.tx},${e.ty}`, e.index);
      if (npcTiles.size) {
        const nearNpc = (tx: number, ty: number): boolean =>
          [
            `${tx + 1},${ty}`,
            `${tx - 1},${ty}`,
            `${tx},${ty + 1}`,
            `${tx},${ty - 1}`,
          ].some((k) => npcTiles.has(k));
        const detour = bfsPath(sim.level, c.pos, nearNpc, false, sim.cleared);
        if (detour && detour.length - 1 <= 6) {
          planned = detour;
          c.fetching = true;
        }
      }
    } else if (c.spec.module === "patrol") {
      // orbit the player: cycle 4 corners of a 3-tile square around them
      const ptx = Math.floor(p.pos.x / TILE);
      const pty = Math.floor(p.pos.y / TILE);
      const corners: Array<[number, number]> = [
        [ptx - 3, pty - 3],
        [ptx + 3, pty - 3],
        [ptx + 3, pty + 3],
        [ptx - 3, pty + 3],
      ];
      for (let tries = 0; tries < 4 && !planned; tries++) {
        const [ctx2, cty2] = corners[c.patrolIdx % 4];
        planned = bfsPath(
          sim.level,
          c.pos,
          (tx, ty) => tx === ctx2 && ty === cty2,
          false,
          sim.cleared,
        );
        if (!planned || planned.length <= 1) {
          planned = null;
          c.patrolIdx++;
        }
      }
      if (planned) {
        c.fetching = true;
        c.patrolIdx++;
      }
    } else if (c.spec.module === "tidy" && sim.tidySpots.length) {
      // visit each decor spot once per visit, dust, sparkle
      const next = sim.tidySpots.findIndex((_, i) => !c.tidied.has(i));
      if (next !== -1) {
        const spot = sim.tidySpots[next];
        planned = bfsPath(
          sim.level,
          c.pos,
          (tx, ty) =>
            Math.abs(tx - Math.floor(spot.x / TILE)) +
              Math.abs(ty - Math.floor(spot.y / TILE)) <=
            1,
          false,
          sim.cleared,
        );
        if (planned) c.fetching = true;
      }
    }
    if (!planned) {
      // follow: path to the player's tile when lagging behind
      if (distToPlayer > 28)
        planned = bfsPath(
          sim.level,
          c.pos,
          (tx, ty) =>
            tx === Math.floor(p.pos.x / TILE) &&
            ty === Math.floor(p.pos.y / TILE),
          false,
          sim.cleared,
        );
    }
    c.path = planned?.slice(1) ?? [];
  }

  // heel rule: a follower stops BESIDE you, never on top of you
  if (!c.fetching && c.path.length && distToPlayer < 20) c.path = [];

  // walk the path head-first
  c.moving = false;
  if (c.path.length) {
    const [tx, ty] = c.path[0];
    const target = { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
    const mx = target.x - c.pos.x;
    const my = target.y - c.pos.y;
    const dist = Math.hypot(mx, my);
    if (dist < 2) {
      c.path.shift();
    } else {
      const stepLen = Math.min(COMPANION_SPEED * DT, dist);
      c.pos.x += (mx / dist) * stepLen;
      c.pos.y += (my / dist) * stepLen;
      c.moving = true;
      c.walk += DT * 10;
      if (Math.abs(mx) >= Math.abs(my)) c.facing = mx > 0 ? "right" : "left";
      else c.facing = my > 0 ? "down" : "up";
    }
  }

  // fetch: scoop a coin it stands on (companion coins are worth coins, not XP)
  if (c.spec.module === "fetch") {
    for (const e of sim.level.entities) {
      if (e.spec.kind !== "coin" || sim.used.has(e.index)) continue;
      const cc = { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE / 2 };
      if (overlaps(c.pos, 10, 10, cc, 14, 14)) {
        sim.used.add(e.index);
        ev.push({ type: "companionCoin", at: cc, index: e.index });
        c.path = [];
        c.repath = 0;
      }
    }
  }

  // scout: ping the beacon it reached
  if (c.spec.module === "scout" && c.pingCd === 0) {
    for (const e of sim.level.entities) {
      if (!sim.scoutTargets.has(e.index)) continue;
      if (sim.cleared.has(e.index) || sim.used.has(e.index)) continue;
      const cc = { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE / 2 };
      if (Math.hypot(c.pos.x - cc.x, c.pos.y - cc.y) < TILE * 1.6) {
        ev.push({ type: "companionPing", at: cc, index: e.index });
        c.pingCd = 600;
        break;
      }
    }
  }

  // greet: hello, townsperson (once each per visit)
  if (c.spec.module === "greet") {
    for (const e of sim.level.entities) {
      if (e.spec.kind !== "npc" || c.greeted.has(e.index)) continue;
      const cc = { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE / 2 };
      if (Math.hypot(c.pos.x - cc.x, c.pos.y - cc.y) < TILE * 1.6) {
        c.greeted.add(e.index);
        ev.push({ type: "companionGreet", at: cc, npc: e.spec.npc });
        c.path = [];
        c.repath = 0;
      }
    }
  }

  // patrol: bark when a live bot prowls near the companion
  if (c.spec.module === "patrol" && c.alertCd === 0) {
    for (const b of sim.bots) {
      if (!b.alive) continue;
      if (Math.hypot(c.pos.x - b.pos.x, c.pos.y - b.pos.y) < TILE * 3) {
        ev.push({ type: "companionAlert", at: { ...b.pos } });
        c.alertCd = 600;
        break;
      }
    }
  }

  // tidy: dust the decor it reached
  if (c.spec.module === "tidy") {
    sim.tidySpots.forEach((spot, i) => {
      if (c.tidied.has(i)) return;
      if (Math.hypot(c.pos.x - spot.x, c.pos.y - spot.y) < TILE * 1.6) {
        c.tidied.add(i);
        ev.push({ type: "companionTidy", at: { ...spot } });
        c.path = [];
        c.repath = 0;
      }
    });
  }
}

/** A skirmish was won: the bot powers down for the rest of this visit. */
export function killBot(sim: Sim, botIndex: number): void {
  const b = sim.bots.find((x) => x.index === botIndex);
  if (b) b.alive = false;
}

/** After fleeing a skirmish, step away from the bot (plus fresh i-frames). */
export function retreatFromBot(sim: Sim, botIndex: number): void {
  const b = sim.bots.find((x) => x.index === botIndex);
  if (!b) return;
  const p = sim.player;
  const dx = p.pos.x - b.pos.x;
  const dy = p.pos.y - b.pos.y;
  if (Math.abs(dx) >= Math.abs(dy)) p.pos.x += Math.sign(dx || 1) * 22;
  else p.pos.y += Math.sign(dy) * 22;
  if (rectVsSolid(sim, p.pos.x, p.pos.y, p.w, p.h).hit)
    p.pos = { ...sim.checkpoint };
  p.iframes = HURT_IFRAME_STEPS * 2;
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
