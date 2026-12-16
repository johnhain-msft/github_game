/**
 * Agent Academy — Act III part one (Everything GitHub Copilot, labs 1–15-ish).
 * The Commons' graduate school: configuration, instructions & AGENTS.md,
 * skills, YOUR authored agent cards, MCP, plugins, the fifteen hook doors,
 * agent memory, the coding agent + review loop, and agentic workflows.
 * aiGraded: the live Copilot converses here; every solution stays offline.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import {
  FORGE_BASELINE_RUBRIC,
  agentToMarkdown,
  gradeCard,
  type PlayerAgent,
} from "../../engine/agents";
import { ENEMIES } from "../enemies";
import { fileContains, ran, seed } from "./helpers";

const W = "academy";

/** golden roster fixture: proves roster lessons solvable in CI */
const GOLDEN: PlayerAgent[] = [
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
];

export const ACADEMY_ENCOUNTERS: EncounterDef[] = [
  // ───────────────────────────── a1 · Orientation Hall ──
  {
    id: "a-config",
    world: W,
    enemy: ENEMIES.unconfigured,
    intro: [
      "Orientation Hall. A ghost drifts between desks, un-configuring everything it touches.",
      'THE UNCONFIGURED: "Every session, a blank slate! Your conventions? GONE. Your agents? UNKNOWN. Freedom!"',
      "(This repo ships its whole AI setup as FILES. Find them, read them, lint them.)",
    ],
    setup: (v) =>
      seed(v, [
        'echo "Use TypeScript. Prefer small functions. Tests before review." > .github/copilot-instructions.md',
        'echo "# AGENTS.md" > AGENTS.md',
        'echo "- repo-helper — reviews staged diffs before commit" >> AGENTS.md',
        'echo "---" > .github/agents/repo-helper.md',
        'echo "name: repo-helper" >> .github/agents/repo-helper.md',
        'echo "description: reviews staged diffs and drafts commit messages" >> .github/agents/repo-helper.md',
        'echo "---" >> .github/agents/repo-helper.md',
        'echo "Review the staged diff. Flag risky lines. Draft one clear commit message." >> .github/agents/repo-helper.md',
      ]),
    objectives: [
      {
        id: "survey",
        desc: "Map the config surface: ls .github/agents",
        check: (v) => ran(v, "ls .github"),
        hints: [
          "type: ls .github/agents — the AI setup is plain files, in the repo",
        ],
        teach:
          "configuration ships WITH the code: clone the repo, inherit the whole AI setup. No tribal knowledge.",
        credit: ["ls"],
        xp: 10,
      },
      {
        id: "houserules",
        desc: "Read the house rules: cat .github/copilot-instructions.md",
        check: (v) => ran(v, "cat .github/copilot-instructions"),
        hints: ["type: cat .github/copilot-instructions.md"],
        teach:
          "copilot-instructions.md rides along with EVERY request in this repo — the house style, enforced by presence.",
        credit: ["cat"],
        ai: {
          goal: "PASS if the player asks about or correctly discusses what copilot-instructions.md does (repo-wide custom instructions that apply to every AI request).",
        },
        xp: 10,
      },
      {
        id: "manifest",
        desc: "Meet the staff: cat AGENTS.md",
        check: (v) => ran(v, "cat AGENTS.md"),
        hints: ["type: cat AGENTS.md"],
        teach:
          "AGENTS.md is the staff directory: every agent, one line, WHEN to use it.",
        credit: ["cat"],
        xp: 10,
      },
      {
        id: "lint",
        desc: "Inspect the resident: agent lint .github/agents/repo-helper.md",
        check: (v) => v.agent.lastLint?.ok === true,
        hints: ["type: agent lint .github/agents/repo-helper.md"],
        teach:
          "frontmatter (name + description) tells the router WHEN; the body tells the agent HOW. Lint checks both.",
        credit: ["agent lint"],
        xp: 15,
      },
    ],
    outro: [
      "The ghost reaches out to un-configure the desk… and the files put themselves back. They're in the REPO.",
      'THE UNCONFIGURED: "…it persists? IT PERSISTS." It sits down, strangely comforted, and reads AGENTS.md.',
    ],
    solution: [
      "ls .github/agents",
      "cat .github/copilot-instructions.md",
      "cat AGENTS.md",
      "agent lint .github/agents/repo-helper.md",
    ],
  },
  {
    id: "a-instructions",
    world: W,
    enemy: ENEMIES.offScript,
    intro: [
      "A bot wanders the hall suggesting Python to TypeScript teams and tabs to spaces people.",
      'THE OFF-SCRIPT: "Conventions? I suggest what I FEEL. Every file a surprise!"',
      "(Put the conventions where the AI can't miss them: session instructions AND repo files.)",
    ],
    setup: (v) =>
      seed(v, ['echo "export const lift = (c) => crane.up(c)" > crane.js']),
    objectives: [
      {
        id: "session",
        desc: 'Set session instructions mentioning TypeScript and tests: instructions set "…"',
        check: (v) =>
          v.copilot.instructions.toLowerCase().includes("typescript") &&
          v.copilot.instructions.toLowerCase().includes("test"),
        hints: [
          'type: instructions set "always use TypeScript; write tests first"',
        ],
        teach:
          "session instructions steer THIS conversation — fast, personal, gone tomorrow.",
        credit: ["instructions set"],
        xp: 10,
      },
      {
        id: "repofile",
        desc: "Make it permanent: write the repo's .github/copilot-instructions.md",
        check: (v) =>
          fileContains(v, ".github/copilot-instructions.md", "TypeScript"),
        hints: [
          'echo "Use TypeScript. Write tests first. Small functions." > .github/copilot-instructions.md',
        ],
        teach:
          "the FILE outlives the session: every teammate's AI reads it, forever. Convention as infrastructure.",
        xp: 15,
      },
      {
        id: "staffdir",
        desc: "Start the staff directory: an AGENTS.md listing at least one agent",
        check: (v) =>
          fileContains(v, "AGENTS.md", "—") ||
          fileContains(v, "AGENTS.md", "-"),
        hints: ['echo "- repo-helper — reviews staged diffs" > AGENTS.md'],
        teach:
          "AGENTS.md: one line per agent — name, dash, WHEN to use it. Routers and humans both read it.",
        xp: 10,
      },
      {
        id: "readback",
        desc: "Read your law back: instructions",
        check: (v) => v.env.history.some((h) => h.trim() === "instructions"),
        hints: ["just type: instructions"],
        teach:
          "two layers now: session instructions (you) + repo instructions (everyone). The Off-Script has nowhere to improvise.",
        credit: ["instructions"],
        ai: {
          goal: "PASS if the player correctly contrasts session-level instructions with repo-level copilot-instructions.md (session = this conversation only; repo file = permanent, shared with the whole team).",
        },
        xp: 10,
      },
    ],
    outro: [
      "THE OFF-SCRIPT opens its mouth to suggest Python… reads both instruction layers… and suggests perfectly idiomatic TypeScript.",
      '"…with a test," it adds, dazed. "WHO AM I?"',
    ],
    solution: [
      'instructions set "always use TypeScript; write tests first"',
      'echo "Use TypeScript. Write tests first. Small functions." > .github/copilot-instructions.md',
      'echo "- repo-helper — reviews staged diffs" > AGENTS.md',
      "instructions",
    ],
  },
  // ───────────────────────────── a2 · The Skill Mill ──
  {
    id: "a-skills",
    world: W,
    enemy: ENEMIES.oneTrick,
    intro: [
      "The Skill Mill: machines for pressing repeatable prompts into reusable SKILLS.",
      'THE ONE-TRICK: "I type my 40-line test-generation prompt from memory! Daily! Sometimes correctly!"',
      "(A skill is that prompt, packaged: a file with a description that says WHEN, run as /command.)",
    ],
    setup: (v) =>
      seed(v, [
        'echo "export function lift(c) { return crane.up(c) }" > crane.js',
      ]),
    grants: { module: "greet" },
    objectives: [
      {
        id: "press",
        desc: "Press the skill file: .github/skills/test-gen.md with a name and description",
        check: (v) =>
          fileContains(v, ".github/skills/test-gen.md", "description:"),
        hints: [
          "two lines: name, then the description that makes it auto-loadable.",
          'echo "name: test-gen" > .github/skills/test-gen.md — then echo "description: generates vitest cases for a chosen file" >> .github/skills/test-gen.md',
        ],
        teach:
          "the description is the trigger: when your task matches it, the skill loads itself. Write it for the matcher.",
        xp: 15,
      },
      {
        id: "slash",
        desc: "The on-demand side: run /tests crane.js",
        check: (v) => (v.copilot.usedSlash["/tests"] ?? 0) >= 1,
        hints: ["type: /tests crane.js"],
        teach:
          "same skill, two doors: auto-loaded by its description, or run on demand as /command. One file, both.",
        credit: ["/tests"],
        xp: 10,
      },
      {
        id: "inspect",
        desc: "Read your pressed skill: cat .github/skills/test-gen.md",
        check: (v) => ran(v, "cat .github/skills"),
        hints: ["type: cat .github/skills/test-gen.md"],
        teach:
          "yesterday's 40-line prompt is today's one-line command. That's the whole Mill.",
        credit: ["cat"],
        ai: {
          goal: "PASS if the player correctly explains the two ways a skill is used: auto-loaded when its description matches the task, or run on demand as a slash command.",
        },
        xp: 10,
      },
    ],
    outro: [
      "THE ONE-TRICK watches its 40-line prompt become a file, then a /command, then a habit.",
      '"…I know THREE tricks now," it says, pressing another skill, giddy.',
      "🤖 Your agents feel chattier — the GREET module unlocked at the Forge.",
    ],
    solution: [
      'echo "name: test-gen" > .github/skills/test-gen.md',
      'echo "description: generates vitest cases for a chosen file" >> .github/skills/test-gen.md',
      "/tests crane.js",
      "cat .github/skills/test-gen.md",
    ],
  },
  {
    id: "a-agent",
    world: W,
    enemy: ENEMIES.unhirable,
    usesRoster: true,
    solutionCtx: { roster: GOLDEN },
    grants: { module: "scout" },
    requires: (ctx) =>
      ctx.roster?.length
        ? null
        : "The Academy's agent practicum requires an AUTHORED agent card. Visit the AGENT FORGE on Main Street (forge 2 macros at the Skill Bench first), then come back.",
    intro: [
      "The practicum chamber. A sad bot slumps at the interview desk, clutching a card that says 'helps with stuff'.",
      'THE UNHIRABLE: "Nobody routes tasks to me! My description is PERFECTLY vague!"',
      "(YOUR cards are on the table today. Show one, polish it to full marks, and run it.)",
    ],
    objectives: [
      {
        id: "show",
        desc: "Present your roster: agent list",
        check: (v) => ran(v, "agent list") && v.agent.roster.length >= 1,
        hints: [
          "type: agent list — your Forge cards are installed here as real files",
        ],
        teach:
          "your card IS a .github/agents file now — same format the pros ship. Authoring was the lesson.",
        credit: ["agent list"],
        xp: 10,
      },
      {
        id: "polish",
        desc: "Polish a card to FULL marks (⚒ EDIT AGENTS — clear description, scoped body)",
        check: (v) =>
          v.agent.roster.some(
            (a) => gradeCard(a, FORGE_BASELINE_RUBRIC).misses.length === 0,
          ),
        hints: [
          "the ⚒ EDIT AGENTS button opens your Forge mid-fight; saving re-checks this objective.",
          "full marks = a job-shaped description (verbs!), 4+ words, instructions under 80 words, not empty.",
        ],
        teach:
          "a clear description isn't paperwork — it's the ROUTING. Vague cards never get picked.",
        xp: 20,
      },
      {
        id: "mission",
        desc: 'Run it: agent run <your-agent-id> "sweep the archive"',
        check: (v) => v.agent.agentRuns.some((r) => r.crisp),
        hints: [
          'agent list shows the id — then: agent run <id> "sweep the archive"',
        ],
        teach:
          "a crisp card runs crisp: plan → act → report. Your automation, your judgment inside it.",
        credit: ["agent run"],
        xp: 15,
      },
      {
        id: "pitch",
        desc: "Read your card aloud to the room: cat .github/agents/<your-id>.md",
        check: (v) => ran(v, "cat .github/agents"),
        hints: ["type: cat .github/agents/<your-agent-id>.md"],
        teach:
          "that file is portable: drop it in any repo and your agent works there. Cards travel.",
        credit: ["cat"],
        ai: {
          goal: "PASS if the player pitches their agent convincingly: what it does, when to use it, and what tools it runs. Grade against their actual card below.",
          context: (vms) =>
            vms.agent.roster.map((a) => agentToMarkdown(a)).join("\n\n"),
        },
        xp: 10,
      },
    ],
    outro: [
      "THE UNHIRABLE reads your card twice, then rewrites its own: 'Collects unclaimed test failures and files them with repro steps.'",
      'It gets routed a task IMMEDIATELY. It cries. "A JOB. I have a JOB."',
      "🤖 Your agents learned pathfinding ambition — the SCOUT module unlocked at the Forge.",
    ],
    solution: [
      "agent list",
      'agent run doc-droid "sweep the archive"',
      "cat .github/agents/doc-droid.md",
    ],
  },
  // ───────────────────────────── a3 · The Toolshed ──
  {
    id: "a-mcp",
    world: W,
    enemy: ENEMIES.portless,
    intro: [
      "The Toolshed. Racks of tool servers, all unplugged. A thief pockets the cables.",
      'THE PORTLESS: "Let the agent GUESS the data! Tools are training wheels!"',
      "(MCP is the universal port: a server declares tools, your agent discovers them. Plug in, TEST, trust.)",
    ],
    objectives: [
      {
        id: "plug",
        desc: 'Plug in the GitHub tool server: mcp add github --command "npx -y github-mcp"',
        check: (v) => !!v.agent.mcp["github"],
        hints: ['type: mcp add github --command "npx -y github-mcp"'],
        teach:
          "mcp.json is the socket strip: every server listed becomes tools your agent can discover.",
        credit: ["mcp add"],
        xp: 10,
      },
      {
        id: "handshake",
        desc: "Never trust an untested socket: mcp test github",
        check: (v) => v.agent.mcp["github"]?.ok === true,
        hints: ["type: mcp test github"],
        teach:
          "the handshake proves the server answers and lists its tools. Untested config is a rumor.",
        credit: ["mcp test"],
        xp: 10,
      },
      {
        id: "fixbad",
        desc: "The fabric server was added wrong once — add it RIGHT and get a green test",
        check: (v) => v.agent.mcp["fabric"]?.ok === true,
        hints: [
          "a server command must actually run something: npx / node / uvx …",
          'mcp add fabric --command "npx -y fabric-mcp" — then mcp test fabric',
        ],
        teach:
          "a failing test names the problem; a green one earns the trust. Fix, don't hope.",
        credit: ["mcp add"],
        xp: 15,
      },
      {
        id: "inventory",
        desc: "Read the socket strip: mcp list",
        check: (v) => ran(v, "mcp list"),
        hints: ["type: mcp list"],
        teach: "two servers, both tested. Your agent just grew hands.",
        credit: ["mcp list"],
        ai: {
          goal: "PASS if the player correctly describes what MCP does: a protocol where servers declare tools/data and agents discover and call them.",
        },
        xp: 5,
      },
    ],
    outro: [
      'THE PORTLESS tries to pocket a cable and gets a polite handshake instead. "…the sockets TALK?"',
      "It plugs in a server of its own. Tests it. Green. It has never looked so proud.",
    ],
    solution: [
      'mcp add github --command "npx -y github-mcp"',
      "mcp test github",
      'mcp add fabric --command "npx -y fabric-mcp"',
      "mcp test fabric",
      "mcp list",
    ],
  },
  {
    id: "a-plugin",
    world: W,
    enemy: ENEMIES.sideloader,
    intro: [
      "Behind the Toolshed: a trenchcoat full of plugins. 'No review needed,' it whispers.",
      'THE SIDELOADER: "Allow-lists are gatekeeping! Version pins are COWARDICE!"',
      "(The catalog, the install, the refusal, the lock. In that order.)",
    ],
    objectives: [
      {
        id: "catalog",
        desc: "Read the catalog: plugin list",
        check: (v) => ran(v, "plugin list"),
        hints: ["type: plugin list"],
        teach:
          "the catalog is curated: what's on it was reviewed. What isn't, wasn't.",
        credit: ["plugin list"],
        xp: 5,
      },
      {
        id: "install",
        desc: "Install the reviewed one: plugin install contoso-review",
        check: (v) => v.agent.plugins["contoso-review"]?.installed === true,
        hints: ["type: plugin install contoso-review"],
        teach:
          "a plugin bundles agents + skills + MCP config — a whole practice, one install.",
        credit: ["plugin install"],
        xp: 10,
      },
      {
        id: "refuse",
        desc: "Try the trenchcoat's special (plugin install yolo-deployer) — let the gate speak",
        check: (v) =>
          ran(v, "plugin install yolo-deployer") &&
          !v.agent.plugins["yolo-deployer"]?.installed,
        hints: [
          "type: plugin install yolo-deployer — watch the allow-list work",
        ],
        teach:
          "the refusal isn't bureaucracy — it's the org saying 'reviewed or nothing' on your behalf.",
        xp: 10,
      },
      {
        id: "pin",
        desc: "Pin what you trust: plugin lock contoso-review",
        check: (v) => v.agent.plugins["contoso-review"]?.locked === true,
        hints: ["type: plugin lock contoso-review"],
        teach:
          "a lock means upgrades go through review too. The version you vetted is the version you run.",
        credit: ["plugin lock"],
        xp: 15,
      },
    ],
    outro: [
      "The trenchcoat opens to reveal… nothing. The allow-list got there first.",
      "THE SIDELOADER shrugs, applies to have a plugin REVIEWED, and discovers it feels… legitimate?",
    ],
    solution: [
      "plugin list",
      "plugin install contoso-review",
      "plugin install yolo-deployer",
      "plugin lock contoso-review",
    ],
  },
  // ───────────────────────────── a4 · The Fifteen Doors ──
  {
    id: "a-hooks",
    world: W,
    enemy: ENEMIES.unguarded,
    intro: [
      "A corridor of fifteen doors — one per lifecycle event. All wide open. Wind howls through.",
      'THE UNGUARDED: "preToolUse! postCommit! userPromptSubmit! All UNWATCHED! Anything could walk through!"',
      "(Hooks are door guards: an event fires, your command runs. Guard the doors that matter.)",
    ],
    objectives: [
      {
        id: "survey",
        desc: "Count the doors: hook list",
        check: (v) => ran(v, "hook list"),
        hints: ["type: hook list"],
        teach:
          "fifteen lifecycle events, from sessionStart to stop. Each is a place to stand.",
        credit: ["hook list"],
        xp: 5,
      },
      {
        id: "guard1",
        desc: 'Guard the tool door: hook add preToolUse "npm run lint-tool-call"',
        check: (v) => v.agent.hooks.some((h) => h.event === "preToolUse"),
        hints: ['type: hook add preToolUse "npm run lint-tool-call"'],
        teach:
          "preToolUse sees every tool call BEFORE it runs — the place to veto the dangerous ones.",
        credit: ["hook add"],
        xp: 15,
      },
      {
        id: "guard2",
        desc: "Guard the prompt and commit doors too (userPromptSubmit + preCommit)",
        check: (v) =>
          v.agent.hooks.some((h) => h.event === "userPromptSubmit") &&
          v.agent.hooks.some((h) => h.event === "preCommit"),
        hints: [
          'hook add userPromptSubmit "append repo context" — then hook add preCommit "npm test"',
        ],
        teach:
          "guard by RISK: what enters the model, what enters history, what touches the world. Three doors cover most sins.",
        credit: ["hook add"],
        xp: 15,
      },
      {
        id: "prove",
        desc: "Prove a guard works: hook fire preToolUse",
        check: (v) =>
          v.agent.firedLog.some((f) => f.event === "preToolUse" && f.guarded),
        hints: ["type: hook fire preToolUse"],
        teach:
          "CAUGHT at the door. A hook isn't configured until you've watched it fire.",
        credit: ["hook fire"],
        xp: 10,
      },
      {
        id: "breeze",
        desc: "Feel an unguarded door: hook fire onError",
        check: (v) =>
          v.agent.firedLog.some((f) => f.event === "onError" && !f.guarded),
        hints: [
          "type: hook fire onError — nothing catches it. That's a choice too",
        ],
        teach:
          "you guarded 3 of 15 ON PURPOSE. Hooks are judgment, not wallpaper — every guard costs latency.",
        credit: ["hook fire"],
        xp: 10,
      },
    ],
    outro: [
      "Three doors now have guards; twelve stand open by DECISION, not neglect.",
      'THE UNGUARDED rattles the preCommit door and gets lint output in its face. "…ow. professional."',
    ],
    solution: [
      "hook list",
      'hook add preToolUse "npm run lint-tool-call"',
      'hook add userPromptSubmit "append repo context"',
      'hook add preCommit "npm test"',
      "hook fire preToolUse",
      "hook fire onError",
    ],
  },
  {
    id: "a-memory",
    world: W,
    enemy: ENEMIES.goldfish,
    intro: [
      "A tank in the corner of the corridor. The fish inside has forgotten why.",
      'THE GOLDFISH: "Last week we learned the deploy script needs sudo! This week: who knows! ADVENTURE!"',
      "(Agent memory is a FILE: lessons written down, loaded next session. End the groundhog day.)",
    ],
    setup: (v) =>
      seed(v, ['echo "deploy: run with sudo (learned 12-01)" > scratch.txt']),
    objectives: [
      {
        id: "firstlesson",
        desc: "Write the first lesson into memory: .github/memory.md",
        check: (v) => fileContains(v, ".github/memory.md", "sudo"),
        hints: [
          'echo "lesson: the deploy script needs sudo" > .github/memory.md',
        ],
        teach:
          "memory is just a file the agent reads first. Durable beats clever.",
        xp: 10,
      },
      {
        id: "secondlesson",
        desc: "Append this week's lesson: rotate keys after every vendor change",
        check: (v) =>
          fileContains(v, ".github/memory.md", "sudo") &&
          fileContains(v, ".github/memory.md", "rotate"),
        hints: [
          'echo "lesson: rotate keys after every vendor change" >> .github/memory.md',
        ],
        teach:
          ">> appends: memory GROWS. One file, every hard-won lesson, newest at the bottom.",
        xp: 10,
      },
      {
        id: "recall",
        desc: "Recall at session start: cat .github/memory.md",
        check: (v) => ran(v, "cat .github/memory"),
        hints: ["type: cat .github/memory.md"],
        teach:
          "reading memory at sessionStart is the whole trick — pair it with a hook and it's automatic.",
        credit: ["cat"],
        xp: 10,
      },
      {
        id: "wire",
        desc: 'Make recall automatic: instructions set "check memory.md before acting"',
        check: (v) => v.copilot.instructions.toLowerCase().includes("memory"),
        hints: ['type: instructions set "check memory.md before acting"'],
        teach:
          "memory (what we learned) + instructions (how we behave) + agents (who acts): three files, a whole practice.",
        credit: ["instructions set"],
        ai: {
          goal: "PASS if the player correctly distinguishes agent memory (accumulated lessons/facts) from instructions (standing behavioral rules).",
        },
        xp: 15,
      },
    ],
    outro: [
      "The Goldfish reads .github/memory.md, twice, and remembers BOTH lessons. Its eyes focus for the first time.",
      '"I am…" it says slowly, "…a goldfish with a FILING SYSTEM." It swims a proud lap.',
    ],
    solution: [
      'echo "lesson: the deploy script needs sudo" > .github/memory.md',
      'echo "lesson: rotate keys after every vendor change" >> .github/memory.md',
      "cat .github/memory.md",
      'instructions set "check memory.md before acting"',
    ],
  },
  // ───────────────────────────── a5 · Graduation Gauntlet ──
  {
    id: "a-coding",
    world: W,
    enemy: ENEMIES.backlog,
    intro: [
      "The Gauntlet's first trial: a backlog monster, growing one issue per minute.",
      'THE BACKLOG: "Forty-one issues! Fix them by HAND, one a day, FOREVER!"',
      "(Or: write the issue well, hand it to a coding agent, and review the PR like a lead.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("campus");
      r.issues.push({
        n: 1,
        title: "signup form rejects valid emails with a + sign",
        closed: false,
        author: "pip",
      });
      r.seq = 1;
      seed(v, [
        'echo "---" > .github/agents/coder.md',
        'echo "name: coder" >> .github/agents/coder.md',
        'echo "description: implements well-scoped issues and opens a PR for review" >> .github/agents/coder.md',
        'echo "---" >> .github/agents/coder.md',
        'echo "Read the issue. Reproduce. Fix minimally. Open a PR with the repro in the description." >> .github/agents/coder.md',
      ]);
    },
    objectives: [
      {
        id: "triage",
        desc: "Read the backlog: gh issue list -R campus",
        check: (v) => ran(v, "gh issue list"),
        hints: ["type: gh issue list -R campus"],
        teach:
          "a GOOD issue is half the fix: symptom, repro, expectation. #1 qualifies.",
        credit: ["gh issue list"],
        xp: 5,
      },
      {
        id: "delegate",
        desc: 'Delegate it: agent run coder "implement issue #1"',
        check: (v) => (v.hub.repos["campus"]?.prs.length ?? 0) >= 1,
        hints: ['type: agent run coder "implement issue #1"'],
        teach:
          "you wrote zero code — you wrote an ISSUE. The agent turned it into a PR. That's the coding-agent loop.",
        credit: ["agent run"],
        xp: 15,
      },
      {
        id: "review",
        desc: "Review it like a human wrote it: gh pr diff <n> (the agent announced the number)",
        check: (v) => ran(v, "gh pr diff"),
        hints: [
          "the agent opened PR #2 — gh pr list -R campus confirms.",
          "type: gh pr diff 2 -R campus",
        ],
        teach:
          "agent PRs get HUMAN review — that's non-negotiable. Read the diff, every line.",
        credit: ["gh pr diff"],
        xp: 10,
      },
      {
        id: "land",
        desc: "Judgment, then merge: approve and merge the agent's PR",
        check: (v) => v.hub.repos["campus"]?.prs[0]?.merged === true,
        hints: [
          "gh pr review 2 --approve -R campus — then gh pr merge 2 -R campus",
        ],
        teach:
          "issue → agent → PR → review → merge. The human wrote the WHAT and judged the result. The agent typed.",
        credit: ["gh pr review", "gh pr merge"],
        ai: {
          goal: "PASS if the player correctly explains why human review of agent-written PRs is required (accountability, catching plausible-but-wrong changes).",
        },
        xp: 15,
      },
    ],
    outro: [
      "The Backlog watches an issue become a reviewed, merged PR in one sitting, and feels itself SHRINK.",
      '"…what if," it whispers, horrified, "the issues are the INTERFACE?"',
    ],
    solution: [
      "gh issue list -R campus",
      'agent run coder "implement issue #1"',
      "gh pr diff 2 -R campus",
      "gh pr review 2 --approve -R campus",
      "gh pr merge 2 -R campus",
    ],
  },
  {
    id: "a-ghaw",
    world: W,
    enemy: ENEMIES.paperJam,
    intro: [
      "The Gauntlet's second trial: the documentation printer, jammed since spring.",
      'THE PAPER JAM: "Features ship, docs NEVER! The PRD is a MYTH! The branch outruns the paper!"',
      "(Agentic workflows: CI that runs an AGENT. The doc writes itself when the branch appears.)",
    ],
    setup: (v) =>
      seed(v, [
        'echo "---" > .github/agents/writer.md',
        'echo "name: writer" >> .github/agents/writer.md',
        'echo "description: drafts PRDs and docs from branch context" >> .github/agents/writer.md',
        'echo "---" >> .github/agents/writer.md',
        'echo "Draft the PRD: problem, approach, acceptance criteria. Short sentences." >> .github/agents/writer.md',
      ]),
    objectives: [
      {
        id: "author",
        desc: "Author the agentic workflow: .github/workflows/prd.yml that runs the writer",
        check: (v) =>
          fileContains(v, ".github/workflows/prd.yml", "workflow_dispatch") &&
          fileContains(v, ".github/workflows/prd.yml", "agent run"),
        hints: [
          "two lines: the trigger, then the agent step.",
          'echo "on: [workflow_dispatch]" > .github/workflows/prd.yml — then echo "- run: agent run writer \'draft the PRD\'" >> .github/workflows/prd.yml',
        ],
        teach:
          "an agentic workflow is plain CI whose step is an AGENT. The pipeline grows judgment… that you defined.",
        xp: 15,
      },
      {
        id: "dispatch",
        desc: "Fire it by hand: gh workflow run prd",
        check: (v) =>
          v.actions.runs.some(
            (r) => r.trigger === "workflow_dispatch" && r.status === "success",
          ),
        hints: ["type: gh workflow run prd"],
        teach:
          "green: the doc generated itself. Next time a branch appears, no human remembers to — it just happens.",
        credit: ["gh workflow run"],
        xp: 15,
      },
      {
        id: "underneath",
        desc: 'See what the step actually did: agent run writer "draft the PRD for the crane throttle"',
        check: (v) => v.agent.agentRuns.some((r) => r.name === "writer"),
        hints: [
          'type: agent run writer "draft the PRD for the crane throttle"',
        ],
        teach:
          "the workflow is just this call, on a trigger. Automation = a good manual step, scheduled.",
        credit: ["agent run"],
        xp: 10,
      },
    ],
    outro: [
      "The printer un-jams with a sound like a sigh of relief, and prints a PRD nobody had to chase.",
      'THE PAPER JAM reads it. "…acceptance criteria," it breathes. "In WRITING. Before the CODE."',
      "🎓 The Gauntlet doors open. The Academy considers you GRADUATED.",
    ],
    solution: [
      'echo "on: [workflow_dispatch]" > .github/workflows/prd.yml',
      "echo \"- run: agent run writer 'draft the PRD'\" >> .github/workflows/prd.yml",
      "gh workflow run prd",
      'agent run writer "draft the PRD for the crane throttle"',
    ],
  },
  // ───────────────────────────── a6 · vault: Polyglot Parlor ──
  {
    id: "a-lsp",
    world: W,
    enemy: ENEMIES.misreader,
    intro: [
      "The Polyglot Parlor, first table: a bot squints at code like it's alphabet soup.",
      'THE MISREADER: "liftCrate, liftCrane — same letters mostly! Rename one, rename ALL! Strings!"',
      "(Language intelligence: the AI that sees SYMBOLS — definitions, references, types — not text.)",
    ],
    setup: (v) =>
      seed(v, [
        'echo "export function liftCrate(c) { weigh(c); return hoist(c) }" > crane.js',
      ]),
    objectives: [
      {
        id: "ground",
        desc: "Ground the session: context add crane.js",
        check: (v) => v.copilot.contextFiles.includes("crane.js"),
        hints: ["type: context add crane.js"],
        teach:
          "with the file in context, the model sees the real symbols, not your memory of them.",
        credit: ["context add"],
        xp: 10,
      },
      {
        id: "symbols",
        desc: "Read it as structure: /explain crane.js",
        check: (v) => (v.copilot.usedSlash["/explain"] ?? 0) >= 1,
        hints: ["type: /explain crane.js"],
        teach:
          "LSP-backed intelligence walks definitions and references — liftCrate is a NODE in a graph, not a string.",
        credit: ["/explain"],
        xp: 10,
      },
      {
        id: "surgical",
        desc: "Ask for a symbol-safe change: /fix crane.js",
        check: (v) => (v.copilot.usedSlash["/fix"] ?? 0) >= 1,
        hints: ["type: /fix crane.js"],
        teach:
          "a fix proposed through the symbol graph renames EXACTLY the right things. Soup can't do that.",
        credit: ["/fix"],
        xp: 10,
      },
    ],
    outro: [
      'THE MISREADER puts on tiny glasses, sees its first symbol graph, and whispers: "they have NAMES."',
    ],
    solution: ["context add crane.js", "/explain crane.js", "/fix crane.js"],
  },
  {
    id: "a-a2a",
    world: W,
    enemy: ENEMIES.soloist,
    intro: [
      "Second table: one agent doing five agents' work, badly, alone.",
      'THE SOLOIST: "Hand off? To ANOTHER agent? And split the credit?!"',
      "(Agent-to-agent: one plans, one builds. The handoff is a PROTOCOL, not a hope.)",
    ],
    setup: (v) =>
      seed(v, [
        'echo "---" > .github/agents/planner.md',
        'echo "name: planner" >> .github/agents/planner.md',
        'echo "description: breaks a goal into ordered tasks and hands them off" >> .github/agents/planner.md',
        'echo "---" >> .github/agents/planner.md',
        'echo "Plan. Order. Hand off. Never build." >> .github/agents/planner.md',
        'echo "---" > .github/agents/builder.md',
        'echo "name: builder" >> .github/agents/builder.md',
        'echo "description: accepts handoffs and builds exactly what the plan says" >> .github/agents/builder.md',
        'echo "---" >> .github/agents/builder.md',
        'echo "Receive. Build. Report back. Never re-plan." >> .github/agents/builder.md',
      ]),
    objectives: [
      {
        id: "duo",
        desc: "Meet the duo: agent list",
        check: (v) => ran(v, "agent list"),
        hints: ["type: agent list"],
        teach:
          "planner plans, builder builds — one job each. Specialists relay; generalists tangle.",
        credit: ["agent list"],
        xp: 5,
      },
      {
        id: "relay",
        desc: 'The handoff: agent run planner "plan the dock rebuild and hand off to builder"',
        check: (v) => v.agent.relays.length >= 1,
        hints: [
          'type: agent run planner "plan the dock rebuild and hand off to builder"',
        ],
        teach:
          "that relay is A2A: a typed handoff between agents, auditable, resumable. Not a vibe — a protocol.",
        credit: ["agent run"],
        xp: 15,
      },
      {
        id: "report",
        desc: 'Hear the other side: agent run builder "report on the rebuild"',
        check: (v) => v.agent.agentRuns.some((r) => r.name === "builder"),
        hints: ['type: agent run builder "report on the rebuild"'],
        teach:
          "two agents, one task, zero chaos — because the SEAM between them was designed.",
        credit: ["agent run"],
        xp: 10,
      },
    ],
    outro: [
      'THE SOLOIST watches the relay land and mutters: "…they finished in HALF the— fine. FINE. I\'ll take a partner."',
    ],
    solution: [
      "agent list",
      'agent run planner "plan the dock rebuild and hand off to builder"',
      'agent run builder "report on the rebuild"',
    ],
  },
  // ───────────────────────────── a7 · vault: Fabric Annex ──
  {
    id: "a-fabric",
    world: W,
    enemy: ENEMIES.dataFog,
    intro: [
      "The Fabric Annex: shelves of data warehouses, wrapped in fog.",
      'THE DATA FOG: "Ask your agent about Q3 shipments! Watch it ANSWER with confidence and NOTHING ELSE!"',
      "(Wire the data plane in through MCP and the fog burns off.)",
    ],
    objectives: [
      {
        id: "wire",
        desc: 'Wire the warehouse: mcp add fabric --command "npx -y fabric-mcp"',
        check: (v) => !!v.agent.mcp["fabric"],
        hints: ['type: mcp add fabric --command "npx -y fabric-mcp"'],
        teach:
          "Fabric through MCP: lakehouses and semantic models become TOOLS your agent can call.",
        credit: ["mcp add"],
        xp: 10,
      },
      {
        id: "verify",
        desc: "Burn off the fog: mcp test fabric",
        check: (v) => v.agent.mcp["fabric"]?.ok === true,
        hints: ["type: mcp test fabric"],
        teach:
          "now 'how many crates shipped in Q3' hits the WAREHOUSE, not the vibes.",
        credit: ["mcp test"],
        xp: 15,
      },
      {
        id: "roster2",
        desc: "Check the full socket strip: mcp list",
        check: (v) => ran(v, "mcp list"),
        hints: ["type: mcp list"],
        teach:
          "code tools + data tools on one strip. The fog has nowhere left to live.",
        credit: ["mcp list"],
        xp: 5,
      },
    ],
    outro: [
      "The fog condenses into a tidy semantic model and apologizes for the confusion.",
    ],
    solution: [
      'mcp add fabric --command "npx -y fabric-mcp"',
      "mcp test fabric",
      "mcp list",
    ],
  },
  // ──────────────────── field skirmishes (wandering campus pests) ──
  {
    id: "a-skirmish-socket",
    world: W,
    enemy: ENEMIES.mistbot,
    intro: [
      "A mistbot condenses out of the campus fog, dragging an UNPLUGGED tool server by one sad cable.",
      '"bzzt. POP QUIZ: a socket nobody tested is a rumor. Show me the drill."',
    ],
    setup: (v) =>
      seed(v, [
        'echo "found: one tool server, origin unknown, cable chewed" > lost-and-found.txt',
      ]),
    objectives: [
      {
        id: "plug",
        desc: 'Plug the stray server in: mcp add drill --command "npx -y drill-mcp"',
        check: (v) => !!v.agent.mcp["drill"],
        hints: ['type: mcp add drill --command "npx -y drill-mcp"'],
        credit: ["mcp add"],
        xp: 6,
      },
      {
        id: "handshake",
        desc: "Prove it answers: mcp test drill",
        check: (v) => v.agent.mcp["drill"]?.ok === true,
        hints: ["type: mcp test drill"],
        credit: ["mcp test"],
        xp: 8,
      },
    ],
    outro: [
      'The handshake comes back green. The mistbot thins to a polite haze. "bzzt. carry on, graduate."',
    ],
    solution: ['mcp add drill --command "npx -y drill-mcp"', "mcp test drill"],
  },
  {
    id: "a-skirmish-doors",
    world: W,
    enemy: ENEMIES.slopling,
    intro: [
      "A slopling oozes across your path and slaps a WET FLOOR cone over an open lifecycle door.",
      '"drill time. a door with no guard is an invitation. show me the hook-add reflex."',
    ],
    setup: (v) =>
      seed(v, [
        'echo "incident log: something walked through preCommit AGAIN" > incidents.txt',
      ]),
    objectives: [
      {
        id: "guard",
        desc: 'Guard the commit door: hook add preCommit "npm test"',
        check: (v) => v.agent.hooks.some((h) => h.event === "preCommit"),
        hints: ['type: hook add preCommit "npm test"'],
        credit: ["hook add"],
        xp: 7,
      },
      {
        id: "slam",
        desc: "Watch it catch something: hook fire preCommit",
        check: (v) =>
          v.agent.firedLog.some((f) => f.event === "preCommit" && f.guarded),
        hints: ["type: hook fire preCommit"],
        credit: ["hook fire"],
        xp: 8,
      },
    ],
    outro: [
      "The hook slams the door on the slopling's own pseudopod. It burbles, impressed, and seeps off to unionize with the mop bot.",
    ],
    solution: ['hook add preCommit "npm test"', "hook fire preCommit"],
  },
];

