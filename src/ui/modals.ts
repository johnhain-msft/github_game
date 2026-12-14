/**
 * DOM modals: dialogue pages, level select, trophy shelf, skill bench, travel
 * map, intro (name + avatar — gender-neutral by construction), and the ending.
 * Player-entered text (the name) only ever flows through textContent.
 */

import {
  MASTERY_TO_CRAFT,
  MAX_AGENTS,
  SKILLS_TO_FORGE,
  agentsUnlocked,
  craftSkill,
  craftable,
  createAgent,
  deleteAgent,
  deployCompanion,
  forgeMacro,
  forgeUnlocked,
  hasPower,
  unlockModule,
  type SaveData,
  type TrophyData,
} from "../engine/progress";
import {
  FORGE_BASELINE_RUBRIC,
  MODULES,
  TRIGGERS,
  agentToMarkdown,
  gradeCard,
  slug,
  type ModuleId,
  type PlayerAgent,
  type TriggerId,
} from "../engine/agents";
import { actionPlan } from "../engine/actionplan";
import { ALL_LEVELS, WORLDS, type WorldMeta } from "../game/worlds/registry";
import {
  DECOR,
  cosmeticById,
  priceOf,
  shopStock,
  slotOf,
} from "../game/rewards";
import {
  toggleEquip,
  togglePlaced,
  unlockCosmetic,
  unlockDecor,
} from "../engine/progress";
import { audio } from "./audio";
import { SKINS, HAIRS, JACKETS, renderDev } from "./sprites";
import { setupSteps, type AiStatus } from "./ai";

