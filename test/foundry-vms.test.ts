/**
 * Foundry VM surface: gitvm-ext (clone/config/tags/bisect/rebase -i/scrub),
 * ActionsVM (workflows, run logs, diagnose, environments, IssueOps, releases,
 * pages), and hubvm-ext (rulesets + CODEOWNERS gate, pr diff/suggest,
 * issue comments). Everything here is what the Foundry's lessons stand on.
 */

import { describe, expect, it } from "vitest";
import { createVMs, type VMs } from "../src/engine/encounter";
import { installCloneSource } from "../src/engine/gitvm-ext";
import { runShell } from "../src/engine/shell";

function vms(): VMs {
  const v = createVMs();
  v.env.git = v.git;
  v.env.hub = v.hub;
  v.env.copilot = v.copilot;
  v.env.actions = v.actions;
  return v;
}

function sh(v: VMs, ...cmds: string[]): string {
  let text = "";
  for (const c of cmds)
    text +=
      runShell(v.env, c)
        .map((l) => l.text)
        .join("\n") + "\n";
  return text;
}

function seedRepo(v: VMs, commits: Array<[string, string, string]>): void {
  sh(v, "git init");
  for (const [file, content, msg] of commits)
    sh(v, `echo "${content}" > ${file}`, "git add .", `git commit -m "${msg}"`);
}

describe("gitvm-ext: clone + config", () => {
  it("clones the installed source, sets upstream, writes the tree", () => {
    const v = vms();
    installCloneSource(v.git, "github.local:coop/dockyard.git", [
      { msg: "scaffold the dockyard", files: { "README.md": "# dockyard" } },
      { msg: "add manifest", files: { "manifest.txt": "3 crates" } },
    ]);
    expect(sh(v, "git clone github.local:wrong/url.git")).toContain(
      "not found",
    );
    const outText = sh(v, "git clone github.local:coop/dockyard.git");
    expect(outText).toContain("Receiving objects");
    expect(v.git.initialized).toBe(true);
    expect(v.git.upstream.main).toBe(true);
    expect(v.env.fs["manifest.txt"]).toBe("3 crates");
    expect(sh(v, "git log --oneline")).toContain("add manifest");
  });

  it("stores identity config and lists it", () => {
    const v = vms();
    sh(
      v,
      'git config user.name "Dev Jones"',
      "git config user.email dev@coop.town",
    );
    expect(v.git.config["user.name"]).toBe("Dev Jones");
    expect(sh(v, "git config --list")).toContain("user.email=dev@coop.town");
  });
});

describe("gitvm-ext: tags", () => {
  it("lightweight vs annotated, listing, push --tags", () => {
    const v = vms();
    seedRepo(v, [["a.txt", "a", "first"]]);
    expect(sh(v, "git tag v0.9")).toContain("lightweight");
    expect(sh(v, 'git tag -a v1.0 -m "first stable"')).toContain("annotated");
    expect(sh(v, "git tag -a nameless")).toContain("needs its message");
    expect(sh(v, "git tag")).toMatch(/v0\.9[\s\S]*v1\.0/);
    expect(sh(v, "git push --tags")).toContain(
      "No configured push destination",
    );
    sh(v, "git remote add origin github.local:coop/dockyard.git");
    expect(sh(v, "git push --tags")).toContain("[new tag]");
    expect(v.git.remote?.tags?.["v1.0"]).toBeDefined();
  });
});

describe("gitvm-ext: bisect", () => {
  it("binary-searches a planted regression deterministically", () => {
    const v = vms();
    // 8 commits; the bug lands in commit 6
    seedRepo(v, [
      ["dock.js", "crates=3", "c1 good start"],
      ["a.txt", "a", "c2"],
      ["b.txt", "b", "c3"],
      ["c.txt", "c", "c4"],
      ["d.txt", "d", "c5"],
      ["dock.js", "crates=0 // BUG", "c6 refactor manifest"],
      ["e.txt", "e", "c7"],
      ["f.txt", "f", "c8 latest"],
    ]);
    sh(v, "git tag v1"); // tag HEAD? no — tag must be the known-good commit
    // retag: v1 should point at c1. Use bisect good with the c1 id via log instead.
    delete v.git.tags["v1"];
    const chain: string[] = [];
    let cur = v.git.headCommit();
    while (cur) {
      chain.unshift(cur.id);
      cur = cur.parents.length ? v.git.commits[cur.parents[0]] : null;
    }
    expect(chain).toHaveLength(8);
    expect(sh(v, "npm test")).toContain("FAIL");
    sh(v, "git bisect start");
    expect(v.git.bisect).not.toBeNull();
    sh(v, "git bisect bad");
    sh(v, `git bisect good ${chain[0]}`);
    // deterministic walk: mark current by testing it
    let guard = 0;
    while (!v.git.bisect!.found && guard++ < 6) {
      const failing = sh(v, "npm test").includes("FAIL");
      sh(v, failing ? "git bisect bad" : "git bisect good");
    }
    expect(v.git.bisect!.found).toBe(chain[5]); // c6 is the first bad commit
    expect(v.git.bisect!.steps).toBeLessThanOrEqual(5);
    expect(sh(v, "git bisect reset")).toContain("back to main");
    expect(v.git.bisect).toBeNull();
  });
});

