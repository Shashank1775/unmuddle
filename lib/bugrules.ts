// Each misconception is code: predict() computes the exact wrong answer the bug gives (fraction.js rationals).
import Fraction from "fraction.js";
import { itemText } from "./items";
import type { Item, Rule } from "./types";

const xy = (i: Item) => [new Fraction(i.a), new Fraction(i.b)];
// Written-form guards: a fraction bug needs a written fraction, a decimal bug needs two written decimals.
const fr = (i: Item) => i.a.includes("/") || i.b.includes("/");
const dec = (i: Item) => i.a.includes(".") && i.b.includes(".");
const places = (s: string) => s.split(".")[1]?.length ?? 0;
const maxPlaces = (i: Item) => Math.max(places(i.a), places(i.b));
const digits = (s: string) => new Fraction(s.replace(".", "")); // "0.25" -> 25
const PLACE = ["one", "tenth", "hundredth", "thousandth"];
const inUnits = (s: string) => `${digits(s).toFraction()} ${PLACE[places(s)]}s`; // "0.45" -> "45 hundredths"
const pm = (i: Item, u: bigint, v: bigint) => (i.op === "add" ? u + v : u - v);
/** The operand with more (or fewer) decimal places; null if not two decimals or the places tie. */
const byPlaces = (i: Item, more: boolean) =>
  dec(i) && places(i.a) !== places(i.b) ? new Fraction(places(i.a) > places(i.b) === more ? i.a : i.b) : null;
// Compare reteach never writes the operands: one of them is the answer.
const placeValue = (i: Item) =>
  `Say both by place value: ${inUnits(i.a)} and ${inUnits(i.b)}. Renamed as ${PLACE[maxPlaces(i)]}s, which one sits further right on a number line?`;

