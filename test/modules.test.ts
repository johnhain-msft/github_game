/**
 * Golden Path module contract — the 16-deliverable completeness gate.
 * modules/<id>/ is the unit of reuse: a CSA who never met the author must be
 * able to run a decision session, the sandbox lab, and a verification pass
 * from that folder alone. These tests are the module linter: completeness,
 * default-vs-adaptable decision tagging, placeholder + approval-gate checks
 * on anything executable, and no-customer-data guardrails. Adding a third
 * module = add its folder and list it here; the engine never changes.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "modules");
const MODULES = ["rulesets", "copilot-governance"] as const;

/** 15 numbered deliverables + README = the 16 required surfaces. */
const DOC_DELIVERABLES = [
  "README.md",
  "01-purpose-and-audience.md",
  "02-supported-decisions.md",
  "03-reference-architecture.md",
  "04-decision-framework.md",
  "05-prerequisites-and-assumptions.md",
  "07-sandbox-lab.md",
  "08-synthetic-scenario.md",
  "09-pitfalls-and-anti-patterns.md",
  "10-roles-and-ownership.md",
  "11-security-and-governance.md",
  "12-customer-safe-summary.md",
  "13-readiness-checklist.md",
  "14-verification.md",
  "15-maintenance-and-sources.md",
] as const;

const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{10,}/,
  /github_pat_[A-Za-z0-9_]{10,}/,
  /sk-[A-Za-z0-9_-]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY/,
];

/** emails are customer identifiers unless clearly synthetic */
const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
const SYNTHETIC_DOMAINS =
  /(^|\.)example\.(com|org|net)$|(^|\.)northwind\.example$/;

function read(mod: string, file: string): string {
  return readFileSync(join(ROOT, mod, file), "utf8");
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

for (const mod of MODULES) {
  const dir = join(ROOT, mod);
  const codeDir = join(dir, "06-reference-code");

  describe(`module contract: ${mod}`, () => {
    for (const file of DOC_DELIVERABLES) {
      it(`ships ${file} (substantive, titled)`, () => {
        expect(existsSync(join(dir, file)), `${file} missing`).toBe(true);
        const text = read(mod, file);
        expect(
          text.length,
          `${file} too thin to deliver from`,
        ).toBeGreaterThanOrEqual(400);
        expect(text.startsWith("# "), `${file} needs an H1 title`).toBe(true);
      });
    }

    it("decision surfaces tag every choice Default or Adaptable", () => {
      for (const f of [
        "02-supported-decisions.md",
        "04-decision-framework.md",
      ]) {
        const text = read(mod, f);
        expect(text, `${f} must mark reusable defaults`).toMatch(
          /\*\*Default\*\*/,
        );
        expect(text, `${f} must mark adaptable choices`).toMatch(
          /\*\*Adaptable\*\*/,
        );
      }
    });

    it("reference architecture includes a rendered diagram", () => {
      expect(read(mod, "03-reference-architecture.md")).toMatch(/```mermaid/);
    });

    it("reference code: 3+ artifacts, placeholders everywhere, approval gates on scripts", () => {
      const files = walk(codeDir);
      const artifacts = files.filter((f) => !f.endsWith(".md"));
      expect(
        artifacts.length,
        "need at least 3 non-doc reference artifacts",
      ).toBeGreaterThanOrEqual(3);
      for (const f of artifacts) {
        const text = readFileSync(f, "utf8");
        expect(
          text,
          `${f} must use YOUR-ORG/YOUR-REPO/YOUR-ENTERPRISE placeholders`,
        ).toMatch(/YOUR-(ORG|REPO|ENTERPRISE)/);
        if (f.endsWith(".sh"))
          expect(
            text,
            `${f} must gate execution behind explicit confirmation`,
          ).toMatch(/read -r|--confirm/);
      }
    });

    it("sandbox lab points at the in-game Governance Gauntlet", () => {
      expect(read(mod, "07-sandbox-lab.md")).toMatch(/gauntlet|push to start/i);
    });

    it("readiness checklist is actionable (checkboxes)", () => {
      expect(read(mod, "13-readiness-checklist.md")).toMatch(/- \[ \]/);
    });

    it("verification method covers before AND after state", () => {
      const text = read(mod, "14-verification.md");
      expect(text).toMatch(/before/i);
      expect(text).toMatch(/after/i);
      if (mod === "copilot-governance")
        expect(
          text,
          "must separate API evidence from owner attestation",
        ).toMatch(/attest/i);
    });

    it("README frames everything as blueprint, not deployment", () => {
      expect(read(mod, "README.md")).toMatch(/blueprint/i);
    });

    it("guardrails: no secrets, no customer identifiers", () => {
      for (const f of walk(dir)) {
        const text = readFileSync(f, "utf8");
        for (const pat of SECRET_PATTERNS)
          expect(pat.test(text), `${f} matches secret pattern ${pat}`).toBe(
            false,
          );
        for (const m of text.matchAll(EMAIL))
          expect(
            SYNTHETIC_DOMAINS.test(m[1]),
            `${f} contains non-synthetic email ${m[0]}`,
          ).toBe(true);
      }
    });
  });
}
