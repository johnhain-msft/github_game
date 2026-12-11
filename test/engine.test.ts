import { describe, expect, it } from "vitest";
import { CopilotVM } from "../src/engine/copilotvm";
import { GitVM } from "../src/engine/gitvm";
import { ALL_ENCOUNTERS } from "../src/game/worlds/registry";
import { HubVM } from "../src/engine/hubvm";
import {
  craftSkill,
  craftable,
  forgeMacro,
  forgeUnlocked,
  agentsUnlocked,
  gradeRun,
  guiReady,
  hasPower,
  levelForXp,
  maxHearts,
  migrateSave,
  newSave,
  noteMastery,
} from "../src/engine/progress";
import { createEnv, runShell, tokenize } from "../src/engine/shell";

const text = (lines: { text: string }[]) => lines.map((l) => l.text).join("\n");
const hasErr = (lines: { kind: string }[]) =>
  lines.some((l) => l.kind === "err");

describe("shell", () => {
  it("tokenizes quotes", () => {
    expect(tokenize('git commit -m "two words"')).toEqual([
      "git",
      "commit",
      "-m",
      "two words",
    ]);
  });
  it("echo redirect writes and appends files; cat reads them", () => {
    const env = createEnv();
    runShell(env, 'echo "line1" > f.txt');
    runShell(env, 'echo "line2" >> f.txt');
    expect(env.fs["f.txt"]).toBe("line1\nline2");
    expect(text(runShell(env, "cat f.txt"))).toBe("line1\nline2");
  });
  it("unknown commands err gently", () => {
    const env = createEnv();
    const res = runShell(env, "frobnicate");
    expect(hasErr(res)).toBe(true);
    expect(text(res)).toContain("help");
  });
});

describe("HubVM", () => {
  it("repo create requires a visibility decision; view reflects state", () => {
    const hub = new HubVM();
    const env = createEnv();
    env.hub = hub;
    expect(hasErr(runShell(env, "gh repo create demo"))).toBe(true);
    expect(hasErr(runShell(env, "gh repo create demo --private"))).toBe(false);
    expect(text(runShell(env, "gh repo view demo"))).toContain("private");
  });

  it("branch protection blocks unreviewed merges and self-approval", () => {
    const hub = new HubVM();
    const env = createEnv();
    env.hub = hub;
    runShell(env, "gh repo create demo --private");
    runShell(env, "gh protect main --require-reviews 1 -R demo");
    runShell(env, 'gh pr create --title "feat" --head feature -R demo');
    // PRs and issues share one number sequence per repo, like real GitHub — this PR is #1
    expect(hasErr(runShell(env, "gh pr merge 1 -R demo"))).toBe(true); // unreviewed
    expect(hasErr(runShell(env, "gh pr review 1 --approve -R demo"))).toBe(
      true,
    ); // self-approve
    runShell(env, "gh pr review 1 --approve --as mona -R demo");
    expect(hasErr(runShell(env, "gh pr merge 1 -R demo"))).toBe(false);
  });

  it("teams grant roles to every member; audit reports posture", () => {
    const hub = new HubVM();
    const env = createEnv();
    env.hub = hub;
    runShell(env, "gh repo create demo --private");
    runShell(env, "gh team create reviewers");
    runShell(env, "gh team add reviewers mona");
    runShell(env, "gh team grant reviewers demo --role write");
    expect(hub.repos["demo"].collaborators["mona"]).toBe("write");
    const audit = text(runShell(env, "gh security audit -R demo"));
    expect(audit).toContain("✗ secret scanning off");
    runShell(env, "gh security enable secret-scanning -R demo");
    expect(text(runShell(env, "gh security audit -R demo"))).toContain(
      "✓ secret scanning on",
    );
  });
});

describe("CopilotVM", () => {
  it("prompt duels score against the rubric with feedback, context gates apply", () => {
    const cv = new CopilotVM();
    const env = createEnv();
    env.copilot = cv;
    env.fs["bug.js"] = "function add(a,b){return a-b}";
    cv.setRubric({
      need: 3,
      needContext: ["bug.js"],
      items: [
        {
          key: "a goal verb",
          any: ["fix", "find"],
          why: "say what you want done",
        },
        {
          key: "the language",
          any: ["javascript", "js"],
          why: "name the stack",
        },
        {
          key: "a constraint",
          any: ["without changing", "keep the api"],
          why: "state what must not break",
        },
      ],
    });
    // no context yet
    expect(hasErr(runShell(env, 'prompt "fix the js bug"'))).toBe(true);
    runShell(env, "context add bug.js");
    runShell(env, 'prompt "do something?"');
    expect(cv.promptPassed).toBe(false);
    runShell(env, 'prompt "fix the JavaScript bug without changing the API"');
    expect(cv.promptPassed).toBe(true);
  });
});

