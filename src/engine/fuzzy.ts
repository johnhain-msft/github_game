/** Tiny fuzzy helpers: edit distance, nearest-command suggestions, lenient phrase matching. */

/** Damerau-Levenshtein (optimal string alignment): adjacent transpositions
 *  cost 1, because 'gti' for 'git' is the most human typo there is. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev2: number[] = [];
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
    }
    prev2 = prev;
    prev = cur;
  }
  return prev[n];
}

/** closest candidate within a tolerance scaled to word length, or null */
export function nearest(word: string, candidates: string[]): string | null {
  const w = word.toLowerCase();
  let best: string | null = null;
  let bestD = Infinity;
  for (const c of candidates) {
    const d = editDistance(w, c.toLowerCase());
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  const tolerance = w.length <= 4 ? 1 : w.length <= 8 ? 2 : 3;
  return best !== null && bestD <= tolerance ? best : null;
}

const normalize = (s: string): string =>
  s
    .toLowerCase()
    .replace(/['\u2019]/g, "") // don't ≡ dont — contraction spelling never matters
    .replace(/[^a-z0-9/\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Lenient phrase match for prompt rubrics: the needle matches if it appears as
 * a substring of the normalized haystack, or — for single-word needles — if any
 * haystack token is within edit distance 1 (typos, simple plurals).
 */
export function phraseMatches(haystack: string, needle: string): boolean {
  const h = normalize(haystack);
  const n = normalize(needle);
  if (!n) return false;
  if (h.includes(n)) return true;
  if (!n.includes(" ")) {
    for (const tok of h.split(" ")) {
      if (Math.abs(tok.length - n.length) <= 1 && editDistance(tok, n) <= 1)
        return true;
    }
  }
  return false;
}
