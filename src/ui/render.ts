/**
 * Top-down canvas renderer: themed floors, walls, entities, bots, the Dev
 * (with hair style + equipped cosmetics), and — at home — placed decorations.
 * Logical resolution 480x270, scaled by CSS with pixelated rendering.
 */

import type { Sim } from "../engine/physics";
import { TILE, type ParsedLevel } from "../engine/tilemap";
import { decorById } from "../game/rewards";
import { ALL_ENCOUNTERS } from "../game/worlds/registry";
import { renderDev, renderSprite, type Avatar } from "./sprites";

export const VIEW_W = 480;
export const VIEW_H = 270;

export interface Camera {
  x: number;
  y: number;
}

interface FloorTheme {
  base: string;
  alt: string;
  accent: string;
}

const FLOORS: Record<string, FloorTheme> = {
  street: { base: "#1b2433", alt: "#18202d", accent: "#2b3a52" },
  bedroom: { base: "#2b2235", alt: "#271f30", accent: "#3a2e49" },
  versionia: { base: "#14201c", alt: "#121c19", accent: "#1e3a2e" },
  caves: { base: "#1a1424", alt: "#160f1f", accent: "#2a1f3a" },
  archive: { base: "#201a26", alt: "#1b1620", accent: "#32283c" },
  tower: { base: "#16202e", alt: "#131b28", accent: "#223354" },
  penthouse: { base: "#241620", alt: "#1e121b", accent: "#3a2030" },
  commons: { base: "#132228", alt: "#101d22", accent: "#1d3a42" },
  slop: { base: "#232013", alt: "#1e1b10", accent: "#3a3420" },
};

export function updateCamera(cam: Camera, sim: Sim): void {
  const targetX = sim.player.pos.x - VIEW_W / 2;
  const targetY = sim.player.pos.y - VIEW_H / 2;
  cam.x += (targetX - cam.x) * 0.12;
  cam.y += (targetY - cam.y) * 0.12;
  cam.x = Math.max(0, Math.min(sim.level.width * TILE - VIEW_W, cam.x));
  cam.y = Math.max(
    0,
    Math.min(Math.max(0, sim.level.height * TILE - VIEW_H), cam.y),
  );
  // small maps center instead of pinning top-left
  if (sim.level.width * TILE < VIEW_W)
    cam.x = (sim.level.width * TILE - VIEW_W) / 2;
  if (sim.level.height * TILE < VIEW_H)
    cam.y = (sim.level.height * TILE - VIEW_H) / 2;
}

function spriteForEntity(
  kind: string,
  spec: { [k: string]: unknown },
): string | null {
  switch (kind) {
    case "coin":
      return "coin";
    case "checkpoint":
      return "checkpoint";
    case "exit":
      return "stairs";
    case "door":
      return (spec as { locked?: boolean }).locked ? "doorlocked" : "door";
    case "sign":
      return "sign";
    case "npc":
      return "npc";
    case "shop":
      return "stand";
    case "mirror":
      return "mirror";
    case "shelf":
      return "shelfspr";
    default:
      return null;
  }
}