const BUGS: Rule[] = [
  {
    id: "across",
    name: "Adds the tops and adds the bottoms",
    ops: ["add", "sub"],
    tool: "bars",
    cues: ["add the tops", "added the tops", "add the bottoms", "added the bottoms", "tops and bottoms", "top and bottom", "numerators and denominators", "straight across"],
    predict: (i) => {
      const [x, y] = xy(i);
      const d = pm(i, x.d, y.d);
      return fr(i) && d > 0 ? new Fraction(pm(i, x.n, y.n), d) : null;
    },
    reteach: (i) => `Draw bars for ${i.a} and ${i.b}. Are their pieces the same size? What could you cut both bars into so the pieces match before you work out ${itemText(i)}?`,
  },
  {
    id: "keep-bigger-den",
    name: "Combines the tops but keeps the bigger bottom",
    ops: ["add", "sub"],
    tool: "bars",
    cues: ["kept the bigger", "keep the bigger", "kept the bottom", "keep the bottom", "same bottom", "just the tops", "only the tops"],
    predict: (i) => {
      const [x, y] = xy(i);
      return fr(i) && x.d !== y.d ? new Fraction(pm(i, x.n, y.n), x.d > y.d ? x.d : y.d) : null;
    },
    reteach: (i) => `In ${itemText(i)} the bottoms are different. If you keep only the bigger bottom, what happens to the pieces of the other fraction? Which bottom number would fit both bars?`,
  },
  {
    id: "mul-keep-den",
    name: "Multiplies the tops but keeps the bottom, like adding",
    ops: ["mul"],
    tool: "bars",
    cues: ["kept the bottom", "keep the bottom", "same bottom", "bottom stays", "like adding", "just the tops", "only the tops"],
    predict: (i) => {
      const [x, y] = xy(i);
      return fr(i) && x.d === y.d && x.d > 1 ? new Fraction(x.n * y.n, x.d) : null;
    },
    reteach: (i) => `${itemText(i)} means ${i.a} of ${i.b}. Shade ${i.b} of a bar, then take ${i.a} of just the shaded part: are the new pieces the same size as before?`,
  },
  {
    id: "flip-in-multiply",
    name: "Flips the second fraction even when multiplying",
    ops: ["mul"],
    tool: "bars",
    cues: ["keep change flip", "flipped", "flip", "reciprocal", "upside down"],
    predict: (i) => {
      const [x, y] = xy(i);
      return fr(i) ? x.mul(y.inverse()) : null;
    },
    reteach: (i) => `Flipping is a step for dividing. Is ${itemText(i)} asking you to divide, or to find ${i.a} of ${i.b}? Should the answer be more or less than ${i.b}?`,
  },
  {
    id: "mult-instead-of-div",
    name: "Multiplies instead of dividing",
    ops: ["div"],
    tool: "bars",
    cues: ["half of", "third of", "quarter of", "times", "multiply", "multiplied"],
    predict: (i) => {
      const [x, y] = xy(i);
      return fr(i) ? x.mul(y) : null;
    },
    reteach: (i) => `Is ${itemText(i)} the same as ${i.a} × ${i.b}? Use the bars: what times ${i.b} makes ${i.a}?`,
  },
  {
    id: "invert-first",
    name: "Flips the first number instead of the second",
    ops: ["div"],
    tool: "line",
    cues: ["flipped the first", "flip the first", "flipped", "flip", "reciprocal", "upside down"],
    predict: (i) => {
      const [x, y] = xy(i);
      return fr(i) ? x.inverse().mul(y) : null;
    },
    reteach: (i) => `In ${itemText(i)}, which number are you dividing by? That is the one to flip. On a number line, should the answer land left or right of ${i.a}?`,
  },
  {
    id: "whole-by-den",
    name: "Divides the whole number by the bottom number",
    ops: ["div"],
    tool: "bars",
    cues: ["divided by", "by the bottom", "by the denominator", "bottom number", "divide"],
    predict: (i) => {
      const w = [i.a, i.b].find((s) => /^\d+$/.test(s));
      const f = [i.a, i.b].find((s) => s.includes("/"));
      return w && f ? new Fraction(w).div(new Fraction(f).d) : null;
    },
    reteach: (i) => `In ${itemText(i)}, which number is being divided up? Draw ${i.a} with bars and divide it by ${i.b}: is the result more or less than ${i.a}?`,
  },
  {
    id: "longer-decimal",
    name: "Thinks a decimal with more digits is larger",
    ops: ["compare"],
    tool: "line",
    cues: ["more digits", "bigger than 5", "more numbers", "more decimal places", "longer"],
    predict: (i) => byPlaces(i, true),
    reteach: placeValue,
  },
  {
    id: "shorter-decimal",
    name: "Thinks tenths always beat hundredths",
    ops: ["compare"],
    tool: "line",
    cues: ["tenths", "fewer digits", "less digits", "shorter", "hundredths are smaller"],
    predict: (i) => byPlaces(i, false),
    reteach: placeValue,
  },
  {
    id: "bigger-den-bigger",
    name: "Thinks a bigger bottom number makes a bigger fraction",
    ops: ["compare"],
    tool: "bars",
    cues: ["bigger bottom", "bottom is bigger", "bigger denominator", "larger denominator", "bigger number on the bottom", "more pieces"],
    predict: (i) => {
      const [x, y] = xy(i);
      return i.a.includes("/") && i.b.includes("/") && x.d !== y.d ? (x.d > y.d ? x : y) : null;
    },
    reteach: (i) => {
      const [x, y] = xy(i);
      return `Cut one bar into ${x.d} equal pieces and a same-size bar into ${y.d}. Which bar has the bigger pieces? Now count how many pieces each fraction takes.`;
    },
  },
  {
    id: "decimal-right-align",
    name: "Lines up the last digits instead of the decimal points",
    ops: ["add"],
    tool: "line",
    cues: ["lined up", "line up", "last digit", "on the right", "ignored the point", "ignore the point"],
    predict: (i) => (dec(i) && places(i.a) !== places(i.b) ? digits(i.a).add(digits(i.b)).div(10 ** maxPlaces(i)) : null),
    reteach: (i) => `Before adding ${i.a} and ${i.b}, write both as ${PLACE[maxPlaces(i)]}s. Which digits should sit under each other: the last ones, or the ones in the same place?`,
  },
  {
    id: "decimal-mult-places",
    name: "Keeps one factor's decimal places when multiplying",
    ops: ["mul"],
    tool: "line",
    cues: ["decimal places", "same place", "kept the decimal", "keep the decimal", "put the point", "tenths times tenths"],
    predict: (i) => (dec(i) ? digits(i.a).mul(digits(i.b)).div(10 ** maxPlaces(i)) : null),
    reteach: (i) => `${itemText(i)} means ${i.a} of ${i.b}. How big is one ${PLACE[places(i.a)]} of one ${PLACE[places(i.b)]}? Should the answer be more or less than ${i.b}?`,
  },
];

/** ~12 executable misconceptions over exact rationals. predict() is null outside rule.ops, so callers never re-check the op. */
export const RULES: Rule[] = BUGS.map((r) => ({ ...r, predict: (i) => (r.ops.includes(i.op) ? r.predict(i) : null) }));

/** Lookup by rule id. */
export const RULE: Record<string, Rule> = Object.fromEntries(RULES.map((r) => [r.id, r]));

/** The correct answer (for "compare": the larger operand). */
export function solve(item: Item): Fraction {
  const [x, y] = xy(item);
  return item.op === "compare" ? (x.gt(y) ? x : y) : x[item.op](y);
}

/** True if rule `id` predicts exactly `answer` on `item`. */
export function reproduces(id: string, item: Item, answer: Fraction | null): boolean {
  return answer !== null && !!RULE[id].predict(item)?.equals(answer);
}

/** Ids of all rules that reproduce `answer` on `item` ([] when the answer is right). */
export function candidates(item: Item, answer: Fraction): string[] {
  return answer.equals(solve(item)) ? [] : RULES.filter((r) => reproduces(r.id, item, answer)).map((r) => r.id);
}

/** Rules still in play: the candidates, or every rule for item.op when no rule reproduces the answer. */
export function hypotheses(item: Item, candidates: string[]): string[] {
  return candidates.length ? candidates : RULES.filter((r) => r.ops.includes(item.op)).map((r) => r.id);
}
