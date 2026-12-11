// Our own items, written for this project. Operands are positive and in lowest terms.
import type { Item, Op } from "./types";

/** Practice items in demo order. ITEMS[0] is the demo item { id: "p1", op: "div", a: "1/2", b: "6" }. */
export const ITEMS: Item[] = [
  { id: "p1", op: "div", a: "1/2", b: "6" },
  { id: "p2", op: "add", a: "1/2", b: "1/3" },
  { id: "p3", op: "compare", a: "0.45", b: "0.5" },
  { id: "p4", op: "mul", a: "2/5", b: "3/5" },
  { id: "p5", op: "compare", a: "1/3", b: "1/4" },
  { id: "p6", op: "add", a: "0.3", b: "0.25" },
  { id: "p7", op: "div", a: "1/2", b: "1/4" },
  { id: "p8", op: "compare", a: "0.4", b: "0.45" },
  { id: "p9", op: "mul", a: "0.3", b: "0.2" },
  { id: "p10", op: "sub", a: "3/4", b: "1/3" },
];

/** Probe bank: items used only as follow-up questions, chosen by lib/probe.
 *  Each pair of same-op rules gets different non-null predictions on at least one probe. */
export const PROBES: Item[] = [
  { id: "q1", op: "div", a: "3/4", b: "2" },
  { id: "q2", op: "div", a: "2/3", b: "4" },
  { id: "q3", op: "add", a: "1/4", b: "2/3" },
  { id: "q4", op: "add", a: "0.2", b: "0.15" },
  { id: "q5", op: "compare", a: "0.3", b: "0.25" },
  { id: "q6", op: "compare", a: "1/5", b: "1/2" },
  { id: "q7", op: "mul", a: "3/4", b: "1/4" },
  { id: "q8", op: "mul", a: "0.4", b: "0.3" },
  { id: "q9", op: "sub", a: "5/6", b: "1/2" },
  { id: "q10", op: "compare", a: "0.6", b: "0.75" },
];

/** Lookup by id over ITEMS and PROBES. */
export const ITEM: Record<string, Item> = Object.fromEntries([...ITEMS, ...PROBES].map((i) => [i.id, i]));

/** Display symbol per arithmetic op. */
const SYMBOL: Record<Exclude<Op, "compare">, string> = { add: "+", sub: "−", mul: "×", div: "÷" };

/** Plain-text question: "1/2 ÷ 6" or "Which is larger: 0.45 or 0.5?" (used in prompts, tables, saved attempts). */
export function itemText(item: Item): string {
  return item.op === "compare" ? `Which is larger: ${item.a} or ${item.b}?` : `${item.a} ${SYMBOL[item.op]} ${item.b}`;
}
