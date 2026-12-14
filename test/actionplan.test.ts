import { describe, expect, it } from "vitest";
import { actionPlan, toPlaceholders } from "../src/engine/actionplan";
import type { TrophyData } from "../src/engine/progress";

const trophy: TrophyData = {
  levelId: "f5",
  world: "foundry",
  levelName: "The Gatehouse",
  grade: "S",
  timeMs: 61000,
  heartsLost: 0,
  hintsUsed: 0,
  transcript: [
    "$ gh ruleset create main --require-reviews 1 -R dockyard",
    "✓ Ruleset on dockyard:main — 1 review(s)",
    '$ gh ruleset bypass main release-bot --reason "hotfix window" --until 7 -R dockyard',
  ],
  lessons: ["gh ruleset create", "gh ruleset bypass"],
  dateISO: "2026-12-14T12:00:00.000Z",
};

describe("governance action plan export", () => {
  it("applies engagement placeholders", () => {
    expect(toPlaceholders("gh seats assign mona -R dockyard")).toContain(
      "-R YOUR-REPO",
    );
    expect(toPlaceholders("gh api /orgs/coop/rulesets")).toContain("YOUR-ORG");
  });

  it("renders a blueprint-marked plan: commands, checklist, ownership", () => {
    const md = actionPlan(trophy);
    expect(md).toContain("# Governance Action Plan — The Gatehouse");
    expect(md).toContain("Blueprint, not deployment");
    expect(md).toContain("-R YOUR-REPO");
    expect(md).not.toContain("dockyard");
    expect(md).toContain("- [ ] Capture the BEFORE state");
    expect(md).toContain("Accountable owner");
  });

  it("exports commands only — output lines stay in the game", () => {
    expect(actionPlan(trophy)).not.toContain("✓ Ruleset");
  });
});
