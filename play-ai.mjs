#!/usr/bin/env node
/**
 * Push to Start — AI companion server.
 *
 * Serves the built game AND tunnels Copilot Commons conversations to GitHub
 * Models using YOUR local GitHub login — no new auth, no keys in the browser:
 *
 *   token source:  `gh auth token` (your existing GitHub CLI login)
 *                  or the GITHUB_TOKEN env var (needs `models: read`)
 *   model:         PTS_MODEL env var, default openai/gpt-4o-mini
 *   usage:         node play-ai.mjs   → http://localhost:8731
 *
 * Playing the Commons talks to the real GitHub Copilot API on your account.
 * The game shows the same warning before letting you in.
 */

import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.env.PTS_PORT ?? 8731);
const MODEL = process.env.PTS_MODEL ?? "gpt-4o-mini";
const ENDPOINT = process.env.PTS_ENDPOINT ?? "https://api.githubcopilot.com/chat/completions";

function ghToken() {
  return new Promise((resolve) => {
    if (process.env.GITHUB_TOKEN) return resolve(process.env.GITHUB_TOKEN.trim());
    execFile("gh", ["auth", "token"], (err, stdout) => {
      resolve(err ? null : stdout.trim() || null);
    });
  });
}

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

async function serveStatic(req, res) {
  const clean = (req.url ?? "/").split("?")[0];
  const url = clean === "/" ? "/index.html" : clean;
  const file = path.join(DIST, path.normalize(url).replace(/^(\.\.[/\\])+/, ""));
  if (!file.startsWith(DIST)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, {
      "content-type": MIME[path.extname(file)] ?? "application/octet-stream",
      "cache-control": "no-store", // a stale cached bundle once served gravity in a top-down game
    });
    res.end(data);
  } catch {
    res.writeHead(404).end("not found — run `npm run build` first");
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > 256 * 1024) reject(new Error("body too large"));
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.url === "/ai/health") {
    const token = await ghToken();
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: !!token, model: MODEL, source: token ? "gh" : "none" }));
    return;
  }
  if (req.url === "/ai/chat" && req.method === "POST") {
    try {
      const token = await ghToken();
      if (!token) {
        res.writeHead(503, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "no GitHub token — run `gh auth login` or set GITHUB_TOKEN" }));
        return;
      }
      const body = JSON.parse(await readBody(req));
      const messages = Array.isArray(body.messages) ? body.messages.slice(-16) : [];
      const upstream = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL,
          messages,
          max_tokens: 400,
          temperature: 0.7,
        }),
      });
      const json = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        res.writeHead(upstream.status, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: json?.error?.message ?? `upstream ${upstream.status}` }));
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          content: json.choices?.[0]?.message?.content ?? "",
          tokens: json.usage?.total_tokens ?? null,
          model: MODEL,
        }),
      );
    } catch (e) {
      res.writeHead(500, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: String(e?.message ?? e) }));
    }
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`Push to Start (AI mode) → http://localhost:${PORT}`);
  console.log(`model: ${MODEL} via the GitHub Copilot API — Commons play uses your Copilot quota`);
});
