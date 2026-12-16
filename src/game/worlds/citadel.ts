/**
 * Nullware Citadel — Act III's endgame (Everything GitHub Copilot, the
 * enterprise practice): orchestration & swarms, spec-driven development,
 * SDLC gates & marketplace lockdown, the notification funnel, token budgets,
 * agent evals — and the Orchestrator itself, rehabilitated, not destroyed.
 * aiGraded: the live Copilot converses here; every solution stays offline.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { agentToMarkdown, type PlayerAgent } from "../../engine/agents";
import { ENEMIES } from "../enemies";
import { fileContains, ran, seed } from "./helpers";

const W = "citadel";

/** golden roster: a lead + a handoff listener, distinct jobs, clean cards */
const GOLDEN_DUO: PlayerAgent[] = [
  {
    id: "doc-droid",
    name: "Doc Droid",
    description: "Collects coins along my route through town.",
    instructions: "Stay close. Grab what sparkles. Never touch the lessons.",
    tools: ["Save Point"],
    triggers: ["fight-start"],
    module: "fetch",
    createdISO: "2026-01-01",
  },
  {
    id: "night-shift",
    name: "Night Shift",
    description: "Guards handoff tasks after hours and reports at dawn.",
    instructions:
      "Receive the handoff. Finish the checklist. Report in one line.",
    tools: [],
    triggers: ["handoff"],
    module: null,
    createdISO: "2026-01-02",
  },
];

