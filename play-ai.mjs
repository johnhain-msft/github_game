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
 * You can also start this WHILE the game is already open somewhere else
 * (vite dev, the offline file:// build): the game re-probes every few
 * seconds and the Copilot link lights up in place — no relaunch. That is
 * why /ai/* answers CORS for local pages (localhost origins and the
 * "null" origin a file:// page sends). The gh token never leaves this
 * process; the worst a hostile local page could do is spend some quota
 * while the companion runs, and replies are capped at 400 tokens.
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
// --no-ai: serve the game only (no token lookup, /ai/* answers "offline").
// The plain launcher uses this so BOTH launchers share http://localhost:PORT —
// one origin, one localStorage, one save. file:// would be a separate silo.
const NO_AI = process.argv.includes("--no-ai") || process.env.PTS_NO_AI === "1";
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

// local pages only: localhost/127.0.0.1 origins, plus "null" (file:// build)
const LOCAL_PAGE = /^(https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?|null)$/;

function corsHeaders(req) {
  const origin = req.headers.origin;
  if (!origin || !LOCAL_PAGE.test(origin)) return {};
  return { "access-control-allow-origin": origin, vary: "origin" };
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
  const cors = corsHeaders(req);
  if (req.url?.startsWith("/ai/") && req.method === "OPTIONS") {
    res.writeHead(204, {
      ...cors,
      "access-control-allow-methods": "GET, POST",
      "access-control-allow-headers": "content-type",
      "access-control-max-age": "600",
    });
    res.end();
    return;
  }
  // a foreign (non-local) page must not spend the player's Copilot quota,
  // even via a preflight-free text/plain POST
  if (req.url?.startsWith("/ai/") && req.headers.origin && !LOCAL_PAGE.test(req.headers.origin)) {
    res.writeHead(403, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "cross-origin access is limited to local pages" }));
    return;
  }
  if (req.url === "/ai/health") {
    const token = NO_AI ? null : await ghToken();
    res.writeHead(200, { ...cors, "content-type": "application/json" });
    res.end(JSON.stringify({ ok: !!token, model: MODEL, source: token ? "gh" : NO_AI ? "disabled" : "none" }));
    return;
  }
  if (req.url === "/ai/chat" && req.method === "POST") {
    try {
      const token = NO_AI ? null : await ghToken();
      if (!token) {
        res.writeHead(503, { ...cors, "content-type": "application/json" });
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
        res.writeHead(upstream.status, { ...cors, "content-type": "application/json" });
        res.end(JSON.stringify({ error: json?.error?.message ?? `upstream ${upstream.status}` }));
        return;
      }
      res.writeHead(200, { ...cors, "content-type": "application/json" });
      res.end(
        JSON.stringify({
          content: json.choices?.[0]?.message?.content ?? "",
          tokens: json.usage?.total_tokens ?? null,
          model: MODEL,
        }),
      );
    } catch (e) {
      res.writeHead(500, { ...cors, "content-type": "application/json" });
      res.end(JSON.stringify({ error: String(e?.message ?? e) }));
    }
    return;
  }
  serveStatic(req, res);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    if (NO_AI) {
      // launcher flow: a server (maybe the AI one) already owns the port —
      // same origin, same save, nothing to do. The browser tab just opened it.
      console.log(`✓ the game is already being served at http://localhost:${PORT} — reusing it.`);
      process.exit(0);
    }
    console.error(`✗ port ${PORT} is already in use — another copy of play-ai.mjs (or an old game server) is running there.`);
    console.error(`  see who:       lsof -nP -iTCP:${PORT} -sTCP:LISTEN`);
    console.error(`  or use a different port:  PTS_PORT=8732 node play-ai.mjs  (then open the game with ?ai=8732)`);
  } else {
    console.error(`✗ server error: ${err.message}`);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  if (NO_AI) {
    console.log(`Push to Start (offline) → http://localhost:${PORT}`);
    console.log(`keep this window open while you play — your save lives at this address`);
  } else {
    console.log(`Push to Start (AI mode) → http://localhost:${PORT}`);
    console.log(`model: ${MODEL} via the GitHub Copilot API — Commons play uses your Copilot quota`);
  }
});