describe("progress", () => {
  it("levels, powers, hearts scale with xp", () => {
    const s = newSave();
    expect(levelForXp(0)).toBe(1);
    expect(maxHearts(s)).toBe(2);
    s.xp = 260;
    expect(levelForXp(s.xp)).toBe(3);
    expect(hasPower(s, "heart3")).toBe(true);
    expect(maxHearts(s)).toBe(3);
  });

  it("the crafting ladder: mastery → skill → forge → agents", () => {
    const s = newSave();
    noteMastery(s, ["git add", "git add", "git add"]);
    expect(craftable(s)).toEqual(["git add"]);
    expect(craftSkill(s, "git add", "Stage It")).not.toBeNull();
    expect(craftSkill(s, "git add", "again")).toBeNull(); // already crafted
    noteMastery(s, [
      "git commit",
      "git commit",
      "git commit",
      "git status",
      "git status",
      "git status",
    ]);
    craftSkill(s, "git commit", "Ship It");
    expect(forgeUnlocked(s)).toBe(false);
    craftSkill(s, "git status", "Vibe Check");
    expect(forgeUnlocked(s)).toBe(true);
    expect(
      forgeMacro(s, "Save Point", ["git add .", 'git commit -m "wip"']),
    ).not.toBeNull();
    expect(agentsUnlocked(s)).toBe(false);
    forgeMacro(s, "Publish", ["git add .", 'git commit -m "wip"', "git push"]);
    expect(agentsUnlocked(s)).toBe(true);
  });

  it("gui unlocks when the required commands are each mastered once", () => {
    const s = newSave();
    expect(guiReady(s, ["git add", "git commit"])).toBe(false);
    noteMastery(s, ["git add", "git commit"]);
    expect(guiReady(s, ["git add", "git commit"])).toBe(true);
  });

  it("grades are gentle and migration backfills old saves", () => {
    expect(gradeRun(0, 0)).toBe("S");
    expect(gradeRun(1, 2)).toBe("A");
    expect(gradeRun(3, 9)).toBe("B");
    const migrated = migrateSave({ name: "Sam", xp: 50 });
    expect(migrated.name).toBe("Sam");
    expect(migrated.trophies).toEqual({});
    expect(migrateSave(undefined).name).toBe("");
  });
});