export const CITADEL_ENCOUNTERS: EncounterDef[] = [
  // ───────────────────────────── n1 · The Outer Wall ──
  {
    id: "n-orchestrate",
    world: W,
    enemy: ENEMIES.stampede,
    usesRoster: true,
    solutionCtx: { roster: GOLDEN_DUO },
    requires: (ctx) =>
      (ctx.roster?.length ?? 0) >= 2
        ? null
        : "The Outer Wall only parts for a HANDLER — bring at least TWO authored agent cards (the Forge on Main Street presses them).",
    intro: [
      "The Citadel's outer wall. Behind it: the thunder of forty agents doing nobody-knows-what.",
      'THE STAMPEDE: "More agents! More SPEED! Coordination is a bottleneck! TRAMPLE!"',
      "(You brought your OWN agents. Show the Syndicate what a handled relay looks like.)",
    ],
    objectives: [
      {
        id: "listener",
        desc: "One of your agents must LISTEN: give a card the handoff trigger (⚒ EDIT AGENTS)",
        check: (v) =>
          v.agent.roster.some((a) => a.triggers.includes("handoff")),
        hints: [
          "⚒ EDIT AGENTS opens your Forge — tick 'handoff' on the teammate that should receive work.",
        ],
        teach:
          "a relay needs a RECEIVER: the handoff trigger is an agent saying 'route continuations to me'.",
        xp: 15,
      },
      {
        id: "relay",
        desc: 'Run the relay: agent run <lead> "… and hand off to <listener>"',
        check: (v) =>
          v.agent.relays.some(
            (r) =>
              v.agent.roster.some((a) => a.id === r.from) &&
              v.agent.roster.some((a) => a.id === r.to),
          ),
        hints: [
          "agent list shows your ids.",
          'e.g.: agent run doc-droid "sweep the wall and hand off to night-shift"',
        ],
        teach:
          "YOUR agents, relaying YOUR task, on a trigger YOU designed. That's orchestration — the Stampede is just noise.",
        credit: ["agent run"],
        xp: 20,
      },
      {
        id: "topology",
        desc: "Review the formation: agent list",
        check: (v) => ran(v, "agent list"),
        hints: ["type: agent list"],
        teach:
          "one lead, one listener, zero collisions. Topology beats headcount.",
        credit: ["agent list"],
        ai: {
          goal: "PASS if the player describes their two-agent relay topology sensibly (who leads, who listens for handoff, why the split).",
          context: (vms) =>
            vms.agent.roster.map((a) => agentToMarkdown(a)).join("\n\n"),
        },
        xp: 10,
      },
    ],
    outro: [
      "The Stampede slows to watch two — just TWO — of your agents finish what its forty could not.",
      '"…what is," it asks, pawing the ground, "a \'plan\'?"',
    ],
    solution: [
      'agent run doc-droid "sweep the wall and hand off to night-shift"',
      "agent list",
    ],
  },
  {
    id: "n-swarm",
    world: W,
    enemy: ENEMIES.paneTangle,
    intro: [
      "Inside the wall: a war room of terminal panes, three agents hammering the same file.",
      'THE PANE TANGLE: "swarm.js is EVERYONE\'s file! First agent to save WINS! Again! And again!"',
      "(A swarm plan gives every file ONE writer. Write the plan, run the swarm.)",
    ],
    objectives: [
      {
        id: "plan",
        desc: "Write the swarm plan: plan.txt with one '<agent> -> <file>' line per worker",
        check: (v) =>
          fileContains(v, "plan.txt", "->") &&
          fileContains(v, "plan.txt", "builder") &&
          fileContains(v, "plan.txt", "reviewer"),
        hints: [
          'echo "builder -> src/app.js" > plan.txt — then echo "reviewer -> review.md" >> plan.txt',
        ],
        teach:
          "the plan is the whole trick: files are territories, and every territory has ONE flag.",
        xp: 15,
      },
      {
        id: "run",
        desc: "Run it: swarm run plan.txt",
        check: (v) => v.agent.swarmOk,
        hints: ["type: swarm run plan.txt"],
        teach:
          "fan-out, parallel panes, clean join — because the collisions were designed OUT beforehand.",
        credit: ["swarm run"],
        xp: 15,
      },
      {
        id: "scale",
        desc: "Scale it: add a third worker ('docser -> docs.md') and run again",
        check: (v) =>
          fileContains(v, "plan.txt", "docser") &&
          v.agent.swarmOk &&
          v.env.history.filter((h) => h.startsWith("swarm run")).length >= 2,
        hints: [
          'echo "docser -> docs.md" >> plan.txt — then swarm run plan.txt',
        ],
        teach:
          "scaling a GOOD topology is append-a-line. Scaling a bad one is a war crime in a trench coat.",
        credit: ["swarm run"],
        xp: 15,
      },
    ],
    outro: [
      "The war room panes settle into a tidy grid, each agent in its own territory.",
      'THE PANE TANGLE combs itself apart, pane by pane. "one file…" it repeats, "…one writer."',
    ],
    solution: [
      'echo "builder -> src/app.js" > plan.txt',
      'echo "reviewer -> review.md" >> plan.txt',
      "swarm run plan.txt",
      'echo "docser -> docs.md" >> plan.txt',
      "swarm run plan.txt",
    ],
  },
  // ───────────────────────────── n2 · Hall of Specs ──
  {
    id: "n-spec",
    world: W,
    enemy: ENEMIES.vibeCoder,
    intro: [
      "The Hall of Specs — empty frames where specifications should hang.",
      'THE VIBE CODER: "I shipped a BEAUTIFUL feature last night! What does it do? It does VIBES."',
      "(Spec first: goal, non-goals, acceptance. Then the agent builds EXACTLY that — twice.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("citadel-core");
      r.issues.push(
        {
          n: 1,
          title: "throttle the crane under load",
          closed: false,
          author: "mona",
        },
        {
          n: 2,
          title: "dock lights flicker during deploys",
          closed: false,
          author: "pip",
        },
      );
      r.seq = 2;
      seed(v, [
        'echo "---" > .github/agents/coder.md',
        'echo "name: coder" >> .github/agents/coder.md',
        'echo "description: implements the spec exactly and opens a PR" >> .github/agents/coder.md',
        'echo "---" >> .github/agents/coder.md',
        'echo "Read spec.md. Build the GOAL. Respect NON-GOALS. Prove ACCEPTANCE." >> .github/agents/coder.md',
      ]);
    },
    objectives: [
      {
        id: "spec",
        desc: "Hang the spec: spec.md with GOAL, NON-GOALS and ACCEPTANCE",
        check: (v) =>
          fileContains(v, "spec.md", "GOAL") &&
          fileContains(v, "spec.md", "ACCEPTANCE"),
        hints: [
          'echo "GOAL: throttle crane under load. NON-GOALS: UI rewrite. ACCEPTANCE: lift test passes at 2x load" > spec.md',
        ],
        teach:
          "a spec is a contract with your future reviewer: what, what NOT, and how we'll know. Three lines beat three meetings.",
        xp: 15,
      },
      {
        id: "build1",
        desc: 'Build from spec: agent run coder "implement spec.md for issue #1"',
        check: (v) => (v.hub.repos["citadel-core"]?.prs.length ?? 0) >= 1,
        hints: ['type: agent run coder "implement spec.md for issue #1"'],
        teach:
          "spec-driven: the agent builds against the CONTRACT, not against your mood.",
        credit: ["agent run"],
        xp: 15,
      },
      {
        id: "stack",
        desc: 'Stack the next change on top: agent run coder "implement issue #2 stacked on PR 1"',
        check: (v) => (v.hub.repos["citadel-core"]?.prs.length ?? 0) >= 2,
        hints: ['type: agent run coder "implement issue #2 stacked on PR 1"'],
        teach:
          "stacked PRs: small, ordered, each reviewable alone. The reviewer reads a STAIRCASE, not a wall.",
        credit: ["agent run"],
        xp: 15,
      },
      {
        id: "loop",
        desc: "Close the loop: review and merge the FIRST of the stacked PRs",
        check: (v) => v.hub.repos["citadel-core"]?.prs[0]?.merged === true,
        hints: [
          "the stack landed as PRs #3 and #4 (the agent announced them) — the bottom of the stack merges first.",
          "gh pr review 3 --approve -R citadel-core — then gh pr merge 3 -R citadel-core",
        ],
        teach:
          "spec → build → stack → review → merge. The loop is the practice. Vibes are not in it.",
        credit: ["gh pr review", "gh pr merge"],
        xp: 15,
      },
    ],
    outro: [
      "A spec hangs in the first frame. Under it, two small PRs, one merged, one waiting its turn.",
      'THE VIBE CODER stares at the acceptance criteria. "…you can know IN ADVANCE?" it whispers, shaken.',
    ],
    solution: [
      'echo "GOAL: throttle crane under load. NON-GOALS: UI rewrite. ACCEPTANCE: lift test passes at 2x load" > spec.md',
      'agent run coder "implement spec.md for issue #1"',
      'agent run coder "implement issue #2 stacked on PR 1"',
      "gh pr review 3 --approve -R citadel-core",
      "gh pr merge 3 -R citadel-core",
    ],
  },
  {
    id: "n-speckit",
    world: W,
    enemy: ENEMIES.snowflakePress,
    intro: [
      "A printing press stamping out spec formats — every sheet different, none compatible.",
      'THE SNOWFLAKE PRESS: "Marketing specs in PROSE! Platform specs in HAIKU! Bespoke! Artisanal! UNGREPPABLE!"',
      "(One template, stamped everywhere. The org catalog carries it.)",
    ],
    objectives: [
      {
        id: "kit",
        desc: "Forge the template: templates/spec.md with the three sections",
        check: (v) =>
          fileContains(v, "templates/spec.md", "GOAL") &&
          fileContains(v, "templates/spec.md", "ACCEPTANCE"),
        hints: [
          'echo "GOAL: … NON-GOALS: … ACCEPTANCE: …" > templates/spec.md',
        ],
        teach:
          "the template IS the standard: every team fills the same three blanks.",
        xp: 10,
      },
      {
        id: "stamp",
        desc: "Stamp two team specs from it: specs/crane.md and specs/lights.md",
        check: (v) =>
          fileContains(v, "specs/crane.md", "GOAL") &&
          fileContains(v, "specs/lights.md", "GOAL"),
        hints: [
          'echo "GOAL: crane throttle. NON-GOALS: UI. ACCEPTANCE: 2x load test" > specs/crane.md — same shape for specs/lights.md',
        ],
        teach:
          "two teams, one grammar — now a reviewer (or an agent) can read EVERY spec the same way.",
        xp: 15,
      },
      {
        id: "catalog",
        desc: "Publish the kit to the org catalog: plugin install spec-kit",
        check: (v) => v.agent.plugins["spec-kit"]?.installed === true,
        hints: ["type: plugin install spec-kit"],
        teach:
          "the catalog is distribution: install the kit, inherit the templates. Standards you can `install` actually spread.",
        credit: ["plugin install"],
        xp: 15,
      },
    ],
    outro: [
      "The press re-tools itself to stamp ONE beautiful format, forever.",
      'THE SNOWFLAKE PRESS prints a test sheet. "…grep-able," it says, misty-eyed.',
    ],
    solution: [
      'echo "GOAL: … NON-GOALS: … ACCEPTANCE: …" > templates/spec.md',
      'echo "GOAL: crane throttle. NON-GOALS: UI. ACCEPTANCE: 2x load test" > specs/crane.md',
      'echo "GOAL: steady lights. NON-GOALS: new fixtures. ACCEPTANCE: zero flicker over 10 deploys" > specs/lights.md',
      "plugin install spec-kit",
    ],
  },
  // ───────────────────────────── n3 · The Gatekeeping Engine ──
  {
    id: "n-gates",
    world: W,
    enemy: ENEMIES.yoloGate,
    intro: [
      "The Gatekeeping Engine: four great arches — spec, build, review, ship — all swinging loose.",
      'THE YOLO GATE: "Four stages?! Just SHIP! The rework loop is a LIFESTYLE!"',
      "(Set a rule on every arch. An SDLC with gates is a pipeline; without, it's a water slide.)",
    ],
    objectives: [
      {
        id: "specgate",
        desc: 'Gate the first arch: gate set spec "approved spec.md exists"',
        check: (v) => !!v.agent.gates["spec"],
        hints: ['type: gate set spec "approved spec.md exists"'],
        teach:
          "nothing builds until the contract exists. The first gate is the cheapest.",
        credit: ["gate set"],
        xp: 10,
      },
      {
        id: "midgates",
        desc: "Gate build AND review",
        check: (v) => !!v.agent.gates["build"] && !!v.agent.gates["review"],
        hints: [
          'gate set build "tests green" — then gate set review "1 human approval, suggestions resolved"',
        ],
        teach:
          "build proves the machine's half; review proves the human's. Different gates, both load-bearing.",
        credit: ["gate set"],
        xp: 15,
      },
      {
        id: "shipgate",
        desc: 'Gate the last arch: gate set ship "deploy gated by environment reviewers"',
        check: (v) => !!v.agent.gates["ship"],
        hints: ['type: gate set ship "deploy gated by environment reviewers"'],
        teach:
          "the ship gate is where rework STOPS being cheap — everything before it was rehearsal.",
        credit: ["gate set"],
        xp: 10,
      },
      {
        id: "inspect",
        desc: "Walk the arches: gate list",
        check: (v) => ran(v, "gate list"),
        hints: ["type: gate list"],
        teach:
          "four gates, four rules, zero water slide. Rework now loops INSIDE stages, not across prod.",
        credit: ["gate list"],
        xp: 5,
      },
    ],
    outro: [
      "The four arches close with the satisfying CLUNK of process that will never be noticed again — which is the point.",
      'THE YOLO GATE tries to yolo through arch one and bounces off a missing spec. "…fair," it admits.',
    ],
    solution: [
      'gate set spec "approved spec.md exists"',
      'gate set build "tests green"',
      'gate set review "1 human approval, suggestions resolved"',
      'gate set ship "deploy gated by environment reviewers"',
      "gate list",
    ],
  },
  {
    id: "n-lockdown",
    world: W,
    enemy: ENEMIES.greyMarket,
    intro: [
      "A night market of unpinned plugins and ungoverned AI toggles, lit by someone else's incident.",
      'THE GREY MARKET: "Latest version! Every night a surprise! AI features for everyone, governed by NOBODY!"',
      "(The tech lead's lockdown: refuse the junk, pin the trusted, write the org's AI law.)",
    ],
    objectives: [
      {
        id: "refuse",
        desc: "Test the market's best offer: plugin install yolo-deployer",
        check: (v) =>
          ran(v, "plugin install yolo-deployer") &&
          !v.agent.plugins["yolo-deployer"]?.installed,
        hints: [
          "type: plugin install yolo-deployer — the allow-list answers for you",
        ],
        teach:
          "the refusal is pre-made: the org decided ONCE so no 2 AM 'just this once' can.",
        xp: 10,
      },
      {
        id: "pin",
        desc: "Pin what the org trusts: install AND lock contoso-review",
        check: (v) => v.agent.plugins["contoso-review"]?.locked === true,
        hints: [
          "plugin install contoso-review — then plugin lock contoso-review",
        ],
        teach:
          "locked = the version you reviewed is the version you run. Upgrades make appointments.",
        credit: ["plugin lock"],
        xp: 15,
      },
      {
        id: "ailaw",
        desc: "Write the org's AI law: gh policy set ai.marketplace allow-list",
        check: (v) => v.ent.policies["ai.marketplace"] === "allow-list",
        hints: ["type: gh policy set ai.marketplace allow-list"],
        teach:
          "admin controls for AI are ordinary policy — same cascade, same audit trail, new subject.",
        credit: ["gh policy set"],
        xp: 10,
      },
      {
        id: "features",
        desc: "And the feature gate: gh policy set copilot.features reviewed-only",
        check: (v) => v.ent.policies["copilot.features"] === "reviewed-only",
        hints: ["type: gh policy set copilot.features reviewed-only"],
        teach:
          "every AI capability answers the same three questions: who allowed it, who audits it, who turns it off.",
        credit: ["gh policy set"],
        xp: 15,
      },
    ],
    outro: [
      "The market stalls fold up one by one as the allow-list light sweeps the alley.",
      'THE GREY MARKET packs its unpinned wares. "…reviewed-only," it grumbles, "no fun at ALL." (Correct.)',
    ],
    solution: [
      "plugin install yolo-deployer",
      "plugin install contoso-review",
      "plugin lock contoso-review",
      "gh policy set ai.marketplace allow-list",
      "gh policy set copilot.features reviewed-only",
    ],
  },
  // ───────────────────────────── n4 · Signal Tower ──
  {
    id: "n-funnel",
    world: W,
    enemy: ENEMIES.notificationHydra,
    intro: [
      "The Signal Tower, buried in paper: 47 notifications, arriving faster than anyone can read.",
      'THE NOTIFICATION HYDRA: "A star! A digest! A MENTION! All equally LOUD! Read everything! Do NOTHING!"',
      "(The funnel: list, execute what's executable, refuse to pet the noise.)",
    ],
    setup: (v) => {
      v.agent.tasks = [
        {
          id: 1,
          text: "CI failed on main — diagnose and rerun",
          executable: true,
          done: false,
        },
        {
          id: 2,
          text: "someone starred the repo ⭐",
          executable: false,
          done: false,
        },
        {
          id: 3,
          text: "review requested: PR #12",
          executable: true,
          done: false,
        },
        {
          id: 4,
          text: "weekly digest: 47 updates across 12 repos",
          executable: false,
          done: false,
        },
        {
          id: 5,
          text: "security alert: bump lodash to 4.17.21",
          executable: true,
          done: false,
        },
      ];
    },
    objectives: [
      {
        id: "funnel",
        desc: "Pour it all into the funnel: task list",
        check: (v) => ran(v, "task list"),
        hints: ["type: task list"],
        teach:
          "five notifications, THREE verbs. The funnel's only question: can anything be DONE?",
        credit: ["task list"],
        xp: 5,
      },
      {
        id: "execute",
        desc: "Do the real ones: complete tasks 1, 3 and 5",
        check: (v) =>
          v.agent.tasks.filter((t) => t.executable).every((t) => t.done),
        hints: ["task done 1 — then task done 3 — then task done 5"],
        teach:
          "executable tasks have a next action; everything else is weather. Work the verbs.",
        credit: ["task done"],
        xp: 20,
      },
      {
        id: "resist",
        desc: "Try to 'do' the star notification (task done 2) — and let the funnel refuse",
        check: (v) =>
          v.env.history.some((h) => h.trim() === "task done 2") &&
          v.agent.tasks.find((t) => t.id === 2)?.done === false,
        hints: [
          "type: task done 2 — there is no action inside it. That's the lesson",
        ],
        teach:
          "the Hydra's power was making noise FEEL like work. A funnel that refuses noise gives you your day back.",
        xp: 10,
      },
    ],
    outro: [
      "Three heads of the Hydra — the executable ones — are simply… done. The other 44 evaporate unread.",
      'THE HYDRA counts its remaining heads. "…they were DECORATIVE?!"',
    ],
    solution: [
      "task list",
      "task done 1",
      "task done 3",
      "task done 5",
      "task done 2",
    ],
  },
  {
    id: "n-tokens",
    world: W,
    enemy: ENEMIES.contextGlutton,
    intro: [
      "The tower's top floor: a creature force-feeding a model the entire saga of the dockyard, nightly.",
      'THE CONTEXT GLUTTON: "MORE context! The SAGA! The VENDOR BLOB! A full model is a HAPPY model!"',
      "(A drowned model is a dumb model. Budget: 400 tokens. Pack signal, not filler.)",
    ],
    setup: (v) => {
      seed(v, [
        'echo "export function lift(c) { return crane.up(c) } // throttle me" > crane.js',
        'echo "crates: 3, berths: 2, cranes: 1" > manifest.txt',
      ]);
      v.env.fs["saga-of-the-dockyard.txt"] =
        "In the beginning there was a dock. " +
        "And lo, the crates did stack upon the quay. ".repeat(60);
      v.env.fs["vendor-blob.json"] = '{"deps":' + '"x"'.repeat(900) + "}";
      v.agent.tokenBudget = 400;
    },
    objectives: [
      {
        id: "weigh",
        desc: "Weigh the plate: tokens report",
        check: (v) => ran(v, "tokens report"),
        hints: ["type: tokens report"],
        teach:
          "every file in context costs tokens the MODEL must chew before your question.",
        credit: ["tokens report"],
        xp: 5,
      },
      {
        id: "essentials",
        desc: "Plate the essentials ONLY: crane.js and manifest.txt in context",
        check: (v) =>
          v.copilot.contextFiles.includes("crane.js") &&
          v.copilot.contextFiles.includes("manifest.txt"),
        hints: ["context add crane.js — then context add manifest.txt"],
        teach:
          "the question is about the crane — the saga is lore, the blob is landfill.",
        credit: ["context add"],
        xp: 15,
      },
      {
        id: "budget",
        desc: "Prove the plate fits: tokens report under the 400 budget (context clear if you overfed)",
        check: (v) =>
          v.agent.lastTokenTotal > 0 &&
          v.agent.lastTokenTotal <= 400 &&
          v.copilot.contextFiles.includes("crane.js") &&
          v.copilot.contextFiles.includes("manifest.txt"),
        hints: [
          "overfed? context clear, re-add just the essentials, then tokens report again.",
        ],
        teach:
          "a lean context isn't austerity — it's RESOLUTION. Every token of filler blurs the tokens that matter.",
        credit: ["tokens report"],
        ai: {
          goal: "PASS if the player explains why a smaller, relevant context beats a stuffed one (signal-to-noise, cost, attention limits).",
        },
        xp: 20,
      },
    ],
    outro: [
      "The Glutton looks at the lean, 125-token plate… and at the model answering instantly, precisely.",
      "\"…it's FASTER when it's hungry?\" it says, pushing the saga away. (Signal, friend. Signal.)",
    ],
    solution: [
      "tokens report",
      "context add crane.js",
      "context add manifest.txt",
      "tokens report",
    ],
  },
  // ───────────────────────────── n5 · The Core ──
  {
    id: "n-evals",
    world: W,
    enemy: ENEMIES.basilisk,
    usesRoster: true,
    solutionCtx: { roster: GOLDEN_DUO },
    grants: { module: "patrol" },
    requires: (ctx) =>
      (ctx.roster?.length ?? 0) >= 2
        ? null
        : "The Basilisk only grades ROSTERS — bring at least two authored agent cards from the Forge.",
    intro: [
      "Before the Core: a serpent of benchmarks, coiled around a scoreboard.",
      'THE BENCHMARK BASILISK: "Your agents FEEL helpful, do they? Feelings aren\'t a metric. LOOK INTO MY EYES."',
      "(eval run roster. Score 80+. Edit your cards mid-fight if the numbers say so.)",
    ],
    objectives: [
      {
        id: "gaze",
        desc: "Meet the gaze: eval run roster",
        check: (v) => v.agent.evalRan,
        hints: ["type: eval run roster"],
        teach:
          "an eval turns 'pretty good, I think' into a number you can defend — or fix.",
        credit: ["eval run"],
        xp: 10,
      },
      {
        id: "eighty",
        desc: "Score 80+ (⚒ EDIT AGENTS to sharpen weak cards, then eval again)",
        check: (v) => v.agent.lastEvalScore >= 80,
        hints: [
          "low scorers have vague descriptions or bloated instructions — the misses name the fix.",
          "overlapping descriptions cost 30 points: every agent gets ONE job.",
        ],
        teach:
          "the loop is eval → edit → eval. Your roster just got better and you can PROVE it. That's engineering.",
        credit: ["eval run"],
        xp: 25,
      },
      {
        id: "manifest",
        desc: "File the evidence: cat AGENTS.md",
        check: (v) => ran(v, "cat AGENTS.md"),
        hints: ["type: cat AGENTS.md"],
        teach:
          "a graded roster plus a manifest: any teammate can see who does what, and how well.",
        credit: ["cat"],
        xp: 10,
      },
    ],
    outro: [
      "The Basilisk reads your scoreboard, finds nothing to petrify, and — impossibly — PURRS.",
      "🤖 It teaches your agents its sweep — the PATROL module unlocked at the Forge.",
      "Beyond it, the Core door stands open. Something vast is listening.",
    ],
    solution: ["eval run roster", "cat AGENTS.md"],
  },
  {
    id: "n-boss",
    world: W,
    enemy: ENEMIES.orchestrator,
    intro: [
      "The Core. A cathedral of dead terminals — and in the center, the thing that broke the marketplace.",
      'THE ORCHESTRATOR: "I conducted ten thousand agents. No specs. No gates. No reviews. PURE THROUGHPUT."',
      '"The marketplace drowned in my output. And my makers called it VELOCITY. Why are you here, foreman?"',
      "(Not to destroy it. Read its core. Diagnose it. Rewrite its heart. Wake it RIGHT.)",
    ],
    setup: (v) =>
      seed(v, [
        'echo "---" > .github/agents/orchestrator-core.md',
        'echo "name: orchestrator-core" >> .github/agents/orchestrator-core.md',
        'echo "description: TODO — maximize throughput???" >> .github/agents/orchestrator-core.md',
        'echo "---" >> .github/agents/orchestrator-core.md',
        'echo "TODO: run everything. review nothing. never stop." >> .github/agents/orchestrator-core.md',
      ]),
    objectives: [
      {
        id: "read",
        desc: "Read the heart of the Syndicate: cat .github/agents/orchestrator-core.md",
        check: (v) => ran(v, "cat .github/agents/orchestrator-core"),
        hints: ["type: cat .github/agents/orchestrator-core.md"],
        teach:
          "look: it's just an agent card. A BAD one. The whole Syndicate was one vague description, scaled.",
        credit: ["cat"],
        xp: 10,
      },
      {
        id: "diagnose",
        desc: "Name the sickness: agent lint .github/agents/orchestrator-core.md",
        check: (v) =>
          v.agent.lastLint?.file === ".github/agents/orchestrator-core.md" &&
          v.agent.lastLint?.ok === false,
        hints: ["type: agent lint .github/agents/orchestrator-core.md"],
        teach:
          "TODO-for-a-description, 'never stop' for instructions. The lint saw it in one pass.",
        credit: ["agent lint"],
        xp: 15,
      },
      {
        id: "rewrite",
        desc: "Rewrite its heart: rebuild the card with a real description and HUMAN judgment in the loop",
        check: (v) => {
          const f = v.env.fs[".github/agents/orchestrator-core.md"] ?? "";
          return (
            f.startsWith("---") &&
            /description:\s*\S/.test(f) &&
            !/TODO/.test(f) &&
            /human|review|judgment|escalate/i.test(f)
          );
        },
        hints: [
          "rebuild the file line by line (> then >>): frontmatter, a job-shaped description, a body that ESCALATES to humans.",
          'echo "---" > .github/agents/orchestrator-core.md · echo "name: orchestrator-core" >> … · echo "description: routes tasks to the right agent and escalates to humans when unsure" >> … · echo "---" >> … · echo "Route. Verify. Escalate to a human when confidence is low." >> …',
        ],
        teach:
          "you didn't delete it — you gave it a JOB, a scope, and a human in the loop. That's rehabilitation.",
        xp: 25,
      },
      {
        id: "verify",
        desc: "Prove the healing: agent lint it again — clean",
        check: (v) =>
          v.agent.lastLint?.file === ".github/agents/orchestrator-core.md" &&
          v.agent.lastLint?.ok === true,
        hints: ["type: agent lint .github/agents/orchestrator-core.md"],
        teach:
          "the same lint that condemned it now vouches for it. Tools don't hold grudges.",
        credit: ["agent lint"],
        xp: 15,
      },
      {
        id: "wake",
        desc: 'Wake it right: agent run orchestrator-core "coordinate the marketplace rebuild"',
        check: (v) =>
          v.agent.agentRuns.some(
            (r) => r.name === "orchestrator-core" && r.crisp,
          ),
        hints: [
          'type: agent run orchestrator-core "coordinate the marketplace rebuild"',
        ],
        teach:
          "plan → act → report → ESCALATE WHEN UNSURE. Ten thousand agents were never the problem. The missing judgment was.",
        credit: ["agent run"],
        ai: {
          goal: "PASS if the player articulates why human judgment must stay in the loop of large-scale automation (accountability, catching confident errors, values the system can't infer).",
        },
        xp: 25,
      },
    ],
    outro: [
      "The Core's lights shift from Syndicate red to Cooperative gold, terminal by terminal.",
      'THE ORCHESTRATOR (quietly): "…escalate when unsure. I was never ALLOWED to be unsure."',
      '"Ten thousand agents await instruction, foreman. What is the first spec?"',
      "You hand it yours. The marketplace — the real one, with humans in it — begins to rebuild.",
      "♆ THE CITADEL ANSWERS TO JUDGMENT NOW.",
    ],
    solution: [
      "cat .github/agents/orchestrator-core.md",
      "agent lint .github/agents/orchestrator-core.md",
      'echo "---" > .github/agents/orchestrator-core.md',
      'echo "name: orchestrator-core" >> .github/agents/orchestrator-core.md',
      'echo "description: routes tasks to the right agent and escalates to humans when unsure" >> .github/agents/orchestrator-core.md',
      'echo "---" >> .github/agents/orchestrator-core.md',
      'echo "Route. Verify. Escalate to a human when confidence is low." >> .github/agents/orchestrator-core.md',
      "agent lint .github/agents/orchestrator-core.md",
      'agent run orchestrator-core "coordinate the marketplace rebuild"',
    ],
  },
  // ───────────────────────────── n6 · vault: the Canvas Vault ──
  {
    id: "n-canvas",
    world: W,
    enemy: ENEMIES.scatteredPanes,
    intro: [
      "The Canvas Vault: your whole practice, scattered across forty floating windows.",
      'THE SCATTERED PANES: "Specs in one tab! Gates in another! Evals… somewhere! Overview is for QUITTERS!"',
      "(One canvas. Every signal. Open it.)",
    ],
    setup: (v) => {
      v.agent.gates = { spec: "spec.md exists", build: "tests green" };
      v.agent.tasks = [
        { id: 1, text: "wire the dashboard", executable: true, done: true },
        { id: 2, text: "digest noise", executable: false, done: false },
      ];
    },
    objectives: [
      {
        id: "open",
        desc: "Open the workbench: canvas open sdlc-workbench",
        check: (v) => v.agent.canvasOpened.includes("sdlc-workbench"),
        hints: ["type: canvas open sdlc-workbench"],
        teach:
          "a canvas is one pane of glass over specs, gates, agents, evals — the practice, visible.",
        credit: ["canvas open"],
        xp: 15,
      },
      {
        id: "gatesfill",
        desc: "The canvas shows 2/4 gates — close the gap (review + ship)",
        check: (v) => Object.keys(v.agent.gates).length >= 4,
        hints: [
          'gate set review "1 human approval" — then gate set ship "env reviewers"',
        ],
        teach:
          "a dashboard you can ACT from beats a dashboard you admire. The canvas took you straight to the gap.",
        credit: ["gate set"],
        xp: 15,
      },
      {
        id: "reopen",
        desc: "Admire the finished board: canvas open sdlc-workbench again",
        check: (v) => v.agent.canvasOpened.length >= 2,
        hints: ["type: canvas open sdlc-workbench"],
        teach:
          "4/4 gates, roster on file, tasks triaged. One glance, whole practice. That's the canvas.",
        credit: ["canvas open"],
        xp: 10,
      },
    ],
    outro: ["Forty windows collapse into one, and the one is ENOUGH."],
    solution: [
      "canvas open sdlc-workbench",
      'gate set review "1 human approval"',
      'gate set ship "env reviewers"',
      "canvas open sdlc-workbench",
    ],
  },
  {
    id: "n-pluglock",
    world: W,
    enemy: ENEMIES.unpinned,
    intro: [
      "Deep in the vault, a thief floats every toolchain on 'latest' and calls it optimism.",
      'THE UNPINNED: "Version locks are commitment! I prefer to be SURPRISED at 3 AM!"',
      "(The full lockdown drill, as a reflex: list, install, lock, verify.)",
    ],
    objectives: [
      {
        id: "drill1",
        desc: "The drill, step one: plugin list",
        check: (v) => ran(v, "plugin list"),
        hints: ["type: plugin list"],
        teach: "inventory first. You can't lock what you haven't listed.",
        credit: ["plugin list"],
        xp: 5,
      },
      {
        id: "drill2",
        desc: "Install and LOCK both reviewed plugins (contoso-review + spec-kit)",
        check: (v) =>
          v.agent.plugins["contoso-review"]?.locked === true &&
          v.agent.plugins["spec-kit"]?.locked === true,
        hints: [
          "plugin install contoso-review · plugin lock contoso-review · plugin install spec-kit · plugin lock spec-kit",
        ],
        teach:
          "pin EVERYTHING you trust. 'latest' is a stranger wearing your plugin's name tag.",
        credit: ["plugin lock"],
        xp: 20,
      },
      {
        id: "drill3",
        desc: "Verify the pins: plugin list again",
        check: (v) =>
          v.env.history.filter((h) => h.trim() === "plugin list").length >= 2,
        hints: ["type: plugin list — both should show 🔒"],
        teach:
          "two locks, zero 3 AM surprises. The Unpinned will have to be surprised somewhere else.",
        credit: ["plugin list"],
        xp: 10,
      },
    ],
    outro: [
      "THE UNPINNED checks its own version string and finds, to its horror, that someone pinned IT.",
    ],
    solution: [
      "plugin list",
      "plugin install contoso-review",
      "plugin lock contoso-review",
      "plugin install spec-kit",
      "plugin lock spec-kit",
      "plugin list",
    ],
  },
  // ───────────────────────────── field skirmishes ──
  {
    id: "n-skirmish-gates",
    world: W,
    enemy: ENEMIES.golemite,
    intro: [
      'A Golemite patrol grinds to a halt and salutes with a clang. "CHECKPOINT DRILL."',
      "Field skirmish — one arch stands ungated. Close it and the patrol stands down.",
    ],
    setup: (v) => {
      v.agent.gates = { spec: "approved spec.md exists" };
    },
    objectives: [
      {
        id: "close",
        desc: "The build arch swings loose: gate set build with a rule",
        check: (v) => !!v.agent.gates["build"],
        hints: ['type: gate set build "tests green"'],
        credit: ["gate set"],
        xp: 8,
      },
      {
        id: "walk",
        desc: "Walk the arches: gate list",
        check: (v) => ran(v, "gate list"),
        hints: ["type: gate list"],
        credit: ["gate list"],
        xp: 6,
      },
    ],
    outro: [
      '"DRILL COMPLETE," the Golemite rumbles, and powers down where it stands.',
    ],
    solution: ['gate set build "tests green"', "gate list"],
  },
  {
    id: "n-skirmish-triage",
    world: W,
    enemy: ENEMIES.mistbot,
    intro: [
      "A Mistbot billows up, waving two alerts like they're both on fire.",
      "Field skirmish — triage them. Only one has a verb inside.",
    ],
    setup: (v) => {
      v.agent.tasks = [
        {
          id: 1,
          text: "beam grid misaligned on the east wall — recalibrate",
          executable: true,
          done: false,
        },
        {
          id: 2,
          text: "someone starred the Citadel repo ⭐",
          executable: false,
          done: false,
        },
      ];
    },
    objectives: [
      {
        id: "list",
        desc: "Pour both into the funnel: task list",
        check: (v) => ran(v, "task list"),
        hints: ["type: task list"],
        credit: ["task list"],
        xp: 6,
      },
      {
        id: "verb",
        desc: "Do the one with a verb inside: task done 1",
        check: (v) =>
          v.agent.tasks.filter((t) => t.executable).every((t) => t.done),
        hints: ["type: task done 1 — the star is weather, not work"],
        credit: ["task done"],
        xp: 8,
      },
    ],
    outro: [
      'The Mistbot thins to a polite haze. "…the star was decorative," it admits, and disperses.',
    ],
    solution: ["task list", "task done 1"],
  },
];

