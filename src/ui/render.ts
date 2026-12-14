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
  foundry: { base: "#241a14", alt: "#1f1611", accent: "#432a18" },
  spire: { base: "#1b1b2e", alt: "#171727", accent: "#2e2d52" },
  academy: { base: "#10262b", alt: "#0d2126", accent: "#1a434c" },
  citadel: { base: "#200f14", alt: "#1a0c10", accent: "#3a1420" },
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

/** named cast members get their own faces; everyone else gets the generic npc */
const NPC_SPRITES: Record<string, string> = {
  mona: "npcmona",
  dex: "npcdex",
  roy: "npcroy",
  momnote: "notespr",
  archivist: "npcghost",
  pip: "npcpip",
  gardener: "npcgard",
};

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
      return NPC_SPRITES[(spec as { npc?: string }).npc ?? ""] ?? "npc";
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

/** grounding shadow — the single cheapest trick for making sprites feel alive */
function shadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
): void {
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#01040a";
  ctx.beginPath();
  ctx.ellipse(cx, cy, w, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export interface SceneExtras {
  avatar: Avatar & { style?: number };
  equippedSprites: string[];
  /** placed decor ids — rendered only in the home level */
  placedDecor: string[];
  /** entity indexes crowned with the quest “!” beacon (prologue guidance) */
  markers?: Set<number>;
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
      else if (k === "window") {
        ctx.drawImage(renderSprite("windowwall"), x, y);
        // some windows are lit from inside, breathing slowly — people live here
        if ((tx * 31 + ty * 17) % 5 < 2) {
          ctx.fillStyle = `rgba(227, 179, 65, ${0.1 + 0.06 * Math.sin(tick / 40 + tx * 2.3)})`;
          ctx.fillRect(x + 4, y + 5, 8, 7);
        }
      } else if (k === "crate") ctx.drawImage(renderSprite("crate"), x, y);
      else if (k === "desk") ctx.drawImage(renderSprite("deskt"), x, y);
      else if (k === "plant") ctx.drawImage(renderSprite("plantbig"), x, y);
      else if (k === "lamp") {
        // flickering halo under every streetlamp
        const flick = 0.16 + 0.07 * Math.sin(tick / 9 + tx * 3.1);
        const grad = ctx.createRadialGradient(
          x + 8,
          y + 5,
          2,
          x + 8,
          y + 5,
          15,
        );
        grad.addColorStop(0, `rgba(227, 179, 65, ${flick})`);
        grad.addColorStop(1, "rgba(227, 179, 65, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(x - 8, y - 10, 32, 28);
        ctx.drawImage(renderSprite("lamppost"), x, y);
      } else if (k === "hazard") ctx.drawImage(renderSprite("spike"), x, y);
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
      shadow(ctx, x + 8, y + 16, 6 + Math.sin(tick / 12 + e.index));
      ctx.drawImage(renderSprite(enc?.enemy.sprite ?? "ghost"), x, y + bob);
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(tick / 8);
      ctx.fillStyle = "#f85149";
      ctx.fillRect(x + 2, y + 15 + bob, 12, 2);
      ctx.globalAlpha = 1;
      continue;
    }
    const s = spriteForEntity(e.spec.kind, e.spec);
    if (!s) continue;
    if (e.spec.kind === "coin") {
      // spin: width squashes through a full turn, shadow breathes with it
      const ph = Math.abs(Math.sin(tick / 14 + e.index * 0.9));
      const w = Math.max(4, Math.round(16 * (0.3 + 0.7 * ph)));
      const bob = Math.sin(tick / 10 + e.index) * 1.5;
      shadow(ctx, x + 8, y + 14, 2 + 2 * ph);
      ctx.drawImage(renderSprite(s), x + (16 - w) / 2, y + bob, w, 16);
      continue;
    }
    if (e.spec.kind === "npc" && s !== "notespr") {
      // idle sway, offset per person so the street never moves in lockstep
      const bob = Math.round(Math.sin(tick / 16 + e.index * 1.3));
      shadow(ctx, x + 8, y + 15, 5);
      ctx.drawImage(renderSprite(s), x, y + bob);
      continue;
    }
    ctx.drawImage(renderSprite(s), x, y);
  }

  // ambient drift — mist, ash, neon flecks, depending on the district
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = theme.accent;
  for (let i = 0; i < 26; i++) {
    const seedX = (i * 7919 + 13) % (lvl.width * TILE);
    const seedY = (i * 104729 + 7) % (lvl.height * TILE);
    const px = (seedX + tick * (0.1 + (i % 3) * 0.08)) % (lvl.width * TILE);
    const py =
      (seedY + Math.sin((tick + i * 37) / 90) * 6 + lvl.height * TILE) %
      (lvl.height * TILE);
    const sx = px - cx;
    const sy = py - cy;
    if (sx >= 0 && sx < VIEW_W && sy >= 0 && sy < VIEW_H)
      ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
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

  // quest beacons: a bouncing golden “!” over the current objective's entity,
  // drawn above marquees so “where do I go?” always has a visible answer
  if (extras.markers?.size) {
    ctx.font = "bold 9px 'Courier New', monospace";
    ctx.textAlign = "center";
    for (const e of lvl.entities) {
      if (!extras.markers.has(e.index)) continue;
      if (sim.used.has(e.index) || sim.cleared.has(e.index)) continue;
      const x = e.tx * TILE + TILE / 2 - cx;
      const y = e.ty * TILE - cy;
      if (x < -TILE || x > VIEW_W + TILE || y < -TILE || y > VIEW_H + TILE)
        continue;
      const hop = e.spec.kind === "door" && e.spec.label ? 16 : 4;
      const bob = Math.round(Math.sin(tick / 9) * 2);
      ctx.fillStyle = "#0d1117";
      ctx.fillRect(x - 4, y - hop - 12 + bob, 9, 11);
      ctx.strokeStyle = "#e3b341";
      ctx.strokeRect(x - 3.5, y - hop - 11.5 + bob, 8, 10);
      ctx.fillStyle = "#e3b341";
      ctx.fillText("!", x + 0.5, y - hop - 4 + bob);
    }
  }

  // bots: a little skitter-hop as they patrol, grounded by a shadow
  for (let i = 0; i < sim.bots.length; i++) {
    const b = sim.bots[i];
    if (!b.alive) continue;
    const x = Math.round(b.pos.x - 8 - cx);
    const hop = (Math.floor(tick / 7) + i) % 2;
    const y = Math.round(b.pos.y - 8 - cy) - hop;
    shadow(ctx, x + 8, Math.round(b.pos.y - cy) + 7, 5 - hop);
    if (b.dir.x < 0) {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(renderSprite(b.bot), 0, 0);
      ctx.restore();
    } else ctx.drawImage(renderSprite(b.bot), x, y);
  }

  // the companion: a player-built agent trotting along, named like a pet
  if (sim.companion) {
    const c = sim.companion;
    const x = Math.round(c.pos.x - 8 - cx);
    const hop = c.moving ? Math.floor(c.walk * 2) % 2 : 0;
    const bob = c.moving ? 0 : Math.sin(tick / 24) > 0.5 ? 1 : 0;
    const y = Math.round(c.pos.y - 9 - cy) - hop + bob;
    shadow(ctx, x + 8, Math.round(c.pos.y - cy) + 5, c.moving ? 5 : 4);
    const img = renderSprite("agentbot", {
      skin: 0,
      hair: 0,
      jacket: c.spec.palette,
    });
    if (c.facing === "left") {
      ctx.save();
      ctx.translate(x + 16, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else ctx.drawImage(img, x, y);
    // name tag, marquee-plate style
    ctx.font = "6px 'Courier New', monospace";
    ctx.textAlign = "center";
    const tag = c.spec.name.slice(0, 12).toUpperCase();
    const w = tag.length * 4 + 6;
    ctx.fillStyle = "rgba(13, 17, 23, 0.8)";
    ctx.fillRect(x + 8 - w / 2, y - 7, w, 7);
    ctx.fillStyle = "#39c5cf";
    ctx.fillText(tag, x + 8, y - 1.5);
  }

  // the Dev (blink during i-frames). Walking: torso bob + alternating 1px leg
  // lifts — an actual step cycle. Idle: a slow breath (head settles 1px).
  const p = sim.player;
  if (p.iframes === 0 || Math.floor(tick / 4) % 2 === 0) {
    const img = renderDev(p.facing, extras.avatar, extras.equippedSprites);
    const px = Math.round(p.pos.x - 8 - cx);
    const py = Math.round(p.pos.y - 11 - cy);
    shadow(ctx, px + 8, py + 16, p.moving ? 5.5 : 5);
    if (p.moving) {
      const bob = Math.round(Math.sin(p.walk * 2.2));
      const phase = Math.floor(p.walk * 2) % 2;
      ctx.drawImage(img, 0, 0, 16, 11, px, py + bob, 16, 11);
      ctx.drawImage(
        img,
        0,
        11,
        8,
        5,
        px,
        py + 11 + bob - (phase ? 1 : 0),
        8,
        5,
      );
      ctx.drawImage(
        img,
        8,
        11,
        8,
        5,
        px + 8,
        py + 11 + bob - (phase ? 0 : 1),
        8,
        5,
      );
    } else {
      const breath = Math.sin(tick / 36) > 0.6 ? 1 : 0;
      ctx.drawImage(img, 0, 0, 16, 8, px, py + breath, 16, 8);
      ctx.drawImage(img, 0, 8, 16, 8, px, py + 8, 16, 8);
    }
  }

  ctx.restore();
}
