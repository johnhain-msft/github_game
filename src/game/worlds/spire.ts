/**
 * The Spire — Act II's enterprise floors (GitHub Enterprise Cloud Admin).
 * Governance at altitude: webhooks, Actions settings & runner protections,
 * rulesets, templates, the API observatory, security scanning, the audit-log
 * detective, people ops, dormant users, Copilot governance, and the
 * Compliance Lich's buried secret. Vault: the App Bazaar.
 */

import type { EncounterDef } from "../../engine/encounter";
import type { LevelData } from "../../engine/types";
import { ENEMIES } from "../enemies";
import { fileContains, ran, seed } from "./helpers";

const W = "spire";

export const SPIRE_ENCOUNTERS: EncounterDef[] = [
  // ───────────────────────────── s1 · Signal Floor ──
  {
    id: "s-webhook",
    world: W,
    enemy: ENEMIES.crossedWires,
    intro: [
      "The Signal Floor: a wall of patch cables, every one plugged into the wrong socket.",
      'THE CROSSED WIRES giggles in static: "The deploy bot listens for CHAT! The chat bot gets DEPLOYS! Beautiful!"',
      "Two integrations need wiring: the deploy bot (push + workflow_run, SIGNED) and the chat bridge (issues + issue_comment).",
    ],
    setup: (v) => {
      v.hub.mkRepo("site");
      v.ent.expectations.push(
        {
          url: "https://deploy.coop",
          needsEvents: ["push", "workflow_run"],
          needsSecret: true,
        },
        {
          url: "https://chat.coop",
          needsEvents: ["issues", "issue_comment"],
          needsSecret: false,
        },
      );
    },
    objectives: [
      {
        id: "deploywire",
        desc: "Wire the deploy bot: a webhook to https://deploy.coop with push + workflow_run and a --secret",
        check: (v) => {
          const h = v.ent.webhooks.find((x) => x.url === "https://deploy.coop");
          return (
            !!h &&
            ["push", "workflow_run"].every((e) => h.events.includes(e)) &&
            !!h.secret
          );
        },
        hints: [
          "events are a comma list; the secret signs every payload so the bot can trust it.",
          "type: gh webhook create site --url https://deploy.coop --events push,workflow_run --secret dockkey",
        ],
        teach:
          "a webhook is a doorbell: the EVENTS decide when it rings, the SECRET proves who rang.",
        credit: ["gh webhook create"],
        xp: 15,
      },
      {
        id: "deployprove",
        desc: "Prove it: gh webhook test 1 — every delivery must come back green",
        check: (v) => v.ent.hookSatisfied("https://deploy.coop"),
        hints: [
          "type: gh webhook test 1 — read any ✗ line, fix with gh webhook edit, test again",
        ],
        teach:
          "configured is a guess; DELIVERED is a fact. Always fire the test payload.",
        credit: ["gh webhook test"],
        xp: 10,
      },
      {
        id: "chatwire",
        desc: "Wire the chat bridge: https://chat.coop needs issues + issue_comment (no secret needed)",
        check: (v) => {
          const h = v.ent.webhooks.find((x) => x.url === "https://chat.coop");
          return (
            !!h &&
            ["issues", "issue_comment"].every((e) => h.events.includes(e))
          );
        },
        hints: [
          "type: gh webhook create site --url https://chat.coop --events issues,issue_comment",
        ],
        teach:
          "subscribe to exactly what the integration needs — extra events are noise someone pays to parse.",
        credit: ["gh webhook create"],
        xp: 10,
      },
      {
        id: "chatprove",
        desc: "Prove the bridge too: gh webhook test 2",
        check: (v) => v.ent.hookSatisfied("https://chat.coop"),
        hints: ["type: gh webhook test 2"],
        teach:
          "two integrations, four green deliveries. The switchboard hums in tune.",
        credit: ["gh webhook test"],
        xp: 10,
      },
    ],
    outro: [
      "The patch wall settles into two clean rows of green lights.",
      'THE CROSSED WIRES untangles itself, embarrassed. "…so THAT\'s what the labels were for."',
    ],
    solution: [
      "gh webhook create site --url https://deploy.coop --events push,workflow_run --secret dockkey",
      "gh webhook test 1",
      "gh webhook create site --url https://chat.coop --events issues,issue_comment",
      "gh webhook test 2",
    ],
  },
  {
    id: "s-actsettings",
    world: W,
    enemy: ENEMIES.runnerRampant,
    intro: [
      "A runner thunders past dragging a workflow nobody reviewed, from a repo nobody knows.",
      'RUNNER RAMPANT: "Any action from ANYWHERE! Fork PRs with secrets! Self-hosted runners for ALL!"',
      "(Four policies tame it. Set them, then read the law back.)",
    ],
    setup: (v) => {
      v.hub.mkRepo("site");
    },
    objectives: [
      {
        id: "allowed",
        desc: "Stop the anything-goes: gh policy set actions.allowed selected",
        check: (v) => v.ent.policies["actions.allowed"] === "selected",
        hints: ["type: gh policy set actions.allowed selected"],
        teach: "'selected' flips Actions from an open mic to a guest list.",
        credit: ["gh policy set"],
        xp: 10,
      },
      {
        id: "patterns",
        desc: 'Name the guest list: gh policy set actions.allowed-patterns "coop/*,actions/*"',
        check: (v) =>
          (v.ent.policies["actions.allowed-patterns"] ?? "").includes("coop/"),
        hints: [
          'type: gh policy set actions.allowed-patterns "coop/*,actions/*"',
        ],
        teach:
          "your org's actions plus GitHub's own — everything else needs a conversation first.",
        credit: ["gh policy set"],
        xp: 10,
      },
      {
        id: "forkprs",
        desc: "Fork PRs don't get the keys: gh policy set actions.fork-prs approval-required",
        check: (v) =>
          v.ent.policies["actions.fork-prs"] === "approval-required",
        hints: ["type: gh policy set actions.fork-prs approval-required"],
        teach:
          "a fork PR is a stranger's code asking to run with your secrets. Approval first, always.",
        credit: ["gh policy set"],
        xp: 15,
      },
      {
        id: "runners",
        desc: "Govern the metal: gh policy set runners.self-hosted org-approved",
        check: (v) => v.ent.policies["runners.self-hosted"] === "org-approved",
        hints: ["type: gh policy set runners.self-hosted org-approved"],
        teach:
          "a self-hosted runner is a computer that trusts your workflows — know every one by name.",
        credit: ["gh policy set"],
        xp: 10,
      },
      {
        id: "lawbook",
        desc: "Read the law back: gh policy list",
        check: (v) => ran(v, "gh policy list"),
        hints: ["type: gh policy list"],
        teach:
          "four lines of policy, one tamed runner fleet. Settings ARE security.",
        credit: ["gh policy list"],
        xp: 5,
      },
    ],
    outro: [
      "The runner slows… trots… stops at the gate and shows its badge.",
      'RUNNER RAMPANT reads the policy list twice. "…org-approved," it says, almost proud of the words.',
    ],
    solution: [
      "gh policy set actions.allowed selected",
      'gh policy set actions.allowed-patterns "coop/*,actions/*"',
      "gh policy set actions.fork-prs approval-required",
      "gh policy set runners.self-hosted org-approved",
      "gh policy list",
    ],
  },
  // ───────────────────────────── s2 · Rulebook Floor ──
  {
    id: "s-rulesets",
    world: W,
    enemy: ENEMIES.ruleBender,
    intro: [
      "The Rulebook Floor. The book is open to a page that just says 'eh, probably fine'.",
      'THE RULE BENDER: "One review! From anyone! Even yourself! Even RETROACTIVELY!"',
      "(Write law that scales: a baseline ruleset, then the escalation main actually deserves.)",
    ],
    setup: (v) => {
      v.hub.mkRepo("platform");
      seed(v, ['echo "payments/ @mona" > .github/CODEOWNERS']);
    },
    objectives: [
      {
        id: "baseline",
        desc: "Baseline law: gh ruleset create main --require-reviews 1 --block-force-push -R platform",
        check: (v) => (v.hub.repos["platform"]?.rulesets ?? []).length > 0,
        hints: [
          "type: gh ruleset create main --require-reviews 1 --block-force-push -R platform",
        ],
        teach:
          "a ruleset is branch protection that explains itself — every block names its rule.",
        credit: ["gh ruleset create"],
        xp: 10,
      },
      {
        id: "escalate",
        desc: "main deserves more: 2 reviews + code-owner approval (recreate the ruleset)",
        check: (v) =>
          (v.hub.repos["platform"]?.rulesets ?? []).some(
            (r) => r.requiredReviews >= 2 && r.requireCodeowners,
          ),
        hints: [
          "the same command, turned up: --require-reviews 2 --require-codeowners",
          "type: gh ruleset create main --require-reviews 2 --require-codeowners --block-force-push -R platform",
        ],
        teach:
          "escalation is a dial, not a rewrite — payments code gets payments-grade rules, and CODEOWNERS names who signs.",
        credit: ["gh ruleset create"],
        xp: 15,
      },
      {
        id: "readback",
        desc: "Audit the law: gh ruleset list -R platform",
        check: (v) => ran(v, "gh ruleset list"),
        hints: ["type: gh ruleset list -R platform"],
        teach:
          "a rule you can list is a rule you can audit. Invisible law isn't law.",
        credit: ["gh ruleset list"],
        xp: 5,
      },
    ],
    outro: [
      'THE RULE BENDER leans on the new ruleset. It does not bend. It tries again. "…huh."',
      "The rulebook's new page reads: 2 reviews, the right reviewers, no force pushes. Signed, you.",
    ],
    solution: [
      "gh ruleset create main --require-reviews 1 --block-force-push -R platform",
      "gh ruleset create main --require-reviews 2 --require-codeowners --block-force-push -R platform",
      "gh ruleset list -R platform",
    ],
  },
  {
    id: "s-templates",
    world: W,
    enemy: ENEMIES.copyPaster,
    intro: [
      "A desk drowning in forty hand-copied configs, no two alike.",
      'THE COPY-PASTER: "I set up every repo MYSELF. Lovingly. Differently. WRONG in forty unique ways!"',
      "(The Cooperative's starter template exists for a reason. Stamp two repos from it.)",
    ],
    setup: (v) => {
      v.hub.mkRepo("coop-starter");
    },
    objectives: [
      {
        id: "stamp1",
        desc: "Stamp the payments repo from the starter: gh repo create payments --private --template coop-starter",
        check: (v) => v.hub.repos["payments"]?.templateOf === "coop-starter",
        hints: [
          "type: gh repo create payments --private --template coop-starter",
        ],
        teach:
          "the template carries CODEOWNERS, workflows, rulesets-by-convention — standards travel with it.",
        credit: ["gh repo create"],
        xp: 10,
      },
      {
        id: "stamp2",
        desc: "And billing, same stamp: gh repo create billing --private --template coop-starter",
        check: (v) => v.hub.repos["billing"]?.templateOf === "coop-starter",
        hints: [
          "type: gh repo create billing --private --template coop-starter",
        ],
        teach:
          "two repos, identical bones. Fix the template once and the NEXT forty repos are born right.",
        credit: ["gh repo create"],
        xp: 10,
      },
      {
        id: "inspect",
        desc: "Inspect the stamp: gh repo view payments",
        check: (v) => ran(v, "gh repo view payments"),
        hints: ["type: gh repo view payments"],
        teach:
          "consistency isn't aesthetic — it's the thing that makes forty repos auditable by one human.",
        credit: ["gh repo view"],
        xp: 5,
      },
    ],
    outro: [
      "The Copy-Paster's drawer of snowflake configs slides shut, permanently.",
      '"Forty repos," it murmurs, "ONE template. I could have been fishing."',
    ],
    solution: [
      "gh repo create payments --private --template coop-starter",
      "gh repo create billing --private --template coop-starter",
      "gh repo view payments",
    ],
  },
  // ───────────────────────────── s3 · API Observatory ──
  {
    id: "s-api",
    world: W,
    enemy: ENEMIES.blindfold,
    intro: [
      "The API Observatory: a telescope aimed at your own organization, lens cap welded on.",
      'THE BLINDFOLD: "Want the member list? CLICK through the web UI! Forty profiles! Take NOTES!"',
      "(The API is the lens cap key. REST for resources, GraphQL for exactly-what-you-asked.)",
    ],
    setup: (v) => {
      v.ent.members = [
        { login: "mona", role: "owner", lastActiveDays: 1 },
        { login: "pip", role: "member", lastActiveDays: 3 },
        { login: "dex", role: "member", lastActiveDays: 7 },
        { login: "old-gus", role: "member", lastActiveDays: 240 },
      ];
    },
    objectives: [
      {
        id: "rest",
        desc: "REST: list the org's members as data — gh api /orgs/coop/members",
        check: (v) => ran(v, "gh api /orgs/coop/members"),
        hints: ["type: gh api /orgs/coop/members"],
        teach:
          "every page in the web UI is an endpoint underneath. The API is the UI without the clicking.",
        credit: ["gh api"],
        xp: 10,
      },
      {
        id: "graphql",
        desc: "GraphQL: ask for exactly the shape you need — a members query via gh api graphql",
        check: (v) => ran(v, "gh api graphql"),
        hints: [
          "GraphQL takes a query describing the shape of the answer.",
          `type: gh api graphql -f query='{ organization(login: "coop") { membersWithRole { totalCount } } }'`,
        ],
        teach:
          "REST gives you the whole resource; GraphQL gives you the three fields you wanted. Both are the same truth.",
        credit: ["gh api graphql"],
        xp: 15,
      },
      {
        id: "spot",
        desc: "Use the lens: gh org members — and notice who's gone quiet",
        check: (v) => ran(v, "gh org members"),
        hints: ["type: gh org members"],
        teach:
          "one of those members hasn't logged in for 240 days. Remember that — floor 5 will care.",
        credit: ["gh org members"],
        xp: 5,
      },
    ],
    outro: [
      "The lens cap clatters to the floor. The whole org, in focus, in one request.",
      "THE BLINDFOLD peeks through the telescope and gasps at its first unobstructed view.",
    ],
    solution: [
      "gh api /orgs/coop/members",
      `gh api graphql -f query='{ organization(login: "coop") { membersWithRole { totalCount } } }'`,
      "gh org members",
    ],
  },
  {
    id: "s-scripts",
    world: W,
    enemy: ENEMIES.toilGoblin,
    intro: [
      "A gremlin at a desk, doing the same four checks it did yesterday. And the day before. By hand.",
      'THE TOIL GOBLIN: "Every morning I check the members! Then the seats! MANUALLY! It\'s called DILIGENCE!"',
      "(It's called toil. Script it once, run it forever.)",
    ],
    setup: (v) => {
      v.ent.members = [
        { login: "mona", role: "owner", lastActiveDays: 1 },
        { login: "old-gus", role: "member", lastActiveDays: 240 },
      ];
      v.ent.seats.assigned = ["mona", "old-gus"];
    },
    objectives: [
      {
        id: "write",
        desc: "Write the morning check into a script: echo the gh commands into check.sh",
        check: (v) =>
          fileContains(v, "check.sh", "gh api") &&
          fileContains(v, "check.sh", "gh seats"),
        hints: [
          "build the file line by line: > writes, >> appends.",
          'echo "gh api /orgs/coop/members" > check.sh — then echo "gh seats list" >> check.sh',
        ],
        teach:
          "a script is judgment, written down. The goblin's memory vs your file: the file wins.",
        xp: 10,
      },
      {
        id: "run",
        desc: "Run it: sh check.sh",
        check: (v) => ran(v, "sh check.sh"),
        hints: ["type: sh check.sh"],
        teach:
          "every line runs exactly as if you typed it — because you did, once, carefully.",
        credit: ["sh"],
        xp: 10,
      },
      {
        id: "extend",
        desc: "The check grows: append the dormant report (gh dormant list) and run it again",
        check: (v) =>
          fileContains(v, "check.sh", "gh dormant") &&
          v.env.history.filter((h) => h.trim() === "sh check.sh").length >= 2,
        hints: ['echo "gh dormant list" >> check.sh — then sh check.sh again'],
        teach:
          "automation compounds: tomorrow's improvement rides on today's script. Toil never compounds.",
        credit: ["sh"],
        xp: 15,
      },
    ],
    outro: [
      "The goblin watches the script do its whole morning in one second.",
      'THE TOIL GOBLIN, softly: "…what do I do with my HANDS now?" (Fishing, friend. Fishing.)',
    ],
    solution: [
      'echo "gh api /orgs/coop/members" > check.sh',
      'echo "gh seats list" >> check.sh',
      "sh check.sh",
      'echo "gh dormant list" >> check.sh',
      "sh check.sh",
    ],
  },
  // ───────────────────────────── s4 · Security Mezzanine ──
  {
    id: "s-scan",
    world: W,
    enemy: ENEMIES.theLeak,
    intro: [
      "Something drips from the ceiling: credentials, one character at a time.",
      'THE LEAK: "A token in a commit here… a password in a diff there… nobody reads EVERY push…"',
      "(You don't have to. Scanning reads every push. Protection bounces the bad ones.)",
    ],
    setup: (v) => {
      v.hub.mkRepo("site");
    },
    objectives: [
      {
        id: "scan",
        desc: "Turn on the floodlights: gh security enable secret-scanning -R site",
        check: (v) => !!v.hub.repos["site"]?.secretScanning,
        hints: ["type: gh security enable secret-scanning -R site"],
        teach:
          "scanning reads every push and every byte of history for known credential shapes. Tireless, unlike us.",
        credit: ["gh security enable"],
        xp: 10,
      },
      {
        id: "protect",
        desc: "Better than finding leaks: PREVENT them — gh security enable push-protection -R site",
        check: (v) => !!v.hub.repos["site"]?.pushProtection,
        hints: ["type: gh security enable push-protection -R site"],
        teach:
          "push protection bounces a secret-carrying push BEFORE it becomes history. History is forever; bounces are free.",
        credit: ["gh security enable"],
        xp: 15,
      },
      {
        id: "belt",
        desc: "Belt and suspenders: gh security enable dependabot -R site",
        check: (v) => !!v.hub.repos["site"]?.dependabot,
        hints: ["type: gh security enable dependabot -R site"],
        teach:
          "your code's dependencies are code you shipped without reading. Dependabot reads it for you.",
        credit: ["gh security enable"],
        xp: 10,
      },
      {
        id: "posture",
        desc: "Read the posture: gh security audit -R site",
        check: (v) => ran(v, "gh security audit"),
        hints: ["type: gh security audit -R site"],
        teach:
          "an audit you can run on demand is a posture you can PROVE. Green across the board.",
        credit: ["gh security audit"],
        xp: 10,
      },
    ],
    outro: [
      "The drip stops mid-drop, scanned, flagged, and bounced.",
      'THE LEAK evaporates with a last hiss: "…you can\'t bounce them ALL." (Watch us.)',
    ],
    solution: [
      "gh security enable secret-scanning -R site",
      "gh security enable push-protection -R site",
      "gh security enable dependabot -R site",
      "gh security audit -R site",
    ],
  },
  {
    id: "s-audit",
    world: W,
    enemy: ENEMIES.phantomAdmin,
    intro: [
      "Someone made themselves an org admin at 3:12 AM. Nobody remembers approving it.",
      'THE PHANTOM ADMIN: "I was never added. I was never logged. I am simply… in."',
      "(Everything is logged. EVERYTHING. Search the audit log, narrow the window, and name them.)",
    ],
    setup: (v) => {
      const e = v.ent;
      e.culprit = "vex-9";
      e.log("pip", "repo.create", "coop/experiments", "2026-11-28T14:02");
      e.log("mona", "repo.push", "coop/site", "2026-11-29T09:15");
      e.log("ci-bot", "repo.push", "coop/site", "2026-11-29T09:16");
      e.log("ci-bot", "repo.push", "coop/site", "2026-11-30T09:16");
      e.log("dex", "org.member_invite", "lil-helper-9000", "2026-11-30T16:40");
      e.log("ci-bot", "repo.push", "coop/site", "2026-12-01T03:02");
      e.log("vex-9", "org.add_admin", "vex-9", "2026-12-01T03:12");
      e.log(
        "vex-9",
        "repo.transfer",
        "coop/payments → vex-9/payments",
        "2026-12-01T03:14",
      );
      e.log("ci-bot", "repo.push", "coop/site", "2026-12-01T09:16");
      e.log("mona", "repo.push", "coop/site", "2026-12-01T09:30");
      e.log("pip", "issue.create", "coop/site#44", "2026-12-01T10:01");
    },
    objectives: [
      {
        id: "openbook",
        desc: "Open the book on privilege changes: gh audit search action:org.add_admin",
        check: (v) => ran(v, "gh audit search"),
        hints: ["type: gh audit search action:org.add_admin"],
        teach:
          "start from the ACTION, not the actor — you know what happened before you know who did it.",
        credit: ["gh audit search"],
        xp: 10,
      },
      {
        id: "window",
        desc: "Box the night in: search again with after:/before: around the 3 AM window",
        check: (v) =>
          v.env.history.some(
            (h) => h.startsWith("gh audit search") && h.includes("after:"),
          ),
        hints: [
          "timestamps sort as text: after:2026-12-01 before:2026-12-01T08:00",
          "type: gh audit search after:2026-12-01 before:2026-12-01T08:00",
        ],
        teach:
          "the 3 AM window holds three events: two pushes from a bot on schedule… and one self-promotion.",
        credit: ["gh audit search"],
        xp: 15,
      },
      {
        id: "verdict",
        desc: "Name them: accuse <login>",
        check: (v) => v.ent.accused === v.ent.culprit && v.ent.culprit !== null,
        hints: [
          "who performed org.add_admin — on THEMSELVES? (ci-bot pushes every morning at 9:16; that's an alibi, not a crime)",
          "type: accuse vex-9",
        ],
        teach:
          "the log never forgets: actor, action, timestamp. Intrusions leave grammar.",
        credit: ["accuse"],
        xp: 20,
      },
    ],
    outro: [
      "The phantom flickers — named, logged, revoked. 'repo.transfer' reverses itself with a clerical sigh.",
      "THE PHANTOM ADMIN, fading: \"…next time I'll use the bot's account.\" (The log will see that too.)",
    ],
    solution: [
      "gh audit search action:org.add_admin",
      "gh audit search after:2026-12-01 before:2026-12-01T08:00",
      "accuse vex-9",
    ],
  },
  // ───────────────────────────── s5 · People Ops ──
  {
    id: "s-people",
    world: W,
    enemy: ENEMIES.theSprawl,
    intro: [
      "The People Ops floor, where every request for 'read access' was answered with 'admin, probably'.",
      'THE SPRAWL: "Pip asked to SEE the dashboards so I made them an ADMIN! Generosity!"',
      "(Right-size one person, scale with a repo team, then govern at enterprise altitude.)",
    ],
    setup: (v) => {
      v.hub.mkRepo("platform");
      v.ent.members = [
        { login: "mona", role: "owner", lastActiveDays: 1 },
        { login: "pip", role: "member", lastActiveDays: 2 },
        { login: "dex", role: "member", lastActiveDays: 4 },
      ];
    },
    objectives: [
      {
        id: "rightsize",
        desc: "Pip needs to SEE, not to DELETE: gh collab add pip --role triage -R platform",
        check: (v) =>
          v.hub.repos["platform"]?.collaborators["pip"] === "triage",
        hints: ["type: gh collab add pip --role triage -R platform"],
        teach:
          "triage: sees everything, labels issues, breaks nothing. Most 'admin' requests are triage requests in disguise.",
        credit: ["gh collab add"],
        xp: 10,
      },
      {
        id: "teamscale",
        desc: "Scale it: create a support team, add mona, grant it write on platform",
        check: (v) => v.hub.teams["support"]?.repoRoles["platform"] === "write",
        hints: [
          "three commands: gh team create support · gh team add support mona · gh team grant support platform --role write",
        ],
        teach:
          "people join teams; teams hold roles. When mona moves on, you edit ONE list, not forty repos.",
        credit: ["gh team grant"],
        xp: 15,
      },
      {
        id: "entteam",
        desc: "Enterprise altitude: gh ent team create platform-admins --org-role owner, then add mona",
        check: (v) =>
          (v.ent.teams["platform-admins"]?.members ?? []).includes("mona"),
        hints: [
          "gh ent team create platform-admins --org-role owner — then gh ent team add platform-admins mona",
        ],
        teach:
          "enterprise teams span every org you'll ever create — one audited list of who holds the big keys.",
        credit: ["gh ent team"],
        xp: 15,
      },
    ],
    outro: [
      "The access sprawl folds itself into three tidy lists: a role, a team, an enterprise team.",
      'THE SPRAWL counts them on one hand and weeps with relief. "I can AUDIT this."',
    ],
    solution: [
      "gh collab add pip --role triage -R platform",
      "gh team create support",
      "gh team add support mona",
      "gh team grant support platform --role write",
      "gh ent team create platform-admins --org-role owner",
      "gh ent team add platform-admins mona",
    ],
  },
  {
    id: "s-dormant",
    world: W,
    enemy: ENEMIES.seatEater,
    intro: [
      "Something fat and content is curled around the license budget, chewing.",
      'THE SEAT EATER: "old-gus hasn\'t logged in since SPRING. Still billed! Still MINE! Delicious!"',
      "(Reclaim with care: survey, notify, WAIT for replies, and remove only the silent.)",
    ],
    setup: (v) => {
      v.ent.members = [
        { login: "mona", role: "owner", lastActiveDays: 2 },
        { login: "pip", role: "member", lastActiveDays: 5 },
        { login: "old-gus", role: "member", lastActiveDays: 240 },
        { login: "sleepy-sue", role: "member", lastActiveDays: 120 },
      ];
      v.ent.seats.total = 4;
      v.ent.seats.assigned = ["mona", "old-gus", "sleepy-sue"];
    },
    objectives: [
      {
        id: "survey",
        desc: "Survey the sleepers: gh dormant list",
        check: (v) => ran(v, "gh dormant list"),
        hints: ["type: gh dormant list"],
        teach:
          "two accounts over 90 days quiet. Accounts — not people. Finding out which is the actual job.",
        credit: ["gh dormant list"],
        xp: 5,
      },
      {
        id: "notify",
        desc: "Notice before action — notify BOTH dormant users",
        check: (v) =>
          !!v.ent.members.find((m) => m.login === "old-gus")?.notified &&
          !!v.ent.members.find((m) => m.login === "sleepy-sue")?.notified,
        hints: [
          "gh dormant notify old-gus — then gh dormant notify sleepy-sue",
        ],
        teach:
          "the notice is the mercy AND the paper trail: 14 days, in writing, before any seat moves.",
        credit: ["gh dormant notify"],
        onDone: (v) => {
          const sue = v.ent.members.find((m) => m.login === "sleepy-sue");
          if (sue) sue.replied = true;
        },
        xp: 15,
      },
      {
        id: "recheck",
        desc: "The notices landed — check the list again",
        check: (v) =>
          v.env.history.filter((h) => h.trim() === "gh dormant list").length >=
          2,
        hints: ["type: gh dormant list — someone answered"],
        teach:
          "sleepy-sue REPLIED — parental leave, back Monday. The process just saved you a terrible email.",
        credit: ["gh dormant list"],
        xp: 10,
      },
      {
        id: "reclaim",
        desc: "Remove ONLY the silent one",
        check: (v) =>
          !v.ent.members.some((m) => m.login === "old-gus") &&
          v.ent.members.some((m) => m.login === "sleepy-sue"),
        hints: [
          "sue replied — she stays. gus has been silent since spring.",
          "type: gh dormant remove old-gus",
        ],
        teach:
          "a seat reclaimed with notice is housekeeping. Without notice, it's how you delete the CFO on sabbatical.",
        credit: ["gh dormant remove"],
        xp: 15,
      },
    ],
    outro: [
      "The Seat Eater unwinds from the budget, suddenly slim. One seat free, one human kept.",
      '"…she was on LEAVE?" it says, horrified at what it almost ate.',
    ],
    solution: [
      "gh dormant list",
      "gh dormant notify old-gus",
      "gh dormant notify sleepy-sue",
      "gh dormant list",
      "gh dormant remove old-gus",
    ],
  },
  // ───────────────────────────── s6 · The Boardroom ──
  {
    id: "s-copilotgov",
    world: W,
    enemy: ENEMIES.shadowRollout,
    intro: [
      "The Boardroom. A ghost is quietly enabling AI features on every floor, for everyone, forever.",
      'SHADOW ROLLOUT: "Governance is friction! Roll it out! Opt-outs are for COWARDS!"',
      "(Roll out Copilot like an adult: policy first, boundaries second, seats by name, money watched, proof signed.)",
    ],
    setup: (v) => {
      v.ent.members = [
        { login: "mona", role: "owner", lastActiveDays: 1 },
        { login: "pip", role: "member", lastActiveDays: 2 },
        { login: "dex", role: "member", lastActiveDays: 3 },
      ];
      v.ent.seats.total = 2;
    },
    objectives: [
      {
        id: "whopolicy",
        desc: "Who gets it is POLICY: gh policy set copilot.enabled selected-teams",
        check: (v) => v.ent.policies["copilot.enabled"] === "selected-teams",
        hints: ["type: gh policy set copilot.enabled selected-teams"],
        teach:
          "'selected-teams' turns a rollout from weather into a decision — made once, auditable forever.",
        credit: ["gh policy set"],
        xp: 10,
      },
      {
        id: "boundary",
        desc: "Set the boundary: gh policy set copilot.public-code blocked",
        check: (v) => v.ent.policies["copilot.public-code"] === "blocked",
        hints: ["type: gh policy set copilot.public-code blocked"],
        teach:
          "managed settings cascade to every seat — one toggle, the whole org's suggestions filtered.",
        credit: ["gh policy set"],
        xp: 15,
      },
      {
        id: "seatnames",
        desc: "Seats go to NAMES: assign mona and pip",
        check: (v) =>
          v.ent.seats.assigned.includes("mona") &&
          v.ent.seats.assigned.includes("pip"),
        hints: ["gh seats assign mona — then gh seats assign pip"],
        teach:
          "two seats, two names, zero ghosts. The bill matches the roster, and the roster matches the policy.",
        credit: ["gh seats assign"],
        xp: 15,
      },
      {
        id: "ledger",
        desc: "Read the ledger: gh seats list",
        check: (v) => ran(v, "gh seats list"),
        hints: ["type: gh seats list"],
        teach:
          "2/2 assigned, both named, both policied. THAT'S a rollout the board can sign.",
        credit: ["gh seats list"],
        xp: 5,
      },
      {
        id: "spendcap",
        desc: "Money is policy too: gh budget set 100 --alert 80",
        check: (v) =>
          v.ent.budget.limitUsd === 100 && v.ent.budget.alertPct === 80,
        hints: ["type: gh budget set 100 --alert 80"],
        teach:
          "a budget threshold turns 'surprising invoice' into 'scheduled conversation' — the alert fires BEFORE finance does.",
        credit: ["gh budget set"],
        xp: 10,
      },
      {
        id: "spendowner",
        desc: "Name the spend owner: gh budget owner mona",
        check: (v) => v.ent.budget.owner === "mona",
        hints: ["type: gh budget owner mona"],
        teach:
          "seat approval and spend accountability can be different people — the rollout needs BOTH names written down.",
        credit: ["gh budget owner"],
        xp: 10,
      },
      {
        id: "watchmeter",
        desc: "Check the meter: gh budget status",
        check: (v) => ran(v, "gh budget status"),
        hints: ["type: gh budget status"],
        teach:
          "premium requests at 87% — and the escalation path was written down BEFORE the threshold. That's the whole trick.",
        credit: ["gh budget status"],
        xp: 5,
      },
      {
        id: "attest",
        desc: "Not everything is an API: gh attest record copilot-aup --owner mona",
        check: (v) =>
          v.ent.attestations.some(
            (a) => a.control === "copilot-aup" && a.owner === "mona",
          ),
        hints: [
          "the responsible-use message went out — but no API can prove a conversation happened.",
          "type: gh attest record copilot-aup --owner mona",
        ],
        teach:
          "configuration you can diff; conduct you ATTEST. A named owner signs that the responsible-use comms shipped — the ledger is the evidence.",
        credit: ["gh attest record"],
        xp: 15,
      },
    ],
    outro: [
      "The shadow checks the policy list, the seat ledger, the budget alarm, the attestation ledger… and finds no gap to haunt.",
      'SHADOW ROLLOUT dissolves into meeting minutes: "rollout: governed. motion carries."',
    ],
    solution: [
      "gh policy set copilot.enabled selected-teams",
      "gh policy set copilot.public-code blocked",
      "gh seats assign mona",
      "gh seats assign pip",
      "gh seats list",
      "gh budget set 100 --alert 80",
      "gh budget owner mona",
      "gh budget status",
      "gh attest record copilot-aup --owner mona",
    ],
  },
  {
    id: "s-tangle",
    world: W,
    enemy: ENEMIES.complianceLich,
    intro: [
      "The boardroom doors seal. Cold violet light. The Compliance Lich rises from a repo nobody dared open.",
      'THE COMPLIANCE LICH: "Behold my phylactery: vendor-keys.env, FORTY MEGABYTES of credentials, buried in history."',
      '"Delete the file? I RISE AGAIN — history remembers. You cannot audit what you cannot find."',
      "(Find it. Excise it from EVERY commit. Then do the part everyone forgets.)",
    ],
    setup: (v) =>
      seed(v, [
        "git init",
        'echo "# platform" > README.md',
        "git add .",
        'git commit -m "platform scaffold"',
        'echo "AWS_ROOT_KEY=AKIA-OOPS-123456789 SLACK_TOKEN=xoxb-shame DB_ROOT=postgres://root:root PLUS-39.9MB-OF-VENDOR-CREDS-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" > vendor-keys.env',
        "git add .",
        'git commit -m "vendor onboarding (temp, will remove)"',
        'echo "fetch(api)" > app.js',
        "git add .",
        'git commit -m "wire the api"',
        'echo "fetch(api, retry)" > app.js',
        "git add .",
        'git commit -m "retry logic"',
        'echo "styles" > app.css',
        "git add .",
        'git commit -m "paint the dashboard"',
      ]),
    objectives: [
      {
        id: "xray",
        desc: "X-ray the history: git log --stat — find the commit carrying dead weight",
        check: (v) => ran(v, "git log --stat"),
        hints: ["type: git log --stat — read the byte counts"],
        teach:
          "'temp, will remove' — and now the keys ride in EVERY commit since. History doesn't forget what you meant to delete.",
        credit: ["git log --stat"],
        xp: 10,
      },
      {
        id: "excise",
        desc: "Excise the phylactery from EVERY commit: git scrub vendor-keys.env",
        check: (v) =>
          !Object.values(v.git.commits).some(
            (c) => c.tree["vendor-keys.env"] !== undefined,
          ),
        hints: ["type: git scrub vendor-keys.env"],
        teach:
          "history rewritten: every commit, every byte, gone. (Real world: git filter-repo, then force-push, then every clone re-clones.)",
        credit: ["git scrub"],
        xp: 20,
      },
      {
        id: "verify",
        desc: "Prove the grave is empty: git log --stat again",
        check: (v) =>
          v.env.history.filter((h) => h.startsWith("git log --stat")).length >=
          2,
        hints: ["type: git log --stat"],
        teach:
          "clean history, honest sizes. The repo is light enough to clone and safe enough to audit.",
        credit: ["git log --stat"],
        xp: 10,
      },
      {
        id: "rotate",
        desc: 'The part everyone forgets: file the rotation ticket — echo "ROTATED: vendor keys" > rotation-ticket.txt',
        check: (v) => fileContains(v, "rotation-ticket.txt", "ROTATED"),
        hints: [
          "scrubbing history does NOT un-leak a secret. The keys were exposed; the keys get rotated.",
          'type: echo "ROTATED: vendor keys" > rotation-ticket.txt',
        ],
        teach:
          "the lich's real phylactery was the VALID credential. Rotation is the stake through the heart.",
        xp: 15,
      },
    ],
    outro: [
      "The Lich reaches for its phylactery and closes on nothing — not in history, not valid anywhere.",
      '"…rotated?" it whispers, and collapses into a tidy, 4-kilobyte pile of dust.',
      "♖ THE SPIRE'S LEDGERS BALANCE. The enterprise floors answer to the Cooperative.",
    ],
    solution: [
      "git log --stat",
      "git scrub vendor-keys.env",
      "git log --stat",
      'echo "ROTATED: vendor keys" > rotation-ticket.txt',
    ],
  },
  // ───────────────────────────── s7 · vault: the App Bazaar ──
  {
    id: "s-apps",
    world: W,
    enemy: ENEMIES.stallBarker,
    intro: [
      "The App Bazaar — stalls of marketplace apps, each barking for an install.",
      'THE STALL BARKER: "This one\'s FREE! Needs admin:org, no biggie! Unverified just means INDIE!"',
      "(Shop like an admin: read the stalls, refuse the trap, install the least-privilege tool.)",
    ],
    setup: (v) => {
      v.ent.apps = {
        "shipit-pro": {
          name: "shipit-pro",
          scopes: ["repo:status", "checks:read"],
          verified: true,
          installed: false,
        },
        "totally-safe": {
          name: "totally-safe",
          scopes: ["admin:org"],
          verified: false,
          installed: false,
        },
        timebot: {
          name: "timebot",
          scopes: ["issues:write"],
          verified: true,
          installed: false,
        },
      };
    },
    objectives: [
      {
        id: "browse",
        desc: "Read every stall: gh app list",
        check: (v) => ran(v, "gh app list"),
        hints: ["type: gh app list"],
        teach:
          "the scopes column IS the price tag. 'Free' with admin:org costs the whole kingdom.",
        credit: ["gh app list"],
        xp: 5,
      },
      {
        id: "trap",
        desc: "Try the Barker's special (gh app install totally-safe) — and let the gate teach",
        check: (v) =>
          ran(v, "gh app install totally-safe") &&
          !v.ent.apps["totally-safe"]?.installed,
        hints: ["type: gh app install totally-safe — watch what happens"],
        teach:
          "unverified + admin:org = refused. The marketplace gate said no so you never have to say oops.",
        xp: 10,
      },
      {
        id: "goodbuy",
        desc: "Install the honest tool: gh app install shipit-pro",
        check: (v) => !!v.ent.apps["shipit-pro"]?.installed,
        hints: ["type: gh app install shipit-pro"],
        teach:
          "verified publisher, two narrow scopes, does one job. That's what a yes looks like.",
        credit: ["gh app install"],
        xp: 15,
      },
    ],
    outro: [
      'THE STALL BARKER re-reads its own sign. "…admin-colon-ORG?" It takes the stall down itself.',
    ],
    solution: [
      "gh app list",
      "gh app install totally-safe",
      "gh app install shipit-pro",
    ],
  },
  {
    id: "s-deploy",
    world: W,
    enemy: ENEMIES.deployPhantom,
    intro: [
      "Behind the bazaar: the org's deploy levers, unattended. A phantom pulls one with its teeth.",
      'THE DEPLOY PHANTOM: "Production from my PHONE. At DINNER. No reviewers! Life needs spice!"',
      "(Org-grade deploys: environment, TWO reviewers, a comment with an audit trail, a human yes.)",
    ],
    setup: (v) => {
      const r = v.hub.mkRepo("platform");
      r.issues.push({
        n: 1,
        title: "Deploy request: production",
        closed: false,
        author: "mona",
      });
      r.seq = 1;
    },
    objectives: [
      {
        id: "env",
        desc: "Name the sacred ground: gh env create production",
        check: (v) => !!v.actions.environments["production"],
        hints: ["type: gh env create production"],
        teach:
          "production is an ENVIRONMENT, not a vibe — named, ruled, logged.",
        credit: ["gh env create"],
        xp: 10,
      },
      {
        id: "tworeviewers",
        desc: "Production gets TWO reviewers: gh env protect production --reviewers mona,dex",
        check: (v) =>
          (v.actions.environments["production"]?.reviewers ?? []).length >= 2,
        hints: ["type: gh env protect production --reviewers mona,dex"],
        teach:
          "staging takes one yes; production takes two. The blast radius sets the bar.",
        credit: ["gh env protect"],
        xp: 15,
      },
      {
        id: "trail",
        desc: 'Deploy with a paper trail: gh issue comment 1 --body "/deploy production" -R platform',
        check: (v) =>
          v.actions.deployments.some((d) => d.environment === "production"),
        hints: [
          'type: gh issue comment 1 --body "/deploy production" -R platform',
        ],
        teach:
          "the request lives in the issue: who, when, why — findable by anyone, forever.",
        credit: ["gh issue comment"],
        xp: 10,
      },
      {
        id: "humanyes",
        desc: "The gate holds until a human says so: gh run approve 1",
        check: (v) =>
          v.actions.deployments.some(
            (d) => d.environment === "production" && d.status === "deployed",
          ),
        hints: ["type: gh run approve 1"],
        teach:
          "request → gate → named humans → production. The phantom's phone can't forge that chain.",
        credit: ["gh run approve"],
        xp: 15,
      },
    ],
    outro: [
      "The deploy levers lock behind glass that only opens for named reviewers.",
      'THE DEPLOY PHANTOM puts its phone away. "dinner," it admits, "was getting cold anyway."',
    ],
    solution: [
      "gh env create production",
      "gh env protect production --reviewers mona,dex",
      'gh issue comment 1 --body "/deploy production" -R platform',
      "gh run approve 1",
    ],
  },
  // ───────────────────────────── field skirmishes ──
  {
    id: "s-skirmish-policy",
    world: W,
    enemy: ENEMIES.golemite,
    intro: [
      'A compliance golemite grinds out of an alcove and extends a clipboard. "SPOT. CHECK."',
      "Field drill: set one policy, then read the law back. Auditors love a read-back.",
    ],
    objectives: [
      {
        id: "set",
        desc: "Flip Actions to a guest list: gh policy set actions.allowed selected",
        check: (v) => v.ent.policies["actions.allowed"] === "selected",
        hints: ["type: gh policy set actions.allowed selected"],
        credit: ["gh policy set"],
        xp: 8,
      },
      {
        id: "readback",
        desc: "Read the law back: gh policy list",
        check: (v) => ran(v, "gh policy list"),
        hints: ["type: gh policy list"],
        credit: ["gh policy list"],
        xp: 6,
      },
    ],
    outro: [
      'The golemite stamps its clipboard. "COMPLIANT," it rumbles, almost warmly, and trundles off.',
    ],
    solution: ["gh policy set actions.allowed selected", "gh policy list"],
  },
  {
    id: "s-skirmish-seats",
    world: W,
    enemy: ENEMIES.camby,
    intro: [
      "A camby drops off a cable tray waving an unassigned license like a parking ticket.",
      "Field drill: a seat is money. Put a name on it, then read the ledger.",
    ],
    setup: (v) => {
      v.ent.members = [
        { login: "mona", role: "owner", lastActiveDays: 1 },
        { login: "pip", role: "member", lastActiveDays: 2 },
      ];
      v.ent.seats.total = 2;
    },
    objectives: [
      {
        id: "assign",
        desc: "Seats go to names: gh seats assign pip",
        check: (v) => v.ent.seats.assigned.includes("pip"),
        hints: ["type: gh seats assign pip"],
        credit: ["gh seats assign"],
        xp: 8,
      },
      {
        id: "ledger",
        desc: "Read the ledger: gh seats list",
        check: (v) => ran(v, "gh seats list"),
        hints: ["type: gh seats list"],
        credit: ["gh seats list"],
        xp: 6,
      },
    ],
    outro: [
      'The camby checks the ledger twice, finds zero ghosts, and prints a tiny receipt. "audited."',
    ],
    solution: ["gh seats assign pip", "gh seats list"],
  },
];

