/** Shared engine types. The engine never touches the DOM. */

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

/** Input state sampled once per fixed step. */
export interface InputSample {
  left: boolean;
  right: boolean;
  /** held */
  jump: boolean;
  /** edge-triggered this step */
  jumpPressed: boolean;
  down: boolean;
  /** edge-triggered interact/enter-door */
  interactPressed: boolean;
}

export const IDLE_INPUT: InputSample = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
  down: false,
  interactPressed: false,
};

/** One entity placed on the map via a legend character. */
export type EntitySpec =
  | { kind: "spawn" }
  | { kind: "exit" }
  | { kind: "coin" }
  | { kind: "checkpoint" }
  | { kind: "bot"; bot: string; range?: number }
  | { kind: "encounter"; encounterId: string }
  | { kind: "door"; target: string; label?: string; locked?: boolean }
  | { kind: "sign"; text: string[] }
  | { kind: "npc"; npc: string; text: string[] };

export interface LevelData {
  id: string;
  world: string;
  name: string;
  /** ASCII map: '#' solid, '=' one-way platform, '^' hazard, '.'/' ' empty,
   *  any legend char places an entity on an empty tile. */
  map: string[];
  legend: Record<string, EntitySpec>;
  /** Shown once on entry. */
  intro?: string[];
  /** Chiptune track key. */
  music?: string;
  /** Art/backdrop key. */
  backdrop?: string;
}

/** Events emitted by the physics step — the UI replays these; sims assert on them. */
export type StepEvent =
  | { type: "coin"; at: Vec }
  | { type: "hurt"; at: Vec; cause: "hazard" | "bot" }
  | { type: "stomp"; at: Vec; bot: string }
  | { type: "checkpoint"; at: Vec }
  | { type: "exit" }
  | { type: "encounter"; encounterId: string; index: number }
  | { type: "door"; target: string; locked?: boolean; label?: string }
  | { type: "sign"; text: string[] }
  | { type: "npc"; npc: string; text: string[] }
  | { type: "land"; at: Vec }
  | { type: "jump" };
