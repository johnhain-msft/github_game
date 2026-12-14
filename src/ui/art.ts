/**
 * Procedural 8-bit backdrops (480x270 logical px) — painter functions with
 * deterministic integer-hash randomness, so every scene renders identically
 * and screenshots are comparable. Zero assets.
 */

type Ctx = CanvasRenderingContext2D;
type Painter = (ctx: Ctx, w: number, h: number) => void;

function rect(
  ctx: Ctx,
  c: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const hx = (seed: number, i: number, range: number): number =>
  (((seed * 7919 + i * 104729 + 13) % range) + range) % range;

function sky(
  ctx: Ctx,
  w: number,
  h: number,
  top: string,
  bottom: string,
): void {
  rect(ctx, top, 0, 0, w, h * 0.6);
  rect(ctx, bottom, 0, h * 0.6, w, h * 0.4);
}

function stars(
  ctx: Ctx,
  w: number,
  h: number,
  seed: number,
  n: number,
  color = "#c9d1d9",
): void {
  for (let i = 0; i < n; i++)
    rect(
      ctx,
      color,
      hx(seed, i, w),
      hx(seed + 1, i * 3, Math.floor(h * 0.55)),
      1,
      1,
    );
}

function skyline(
  ctx: Ctx,
  w: number,
  baseY: number,
  seed: number,
  color: string,
  withWindows?: string,
): void {
  let x = 0,
    i = 0;
  while (x < w) {
    const bw = 18 + hx(seed, i, 26);
    const bh = 20 + hx(seed + 2, i, 52);
    rect(ctx, color, x, baseY - bh, bw, bh);
    if (i % 3 === 0) rect(ctx, color, x + bw / 3, baseY - bh - 6, bw / 4, 6);
    if (withWindows)
      for (let wy = baseY - bh + 4; wy < baseY - 6; wy += 8)
        for (let wx = x + 3; wx < x + bw - 4; wx += 7)
          if (hx(seed + 3, wx * 31 + wy, 10) > 6)
            rect(ctx, withWindows, wx, wy, 2, 3);
    x += bw + 3 + hx(seed + 4, i, 6);
    i++;
  }
}

function mist(
  ctx: Ctx,
  w: number,
  h: number,
  seed: number,
  color: string,
  bands: number,
): void {
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < bands; i++) {
    const y = h * 0.45 + hx(seed, i, Math.floor(h * 0.5));
    rect(ctx, color, 0, y, w, 3 + hx(seed + 1, i, 5));
  }
  ctx.globalAlpha = 1;
}

