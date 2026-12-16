/** Narrative beats. All copy is gender-neutral; the player is addressed by chosen name or "you". */

export const INTRO: string[] = [
  "DEVTOWN — SOMEDAY SOON.",
  "You graduated three months ago. Your diploma hangs over a bed you've had since middle school.",
  "Every junior role in town is 'paused'. The Nullware Syndicate — a cartel of rogue AIs —",
  "floods the marketplace with broken automation and calls it progress.",
  "Mona next door lost her whole team to it. Your classmate Dex took its money.",
  "Roy's stand is the last shop on Main Street with a human behind the counter.",
  "Companies don't need hands, they say. They need judgment.",
  "Fine. You'll show them judgment — one district at a time.",
  "Goal: land the job. Move out. Maybe save the marketplace on the way.",
];

export const WORLD_CLEAR: Record<string, string[]> = {
  versionia: [
    "The Version Guild stamps your reference letter: 'HANDLES HISTORY UNDER PRESSURE.'",
    "Job-offer fragment acquired — 'We need someone who can't lose work…'",
  ],
  octotower: [
    "Octo Tower's audit board glows green. Security files you under 'KEEPER OF THE KEYS.'",
    "Job-offer fragment acquired — '…who locks the doors without locking out the team…'",
  ],
  commons: [
    "The Commons' fountain runs clear. Your copilot hums contentedly in the corner of the screen.",
    "Job-offer fragment acquired — '…and who wields AI instead of worshipping it.'",
  ],
  foundry: [
    "The Foundry's whistle blows a note it hasn't hit in years: SHIFT COMPLETE, SHIPPED CLEAN.",
    "Work order stamped: 'TAGS LABELED · HISTORY HONEST · PIPELINES GREEN · DEPLOYS GATED.'",
    "The Cooperative pins a brass gear to your jacket. Foreman's gear. The floor answers to you now.",
  ],
  spire: [
    "The Spire's ledgers close balanced for the first time since the Syndicate came.",
    "Compliance report, final line: 'EVERY SEAT NAMED. EVERY RULE LISTED. EVERY ACTION LOGGED.'",
    "A rook of polished steel appears on your desk — the board's highest compliment. Keeper of the keep.",
  ],
  academy: [
    "The Academy's bell rings a chord nobody has heard since the founding: FULL GRADUATION.",
    "Your transcript, one line: 'BUILDS WITH THE MACHINE — instructions, agents, tools, hooks, memory — AND READS EVERY DIFF.'",
    "The Dean shakes your hand with both of theirs. Behind them, the Citadel's tower goes very, very quiet.",
  ],
  citadel: [
    "The Citadel's lights burn Cooperative gold from basement to spire.",
    "Ten thousand agents hum in formation — specced, gated, evaluated, and ESCALATING WHEN UNSURE.",
    "On the core's first terminal, a single file glows: orchestrator-core.md. Author: you.",
  ],
};

/** One ending per act — fired when every district of that act is cleared. */
export const ENDING_TITLES: Record<number, string> = {
  1: "★ MOVE-OUT DAY ★",
  2: "★ THE PROMOTION ★",
  3: "★ THE MARKETPLACE, SAVED ★",
};

export const ENDINGS: Record<number, string[]> = {
  1: [
    "Three fragments click together into one letter:",
    "\"We need someone who can't lose work, who locks the doors without locking out the team,",
    ' and who wields AI instead of worshipping it. Start Monday. — DevTown Cooperative"',
    "…",
    "The moving boxes finally earn their tape. Your parents pretend they aren't tearing up. They are.",
    "The Syndicate will try again someday. But the marketplace has something it didn't have before:",
    "a developer with judgment. (That's you. Congratulations.)",
    "Mona's review gig went full-time. Dex enrolled at the guild — bottom rung, by hand, by choice.",
    "Roy hired help. Human help. There's a 'now hiring' sign where the vending drone used to park.",
    "★ END OF ACT I — thanks for playing. The Cooperative opens Monday… ★",
  ],
  2: [
    "The Cooperative calls a floor meeting. Someone put your name on a cake. It's misspelled. It's perfect.",
    '"In one season: the Foundry ships labeled, gated, and green. The Spire\'s ledgers BALANCE."',
    '"The board vote was unanimous: DevTown Cooperative\'s new Director of Engineering Practice."',
    "…",
    "Dex transfers in from the Syndicate — bottom rung, by hand, by choice — and nobody makes it weird.",
    "Mona runs the review guild now. Pip has exactly the right badge. Sal took a day off. One. He loved it.",
    "On the horizon, the Nullware Citadel goes dark floor by floor, like something inside is… listening.",
    "★ END OF ACT II — the Syndicate knows your name now. ★",
  ],
  3: [
    "The marketplace square, one year to the day since you read a note on your childhood bed.",
    "Stalls as far as the eye can see — human-run, agent-assisted, every automation wearing a card with a NAME on it.",
    "The Orchestrator conducts the rebuild from a kiosk, escalating to humans so often it's become a local joke. It loves the joke.",
    "Mona teaches review. Dex teaches recovery. Pip governs access. Sal ships. Roy finally took that fishing trip.",
    "And on the Cooperative's wall, under your three reference letters, your brass gear and your steel rook, a new plaque:",
    '"JUDGMENT, SCALED — not replaced."',
    "…",
    "The Syndicate is gone. The marketplace is loud, human, and a little chaotic. It's perfect.",
    "★ THE END — thanks for playing Push to Start. (Every district stays open — the town is yours.) ★",
  ],
};

/** Shown once when the first district of a new act opens. */
export const ACT_INTROS: Record<number, string[]> = {
  2: [
    "MONDAY. Your badge photo is terrible. It's perfect.",
    "The Cooperative's work orders are real now: ship software, govern the org.",
    "Act II — you have the job. Time to do the job.",
  ],
  3: [
    "The Syndicate's tower looms at the edge of town — the Nullware Citadel.",
    "The Cooperative's plan is audacious: don't destroy the machine. Rehabilitate it.",
    "Act III — train your own lawful agents. Then walk in the front door.",
  ],
};

export const HOW_TO_PLAY: string[] = [
  "MOVE  WASD or arrow keys (hold two for diagonals)",
  "USE   E — doors, signs, people · MAP  M — travel anywhere you've been",
  "FIGHT  walk into a Syndicate agent — or let a wandering bot catch you — and the terminal opens. Type real commands.",
  "DAMAGE  outside: district hazards (slag, residue, live wires…) cost −1 ♥ to stand on. In fights: every 3rd failed command, the enemy strikes for −1 ♥.",
  "BOTS  wandering bots pick quick skirmish fights. Win and they power down for the visit; flee and they let you disengage.",
  "HINTS  'hint' in any fight is free — and a skill you've never used comes with its walkthrough open (look for ✎).",
  "LOSING a fight just restarts it, fresh hearts, no XP lost. Losing is a lesson.",
  "COINS  each coin exists once — no respawn farming. Spend wisely at the merchant stand.",
  "ACTS  clear the first three districts to land the job — then the Foundry, the Spire, and Act III open.",
  "AGENTS  forge 2 macros to unlock the AGENT FORGE: author agent cards (real .github/agents format), deploy one as a town companion.",
  "AI  the Commons, Academy and Citadel converse with a REAL Copilot (run the Play-with-AI companion); everything else is fully offline.",
];
