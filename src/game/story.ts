/** Narrative beats. All copy is gender-neutral; the player is addressed by chosen name or "you". */

export const INTRO: string[] = [
  "DEVTOWN — SOMEDAY SOON.",
  "You graduated three months ago. Your diploma hangs over a bed you've had since middle school.",
  "Every junior role in town is 'paused'. The Nullware Syndicate — a cartel of rogue AIs —",
  "floods the marketplace with broken automation and calls it progress.",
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
};

export const ENDING: string[] = [
  "Three fragments click together into one letter:",
  "\"We need someone who can't lose work, who locks the doors without locking out the team,",
  ' and who wields AI instead of worshipping it. Start Monday. — DevTown Cooperative"',
  "…",
  "The moving boxes finally earn their tape. Your parents pretend they aren't tearing up. They are.",
  "The Syndicate will try again someday. But the marketplace has something it didn't have before:",
  "a developer with judgment. (That's you. Congratulations.)",
  "★ THE END — thanks for playing. New districts are under construction… ★",
];

export const ACTIONS_LOCKED: string[] = [
  "ACTIONS FOUNDRY — sealed behind blast doors.",
  "A sign rattles in the wind: 'OPENING SOON: pipelines, workflows, runners.'",
  "(This district ships in a future update.)",
];

export const HOW_TO_PLAY: string[] = [
  "MOVE  A/D or ←/→ · JUMP  W, ↑ or SPACE · DROP  S/↓ on thin platforms",
  "USE   E — doors, signs, people · MAP  M — travel anywhere you've been",
  "FIGHT  walk into a Syndicate agent and the terminal opens. Type real commands.",
  "HINTS  'hint' in any fight is free. Errors embolden the enemy; hearts refill between fights.",
  "LOSING a fight just restarts it, fresh hearts, no XP lost. Losing is a lesson.",
];
