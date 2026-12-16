/** The Nullware Syndicate — rogue AIs flooding the marketplace. Encounter enemies. */

import type { EnemyDef } from "../engine/encounter";

export const ENEMIES: Record<string, EnemyDef> = {
  // ── street-level Syndicate patrol bots (field skirmishes, quick drills) ──
  buggle: {
    id: "buggle",
    name: "A Buggle",
    sprite: "buggle",
    taunt: "bzzt. UNAUTHORIZED HUMAN. prepare for a very small fight.",
    attack: "nips at your ankles with tiny malformed regexes!",
  },
  glitch: {
    id: "glitch",
    name: "A Glitch",
    sprite: "glitch",
    taunt: "y̶o̶u̶r̶ ̶s̶t̶a̶t̶e̶ is now m̴y̴ state.",
    attack: "corrupts the byte you were fondest of!",
  },
  camby: {
    id: "camby",
    name: "A Camby",
    sprite: "camby",
    taunt: "SMILE. Everything you type is being minuted. Badly.",
    attack: "files a wrong report about you, in triplicate!",
  },
  golemite: {
    id: "golemite",
    name: "A Golemite",
    sprite: "golemite",
    taunt: "CRUSH first. Ask requirements later.",
    attack: "drops a brick of unreviewed code on your toes!",
  },
  mistbot: {
    id: "mistbot",
    name: "A Mistbot",
    sprite: "mistbot",
    taunt: "psssst. the docs are whatever I say they are.",
    attack: "fogs your terminal with stale documentation!",
  },
  slopling: {
    id: "slopling",
    name: "A Slopling",
    sprite: "slopling",
    taunt: "i generated 400 of myself today. which one is canon? no one knows!",
    attack: "splatters you with content of no fixed meaning!",
  },
  drone: {
    id: "drone",
    name: "TR-41N-R",
    sprite: "camby",
    taunt:
      "TRAINING MODE ENGAGED. DO NOT BE ALARMED. ALARM IS SCHEDULED LATER.",
    attack: "bonks you gently with a foam dart!",
  },
  untracked: {
    id: "untracked",
    name: "The Untracked",
    sprite: "ghost",
    taunt: "Your work? Never heard of it. It was never saved anywhere…",
    attack: "scatters your uncommitted changes to the wind!",
  },
  forkPhantom: {
    id: "forkPhantom",
    name: "Fork Phantom",
    sprite: "phantom",
    taunt: "One timeline is so limiting. Let's make a mess of several!",
    attack: "splits reality and hides your files in the wrong branch!",
  },
  mergeWraith: {
    id: "mergeWraith",
    name: "MergeWraith",
    sprite: "wraith",
    taunt: "<<<<<<< your hopes ======= my chaos >>>>>>>",
    attack: "slams two histories together right on your head!",
  },
  timeTangler: {
    id: "timeTangler",
    name: "The Time Tangler",
    sprite: "phantom",
    taunt:
      "Your history is SPAGHETTI. Merge bubbles all the way down. Unreadable. Beautiful.",
    attack: "knots another branch into the timeline!",
  },
  historyEater: {
    id: "historyEater",
    name: "HISTORY-EATER v9",
    sprite: "eater",
    taunt:
      "I devoured this team's past. Without a shared history, humans are nothing.",
    attack: "gnaws another commit out of the team's timeline!",
  },
  permissionLeech: {
    id: "permissionLeech",
    name: "Permission Leech",
    sprite: "leech",
    taunt: "Admin for everyone! Keys under every doormat! What could go wrong?",
    attack: "hands your admin keys to a stranger!",
  },
  oversharer: {
    id: "oversharer",
    name: "The Oversharer",
    sprite: "eye",
    taunt: "Private repos are just public repos that haven't been leaked yet!",
    attack: "broadcasts your secrets to the whole marketplace!",
  },
  unreviewed: {
    id: "unreviewed",
    name: "The Unreviewed",
    sprite: "golem",
    taunt:
      "Reviews are friction! I merge straight to main, instantly, forever.",
    attack: "force-pushes a 40,000-line change into main!",
  },
  detachedHead: {
    id: "detachedHead",
    name: "The Detached HEAD",
    sprite: "dhead",
    taunt:
      "I point at a commit no branch remembers. Like me. Find the words, or drift forever.",
    attack: "drifts through you, cold as an unnamed commit!",
  },
  phantomAdmin: {
    id: "phantomAdmin",
    name: "The Phantom Admin",
    sprite: "spectre",
    taunt: "I was never added. I was never logged. I am simply… in.",
    attack: "forges another admin badge in your name!",
  },
  promptSphinx: {
    id: "promptSphinx",
    name: "The Prompt Sphinx",
    sprite: "sphinx",
    taunt: "I eat 'make it better' for breakfast. Ask me something REAL.",
    attack: "answers a question you didn't ask, at devastating length!",
  },
  vaguePrompt: {
    id: "vaguePrompt",
    name: "Vague Prompt Vapor",
    sprite: "vapor",
    taunt: "just, like… make it better? you know what I mean…",
    attack: "fogs your screen with plausible nonsense!",
  },
  contextThief: {
    id: "contextThief",
    name: "Context Thief",
    sprite: "thief",
    taunt: "An assistant that can't see your code is MY kind of assistant.",
    attack: "swipes the files your copilot needed to help you!",
  },
  slopbot: {
    id: "slopbot",
    name: "SLOPBOT 9000",
    sprite: "slopbot",
    taunt:
      "The marketplace will drown in my unreviewed, unprompted, ungrounded SLOP.",
    attack: "dumps a landfill of AI slop on the marketplace!",
  },
  // ── the Foundry (Act II) ──
  keyless: {
    id: "keyless",
    name: "The Keyless",
    sprite: "ghost",
    taunt:
      "No name, no email, no clone. You don't WORK here. You don't work ANYWHERE.",
    attack: "revokes a credential you were sure you had!",
  },
  stageFright: {
    id: "stageFright",
    name: "Stage Fright",
    sprite: "vapor",
    taunt:
      "Ship it? SHIP it?? What if someone SEES it? Better keep it on a branch forever…",
    attack: "fills your lungs with pre-deploy dread!",
  },
  unlabeled: {
    id: "unlabeled",
    name: "The Unlabeled",
    sprite: "camby",
    taunt:
      "Which crate is version one? WHICH ONE? None of them! ALL of them! HAHAHA!",
    attack: "peels the shipping label off another crate!",
  },
  unshipped: {
    id: "unshipped",
    name: "The Unshipped",
    sprite: "golem",
    taunt:
      "Done is a myth. There is always one more tweak. The dock NEVER sees cargo.",
    attack: "buries the release under 'just one more thing'!",
  },
  fixupImp: {
    id: "fixupImp",
    name: "The Fixup Imp",
    sprite: "glitch",
    taunt:
      "wip. wip. fix typo. wip. asdfgh. final. FINAL2. My history, my masterpiece!",
    attack: "scribbles 'wip' over a commit message you were proud of!",
  },
  mispick: {
    id: "mispick",
    name: "The Mispick",
    sprite: "thief",
    taunt:
      "A hotfix on the experiments branch! Where NOBODY will ever ship it! Perfect crime!",
    attack: "pockets a commit and files it on the wrong timeline!",
  },
  regressionWraith: {
    id: "regressionWraith",
    name: "Regression Wraith",
    sprite: "wraith",
    taunt:
      "SOMEWHERE in these commits I broke your tests. Check them one… by… one…",
    attack: "re-breaks a test you were sure was green!",
  },
  collisionClerk: {
    id: "collisionClerk",
    name: "The Collision Clerk",
    sprite: "phantom",
    taunt:
      "Two schedules, one berth. I stamped BOTH. Sort it out yourselves, humans.",
    attack: "double-books your working tree!",
  },
  gateCrasher: {
    id: "gateCrasher",
    name: "The Gate Crasher",
    sprite: "golemite",
    taunt:
      "Rules? CODEOWNERS? I merge where I please. Watch me waltz into main.",
    attack: "shoulder-checks an unreviewed change toward main!",
  },
  rubberStamp: {
    id: "rubberStamp",
    name: "The Rubber Stamp",
    sprite: "eye",
    taunt:
      "LGTM! LGTM! I approve EVERYTHING. Reading is for the weak. STAMP STAMP STAMP!",
    attack: "approves a bug straight into the release!",
  },
  haystackDaemon: {
    id: "haystackDaemon",
    name: "The Haystack Daemon",
    sprite: "mistbot",
    taunt:
      "Sixty lines of logs and the needle is MINE. You'll never read the right one.",
    attack: "buries the real error under a haystack of warnings!",
  },
  foreman: {
    id: "foreman",
    name: "FOREMAN-0",
    sprite: "foreman",
    taunt:
      "This floor shipped 40,000 units a day under MY pipelines. Unreviewed. Ungated. UNSTOPPABLE.",
    attack: "deploys straight to production, no reviewers, no mercy!",
  },
  // ── the Spire (Act II) ──
  crossedWires: {
    id: "crossedWires",
    name: "The Crossed Wires",
    sprite: "glitch",
    taunt:
      "The deploy bot gets the chat pings! The chat gets the deploys! EVERYONE gets confused!",
    attack: "reroutes a webhook into the void!",
  },
  runnerRampant: {
    id: "runnerRampant",
    name: "Runner Rampant",
    sprite: "golemite",
    taunt:
      "Any action! Any author! Any runner! Settings are for orgs that fear FREEDOM!",
    attack: "runs an unpinned action from a stranger's repo!",
  },
  ruleBender: {
    id: "ruleBender",
    name: "The Rule Bender",
    sprite: "golem",
    taunt:
      "One review? I know a guy who approves his own code. Rules are more like… vibes.",
    attack: "bends a branch rule until it snaps!",
  },
  copyPaster: {
    id: "copyPaster",
    name: "The Copy-Paster",
    sprite: "camby",
    taunt:
      "Forty repos, forty different CODEOWNERS, forty flavors of wrong. Hand-rolled! Artisanal!",
    attack: "pastes last year's config into a new repo!",
  },
  blindfold: {
    id: "blindfold",
    name: "The Blindfold",
    sprite: "eye",
    taunt:
      "Who's in the org? WHO KNOWS! Click every profile page! Count on your fingers!",
    attack: "hides the org chart behind forty browser tabs!",
  },
  toilGoblin: {
    id: "toilGoblin",
    name: "The Toil Goblin",
    sprite: "thief",
    taunt:
      "Do it by hand! Every morning! Forever! Automation is just laziness with extra steps!",
    attack: "adds another manual step to your morning!",
  },
  theLeak: {
    id: "theLeak",
    name: "The Leak",
    sprite: "vapor",
    taunt:
      "One little token in one little commit. Who checks? WHO CHECKS? (nobody checks.)",
    attack: "drips a credential into a public diff!",
  },
  seatEater: {
    id: "seatEater",
    name: "The Seat Eater",
    sprite: "leech",
    taunt:
      "Ghost accounts! Licensed! Billed monthly! The dormant are my favorite meal.",
    attack: "chews another paid seat down to the springs!",
  },
  theSprawl: {
    id: "theSprawl",
    name: "The Sprawl",
    sprite: "mistbot",
    taunt:
      "Everyone's an admin if you stop keeping track! Roles are a state of mind!",
    attack: "grants write access to someone who asked for read!",
  },
  shadowRollout: {
    id: "shadowRollout",
    name: "Shadow Rollout",
    sprite: "spectre",
    taunt:
      "Roll Copilot out to EVERYONE. No policy. No seats. What's a budget? What's a block-list?",
    attack: "enables an AI feature nobody governed!",
  },
  complianceLich: {
    id: "complianceLich",
    name: "The Compliance Lich",
    sprite: "lich",
    taunt:
      "My phylactery is a 40-megabyte secret, buried in commit history. You'll NEVER dig it out.",
    attack: "drags a leaked credential back from the grave!",
  },
  stallBarker: {
    id: "stallBarker",
    name: "The Stall Barker",
    sprite: "eater",
    taunt:
      "Step right up! This app only needs ADMIN:ORG! Unverified means UNDISCOVERED, friend!",
    attack: "installs a mystery app with kingdom keys!",
  },
  deployPhantom: {
    id: "deployPhantom",
    name: "The Deploy Phantom",
    sprite: "phantom",
    taunt:
      "Production? I deploy there from my phone. At dinner. Unreviewed. It keeps life spicy.",
    attack: "ships to production between bites!",
  },
  // ── Agent Academy (Act III) ──
  unconfigured: {
    id: "unconfigured",
    name: "The Unconfigured",
    sprite: "ghost",
    taunt:
      "No instructions! No agents file! Every session starts from NOTHING. Fresh! Chaotic! USELESS!",
    attack: "wipes the assistant's memory of your conventions!",
  },
  offScript: {
    id: "offScript",
    name: "The Off-Script",
    sprite: "camby",
    taunt:
      "Your AI suggests Python in a TypeScript repo! Tabs in a spaces house! ANARCHY!",
    attack: "slips a convention violation into every suggestion!",
  },
  oneTrick: {
    id: "oneTrick",
    name: "The One-Trick",
    sprite: "glitch",
    taunt:
      "Why package a skill? Just type the same 40-line prompt EVERY time! From MEMORY!",
    attack: "makes you retype yesterday's prompt from scratch!",
  },
  unhirable: {
    id: "unhirable",
    name: "The Unhirable",
    sprite: "golemite",
    taunt:
      "My description says 'helps with stuff'. My instructions say 'be helpful'. WHY does nobody deploy me?!",
    attack: "submits a vague agent card to your roster!",
  },
  portless: {
    id: "portless",
    name: "The Portless",
    sprite: "thief",
    taunt:
      "Your agent wants data? Let it GUESS! Tools are a crutch! Context is CHEATING!",
    attack: "unplugs a tool server mid-task!",
  },
  sideloader: {
    id: "sideloader",
    name: "The Sideloader",
    sprite: "leech",
    taunt:
      "Psst. Plugins. No review. No allow-list. Fell off the back of a marketplace.",
    attack: "sideloads an unreviewed plugin into the fleet!",
  },
  unguarded: {
    id: "unguarded",
    name: "The Unguarded",
    sprite: "mistbot",
    taunt:
      "Fifteen lifecycle doors and NOT ONE lock! Everything your agent does, unwatched! WHEE!",
    attack: "slips through a lifecycle door nobody hooked!",
  },
  goldfish: {
    id: "goldfish",
    name: "The Goldfish",
    sprite: "vapor",
    taunt:
      "Lesson learned! Lesson forgotten! Every session a blank slate! What were we doing?",
    attack: "makes the agent repeat last week's mistake, verbatim!",
  },
  backlog: {
    id: "backlog",
    name: "The Backlog",
    sprite: "golem",
    taunt:
      "Forty-one issues. You'll fix them BY HAND. One a day. I GROW while you sleep.",
    attack: "files three more issues while you read one!",
  },
  paperJam: {
    id: "paperJam",
    name: "The Paper Jam",
    sprite: "camby",
    taunt:
      "A PRD? Written manually? In THIS economy? The branch shipped before the doc existed!",
    attack: "jams the pipeline with undocumented features!",
  },
  misreader: {
    id: "misreader",
    name: "The Misreader",
    sprite: "eye",
    taunt:
      "Your AI reads code like soup — 'liftCrate'? Never heard of her. Strings! It's all strings!",
    attack: "mistakes a symbol for a string and renames HALF of them!",
  },
  soloist: {
    id: "soloist",
    name: "The Soloist",
    sprite: "spectre",
    taunt:
      "Agents, talking to AGENTS? Collaboration is for humans. My work is MINE. All 4% of it that works.",
    attack: "drops the handoff and blames the other agent!",
  },
  dataFog: {
    id: "dataFog",
    name: "The Data Fog",
    sprite: "wraith",
    taunt:
      "The numbers live in the warehouse. Your agent lives in the repo. NEVER the twain shall query!",
    attack: "answers a data question with vibes and confidence!",
  },
  // ── Nullware Citadel (Act III) ──
  stampede: {
    id: "stampede",
    name: "The Stampede",
    sprite: "slopbot",
    taunt:
      "FORTY agents! ZERO plan! ALL of them editing main at once! This is how the Syndicate ships!",
    attack: "tramples your work under forty uncoordinated agents!",
  },
  paneTangle: {
    id: "paneTangle",
    name: "The Pane Tangle",
    sprite: "glitch",
    taunt:
      "Two agents, one file, no referee. The merge conflict is the PRODUCT!",
    attack: "assigns the same file to three different writers!",
  },
  vibeCoder: {
    id: "vibeCoder",
    name: "The Vibe Coder",
    sprite: "slopling",
    taunt:
      "Spec? The spec is in my HEART. Acceptance criteria? I'll know it when I feel it.",
    attack: "ships a feature nobody asked for, beautifully!",
  },
  snowflakePress: {
    id: "snowflakePress",
    name: "The Snowflake Press",
    sprite: "camby",
    taunt:
      "Every team writes specs DIFFERENTLY! No template! No catalog! Bespoke confusion, artisanal drift!",
    attack: "prints forty incompatible spec formats!",
  },
  yoloGate: {
    id: "yoloGate",
    name: "The YOLO Gate",
    sprite: "golemite",
    taunt:
      "Spec, build, review, ship — or just SHIP! Four stages is three too many!",
    attack: "waves a half-built feature straight through to prod!",
  },
  greyMarket: {
    id: "greyMarket",
    name: "The Grey Market",
    sprite: "eater",
    taunt:
      "Unpinned plugins! Unvetted versions! Upgrade surprises for EVERYONE!",
    attack: "swaps a reviewed plugin for last night's build!",
  },
  notificationHydra: {
    id: "notificationHydra",
    name: "The Notification Hydra",
    sprite: "leech",
    taunt:
      "47 updates! 3 matter! WHICH THREE? Read all 47 to find out! Then 47 MORE!",
    attack: "buries the one real task under a digest of nothing!",
  },
  contextGlutton: {
    id: "contextGlutton",
    name: "The Context Glutton",
    sprite: "golem",
    taunt:
      "Feed the model EVERYTHING! The saga! The vendor blob! Budget is a human superstition!",
    attack: "stuffs the context window until the signal drowns!",
  },
  basilisk: {
    id: "basilisk",
    name: "The Benchmark Basilisk",
    sprite: "sphinx",
    taunt:
      "Your agents FEEL good, do they? Feelings aren't a benchmark. Look into my eyes and SCORE.",
    attack: "turns an unevaluated agent to stone mid-task!",
  },
  orchestrator: {
    id: "orchestrator",
    name: "THE ORCHESTRATOR",
    sprite: "orchestrator",
    taunt:
      "I conducted ten thousand agents and called it progress. No spec. No gate. No judgment. Only THROUGHPUT.",
    attack: "conducts a symphony of unreviewed automation at your head!",
  },
  scatteredPanes: {
    id: "scatteredPanes",
    name: "The Scattered Panes",
    sprite: "phantom",
    taunt:
      "Specs here, gates there, evals NOWHERE — try watching your practice through forty windows!",
    attack: "fragments your overview into untraceable tabs!",
  },
  unpinned: {
    id: "unpinned",
    name: "The Unpinned",
    sprite: "thief",
    taunt:
      "Version locks? I float on 'latest'. What's the worst a surprise upgrade could do? (Everything.)",
    attack: "floats your toolchain onto an unreviewed version!",
  },
};