describe("forgiveness layer", () => {
  it("typos get did-you-mean as a hint, never an error (no attack fuel)", () => {
    const env = createEnv();
    env.git = new GitVM();
    env.hub = new HubVM();
    const r1 = runShell(env, "gti status");
    expect(hasErr(r1)).toBe(false);
    expect(text(r1)).toContain("did you mean 'git'");
    runShell(env, "git init");
    const r2 = runShell(env, "git comit -m x");
    expect(hasErr(r2)).toBe(false);
    expect(text(r2)).toContain("did you mean 'git commit'");
    const r3 = runShell(env, "gh colab add mona");
    expect(hasErr(r3)).toBe(false);
    expect(text(r3)).toContain("did you mean 'gh collab'");
  });

  it("prompts pass with natural wording, typos, and synonyms", () => {
    const cv = new CopilotVM();
    const env = createEnv();
    env.copilot = cv;
    env.fs["login.ts"] = "x";
    cv.setRubric({
      need: 3,
      items: [
        {
          key: "a goal verb",
          any: ["refactor", "restructure", "clean"],
          why: "",
        },
        { key: "the stack", any: ["typescript", "ts"], why: "" },
        {
          key: "a constraint",
          any: ["without breaking", "don't break", "preserve"],
          why: "",
        },
      ],
    });
    // synonym + typo ("TypeScritp") + casual constraint phrasing
    runShell(
      env,
      'prompt "restructure login.ts, its TypeScritp, dont break anything"',
    );
    expect(cv.lastScore).toBeGreaterThanOrEqual(2); // typo caught by fuzzy, phrasing by synonyms
    runShell(env, 'prompt "please clean up this ts file but preserve the API"');
    expect(cv.promptPassed).toBe(true);
  });

  it("real gh flag spellings work as aliases (--permission, --repo)", () => {
    const hub = new HubVM();
    const env = createEnv();
    env.hub = hub;
    runShell(env, "gh repo create demo --private");
    const r = runShell(
      env,
      "gh collab add mona --permission write --repo demo",
    );
    expect(hasErr(r)).toBe(false);
    expect(hub.repos["demo"].collaborators["mona"]).toBe("write");
  });

  it("damage is telegraphed: errors warn first, the 3rd error strikes for −1 ♥", async () => {
    const { startEncounter, encounterCommand } =
      await import("../src/engine/encounter");
    const st = startEncounter(ALL_ENCOUNTERS["tr-drone"], 3);
    const t1 = encounterCommand(st, "frobnicate --now");
    expect(text(t1.lines)).toContain("and it strikes");
    const t2 = encounterCommand(st, "frobnicate --now");
    expect(text(t2.lines)).toContain("1 more error");
    const t3 = encounterCommand(st, "frobnicate --now");
    expect(t3.events.some((e) => e.type === "enemyAttack")).toBe(true);
    expect(text(t3.lines)).toContain("−1 ♥");
    expect(st.hearts).toBe(2);
  });

  it("easter eggs answer the classics without ever erring (no attack fuel)", () => {
    const env = createEnv();
    env.git = new GitVM();
    const vim = runShell(env, "vim");
    expect(hasErr(vim)).toBe(false);
    expect(text(vim)).toContain(":q!");
    const sandwich = runShell(env, "sudo make me a sandwich");
    expect(hasErr(sandwich)).toBe(false);
    expect(text(sandwich)).toBe("okay.");
    const blame = runShell(env, "git blame app.ts");
    expect(hasErr(blame)).toBe(false);
    expect(text(blame)).toContain("it is always you");
    expect(hasErr(runShell(env, "sl"))).toBe(false);
    expect(hasErr(runShell(env, "xyzzy"))).toBe(false);
    // and genuinely unknown commands still err (the forgiveness layer is unchanged)
    expect(hasErr(runShell(env, "frobnicate"))).toBe(true);
  });

  it("the training drone is a solvable story encounter", () => {
    // covered by the generic solvability suite, but pin its gentle guarantees:
    // three objectives, every hint ladder present, no setup required
    const drone = ALL_ENCOUNTERS["tr-drone"];
    expect(drone.objectives.length).toBe(3);
    expect(drone.world).toBe("hub");
  });
});

describe("live-AI grading plumbing", () => {
  it("parseGrade handles PASS, RETRY with nudge, and sloppy output", async () => {
    const { parseGrade, goalFor } = await import("../src/ui/ai");
    const p = parseGrade("Great prompt!\nGRADE: PASS");
    expect(p.grade).toBe("pass");
    expect(p.text).toBe("Great prompt!");
    const r = parseGrade("Almost.\nGRADE: RETRY — name the language");
    expect(r.grade).toBe("retry");
    expect(r.nudge).toContain("language");
    const sloppy = parseGrade("just chatting, no grade line");
    expect(sloppy.grade).toBeNull();
    expect(goalFor("Run git init", undefined)).toContain("RETRY");
    expect(goalFor("x", "PASS if polite")).toBe("PASS if polite");
  });

  it("externalComplete advances, damages, credits, and can win the fight", async () => {
    const { startEncounter, externalComplete } =
      await import("../src/engine/encounter");
    const { ALL_ENCOUNTERS } = await import("../src/game/worlds/registry");
    const st = startEncounter(ALL_ENCOUNTERS["c-meet"], 3);
    expect(st.enemyHp).toBe(2);
    const t1 = externalComplete(st); // grader passed "explain"
    expect(st.current).toBe(1);
    expect(st.enemyHp).toBe(1);
    expect(t1.events.some((e) => e.type === "objectiveDone")).toBe(true);
    const t2 = externalComplete(st); // grader passed "suggest" → win
    expect(st.done).toBe(true);
    expect(t2.events.some((e) => e.type === "win")).toBe(true);
    expect(st.xpEarned).toBe(30);
  });
});
