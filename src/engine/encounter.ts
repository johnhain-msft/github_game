/**
 * Encounter runtime — terminal combat. An encounter is a sequence of objectives,
 * each validated against the simulated VMs after every command. Completing an
 * objective damages the enemy; repeated errors let the enemy strike. Headless:
 * `playEncounter` lets tests prove every lesson is solvable by its solution script.
 */

import { ActionsVM } from "./actionsvm";
import type { ModuleId, PlayerAgent } from "./agents";
import { AgentVM } from "./agentvm";
import { CopilotVM } from "./copilotvm";
import { EnterpriseVM } from "./entvm";
import { GitVM } from "./gitvm";
import { HubVM } from "./hubvm";
import { L, type OutLine, type ShellEnv, createEnv, runShell } from "./shell";

export interface VMs {
  env: ShellEnv;
  git: GitVM;
  hub: HubVM;
  copilot: CopilotVM;
  actions: ActionsVM;
  ent: EnterpriseVM;
  agent: AgentVM;
}

/** per-run context the app injects: the player's authored agent roster */
export interface EncounterCtx {
  roster?: PlayerAgent[];
}

export interface Objective {
  id: string;
  /** shown in the objective banner */
  desc: string;
  check: (vms: VMs) => boolean;
  /** tiered hints, gentlest first; the last one basically gives the command */
  hints: string[];
  /** shown once on completion — the teaching beat */
  teach?: string;
  /** mastery counters credited on completion, e.g. ["git commit"] */
  credit?: string[];
  /** world reaction when this objective completes (e.g. a teammate pushes) */
  onDone?: (vms: VMs) => void;
  /** live-AI mode: what the grader accepts as success for free-text conversation;
   *  `context` feeds extra state (e.g. the player's agent cards) to the grader */
  ai?: { goal: string; context?: (vms: VMs) => string };
  /** show the rubric ingredient checklist for this objective (prompt duels) */
  duel?: boolean;
  xp: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  taunt: string;
  /** attack flavor line */
  attack: string;
}

export interface EncounterDef {
  id: string;
  world: string;
  enemy: EnemyDef;
  intro: string[];
  /** seed the VMs/filesystem before the fight */
  setup?: (vms: VMs) => void;
  objectives: Objective[];
  outro: string[];
  /** proof-of-solvability: commands that must clear every objective (asserted in tests) */
  solution: string[];
  /** this fight reads the player's authored agent cards (shows EDIT AGENTS) */
  usesRoster?: boolean;
  /** golden roster fixture so CI can prove roster lessons solvable */
  solutionCtx?: EncounterCtx;
  /** reward on victory, e.g. a new companion behavior module */
  grants?: { module?: ModuleId };
  /** pre-condition: return a message to block entry (e.g. "author a card first") */
  requires?: (ctx: EncounterCtx) => string | null;
}

export type EncEvent =
  | { type: "damage"; hp: number; maxHp: number }
  | { type: "enemyAttack"; hearts: number }
  | { type: "objectiveDone"; index: number; xp: number }
  | { type: "win"; xp: number }
  | { type: "down" };

export interface EncounterState {
  def: EncounterDef;
  vms: VMs;
  current: number;
  enemyHp: number;
  maxHp: number;
  hearts: number;
  maxHearts: number;
  errStreak: number;
  hintTier: number;
  hintsUsed: number;
  commandCount: number;
  transcript: string[];
  creditEarned: string[];
  xpEarned: number;
  done: boolean;
  downed: boolean;
}

export const ERRORS_PER_ATTACK = 3;

export function createVMs(ctx?: EncounterCtx): VMs {
  const vms = {
    env: createEnv(),
    git: new GitVM(),
    hub: new HubVM(),
    copilot: new CopilotVM(),
    actions: new ActionsVM(),
    ent: new EnterpriseVM(),
    agent: new AgentVM(),
  };
  vms.agent.roster = ctx?.roster ?? [];
  return vms;
}

export function startEncounter(
  def: EncounterDef,
  hearts: number,
  ctx?: EncounterCtx,
): EncounterState {
  const vms = createVMs(ctx);
  vms.env.git = vms.git;
  vms.env.hub = vms.hub;
  vms.env.copilot = vms.copilot;
  vms.env.actions = vms.actions;
  vms.env.ent = vms.ent;
  vms.env.agent = vms.agent;
  // roster lessons see the player's cards as the real files they are
  if (def.usesRoster) vms.agent.installRoster(vms.env);
  def.setup?.(vms);
  return {
    def,
    vms,
    current: 0,
    enemyHp: def.objectives.length,
    maxHp: def.objectives.length,
    hearts,
    maxHearts: hearts,
    errStreak: 0,
    hintTier: 0,
    hintsUsed: 0,
    commandCount: 0,
    transcript: [],
    creditEarned: [],
    xpEarned: 0,
    done: false,
    downed: false,
  };
}

