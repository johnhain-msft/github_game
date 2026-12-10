/**
 * Fixed-timestep side-scroller physics. Pure: no DOM, no clocks — the caller owns time.
 * Tuned for feel: jump buffer, coyote time, variable jump height. Units: pixels, steps of DT.
 */

import { TILE, type ParsedLevel, tileAt } from "./tilemap";
import type { InputSample, StepEvent, Vec } from "./types";

export const DT = 1 / 60;

// Tunables (pixels/second unless noted)
const GRAVITY = 830;
const MAX_FALL = 300;
const ACCEL = 900;
const AIR_ACCEL = 620;
const FRICTION = 1000;
const MAX_VX = 118;
const JUMP_VY = -248;
const JUMP_CUT = 0.45; // damp on early release
const COYOTE_STEPS = 6;
const BUFFER_STEPS = 6;
const HURT_IFRAME_STEPS = 60;

export interface PlayerBody {
  pos: Vec; // feet-center
  vel: Vec;
  w: number;
  h: number;
  onGround: boolean;
  coyote: number;
  jumpBuffer: number;
  jumping: boolean;
  facing: 1 | -1;
  iframes: number;
}

export interface Bot {
  id: string;
  bot: string;
  pos: Vec;
  dir: 1 | -1;
  homeX: number;
  range: number;
  alive: boolean;
  /** steps of squash animation after stomp */
  dying: number;
}

export interface Sim {
  level: ParsedLevel;
  player: PlayerBody;
  bots: Bot[];
  /** entity indexes already consumed (coins) or fired (one-shot triggers) */
  used: Set<number>;
  /** encounter entity indexes already cleared (door stays, gate opens) */
  cleared: Set<number>;
  checkpoint: Vec;
  time: number;
  exited: boolean;
}

export function createSim(
  level: ParsedLevel,
  cleared: Iterable<number> = [],
): Sim {
  const bots: Bot[] = level.entities
    .filter((e) => e.spec.kind === "bot")
    .map((e) => ({
      id: `bot${e.index}`,
      bot: (e.spec as { bot: string }).bot,
      pos: { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE - 1 },
      dir: 1 as const,
      homeX: e.tx * TILE + TILE / 2,
      range: ((e.spec as { range?: number }).range ?? 3) * TILE,
      alive: true,
      dying: 0,
    }));
  return {
    level,
    player: {
      pos: { ...level.spawn },
      vel: { x: 0, y: 0 },
      w: 10,
      h: 14,
      onGround: false,
      coyote: 0,
      jumpBuffer: 0,
      jumping: false,
      facing: 1,
      iframes: 0,
    },
    bots,
    used: new Set(),
    cleared: new Set(cleared),
    checkpoint: { ...level.spawn },
    time: 0,
    exited: false,
  };
}

function rectVsSolid(
  lvl: ParsedLevel,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const x0 = Math.floor((x - w / 2) / TILE);
  const x1 = Math.floor((x + w / 2 - 0.01) / TILE);
  const y0 = Math.floor((y - h) / TILE);
  const y1 = Math.floor((y - 0.01) / TILE);
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      if (tileAt(lvl, tx, ty) === "solid") return true;
  return false;
}

/** one-way platforms: solid only when falling and feet were above the platform top */
function onewayLanding(
  lvl: ParsedLevel,
  p: PlayerBody,
  prevFeet: number,
): number | null {
  if (p.vel.y < 0) return null;
  const x0 = Math.floor((p.pos.x - p.w / 2) / TILE);
  const x1 = Math.floor((p.pos.x + p.w / 2 - 0.01) / TILE);
  const ty = Math.floor(p.pos.y / TILE);
  const top = ty * TILE;
  if (prevFeet <= top + 0.01 && p.pos.y >= top) {
    for (let tx = x0; tx <= x1; tx++)
      if (tileAt(lvl, tx, ty) === "oneway") return top;
  }
  return null;
}

function touchingHazard(lvl: ParsedLevel, p: PlayerBody): boolean {
  const x0 = Math.floor((p.pos.x - p.w / 2) / TILE);
  const x1 = Math.floor((p.pos.x + p.w / 2 - 0.01) / TILE);
  const y0 = Math.floor((p.pos.y - p.h) / TILE);
  const y1 = Math.floor(p.pos.y / TILE); // include the tile at the feet line
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++)
      if (tileAt(lvl, tx, ty) === "hazard") return true;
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
    Math.abs(a.x - b.x) < (aw + bw) / 2 && a.y > b.y - bh && b.y > a.y - ah
  );
}