describe("gitvm-ext: interactive rebase todo mode", () => {
  it("rewords and squashes, then continues into a clean history", () => {
    const v = vms();
    seedRepo(v, [
      ["base.txt", "base", "base commit"],
      ["feat.js", "v1", "wip"],
      ["feat.js", "v2", "fix typo"],
      ["sched.js", "s", "add scheduler"],
    ]);
    expect(sh(v, "git rebase -i HEAD~3")).toContain("REBASE TODO");
    expect(v.git.rebaseTodo?.picks).toHaveLength(3);
    // other git commands are blocked mid-todo
    expect(sh(v, "git status")).toContain("interactive rebase is in progress");
    sh(v, 'reword 1 "feat: dock scheduler core"');
    expect(sh(v, "squash 1")).toContain("cannot squash the first");
    sh(v, "squash 2");
    const done = sh(v, "git rebase --continue");
    expect(done).toContain("3 commit(s) became 2");
    expect(v.git.rebaseTodo).toBeNull();
    const log = sh(v, "git log --oneline");
    expect(log).toContain("feat: dock scheduler core");
    expect(log).not.toContain("fix typo");
    // squashed content survives
    expect(v.git.headTree()["feat.js"]).toBe("v2");
  });
});

describe("gitvm-ext: log --stat and scrub", () => {
  it("shows per-commit file sizes and scrubs a file from all history", () => {
    const v = vms();
    seedRepo(v, [
      ["ok.txt", "fine", "clean"],
      ["secrets.env", "TOKEN=hunter2-and-40mb-of-shame", "oops"],
    ]);
    const stat = sh(v, "git log --stat");
    expect(stat).toContain("secrets.env | 31 bytes");
    expect(sh(v, "git scrub secrets.env")).toContain(
      "scrubbed from every commit",
    );
    expect(
      Object.values(v.git.commits).every((c) => !c.tree["secrets.env"]),
    ).toBe(true);
    expect(sh(v, "git scrub secrets.env")).toContain("appears nowhere");
  });
});