export const BACKDROPS: Record<string, Painter> = {
  foundry(ctx, w, h) {
    // furnace dusk: ember sky, gantry cranes, crate silhouettes
    sky(ctx, w, h, "#1c0f0a", "#2e160c");
    rect(ctx, "#e3b341", 40, 30, 10, 10); // furnace glow on the horizon haze
    ctx.globalAlpha = 0.35;
    rect(ctx, "#db6d28", 0, h * 0.5, w, 4);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 26; i++)
      rect(
        ctx,
        "#f85149",
        hx(61, i * 3, w),
        hx(62, i, Math.floor(h * 0.5)),
        1,
        1,
      ); // embers
    // gantry cranes
    for (let g = 0; g < 3; g++) {
      const x = 40 + g * 150 + hx(63, g, 40);
      rect(ctx, "#0d1117", x, h * 0.3, 6, h * 0.5);
      rect(ctx, "#0d1117", x - 44, h * 0.3, 110, 5);
      rect(ctx, "#0d1117", x + 56, h * 0.3 + 5, 2, 24);
      rect(ctx, "#e3b341", x + 52, h * 0.3 + 29, 10, 8); // hanging crate
    }
    // crate stacks along the ground line
    for (let i = 0; i < 9; i++) {
      const x = hx(67, i * 5, w);
      const hh = 10 + hx(68, i, 18);
      rect(ctx, "#161b22", x, h * 0.8 - hh, 22, hh);
      rect(ctx, "#21262d", x, h * 0.8 - hh, 22, 3);
    }
    rect(ctx, "#0d1117", 0, h * 0.8, w, h * 0.2);
    mist(ctx, w, h, 69, "#db6d28", 3);
  },
  spire(ctx, w, h) {
    // enterprise altitude: thin air, one monolith, clouds BELOW you
    sky(ctx, w, h, "#0a0f24", "#141833");
    stars(ctx, w, h, 71, 70);
    // the monolith with its window ledger
    rect(ctx, "#0d1117", w * 0.62, 20, 64, h * 0.75);
    rect(ctx, "#161b22", w * 0.62 - 8, 20, 8, h * 0.75);
    for (let wy = 30; wy < h * 0.72; wy += 9)
      for (let wx = 0; wx < 7; wx++)
        if (hx(73, wx * 131 + wy, 10) > 5)
          rect(
            ctx,
            hx(74, wx * 17 + wy, 10) > 8 ? "#bc8cff" : "#58a6ff",
            w * 0.62 + 5 + wx * 8,
            wy,
            3,
            4,
          );
    rect(ctx, "#bc8cff", w * 0.62 + 28, 8, 4, 12); // spire antenna
    // sibling towers, further off
    skyline(ctx, w * 0.5, h * 0.82, 77, "#0d1117", "#30363d");
    // cloud deck below the floors
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < 8; i++)
      rect(
        ctx,
        "#2e2d52",
        hx(79, i * 7, w) - 20,
        h * 0.78 + hx(80, i, 30),
        60 + hx(81, i, 50),
        5,
      );
    ctx.globalAlpha = 1;
  },
  academy(ctx, w, h) {
    // campus dusk: arched cloisters, fiber-optic ivy, drifting glyph motes
    sky(ctx, w, h, "#07222b", "#0c3340");
    stars(ctx, w, h, 83, 30, "#39c5cf");
    // cloister arches
    for (let a = 0; a < 6; a++) {
      const x = 16 + a * 80;
      rect(ctx, "#0d1117", x, h * 0.45, 56, h * 0.4);
      rect(ctx, "#07222b", x + 8, h * 0.5, 40, h * 0.3);
      rect(ctx, "#39c5cf", x + 26, h * 0.42, 4, 4); // lamp in the arch crown
    }
    // fiber ivy strands climbing the columns
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 18; i++) {
      const x = hx(85, i * 11, w);
      for (let s = 0; s < 9; s++)
        rect(
          ctx,
          s % 2 ? "#3fb950" : "#39c5cf",
          x + hx(86, s + i, 5) - 2,
          h * 0.45 + s * 9,
          2,
          5,
        );
    }
    ctx.globalAlpha = 1;
    // glyph motes
    for (let i = 0; i < 14; i++)
      rect(
        ctx,
        "#f0f6fc",
        hx(87, i * 13, w),
        hx(88, i, Math.floor(h * 0.4)),
        2,
        2,
      );
    rect(ctx, "#0d1117", 0, h * 0.85, w, h * 0.15);
  },
  citadel(ctx, w, h) {
    // the Syndicate's tower: near-black, one red core line, data rain
    sky(ctx, w, h, "#0a0508", "#140a10");
    stars(ctx, w, h, 89, 16, "#6e7681");
    // the black tower, drinking light
    rect(ctx, "#05070a", w * 0.4, 10, 90, h * 0.85);
    rect(ctx, "#0d1117", w * 0.4 - 10, h * 0.3, 10, h * 0.55);
    rect(ctx, "#0d1117", w * 0.4 + 90, h * 0.45, 10, h * 0.4);
    // the core line
    rect(ctx, "#f85149", w * 0.4 + 43, 14, 3, h * 0.8);
    ctx.globalAlpha = 0.5;
    rect(ctx, "#f85149", w * 0.4 + 40, 14, 9, 4);
    ctx.globalAlpha = 1;
    // data rain
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 26; i++) {
      const x = hx(91, i * 7, w);
      rect(ctx, "#f85149", x, hx(92, i, h), 1, 5 + hx(93, i, 8));
    }
    ctx.globalAlpha = 1;
    // broken marketplace stalls at the base
    for (let i = 0; i < 6; i++) {
      const x = hx(95, i * 9, w);
      rect(ctx, "#161b22", x, h * 0.84 - hx(96, i, 8), 26, 12);
    }
    rect(ctx, "#05070a", 0, h * 0.88, w, h * 0.12);
  },
  street(ctx, w, h) {
    sky(ctx, w, h, "#0b1d3a", "#122a4d");
    stars(ctx, w, h, 7, 50);
    rect(ctx, "#e3b341", w - 70, 24, 18, 18); // moon
    rect(ctx, "#0b1d3a", w - 66, 20, 12, 12);
    skyline(ctx, w, h * 0.78, 11, "#0d1117", "#e3b341");
    skyline(ctx, w, h * 0.9, 23, "#161b22", "#58a6ff");
    mist(ctx, w, h, 5, "#30363d", 4);
  },
  bedroom(ctx, w, h) {
    rect(ctx, "#2d2436", 0, 0, w, h);
    rect(ctx, "#241d2e", 0, 0, w, 24); // ceiling shadow
    rect(ctx, "#1f1a28", 0, h - 36, w, 36); // floor shadow
    // window with the city outside (buildings drawn inside the frame only)
    rect(ctx, "#6e4a2f", 56, 96, 112, 8);
    rect(ctx, "#6e4a2f", 56, 96, 6, 86);
    rect(ctx, "#6e4a2f", 162, 96, 6, 86);
    rect(ctx, "#6e4a2f", 56, 176, 112, 6);
    rect(ctx, "#0b1d3a", 62, 104, 100, 72);
    for (let i = 0; i < 6; i++) {
      const bw = 10 + hx(31, i, 10);
      const bh = 18 + hx(33, i, 30);
      const x = 66 + i * 16;
      rect(ctx, "#0d1117", x, 176 - bh, bw, bh);
      if (hx(35, i, 10) > 4) rect(ctx, "#e3b341", x + 2, 182 - bh, 2, 3);
    }
    rect(ctx, "#e3b341", 148, 112, 7, 7); // moon in the window
    // posters
    rect(ctx, "#163a5f", 210, 104, 46, 32);
    rect(ctx, "#58a6ff", 216, 110, 32, 4);
    rect(ctx, "#58a6ff", 216, 118, 24, 3);
    rect(ctx, "#3a2a4d", 280, 98, 38, 48);
    rect(ctx, "#bc8cff", 286, 106, 26, 3);
    rect(ctx, "#bc8cff", 286, 114, 26, 3);
    rect(ctx, "#bc8cff", 286, 122, 16, 3);
    // moving boxes stacked by the wall, on the floor line
    rect(ctx, "#8a6a44", 356, h - 62, 40, 28);
    rect(ctx, "#a8824f", 356, h - 62, 40, 6);
    rect(ctx, "#8a6a44", 380, h - 86, 30, 24);
    rect(ctx, "#a8824f", 380, h - 86, 30, 5);
    rect(ctx, "#f0f6fc", 362, h - 52, 18, 4); // packing label
  },
  versionia(ctx, w, h) {
    sky(ctx, w, h, "#101b2e", "#15233b");
    stars(ctx, w, h, 13, 40);
    // giant commit-graph constellation
    ctx.globalAlpha = 0.5;
    let px = 20,
      py = 50;
    for (let i = 0; i < 14; i++) {
      const nx = px + 24 + hx(17, i, 16);
      const ny = 36 + hx(19, i, 60);
      rect(ctx, "#3fb950", px, py, 4, 4);
      const steps = 6;
      for (let s2 = 0; s2 < steps; s2++)
        rect(
          ctx,
          "#2b4a3a",
          px + ((nx - px) * s2) / steps,
          py + ((ny - py) * s2) / steps,
          2,
          2,
        );
      px = nx;
      py = ny;
      if (px > w - 30) break;
    }
    ctx.globalAlpha = 1;
    skyline(ctx, w, h * 0.85, 37, "#0d1117", "#3fb950");
    mist(ctx, w, h, 41, "#1f6feb", 3);
  },
  caves(ctx, w, h) {
    rect(ctx, "#120f1c", 0, 0, w, h);
    for (let i = 0; i < 30; i++) {
      const x = hx(43, i, w);
      rect(ctx, "#1d1930", x, 0, 6 + hx(44, i, 10), 20 + hx(45, i, 40)); // stalactites
    }
    for (let i = 0; i < 20; i++)
      rect(
        ctx,
        "#f85149",
        hx(47, i * 7, w),
        h * 0.3 + hx(48, i, Math.floor(h * 0.5)),
        2,
        2,
      ); // conflict embers
    mist(ctx, w, h, 49, "#8957e5", 5);
  },
  archive(ctx, w, h) {
    rect(ctx, "#15121e", 0, 0, w, h);
    // empty shelves
    for (let row = 0; row < 3; row++) {
      const y = 40 + row * 55;
      rect(ctx, "#262033", 20, y, w - 40, 6);
      for (let i = 0; i < 9; i++) {
        const x = 30 + i * 48;
        if (hx(53 + row, i, 10) > 6)
          rect(ctx, "#3a3450", x, y - 22, 10, 22); // the few surviving books
        else rect(ctx, "#0d1117", x, y - 22, 12, 22); // gaps where history was eaten
      }
    }
    for (let i = 0; i < 16; i++)
      rect(ctx, "#e3b341", hx(59, i * 3, w), hx(61, i, h), 2, 2); // floating crumbs of commits
  },
  tower(ctx, w, h) {
    sky(ctx, w, h, "#0e1626", "#15223a");
    skyline(ctx, w, h * 0.65, 67, "#131c2e", "#6e7681");
    // the tower interior: columns + glass
    for (let i = 0; i < 6; i++) rect(ctx, "#1b2940", 30 + i * 80, 0, 10, h);
    for (let i = 0; i < 12; i++) rect(ctx, "#223354", 0, 20 + i * 22, w, 2);
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 10; i++)
      rect(ctx, "#58a6ff", hx(71, i, w), hx(73, i * 5, h), 14, 2); // status LEDs
    ctx.globalAlpha = 1;
  },
  penthouse(ctx, w, h) {
    sky(ctx, w, h, "#180f1c", "#241427");
    stars(ctx, w, h, 83, 60, "#f85149");
    skyline(ctx, w, h * 0.92, 89, "#0d1117", "#f85149");
    // red audit lights sweeping
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 4; i++) rect(ctx, "#f85149", i * 130 + 20, 0, 26, h);
    ctx.globalAlpha = 1;
  },
  commons(ctx, w, h) {
    sky(ctx, w, h, "#0c1b24", "#12303c");
    stars(ctx, w, h, 91, 30, "#39c5cf");
    // neon lab signage
    skyline(ctx, w, h * 0.82, 97, "#0d1117", "#39c5cf");
    ctx.globalAlpha = 0.5;
    rect(ctx, "#39c5cf", 60, 40, 60, 4);
    rect(ctx, "#bc8cff", 150, 60, 40, 4);
    rect(ctx, "#3fb950", 300, 36, 70, 4);
    ctx.globalAlpha = 1;
    mist(ctx, w, h, 101, "#39c5cf", 4);
  },
  slop(ctx, w, h) {
    sky(ctx, w, h, "#1c1a10", "#2a2412");
    // dripping slop
    for (let i = 0; i < 26; i++) {
      const x = hx(103, i, w);
      rect(ctx, "#4d3f14", x, 0, 8 + hx(107, i, 10), 14 + hx(109, i, 46));
      rect(ctx, "#6e5a1d", x + 2, 10 + hx(109, i, 46), 4, 8);
    }
    skyline(ctx, w, h * 0.9, 113, "#15130a", "#d29922");
    mist(ctx, w, h, 127, "#6e5a1d", 5);
  },
};

const cache = new Map<string, HTMLCanvasElement>();

export function renderBackdrop(
  key: string,
  w = 480,
  h = 270,
): HTMLCanvasElement {
  const k = `${key}:${w}x${h}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const painter = BACKDROPS[key] ?? BACKDROPS.street;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  painter(ctx, w, h);
  cache.set(k, c);
  return c;
}