/** Advance one fixed step. Mutates sim (it is the owned simulation state), returns events. */
export function step(sim: Sim, input: InputSample): StepEvent[] {
  const ev: StepEvent[] = [];
  const p = sim.player;
  const lvl = sim.level;
  sim.time += DT;
  if (sim.exited) return ev;

  // --- horizontal intent
  const want = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const accel = p.onGround ? ACCEL : AIR_ACCEL;
  if (want !== 0) {
    p.vel.x += want * accel * DT;
    p.facing = want as 1 | -1;
  } else if (p.onGround) {
    const f = FRICTION * DT;
    p.vel.x = Math.abs(p.vel.x) <= f ? 0 : p.vel.x - Math.sign(p.vel.x) * f;
  }
  p.vel.x = Math.max(-MAX_VX, Math.min(MAX_VX, p.vel.x));

  // --- jump: buffer + coyote + variable height
  if (input.jumpPressed) p.jumpBuffer = BUFFER_STEPS;
  else if (p.jumpBuffer > 0) p.jumpBuffer--;
  if (p.onGround) p.coyote = COYOTE_STEPS;
  else if (p.coyote > 0) p.coyote--;
  if (p.jumpBuffer > 0 && p.coyote > 0) {
    p.vel.y = JUMP_VY;
    p.jumping = true;
    p.jumpBuffer = 0;
    p.coyote = 0;
    p.onGround = false;
    ev.push({ type: "jump" });
  }
  if (p.jumping && !input.jump && p.vel.y < 0) {
    p.vel.y *= JUMP_CUT;
    p.jumping = false;
  }

  // --- gravity
  p.vel.y = Math.min(p.vel.y + GRAVITY * DT, MAX_FALL);

  // --- move X then Y (axis-separated)
  const prevFeet = p.pos.y;
  p.pos.x += p.vel.x * DT;
  if (rectVsSolid(lvl, p.pos.x, p.pos.y, p.w, p.h)) {
    const dir = Math.sign(p.vel.x) || 1;
    for (let i = 0; i < 64 && rectVsSolid(lvl, p.pos.x, p.pos.y, p.w, p.h); i++)
      p.pos.x -= dir * 0.5;
    p.vel.x = 0;
  }
  p.pos.y += p.vel.y * DT;
  const wasAir = !p.onGround;
  p.onGround = false;
  if (rectVsSolid(lvl, p.pos.x, p.pos.y, p.w, p.h)) {
    if (p.vel.y > 0) {
      for (
        let i = 0;
        i < 64 && rectVsSolid(lvl, p.pos.x, p.pos.y, p.w, p.h);
        i++
      )
        p.pos.y -= 0.5;
      p.pos.y = Math.ceil(p.pos.y); // snap feet to the tile top (epsilon in rectVsSolid keeps this out of the floor)
      p.onGround = true;
      p.jumping = false;
    } else {
      for (
        let i = 0;
        i < 64 && rectVsSolid(lvl, p.pos.x, p.pos.y, p.w, p.h);
        i++
      )
        p.pos.y += 0.5;
      p.vel.y = 0;
    }
  }
  if (!p.onGround && !input.down) {
    const top = onewayLanding(lvl, p, prevFeet);
    if (top !== null) {
      p.pos.y = top;
      p.onGround = true;
      p.jumping = false;
    }
  }
  if (p.onGround) {
    if (p.vel.y > 0) p.vel.y = 0;
    if (wasAir) ev.push({ type: "land", at: { ...p.pos } });
  }

  if (p.iframes > 0) p.iframes--;

  // --- hazards
  if (p.iframes === 0 && touchingHazard(lvl, p)) {
    ev.push({ type: "hurt", at: { ...p.pos }, cause: "hazard" });
    p.pos = { ...sim.checkpoint };
    p.vel = { x: 0, y: 0 };
    p.iframes = HURT_IFRAME_STEPS;
  }

  // --- bots: patrol + collide
  for (const b of sim.bots) {
    if (!b.alive) {
      if (b.dying > 0) b.dying--;
      continue;
    }
    const speed = 28;
    b.pos.x += b.dir * speed * DT;
    const aheadTx = Math.floor((b.pos.x + b.dir * 6) / TILE);
    const footTy = Math.floor((b.pos.y + 1) / TILE);
    const wallAhead = tileAt(lvl, aheadTx, footTy - 1) === "solid";
    const gapAhead = tileAt(lvl, aheadTx, footTy) !== "solid";
    if (wallAhead || gapAhead || Math.abs(b.pos.x - b.homeX) > b.range)
      b.dir = -b.dir as 1 | -1;

    if (overlaps(p.pos, p.w, p.h, b.pos, 12, 12)) {
      const falling = p.vel.y > 40 && p.pos.y < b.pos.y - 4;
      if (falling) {
        b.alive = false;
        b.dying = 20;
        p.vel.y = JUMP_VY * 0.6;
        ev.push({ type: "stomp", at: { ...b.pos }, bot: b.bot });
      } else if (p.iframes === 0) {
        ev.push({ type: "hurt", at: { ...p.pos }, cause: "bot" });
        p.vel.x = p.pos.x < b.pos.x ? -90 : 90;
        p.vel.y = -120;
        p.iframes = HURT_IFRAME_STEPS;
      }
    }
  }

  // --- entities under the player
  for (const e of lvl.entities) {
    if (sim.used.has(e.index)) continue;
    const c = { x: e.tx * TILE + TILE / 2, y: e.ty * TILE + TILE };
    // an uncleared encounter gate is a wall of will: it triggers across the whole
    // column, so no jump arc can leapfrog a lesson (found by the Gate B playtest)
    const tall = e.spec.kind === "encounter" && !sim.cleared.has(e.index);
    const touching = tall
      ? Math.abs(p.pos.x - c.x) < (p.w + 14) / 2
      : overlaps(p.pos, p.w, p.h, c, 14, 14);
    if (!touching) continue;
    const s = e.spec;
    switch (s.kind) {
      case "coin":
        sim.used.add(e.index);
        ev.push({ type: "coin", at: c });
        break;
      case "checkpoint":
        sim.used.add(e.index);
        sim.checkpoint = { x: c.x, y: c.y - 1 };
        ev.push({ type: "checkpoint", at: c });
        break;
      case "encounter":
        if (!sim.cleared.has(e.index)) {
          ev.push({
            type: "encounter",
            encounterId: s.encounterId,
            index: e.index,
          });
        }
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
      case "bot":
      case "spawn":
        break;
    }
  }

  return ev;
}

/** An uncleared encounter gate blocks passage like a wall of will: push the player back. */
export function blockAtGate(sim: Sim, index: number): void {
  const e = sim.level.entities.find((x) => x.index === index);
  if (!e) return;
  const gx = e.tx * TILE + TILE / 2;
  const p = sim.player;
  p.pos.x += p.pos.x < gx ? -6 : 6;
  p.vel.x = 0;
}
