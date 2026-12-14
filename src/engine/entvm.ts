/**
 * EnterpriseVM — a simulated GitHub Enterprise Cloud honest enough to teach
 * with: org members & enterprise teams, dormant-user lifecycle, policies,
 * Copilot seats, a queryable audit log, repository webhooks with delivery
 * simulation, marketplace apps, and a `gh api` explorer (REST + GraphQL).
 * Where the sim simplifies, a dim "(sim)" line names the real path.
 */

import { L, type OutLine, type ShellEnv, err, out, stripQuotes } from "./shell";

export interface OrgMember {
  login: string;
  role: "member" | "owner";
  /** days since last activity — >90 is dormant */
  lastActiveDays: number;
  /** set by a lesson's world-reaction when a notified user answers */
  replied?: boolean;
  notified?: boolean;
}

export interface EntTeam {
  name: string;
  members: string[];
  orgRole: string;
}

export interface Webhook {
  id: number;
  repo: string;
  url: string;
  events: string[];
  secret: string | null;
  deliveries: Array<{ event: string; ok: boolean; code: number; note: string }>;
}

/** what an integration endpoint actually needs — the Switchboard's answer key */
export interface WebhookExpectation {
  url: string;
  needsEvents: string[];
  needsSecret: boolean;
}

export interface AuditEvent {
  ts: string;
  actor: string;
  action: string;
  target: string;
}

export interface MarketApp {
  name: string;
  scopes: string[];
  verified: boolean;
  installed: boolean;
}

export class EnterpriseVM {
  org = "coop";
  members: OrgMember[] = [];
  teams: Record<string, EntTeam> = {};
  policies: Record<string, string> = {};
  seats: { total: number; assigned: string[] } = { total: 5, assigned: [] };
  audit: AuditEvent[] = [];
  webhooks: Webhook[] = [];
  expectations: WebhookExpectation[] = [];
  apps: Record<string, MarketApp> = {};
  /** the audit-detective verdict slot; `culprit` is the answer key */
  culprit: string | null = null;
  accused: string | null = null;
  /** Copilot spend governance: a cap, an alert threshold, and a named owner */
  budget = {
    limitUsd: 0,
    alertPct: 0,
    owner: "",
    premiumUsed: 870,
    premiumIncluded: 1000,
  };
  /** controls an API can't prove — a named owner signs instead */
  attestations: Array<{ control: string; owner: string }> = [];
  private seq = 0;

  log(
    actor: string,
    action: string,
    target: string,
    ts = "2026-12-01T09:00",
  ): void {
    this.audit.push({ ts, actor, action, target });
  }

  run(args: string[], env: ShellEnv): OutLine[] {
    const [group, action] = args;
    switch (group) {
      case "api":
        return this.apiCmd(args.slice(1));
      case "org":
        return this.orgCmd(action, args.slice(2));
      case "webhook":
        return this.webhookCmd(action, args.slice(2));
      case "audit":
        return this.auditCmd(action, args.slice(2));
      case "dormant":
        return this.dormantCmd(action, args.slice(2));
      case "policy":
        return this.policyCmd(action, args.slice(2));
      case "seats":
        return this.seatsCmd(action, args.slice(2));
      case "budget":
        return this.budgetCmd(action, args.slice(2));
      case "attest":
        return this.attestCmd(action, args.slice(2));
      case "ent":
        return this.entCmd(args.slice(1));
      case "app":
        return this.appCmd(action, args.slice(2), env);
      default:
        return [
          err(
            `gh ${group}: api | org | webhook | audit | dormant | policy | seats | budget | attest | ent | app`,
          ),
        ];
    }
  }

  /** `accuse <login>` — the Phantom Admin verdict */
  accuse(args: string[]): OutLine[] {
    const login = args[0];
    if (!login)
      return [
        err(
          "usage: accuse <login> — but only after the audit log convinces you",
        ),
      ];
    if (!this.culprit) return [err("accuse: no investigation is open")];
    this.accused = login;
    if (login === this.culprit)
      return [
        L(
          "ok",
          `✓ ${login} — the audit trail agrees. Access revoked, incident filed.`,
        ),
        L(
          "sim",
          "(sim) real world: suspend via org settings, then rotate what they touched",
        ),
      ];
    return [
      err(
        `accuse: the log doesn't support that. ${login} has an alibi — read the timestamps again.`,
      ),
    ];
  }

