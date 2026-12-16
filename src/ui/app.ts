/**
 * App orchestrator: scenes (title → intro → the town and districts), the
 * fixed-timestep loop, event routing, progression + rewards, trophies, and the
 * debug handles that make automated playtesting possible (window.__app / __game).
 */

import { playEncounter, type EncounterState } from "../engine/encounter";
import {
  DT,
  clearGate,
  createSim,
  killBot,
  retreatFromBot,
  retreatFromGate,
  step,
  type Sim,
} from "../engine/physics";
import {
  POWERS,
  gradeRun,
  guiReady,
  hasPower,
  levelForXp,
  maxHearts,
  noteMastery,
  unlockCosmetic,
  unlockDecor,
  type SaveData,
  type TrophyData,
} from "../engine/progress";
import { entityKey, parseLevel } from "../engine/tilemap";
import { IDLE_INPUT, type InputSample, type StepEvent } from "../engine/types";
import { cosmeticById, decorById, rewardsForLevel } from "../game/rewards";
import { MODULES } from "../engine/agents";
import { unlockModule } from "../engine/progress";
import { loadSave, persistSave, wipeSave } from "../game/state";
import {
  ACT_INTROS,
  ENDINGS,
  ENDING_TITLES,
  HOW_TO_PLAY,
  INTRO,
  WORLD_CLEAR,
} from "../game/story";
import { currentQuest, questMarkers } from "../game/quests";
import { npcDialogue, streetNotice } from "../game/npcs";
import {
  ALL_ENCOUNTERS,
  ALL_LEVELS,
  COMING_SOON,
  WORLDS,
  actComplete,
  validateContent,
  worldOf,
} from "../game/worlds/registry";
import { aiStatus, watchAi } from "./ai";
import { audio } from "./audio";
import { Hud } from "./hud";
import { Modals } from "./modals";
import {
  VIEW_H,
  VIEW_W,
  drawCrispText,
  drawScene,
  hazardTheme,
  updateCamera,
  type Camera,
} from "./render";
import { Terminal } from "./terminal";

interface RunStats {
  startTime: number;
  heartsLost: number;
  hintsUsed: number;
  transcript: string[];
  lessons: Set<string>;
}

function levelSeed(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 131 + ch.charCodeAt(0)) >>> 0;
  return h || 1;
}

export class App {
  save: SaveData;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  /** device-resolution text layer over the pixel canvas (readable marquees) */
  private labelCanvas: HTMLCanvasElement;
  private lctx: CanvasRenderingContext2D;
  private sim: Sim | null = null;
  private cam: Camera = { x: 0, y: 0 };
  private keys = new Set<string>();
  private interactPressed = false;
  private terminal: Terminal;
  private modals: Modals;
  private hud: Hud;
  private titleEl: HTMLElement;
  private toastEl: HTMLElement;
  private hearts = 2;
  private levelId = "street";
  private run: RunStats = this.freshRun();
  private tick = 0;
  private shake = 0;
  /** last quest banner shown — a change gets a toast + jingle so steps never go unnoticed */
  private lastQuest: string | null | undefined;
  private markers = new Set<number>();
  private acc = 0;
  private last = 0;
  private reducedMotion = false;

  constructor(root: HTMLElement) {
    this.save = loadSave();
    root.innerHTML = "";
    const stage = document.createElement("div");
    stage.id = "stage";
    root.appendChild(stage);
    this.canvas = document.createElement("canvas");
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.canvas.id = "game-canvas";
    stage.appendChild(this.canvas);
    this.ctx = this.canvas.getContext("2d")!;
    this.labelCanvas = document.createElement("canvas");
    this.labelCanvas.id = "label-canvas";
    stage.appendChild(this.labelCanvas);
    this.lctx = this.labelCanvas.getContext("2d")!;
    this.hud = new Hud(
      stage,
      () => this.openMap(),
      () => this.modals.dialogue("HOW TO PLAY", HOW_TO_PLAY),
      () => {
        if (!this.terminal.isOpen && !this.modals.isOpen)
          this.modals.aiSetup(aiStatus());
      },
    );
    this.terminal = new Terminal(stage);
    this.modals = new Modals(stage);
    this.modals.decorateCb = () =>
      this.modals.decorate(this.save, () => this.persist());
    this.toastEl = document.createElement("div");
    this.toastEl.id = "toasts";
    stage.appendChild(this.toastEl);
    this.titleEl = document.createElement("div");
    this.titleEl.id = "title-screen";
    this.buildTitle();
    stage.appendChild(this.titleEl);
    this.reducedMotion =
      typeof matchMedia !== "undefined" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    audio.init();
    audio.play("title");
    this.hud.setAi(false, "");
    // keep probing so the companion can be started (or gh logged in) mid-game
    let aiKnown = false;
    let aiWasLive = false;
    watchAi((st) => {
      this.hud.setAi(st.live, st.model);
      this.modals.aiTick(st);
      if (aiKnown && st.live !== aiWasLive) {
        const aiNames = WORLDS.filter((w) => w.aiGraded)
          .map((w) => w.name)
          .join(" & ");
        this.toast(
          st.live
            ? `⚡ Copilot link LIVE (${st.model}) — ${aiNames} just unsealed`
            : `Copilot link lost — ${aiNames} mists over`,
        );
      }
      aiKnown = true;
      aiWasLive = st.live;
    });
    this.installDebugHandles();
    requestAnimationFrame((t) => {
      this.last = t;
      requestAnimationFrame((t2) => this.frame(t2));
    });
  }

