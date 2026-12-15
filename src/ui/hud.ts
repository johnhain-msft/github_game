/** DOM HUD strip: identity, hearts, XP bar, coins, location, sound toggle, map. */

import {
  levelForXp,
  maxHearts,
  xpToNext,
  type SaveData,
} from "../engine/progress";
import { audio } from "./audio";

export class Hud {
  private root: HTMLElement;
  private nameEl!: HTMLElement;
  private heartsEl!: HTMLElement;
  private xpEl!: HTMLElement;
  private xpFill!: HTMLElement;
  private coinsEl!: HTMLElement;
  private whereEl!: HTMLElement;
  private soundBtn!: HTMLButtonElement;
  private questEl!: HTMLElement;
  private aiEl!: HTMLElement;

  constructor(
    parent: HTMLElement,
    onMap: () => void,
    onHelp: () => void,
    onAi: () => void,
  ) {
    this.root = document.createElement("div");
    this.root.id = "hud";
    this.root.innerHTML = `
      <span class="hud-name"></span>
      <span class="hud-hearts"></span>
      <span class="hud-xp"><span class="hud-xpfill"></span><span class="hud-xptext"></span></span>
      <span class="hud-coins"></span>
      <span class="hud-where"></span>
      <span class="hud-quest hidden"></span>
      <span class="hud-right">
        <button class="hud-ai" title="Copilot Commons AI link"></button>
        <button class="hud-btn hud-help" title="how to play">?</button>
        <button class="hud-btn hud-map" title="travel (M)">MAP</button>
        <button class="hud-btn hud-sound" title="sound"></button>
      </span>`;
    parent.appendChild(this.root);
    this.nameEl = this.root.querySelector(".hud-name")!;
    this.heartsEl = this.root.querySelector(".hud-hearts")!;
    this.xpEl = this.root.querySelector(".hud-xptext")!;
    this.xpFill = this.root.querySelector(".hud-xpfill")!;
    this.coinsEl = this.root.querySelector(".hud-coins")!;
    this.whereEl = this.root.querySelector(".hud-where")!;
    this.soundBtn = this.root.querySelector(".hud-sound")!;
    this.questEl = this.root.querySelector(".hud-quest")!;
    this.aiEl = this.root.querySelector(".hud-ai")!;
    this.root.querySelector(".hud-map")!.addEventListener("click", onMap);
    this.root.querySelector(".hud-help")!.addEventListener("click", onHelp);
    this.aiEl.addEventListener("click", onAi);
    this.soundBtn.addEventListener("click", () => {
      audio.toggleMute();
      this.syncSound();
    });
    this.syncSound();
  }

  private syncSound(): void {
    this.soundBtn.textContent = audio.isMuted ? "🔇" : "🔊";
  }

  setAi(live: boolean, model: string, hosted = false): void {
    this.aiEl.textContent = live ? "AI ●" : "AI ○";
    this.aiEl.className = "hud-ai" + (live ? " live" : "");
    this.aiEl.title = live
      ? `Copilot link LIVE (${model}) — the Commons talks to real GitHub Copilot`
      : hosted
        ? "Copilot play is local-only — click for full-version setup"
        : "Copilot link offline — click for guided setup (no restart needed)";
  }

  setQuest(text: string | null): void {
    this.questEl.classList.toggle("hidden", !text);
    this.questEl.textContent = text ? `⭑ ${text}` : "";
  }

  update(save: SaveData, hearts: number, where: string): void {
    this.nameEl.textContent = `${save.name || "DEV"} · LV${levelForXp(save.xp)}`;
    this.heartsEl.textContent =
      "♥".repeat(Math.max(0, hearts)) +
      "♡".repeat(Math.max(0, maxHearts(save) - hearts));
    const { have, need } = xpToNext(save.xp);
    this.xpFill.style.width = `${Math.min(100, (have / need) * 100)}%`;
    this.xpEl.textContent = `XP ${save.xp}`;
    this.coinsEl.textContent = `◉ ${save.coins}`;
    this.whereEl.textContent = where;
  }
}