  // ---------- gh api (REST + GraphQL explorer) ----------

  private apiCmd(args: string[]): OutLine[] {
    if (args[0] === "graphql") {
      const qi = args.indexOf("-f");
      const q = qi !== -1 ? (args[qi + 1] ?? "") : "";
      if (!/query/.test(q))
        return [
          err(
            "usage: gh api graphql -f query='{ organization(login: \"coop\") { ... } }'",
          ),
        ];
      if (/membersWithRole|members/.test(q))
        return [
          out('{ "data": { "organization": { "membersWithRole": {'),
          out(`    "totalCount": ${this.members.length},`),
          out(
            `    "nodes": [${this.members.map((m) => `{"login":"${m.login}"}`).join(", ")}] } } } }`,
          ),
          L(
            "sim",
            "(sim) GraphQL: ask for the SHAPE you want, get exactly that — one request, no pagination dance",
          ),
        ];
      if (/repositories/.test(q))
        return [
          out(
            '{ "data": { "organization": { "repositories": { "totalCount": 3 } } } }',
          ),
          L("sim", "(sim) the same data as three REST calls, in one query"),
        ];
      return [
        out('{ "data": {} }'),
        L("sim", "(sim) this simulation answers members/repositories queries"),
      ];
    }
    const path = args[0];
    if (!path || !path.startsWith("/"))
      return [
        err("usage: gh api /orgs/coop/members  |  gh api graphql -f query='…'"),
      ];
    if (
      path === "/orgs/coop/members" ||
      path === "/orgs/coop/members?per_page=100"
    )
      return [
        out("["),
        ...this.members.map((m) =>
          out(
            `  { "login": "${m.login}", "role": "${m.role}", "last_active_days": ${m.lastActiveDays} },`,
          ),
        ),
        out("]"),
      ];
    if (path === "/orgs/coop")
      return [
        out(
          `{ "login": "coop", "members": ${this.members.length}, "plan": "enterprise" }`,
        ),
      ];
    if (path.startsWith("/orgs/coop/audit-log"))
      return [
        ...this.audit
          .slice(0, 5)
          .map((a) =>
            out(
              `{ "ts": "${a.ts}", "actor": "${a.actor}", "action": "${a.action}" }`,
            ),
          ),
        L(
          "sim",
          "(sim) the full log speaks a query language — gh audit search is the friendlier door",
        ),
      ];
    return [
      err(`gh api: 404 ${path}`),
      L(
        "hint",
        "this simulation serves /orgs/coop, /orgs/coop/members, /orgs/coop/audit-log",
      ),
    ];
  }

  private orgCmd(action: string, _args: string[]): OutLine[] {
    if (action === "members")
      return this.members.map((m) =>
        out(
          `${m.login}\t${m.role}${m.lastActiveDays > 90 ? "\t(dormant)" : ""}`,
        ),
      );
    return [err("gh org: members")];
  }

  // ---------- webhooks (the Switchboard) ----------

  private flagVal(args: string[], flag: string): string | undefined {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : undefined;
  }