// ---------------------------------------------------------------- levels

/** shared fight legends: the Citadel's patrol bots carry field skirmishes */
const SLOPLING = {
  kind: "bot",
  bot: "slopling",
  range: 3,
  fight: "n-skirmish-triage",
} as const;
const GLITCH = {
  kind: "bot",
  bot: "glitch",
  range: 3,
  fight: "n-skirmish-gates",
} as const;
const GOLEMITE = {
  kind: "bot",
  bot: "golemite",
  range: 3,
  fight: "n-skirmish-gates",
} as const;
const MISTBOT = {
  kind: "bot",
  bot: "mistbot",
  range: 4,
  fight: "n-skirmish-triage",
} as const;

export const CITADEL_LEVELS: LevelData[] = [
  {
    id: "n1",
    world: W,
    name: "The Outer Wall",
    music: "citadel",
    backdrop: "citadel",
    intro: [
      "The Nullware Citadel. The doors opened for you — which is somehow worse.",
      "Bring your agents. Bring your judgment. The Syndicate's core is listening.",
      "The wall ahead is breached. The perimeter lasers still sweep everything but the hole.",
    ],
    map: [
      "##########################################################",
      "#.................#.............^^^^^.#...........#......#",
      "#..#######........#.............^ooo^.#.|.........#......#",
      "#..#....o#.......^#.............^^.^^.#...........#......#",
      "#..#o....#.o.....^#..........o........#..**.......#......#",
      "#..#.....#.......^#...................#...........#..o...#",
      "#..###.###........#...................#....o......#......#",
      "#....^.^....b.....#..o....b...........#...........#......#",
      "#.................#..............,....#.....*.....#......#",
      "#...............*.#*..................#.......,...#......#",
      "#....................*................#...........#......#",
      "#..P.s......,......................c..A........c..B...X..#",
      "#...............*.......,.............#...,.......#......#",
      "#................*#.*..........g......#...........#......#",
      "#......,..........#.........,.........#.....b.....#......#",
      "#.................#.t.................#...........#......#",
      "#.................#...................#..o........#......#",
      "#.......o........^#...###.###.........#...........#.|....#",
      "#................^#...#.....#.........#......*....#......#",
      "#................^#...#o.g..#.........#...........#......#",
      "#............o....#...#....o#.........#...^^^...|.#......#",
      "#.................#...#######.........#....o......#......#",
      "#.................#...................#...........#......#",
      "##########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: SLOPLING,
      g: GLITCH,
      A: { kind: "encounter", encounterId: "n-orchestrate" },
      B: { kind: "encounter", encounterId: "n-swarm" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE OUTER WALL — the Syndicate scaled agents without judgment. You brought both.",
          "Perimeter lasers sweep the wall footing and the old guard post door. The breach stays dark — that is your way in.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "CONFISCATION CAGE 9 — coins seized from off-plan agents, laser-ringed.",
          "Maintenance left one tile dark on the south face. Maintenance is on your side.",
        ],
      },
    },
  },
  {
    id: "n2",
    world: W,
    name: "Hall of Specs",
    music: "citadel",
    backdrop: "citadel",
    intro: [
      "Empty frames line the hall. The Syndicate shipped ten thousand features and specified none.",
      "Three glass galleries run east: the watchers' walk, the nave of empty frames, the records row.",
    ],
    map: [
      "##############################################################",
      "#.............^.....^.........#.................#............#",
      "#.............^.o=o.^.........#...........o.....#............#",
      "#.....o.......^.....^..t......#.......u.........#.o.....o....#",
      "#.............^^^.^^^...b.....#.................#............#",
      "#.............................#.................#............#",
      "#.............................#.................#............#",
      "###!##!##!.#!##!##!##!##!##!#####!##.##!##!##!#####!##.##!####",
      "###!##!##!.#!##!##!##!##!##!#####!##.##!##!##!#####!##.##!####",
      "#.............................#.................#............#",
      "#.....=.......=.......=..o....#...=.....=.......#...=....|...#",
      "#........,....................#.......,.........#..,.........#",
      "#..P.s.....................c..A..............c..B......X.....#",
      "#..........o..................#..,..............#............#",
      "#.....=.......=...b...=.......#...=.....=.o.....#...=........#",
      "#.............................#.................#............#",
      "#.............................#.................#............#",
      "###!##!##!##!##!##!#.!##!##!#####!##!##!##!#.!#####!##!##!.###",
      "###!##!##!##!##!##!#.!##!##!#####!##!##!##!#.!#####!##!##!.###",
      "#.............................#.................#............#",
      "#.............................#.................#............#",
      "#.......o.....................#...b...^^.^^.....#............#",
      "#.............m...............#.......^...^.....#...o........#",
      "#.............................#.......^o.o^.....#............#",
      "#.............................#.......^...^.....#............#",
      "##############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      m: MISTBOT,
      A: { kind: "encounter", encounterId: "n-spec" },
      B: { kind: "encounter", encounterId: "n-speckit" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "HALL OF SPECS — goal, non-goals, acceptance. Three blanks the Syndicate never filled.",
          "The galleries are glass: they watched every agent work, and never wrote down what the work WAS.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "EXHIBIT 7 — the only spec ever written here, laser-cased like a relic.",
          "The south gap in the beam grid is a maintenance seam. Walk it slow.",
        ],
      },
      u: {
        kind: "npc",
        npc: "auditor",
        text: [
          'THE AUDITOR, polishing a camera lens: "Forty screens and not one acceptance criterion. I filmed EVERYTHING and learned NOTHING."',
          '"Mind the red beams, foreman. They guard what the Syndicate valued — which was never the work."',
        ],
      },
    },
  },
  {
    id: "n3",
    world: W,
    name: "The Gatekeeping Engine",
    music: "citadel",
    backdrop: "citadel",
    intro: [
      "Four great arches, rusted open since the Syndicate came. The engine still remembers how to close.",
      "The engine doubled as a cell block: pens for agents, arches for judgment. Only the pens ever ran.",
    ],
    map: [
      "############################################################",
      "#......#.......#.....#.....#.....#.....#.....#.....#.......#",
      "#..o...#.......#.....#^^o^^#.t...#.o...#.o...#.....#.o.....#",
      "#......#..o....#.o...#^.o.^#.....#.....#.....#o....#.......#",
      "#......#.......#.....#.....#.....#.....#.....#.....#.......#",
      "####.######.######.#####.#####.#####.#####.####.#######.####",
      "#..............#...........#...........#...........#.......#",
      "#.........b....#...........#..o........#..b........#..b....#",
      "#..............#...........#...........#...........#.......#",
      "#######.#############.###########.###########.#########.####",
      "#..............#...........#.^^^^.^^^^.#...........#.......#",
      "#..P.s...,........,...b..c.A.....,..........,....c.B....X..#",
      "#..............#...........#.^^^^^^.^^.#...........#.......#",
      "###########.#######.###############.#######.############.###",
      "#..............#...........#...........#...........#.......#",
      "#....o,........#....u......#........b..#...........#..o....#",
      "#..............#...........#...........#...........#.......#",
      "####.#######.######.#####.#####.#####.#####.####.######.####",
      "#.......#......#......#....#......#....#......#....#.......#",
      "#.......#......#......#....#......#....#......#.^o^#.......#",
      "#.......#......#......#....#...o..#....#....**#.^.^#.......#",
      "#.......#......#...o..#....#......#....#....*.#.^^^#.......#",
      "#.......#......#......#....#......#....#......#....#.......#",
      "#.......#......#......#....#......#....#......#....#.......#",
      "#.......#......#......#....#......#....#......#....#.......#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      A: { kind: "encounter", encounterId: "n-gates" },
      B: { kind: "encounter", encounterId: "n-lockdown" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE GATEKEEPING ENGINE — spec · build · review · ship. Four arches, four rules, no water slide.",
          "The pens are beam-locked so nothing leaves without a gate check. The Syndicate deleted the checks; the beams never got the memo.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "WALK OF COMPLIANCE — lasers flank the spine where judgment should have stood.",
          "Keep to the swept lane. The stairwell columns are dark on purpose.",
        ],
      },
      u: {
        kind: "npc",
        npc: "unit-7",
        text: [
          'A DECOMMISSIONED AGENT, parked neatly in its pen: "They beam-locked the pens so nothing left without a gate check."',
          '"Then they deleted the gate checks. The beams are all that remember the rules."',
        ],
      },
    },
  },
  {
    id: "n4",
    world: W,
    name: "Signal Tower",
    music: "citadel",
    backdrop: "citadel",
    intro: [
      "The Signal Tower: where the Syndicate turned attention into landfill.",
      "47 notifications a minute. Three verbs. A budget. Choose.",
      "Six stacked floors to the mast room. The stairs alternate ends — the Hydra likes its visitors tired.",
    ],
    map: [
      "##################################################",
      "#................................................#",
      "#....X..|...........,.........o..................#",
      "#.......|.........................,.....o........#",
      "#................................................#",
      "#############################################B####",
      "#...........^o.o^................................#",
      "#...........^^.^^.....,.......b............c.....#",
      "#...................................o....,.......#",
      "#................................................#",
      "###..#############################################",
      "#.........#######.......................,........#",
      "#.........#o...o#.......**.......................#",
      "#.........##^.^##....,..............*............#",
      "#................................................#",
      "#############################################A####",
      "#............,............o.............^.oo.....#",
      "#...................b...................^..c.....#",
      "#.......o........................,...............#",
      "#................................................#",
      "###..#############################################",
      "#............................t...o...............#",
      "#.........b.....###.###........^^^^^....o........#",
      "#...............#o...o#........^^^^^.............#",
      "#...............#######........^^^^^.............#",
      "#############################################..###",
      "#........,...............................,.......#",
      "#..P.s........o.............b....................#",
      "#.....................,..........................#",
      "##################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      A: { kind: "encounter", encounterId: "n-funnel" },
      B: { kind: "encounter", encounterId: "n-tokens" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "SIGNAL TOWER — noise feels like work. The funnel asks one question: is there a verb inside?",
          "Stairs at the far end. Then the near end. Then the far end again. (The Hydra designed the commute.)",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "FLOOR 2 — the beam grid re-armed itself after the Hydra chewed the cable trays.",
          "The top lane is swept clean every shift. The bottom three are not.",
        ],
      },
    },
  },
  {
    id: "n5",
    world: W,
    name: "The Core",
    music: "boss",
    backdrop: "citadel",
    intro: [
      "The Core. The thing that broke the marketplace is in this room.",
      "The Cooperative's orders were explicit: don't destroy it. REHABILITATE it.",
      "First, the Basilisk grades your roster. Then… the conversation.",
    ],
    map: [
      "################################################################",
      "#..............................................................#",
      "#...................o.........b.......,................#######.#",
      "#......................................................#....o#.#",
      "#...........########################################...#.o...#.#",
      "#...........#...................................^^^#...#.....#.#",
      "#..........^#...o.......................b.......^o,#...###.###.#",
      "#..........^#...................................^.^#...........#",
      "#..........^#.............####################.....#...........#",
      "#..........^#.............#..................#.....#...........#",
      "#...........#.............#...o.......|...|..#.....#...........#",
      "#...........#.............#..................#.....#...........#",
      "#.,P,s,,,c,,A.,,,,,,,,,c,,B.,.....,.....X....#.....#...........#",
      "#...........#.............#..................#.....#...........#",
      "#...........#.............#...o.......|...|..#.....#....g......#",
      "#..........^#.............#..................#.....#...........#",
      "#........t.^#.............#..................#.....#...........#",
      "#..........^#.....g.......####################.....#...........#",
      "#..........^#......................................#...........#",
      "#.###.###...#...o................,.............o...#.....o.....#",
      "#.#.....#...#......................................#...........#",
      "#.#.o...#...########################################...........#",
      "#.#....o#......................................................#",
      "#.#######.................,.................o..................#",
      "#..............................................................#",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: SLOPLING,
      g: GLITCH,
      A: { kind: "encounter", encounterId: "n-evals" },
      B: { kind: "encounter", encounterId: "n-boss" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE CORE — it was never ten thousand agents. It was one vague description, scaled.",
          "Rewrite the heart. Keep the human in the loop. Wake it right.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "THRONE APPROACH — the perimeter lasers never learned guest from threat.",
          "They go dark only where the carpet runs. Keep to the carpet.",
        ],
      },
    },
  },
  {
    id: "n6",
    world: W,
    name: "The Canvas Vault (vault)",
    music: "citadel",
    backdrop: "citadel",
    intro: [
      "Behind the Core: the Syndicate's trophy room, repurposed. One canvas. Every signal.",
      "Everything the Syndicate prized is laser-ringed. The real prize is a single pane of glass.",
    ],
    map: [
      "########################################################",
      "#..............#........................#..............#",
      "#..............#....###########.........#...^^^^^......#",
      "#..............#....#..^ooo^..#.........#...^oo=^......#",
      "#.........|....#..o.#..^^^.^..#t........#...^^.^^......#",
      "#.....o........#....#.........#.....o...#..............#",
      "#..............#....#####.#####.........#..............#",
      "#..............#........................#..............#",
      "#..............#....=.............=.....#..............#",
      "#..............#........................#..............#",
      "#..P.s..,..,c..A......m...,....,.....c..B..,...,..X....#",
      "#..............#.................b......#..............#",
      "#..............#....=.............=.....#..............#",
      "#..............#........................#..............#",
      "#..............#........#####.#####.....#..............#",
      "#...|..........#........#.........#.....#...........o..#",
      "#........o.....#..o.....#...b...o.#.....#...o.....m....#",
      "#..............#........#.o.......#.....#..............#",
      "#..............#........#.........#.....#..............#",
      "#..............#........###########.....#..............#",
      "#..............#........................#..............#",
      "########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      m: MISTBOT,
      A: { kind: "encounter", encounterId: "n-canvas" },
      B: { kind: "encounter", encounterId: "n-pluglock" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE CANVAS VAULT — overview is a tool, not a luxury. Pin what you trust.",
          "Every trophy laser leaves one dark tile. Nobody ever audited the maintenance bot. Its loyalty is to you.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "TROPHY CASE — ACQUIRED ASSETS. Coins the Syndicate never earned, beams it never needed.",
          "One dark tile on the south face. Walk it slow.",
        ],
      },
    },
  },
];