describe("ActionsVM: workflows, logs, diagnose", () => {
  const CI = `name: ci\non: [push, workflow_dispatch]\njobs:\n  build:\n    steps:\n      - name: install\n      - run: npm instal --save-prod\n      - name: test\n      - run: npm test`;

  it("parses workflow files from the fake fs", () => {
    const v = vms();
    v.env.fs[".github/workflows/ci.yml"] = CI;
    const defs = v.actions.workflows(v.env);
    expect(defs).toHaveLength(1);
    expect(defs[0].name).toBe("ci");
    expect(defs[0].on).toContain("workflow_dispatch");
    expect(defs[0].steps.map((s) => s.name)).toEqual(["install", "test"]);
  });

  it("manual dispatch needs workflow_dispatch; failures carry readable logs", () => {
    const v = vms();
    v.env.fs[".github/workflows/nightly.yml"] =
      "name: nightly\non: [schedule]\njobs:\n  x:\n    steps:\n      - run: echo hi";
    expect(sh(v, "gh workflow run nightly")).toContain("no workflow_dispatch");
    v.env.fs[".github/workflows/ci.yml"] = CI;
    v.actions.breakOn("npm instal ", [
      "npm ERR! 404 'instal' is not a command — did you mean 'install'?",
    ]);
    expect(sh(v, "gh workflow run ci")).toContain("failure");
    const view = sh(v, "gh run view 1 --log-failed");
    expect(view).toContain("npm ERR! 404");
    expect(view).not.toContain("✓ test");
    expect(sh(v, "diagnose test")).toContain("isn't where it broke");
    expect(sh(v, "diagnose install")).toContain("correct");
    // fix the file, rerun green
    v.env.fs[".github/workflows/ci.yml"] = CI.replace(
      "npm instal --save-prod",
      "npm install",
    );
    expect(sh(v, "gh run rerun 1")).toContain("the fix holds");
  });

  it("environments + IssueOps: protected deploys wait for approval", () => {
    const v = vms();
    v.hub.mkRepo("dockyard");
    sh(v, "gh env create staging", "gh env protect staging --reviewers mona");
    sh(v, 'gh issue create --title "Deploy request" -R dockyard');
    const t = sh(v, 'gh issue comment 1 --body "/deploy staging" -R dockyard');
    expect(t).toContain("deploy bot");
    expect(v.actions.deployments[0].status).toBe("waiting");
    expect(sh(v, "gh run approve 1")).toContain("deployed to 'staging'");
    expect(v.actions.deployments[0].status).toBe("deployed");
    // unprotected environment deploys straight away
    sh(
      v,
      "gh env create scratch",
      'gh issue comment 1 --body "/deploy scratch" -R dockyard',
    );
    expect(v.actions.deployments[1].status).toBe("deployed");
  });

  it("releases require an existing git tag and notes; pages enables", () => {
    const v = vms();
    seedRepo(v, [["a.txt", "a", "first"]]);
    expect(sh(v, 'gh release create v1.0 --notes "x"')).toContain(
      "does not exist",
    );
    sh(v, 'git tag -a v1.0 -m "stable"');
    expect(sh(v, "gh release create v1.0")).toContain("notes are the point");
    expect(sh(v, 'gh release create v1.0 --notes "first stable"')).toContain(
      "published",
    );
    expect(sh(v, "gh release list")).toContain("v1.0");
    expect(sh(v, "gh pages enable --branch main")).toContain("Pages enabled");
    expect(v.actions.pages?.branch).toBe("main");
  });
});

describe("hubvm-ext: rulesets + CODEOWNERS gate", () => {
  it("blocks a merge without code-owner approval, then allows it", () => {
    const v = vms();
    const r = v.hub.mkRepo("dockyard");
    v.env.fs[".github/CODEOWNERS"] = "docs/ @mona\n";
    sh(
      v,
      "gh ruleset create main --require-reviews 1 --require-codeowners --block-force-push -R dockyard",
    );
    expect(r.rulesets).toHaveLength(1);
    r.prs.push({
      n: 1,
      title: "update docs",
      head: "docs-pass",
      base: "main",
      author: "pip",
      approvals: [],
      merged: false,
      closed: false,
      files: ["docs/guide.md"],
    });
    r.seq = 1;
    const blockedNoReview = sh(v, "gh pr merge 1 -R dockyard");
    expect(blockedNoReview).toContain("requires 1 approving review");
    sh(v, "gh pr review 1 --approve --as dex -R dockyard");
    const blockedNoOwner = sh(v, "gh pr merge 1 -R dockyard");
    expect(blockedNoOwner).toContain("code owner");
    sh(v, "gh pr review 1 --approve --as mona -R dockyard");
    expect(sh(v, "gh pr merge 1 -R dockyard")).toContain("Merged");
  });

  it("pr diff prints numbered lines and suggestions pin to them", () => {
    const v = vms();
    const r = v.hub.mkRepo("dockyard");
    r.prs.push({
      n: 1,
      title: "crane speedup",
      head: "crane",
      base: "main",
      author: "pip",
      approvals: [],
      merged: false,
      closed: false,
      diff: [
        "+ const speed = 99",
        "+ crane.lift()",
        "+ // TODO remove safety check",
      ],
    });
    r.seq = 1;
    expect(sh(v, "gh pr diff 1 -R dockyard")).toContain(
      "3 + // TODO remove safety check",
    );
    expect(sh(v, 'gh pr suggest 1 --line 9 --body "x" -R dockyard')).toContain(
      "outside",
    );
    expect(
      sh(
        v,
        'gh pr suggest 1 --line 3 --body "never ship a disabled safety check" -R dockyard',
      ),
    ).toContain("pinned to line 3");
    expect(r.prs[0].suggestions).toHaveLength(1);
  });

  it("template repos stamp their provenance", () => {
    const v = vms();
    expect(
      sh(v, "gh repo create site --private --template coop/starter"),
    ).toContain("from template coop/starter");
    expect(v.hub.repos.site.templateOf).toBe("coop/starter");
  });
});