  private freshRun(): RunStats {
    return {
      startTime: 0,
      heartsLost: 0,
      hintsUsed: 0,
      transcript: [],
      lessons: new Set(),
    };
  }

  private buildTitle(): void {
    this.titleEl.innerHTML = `
      <div class="title-art">
        <div class="title-logo">PUSH <span>TO</span> START</div>
        <div class="title-sub">an 8-bit quest through git, GitHub &amp; Copilot</div>
        <div class="title-story">rogue AIs took the marketplace. a junior dev takes it back.</div>
        <button class="title-btn">▸ PUSH TO START ◂</button>
        <div class="title-hint">WASD/arrows walk · E talk &amp; use · M map</div>
        <div class="title-reset"><button class="title-wipe">reset save</button></div>
      </div>`;
    this.titleEl
      .querySelector(".title-btn")!
      .addEventListener("click", () => this.start());
    this.titleEl.querySelector(".title-wipe")!.addEventListener("click", () => {
      if (confirm("Erase all progress?")) {
        wipeSave();
        location.reload();
      }
    });
  }

  private start(): void {
    this.titleEl.classList.add("hidden");
    if (!this.save.seenIntro) {
      this.modals.intro(this.save, () => {
        this.modals.dialogue("DEVTOWN", INTRO, () => {
          this.save.seenIntro = true;
          this.persist();
          this.enterLevel("home");
        });
      });
    } else {
      this.enterLevel("street");
    }
  }

