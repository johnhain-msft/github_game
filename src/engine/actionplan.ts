/**
 * Governance Action Plan exporter — turns a cleared lab's trophy (grade,
 * lessons practiced, full command replay) into a customer-ready markdown
 * plan: decisions practiced, sandbox-verified commands with engagement
 * placeholders applied, a before/after verification checklist, and an
 * ownership block. Blueprint, not deployment: the export recommends; only
 * a named owner authorizes.
 */

import type { TrophyData } from "./progress";

/** swap sandbox fixtures for engagement placeholders */
export function toPlaceholders(line: string): string {
  return line
    .replace(/-R\s+\S+/g, "-R YOUR-REPO")
    .replace(/\bcoop\b/g, "YOUR-ORG");
}

export function actionPlan(t: TrophyData): string {
  const commands = [
    ...new Set(
      t.transcript
        .filter((l) => l.startsWith("$ "))
        .map((l) => toPlaceholders(l.slice(2))),
    ),
  ];
  return [
    `# Governance Action Plan — ${t.levelName}`,
    "",
    `Generated from a cleared Governance Gauntlet lab (${t.world} district, grade ${t.grade}, ${t.dateISO.slice(0, 10)}).`,
    "",
    "> **Blueprint, not deployment.** Everything below was verified in a synthetic",
    "> sandbox. Nothing is authorized until the accountable owner signs off and the",
    "> change runs through your normal change control.",
    "",
    "## Decisions practiced",
    "",
    ...(t.lessons.length
      ? t.lessons.map((l) => `- ${l}`)
      : ["- (see the command record below)"]),
    "",
    "## Sandbox-verified commands (placeholders applied)",
    "",
    "```sh",
    ...commands,
    "```",
    "",
    "## Verification checklist (before / after)",
    "",
    "- [ ] Capture the BEFORE state (API snapshot) in a sandbox org",
    "- [ ] Apply the change with the commands above, adapted to YOUR-ORG",
    "- [ ] Capture the AFTER state and diff it against the snapshot",
    "- [ ] Exercise the control (test push / PR / seat request) and keep the evidence",
    "- [ ] Record anything an API cannot prove in the Owner Attestation Ledger",
    "",
    "## Ownership",
    "",
    "| field | value |",
    "| ----------------- | --------------- |",
    "| Accountable owner | _______________ |",
    "| Next step         | _______________ |",
    "| Review date       | _______________ |",
    "",
  ].join("\n");
}