/** apply one objective completion: damage, xp, credit, teach, world reaction */
function completeCurrent(
  st: EncounterState,
  lines: OutLine[],
  events: EncEvent[],
): void {
  const obj = currentObjective(st);
  if (!obj) return;
  st.enemyHp--;
  st.xpEarned += obj.xp;
  if (obj.credit) st.creditEarned.push(...obj.credit);
  events.push({ type: "objectiveDone", index: st.current, xp: obj.xp });
  events.push({ type: "damage", hp: st.enemyHp, maxHp: st.maxHp });
  if (obj.teach) lines.push(L("sys", `» ${obj.teach}`));
  obj.onDone?.(st.vms);
  st.current++;
  st.hintTier = 0;
  st.errStreak = 0;
}

/** Live-AI path: the grader (not a state check) passed the current objective. */
export function externalComplete(st: EncounterState): EncTurn {
  const lines: OutLine[] = [];
  const events: EncEvent[] = [];
  if (st.done || st.downed) return { lines, events };
  completeCurrent(st, lines, events);
  // follow-on objectives whose state checks already hold complete too
  let obj = currentObjective(st);
  while (obj && obj.check(st.vms)) {
    completeCurrent(st, lines, events);
    obj = currentObjective(st);
  }
  if (st.current >= st.def.objectives.length && !st.done) {
    st.done = true;
    events.push({ type: "win", xp: st.xpEarned });
  }
  return { lines, events };
}

export function currentObjective(st: EncounterState): Objective | null {
  return st.def.objectives[st.current] ?? null;
}

export interface EncTurn {
  lines: OutLine[];
  events: EncEvent[];
}

export function encounterCommand(st: EncounterState, raw: string): EncTurn {
  const events: EncEvent[] = [];
  const trimmed = raw.trim();
  if (!trimmed || st.done || st.downed) return { lines: [], events };
  st.transcript.push(`$ ${trimmed}`);
  st.commandCount++;

  // hint is a game command, free of enemy attention
  if (trimmed === "hint") {
    const obj = currentObjective(st);
    if (!obj) return { lines: [], events };
    const tier = Math.min(st.hintTier, obj.hints.length - 1);
    st.hintTier++;
    st.hintsUsed++;
    return { lines: [L("hint", `☆ ${obj.hints[tier]}`)], events };
  }

  const lines = runShell(st.vms.env, trimmed);
  const hadError = lines.some((l) => l.kind === "err");

  // evaluate the current objective (and any that became true in the same action)
  let progressed = false;
  let obj = currentObjective(st);
  while (obj && obj.check(st.vms)) {
    progressed = true;
    completeCurrent(st, lines, events);
    obj = currentObjective(st);
  }

  if (!progressed && hadError) {
    st.errStreak++;
    if (st.errStreak < ERRORS_PER_ATTACK) {
      // telegraph the attack rule so damage is never a mystery
      const left = ERRORS_PER_ATTACK - st.errStreak;
      lines.push(
        L(
          "sys",
          `⚠ ${st.def.enemy.name} senses the fumble — ${left} more error${left === 1 ? "" : "s"} and it strikes (−1 ♥)`,
        ),
      );
    } else {
      st.errStreak = 0;
      st.hearts--;
      events.push({ type: "enemyAttack", hearts: st.hearts });
      lines.push(
        L("err", `⚡ ${st.def.enemy.name}: ${st.def.enemy.attack} (−1 ♥)`),
      );
      if (st.hearts <= 0) {
        st.downed = true;
        events.push({ type: "down" });
      } else {
        // the blow knocks a hint LOOSE — struggling players get help, free
        const o = currentObjective(st);
        if (o) {
          const tier = Math.min(st.hintTier, o.hints.length - 1);
          st.hintTier++;
          lines.push(
            L("hint", `☆ the impact shakes something loose: ${o.hints[tier]}`),
          );
        }
      }
    }
  }

  if (st.current >= st.def.objectives.length && !st.done) {
    st.done = true;
    events.push({ type: "win", xp: st.xpEarned });
  }
  return { lines, events };
}

/** Re-evaluate the current objective chain after external state changed
 *  (e.g. the player edited an agent card mid-fight). */
export function recheckObjectives(st: EncounterState): EncTurn {
  const lines: OutLine[] = [];
  const events: EncEvent[] = [];
  if (st.done || st.downed) return { lines, events };
  let obj = currentObjective(st);
  while (obj && obj.check(st.vms)) {
    completeCurrent(st, lines, events);
    obj = currentObjective(st);
  }
  if (st.current >= st.def.objectives.length && !st.done) {
    st.done = true;
    events.push({ type: "win", xp: st.xpEarned });
  }
  return { lines, events };
}

/** Retry after a knock-down: same setup, full hearts, XP/transcript kept out (fresh run). */
export function retryEncounter(
  st: EncounterState,
  ctx?: EncounterCtx,
): EncounterState {
  return startEncounter(
    st.def,
    st.maxHearts,
    ctx ?? { roster: st.vms.agent.roster },
  );
}

/** Headless solvability proof: run the solution script, return the final state. */
export function playEncounter(
  def: EncounterDef,
  commands: string[],
  hearts = 3,
  ctx?: EncounterCtx,
): EncounterState {
  const st = startEncounter(def, hearts, ctx ?? def.solutionCtx);
  for (const c of commands) {
    encounterCommand(st, c);
    if (st.done) break;
  }
  return st;
}
