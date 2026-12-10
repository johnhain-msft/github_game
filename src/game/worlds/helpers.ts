/** Small helpers shared by world/encounter definitions. */

import type { VMs } from "../../engine/encounter";
import { runShell } from "../../engine/shell";

/** Seed an encounter's starting state by running commands, then wipe the history
 *  so `ran()` checks can't be satisfied by the setup itself. */
export function seed(vms: VMs, commands: string[]): void {
  for (const c of commands) runShell(vms.env, c);
  vms.env.history.length = 0;
}

/** did the player run a command starting with this prefix? (for read-only commands) */
export function ran(vms: VMs, prefix: string): boolean {
  return vms.env.history.some((h) => h.startsWith(prefix));
}

/** commit reachable from a branch tip whose message includes the fragment */
export function hasCommit(vms: VMs, msgFragment: string): boolean {
  return Object.values(vms.git.commits).some((c) =>
    c.msg.toLowerCase().includes(msgFragment.toLowerCase()),
  );
}

export function onBranch(vms: VMs, name: string): boolean {
  return vms.git.headBranch === name;
}

export function branchExists(vms: VMs, name: string): boolean {
  return vms.git.branches[name] !== undefined;
}

export function fileContains(
  vms: VMs,
  path: string,
  fragment: string,
): boolean {
  return (vms.env.fs[path] ?? "").includes(fragment);
}

export function fileExists(vms: VMs, path: string): boolean {
  return vms.env.fs[path] !== undefined;
}

/** a commit whose message contains the fragment is reachable from the branch tip */
export function reachableFrom(vms: VMs, branch: string, msgFragment: string): boolean {
  const tip = vms.git.branches[branch];
  if (!tip) return false;
  const stack = [tip];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const c = vms.git.commits[id];
    if (!c) continue;
    if (c.msg.toLowerCase().includes(msgFragment.toLowerCase())) return true;
    stack.push(...c.parents);
  }
  return false;
}

export function headHasParents(vms: VMs, n: number): boolean {
  return (vms.git.headCommit()?.parents.length ?? 0) >= n;
}
