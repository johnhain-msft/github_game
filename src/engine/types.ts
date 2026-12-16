/** Shared engine types. The engine never touches the DOM. Top-down (Zelda-like) movement. */

export interface Vec {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Facing = "up" | "down" | "left" | "right";

/** Input state sampled once per fixed step. */
export interface InputSample {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  /** edge-triggered interact/talk/enter */
  interactPressed: boolean;
}

export const IDLE_INPUT: InputSample = {
  left: false,
  right: false,
  up: false,
  down: false,
  interactPressed: false,
};

/** One entity placed on the map via a legend character. */
export type EntitySpec =
  | { kind: "spawn" }
  | { kind: "exit" }
  | { kind: "coin" }
  | { kind: "checkpoint" }
  | {
      kind: "bot";
      bot: string;
      range?: number;
      /** encounter id this bot challenges you with on contact (a field skirmish);
       *  without one the bot is a mere nuisance: touch hurts + knocks back */
      fight?: string;
    }
  | { kind: "encounter"; encounterId: string }
  | { kind: "door"; target: string; label?: string; locked?: boolean }
  | { kind: "sign"; text: string[] }
  | { kind: "npc"; npc: string; text: string[] }
  | { kind: "shop" }
  | { kind: "mirror" }
  | { kind: "shelf" }
  | { kind: "decorspot"; slot: number };

export interface LevelData {
  id: string;
  world: string;
  name: string;
  /** ASCII map: '#' wall, '^' hazard, '.'/' ' floor, legend chars place entities on floor. */
  map: string[];
  legend: Record<string, EntitySpec>;
  /** Shown once on entry. */
  intro?: string[];
  /** Chiptune track key. */
  music?: string;
  /** Art/backdrop key (floor + ambience theme). */
  backdrop?: string;
  /** companions stay home on this level (puzzle floors, cutscenes) */
  noCompanion?: boolean;
}

/** Events emitted by the movement step — the UI replays these; sims assert on them. */
export type StepEvent =
  | { type: "coin"; at: Vec; index: number }
  | { type: "hurt"; at: Vec; cause: "hazard" | "bot" }
  /** a wandering Syndicate bot caught you — it wants a fight, not a shove */
  | { type: "botFight"; encounterId: string; botIndex: number; at: Vec }
  | { type: "checkpoint"; at: Vec }
  | { type: "exit" }
  | { type: "encounter"; encounterId: string; index: number }
  | { type: "door"; target: string; locked?: boolean; label?: string }
  | { type: "sign"; text: string[] }
  | { type: "npc"; npc: string; text: string[] }
  | { type: "shop" }
  | { type: "mirror" }
  | { type: "shelf" }
  | { type: "step"; at: Vec }
  /** a deployed agent companion fetched a coin (coin value, no XP) */
  | { type: "companionCoin"; at: Vec; index: number }
  /** scout module: the companion found and pinged a quest target */
  | { type: "companionPing"; at: Vec; index: number }
  /** greet module: the companion said hello to a townsperson */
  | { type: "companionGreet"; at: Vec; npc: string }
  /** patrol module: a Syndicate bot is close — heads up */
  | { type: "companionAlert"; at: Vec }
  /** tidy module: a decor piece got a dusting and a sparkle */
  | { type: "companionTidy"; at: Vec };
