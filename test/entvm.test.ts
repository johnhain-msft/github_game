/**
 * EnterpriseVM — the Spire's lesson surface. Webhook delivery simulation,
 * audit-log search + the accuse verdict, the dormant-user lifecycle (its
 * guards ARE the curriculum), policies, seats, enterprise teams, marketplace
 * app hygiene, the gh api explorer, and the `sh` script runner.
 */

import { describe, expect, it } from "vitest";
import { createVMs, type VMs } from "../src/engine/encounter";
import { runShell } from "../src/engine/shell";

function vms(): VMs {
  const v = createVMs();
  v.env.git = v.git;
  v.env.hub = v.hub;
  v.env.copilot = v.copilot;
  v.env.actions = v.actions;
  v.env.ent = v.ent;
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

describe("webhooks (the Switchboard)", () => {
  it("delivery test fails on missing events / missing secret, then goes green", () => {
    const v = vms();
    v.ent.expectations.push({
      url: "https://deploy.coop",
      needsEvents: ["push", "workflow_run"],
      needsSecret: true,
    });
    sh(v, "gh webhook create site --url https://deploy.coop --events push");
    expect(sh(v, "gh webhook test 1")).toContain("never sent");
    sh(v, "gh webhook edit 1 --events push,workflow_run");
    expect(sh(v, "gh webhook test 1")).toContain("401");
    sh(v, "gh webhook edit 1 --secret s3cr3t");
    const green = sh(v, "gh webhook test 1");
    expect(green).toContain("all deliveries green");
    expect(v.ent.hookSatisfied("https://deploy.coop")).toBe(true);
    // a hook aimed at nothing 404s
    sh(v, "gh webhook create site --url https://nowhere.coop --events push");
    expect(sh(v, "gh webhook test 2")).toContain("404");
  });
});

describe("audit log (the Phantom Admin)", () => {
  it("filters stack and accuse demands the right verdict", () => {
    const v = vms();
    v.ent.log("pip", "repo.create", "coop/site", "2026-11-30T10:00");
    v.ent.log("vex-9", "org.add_admin", "vex-9", "2026-12-01T03:12");
    v.ent.log("mona", "repo.push", "coop/site", "2026-12-01T09:30");
    v.ent.culprit = "vex-9";
    expect(sh(v, "gh audit search action:org.add_admin")).toContain("vex-9");
    expect(sh(v, "gh audit search actor:mona")).not.toContain("vex-9");
    expect(
      sh(v, "gh audit search after:2026-12-01 before:2026-12-01T08:00"),
    ).toContain("org.add_admin");
    expect(sh(v, "accuse mona")).toContain("alibi");
    expect(sh(v, "accuse vex-9")).toContain("Access revoked");
  });
});

describe("dormant users (the Seat Eater)", () => {
  it("guards: never remove the active, the un-notified, or the replied", () => {
    const v = vms();
    v.ent.members = [
      { login: "mona", role: "member", lastActiveDays: 2 },
      { login: "old-gus", role: "member", lastActiveDays: 240 },
      { login: "sleepy-sue", role: "member", lastActiveDays: 120 },
    ];
    v.ent.seats.assigned = ["old-gus"];
    expect(sh(v, "gh dormant list")).toContain("old-gus");
    expect(sh(v, "gh dormant remove old-gus")).toContain("never notified");
    expect(sh(v, "gh dormant notify mona")).toContain("not dormant");
    sh(v, "gh dormant notify old-gus", "gh dormant notify sleepy-sue");
    // sue replies (a lesson's onDone would do this)
    v.ent.members.find((m) => m.login === "sleepy-sue")!.replied = true;
    expect(sh(v, "gh dormant remove sleepy-sue")).toContain("REPLIED");
    expect(sh(v, "gh dormant remove old-gus")).toContain("seat reclaimed");
    expect(v.ent.members.map((m) => m.login)).toEqual(["mona", "sleepy-sue"]);
    expect(v.ent.seats.assigned).toEqual([]);
  });
});

describe("policies, seats, enterprise teams", () => {
  it("policy set/list; seats respect membership and the cap", () => {
    const v = vms();
    v.ent.members = [
      { login: "mona", role: "member", lastActiveDays: 1 },
      { login: "pip", role: "member", lastActiveDays: 1 },
    ];
    v.ent.seats.total = 1;
    expect(sh(v, "gh policy set actions.allowed selected")).toContain(
      "policy actions.allowed = selected",
    );
    expect(sh(v, "gh policy list")).toContain("actions.allowed");
    expect(sh(v, "gh seats assign stranger")).toContain("not an org member");
    expect(sh(v, "gh seats assign mona")).toContain("seat assigned");
    expect(sh(v, "gh seats assign pip")).toContain("no seats left");
    sh(v, "gh seats revoke mona");
    expect(sh(v, "gh seats assign pip")).toContain("seat assigned");
  });

  it("enterprise teams span orgs and carry an org role", () => {
    const v = vms();
    expect(
      sh(v, "gh ent team create platform-admins --org-role owner"),
    ).toContain("spans every org");
    sh(v, "gh ent team add platform-admins mona");
    expect(sh(v, "gh ent team list")).toContain(
      "platform-admins\torg-role: owner\tmembers: mona",
    );
  });
});

describe("marketplace apps", () => {
  it("refuses unverified apps asking for admin:org", () => {
    const v = vms();
    v.ent.apps = {
      "shipit-pro": {
        name: "shipit-pro",
        scopes: ["repo:status"],
        verified: true,
        installed: false,
      },
      "totally-safe": {
        name: "totally-safe",
        scopes: ["admin:org"],
        verified: false,
        installed: false,
      },
    };
    expect(sh(v, "gh app install totally-safe")).toContain("refused");
    expect(sh(v, "gh app install shipit-pro")).toContain(
      "installed shipit-pro",
    );
    expect(sh(v, "gh app revoke shipit-pro")).toContain("tokens die");
  });
});

describe("gh api explorer + sh scripts", () => {
  it("REST and GraphQL answer from org state", () => {
    const v = vms();
    v.ent.members = [{ login: "mona", role: "owner", lastActiveDays: 1 }];
    expect(sh(v, "gh api /orgs/coop/members")).toContain('"login": "mona"');
    expect(
      sh(v, `gh api graphql -f query='{ organization { membersWithRole } }'`),
    ).toContain('"totalCount": 1');
    expect(sh(v, "gh api /nope")).toContain("404");
  });

  it("sh runs a script's lines through the real shell", () => {
    const v = vms();
    v.ent.members = [{ login: "mona", role: "owner", lastActiveDays: 1 }];
    sh(v, 'echo "# daily org check" > check.sh');
    sh(v, 'echo "gh api /orgs/coop/members" >> check.sh');
    sh(v, 'echo "gh seats list" >> check.sh');
    const outText = sh(v, "sh check.sh");
    expect(outText).toContain('"login": "mona"');
    expect(outText).toContain("Copilot seats:");
    expect(sh(v, "sh missing.sh")).toContain("No such file");
  });
});