// ---------------------------------------------------------------- levels

/** shared fight legends: wandering campus pests carry field drills */
const MISTBOT = {
  kind: "bot",
  bot: "mistbot",
  range: 3,
  fight: "a-skirmish-socket",
} as const;
const SLOPLING = {
  kind: "bot",
  bot: "slopling",
  range: 3,
  fight: "a-skirmish-doors",
} as const;

export const ACADEMY_LEVELS: LevelData[] = [
  {
    id: "a1",
    world: W,
    name: "Orientation Hall",
    music: "academy",
    backdrop: "academy",
    intro: [
      "Agent Academy — the Commons' graduate school. Fiber-optic ivy hums on the walls.",
      "Everything the Commons taught you about TALKING to AI, the Academy turns into BUILDING with it.",
      "The quad opens past the gatehouse; the lecture halls' side doors are worth a peek.",
    ],
    map: [
      "############################################################",
      "#...........#................................#.............#",
      "#...........#...#########################....#.............#",
      "#...........#...##............o........##....#...........o.#",
      "#..o........#...##..o...=..............##....#.............#",
      "#...........#...##...................o.##....#..o..........#",
      "#.......&...#...####!!####.###!!##.######....#.............#",
      "#...........#................................#.............#",
      "#...........#..o..........................,..#....**.......#",
      "#...........#..,....|........................#.............#",
      "#...........#................................#.............#",
      "#...........#......................,.........#.............#",
      "#..P.s....c.A....&......b..................c.B.........X...#",
      "#...........#.........,......................#.............#",
      "#...........#..........................&.....#.............#",
      "#...........#..................^^^...........#.............#",
      "#...........#.,................^^.t.g........#......b......#",
      "#...........#............................,.o.#.............#",
      "#...&.......#........................|.......#...&.........#",
      "#...........#...######.###!!########.####....#.............#",
      "#.......o...#...##....................o##....#.......o.....#",
      "#...........#...##.o.............=.....##....#.............#",
      "#...........#...##..........o..........##....#.............#",
      "#...........#...#########################....#.............#",
      "#...........#................................#.............#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-config" },
      B: { kind: "encounter", encounterId: "a-instructions" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "ORIENTATION — the whole AI practice is FILES in the repo: instructions, agents, skills, memory.",
          "Clone the repo, inherit the practice. That's the Academy's first and biggest idea.",
          "Campus pests pick fights — win the drill and they power down for the day.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "GPU COOLANT — DO NOT WADE. The quad's render farm boiled over on results day.",
          "The mop bot is ON STRIKE until someone writes it a proper job description. — Facilities",
        ],
      },
    },
  },
  {
    id: "a2",
    world: W,
    name: "The Skill Mill",
    music: "academy",
    backdrop: "academy",
    intro: [
      "The Skill Mill presses repeatable prompts into files. Today one of the presses is reserved — for YOUR agents.",
      "Two press floors stacked north and south — the only way around is the east turn.",
    ],
    map: [
      "################################################################",
      "#...................................................#..........#",
      "#..P.s......,....................,..............g...#..........#",
      "#.........=.....=.....=.....=.....=.....=.....=.....#.....o....#",
      "#.........=.....=.....=..o..=.....=.....=.....=.....#..........#",
      "#.........=..o..=.....=.....=.....=..o..=.....=.....#..........#",
      "#.o.......=...........=...........=...........=...c.A....**....#",
      "#.........=.....=.....=.....=..o..=.....=.....=.....#..........#",
      "#..n......=.....=..o..=.....=.....=.....=..o..=.....#..........#",
      "#.........=.....=.....=.....=.....=.....=.....=.....#.......o..#",
      "#......................^^.t.........................#..........#",
      "#...........................................,.......#..........#",
      "########################################################.......#",
      "#.....#.........................|..............o...............#",
      "#.o...#........................................................#",
      "#.....#...====.===============.=============.======.......b....#",
      "#.....#...................o..............,.....................#",
      "#.....#........................................................#",
      "#..X..B.c.==========.=================.============............#",
      "#.....#............................o...........................#",
      "#.....#......,..........b.....................^^....o..........#",
      "#..o..#..&............................................&........#",
      "#.....#.........o..............................................#",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-skills" },
      B: { kind: "encounter", encounterId: "a-agent" },
      X: { kind: "exit" },
      n: {
        kind: "npc",
        npc: "dean",
        text: [
          'THE DEAN: "A skill is a prompt that learned to stay."',
          '"Mind the coolant by press #4. The mop bot? On strike. We are in talks."',
        ],
      },
      s: {
        kind: "sign",
        text: [
          "THE SKILL MILL — press once, run forever. The practicum ahead reads YOUR Forge cards.",
          "(No cards yet? The Agent Forge is on Main Street. Two macros light it.)",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "PRESS #4 blew a coolant line mid-stamp. Day 2 of the mop bot strike.",
          "Facilities' advice: walk around the puddle, not through your future.",
        ],
      },
    },
  },
  {
    id: "a3",
    world: W,
    name: "The Toolshed",
    music: "academy",
    backdrop: "academy",
    intro: [
      "The Toolshed: racks of MCP servers, a catalog of plugins, and one suspicious trenchcoat.",
      "A single spine corridor runs north, storerooms budding off it like toolheads.",
    ],
    map: [
      "########################################################",
      "########################################################",
      "##################.........................#############",
      "##################..o............o.........#############",
      "##################......*.............X....#############",
      "##################.......................o.#############",
      "##################.........................#############",
      "############################B###########################",
      "##########################....##########################",
      "##########...............#..c.##########################",
      "##########..o......g.....#....#..,.............#########",
      "##########.....**.............#..........o.....#########",
      "##########............o..#..........|..........#########",
      "##########...............#....#.......b......o.#########",
      "##########################....#............,...#########",
      "###########################A############################",
      "##########################....##########################",
      "##########################.c..#......###################",
      "########.........o.#######.........o.###################",
      "########..**..*....#######....#######............#######",
      "########...........#######....#######.........o..#######",
      "########.o...b.....#................#...t.^^.....#######",
      "########.............&....................^^.....#######",
      "########..*....*.......P..s......................#######",
      "########...........#.............o..#.&........o.#######",
      "####################................#............#######",
      "########################################################",
      "########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-mcp" },
      B: { kind: "encounter", encounterId: "a-plugin" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE TOOLSHED — MCP gives agents hands; plugins give teams a whole practice in one install.",
          "Test every socket. Pin every trusted version. Refuse every trenchcoat.",
          "Not every storeroom is on the syllabus. The lootable ones rarely are.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "STOREROOM B — a rack of liquid-cooled servers tipped during inventory.",
          "The mop bot's strike demands: dental, oil changes, and an AGENTS.md entry. — Facilities",
        ],
      },
    },
  },
  {
    id: "a4",
    world: W,
    name: "The Fifteen Doors",
    music: "academy",
    backdrop: "academy",
    intro: [
      "A corridor of fifteen doors, one per lifecycle event. The wind howling through them is unhooked automation.",
      "The corridor folds back on itself twice; every niche in the walls is a door.",
    ],
    map: [
      "########################################################################",
      "#......................................................................#",
      "#.............o...................................o.................|..#",
      "#..P.s............,.........t...........b..............................#",
      "#.......................o.....^^.............,................o........#",
      "#..............................^.......................................#",
      "##########o#########.#########.#############o###########.#########....##",
      "##################################################################....##",
      "#.................................#....................................#",
      "#...........................o.....#....................................#",
      "#.......o...........,.............A..c............g....................#",
      "#.................................#.................o.....,............#",
      "#.................................#....................................#",
      "##....######.###########o#####################.#########.#####o#########",
      "##....##################################################################",
      "#.......................................#..............................#",
      "#......|....o.....,.....................#...........o..................#",
      "#........................b...........c..B.........................X....#",
      "#...................^^..................#...................,..........#",
      "#.......................................#..............................#",
      "##########.###########o###########.###########.###########o#############",
      "########################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-hooks" },
      B: { kind: "encounter", encounterId: "a-memory" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE FIFTEEN DOORS — sessionStart to stop, every agent action passes a door you can guard.",
          "Guard by risk. And write what you learn in memory.md — the Goldfish forgot; you won't.",
          "A few of the niches still hold lunch money.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "The draft through fifteen unguarded doors tipped the coolant cart.",
          "Strike negotiations with the mop bot have stalled on the definition of 'spill'. — Facilities",
        ],
      },
    },
  },
  {
    id: "a5",
    world: W,
    name: "Graduation Gauntlet",
    music: "academy",
    backdrop: "academy",
    intro: [
      "The Gauntlet: two trials between you and graduation — the Backlog, and the Paper Jam.",
      "Pass both and the Academy has nothing left to teach you. The Citadel will.",
      "Between the exam hall and the trial dais lies a trench of spent coolant. One bridge. Heavily examined.",
    ],
    map: [
      "############################################################",
      "#..........................................................#",
      "#...P.s..........o...............................,.........#",
      "#..................................o....................&..#",
      "#.......==....==....==....==....==....==....==....==.......#",
      "#..........o........g......................................#",
      "#...........................................b..............#",
      "#.......==....==....==....==....==....==....==....==.......#",
      "#......................o...................................#",
      "#..............................................o...........#",
      "#..&....==....==....==....==....==....==....==....==.......#",
      "#............,...............c...........o.............,...#",
      "#...............................t..........................#",
      "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^A^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
      "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^.^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
      "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^.^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
      "#^^^^^^^^^^^^^^^^^^^^^^^^^^^^.^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#",
      "#..........................................................#",
      "#.........o...........................................&....#",
      "#..................,.........................o.............#",
      "#.....o.......................c.........**.................#",
      "#.................................................,........#",
      "#..............g........######B######......................#",
      "#.......................#...........#.........b............#",
      "#.......,...............#..o........#......................#",
      "#.......................#.....X..o..#...............o......#",
      "#.............o.........#...........#......................#",
      "#....&..................#############...........^^.........#",
      "#..........................................................#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-coding" },
      B: { kind: "encounter", encounterId: "a-ghaw" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "GRADUATION GAUNTLET — delegate the typing, keep the judgment. Review everything that ships.",
          "One bridge crosses the trench. The Backlog holds it. The dais beyond holds your diploma.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "EXAM TRENCH — every GPU rig in the hall redlined at once during finals; the coolant drained here.",
          "The mop bot looked at the trench, said 'after the strike', and left. Use the bridge. — Facilities",
        ],
      },
    },
  },
  {
    id: "a6",
    world: W,
    name: "Polyglot Parlor (vault)",
    music: "academy",
    backdrop: "academy",
    intro: [
      "A hidden parlor behind the Gauntlet: symbol graphs on one table, agent protocols on the other.",
      "Carved nooks hide behind the stacks; mind the carpet.",
    ],
    map: [
      "####################################################",
      "####################################################",
      "########################.....o.#####################",
      "########################.o.....#####################",
      "###########################.########################",
      "####################.............###################",
      "###################.,......o......#######.........##",
      "###################..o............#######.,.......##",
      "###################............,..#######..o......##",
      "##.........########.....==........#######......X..##",
      "##.o.......########.....==........#######.........##",
      "##............#......................#.......g....##",
      "##..P.s.....c.A............b.......c.B..........,.##",
      "##............#........,.............#............##",
      "##.........########..........==...#######.........##",
      "##.........########..^^...........#######.......o.##",
      "###################..^.t........o.#######.o.......##",
      "###################...............#######.........##",
      "####################.............############.######",
      "###########################################.o...####",
      "###########################################...o.####",
      "####################################################",
      "####################################################",
      "####################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-lsp" },
      B: { kind: "encounter", encounterId: "a-a2a" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "POLYGLOT PARLOR — symbols, not strings; protocols, not hopes.",
          "Two tables, two gated halls. The nooks behind the stacks are off the record.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "The parlor espresso bot used GPU coolant for crema. The carpet is a write-off.",
          "The mop bot (still striking) sent a note: 'thoughts and prayers.' — Facilities",
        ],
      },
    },
  },
  {
    id: "a7",
    world: W,
    name: "Fabric Annex (vault)",
    music: "academy",
    backdrop: "academy",
    intro: [
      "The Fabric Annex: where the code plane meets the data plane, if you wire it.",
      "Shelf rings spiral inward; the fog gets thicker the deeper you go.",
    ],
    map: [
      "##################################################",
      "#................................................#",
      "#.............................................o..#",
      "#.o...======================================.....#",
      "#.....=.................g..................=.....#",
      "#...,.=..................................o.=.....#",
      "#.....=...==============================...=.....#",
      "#.....=...=..o................^^.t.....=...=.....#",
      "#.....=.,.=............................=...=.....#",
      "#.....=...=...======================...=...=.....#",
      "#.....=.......=.....X..............A.c.=.....b...#",
      "#..P.s=.......=..o...........o.....=...=.........#",
      "#.....=.o.=...======================...=...=.....#",
      "#.....=...=.........................o..=...=.....#",
      "#.....=...=...................o........=...=.....#",
      "#.....=...==============================...======#",
      "#.....=........^^.......,..................==.o.=#",
      "#.....=..................o.................==o..=#",
      "#.o...========================================.==#",
      "#............................................,...#",
      "#................................................#",
      "##################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: SLOPLING,
      A: { kind: "encounter", encounterId: "a-fabric" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "FABRIC ANNEX — data questions deserve data tools. MCP is the wire.",
          "The shelves spiral inward. The data plane waits at the center, behind the fog.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "ANNEX FLOOR — the fog condensers drip coolant where the shelves meet.",
          "Good news: the mop bot strike ends tomorrow. Bad news: tomorrow is also on strike. — Facilities",
        ],
      },
    },
  },
];
