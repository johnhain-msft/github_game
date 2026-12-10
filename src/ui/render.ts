/**
 * Canvas renderer: backdrop (parallax), tiles, entities, bots, player, camera.
 * Logical resolution 480x270, scaled by CSS with pixelated rendering.
 */

import type { Sim } from "../engine/physics";
import { TILE, type ParsedLevel } from "../engine/tilemap";
import type { Avatar } from "./sprites";
import { renderBackdrop } from "./art";
import { renderSprite } from "./sprites";
import { ALL_ENCOUNTERS } from "../game/worlds/registry";

export const VIEW_W = 480;
export const VIEW_H = 270;

export interface Camera {
  x: number;
  y: number;
}

export function updateCamera(cam: Camera, sim: Sim): void {
  const target = sim.player.pos.x + sim.player.facing * 24 - VIEW_W / 2;
  cam.x += (target - cam.x) * 0.12;
  const maxX = sim.level.width * TILE - VIEW_W;
  cam.x = Math.max(0, Math.min(maxX, cam.x));
  const targetY = sim.player.pos.y - VIEW_H * 0.62;
  cam.y += (targetY - cam.y) * 0.1;
  const maxY = Math.max(0, sim.level.height * TILE - VIEW_H);
  cam.y = Math.max(0, Math.min(maxY, cam.y));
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
      return "exitflag";
    case "door":
      return (spec as { locked?: boolean }).locked ? "doorlocked" : "door";
    case "sign":
      return "sign";
    case "npc":
      return "npc";
    default:
      return null;
  }
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  sim: Sim,
  cam: Camera,
  avatar: Avatar,
  tick: number,
  shake: number,
): void {
  const lvl: ParsedLevel = sim.level;
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (shake > 0)
    ctx.translate(
      Math.sin(tick * 1.7) * shake,
      Math.cos(tick * 2.3) * shake * 0.6,
    );

  // backdrop with light parallax
  const bg = renderBackdrop(lvl.data.backdrop ?? "street");
  ctx.drawImage(bg, -((cam.x * 0.25) % VIEW_W), 0);
  ctx.drawImage(bg, VIEW_W - ((cam.x * 0.25) % VIEW_W), 0);

  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const tx0 = Math.max(0, Math.floor(cx / TILE) - 1);
  const tx1 = Math.min(lvl.width - 1, Math.ceil((cx + VIEW_W) / TILE) + 1);

  // tiles
  for (let ty = 0; ty < lvl.height; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const k = lvl.tiles[ty][tx];
      if (k === "empty") continue;
      const x = tx * TILE - cx;
      const y = ty * TILE - cy;
      if (k === "solid") ctx.drawImage(renderSprite("brick"), x, y);
      else if (k === "oneway") ctx.drawImage(renderSprite("platform"), x, y);
      else if (k === "hazard") ctx.drawImage(renderSprite("spike"), x, y);
    }
  }

  // entities
  for (const e of lvl.entities) {
    if (sim.used.has(e.index)) continue;
    const x = e.tx * TILE - cx;
    const y = e.ty * TILE - cy;
    if (x < -TILE || x > VIEW_W + TILE) continue;
    if (e.spec.kind === "encounter") {
      if (sim.cleared.has(e.index)) continue;
      const enc = ALL_ENCOUNTERS[e.spec.encounterId];
      const bob = Math.sin(tick / 12 + e.index) * 2;
      ctx.drawImage(renderSprite(enc?.enemy.sprite ?? "ghost"), x, y + bob);
      // menace aura
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(tick / 8);
      ctx.fillStyle = "#f85149";
      ctx.fillRect(x + 2, y + 14 + bob, 12, 2);
      ctx.globalAlpha = 1;
      continue;
    }
    const s = spriteForEntity(e.spec.kind, e.spec);
    if (!s) continue;
    const bob =
      e.spec.kind === "coin" ? Math.sin(tick / 10 + e.index) * 1.5 : 0;
    ctx.drawImage(renderSprite(s), x, y + bob);
  }

  // bots
  for (const b of sim.bots) {
    if (!b.alive && b.dying <= 0) continue;
    const x = Math.round(b.pos.x - 8 - cx);
    const y = Math.round(b.pos.y - 16 - cy);
    if (!b.alive) {
      ctx.save();
      ctx.translate(x + 8, y + 16);
      ctx.scale(1.3, 0.4);
      ctx.drawImage(renderSprite(b.bot), -8, -16);
      ctx.restore();
      continue;
    }
    if (b.dir === -1) {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(renderSprite(b.bot), 0, 0);
      ctx.restore();
    } else ctx.drawImage(renderSprite(b.bot), x, y);
  }

  // player (blink during i-frames)
  const p = sim.player;
  if (p.iframes === 0 || Math.floor(tick / 4) % 2 === 0) {
    const sprite = p.onGround ? "dev" : "devjump";
    const img = renderSprite(sprite, avatar);
    const x = Math.round(p.pos.x - 8 - cx);
    const y = Math.round(p.pos.y - 16 - cy);
    if (p.facing === -1) {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else ctx.drawImage(img, x, y);
  }

  ctx.restore();
}
