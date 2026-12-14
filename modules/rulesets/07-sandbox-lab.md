# Sandbox Lab

Two tracks. Track A builds intuition with **zero accounts, zero AI, zero network risk** — it is a browser game. Track B exercises the real API surface in a disposable sandbox org. Run A before the decision session; run B after it, once owners have approved a pilot.

## Track A — the in-game Governance Gauntlet (Push to Start)

This repository ships **Push to Start**, an 8-bit browser game that teaches git/GitHub governance through terminal combat. The Governance Gauntlet is its branch-protection arc. Everything runs client-side:

```bash
npm install
npm run dev     # open the printed localhost URL
```

No GitHub account, no AI calls, no telemetry — safe to run on a customer laptop or projector.

### Fiction-to-scenario mapping

The game's world is the org `coop` ("the Cooperative") and its repo `dockyard` on a fictional `github.local`. Map it to the module's synthetic scenario as you facilitate:

| In-game                      | Module scenario (`08`)            | Teaches                       |
| ---------------------------- | --------------------------------- | ----------------------------- |
| org `coop` / repo `dockyard` | `northwind-works` / `nw-checkout` | the repo being protected      |
| `@mona` the code owner       | Priya, payments code owner        | CODEOWNERS = who reviews what |
| The Gate Crasher             | the force-push incident author    | why the gate exists           |

### The encounters to play (and what each proves)

1. **The Gatehouse — "Gate Crasher" (The Foundry, floor 5; `src/game/worlds/foundry.ts`).** The core rulesets lab. The player writes a CODEOWNERS file (`echo "docs/ @mona" > .github/CODEOWNERS`), then makes it law with an in-game ruleset (`gh ruleset create main --require-reviews 1 --require-codeowners --block-force-push -R dockyard`), then — the teachable moment — **gets bounced by their own gate** when they try to merge without the code owner's approval, and finally merges properly after `gh pr review 1 --approve --as mona`. The game's own line lands the lesson: "the gate applies to EVERYONE. That's what makes it a gate and not a suggestion." The Gatehouse lab also covers **time-boxed bypass exceptions** (grant a named exception, watch it expire, see doc `11` for the real-world governance); these objectives are the newest addition to the gauntlet.
2. **The Rubber Stamp (The Foundry, same floor).** Meaningful review versus drive-by approval: the player must read the diff, pin three real findings, and only then approve. Use it when a customer says "we already require reviews" — required ≠ meaningful.
3. **The Unreviewed (Octo Tower, floor 30; `src/game/worlds/octotower.ts`).** _Classic_ branch protection (`gh protect main --require-reviews 1 --block-force-push -R checkout-service`), the golem's own force-push denied by policy, and author-can't-self-approve. The flagship repo then demands 2 reviews — the tiering conversation from `04` in miniature.

### Facilitation notes

- Octo Tower teaches **classic protection**, the Foundry Gatehouse teaches **rulesets** — play them in that order and you have physically walked the D11 migration story (classic → rulesets).
- The in-game `gh ruleset create` / `gh protect` commands are **teaching simplifications**. The real `gh` CLI manages rulesets through `gh api` — which is exactly what `06-reference-code/` does. Say this out loud before Track B so nobody types game commands at a real org.
- Budget 30–45 minutes for the three encounters with discussion.

## Track B — real sandbox org lab

**Hard prerequisites (no exceptions):** a **disposable sandbox organization** (not a production org), written approval from its owner for state-changing calls, and `gh auth status` showing you are the sandbox identity. Every script in `06-reference-code/` additionally refuses to run until you type the org name at a `read -r` prompt — that gate is a seatbelt, not the authorization.

1. In the sandbox org, create a throwaway repo with a default branch and one dummy CI check context.
2. **Before snapshot:** `./verify-protections.sh <sandbox-org> <repo> main before` — captures effective rules, ruleset inventory, and any classic protection.
3. Copy `repo-ruleset-main.json`, replace every placeholder with sandbox values, keep `"enforcement": "evaluate"`.
4. Apply: `./create-ruleset.sh repo <sandbox-org> <repo> <your-copy>.json`.
5. Generate traffic (a PR, a direct-push attempt), then review rule insights — what _would_ have been blocked.
6. Flip the copy to `"enforcement": "active"` and update via `gh api --method PUT` (or re-create after deleting; in a sandbox either is fine).
7. **After snapshot + diff:** `./verify-protections.sh <sandbox-org> <repo> main after`, then run the behavioral probes from `14` — direct push rejected, force push rejected, unapproved PR blocked, approved PR merges.
8. Optional: add a `Team` bypass actor in `pull_request` mode, demonstrate the bypass, find it in the audit trail — this is the `11` governance story made concrete.
9. **Teardown:** delete the ruleset and repo, or the whole sandbox org. Evidence files from step 2/7 go into the engagement evidence pack; nothing else leaves the sandbox.