export interface SceneExtras {
  avatar: Avatar & { style?: number };
  equippedSprites: string[];
  /** placed decor ids — rendered only in the home level */
  placedDecor: string[];
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  sim: Sim,
  cam: Camera,
  extras: SceneExtras,
  tick: number,
  shake: number,
): void {
  const lvl: ParsedLevel = sim.level;
  const theme = FLOORS[lvl.data.backdrop ?? "street"] ?? FLOORS.street;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#010409";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  if (shake > 0)
    ctx.translate(
      Math.sin(tick * 1.7) * shake,
      Math.cos(tick * 2.3) * shake * 0.6,
    );

  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const tx0 = Math.max(0, Math.floor(cx / TILE) - 1);
  const tx1 = Math.min(lvl.width - 1, Math.ceil((cx + VIEW_W) / TILE) + 1);
  const ty0 = Math.max(0, Math.floor(cy / TILE) - 1);
  const ty1 = Math.min(lvl.height - 1, Math.ceil((cy + VIEW_H) / TILE) + 1);

  // floors + walls + hazards
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const x = tx * TILE - cx;
      const y = ty * TILE - cy;
      const k = lvl.tiles[ty][tx];
      // checkerboard floor under everything
      ctx.fillStyle = (tx + ty) % 2 === 0 ? theme.base : theme.alt;
      ctx.fillRect(x, y, TILE, TILE);
      if ((tx * 7 + ty * 13) % 23 === 0) {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(x + 6, y + 6, 2, 2);
      }
      if (k === "wall") ctx.drawImage(renderSprite("brick"), x, y);
      else if (k === "window") ctx.drawImage(renderSprite("windowwall"), x, y);
      else if (k === "crate") ctx.drawImage(renderSprite("crate"), x, y);
      else if (k === "desk") ctx.drawImage(renderSprite("deskt"), x, y);
      else if (k === "plant") ctx.drawImage(renderSprite("plantbig"), x, y);
      else if (k === "lamp") ctx.drawImage(renderSprite("lamppost"), x, y);
      else if (k === "hazard") ctx.drawImage(renderSprite("spike"), x, y);
      else if (k === "floor2") {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(x + 3, y + 10, 2, 2);
        ctx.fillRect(x + 9, y + 4, 2, 2);
        ctx.fillRect(x + 12, y + 11, 1, 2);
      }
    }
  }

  // the bed at home: drawn over its wall block so the room reads as a room
  if (lvl.data.id === "home") {
    ctx.drawImage(renderSprite("bed"), 2 * TILE - cx, 9 * TILE - cy, 64, 48);
    for (const id of extras.placedDecor) {
      const d = decorById(id);
      if (!d) continue;
      ctx.drawImage(
        renderSprite(d.sprite),
        d.at.tx * TILE - cx,
        d.at.ty * TILE - cy,
      );
    }
  }

  // entities
  for (const e of lvl.entities) {
    if (sim.used.has(e.index)) continue;
    const x = e.tx * TILE - cx;
    const y = e.ty * TILE - cy;
    if (
      x < -TILE * 2 ||
      x > VIEW_W + TILE ||
      y < -TILE * 2 ||
      y > VIEW_H + TILE
    )
      continue;
    if (e.spec.kind === "encounter") {
      if (sim.cleared.has(e.index)) continue;
      const enc = ALL_ENCOUNTERS[e.spec.encounterId];
      const bob = Math.sin(tick / 12 + e.index) * 2;
      ctx.drawImage(renderSprite(enc?.enemy.sprite ?? "ghost"), x, y + bob);
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(tick / 8);
      ctx.fillStyle = "#f85149";
      ctx.fillRect(x + 2, y + 15 + bob, 12, 2);
      ctx.globalAlpha = 1;
      continue;
    }
    const s = spriteForEntity(e.spec.kind, e.spec);
    if (!s) continue;
    const bob =
      e.spec.kind === "coin" ? Math.sin(tick / 10 + e.index) * 1.5 : 0;
    ctx.drawImage(renderSprite(s), x, y + bob);
  }

  // ambient drift — mist, ash, neon flecks, depending on the district
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = theme.accent;
  for (let i = 0; i < 26; i++) {
    const seedX = ((i * 7919 + 13) % (lvl.width * TILE));
    const seedY = ((i * 104729 + 7) % (lvl.height * TILE));
    const px = (seedX + tick * (0.1 + (i % 3) * 0.08)) % (lvl.width * TILE);
    const py = (seedY + Math.sin((tick + i * 37) / 90) * 6 + lvl.height * TILE) % (lvl.height * TILE);
    const sx = px - cx;
    const sy = py - cy;
    if (sx >= 0 && sx < VIEW_W && sy >= 0 && sy < VIEW_H) ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
  }
  ctx.globalAlpha = 1;

  // marquee signs above labeled doors (the districts announce themselves)
  ctx.font = "7px 'Courier New', monospace";
  ctx.textAlign = "center";
  for (const e of lvl.entities) {
    if (e.spec.kind !== "door" || !e.spec.label) continue;
    const name = e.spec.label.split(" — ")[0];
    const x = e.tx * TILE + TILE / 2 - cx;
    const y = e.ty * TILE - cy;
    if (x < -80 || x > VIEW_W + 80) continue;
    const w = Math.max(34, name.length * 5 + 8);
    const glow = 0.75 + 0.25 * Math.sin(tick / 20 + e.index);
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(x - w / 2, y - 14, w, 11);
    ctx.strokeStyle = e.spec.locked ? "#6e7681" : "#e3b341";
    ctx.globalAlpha = e.spec.locked ? 0.7 : glow;
    ctx.strokeRect(x - w / 2 + 0.5, y - 13.5, w - 1, 10);
    ctx.fillStyle = e.spec.locked ? "#6e7681" : "#e3b341";
    ctx.fillText(e.spec.locked ? `🔒${name}` : name, x, y - 5.5);
    ctx.globalAlpha = 1;
  }

  // bots
  for (const b of sim.bots) {
    if (!b.alive) continue;
    const x = Math.round(b.pos.x - 8 - cx);
    const y = Math.round(b.pos.y - 8 - cy);
    if (b.dir.x < 0) {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(renderSprite(b.bot), 0, 0);
      ctx.restore();
    } else ctx.drawImage(renderSprite(b.bot), x, y);
  }

  // the Dev (blink during i-frames; bob while walking)
  const p = sim.player;
  if (p.iframes === 0 || Math.floor(tick / 4) % 2 === 0) {
    const img = renderDev(p.facing, extras.avatar, extras.equippedSprites);
    const bob = p.moving ? Math.round(Math.sin(p.walk * 2.2)) : 0;
    ctx.drawImage(
      img,
      Math.round(p.pos.x - 8 - cx),
      Math.round(p.pos.y - 11 - cy + bob),
    );
  }

  ctx.restore();
}
