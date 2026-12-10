/**
 * DOM modals: dialogue pages, level select, trophy shelf, skill bench, travel
 * map, intro (name + avatar — gender-neutral by construction), and the ending.
 * Player-entered text (the name) only ever flows through textContent.
 */

import {
  MASTERY_TO_CRAFT,
  SKILLS_TO_FORGE,
  agentsUnlocked,
  craftSkill,
  craftable,
  forgeMacro,
  forgeUnlocked,
  type SaveData,
  type TrophyData,
} from "../engine/progress";
import { ALL_LEVELS, WORLDS, type WorldMeta } from "../game/worlds/registry";
import { audio } from "./audio";
import { SKINS, HAIRS, JACKETS, renderSprite } from "./sprites";

export class Modals {
  private root: HTMLElement;

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.id = "modals";
    parent.appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.root.childElementCount > 0;
  }

  closeAll(): void {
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
      ctx.clearRect(0, 0, 16, 16);
      ctx.drawImage(renderSprite("dev", save.avatar), 0, 0);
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
    box.appendChild(this.btn("CLOSE", () => close()));
  }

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
          const hired = save.agentHires.includes(m.name);
          row.appendChild(
            this.btn(hired ? "DISMISS AGENT" : "HIRE AS AGENT 🤖", () => {
              if (hired)
                save.agentHires = save.agentHires.filter((n) => n !== m.name);
              else save.agentHires.push(m.name);
              audio.sfx("unlock");
              onChange();
              close();
              this.bench(save, onChange);
            }),
          );
        }
        list.appendChild(row);
      }
      if (agentsUnlocked(save)) {
        const ai = document.createElement("div");
        ai.className = "modal-text dim";
        ai.textContent =
          "AGENTS (unlocked!): a hired agent runs its macro automatically at the start of every fight. You built an automation — and you understand every command in it. That's the difference between you and the Syndicate.";
        box.appendChild(ai);
      }
    }
    box.appendChild(this.btn("CLOSE", () => close()));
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
}
