import { describe, expect, it } from "vitest";
import { GitVM } from "../src/engine/gitvm";
import { createEnv, runShell, type ShellEnv } from "../src/engine/shell";

function fresh(): ShellEnv {
  const env = createEnv();
  env.git = new GitVM();
  return env;
}

const run = (env: ShellEnv, cmd: string) => runShell(env, cmd);
const text = (lines: { text: string }[]) => lines.map((l) => l.text).join("\n");
const hasErr = (lines: { kind: string }[]) =>
  lines.some((l) => l.kind === "err");

describe("GitVM basics", () => {
  it("requires init before anything else", () => {
    const env = fresh();
    expect(hasErr(run(env, "git status"))).toBe(true);
    expect(text(run(env, "git init"))).toContain(
      "Initialized empty Git repository",
    );
    expect(hasErr(run(env, "git status"))).toBe(false);
  });

  it("walks the add/commit cycle with real status output", () => {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "# My Project" > README.md');
    let st = text(run(env, "git status"));
    expect(st).toContain("Untracked files");
    expect(st).toContain("README.md");
    run(env, "git add README.md");
    st = text(run(env, "git status"));
    expect(st).toContain("Changes to be committed");
    const c = text(run(env, 'git commit -m "first commit"'));
    expect(c).toContain("(root-commit");
    expect(c).toContain("first commit");
    st = text(run(env, "git status"));
    expect(st).toContain("working tree clean");
  });

  it("commit without -m and without staged changes both error helpfully", () => {
    const env = fresh();
    run(env, "git init");
    expect(hasErr(run(env, "git commit"))).toBe(true);
    expect(hasErr(run(env, 'git commit -m "nothing"'))).toBe(true);
  });

  it("restore --staged unstages; restore discards working changes", () => {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "v1" > a.txt');
    run(env, "git add a.txt");
    run(env, 'git commit -m "v1"');
    run(env, 'echo "v2" > a.txt');
    run(env, "git add a.txt");
    run(env, "git restore --staged a.txt");
    expect(text(run(env, "git status"))).toContain("not staged");
    run(env, "git restore a.txt");
    expect(env.fs["a.txt"]).toBe("v1");
  });

  it("log --oneline shows newest first with decorations", () => {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "a" > a.txt');
    run(env, "git add .");
    run(env, 'git commit -m "one"');
    run(env, 'echo "b" > b.txt');
    run(env, "git add .");
    run(env, 'git commit -m "two"');
    const log = run(env, "git log --oneline");
    expect(log[0].text).toContain("two");
    expect(log[0].text).toContain("HEAD -> main");
    expect(log[1].text).toContain("one");
  });
});

describe("GitVM branching & merging", () => {
  function seeded(): ShellEnv {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "base" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "base"');
    return env;
  }

  it("switch -c creates and moves; branch lists with *", () => {
    const env = seeded();
    expect(text(run(env, "git switch -c feature"))).toContain(
      "Switched to a new branch 'feature'",
    );
    expect(text(run(env, "git branch"))).toContain("* feature");
  });

  it("switching updates the working tree and blocks on uncommitted changes", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "feature work" > app.txt');
    expect(hasErr(run(env, "git switch main"))).toBe(true); // dirty
    run(env, "git add .");
    run(env, 'git commit -m "feature work"');
    run(env, "git switch main");
    expect(env.fs["app.txt"]).toBe("base");
  });

  it("fast-forward merge moves the pointer and says so", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "more" > extra.txt');
    run(env, "git add .");
    run(env, 'git commit -m "extra"');
    run(env, "git switch main");
    expect(text(run(env, "git merge feature"))).toContain("Fast-forward");
    expect(env.fs["extra.txt"]).toBe("more");
  });

  it("divergent compatible changes auto-merge with a merge commit", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "f" > f.txt');
    run(env, "git add .");
    run(env, 'git commit -m "f"');
    run(env, "git switch main");
    run(env, 'echo "m" > m.txt');
    run(env, "git add .");
    run(env, 'git commit -m "m"');
    const res = text(run(env, "git merge feature"));
    expect(res).toContain("Merge");
    expect(env.fs["f.txt"]).toBe("f");
    expect(env.fs["m.txt"]).toBe("m");
  });

  it("conflicting changes produce markers, block commit, resolve via edit+add+commit", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "feature version" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "feature edit"');
    run(env, "git switch main");
    run(env, 'echo "main version" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "main edit"');
    const res = text(run(env, "git merge feature"));
    expect(res).toContain("CONFLICT (content)");
    expect(env.fs["app.txt"]).toContain("<<<<<<< HEAD");
    expect(env.fs["app.txt"]).toContain(">>>>>>> feature");
    // can't commit yet
    expect(hasErr(run(env, 'git commit -m "oops"'))).toBe(true);
    // can't add with markers still present
    expect(hasErr(run(env, "git add app.txt"))).toBe(true);
    // resolve
    run(env, 'echo "merged version" > app.txt');
    expect(hasErr(run(env, "git add app.txt"))).toBe(false);
    const c = text(run(env, 'git commit -m "merge resolved"'));
    expect(c).toContain("merge resolved");
    const vm = env.git!;
    const head = vm.headCommit()!;
    expect(head.parents.length).toBe(2); // true merge commit
    expect(text(run(env, "git status"))).toContain("working tree clean");
  });

  it("checkout --theirs resolves with the incoming side", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "theirs" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "t"');
    run(env, "git switch main");
    run(env, 'echo "ours" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "o"');
    run(env, "git merge feature");
    run(env, "git checkout --theirs -- app.txt");
    expect(env.fs["app.txt"]).toBe("theirs");
    run(env, "git add app.txt");
    expect(hasErr(run(env, 'git commit -m "took theirs"'))).toBe(false);
  });

  it("merge --abort restores the pre-merge state", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "x" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "x"');
    run(env, "git switch main");
    run(env, 'echo "y" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "y"');
    run(env, "git merge feature");
    run(env, "git merge --abort");
    expect(env.fs["app.txt"]).toBe("y");
    expect(hasErr(run(env, "git switch feature"))).toBe(false);
  });
});