export class Modals {
  private root: HTMLElement;
  private aiSetupRender: ((st: AiStatus) => void) | null = null;

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.id = "modals";
    parent.appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.root.childElementCount > 0;
  }

  closeAll(): void {
    this.aiSetupRender = null;
    this.root.innerHTML = "";
  }

  private shell(title: string): { box: HTMLElement; close: () => void } {
    const wrap = document.createElement("div");
    wrap.className = "modal-wrap";
    const box = document.createElement("div");
    box.className = "modal-box";
    const h = document.createElement("div");
    h.className = "modal-title";
    h.textContent = title;
    box.appendChild(h);
    wrap.appendChild(box);
    this.root.appendChild(wrap);
    audio.sfx("sign");
    return { box, close: () => wrap.remove() };
  }

  private btn(
    label: string,
    cb: () => void,
    cls = "modal-btn",
  ): HTMLButtonElement {
    const b = document.createElement("button");
    b.className = cls;
    b.textContent = label;
    b.addEventListener("click", () => {
      audio.sfx("click");
      cb();
    });
    return b;
  }

  /** two-button decision dialogue */
  confirm(
    title: string,
    pages: string[],
    yesLabel: string,
    noLabel: string,
    onYes: () => void,
    onNo?: () => void,
  ): void {
    const { box, close } = this.shell(title);
    for (const pg of pages) {
      const t = document.createElement("div");
      t.className = "modal-text";
      t.textContent = pg;
      box.appendChild(t);
    }
    box.appendChild(
      this.btn(yesLabel, () => {
        close();
        onYes();
      }),
    );
    box.appendChild(
      this.btn(noLabel, () => {
        close();
        onNo?.();
      }),
    );
  }

  /** paged dialogue; resolves when the last page is dismissed */
  dialogue(title: string, pages: string[], onEnd?: () => void): void {
    const { box, close } = this.shell(title);
    const text = document.createElement("div");
    text.className = "modal-text";
    box.appendChild(text);
    let i = 0;
    const next = this.btn(
      "▸",
      () => {
        i++;
        if (i >= pages.length) {
          close();
          onEnd?.();
        } else text.textContent = pages[i];
      },
      "modal-btn modal-next",
    );
    text.textContent = pages[0] ?? "";
    box.appendChild(next);
    next.focus();
  }

  /**
   * Guided live-Copilot setup. The game can't run anything on the player's
   * machine, so it coordinates instead: copy-paste commands plus a checklist
   * that ticks itself off as the probe loop (aiTick) sees progress.
   */
  aiSetup(st: AiStatus): void {
    const { box, close } = this.shell("⚡ LINK A LIVE COPILOT");
    const intro = document.createElement("div");
    intro.className = "modal-text dim";
    intro.textContent =
      "The Commons talks to the REAL GitHub Copilot through your own GitHub login — " +
      "conversations there spend real Copilot quota. Everything below happens on YOUR machine; " +
      "this page never sees a key. Leave this open: it updates by itself.";
    box.appendChild(intro);
    const list = document.createElement("div");
    list.className = "setup-list";
    box.appendChild(list);

    const render = (s: AiStatus): void => {
      list.textContent = "";
      for (const step of setupSteps(s)) {
        const row = document.createElement("div");
        row.className = `setup-step ${step.state}`;
        const head = document.createElement("div");
        head.className = "setup-head";
        head.textContent =
          (step.state === "done" ? "✓ " : step.state === "now" ? "▸ " : "○ ") +
          step.label;
        row.appendChild(head);
        const detail = document.createElement("div");
        detail.className = "setup-detail";
        detail.textContent = step.detail;
        row.appendChild(detail);
        for (const cmd of step.cmds) {
          const line = document.createElement("div");
          line.className = "setup-cmd";
          const code = document.createElement("code");
          code.textContent = cmd;
          line.appendChild(code);
          line.appendChild(
            this.btn(
              "COPY",
              () => {
                void navigator.clipboard?.writeText(cmd).catch(() => {
                  // clipboard blocked (odd context) — select it for manual copy
                  getSelection()?.selectAllChildren(code);
                });
              },
              "modal-btn copy-btn",
            ),
          );
          row.appendChild(line);
        }
        list.appendChild(row);
      }
    };
    render(st);
    this.aiSetupRender = render;
    box.appendChild(
      this.btn("CLOSE", () => {
        this.aiSetupRender = null;
        close();
      }),
    );
  }

  /** re-render the setup wizard (if open) with a fresh probe result */
  aiTick(st: AiStatus): void {
    this.aiSetupRender?.(st);
  }

  /** intro: name + avatar picker. Avatar options are palettes, never genders. */
  intro(save: SaveData, onDone: () => void): void {
    const { box, close } = this.shell("NEW DEV REGISTRATION");
    const form = document.createElement("div");
    form.className = "modal-text";
    const nameLabel = document.createElement("div");
    nameLabel.textContent = "What should DevTown call you?";
    const name = document.createElement("input");
    name.className = "modal-input";
    name.maxLength = 16;
    name.placeholder = "your name";
    name.value = save.name;
    form.append(nameLabel, name);

    const preview = document.createElement("canvas");
    preview.width = 16;
    preview.height = 16;
    preview.className = "avatar-preview";
    const redraw = () => {
      const ctx = preview.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 16, 16);
      ctx.drawImage(
        renderDev(
          "down",
          save.avatar,
          save.cosmetics.equipped
            .map((id) => cosmeticById(id)?.sprite ?? "")
            .filter(Boolean),
        ),
        0,
        0,
      );
    };
    const row = (
      label: string,
      count: number,
      get: () => number,
      set: (v: number) => void,
    ) => {
      const r = document.createElement("div");
      r.className = "avatar-row";
      const l = document.createElement("span");
      l.textContent = label;
      r.append(
        l,
        this.btn("◂", () => {
          set((get() + count - 1) % count);
          redraw();
        }),
        this.btn("▸", () => {
          set((get() + 1) % count);
          redraw();
        }),
      );
      return r;
    };
    form.append(
      preview,
      row(
        "skin",
        SKINS.length,
        () => save.avatar.skin,
        (v) => (save.avatar.skin = v),
      ),
      row(
        "hair",
        HAIRS.length,
        () => save.avatar.hair,
        (v) => (save.avatar.hair = v),
      ),
      row(
        "jacket",
        JACKETS.length,
        () => save.avatar.jacket,
        (v) => (save.avatar.jacket = v),
      ),
      row(
        "style",
        3,
        () => save.avatar.style,
        (v) => (save.avatar.style = v),
      ),
    );
    redraw();
    box.appendChild(form);
    box.appendChild(
      this.btn("START ▸", () => {
        save.name = name.value.trim() || "Dev";
        close();
        onDone();
      }),
    );
    name.focus();
  }

  /** world door: pick a level, see trophies, replay freely */
  levelSelect(
    world: WorldMeta,
    save: SaveData,
    onPick: (levelId: string) => void,
  ): void {
    const { box, close } = this.shell(`${world.badge} ${world.name}`);
    const blurb = document.createElement("div");
    blurb.className = "modal-text dim";
    blurb.textContent = world.blurb;
    box.appendChild(blurb);
    const list = document.createElement("div");
    list.className = "level-list";
    let unlockedUpTo = 0;
    world.levels.forEach((lid, i) => {
      if (i === 0 || save.trophies[world.levels[i - 1]]) unlockedUpTo = i;
    });
    world.levels.forEach((lid, i) => {
      const lvl = ALL_LEVELS[lid];
      const trophy = save.trophies[lid];
      const locked = i > unlockedUpTo;
      const row = document.createElement("div");
      row.className = "level-row" + (locked ? " locked" : "");
      const title = document.createElement("span");
      title.textContent = `${i + 1}. ${lvl.name}`;
      const badge = document.createElement("span");
      badge.className = "grade";
      badge.textContent = trophy ? `🏆${trophy.grade}` : locked ? "🔒" : "—";
      row.append(title, badge);
      if (!locked)
        row.appendChild(
          this.btn(trophy ? "REPLAY" : "ENTER", () => {
            close();
            onPick(lid);
          }),
        );
      list.appendChild(row);
    });
    box.appendChild(list);
    // vaults: optional bonus levels, unlocked by clearing the district
    if (world.vaults?.length) {
      const vh = document.createElement("div");
      vh.className = "modal-text dim";
      vh.textContent = "VAULTS — optional. Treasure for the thorough.";
      box.appendChild(vh);
      const vlist = document.createElement("div");
      vlist.className = "level-list";
      const cleared = !!save.flags[`clear_${world.id}`];
      for (const lid of world.vaults) {
        const lvl = ALL_LEVELS[lid];
        const trophy = save.trophies[lid];
        const row = document.createElement("div");
        row.className = "level-row" + (cleared ? "" : " locked");
        const title = document.createElement("span");
        title.textContent = `◆ ${lvl.name}`;
        const badge = document.createElement("span");
        badge.className = "grade";
        badge.textContent = trophy ? `🏆${trophy.grade}` : cleared ? "—" : "🔒";
        row.append(title, badge);
        if (cleared)
          row.appendChild(
            this.btn(trophy ? "REPLAY" : "ENTER", () => {
              close();
              onPick(lid);
            }),
          );
        vlist.appendChild(row);
      }
      box.appendChild(vlist);
    }
    const note = document.createElement("div");
    note.className = "modal-text dim";
    note.textContent =
      "Replays never lose progress — trophies only ever improve.";
    box.appendChild(note);
    box.appendChild(this.btn("LEAVE", () => close()));
  }

  trophies(save: SaveData): void {
    const { box, close } = this.shell("TROPHY SHELF");
    const list = document.createElement("div");
    list.className = "level-list";
    const all = Object.values(save.trophies);
    if (!all.length) {
      const p = document.createElement("div");
      p.className = "modal-text dim";
      p.textContent = "No trophies yet. The districts await.";
      box.appendChild(p);
    }
    for (const t of all.sort((a, b) => a.levelId.localeCompare(b.levelId))) {
      const row = document.createElement("div");
      row.className = "level-row";
      const title = document.createElement("span");
      title.textContent = `🏆${t.grade} ${t.levelName}`;
      row.appendChild(title);
      row.appendChild(this.btn("REVIEW", () => this.trophyDetail(t)));
      list.appendChild(row);
    }
    box.appendChild(list);
    box.appendChild(
      this.btn("DECORATE ROOM 🖼", () => {
        close();
        this.decorateCb?.();
      }),
    );
    box.appendChild(this.btn("CLOSE", () => close()));
  }

  /** wired by the app so the shelf can open the decorate menu */
  decorateCb: (() => void) | null = null;

  trophyDetail(t: TrophyData): void {
    const { box, close } = this.shell(`🏆 ${t.levelName} — grade ${t.grade}`);
    const stats = document.createElement("div");
    stats.className = "modal-text";
    stats.textContent = `time ${(t.timeMs / 1000).toFixed(1)}s · hearts lost ${t.heartsLost} · hints ${t.hintsUsed} · ${t.dateISO.slice(0, 10)}`;
    box.appendChild(stats);
    if (t.lessons.length) {
      const lt = document.createElement("div");
      lt.className = "modal-text";
      lt.textContent = "LESSONS: " + t.lessons.join(" · ");
      box.appendChild(lt);
    }
    const trans = document.createElement("div");
    trans.className = "transcript";
    for (const line of t.transcript) {
      const d = document.createElement("div");
      d.textContent = line;
      trans.appendChild(d);
    }
    box.appendChild(trans);
    const note = document.createElement("div");
    note.className = "modal-text dim";
    note.textContent =
      "Your command replay, exactly as fought. Replay the level any time from its district door.";
    box.appendChild(note);
    box.appendChild(
      this.btn("EXPORT ACTION PLAN 📋", () => {
        const md = actionPlan(t);
        void navigator.clipboard?.writeText(md).catch(() => undefined);
        const blob = new Blob([md], { type: "text/markdown" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `action-plan-${t.levelId}.md`;
        a.click();
        URL.revokeObjectURL(a.href);
        note.textContent =
          "Action plan exported (clipboard + download) — blueprint, not deployment: a named owner authorizes.";
      }),
    );
    box.appendChild(this.btn("CLOSE", () => close()));
  }

  /** skill bench: craft skills from mastered commands; forge macros; hire agents */
  bench(save: SaveData, onChange: () => void): void {
    const { box, close } = this.shell("SKILL BENCH");
    const intro = document.createElement("div");
    intro.className = "modal-text dim";
    intro.textContent = `Use a command ${MASTERY_TO_CRAFT}× in battle and you can craft it into a one-click skill. ${SKILLS_TO_FORGE} skills unlock the Forge; 2 forged macros unlock Agents.`;
    box.appendChild(intro);

    const list = document.createElement("div");
    list.className = "level-list";
    const options = craftable(save);
    if (!options.length && !save.skills.length) {
      const p = document.createElement("div");
      p.className = "modal-text dim";
      p.textContent = "Nothing craftable yet — go use commands in battle.";
      box.appendChild(p);
    }
    for (const cmd of options) {
      const row = document.createElement("div");
      row.className = "level-row";
      const label = document.createElement("span");
      label.textContent = `craftable: ${cmd} (used ${save.mastery[cmd]}×)`;
      row.append(
        label,
        this.btn("CRAFT ⚒", () => {
          const name = prompt(
            `Name your "${cmd}" skill:`,
            cmd.split(" ").pop() ?? cmd,
          )?.trim();
          if (craftSkill(save, cmd, name || cmd)) {
            audio.sfx("craft");
            onChange();
            close();
            this.bench(save, onChange);
          }
        }),
      );
      list.appendChild(row);
    }
    for (const s of save.skills) {
      const row = document.createElement("div");
      row.className = "level-row";
      const label = document.createElement("span");
      label.textContent = `⚡${s.name} — ${s.command}`;
      row.appendChild(label);
      list.appendChild(row);
    }
    box.appendChild(list);

    if (forgeUnlocked(save)) {
      const ft = document.createElement("div");
      ft.className = "modal-title";
      ft.textContent = "— THE SKILL FORGE (unlocked!) —";
      box.appendChild(ft);
      const fi = document.createElement("div");
      fi.className = "modal-text dim";
      fi.textContent =
        "Chain your skills into a macro. In battle it fires the whole sequence.";
      box.appendChild(fi);
      box.appendChild(
        this.btn("FORGE A MACRO ⚒⚒", () => {
          const name = prompt("Macro name:", "Save Point")?.trim();
          if (!name) return;
          const seq = prompt(
            "Commands, separated by ';' (use your mastered commands):",
            'git add .; git commit -m "progress"',
          );
          if (!seq) return;
          const commands = seq
            .split(";")
            .map((s) => s.trim())
            .filter(Boolean);
          if (forgeMacro(save, name, commands)) {
            audio.sfx("craft");
            onChange();
            close();
            this.bench(save, onChange);
          }
        }),
      );
      for (const m of save.macros) {
        const row = document.createElement("div");
        row.className = "level-row";
        const label = document.createElement("span");
        label.textContent = `★${m.name} — ${m.commands.join(" → ")}`;
        row.appendChild(label);
        if (agentsUnlocked(save)) {
          const promoted = save.agents.some((a) => a.fromMacro === m.name);
          row.appendChild(
            this.btn(
              promoted ? "AGENT CARD ✓" : "PROMOTE TO AGENT CARD ⚒",
              () => {
                close();
                this.agentEditor(
                  save,
                  promoted
                    ? save.agents.find((a) => a.fromMacro === m.name)!
                    : null,
                  onChange,
                  {
                    name: m.name,
                    description: `Runs the "${m.name}" macro at the start of every fight.`,
                    tools: [m.name],
                    fromMacro: m.name,
                  },
                );
              },
            ),
          );
        }
        list.appendChild(row);
      }
      if (agentsUnlocked(save)) {
        const ai = document.createElement("div");
        ai.className = "modal-text dim";
        ai.textContent =
          "AGENT CARDS (unlocked!): promote a macro — or author a card from scratch at the AGENT FORGE. Cards use the real .github/agents format, fight beside you, and can walk the town as companions.";
        box.appendChild(ai);
        box.appendChild(
          this.btn("OPEN THE AGENT FORGE ⚒🤖", () => {
            close();
            this.agentForge(save, onChange);
          }),
        );
      }
    }
    box.appendChild(this.btn("CLOSE", () => close()));
  }

  /** The Agent Forge: your authored agent-card roster. */
  agentForge(save: SaveData, onChange: () => void): void {
    const { box, close } = this.shell("⚒ AGENT FORGE");
    const intro = document.createElement("div");
    intro.className = "modal-text dim";
    intro.textContent = agentsUnlocked(save)
      ? "Author agents the way the pros do — a card per agent, real .github/agents format. Equip a module and DEPLOY one to walk DevTown with you."
      : `The Forge is cold. Forge ${2} macros at the Skill Bench to light it.`;
    box.appendChild(intro);
    const list = document.createElement("div");
    list.className = "level-list";
    for (const a of save.agents) {
      const row = document.createElement("div");
      row.className = "level-row";
      const label = document.createElement("span");
      const mod = a.module ? ` · ${MODULES[a.module].name}` : "";
      label.textContent = `🤖 ${a.name}${mod} — ${a.description.slice(0, 44)}${a.description.length > 44 ? "…" : ""}`;
      row.appendChild(label);
      const deployed = save.companion.agentId === a.id;
      if (deployed) {
        const chip = document.createElement("span");
        chip.className = "grade";
        chip.textContent = "IN TOWN";
        row.appendChild(chip);
      }
      row.appendChild(
        this.btn("EDIT", () => {
          close();
          this.agentEditor(save, a, onChange);
        }),
      );
      if (a.module && save.modulesUnlocked.includes(a.module))
        row.appendChild(
          this.btn(deployed ? "RECALL" : "DEPLOY ▸", () => {
            deployCompanion(save, deployed ? null : a.id);
            audio.sfx("unlock");
            onChange();
            close();
            this.agentForge(save, onChange);
          }),
        );
      list.appendChild(row);
    }
    if (!save.agents.length && agentsUnlocked(save)) {
      const p = document.createElement("div");
      p.className = "modal-text dim";
      p.textContent =
        "No cards yet. Your first one unlocks the FOLLOW and FETCH modules.";
      box.appendChild(p);
    }
    box.appendChild(list);
    if (agentsUnlocked(save) && save.agents.length < MAX_AGENTS)
      box.appendChild(
        this.btn("NEW AGENT CARD ⚒", () => {
          close();
          this.agentEditor(save, null, onChange);
        }),
      );
    box.appendChild(this.btn("CLOSE", () => close()));
  }

  /** Card editor: form on the left of your mind, the REAL file on the right. */
  agentEditor(
    save: SaveData,
    existing: PlayerAgent | null,
    onChange: () => void,
    prefill?: Partial<PlayerAgent>,
  ): void {
    const { box, close } = this.shell(
      existing ? `EDIT CARD — ${existing.name}` : "NEW AGENT CARD",
    );
    const mkLabel = (t: string): HTMLElement => {
      const l = document.createElement("div");
      l.className = "modal-text dim";
      l.textContent = t;
      return l;
    };
    const name = document.createElement("input");
    name.className = "modal-input";
    name.maxLength = 24;
    name.placeholder = "Doc Droid";
    name.value = existing?.name ?? prefill?.name ?? "";
    const desc = document.createElement("textarea");
    desc.className = "modal-input";
    desc.rows = 2;
    desc.placeholder =
      "When should it act? e.g. 'Collects coins along my route through town.'";
    desc.value = existing?.description ?? prefill?.description ?? "";
    const instr = document.createElement("textarea");
    instr.className = "modal-input";
    instr.rows = 3;
    instr.placeholder =
      "Scoped instructions — one job, stated plainly. e.g. 'Stay close. Grab what sparkles. Never touch the lessons.'";
    instr.value = existing?.instructions ?? prefill?.instructions ?? "";

    box.appendChild(mkLabel("name:"));
    box.appendChild(name);
    box.appendChild(
      mkLabel("description (WHEN to use it — the real format's key field):"),
    );
    box.appendChild(desc);
    box.appendChild(mkLabel("instructions (the markdown body):"));
    box.appendChild(instr);

    // tools: the player's own macros + skills
    const toolNames = [
      ...save.macros.map((m) => m.name),
      ...save.skills.map((s) => s.name),
    ];
    const toolChecks: Array<[string, HTMLInputElement]> = [];
    if (toolNames.length) {
      box.appendChild(
        mkLabel("tools (your macros ★ and skills ⚡ it may run):"),
      );
      const wrap = document.createElement("div");
      wrap.className = "modal-text";
      for (const t of toolNames) {
        const lab = document.createElement("label");
        lab.style.marginRight = "10px";
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = (existing?.tools ?? prefill?.tools ?? []).includes(t);
        lab.appendChild(cb);
        lab.appendChild(
          document.createTextNode(
            ` ${save.macros.some((m) => m.name === t) ? "★" : "⚡"}${t}`,
          ),
        );
        wrap.appendChild(lab);
        toolChecks.push([t, cb]);
      }
      box.appendChild(wrap);
    }

    // triggers
    box.appendChild(mkLabel("triggers:"));
    const trigWrap = document.createElement("div");
    trigWrap.className = "modal-text";
    const trigChecks: Array<[TriggerId, HTMLInputElement]> = [];
    for (const [t, why] of Object.entries(TRIGGERS) as [TriggerId, string][]) {
      const lab = document.createElement("label");
      lab.style.display = "block";
      lab.title = why;
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = existing
        ? existing.triggers.includes(t)
        : t === "fight-start";
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(` ${t} — ${why}`));
      trigWrap.appendChild(lab);
      trigChecks.push([t, cb]);
    }
    box.appendChild(trigWrap);

    // module
    box.appendChild(mkLabel("companion module (what it does out in town):"));
    const modSel = document.createElement("select");
    modSel.className = "modal-input";
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "— none (fights only) —";
    modSel.appendChild(none);
    for (const [id, m] of Object.entries(MODULES)) {
      const opt = document.createElement("option");
      opt.value = id;
      const locked = !save.modulesUnlocked.includes(id as ModuleId);
      const unshipped = !m.shipped;
      opt.disabled = locked || unshipped;
      opt.textContent = `${m.name} — ${m.desc}${unshipped ? " (coming soon)" : locked ? " (unlock: author your first card)" : ""}`;
      modSel.appendChild(opt);
    }
    modSel.value = existing?.module ?? "";
    box.appendChild(modSel);

    // chassis color (the companion sprite's palette swap)
    box.appendChild(mkLabel("chassis color:"));
    const palSel = document.createElement("select");
    palSel.className = "modal-input";
    [
      "Cooperative Blue",
      "Guild Green",
      "Archivist Violet",
      "Foundry Red",
    ].forEach((name, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = name;
      palSel.appendChild(opt);
    });
    palSel.value = String(existing?.palette ?? 0);
    box.appendChild(palSel);

    // live panel: quality meter + the real file
    const meter = document.createElement("div");
    meter.className = "modal-text";
    const missBox = document.createElement("div");
    missBox.className = "modal-text dim";
    const fileLabel = mkLabel("");
    const pre = document.createElement("div");
    pre.className = "modal-text dim";
    pre.style.whiteSpace = "pre-wrap";
    pre.style.fontSize = "10px";
    pre.style.border = "1px solid #30363d";
    pre.style.padding = "6px";
    box.appendChild(meter);
    box.appendChild(missBox);
    box.appendChild(fileLabel);
    box.appendChild(pre);

    const draft = (): PlayerAgent => ({
      id: existing?.id ?? slug(name.value || "agent"),
      name: name.value.trim() || "Agent",
      description: desc.value.trim(),
      instructions: instr.value.trim(),
      tools: toolChecks.filter(([, cb]) => cb.checked).map(([t]) => t),
      triggers: trigChecks.filter(([, cb]) => cb.checked).map(([t]) => t),
      module: (modSel.value || null) as ModuleId | null,
      palette: parseInt(palSel.value, 10) || 0,
      fromMacro: existing?.fromMacro ?? prefill?.fromMacro,
      createdISO: existing?.createdISO ?? new Date().toISOString(),
    });
    const refresh = (): void => {
      const d = draft();
      const g = gradeCard(d, FORGE_BASELINE_RUBRIC);
      meter.textContent = `card quality: ${"▰".repeat(g.score)}${"▱".repeat(Math.max(0, g.max - g.score))}`;
      missBox.textContent = g.misses
        .slice(0, 2)
        .map((m) => `☆ ${m.key}: ${m.why}`)
        .join("   ");
      fileLabel.textContent = `.github/agents/${d.id}.md — this is the REAL file format:`;
      pre.textContent = agentToMarkdown(d);
    };
    for (const el of [name, desc, instr, modSel])
      el.addEventListener("input", refresh);
    for (const [, cb] of [...toolChecks, ...trigChecks])
      cb.addEventListener("change", refresh);
    refresh();

    box.appendChild(
      this.btn("SAVE CARD ⚒", () => {
        const d = draft();
        if (existing) {
          Object.assign(existing, { ...d, id: existing.id });
          audio.sfx("craft");
        } else {
          const made = createAgent(save, d);
          if (!made) {
            missBox.textContent =
              "☆ could not save: the Forge is locked, full, or that name is taken";
            return;
          }
          audio.sfx("craft");
        }
        onChange();
        close();
        this.agentForge(save, onChange);
      }),
    );
    if (existing)
      box.appendChild(
        this.btn("DELETE", () => {
          deleteAgent(save, existing.id);
          onChange();
          close();
          this.agentForge(save, onChange);
        }),
      );
    box.appendChild(
      this.btn("CANCEL", () => {
        close();
        this.agentForge(save, onChange);
      }),
    );
    name.focus();
  }

  /** quick travel map */
  map(save: SaveData, onPick: (target: string) => void): void {
    const { box, close } = this.shell("DEVTOWN TRANSIT");
    const list = document.createElement("div");
    list.className = "level-list";
    const spots: [string, string][] = [
      ["street", "🏙 Main Street"],
      ["home", "🛏 Your Room"],
      ...WORLDS.map((w): [string, string] => [
        w.id,
        `${w.badge} ${w.name}${w.levels.every((l) => save.trophies[l]) ? " ✓" : ""}`,
      ]),
    ];
    for (const [id, label] of spots) {
      const row = document.createElement("div");
      row.className = "level-row";
      const span = document.createElement("span");
      span.textContent = label;
      row.append(
        span,
        this.btn("GO", () => {
          close();
          onPick(id);
        }),
      );
      list.appendChild(row);
    }
    box.appendChild(list);
    box.appendChild(this.btn("CLOSE", () => close()));
  }

  levelUp(level: number, newPowers: string[]): void {
    const { box, close } = this.shell(`LEVEL UP! — you are now level ${level}`);
    audio.jingle("levelup");
    const p = document.createElement("div");
    p.className = "modal-text";
    p.textContent = newPowers.length
      ? `NEW POWER: ${newPowers.join(" · ")}`
      : "You feel sharper.";
    box.appendChild(p);
    box.appendChild(this.btn("NICE ▸", () => close()));
  }

  trophyAward(t: TrophyData, extra: string[], onDone: () => void): void {
    const { box, close } = this.shell(`LEVEL CLEAR! 🏆 grade ${t.grade}`);
    audio.jingle("trophy");
    const p = document.createElement("div");
    p.className = "modal-text";
    p.textContent = `${t.levelName} — time ${(t.timeMs / 1000).toFixed(1)}s · hearts lost ${t.heartsLost} · hints ${t.hintsUsed}`;
    box.appendChild(p);
    if (t.lessons.length) {
      const l = document.createElement("div");
      l.className = "modal-text dim";
      l.textContent = "You practiced: " + t.lessons.join(" · ");
      box.appendChild(l);
    }
    for (const line of extra) {
      const e = document.createElement("div");
      e.className = "modal-text";
      e.textContent = line;
      box.appendChild(e);
    }
    const note = document.createElement("div");
    note.className = "modal-text dim";
    note.textContent =
      "Trophy saved to your shelf (summary + full command replay).";
    box.appendChild(note);
    box.appendChild(
      this.btn("CONTINUE ▸", () => {
        close();
        onDone();
      }),
    );
  }

  /** the mirror: adjust base look and equip/remove unlocked cosmetics */
  wardrobe(save: SaveData, onChange: () => void): void {
    const { box, close } = this.shell("WARDROBE MIRROR");
    const preview = document.createElement("canvas");
    preview.width = 16;
    preview.height = 16;
    preview.className = "avatar-preview";
    const equippedSprites = () =>
      save.cosmetics.equipped
        .map((id) => cosmeticById(id)?.sprite ?? "")
        .filter(Boolean);
    const redraw = () => {
      const ctx = preview.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 16, 16);
      ctx.drawImage(renderDev("down", save.avatar, equippedSprites()), 0, 0);
    };
    box.appendChild(preview);
    const mkrow = (
      label: string,
      count: number,
      get: () => number,
      set: (v: number) => void,
    ) => {
      const r = document.createElement("div");
      r.className = "avatar-row";
      const l = document.createElement("span");
      l.textContent = label;
      r.append(
        l,
        this.btn("◂", () => {
          set((get() + count - 1) % count);
          onChange();
          redraw();
        }),
        this.btn("▸", () => {
          set((get() + 1) % count);
          onChange();
          redraw();
        }),
      );
      return r;
    };
    box.append(
      mkrow(
        "skin",
        SKINS.length,
        () => save.avatar.skin,
        (v) => (save.avatar.skin = v),
      ),
      mkrow(
        "hair",
        HAIRS.length,
        () => save.avatar.hair,
        (v) => (save.avatar.hair = v),
      ),
      mkrow(
        "jacket",
        JACKETS.length,
        () => save.avatar.jacket,
        (v) => (save.avatar.jacket = v),
      ),
      mkrow(
        "style",
        3,
        () => save.avatar.style,
        (v) => (save.avatar.style = v),
      ),
    );
    const title = document.createElement("div");
    title.className = "modal-title";
    title.textContent = "— UNLOCKED GEAR (click to wear / remove) —";
    box.appendChild(title);
    const list = document.createElement("div");
    list.className = "level-list";
    if (!save.cosmetics.unlocked.length) {
      const d = document.createElement("div");
      d.className = "modal-text dim";
      d.textContent =
        "Nothing yet — every cleared level awards gear, and the merchant sells more.";
      box.appendChild(d);
    }
    for (const id of save.cosmetics.unlocked) {
      const c = cosmeticById(id);
      if (!c) continue;
      const row = document.createElement("div");
      row.className = "level-row";
      const worn = save.cosmetics.equipped.includes(id);
      const label = document.createElement("span");
      label.textContent = `${worn ? "● " : "○ "}${c.name} (${c.slot})`;
      row.append(
        label,
        this.btn(worn ? "REMOVE" : "WEAR", () => {
          toggleEquip(save, id, slotOf);
          onChange();
          close();
          this.wardrobe(save, onChange);
        }),
      );
      list.appendChild(row);
    }
    box.appendChild(list);
    redraw();
    box.appendChild(this.btn("DONE", () => close()));
  }

  /** the merchant stand: coins → cosmetics and decorations */
  shop(save: SaveData, onChange: () => void): void {
    const { box, close } = this.shell("ROY'S ODDITIES — DEVTOWN MERCHANT");
    const intro = document.createElement("div");
    intro.className = "modal-text dim";
    intro.textContent = `ROY: "Everything artisanal. Nothing AI-generated. Probably." — you have ◉ ${save.coins}`;
    box.appendChild(intro);
    const list = document.createElement("div");
    list.className = "level-list";
    const stock = shopStock();
    const items = [
      ...stock.cosmetics.map((c) => ({
        id: c.id,
        name: `${c.name} (wear)`,
        source: c.source,
        kind: "c" as const,
      })),
      ...stock.decor.map((d) => ({
        id: d.id,
        name: `${d.name} (room)`,
        source: d.source,
        kind: "d" as const,
      })),
    ];
    for (const item of items) {
      // Regular Customer power: Roy knocks 20% off
      const base = priceOf(item.source);
      const price = hasPower(save, "haggler") ? Math.ceil(base * 0.8) : base;
      const owned =
        item.kind === "c"
          ? save.cosmetics.unlocked.includes(item.id)
          : save.decor.unlocked.includes(item.id);
      const row = document.createElement("div");
      row.className = "level-row";
      const label = document.createElement("span");
      label.textContent = `${item.name} — ◉ ${price}`;
      row.appendChild(label);
      if (owned) {
        const sold = document.createElement("span");
        sold.className = "grade";
        sold.textContent = "OWNED";
        row.appendChild(sold);
      } else {
        row.appendChild(
          this.btn("BUY", () => {
            if (save.coins < price) {
              intro.textContent = `ROY: "Coins first, friend. You have ◉ ${save.coins}, this is ◉ ${price}."`;
              return;
            }
            save.coins -= price;
            if (item.kind === "c") unlockCosmetic(save, item.id);
            else {
              unlockDecor(save, item.id);
              togglePlaced(save, item.id);
            }
            audio.sfx("coin");
            onChange();
            close();
            this.shop(save, onChange);
          }),
        );
      }
      list.appendChild(row);
    }
    // Roy's exclusive: the TIDY companion module — pure cozy, pure coin sink
    if (agentsUnlocked(save) && !save.modulesUnlocked.includes("tidy")) {
      const row = document.createElement("div");
      row.className = "level-row";
      const label = document.createElement("span");
      label.textContent = "🤖 TIDY module (your agents dust your room) — ◉ 30";
      row.appendChild(label);
      row.appendChild(
        this.btn("BUY", () => {
          if (save.coins < 30) {
            audio.sfx("error");
            return;
          }
          save.coins -= 30;
          unlockModule(save, "tidy");
          audio.sfx("unlock");
          onChange();
          close();
          this.shop(save, onChange);
        }),
      );
      list.appendChild(row);
    }
    box.appendChild(list);
    box.appendChild(this.btn("LEAVE", () => close()));
  }

  /** place/remove unlocked decorations in the room */
  decorate(save: SaveData, onChange: () => void): void {
    const { box, close } = this.shell("DECORATE YOUR ROOM");
    const intro = document.createElement("div");
    intro.className = "modal-text dim";
    intro.textContent =
      "Every cleared level earns a decoration. Place them, rearrange your pride.";
    box.appendChild(intro);
    const list = document.createElement("div");
    list.className = "level-list";
    if (!save.decor.unlocked.length) {
      const d = document.createElement("div");
      d.className = "modal-text dim";
      d.textContent = "Nothing unlocked yet — the districts are waiting.";
      box.appendChild(d);
    }
    for (const id of save.decor.unlocked) {
      const d = DECOR.find((x) => x.id === id);
      if (!d) continue;
      const placed = save.decor.placed.includes(id);
      const row = document.createElement("div");
      row.className = "level-row";
      const label = document.createElement("span");
      label.textContent = `${placed ? "● " : "○ "}${d.name}`;
      row.append(
        label,
        this.btn(placed ? "PUT AWAY" : "PLACE", () => {
          togglePlaced(save, id);
          onChange();
          close();
          this.decorate(save, onChange);
        }),
      );
      list.appendChild(row);
    }
    box.appendChild(list);
    box.appendChild(this.btn("DONE", () => close()));
  }
}
