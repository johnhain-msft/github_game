/**
 * Live-AI client: candidate ordering, probe fallback across origins, and
 * the watcher that lets the companion be started mid-game.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const COMPANION = "http://localhost:8731";

type FetchStub = (url: string) => Promise<{ json: () => Promise<unknown> }>;

function stubWindow(search = "", origin = "http://localhost:5173"): void {
  (globalThis as { window?: unknown }).window = {
    location: { search, origin },
  };
}

async function freshAi() {
  vi.resetModules();
  return import("../src/ui/ai");
}

describe("ai candidates", () => {
  it("probes same-origin first, then the companion port", async () => {
    const { aiCandidates } = await freshAi();
    expect(aiCandidates("", "http://localhost:5173")).toEqual(["", COMPANION]);
  });

  it("skips the companion fallback when the page IS the companion", async () => {
    const { aiCandidates } = await freshAi();
    expect(aiCandidates("", COMPANION)).toEqual([""]);
  });

  it("honors a ?ai=<port> override first and ignores junk", async () => {
    const { aiCandidates } = await freshAi();
    expect(aiCandidates("?ai=8732", "http://localhost:5173")).toEqual([
      "http://localhost:8732",
      "",
      COMPANION,
    ]);
    expect(aiCandidates("?ai=lol", "http://localhost:5173")).toEqual([
      "",
      COMPANION,
    ]);
  });
});

describe("probeAi + aiChat routing", () => {
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
    vi.unstubAllGlobals();
  });

  it("falls back to the companion port and routes chat there", async () => {
    stubWindow();
    const calls: string[] = [];
    vi.stubGlobal("fetch", ((url: string) => {
      calls.push(String(url));
      if (String(url).startsWith(COMPANION)) {
        const body = String(url).endsWith("/ai/health")
          ? { ok: true, model: "gpt-4o-mini" }
          : { content: "hi", tokens: 3 };
        return Promise.resolve({ ok: true, json: async () => body });
      }
      return Promise.reject(new Error("not listening"));
    }) as FetchStub);

    const ai = await freshAi();
    const st = await ai.probeAi();
    expect(st).toEqual({ live: true, found: true, model: "gpt-4o-mini" });
    expect(ai.aiStatus().live).toBe(true);

    await ai.aiChat([{ role: "user", content: "yo" }]);
    expect(calls).toEqual([
      "/ai/health",
      `${COMPANION}/ai/health`,
      `${COMPANION}/ai/chat`,
    ]);
  });

  it("ignores a static server that answers 200 without the companion shape", async () => {
    stubWindow();
    vi.stubGlobal("fetch", (() =>
      Promise.resolve({ json: async () => ({}) })) as FetchStub);
    const ai = await freshAi();
    const st = await ai.probeAi();
    expect(st.live).toBe(false);
  });

  it("reports a found-but-logged-out companion as found, not live", async () => {
    stubWindow("", COMPANION);
    vi.stubGlobal("fetch", (() =>
      Promise.resolve({
        json: async () => ({ ok: false, model: "gpt-4o-mini" }),
      })) as FetchStub);
    const ai = await freshAi();
    const st = await ai.probeAi();
    expect(st).toEqual({ live: false, found: true, model: "gpt-4o-mini" });
  });
});

describe("setupSteps (guided-setup checklist)", () => {
  it("offline: points at the clone+run step, everything else pending", async () => {
    const { setupSteps, REPO_URL } = await freshAi();
    const steps = setupSteps({ live: false, found: false, model: "" });
    expect(steps.map((s) => s.state)).toEqual(["now", "todo", "todo"]);
    expect(steps[0].cmds).toEqual([
      `git clone ${REPO_URL}.git`,
      "node github_game/play-ai.mjs",
    ]);
  });

  it("companion found but logged out: login becomes the active step", async () => {
    const { setupSteps } = await freshAi();
    const steps = setupSteps({ live: false, found: true, model: "" });
    expect(steps.map((s) => s.state)).toEqual(["done", "now", "todo"]);
    expect(steps[0].cmds).toEqual([]);
    expect(steps[1].cmds).toEqual(["gh auth login"]);
  });

  it("live: every step done, no commands left, model named", async () => {
    const { setupSteps } = await freshAi();
    const steps = setupSteps({ live: true, found: true, model: "gpt-4o-mini" });
    expect(steps.map((s) => s.state)).toEqual(["done", "done", "done"]);
    expect(steps.flatMap((s) => s.cmds)).toEqual([]);
    expect(steps[2].detail).toContain("gpt-4o-mini");
  });
});

describe("watchAi", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    delete (globalThis as { window?: unknown }).window;
    vi.unstubAllGlobals();
  });

  it("notices the companion starting mid-game, then stops when told", async () => {
    stubWindow("", COMPANION);
    let live = false;
    vi.stubGlobal("fetch", (() =>
      Promise.resolve({
        json: async () => ({ ok: live, model: live ? "m" : "" }),
      })) as FetchStub);

    const ai = await freshAi();
    const seen: boolean[] = [];
    const stop = ai.watchAi((st) => seen.push(st.live));

    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual([false]);

    live = true; // player runs play-ai.mjs / gh auth login
    await vi.advanceTimersByTimeAsync(4000);
    expect(seen).toEqual([false, true]);

    stop();
    await vi.advanceTimersByTimeAsync(120000);
    expect(seen).toEqual([false, true]);
  });
});