describe("GitVM remotes", () => {
  it("push needs a remote, then -u, then succeeds; pull fast-forwards teammate work", () => {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "hi" > a.txt');
    run(env, "git add .");
    run(env, 'git commit -m "start"');
    expect(hasErr(run(env, "git push"))).toBe(true); // no remote
    run(env, "git remote add origin github.local:dev/project.git");
    expect(hasErr(run(env, "git push"))).toBe(true); // no upstream
    const p = text(run(env, "git push -u origin main"));
    expect(p).toContain("[new branch]");
    expect(p).toContain("track");
    // teammate pushes; our push is now rejected until pull
    env.git!.teammatePush("main", "teammate work", { "team.txt": "hello" });
    run(env, 'echo "mine" > b.txt');
    run(env, "git add .");
    run(env, 'git commit -m "mine"');
    const rejected = run(env, "git push");
    expect(text(rejected)).toContain("rejected");
    const pull = text(run(env, "git pull"));
    expect(pull).toContain("Merge");
    expect(env.fs["team.txt"]).toBe("hello");
    expect(hasErr(run(env, "git push"))).toBe(false);
  });
});

describe("GitVM rebase & cherry-pick", () => {
  function seeded(): ShellEnv {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "base" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "base"');
    return env;
  }

  it("cherry-pick copies one commit onto the current branch", () => {
    const env = seeded();
    run(env, "git switch -c bugfix");
    run(env, 'echo "sanitized" > security.txt');
    run(env, "git add .");
    run(env, 'git commit -m "hotfix: sanitize input"');
    const pickId = env.git!.branches["bugfix"];
    run(env, "git switch main");
    const res = text(run(env, `git cherry-pick ${pickId}`));
    expect(res).toContain("hotfix: sanitize input");
    expect(env.fs["security.txt"]).toBe("sanitized");
    // the original commit still exists on bugfix, untouched
    expect(env.git!.branches["bugfix"]).toBe(pickId);
    expect(hasErr(run(env, `git cherry-pick ${pickId}`))).toBe(true); // already applied
  });

  it("rebase replays branch commits onto the target, straightening history", () => {
    const env = seeded();
    run(env, "git switch -c feature");
    run(env, 'echo "f1" > f1.txt');
    run(env, "git add .");
    run(env, 'git commit -m "feature one"');
    run(env, 'echo "f2" > f2.txt');
    run(env, "git add .");
    run(env, 'git commit -m "feature two"');
    run(env, "git switch main");
    run(env, 'echo "m" > m.txt');
    run(env, "git add .");
    run(env, 'git commit -m "main work"');
    run(env, "git switch feature");
    const res = text(run(env, "git rebase main"));
    expect(res).toContain("Applying: feature one");
    expect(res).toContain("Applying: feature two");
    expect(res).toContain("Successfully rebased");
    const vm = env.git!;
    expect(vm.isAncestor(vm.branches["main"], vm.branches["feature"])).toBe(true);
    expect(env.fs["m.txt"]).toBe("m"); // main's work present
    expect(env.fs["f2.txt"]).toBe("f2"); // ours replayed on top
    // and main can now fast-forward
    run(env, "git switch main");
    expect(text(run(env, "git merge feature"))).toContain("Fast-forward");
  });
});

describe("GitVM working-tree hygiene", () => {
  it("switching away removes files tracked only on the departed branch", () => {
    const env = fresh();
    run(env, "git init");
    run(env, 'echo "base" > app.txt');
    run(env, "git add .");
    run(env, 'git commit -m "base"');
    run(env, "git switch -c side");
    run(env, 'echo "secret" > side-only.txt');
    run(env, "git add .");
    run(env, 'git commit -m "side work"');
    run(env, "git switch main");
    // the regression: side-only.txt used to survive as an untracked stray
    expect(env.fs["side-only.txt"]).toBeUndefined();
    expect(env.fs["app.txt"]).toBe("base");
    run(env, "git switch side");
    expect(env.fs["side-only.txt"]).toBe("secret");
  });
});