  private webhookCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "create": {
        const repo = args[0];
        const url = this.flagVal(args, "--url");
        const events = (this.flagVal(args, "--events") ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const secret = this.flagVal(args, "--secret") ?? null;
        if (!repo || repo.startsWith("--") || !url || !events.length)
          return [
            err(
              "usage: gh webhook create <repo> --url <https://…> --events push,issues [--secret <s>]",
            ),
          ];
        const hook: Webhook = {
          id: ++this.seq,
          repo,
          url,
          events,
          secret,
          deliveries: [],
        };
        this.webhooks.push(hook);
        return [
          L(
            "ok",
            `✓ webhook #${hook.id} on ${repo} → ${url} (events: ${events.join(", ")})`,
          ),
          L(
            "sim",
            "(sim) real world: repo Settings → Webhooks. Test it: gh webhook test " +
              hook.id,
          ),
        ];
      }
      case "edit": {
        const h = this.webhooks.find((x) => x.id === parseInt(args[0], 10));
        if (!h) return [err(`webhook ${args[0] ?? "?"} not found`)];
        const events = this.flagVal(args, "--events");
        const secret = this.flagVal(args, "--secret");
        if (events)
          h.events = events
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        if (secret) h.secret = secret;
        return [
          L(
            "ok",
            `✓ webhook #${h.id} updated (events: ${h.events.join(", ")}${h.secret ? ", secret set" : ""})`,
          ),
        ];
      }
      case "list":
        return this.webhooks.length
          ? this.webhooks.map((h) =>
              out(
                `#${h.id}\t${h.repo} → ${h.url}\t[${h.events.join(", ")}]${h.secret ? "\t🔑" : ""}`,
              ),
            )
          : [out("no webhooks")];
      case "test": {
        const h = this.webhooks.find((x) => x.id === parseInt(args[0], 10));
        if (!h) return [err(`webhook ${args[0] ?? "?"} not found`)];
        const exp = this.expectations.find((e) => e.url === h.url);
        const lines: OutLine[] = [
          out(`delivering test payloads for #${h.id} → ${h.url}`),
        ];
        h.deliveries = [];
        if (!exp) {
          h.deliveries.push({
            event: "ping",
            ok: false,
            code: 404,
            note: "no service listens at that URL",
          });
          lines.push(
            err(
              "  ✗ ping → 404 (nothing answers at that URL — check the integration's address)",
            ),
          );
          return lines;
        }
        let allOk = true;
        for (const needed of exp.needsEvents) {
          if (!h.events.includes(needed)) {
            allOk = false;
            h.deliveries.push({
              event: needed,
              ok: false,
              code: 0,
              note: "event not subscribed",
            });
            lines.push(
              err(
                `  ✗ ${needed} → never sent (the hook doesn't subscribe to it)`,
              ),
            );
          }
        }
        for (const ev of h.events) {
          if (exp.needsSecret && !h.secret) {
            allOk = false;
            h.deliveries.push({
              event: ev,
              ok: false,
              code: 401,
              note: "signature required",
            });
            lines.push(
              err(
                `  ✗ ${ev} → 401 (service requires a signed payload — set --secret)`,
              ),
            );
          } else {
            h.deliveries.push({ event: ev, ok: true, code: 200, note: "ok" });
            lines.push(L("ok", `  ✓ ${ev} → 200`));
          }
        }
        if (allOk)
          lines.push(L("ok", "✓ all deliveries green — the switchboard hums"));
        return lines;
      }
      case "deliveries": {
        const h = this.webhooks.find((x) => x.id === parseInt(args[0], 10));
        if (!h) return [err(`webhook ${args[0] ?? "?"} not found`)];
        if (!h.deliveries.length)
          return [out("(no deliveries yet — gh webhook test " + h.id + ")")];
        return h.deliveries.map((d) =>
          d.ok
            ? L("ok", `  ✓ ${d.event} → ${d.code}`)
            : err(`  ✗ ${d.event} → ${d.code} (${d.note})`),
        );
      }
      default:
        return [
          err(
            "gh webhook: create | edit <id> | list | test <id> | deliveries <id>",
          ),
        ];
    }
  }

  /** a webhook to `url` delivers all its expected events cleanly */
  hookSatisfied(url: string): boolean {
    const exp = this.expectations.find((e) => e.url === url);
    if (!exp) return false;
    const h = this.webhooks.find((x) => x.url === url);
    if (!h) return false;
    if (!exp.needsEvents.every((e) => h.events.includes(e))) return false;
    if (exp.needsSecret && !h.secret) return false;
    // proven, not just configured: a test ran and came back green
    return h.deliveries.length > 0 && h.deliveries.every((d) => d.ok);
  }

  // ---------- audit log (the Phantom Admin) ----------

  private auditCmd(action: string, args: string[]): OutLine[] {
    if (action !== "search")
      return [
        err(
          "gh audit: search <filters> — e.g. gh audit search action:repo.transfer actor:pip",
        ),
      ];
    const filters = args.filter((a) => a.includes(":"));
    let rows = [...this.audit];
    for (const f of filters) {
      const [k, v] = f.split(":");
      if (k === "action") rows = rows.filter((r) => r.action.includes(v));
      else if (k === "actor") rows = rows.filter((r) => r.actor === v);
      else if (k === "target") rows = rows.filter((r) => r.target.includes(v));
      else if (k === "after") rows = rows.filter((r) => r.ts >= v);
      else if (k === "before") rows = rows.filter((r) => r.ts <= v);
    }
    if (!rows.length) return [out("(no audit events match)")];
    const lines = rows.map((r) =>
      out(`${r.ts}  ${r.actor.padEnd(10)} ${r.action.padEnd(24)} ${r.target}`),
    );
    if (rows.length > 8)
      lines.push(
        L(
          "sim",
          `(sim) ${rows.length} rows — narrow it: action:, actor:, target:, after:, before:`,
        ),
      );
    return lines;
  }

  // ---------- dormant users (the Seat Eater) ----------

  private dormantCmd(action: string, args: string[]): OutLine[] {
    const dormant = this.members.filter((m) => m.lastActiveDays > 90);
    switch (action) {
      case "list":
        return dormant.length
          ? dormant.map((m) =>
              out(
                `${m.login}\tlast active ${m.lastActiveDays}d ago\t${m.notified ? (m.replied ? "REPLIED — keep" : "notified, silent") : "not yet notified"}`,
              ),
            )
          : [out("no dormant users — a tidy org")];
      case "notify": {
        const m = this.members.find((x) => x.login === args[0]);
        if (!m) return [err(`no member '${args[0] ?? ""}'`)];
        if (m.lastActiveDays <= 90)
          return [
            err(
              `${m.login} was active ${m.lastActiveDays}d ago — that's not dormant, that's on holiday`,
            ),
          ];
        m.notified = true;
        return [
          L(
            "ok",
            `✓ notice sent to ${m.login}: "your seat will be reclaimed in 14 days unless you sign in"`,
          ),
          L(
            "sim",
            "(sim) people first, cleanup second — removal without notice is how you delete the CFO",
          ),
        ];
      }
      case "remove": {
        const m = this.members.find((x) => x.login === args[0]);
        if (!m) return [err(`no member '${args[0] ?? ""}'`)];
        if (m.lastActiveDays <= 90)
          return [
            err(
              `✗ ${m.login} is ACTIVE — removing live humans is a Syndicate move`,
            ),
          ];
        if (!m.notified)
          return [
            err(
              `✗ ${m.login} was never notified — notice first: gh dormant notify ${m.login}`,
            ),
          ];
        if (m.replied)
          return [
            err(
              `✗ ${m.login} REPLIED to the notice — they're back. Keep them.`,
            ),
          ];
        this.members = this.members.filter((x) => x !== m);
        this.seats.assigned = this.seats.assigned.filter((l) => l !== m.login);
        return [
          L(
            "ok",
            `✓ removed ${m.login} — seat reclaimed, access revoked, dignity intact`,
          ),
        ];
      }
      default:
        return [err("gh dormant: list | notify <login> | remove <login>")];
    }
  }

  // ---------- policies + seats ----------

  private policyCmd(action: string, args: string[]): OutLine[] {
    if (action === "set") {
      const [key, ...valueParts] = args;
      const value = valueParts.map(stripQuotes).join(" ");
      if (!key || !value)
        return [
          err(
            "usage: gh policy set <key> <value> — e.g. gh policy set actions.allowed selected",
          ),
        ];
      this.policies[key] = value;
      return [
        L("ok", `✓ policy ${key} = ${value}`),
        L(
          "sim",
          "(sim) org policies cascade: enterprise → org → repo. The strictest layer wins",
        ),
      ];
    }
    if (action === "list") {
      const entries = Object.entries(this.policies);
      return entries.length
        ? entries.map(([k, v]) => out(`${k} = ${v}`))
        : [out("(no policies set)")];
    }
    return [err("gh policy: set <key> <value> | list")];
  }

  private seatsCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "list":
        return [
          out(
            `Copilot seats: ${this.seats.assigned.length}/${this.seats.total} assigned`,
          ),
          ...this.seats.assigned.map((l) => out(`  ${l}`)),
        ];
      case "assign": {
        const login = args[0];
        if (!login) return [err("usage: gh seats assign <login>")];
        if (!this.members.some((m) => m.login === login))
          return [
            err(`'${login}' is not an org member — seats follow membership`),
          ];
        if (this.seats.assigned.includes(login))
          return [err(`${login} already has a seat`)];
        if (this.seats.assigned.length >= this.seats.total)
          return [
            err(
              `no seats left (${this.seats.total}) — reclaim one or buy more. Dormant users are the first place to look`,
            ),
          ];
        this.seats.assigned.push(login);
        return [L("ok", `✓ Copilot seat assigned to ${login}`)];
      }
      case "revoke": {
        const login = args[0];
        if (!login || !this.seats.assigned.includes(login))
          return [err(`'${args[0] ?? ""}' holds no seat`)];
        this.seats.assigned = this.seats.assigned.filter((l) => l !== login);
        return [L("ok", `✓ seat reclaimed from ${login}`)];
      }
      default:
        return [err("gh seats: list | assign <login> | revoke <login>")];
    }
  }

  // ---------- spend governance + the attestation ledger ----------

  private budgetCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "set": {
        const usd = parseInt(args[0] ?? "", 10);
        const ai = args.indexOf("--alert");
        const pct = ai !== -1 ? parseInt(args[ai + 1] ?? "", 10) : NaN;
        if (!(usd >= 1))
          return [err("usage: gh budget set <usd> --alert <pct>")];
        if (!(pct >= 1 && pct <= 100))
          return [
            err(
              "--alert <pct> is required — a threshold nobody hears cross is just a number",
            ),
          ];
        this.budget.limitUsd = usd;
        this.budget.alertPct = pct;
        return [
          L("ok", `✓ Copilot budget: $${usd}/mo, alert at ${pct}%`),
          L(
            "sim",
            "(sim) real world: Billing → Budgets and alerts. Premium requests over the included allowance bill per-request — cap them or watch them",
          ),
        ];
      }
      case "owner": {
        const login = args[0];
        if (!login || !this.members.some((m) => m.login === login))
          return [
            err(
              `'${login ?? ""}' is not an org member — spend needs a name that answers`,
            ),
          ];
        this.budget.owner = login;
        return [
          L("ok", `✓ spend owner: ${login} — the alert now has a name on it`),
          L(
            "sim",
            "(sim) real world: billing managers get the threshold email. Seat approval and spend accountability can be different people — name both",
          ),
        ];
      }
      case "status": {
        if (!this.budget.limitUsd)
          return [err("no budget set — gh budget set <usd> --alert <pct>")];
        const { premiumUsed: used, premiumIncluded: inc } = this.budget;
        const pct = Math.round((used / inc) * 100);
        const alerting = pct >= this.budget.alertPct;
        return [
          out(
            `budget: $${this.budget.limitUsd}/mo   alert: ${this.budget.alertPct}%   owner: ${this.budget.owner || "(unassigned!)"}`,
          ),
          out(`premium requests: ${used}/${inc} included (${pct}%)`),
          alerting
            ? out(
                `⚠ ALERT — threshold crossed. Escalation: ${this.budget.owner || "(no owner!)"} reviews the usage report, then trims seats or raises the cap`,
              )
            : L("ok", "under threshold — the meter is watched, not feared"),
          L(
            "sim",
            "(sim) write the escalation path down BEFORE the threshold fires: alerts are governance; invoices are archaeology",
          ),
        ];
      }
      default:
        return [
          err("gh budget: set <usd> --alert <pct> | owner <login> | status"),
        ];
    }
  }

  private attestCmd(action: string, args: string[]): OutLine[] {
    switch (action) {
      case "record": {
        const control = args[0];
        const oi = args.indexOf("--owner");
        const owner = oi !== -1 ? args[oi + 1] : undefined;
        if (!control || control.startsWith("-") || !owner)
          return [err("usage: gh attest record <control> --owner <login>")];
        if (!this.members.some((m) => m.login === owner))
          return [
            err(
              `'${owner}' is not an org member — attestation needs a real name`,
            ),
          ];
        this.attestations = this.attestations.filter(
          (a) => a.control !== control,
        );
        this.attestations.push({ control, owner });
        return [
          L("ok", `✓ attestation recorded: ${control} — owner: ${owner}`),
          L(
            "sim",
            "(sim) APIs prove configuration, not conduct: responsible-use comms, training, exception sign-off get a NAMED owner's signature. The ledger ships with the evidence pack",
          ),
        ];
      }
      case "list":
        return this.attestations.length
          ? [
              out("OWNER ATTESTATION LEDGER"),
              ...this.attestations.map((a) =>
                out(`  ${a.control}\towner: ${a.owner}`),
              ),
            ]
          : [out("no attestations recorded")];
      default:
        return [err("gh attest: record <control> --owner <login> | list")];
    }
  }

  // ---------- enterprise teams ----------

  private entCmd(args: string[]): OutLine[] {
    const [sub, action] = args;
    if (sub !== "team")
      return [
        err(
          "gh ent: team create <name> --org-role <role> | team add <name> <login> | team list",
        ),
      ];
    switch (action) {
      case "create": {
        const name = args[2];
        const role = this.flagVal(args, "--org-role") ?? "member";
        if (!name)
          return [err("usage: gh ent team create <name> --org-role <role>")];
        if (this.teams[name])
          return [err(`enterprise team '${name}' already exists`)];
        this.teams[name] = { name, members: [], orgRole: role };
        return [
          L(
            "ok",
            `✓ enterprise team '${name}' (org role: ${role}) — spans every org in the enterprise`,
          ),
          L(
            "sim",
            "(sim) enterprise teams grant one role across ALL orgs — admin at scale, one list to audit",
          ),
        ];
      }
      case "add": {
        const [, , name, login] = args;
        const t = this.teams[name];
        if (!t || !login) return [err("usage: gh ent team add <team> <login>")];
        if (!t.members.includes(login)) t.members.push(login);
        return [L("ok", `✓ ${login} added to enterprise team '${name}'`)];
      }
      case "list":
        return Object.values(this.teams).length
          ? Object.values(this.teams).map((t) =>
              out(
                `${t.name}\torg-role: ${t.orgRole}\tmembers: ${t.members.join(", ") || "(none)"}`,
              ),
            )
          : [out("no enterprise teams")];
      default:
        return [err("gh ent team: create | add | list")];
    }
  }

  // ---------- marketplace apps ----------

  private appCmd(action: string, args: string[], _env: ShellEnv): OutLine[] {
    switch (action) {
      case "list":
        return Object.values(this.apps).map((a) =>
          out(
            `${a.name}\t${a.installed ? "INSTALLED" : "available"}\t${a.verified ? "✓ verified" : "⚠ UNVERIFIED"}\tscopes: ${a.scopes.join(", ")}`,
          ),
        );
      case "install": {
        const a = this.apps[args[0]];
        if (!a) return [err(`no app '${args[0] ?? ""}' on the marketplace`)];
        if (a.installed) return [err(`${a.name} is already installed`)];
        if (!a.verified && a.scopes.includes("admin:org"))
          return [
            err(
              `✗ refused: ${a.name} is UNVERIFIED and wants admin:org — that's the whole kingdom`,
            ),
            L(
              "sim",
              "(sim) scope review IS the install decision. Verified + least-privilege, or no deal",
            ),
          ];
        a.installed = true;
        return [
          L("ok", `✓ installed ${a.name} (scopes: ${a.scopes.join(", ")})`),
        ];
      }
      case "revoke": {
        const a = this.apps[args[0]];
        if (!a?.installed) return [err(`'${args[0] ?? ""}' is not installed`)];
        a.installed = false;
        return [L("ok", `✓ revoked ${a.name} — its tokens die with it`)];
      }
      default:
        return [err("gh app: list | install <name> | revoke <name>")];
    }
  }
}
