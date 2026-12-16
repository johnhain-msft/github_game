/**
 * The terminal overlay — combat. Renders encounter state, routes typed commands
 * through the encounter runtime, shows hints/skills/macros/GUI panel, and
 * reports the outcome back to the app. DOM-based for crisp text.
 */

import {
  ERRORS_PER_ATTACK,
  currentObjective,
  encounterCommand,
  recheckObjectives,
  retryEncounter,
  startEncounter,
  type EncounterDef,
  type EncounterState,
} from "../engine/encounter";
import { KNOWN_COMMANDS, type OutLine } from "../engine/shell";
import { externalComplete } from "../engine/encounter";
import { agentsUnlocked, hasPower, type SaveData } from "../engine/progress";
import {
  aiChat,
  aiStatus,
  buildSystem,
  goalFor,
  parseGrade,
  type ChatMsg,
} from "./ai";
import { worldOf } from "../game/worlds/registry";
import { audio } from "./audio";
import { renderSprite } from "./sprites";

export interface TerminalResult {
  won: boolean;
  state: EncounterState;
}

export class Terminal {
  private root: HTMLElement;
  private outEl!: HTMLElement;
  private inputEl!: HTMLInputElement;
  private objEl!: HTMLElement;
  private checkEl!: HTMLElement;
  private hpEl!: HTMLElement;
  private heartsEl!: HTMLElement;
  private threatEl!: HTMLElement;
  private skillsEl!: HTMLElement;
  private st: EncounterState | null = null;
  private save: SaveData | null = null;
  private onDone: ((r: TerminalResult) => void) | null = null;
  private onEditAgents:
    ((st: EncounterState, onEdited: () => void) => void) | null = null;
  private totalHeartsLost = 0;
  private freeHintsUsed = 0;
  private aiMode = false;
  private aiBusy = false;
  private convo: ChatMsg[] = [];
  /** objective ids already given their first-time ✎ walkthrough this bout */
  private guidedIds = new Set<string>();

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.id = "terminal";
    this.root.className = "hidden";
    parent.appendChild(this.root);
  }

  get isOpen(): boolean {
    return !this.root.classList.contains("hidden");
  }

  /** debug/playtest handle: id of the encounter currently on screen */
  get defId(): string | null {
    return this.isOpen ? (this.st?.def.id ?? null) : null;
  }

  open(
    def: EncounterDef,
    hearts: number,
    save: SaveData,
    onDone: (r: TerminalResult) => void,
    onEditAgents?: (st: EncounterState, onEdited: () => void) => void,
  ): void {
    this.save = save;
    this.onDone = onDone;
    this.onEditAgents = onEditAgents ?? null;
    this.totalHeartsLost = 0;
    this.freeHintsUsed = 0;
    this.st = startEncounter(def, hearts, { roster: save.agents });
    this.aiMode = !!worldOf(def.world)?.aiGraded && aiStatus().live;
    this.aiBusy = false;
    this.convo = [];
    this.guidedIds.clear();
    this.build();
    this.root.classList.remove("hidden");
    audio.play("tense");
    for (const line of def.intro) this.print({ kind: "sys", text: line });
    if (this.aiMode)
      this.print({
        kind: "ok",
        text: `— your COPILOT is LIVE (${aiStatus().model}). Just talk to it like a person; commands still work. —`,
      });
    // the rules banner teaches, then retires — veterans know how combat works
    // (the ⚠ threat dial's tooltip keeps the attack rule discoverable forever)
    if (save.fightsSeen <= 3)
      this.print({
        kind: "sys",
        text: `— clear the objective (gold banner) to strike back. every ${ERRORS_PER_ATTACK} failed commands, IT strikes: −1 ♥. 'hint' is free. ESC retreats. —`,
      });
    const fresh = this.newSkillsIn(def);
    if (fresh.length)
      this.print({
        kind: "hint",
        text: `✎ new to you: ${fresh.join(", ")} — first-timers get the walkthrough, free. watch for ✎.`,
      });
    // agent cards with the fight-start trigger make their opening moves
    if (agentsUnlocked(save) && save.agents.length) {
      for (const agent of save.agents) {
        if (!agent.triggers.includes("fight-start")) continue;
        const commands = agent.tools.flatMap((tool) => {
          const macro = save.macros.find((m) => m.name === tool);
          if (macro) return macro.commands;
          const skill = save.skills.find((s) => s.name === tool);
          return skill ? [skill.command] : [];
        });
        if (!commands.length) continue;
        this.print({
          kind: "sim",
          text: `[agent:${agent.name}] reporting for duty`,
        });
        for (const cmd of commands) {
          this.exec(cmd, `agent:${agent.name}`);
          if (this.st.done) break;
        }
        if (this.st.done) break;
      }
    }
    this.refresh();
    this.guideCurrent();
    this.inputEl.focus();
  }

  close(): void {
    this.root.classList.add("hidden");
  }

  /** commands this encounter teaches that the player has never been credited for */
  private newSkillsIn(def: EncounterDef): string[] {
    const seen = new Set<string>();
    for (const o of def.objectives)
      for (const c of o.credit ?? [])
        if ((this.save!.mastery[c] ?? 0) === 0) seen.add(c);
    return [...seen];
  }

  /**
   * First-time onboarding: when the CURRENT objective expects a command the
   * player has never used, open the manual for them — print the explicit
   * last-tier hint, free. Mastered skills get no hand-holding; the objective
   * text alone carries the expectation. (That's the difficulty curve.)
   */
  private guideCurrent(): void {
    const st = this.st;
    if (!st || st.done || st.downed) return;
    const obj = currentObjective(st);
    if (!obj || this.guidedIds.has(obj.id)) return;
    const freshHere = (obj.credit ?? []).filter(
      (c) => (this.save!.mastery[c] ?? 0) === 0,
    );
    if (!freshHere.length) return;
    this.guidedIds.add(obj.id);
    this.print({
      kind: "hint",
      text: `✎ NEW SKILL (${freshHere.join(" + ")}) — ${obj.hints[obj.hints.length - 1]}`,
    });
  }

  private build(): void {
    const st = this.st!;
    const world = worldOf(st.def.world);
    const guiUnlocked = this.save!.guiUnlocked.includes(st.def.world);
    this.root.innerHTML = `
      <div class="term-frame">
        <div class="term-head">
          <canvas class="term-portrait" width="16" height="16"></canvas>
          <div class="term-foe">
            <div class="term-foename">${st.def.enemy.name}</div>
            <div class="term-hp"></div>
            <div class="term-taunt">${st.def.enemy.taunt}</div>
          </div>
          <div class="term-you">
            <div class="term-hearts" title="your hearts"></div>
            <div class="term-threat" title="every ${ERRORS_PER_ATTACK}rd failed command, the enemy strikes (−1 ♥)"></div>
          </div>
          <button class="term-retreat" title="retreat (ESC) — the gate stays, you keep your XP">RETREAT ⟵</button>
        </div>
        <div class="term-objective"></div>
        <div class="term-check hidden"></div>
        <div class="term-out"></div>
        <div class="term-skills"></div>
        <div class="term-inputrow">
          <span class="term-prompt">dev@devtown:~$</span>
          <input class="term-input" spellcheck="false" autocomplete="off" />
          <button class="term-hintbtn" title="free hint">hint ☆</button>
        </div>
        ${guiUnlocked && world ? `<div class="term-gui"><span class="term-guilabel">${world.name} PANEL (earned):</span></div>` : ""}
      </div>`;
    const portrait = this.root.querySelector(
      ".term-portrait",
    ) as HTMLCanvasElement;
    const pctx = portrait.getContext("2d")!;
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(renderSprite(st.def.enemy.sprite), 0, 0);
    this.outEl = this.root.querySelector(".term-out")!;
    this.objEl = this.root.querySelector(".term-objective")!;
    this.checkEl = this.root.querySelector(".term-check")!;
    this.hpEl = this.root.querySelector(".term-hp")!;
    this.heartsEl = this.root.querySelector(".term-hearts")!;
    this.threatEl = this.root.querySelector(".term-threat")!;
    this.skillsEl = this.root.querySelector(".term-skills")!;
    this.inputEl = this.root.querySelector(".term-input")!;
    this.inputEl.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        const v = this.inputEl.value;
        this.inputEl.value = "";
        this.exec(v);
      } else if (e.key === "Escape") {
        this.flee();
      } else {
        audio.sfx("type");
      }
    });
    this.root.querySelector(".term-hintbtn")!.addEventListener("click", () => {
      this.exec("hint");
      this.inputEl.focus();
    });
    this.root
      .querySelector(".term-retreat")!
      .addEventListener("click", () => this.flee());
    const gui = this.root.querySelector(".term-gui");
    if (gui && world) {
      for (const [label, cmd] of world.guiButtons) {
        const b = document.createElement("button");
        b.className = "term-guibtn";
        b.textContent = label;
        b.addEventListener("click", () => {
          this.inputEl.value = cmd;
          this.inputEl.focus();
          const cursor = cmd.includes('""')
            ? cmd.indexOf('""') + 1
            : cmd.length;
          this.inputEl.setSelectionRange(cursor, cursor);
          audio.sfx("click");
        });
        gui.appendChild(b);
      }
    }
    this.renderSkills();
  }

  private renderSkills(): void {
    const save = this.save!;
    this.skillsEl.innerHTML = "";
    // roster lessons: the player's agent cards ARE the puzzle — edit mid-fight
    if (this.st?.def.usesRoster && this.onEditAgents) {
      const eb = document.createElement("button");
      eb.className = "term-skillbtn macro";
      eb.textContent = "⚒ EDIT AGENTS";
      eb.title = "open the Forge — saving a card re-checks the objective";
      eb.addEventListener("click", () => {
        this.onEditAgents?.(this.st!, () => {
          const turn = recheckObjectives(this.st!);
          for (const l of turn.lines) this.print(l);
          let won = false;
          for (const e of turn.events) {
            if (e.type === "objectiveDone") audio.sfx("objective");
            if (e.type === "win") won = true;
          }
          this.refresh();
          if (won) this.win();
        });
      });
      this.skillsEl.appendChild(eb);
    }
    if (!save.skills.length && !save.macros.length) return;
    const label = document.createElement("span");
    label.className = "term-guilabel";
    label.textContent = "SKILLS:";
    this.skillsEl.appendChild(label);
    for (const s of save.skills) {
      const b = document.createElement("button");
      b.className = "term-skillbtn";
      b.textContent = `⚡${s.name}`;
      b.title = s.command;
      b.addEventListener("click", () => {
        this.exec(s.command, `skill:${s.name}`);
        this.inputEl.focus();
      });
      this.skillsEl.appendChild(b);
    }
    for (const m of save.macros) {
      const b = document.createElement("button");
      b.className = "term-skillbtn macro";
      b.textContent = `★${m.name}`;
      b.title = m.commands.join(" → ");
      b.addEventListener("click", () => {
        for (const cmd of m.commands) {
          this.exec(cmd, `macro:${m.name}`);
          if (this.st?.done) break;
        }
        this.inputEl.focus();
      });
      this.skillsEl.appendChild(b);
    }
  }

  private print(line: OutLine): void {
    const el = document.createElement("div");
    el.className = `tl tl-${line.kind}`;
    el.textContent = line.text;
    this.outEl.appendChild(el);
    this.outEl.scrollTop = this.outEl.scrollHeight;
  }

  private isFreeText(raw: string): boolean {
    const first = raw.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
    if (first === "prompt") return true; // sim-mode habit: unwrap and just talk
    // KNOWN_COMMANDS is the shell's own registry — one source, no drift
    return !KNOWN_COMMANDS.has(first);
  }

  private exec(raw: string, via?: string): void {
    const st = this.st;
    if (!st || st.done) return;
    if (this.aiBusy) return;
    if (raw.trim() === "clear") {
      this.outEl.innerHTML = "";
      return;
    }
    if (this.aiMode && raw.trim() !== "" && this.isFreeText(raw) && !via) {
      void this.aiTurn(
        raw
          .trim()
          .replace(/^prompt\s+/i, "")
          .replace(/^"(.*)"$/s, "$1"),
      );
      return;
    }
    if (via) this.print({ kind: "sim", text: `[${via}] $ ${raw}` });
    else this.print({ kind: "out", text: `$ ${raw}` });

    // Rubber Duck power: the first hint of each fight is free-er than free
    // (Duck Deux at higher level makes it two)
    const duckAllowance = hasPower(this.save!, "duck2")
      ? 2
      : hasPower(this.save!, "duck")
        ? 1
        : 0;
    if (raw.trim() === "hint" && this.freeHintsUsed < duckAllowance) {
      this.freeHintsUsed++;
      this.print({
        kind: "hint",
        text: "🦆 the rubber duck answers so the hint counter doesn't have to:",
      });
      const obj = currentObjective(st);
      if (obj)
        this.print({
          kind: "hint",
          text: `☆ ${obj.hints[Math.min(st.hintTier, obj.hints.length - 1)]}`,
        });
      return;
    }

    const { lines, events } = encounterCommand(st, raw);
    let won = false;
    let advanced = false;
    for (const l of lines) this.print(l);
    for (const ev of events) {
      if (ev.type === "objectiveDone") {
        audio.sfx("objective");
        advanced = true;
      }
      if (ev.type === "damage") this.pulse();
      if (ev.type === "enemyAttack") {
        this.totalHeartsLost++;
        audio.sfx("attack");
        this.root.classList.add("term-shake");
        setTimeout(() => this.root.classList.remove("term-shake"), 300);
      }
      if (ev.type === "down") this.down();
      if (ev.type === "win") won = true;
    }
    if (lines.some((l) => l.kind === "err")) audio.sfx("error");
    this.refresh();
    if (advanced) this.guideCurrent();
    if (won) this.win();
  }

  /** one live-Copilot conversation turn: show, ask, grade, maybe complete */
  private async aiTurn(text: string): Promise<void> {
    const st = this.st!;
    this.print({ kind: "out", text: `you ▸ ${text}` });
    st.transcript.push(`you> ${text}`);
    st.commandCount++;
    this.aiBusy = true;
    this.inputEl.disabled = true;
    const thinking = document.createElement("div");
    thinking.className = "tl tl-sim";
    thinking.textContent = "COPILOT is thinking…";
    this.outEl.appendChild(thinking);
    this.outEl.scrollTop = this.outEl.scrollHeight;
    try {
      const obj = currentObjective(st);
      const extra = obj?.ai?.context?.(st.vms);
      const system =
        buildSystem(
          goalFor(obj?.desc ?? "", obj?.ai?.goal),
          st.def.enemy.name,
        ) + (extra ? `\n\nCurrent player state for grading:\n${extra}` : "");
      this.convo.push({ role: "user", content: text });
      const res = await aiChat([
        { role: "system", content: system },
        ...this.convo.slice(-10),
      ]);
      const graded = parseGrade(res.content);
      thinking.remove();
      for (const line of graded.text.split("\n"))
        if (line.trim()) this.print({ kind: "sim", text: `COPILOT ▸ ${line}` });
      if (res.tokens)
        this.print({ kind: "sys", text: `  (≈${res.tokens} Copilot tokens)` });
      this.convo.push({ role: "assistant", content: graded.text });
      st.transcript.push(`copilot> ${graded.text.slice(0, 200)}`);
      if (graded.grade === "pass" && obj?.ai) {
        audio.sfx("objective");
        this.pulse();
        const turn = externalComplete(st);
        for (const l of turn.lines) this.print(l);
        let won = false;
        for (const ev of turn.events) {
          if (ev.type === "objectiveDone") audio.sfx("objective");
          if (ev.type === "win") won = true;
        }
        this.refresh();
        this.guideCurrent();
        if (won) this.win();
      } else if (graded.grade === "retry" && graded.nudge) {
        this.print({ kind: "hint", text: `☆ ${graded.nudge}` });
        this.refresh();
      }
    } catch (e) {
      thinking.remove();
      this.print({
        kind: "hint",
        text: `☆ copilot connection hiccup (${(e as Error).message}) — say it again?`,
      });
    } finally {
      this.aiBusy = false;
      if (!this.st?.done) {
        this.inputEl.disabled = false;
        this.inputEl.focus();
      }
    }
  }

  private pulse(): void {
    const el = this.root.querySelector(".term-portrait");
    el?.classList.add("hitflash");
    setTimeout(() => el?.classList.remove("hitflash"), 250);
  }

  private refresh(): void {
    const st = this.st!;
    this.hpEl.textContent =
      "▰".repeat(Math.max(0, st.enemyHp)) + "▱".repeat(st.maxHp - st.enemyHp);
    this.heartsEl.textContent =
      "♥".repeat(Math.max(0, st.hearts)) + "♡".repeat(st.maxHearts - st.hearts);
    this.threatEl.textContent =
      st.errStreak > 0
        ? `enemy winding up ${"⚡".repeat(st.errStreak)}${"·".repeat(ERRORS_PER_ATTACK - st.errStreak)}`
        : "";
    const obj = currentObjective(st);
    this.objEl.textContent = obj
      ? `OBJECTIVE ${st.current + 1}/${st.maxHp}: ${obj.desc}`
      : "— victory —";
    // prompt duels show their ingredients openly — no guessing, no hint-dependence
    const rubric = st.vms.copilot.rubric;
    const isDuel = !!rubric && !!obj && (obj.duel ?? /prompt/i.test(obj.desc));
    this.checkEl.classList.toggle("hidden", !isDuel);
    if (isDuel && rubric) {
      this.checkEl.textContent =
        "your prompt needs: " +
        rubric.items
          .map(
            (i) =>
              `${st.vms.copilot.lastHits.includes(i.key) ? "✓" : "○"} ${i.key}`,
          )
          .join("   ");
    }
  }

  private win(): void {
    const st = this.st!;
    audio.jingle("win");
    for (const line of st.def.outro) this.print({ kind: "ok", text: line });
    this.print({ kind: "ok", text: `+${st.xpEarned} XP` });
    const done = this.root.querySelector(".term-inputrow")!;
    done.innerHTML = `<button class="term-continue" disabled>CONTINUE ▸</button>`;
    const btn = done.querySelector(".term-continue") as HTMLButtonElement;
    btn.addEventListener("click", () => {
      this.close();
      this.onDone?.({ won: true, state: st });
    });
    // the Enter that landed the winning command must not also dismiss this panel:
    // enable + focus only after the keystroke has fully settled
    setTimeout(() => {
      btn.disabled = false;
      btn.focus();
    }, 350);
  }

  private down(): void {
    const st = this.st!;
    audio.jingle("down");
    this.print({
      kind: "err",
      text: `${st.def.enemy.name} wins this round… but losing is a lesson.`,
    });
    this.print({
      kind: "sys",
      text: "fresh hearts, same fight, no XP lost. again!",
    });
    const row = this.root.querySelector(".term-inputrow")!;
    const btn = document.createElement("button");
    btn.className = "term-continue";
    btn.textContent = "RETRY ⟳";
    row.prepend(btn);
    this.inputEl.disabled = true;
    btn.addEventListener("click", () => {
      const heartsLostSoFar = this.totalHeartsLost;
      this.st = retryEncounter(st);
      this.totalHeartsLost = heartsLostSoFar;
      this.guidedIds.clear();
      this.build();
      for (const line of this.st.def.intro)
        this.print({ kind: "sys", text: line });
      this.refresh();
      this.guideCurrent();
      this.inputEl.focus();
    });
    btn.focus();
  }

  /** public so the app can route a global ESC here */
  requestFlee(): void {
    this.flee();
  }

  private flee(): void {
    // allowed any time before victory — including while knocked down
    if (!this.st || this.st.done) return;
    this.close();
    this.onDone?.({ won: false, state: this.st });
  }

  get heartsLost(): number {
    return this.totalHeartsLost;
  }
}