  /** `from`: where we came from — on the street we spawn at that door instead of mid-map */
  enterLevel(id: string, from?: string): void {
    const data = ALL_LEVELS[id];
    if (!data) {
      this.toast(`unknown level ${id}`);
      return;
    }
    this.levelId = id;
    const parsed = parseLevel(data);
    if (id === "street" && from) {
      const door = parsed.entities.find(
        (e) => e.spec.kind === "door" && e.spec.target === from,
      );
      if (door)
        parsed.spawn = { x: door.tx * 16 + 8, y: (door.ty + 1) * 16 + 8 };
    }
    // a deployed agent card with an unlocked module walks in with you
    const deployed = this.save.agents.find(
      (a) => a.id === this.save.companion.agentId,
    );
    const companion =
      deployed &&
      !data.noCompanion &&
      deployed.module &&
      this.save.modulesUnlocked.includes(deployed.module)
        ? {
            name: deployed.name,
            module: deployed.module,
            palette:
              deployed.palette ??
              [...deployed.id].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 4,
          }
        : undefined;
    // the tidy module dusts whatever decor is placed in the bedroom
    const tidySpots =
      id === "home"
        ? this.save.decor.placed
            .map((d) => decorById(d))
            .filter((d): d is NonNullable<typeof d> => !!d)
            .map((d) => ({ x: d.at.tx * 16 + 8, y: d.at.ty * 16 + 8 }))
        : [];
    // saves key coins/gates by "tx,ty" (stable across map edits); the sim
    // speaks placement indexes. Translate here, kind-guarded, so a stale key
    // can only ever match the thing it originally meant.
    const indexesFor = (keys: string[] | undefined, kind: string): number[] =>
      (keys ?? [])
        .map(
          (k) =>
            parsed.entities.find(
              (e) => e.spec.kind === kind && entityKey(e) === k,
            )?.index,
        )
        .filter((n): n is number => n !== undefined);
    this.sim = createSim(
      parsed,
      indexesFor(this.save.clearedGates[id], "encounter"),
      levelSeed(id),
      {
        speedMul: hasPower(this.save, "dash") ? 1.15 : 1,
        magnet: hasPower(this.save, "magnet"),
        takenCoins: indexesFor(this.save.coinsTaken[id], "coin"),
        companion,
        tidySpots,
      },
    );
    this.refreshMarkers();
    this.cam = {
      x: this.sim.player.pos.x - VIEW_W / 2,
      y: this.sim.player.pos.y - VIEW_H / 2,
    };
    this.hearts = maxHearts(this.save);
    this.run = this.freshRun();
    this.run.startTime = performance.now();
    audio.play(data.music ?? "world");
    if (id === "street") this.save.flags.q_street = true;
    if (data.intro && !this.save.flags[`intro_${id}`]) {
      this.save.flags[`intro_${id}`] = true;
      this.modals.dialogue(data.name, data.intro);
    }
    // first steps onto Main Street: point straight at the tutorial NPC
    if (
      id === "street" &&
      !this.save.flags.q_recruiter &&
      !this.save.flags.hint_recruiter
    ) {
      this.save.flags.hint_recruiter = true;
      this.modals.dialogue("MAIN STREET", [
        "A bot with a clipboard waves from across the street — the RECRUITER BOT.",
        "Follow the bouncing gold ! marker and press E to talk.",
        "(The ⭑ banner at the top-left always names your next step.)",
      ]);
    }
    // the Syndicate answers cleared districts with escalating street notices
    if (id === "street") {
      const notice = streetNotice(this.save);
      if (notice) {
        this.save.flags[notice.flag] = true;
        this.modals.dialogue(notice.title, notice.pages);
      }
    }
    this.persist();
  }

  /** record a collected coin under its stable "tx,ty" key */
  private noteCoinTaken(index: number): void {
    const e = this.sim?.level.entities.find((x) => x.index === index);
    if (!e) return;
    (this.save.coinsTaken[this.levelId] ??= []).push(entityKey(e));
  }

  private refreshMarkers(): void {
    this.markers = this.sim
      ? questMarkers(this.save, this.levelId, this.sim.level.entities)
      : new Set();
    // the scout module runs ahead to whatever the quest currently points at
    if (this.sim) this.sim.scoutTargets = this.markers;
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    const k = e.key.toLowerCase();
    // key RELEASES must always land, or a key held when an overlay opens
    // stays pressed forever and walks you straight back into the fight
    if (!down) {
      this.keys.delete(k);
      return;
    }
    if (this.terminal.isOpen) {
      if (k === "escape") this.terminal.requestFlee();
      return;
    }
    if (this.modals.isOpen) return;
    if (down && !e.repeat) {
      if (k === "e" || k === "enter") this.interactPressed = true;
      if (k === "m") this.openMap();
    }
    if (
      [
        "w",
        "a",
        "s",
        "d",
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
      ].includes(k)
    ) {
      e.preventDefault();
      this.keys.add(k);
    }
  }

  private sampleInput(): InputSample {
    const s: InputSample = {
      ...IDLE_INPUT,
      left: this.keys.has("a") || this.keys.has("arrowleft"),
      right: this.keys.has("d") || this.keys.has("arrowright"),
      up: this.keys.has("w") || this.keys.has("arrowup"),
      down: this.keys.has("s") || this.keys.has("arrowdown"),
      interactPressed: this.interactPressed,
    };
    this.interactPressed = false;
    return s;
  }

  private openMap(): void {
    if (this.terminal.isOpen || this.modals.isOpen) return;
    this.modals.map(this.save, (target) => this.routeDoor(target));
  }