// ---------------------------------------------------------------- levels

/** shared fight legends: wandering Syndicate bots carry field skirmishes */
const GLITCH = {
  kind: "bot",
  bot: "glitch",
  range: 3,
  fight: "s-skirmish-policy",
} as const;
const GOLEMITE = {
  kind: "bot",
  bot: "golemite",
  range: 3,
  fight: "s-skirmish-policy",
} as const;
const CAMBY = {
  kind: "bot",
  bot: "camby",
  range: 3,
  fight: "s-skirmish-seats",
} as const;
const MISTBOT = {
  kind: "bot",
  bot: "mistbot",
  range: 3,
  fight: "s-skirmish-seats",
} as const;
const BUGGLE = {
  kind: "bot",
  bot: "buggle",
  range: 4,
  fight: "s-skirmish-seats",
} as const;

export const SPIRE_LEVELS: LevelData[] = [
  {
    id: "s1",
    world: W,
    name: "Signal Floor",
    music: "spire",
    backdrop: "spire",
    intro: [
      "The Spire's elevator opens on the Signal Floor — a thousand webhook cables, mostly wrong.",
      "Above Octo Tower, the air is thinner and the stakes are org-shaped.",
      "Cable trays wall the floor three deep; the only way through is the gap the wiring allows.",
    ],
    map: [
      "############################################################",
      "#.....................,.............o.......#..............#",
      "#..P...s........o...........................#........o.....#",
      "#...........,..............o...,............#...o..........#",
      "#...........................................#..............#",
      "########!#####!#####!#####!#####!######.....#..^^..........#",
      "#.................^^........................#..............#",
      "#.......,.........^..t......................#..............#",
      "#...........o...............b......,........#######.########",
      "#..c.....................,..................#..............#",
      "###A######!#####!#####!#####!#####!##########..............#",
      "#...........................,...............#.......X......#",
      "#....,..........g.......o.....^^............#..,...........#",
      "#.......o......................^....u.......#..........,...#",
      "#...................,.......................#..............#",
      "########!#####!#####!#####!#####!######.....#######.########",
      "#...................o.......................#..............#",
      "#....o..............................b.......#..............#",
      "#.......####.####.......####.####...........#..........o...#",
      "#.......#.*...o.#.......#.....o.#.........c.B..............#",
      "#.......#.o.....#..,....#.o...*.#...........#...o....**....#",
      "#..,....#########.......#########..,........#..............#",
      "#...........................................#..............#",
      "############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GLITCH,
      g: CAMBY,
      A: { kind: "encounter", encounterId: "s-webhook" },
      B: { kind: "encounter", encounterId: "s-actsettings" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "SIGNAL FLOOR — every integration is a doorbell. Events decide WHEN it rings; secrets prove WHO rang.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "PANEL 7 — torn open, wiring live. DO NOT PATCH BY HAND.",
          "facilities has been notified. (ticket #4512, filed 14 months ago. status: 'investigating'.)",
        ],
      },
      u: {
        kind: "npc",
        npc: "electrician",
        text: [
          'AN ELECTRICIAN, eyeing the sparking panel: "that\'s panel seven. live since the audit. facilities has been notified — the ticket is old enough to file its own tickets."',
          '"wire the webhooks, not yourself. events decide when the bell rings; the secret proves who rang it."',
        ],
      },
    },
  },
  {
    id: "s2",
    world: W,
    name: "Rulebook Floor",
    music: "spire",
    backdrop: "spire",
    intro: [
      "The Rulebook Floor. The law of the org is written here — or bent here.",
      "Marble, turnstiles, and a security row that only opens for people who read the rules.",
    ],
    map: [
      "########################################################",
      "#......................................................#",
      "#..o................o............**.........,..........#",
      "#.....=====...=====...=====.....................X......#",
      "#....................................,.................#",
      "#.......,...o................o.........................#",
      "#......................................................#",
      "########################################B###############",
      "#............................,.........................#",
      "#..^^.t...##........o...................c...##......o..#",
      "#..^......##......................,.........##.o.......#",
      "#..............,........o.....................b........#",
      "#......................................................#",
      "#==========================A===========================#",
      "#.&...........................,......................&.#",
      "#.........##.......,....##.c.....b........##...........#",
      "#....o....##....n.......##................##...........#",
      "#.............g................o...............,.......#",
      "#......................................................#",
      "#=======.=============.=============.=======...........#",
      "#...........................................############",
      "#.&...........,..................o..........#.*....o..##",
      "#....P..s.............................,........o......##",
      "#.&.................o.....,.................#......o..##",
      "#...........................................############",
      "########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      g: BUGGLE,
      A: { kind: "encounter", encounterId: "s-rulesets" },
      B: { kind: "encounter", encounterId: "s-templates" },
      X: { kind: "exit" },
      n: {
        kind: "npc",
        npc: "auditor",
        text: ['THE AUDITOR: "A rule you can\'t list is a rumor."'],
      },
      s: {
        kind: "sign",
        text: [
          "RULEBOOK FLOOR — rulesets are law with an audit trail. Templates are law with a copy machine.",
          "(cloakroom to the right. the turnstiles judge you either way.)",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "FLOOR PANEL OPEN — inlay rewiring, live.",
          "facilities has been notified. the marble is load-bearing; the schedule is not.",
        ],
      },
    },
  },
  {
    id: "s3",
    world: W,
    name: "API Observatory",
    music: "spire",
    backdrop: "spire",
    intro: [
      "The Observatory dome: a telescope pointed INWARD, at the organization itself.",
      "Everything the web UI shows, the API serves — colder, faster, scriptable.",
      "Ring by ring: gallery, chart room, and the scope itself at the core.",
    ],
    map: [
      "##############################################################",
      "#.............................#..............................#",
      "#.#######.......o.............#..............o...............#",
      "#.#*o...#......................................g.............#",
      "#.#...o.......................#..............................#",
      "#.#######.....................#...................,..........#",
      "#...........######################################...........#",
      "#...........#....................................#...........#",
      "#.&.........#...............t.^^^...........,....#........o..#",
      "#...........#...o................................#...........#",
      "#...........#.........##################.........#...........#",
      "#..,........#.........#................#.........#...........#",
      "#...........#..,......#......,...o.....#.........#...........#",
      "#..........c#.........#...==...........#.........#...........#",
      "#####.#####.A.........#...==..X........B..c......#.####.######",
      "#...........#.........#...==...........#.........#...........#",
      "#...........#.........#..........o.....#.........#...........#",
      "#...........#...b.....#........,.......#.........#.......,...#",
      "#...........#.........#................#.........#...........#",
      "#...........#.........##################.........#...........#",
      "#..o....u...#................................o...#.........&.#",
      "#...........#.....o................,.............#...........#",
      "#...........#....................................#..#######..#",
      "#...........######################################..#.o.*.#..#",
      "#.............................#...........................#..#",
      "#...P..s......................#.....................#.....#..#",
      "#.............,..........b..........................#.o.o.#..#",
      "#...................&.........#.............&.......#######..#",
      "#.............................#..............................#",
      "##############################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: CAMBY,
      g: GLITCH,
      A: { kind: "encounter", encounterId: "s-api" },
      B: { kind: "encounter", encounterId: "s-scripts" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "API OBSERVATORY — REST returns the resource; GraphQL returns the answer. Scripts return your mornings.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "SCOPE MAIN FEED — insulation chewed, cable live.",
          "facilities has been notified. do not observe the sparks through the telescope.",
        ],
      },
      u: {
        kind: "npc",
        npc: "intern",
        text: [
          'THE NIGHT INTERN: "the scope feed sparks when the org is angry. we logged it with facilities. facilities asked us to reproduce the anger."',
          '"REST for the whole resource, GraphQL for the three fields you wanted. the telescope doesn\'t care which truth you ask for."',
        ],
      },
    },
  },
  {
    id: "s4",
    world: W,
    name: "Security Mezzanine",
    music: "spire",
    backdrop: "spire",
    intro: [
      "The Security Mezzanine drips. Somewhere above, a credential is leaking one character at a time.",
      "An open-plan floor of desk pods, two glass dividers, and a corkboard with too much red string.",
    ],
    map: [
      "################################################################",
      "#.............................#...................#............#",
      "#.######......................#...................#............#",
      "#.#.o..#......................!...................#.o.=..=..=..#",
      "#.#........===.....===........#...===.....===.....!...=..=..=..#",
      "#.#*.o.#....,.......,.........#....,.......,......#...=..=..=..#",
      "#.######.......o..........g...!...............o...#...=..=..=..#",
      "#.............................#...................#...=..=..=..#",
      "#..o.......===.....===........#...===.....===...c.B............#",
      "#...........,.......,.........#....,.......,......#............#",
      "#........................o....#...................#..........o.#",
      "#.............................#.............,.....#............#",
      "#...P..s.......b............c.A........o.....b....#...^^.t.....#",
      "#.............................#..,................#...^........#",
      "#.........................o...#................o..#............#",
      "#.............................#...................!............#",
      "#..........===.....===........!...===.....===.....#.....,......#",
      "#...........,.......,.........#....,.......,......#............#",
      "#.....................u.^^....#...................#..o.........#",
      "#.......................^.....#.........o.........!............#",
      "#....o.....===.....===........!###.###............#.......X....#",
      "#...........,.......,.........##.....#............#.,..........#",
      "#.............................##.o...#..,.........#..........o.#",
      "#.............................##....k#............#............#",
      "#.............................########............#............#",
      "################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: MISTBOT,
      g: GLITCH,
      A: { kind: "encounter", encounterId: "s-scan" },
      B: { kind: "encounter", encounterId: "s-audit" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "SECURITY MEZZANINE — scanning finds what leaked. Push protection stops the next one. The audit log remembers who.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "RACK ROW C — conduit torn in the incident. still live.",
          "facilities has been notified. ticket closed as 'works as designed'. it does not.",
        ],
      },
      u: {
        kind: "npc",
        npc: "intern",
        text: [
          'THE INCIDENT-RESPONSE INTERN: "the 3:12 AM thing? it\'s all in the audit log. actor, action, timestamp — intrusions leave grammar."',
          '"mind the torn floor channel. facilities has been notified. facilities is one person, and they are currently on a boat."',
        ],
      },
      k: {
        kind: "sign",
        text: [
          "THE CORKBOARD: '3:12 AM. org.add_admin. actor = target.'",
          "red string connects a bot's alibi to a phantom's badge photo.",
        ],
      },
    },
  },
  {
    id: "s5",
    world: W,
    name: "People Ops",
    music: "spire",
    backdrop: "spire",
    intro: [
      "People Ops: the floor where access either matches jobs… or metastasizes.",
      "Somewhere here, a licensed seat has been cold since spring.",
      "Shelf rows run north like library stacks — every box on them is a seat somebody is paying for.",
    ],
    map: [
      "##########################################################",
      "#........................................................#",
      "#.......**......o..........................,.............#",
      "#.............................o...............==d.X......#",
      "#....o......,.......**...................................#",
      "#................................,......o................#",
      "#........................................................#",
      "#############################################B############",
      "#.......=....=....=....=....=....=....=....=....=........#",
      "#.#####.=....=....=....=.o..=....=....=....=.c..=........#",
      "#.#o..#.=.o.......=.........=^........=.........=..o.....#",
      "#.#.....=....=....=....=....=^.t.=....=..o.=....=........#",
      "#.#.o.#.=....=..b.=....=....=^...=....=....=....=........#",
      "#.#####......=.........=.........=.........=........g....#",
      "#.......=....=....=..u.=....=....=....=....=....=........#",
      "#.......=....=....=....=....=....=....=....=....=........#",
      "#.......=.........=.......,.=.........=.........=........#",
      "#.......=.,..=....=....=....=....=.o..=....=....=........#",
      "#.......=....=..o.=....=....=....=....=....=..o.=.....,..#",
      "#.......=....=....=....=....=....=....=....=....=........#",
      "############A#############################################",
      "#........................................................#",
      "#.&........,c..................o.........................#",
      "#.............====......====............,................#",
      "#....P..s..........................b.....................#",
      "#...................o........,...............,...........#",
      "#.&......................................................#",
      "##########################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: BUGGLE,
      g: GOLEMITE,
      A: { kind: "encounter", encounterId: "s-people" },
      B: { kind: "encounter", encounterId: "s-dormant" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "PEOPLE OPS — roles match jobs, teams hold roles, notices precede removals. People first; cleanup second.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "CHARGING RAIL B — shorted since spring.",
          "facilities has been notified. they know. they KNOW.",
        ],
      },
      u: {
        kind: "npc",
        npc: "quartermaster",
        text: [
          'THE QUARTERMASTER: "every box on these shelves is a seat, and every seat is money. cold storage up back is where the dormant ones gather dust."',
          '"rail B\'s been shorting since spring. facilities has been notified. so was old-gus. neither replied."',
        ],
      },
      d: {
        kind: "sign",
        text: [
          "RESERVED: old-gus — do not reassign.",
          "(last badge-in: spring. the dust has seniority now.)",
        ],
      },
    },
  },
  {
    id: "s6",
    world: W,
    name: "The Boardroom",
    music: "spire",
    backdrop: "spire",
    intro: [
      "The top of the Spire. Frosted glass, long table, violet cold.",
      "Something ancient nests in the org's oldest repository — and the board wants it HANDLED.",
    ],
    map: [
      "##################################################################",
      "#............#.................#.....................#...........#",
      "#............############......#.^^.t................#...........#",
      "#.&.......&..##.*.......#...,..#.^................o..#.,......o..#",
      "#.....o......##..o......#......#..........o..........#...........#",
      "#............##......o..#......#......b..............#...........#",
      "#............##.........#......#.....................#...**.d....#",
      "#............##!!!!.!!!!#......#.....,..,..,..,......#...........#",
      "#.|..........#.................#....============.....#...........#",
      "#............#.............o...#....============.....#...........#",
      "#............#.................#...,============.....#...........#",
      "#...P..s.....................c.A....============,..c.B..o...X....#",
      "#............#..,.........g....#....============.....#...........#",
      "#............#.................#....============.....#...........#",
      "#.|..........#.............o...#.....,..,..,..,......#........,..#",
      "#............#.................#.....................#...........#",
      "#............##!!!!.!!!!#......#............b........#...**......#",
      "#............##.........#......#..........o..........#...........#",
      "#.....o......##......o..#......#.....................#...........#",
      "#............##..o......#......#..................o..#.,......o..#",
      "#.&.......&..##.......u.#...,..#..o..................#...........#",
      "#............############......#.....................#...........#",
      "#............#.................#.....................#...........#",
      "##################################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: GOLEMITE,
      g: MISTBOT,
      A: { kind: "encounter", encounterId: "s-copilotgov" },
      B: { kind: "encounter", encounterId: "s-tangle" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE BOARDROOM — AI rollouts are governed, seats are named, and history answers for its weight.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "AV WALL — conduits torn out during an unscheduled rollout. live.",
          "facilities has been notified. the board has been notified that facilities has been notified.",
        ],
      },
      u: {
        kind: "npc",
        npc: "minutetaker",
        text: [
          'THE MINUTE-TAKER, transcribing an empty office: "the shadow rollout tore the AV wall out at 3 AM. facilities has been notified. it is IN the minutes."',
          '"the boardroom only respects what\'s written down: policy, seats, budget, attestation. so I write everything down."',
        ],
      },
      d: {
        kind: "sign",
        text: [
          "THE ORG'S OLDEST REPOSITORY — sealed by order of the board.",
          "(unsealed by curiosity. resealed by legal. unsealed again by something colder.)",
        ],
      },
    },
  },
  {
    id: "s7",
    world: W,
    name: "The App Bazaar (vault)",
    music: "spire",
    backdrop: "spire",
    intro: [
      "A hidden mezzanine behind the boardroom: the App Bazaar, open only to those who cleared the floors.",
      "Stalls of marketplace apps. One deploy lever. No lessons here — only treasure and judgment.",
    ],
    map: [
      "######################################################",
      "#....................................................#",
      "#....o................,.....o....**..................#",
      "#.........,...............................d==.X......#",
      "#...............o................................,...#",
      "#....................................................#",
      "########################################B#############",
      "#....................................................#",
      "#.............^^...........,........o...c............#",
      "#..,....#####...t.............#####.....#####........#",
      "#.......=====.................=====.....=====.o......#",
      "#.....o...............b.o............................#",
      "#................................,..............g....#",
      "##########################A###########################",
      "#....................................................#",
      "#.......o.................c.....o.........b..........#",
      "#.........#####.......#####.......#####.........,....#",
      "#.........=====*......=====*......=====*.............#",
      "#...........................................o........#",
      "#.######....,.......o................................#",
      "#.#.o..#............................,................#",
      "#.#o............====........====.....................#",
      "#.#..o.#....................................o........#",
      "#.######...P..s.........,............................#",
      "#....................................................#",
      "######################################################",
    ],
    legend: {
      P: { kind: "spawn" },
      o: { kind: "coin" },
      c: { kind: "checkpoint" },
      b: CAMBY,
      g: GOLEMITE,
      A: { kind: "encounter", encounterId: "s-apps" },
      B: { kind: "encounter", encounterId: "s-deploy" },
      X: { kind: "exit" },
      s: {
        kind: "sign",
        text: [
          "THE APP BAZAAR — the scopes column is the price tag. Verified + least privilege, or no deal.",
        ],
      },
      t: {
        kind: "sign",
        text: [
          "NEON 'FREE*' SIGN — shorted mid-asterisk. live.",
          "facilities has been notified. the asterisk was load-bearing.",
        ],
      },
      d: {
        kind: "sign",
        text: [
          "THE DEPLOY LEVER — production is an environment, not a vibe.",
          "two named reviewers or the glass stays locked.",
        ],
      },
    },
  },
];
