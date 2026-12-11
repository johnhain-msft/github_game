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
  | { kind: "bot"; bot: string; range?: number }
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
}

/** Events emitted by the movement step — the UI replays these; sims assert on them. */
export type StepEvent =
  | { type: "coin"; at: Vec; index: number }
  | { type: "hurt"; at: Vec; cause: "hazard" | "bot" }
  | { type: "checkpoint"; at: Vec }
  | { type: "exit" }
  | { type: "encounter"; encounterId: string; index: number }
  | { type: "door"; target: string; locked?: boolean; label?: string }
  | { type: "sign"; text: string[] }
  | { type: "npc"; npc: string; text: string[] }
  | { type: "shop" }
  | { type: "mirror" }
  | { type: "shelf" }
  | { type: "step"; at: Vec };
