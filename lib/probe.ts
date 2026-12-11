// Probe selection: pick the question whose answer best separates the rules still in play (expected information gain).
import type Fraction from "fraction.js";
import { hypotheses, RULE } from "./bugrules";
import { PROBES } from "./items";
import type { Belief, Item } from "./types";

export const SLIP = 0.1; // chance a student's answer does not follow their own rule
export const SURE = 0.9; // stop probing once one rule has this much probability
export const MAX_PROBES = 2;

/** Starting belief: candidates (or every rule for item.op when there are none), with extra weight on pick. */
export function prior(item: Item, candidates: string[], pick: string | null): Belief {
  const ids = hypotheses(item, candidates);
  const lean = pick !== null && ids.includes(pick) && ids.length >= 2;
  return Object.fromEntries(ids.map((id) => [id, !lean ? 1 / ids.length : id === pick ? 0.6 : 0.4 / (ids.length - 1)]));
}

/** Outcomes of asking q: each distinct non-null prediction of the belief's rules, then "other" (index outs.length).
 *  lik(o)(h) = P(outcome o | rule h); a rule that does not apply to q spreads evenly over all K outcomes. */
function outcomes(belief: Belief, q: Item) {
  const pred = Object.fromEntries(Object.keys(belief).map((h) => [h, RULE[h].predict(q)]));
  const outs: Fraction[] = [];
  for (const p of Object.values(pred)) if (p && !outs.some((o) => o.equals(p))) outs.push(p);
  const K = outs.length + 1;
  const lik = (o: number) => (h: string) => {
    const p = pred[h];
    return !p ? 1 / K : outs[o]?.equals(p) ? 1 - SLIP : SLIP / (K - 1);
  };
  return { outs, K, lik };
}

/** Posterior ∝ belief · lik, plus its normaliser (the outcome's probability). */
function posterior(belief: Belief, lik: (h: string) => number): [Belief, number] {
  const w = Object.entries(belief).map(([h, p]) => [h, p * lik(h)] as const);
  const z = w.reduce((s, [, v]) => s + v, 0);
  return [Object.fromEntries(w.map(([h, v]) => [h, v / z])), z];
}

const entropy = (b: Belief) => Object.values(b).reduce((s, p) => (p > 0 ? s - p * Math.log2(p) : s), 0);

/** Expected information gain (bits) of asking `item`, given the rules' predicted answers and SLIP. */
export function eig(belief: Belief, item: Item): number {
  const { K, lik } = outcomes(belief, item);
  let gain = entropy(belief);
  for (let o = 0; o < K; o++) {
    const [post, z] = posterior(belief, lik(o));
    gain -= z * entropy(post);
  }
  return gain;
}

/** Best probe from PROBES not in `asked` (ids), or null when done (top belief >= SURE, MAX_PROBES reached, or no probe gains information). */
export function nextProbe(belief: Belief, asked: string[]): Item | null {
  if (Math.max(...Object.values(belief)) >= SURE || asked.length >= MAX_PROBES) return null;
  let best: Item | null = null;
  let max = -Infinity;
  for (const q of PROBES) {
    if (asked.includes(q.id)) continue;
    const g = eig(belief, q);
    if (g > max + 1e-9) [best, max] = [q, g]; // the epsilon keeps float noise from breaking ties toward the earlier probe
  }
  return max >= 0.05 ? best : null;
}

/** Bayesian update after the student answers probe `item` (answer null = unparseable, counts as "other"). */
export function update(belief: Belief, item: Item, answer: Fraction | null): Belief {
  const { outs, lik } = outcomes(belief, item);
  const o = answer ? outs.findIndex((p) => p.equals(answer)) : -1;
  return posterior(belief, lik(o < 0 ? outs.length : o))[0];
}