  private frame(now: number): void {
    this.acc += Math.min((now - this.last) / 1000, 0.25);
    this.last = now;
    const active =
      this.sim &&
      !this.terminal.isOpen &&
      !this.modals.isOpen &&
      this.titleEl.classList.contains("hidden");
    while (this.acc >= DT) {
      this.acc -= DT;
      this.tick++;
      if (active && this.sim) {
        const evs = step(this.sim, this.sampleInput());
        for (const ev of evs) this.onEvent(ev);
        updateCamera(this.cam, this.sim);
        if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.15);
      }
    }
    if (this.sim) {
      const shake = this.reducedMotion ? 0 : this.shake;
      drawScene(
        this.ctx,
        this.sim,
        this.cam,
        {
          avatar: this.save.avatar,
          equippedSprites: this.save.cosmetics.equipped
            .map((id) => cosmeticById(id)?.sprite ?? "")
            .filter(Boolean),
          placedDecor: this.save.decor.placed,
          markers: this.markers,
        },
        this.tick,
        shake,
      );
      // text layer: match the pixel canvas's CSS box at native resolution
      const dpr = window.devicePixelRatio || 1;
      const lw = Math.round(this.canvas.clientWidth * dpr);
      const lh = Math.round(this.canvas.clientHeight * dpr);
      if (this.labelCanvas.width !== lw || this.labelCanvas.height !== lh) {
        this.labelCanvas.width = lw;
        this.labelCanvas.height = lh;
      }
      drawCrispText(this.lctx, this.sim, this.cam, this.tick, shake);
      this.hud.update(
        this.save,
        this.hearts,
        `${ALL_LEVELS[this.levelId].name}`,
      );
      const quest = currentQuest(this.save);
      this.hud.setQuest(quest);
      if (quest !== this.lastQuest) {
        if (quest) {
          this.toast(`⭑ ${quest}`);
          audio.sfx("objective");
        }
        this.lastQuest = quest;
        this.refreshMarkers();
      }
    }
    requestAnimationFrame((t) => this.frame(t));
  }

  private onEvent(ev: StepEvent): void {
    const sim = this.sim!;
    switch (ev.type) {
      case "coin":
        this.save.coins++;
        this.save.xp += 2;
        this.noteCoinTaken(ev.index);
        this.persist();
        audio.sfx("coin");
        this.float("+◉", ev.at.x, ev.at.y);
        break;
      case "companionCoin":
        // the agent did the legwork: coin value, no XP — practice stays yours
        this.save.coins++;
        this.noteCoinTaken(ev.index);
        this.persist();
        audio.sfx("coin");
        this.float("+◉", ev.at.x, ev.at.y);
        break;
      case "companionPing":
        audio.sfx("objective");
        this.float("!", ev.at.x, ev.at.y);
        break;
      case "companionGreet": {
        const who = ev.npc.replace(/[^a-z]/gi, "").toUpperCase() || "FRIEND";
        this.toast(`🤖 beep. hello, ${who}.`);
        break;
      }
      case "companionAlert":
        audio.sfx("sign");
        this.toast("🤖 ⚠ Syndicate skirmisher ahead — fight it or steer wide");
        break;
      case "companionTidy":
        audio.sfx("checkpoint");
        this.float("✦", ev.at.x, ev.at.y);
        break;
      case "checkpoint":
        audio.sfx("checkpoint");
        this.toast("checkpoint ✓");
        break;
      case "hurt": {
        this.hearts--;
        this.run.heartsLost++;
        this.shake = this.reducedMotion ? 0 : 5;
        audio.sfx("hurt");
        // the first hit from each hazard KIND explains itself — damage is
        // never a mystery, and every district's hazard has its own reason
        const hzt = hazardTheme(ALL_LEVELS[this.levelId].backdrop);
        const hintKey =
          ev.cause === "bot" ? "hint_hurt_bot" : `hint_hurt_${hzt.sprite}`;
        if (!this.save.flags[hintKey]) {
          this.save.flags[hintKey] = true;
          this.toast(
            ev.cause === "bot"
              ? "−1 ♥ — patrol bots sting on touch. Steer around them."
              : `−1 ♥ — ${hzt.toast}`,
          );
        }
        if (this.hearts <= 0) {
          this.toast("knocked down — back to the checkpoint, hearts refilled");
          sim.player.pos = { ...sim.checkpoint };
          this.hearts = maxHearts(this.save);
        }
        break;
      }
      case "botFight":
        this.openBotFight(ev.encounterId, ev.botIndex);
        break;
      case "sign":
        audio.sfx("sign");
        this.modals.dialogue("…", ev.text);
        break;
      case "npc": {
        audio.sfx("sign");
        if (ev.npc === "momnote") this.save.flags.q_note = true;
        if (ev.npc === "recruiter") this.save.flags.q_recruiter = true;
        this.persist();
        // named cast members get staged, progress-aware dialogue
        const d = npcDialogue(ev.npc, this.save);
        if (d) this.modals.dialogue(d.title, d.pages);
        else this.modals.dialogue(ev.npc.toUpperCase(), ev.text);
        break;
      }
      case "door":
        audio.sfx("door");
        this.routeDoor(ev.target, ev.locked);
        break;
      case "shop":
        audio.sfx("door");
        this.modals.shop(this.save, () => this.persist());
        break;
      case "mirror":
        audio.sfx("sign");
        this.save.flags.q_mirror = true;
        this.modals.wardrobe(this.save, () => this.persist());
        break;
      case "shelf":
        audio.sfx("sign");
        this.modals.trophies(this.save);
        break;
      case "encounter":
        this.openEncounter(ev.encounterId, ev.index);
        break;
      case "exit":
        this.completeLevel();
        break;
      case "step":
        break;
    }
  }

  routeDoor(target: string, locked?: boolean): void {
    const soon = COMING_SOON.find((c) => c.id === target);
    if (locked || soon) {
      this.modals.dialogue(
        `🔒 ${(soon?.name ?? "SEALED DOOR").toUpperCase()}`,
        soon?.story ?? ["The door is sealed tight. Maybe someday."],
      );
      return;
    }
    if (target === "home" || target === "street") {
      // hub interiors spawn you back at their own street door
      const from =
        this.levelId === "home" || this.levelId === "forge"
          ? this.levelId
          : ALL_LEVELS[this.levelId]?.world;
      this.enterLevel(target, target === "street" ? from : undefined);
      return;
    }
    if (target === "trophies") {
      this.modals.trophies(this.save);
      return;
    }
    if (target === "bench") {
      this.modals.bench(this.save, () => this.persist());
      return;
    }
    if (target === "forge") {
      this.enterLevel("forge");
      return;
    }
    if (target === "agentforge") {
      this.modals.agentForge(this.save, () => this.persist());
      return;
    }
    const world = worldOf(target);
    if (!world) return;
    this.save.flags[`q_${world.id}_door`] = true;
    // a new act opens with its own title card, once — but only after the
    // previous act's ending has actually played (early explorers just explore)
    const act = world.act ?? 1;
    const prevActEnded =
      act <= 1 ||
      !!this.save.flags[`ended_act${act - 1}`] ||
      (act === 2 && !!this.save.flags.ended);
    if (
      act > 1 &&
      prevActEnded &&
      ACT_INTROS[act] &&
      !this.save.flags[`act_intro_${act}`]
    ) {
      this.save.flags[`act_intro_${act}`] = true;
      this.persist();
      this.modals.dialogue(
        act === 2 ? "⚙ ACT II — THE JOB" : "♆ ACT III — THE CITADEL",
        ACT_INTROS[act],
        () => this.routeDoor(target),
      );
      return;
    }
    if (world.aiGraded) {
      const ai = aiStatus();
      if (!ai.live) {
        this.modals.dialogue(
          `🌫 ${world.name.toUpperCase()} IS MIST-SEALED`,
          [
            "Drifting mist seals the gate. A brass plaque reads:",
            `"${world.name.toUpperCase()} RUNS ON A LIVE COPILOT. BRING ONE."`,
            "The offline districts work without one. The mist is patient.",
          ],
          () => this.modals.aiSetup(aiStatus()),
        );
        return;
      }
      if (!this.save.flags.ai_consent) {
        this.modals.confirm(
          "⚡ LIVE COPILOT LINK",
          [
            `The mist parts. A live Copilot hums at your shoulder (model: ${ai.model}).`,
            "In this district you talk to the REAL GitHub Copilot API through your own GitHub login.",
            "Every conversation spends real Copilot quota from your account. Your call.",
          ],
          "I UNDERSTAND — LINK IT ▸",
          "NOT NOW",
          () => {
            this.save.flags.ai_consent = true;
            this.persist();
            this.modals.levelSelect(world, this.save, (lid) =>
              this.enterLevel(lid),
            );
          },
        );
        return;
      }
    }
    this.modals.levelSelect(world, this.save, (lid) => this.enterLevel(lid));
  }

  openEncounter(encounterId: string, entityIndex: number): void {
    if (this.terminal.isOpen || this.modals.isOpen) return;
    const def = ALL_ENCOUNTERS[encounterId];
    if (!def || !this.sim) return;
    // some lessons need preparation (e.g. an authored agent card) before entry
    const gate = def.requires?.({ roster: this.save.agents });
    if (gate) {
      retreatFromGate(this.sim, entityIndex);
      this.keys.clear();
      this.modals.dialogue("⛔ NOT YET", [gate]);
      return;
    }
    this.startFight(def, { kind: "gate", index: entityIndex });
  }

  /** a wandering Syndicate bot caught you — field skirmish, win = it powers down */
  openBotFight(encounterId: string, botIndex: number): void {
    if (this.terminal.isOpen || this.modals.isOpen) return;
    const def = ALL_ENCOUNTERS[encounterId];
    if (!def || !this.sim) return;
    this.startFight(def, { kind: "bot", index: botIndex });
  }

  private startFight(
    def: (typeof ALL_ENCOUNTERS)[string],
    target: { kind: "gate" | "bot"; index: number },
  ): void {
    this.keys.clear(); // drop held movement — walking in mustn't mean walking back in
    this.save.fightsSeen++; // the rules banner retires after the first few
    this.persist();
    this.terminal.open(
      def,
      maxHearts(this.save),
      this.save,
      (result) => {
        this.encounterDone(result.won, result.state, target);
      },
      (st, onEdited) => {
        // mid-fight card editing: the roster IS the puzzle in roster lessons
        this.modals.agentForge(this.save, () => {
          this.persist();
          st.vms.agent.roster = this.save.agents;
          st.vms.agent.installRoster(st.vms.env);
          onEdited();
        });
      },
    );
  }

  private encounterDone(
    won: boolean,
    st: EncounterState,
    target: { kind: "gate" | "bot"; index: number },
  ): void {
    const sim = this.sim!;
    this.run.hintsUsed += st.hintsUsed;
    this.run.heartsLost += this.terminal.heartsLost;
    this.run.transcript.push(`— vs ${st.def.enemy.name} —`, ...st.transcript);
    if (!won) {
      if (target.kind === "gate") retreatFromGate(sim, target.index);
      else retreatFromBot(sim, target.index);
      audio.play(ALL_LEVELS[this.levelId].music ?? "world");
      return;
    }
    if (st.def.id === "tr-drone" && !this.save.flags.q_drone) {
      this.save.flags.q_drone = true;
      this.save.coins += 10;
      this.toast(
        'the Recruiter wires you 10 coins — "for coffee. or courage."',
      );
    }
    // curriculum rewards: some lessons teach your agents new tricks
    if (
      st.def.grants?.module &&
      unlockModule(this.save, st.def.grants.module)
    ) {
      audio.sfx("unlock");
      const m = MODULES[st.def.grants.module];
      this.modals.dialogue("🤖 MODULE UNLOCKED", [
        `Your agents learned ${m.name.toUpperCase()} — ${m.desc}.`,
        "Equip it on a card at the Agent Forge, then DEPLOY the agent to town.",
      ]);
    }
    const before = levelForXp(this.save.xp);
    this.save.xp += st.xpEarned;
    noteMastery(this.save, st.creditEarned);
    for (const c of st.creditEarned) this.run.lessons.add(c);
    if (target.kind === "gate") {
      clearGate(sim, target.index);
      this.save.clearedGates[this.levelId] = [...sim.cleared]
        .map((i) => sim.level.entities.find((e) => e.index === i))
        .filter((e): e is NonNullable<typeof e> => !!e)
        .map(entityKey);
    } else {
      // skirmish won: the bot powers down for the rest of this visit
      killBot(sim, target.index);
      this.float("✓", sim.player.pos.x, sim.player.pos.y);
    }
    audio.play(ALL_LEVELS[this.levelId].music ?? "world");
    const after = levelForXp(this.save.xp);
    if (after > before) {
      const powers = POWERS.filter((p) => p.level === after).map(
        (p) => `${p.name} — ${p.desc}`,
      );
      this.modals.levelUp(after, powers);
      this.hearts = maxHearts(this.save);
    }
    for (const w of WORLDS) {
      if (
        !this.save.guiUnlocked.includes(w.id) &&
        guiReady(this.save, w.guiRequires)
      ) {
        this.save.guiUnlocked.push(w.id);
        audio.sfx("unlock");
        this.modals.dialogue("🖥 GUI UNLOCKED", [
          `You've proven you know ${w.name}'s commands by hand.`,
          `The ${w.name} PANEL now appears in fights there — click buttons instead of typing.`,
          "That's the real-world arc: learn the CLI, earn the GUI, keep the understanding.",
        ]);
      }
    }
    this.persist();
  }

  private completeLevel(): void {
    const data = ALL_LEVELS[this.levelId];
    if (data.world === "hub") return;
    const grade = gradeRun(this.run.heartsLost, this.run.hintsUsed);
    const t: TrophyData = {
      levelId: this.levelId,
      world: data.world,
      levelName: data.name,
      grade,
      timeMs: performance.now() - this.run.startTime,
      heartsLost: this.run.heartsLost,
      hintsUsed: this.run.hintsUsed,
      transcript: this.run.transcript,
      lessons: [...this.run.lessons],
      dateISO: new Date().toISOString(),
    };
    const prev = this.save.trophies[this.levelId];
    const order = { S: 3, A: 2, B: 1 } as const;
    if (!prev || order[grade] >= order[prev.grade])
      this.save.trophies[this.levelId] = t;
    delete this.save.clearedGates[this.levelId]; // next visit is a fresh, replayable run
    this.save.xp += 25;
    const extra: string[] = [];
    // rewards: cosmetics for the Dev, decorations for the room
    const r = rewardsForLevel(this.levelId);
    for (const c of r.cosmetics)
      if (unlockCosmetic(this.save, c.id))
        extra.push(
          `UNLOCKED to wear: ${c.name} — try the wardrobe mirror at home`,
        );
    for (const d of r.decor)
      if (unlockDecor(this.save, d.id)) {
        this.save.decor.placed.push(d.id);
        extra.push(
          `UNLOCKED for your room: ${d.name} — already on display at home`,
        );
      }
    const world = worldOf(data.world);
    const act = world?.act ?? 1;
    let endingNext = false;
    if (
      world &&
      world.levels.every((l) => this.save.trophies[l]) &&
      !this.save.flags[`clear_${world.id}`]
    ) {
      this.save.flags[`clear_${world.id}`] = true;
      extra.push(...(WORLD_CLEAR[world.id] ?? []));
      if (actComplete(this.save.trophies, act)) endingNext = true;
    }
    this.persist();
    this.modals.trophyAward(
      prev && order[prev.grade] > order[grade]
        ? { ...t, grade: prev.grade }
        : t,
      extra,
      () => {
        const endedFlag = `ended_act${act}`;
        if (endingNext && !this.save.flags[endedFlag] && ENDINGS[act]) {
          this.save.flags[endedFlag] = true;
          if (act === 1) this.save.flags.ended = true; // legacy alias, pre-v4 saves
          this.persist();
          this.modals.dialogue(
            ENDING_TITLES[act] ?? "★ THE END ★",
            ENDINGS[act],
            () => this.enterLevel("street", data.world),
          );
        } else {
          this.enterLevel("street", data.world);
        }
      },
    );
  }

  private toast(msg: string): void {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    this.toastEl.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  private float(text: string, x: number, y: number): void {
    if (this.reducedMotion) return;
    const el = document.createElement("div");
    el.className = "float";
    el.textContent = text;
    const scale = this.canvas.clientWidth / VIEW_W;
    el.style.left = `${(x - this.cam.x) * scale}px`;
    el.style.top = `${(y - this.cam.y - 20) * scale}px`;
    this.toastEl.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  private persist(): void {
    persistSave(this.save);
  }

  /** debug handles — first-class playtest infrastructure */
  private installDebugHandles(): void {
    const w = window as unknown as Record<string, unknown>;
    w.__app = {
      app: this,
      save: () => this.save,
      enterLevel: (id: string) => {
        this.modals.closeAll();
        this.titleEl.classList.add("hidden");
        this.enterLevel(id);
      },
      sim: () => this.sim,
      validate: () => validateContent(),
      currentEncounter: () => this.terminal.defId,
      solutions: Object.fromEntries(
        Object.entries(ALL_ENCOUNTERS).map(([k, v]) => [k, v.solution]),
      ),
      autoWin: (encounterId: string) => {
        const def = ALL_ENCOUNTERS[encounterId];
        const st = playEncounter(def, def.solution);
        return { done: st.done, xp: st.xpEarned };
      },
      grantXp: (n: number) => {
        this.save.xp += n;
        this.persist();
      },
      wipe: () => {
        wipeSave();
        location.reload();
      },
    };
    w.__game = () => this.sim;
  }
}
