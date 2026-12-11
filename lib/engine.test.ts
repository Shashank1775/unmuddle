import assert from "node:assert/strict";
import test from "node:test";
import Fraction from "fraction.js";
import { candidates, RULES, solve } from "./bugrules";
import { ITEM, ITEMS, PROBES } from "./items";
import { leaks } from "./leak";
import { eig, nextProbe, prior, SURE, update } from "./probe";

const { p1, q1 } = ITEM;
const DEMO = ["mult-instead-of-div", "whole-by-den"];

test("two rules reproduce 3 on 1/2 ÷ 6", () => {
  assert.deepEqual(new Set(candidates(p1, new Fraction(3))), new Set(DEMO));
});

test("every rule is a real bug on some practice item", () => {
  for (const r of RULES) assert.ok(ITEMS.some((i) => !!r.predict(i) && !r.predict(i)!.equals(solve(i))), r.id);
});

test("probe q1 separates the demo rules", () => {
  const b = prior(p1, DEMO, DEMO[0]);
  assert.equal(nextProbe(b, [])?.id, "q1");
  assert.ok(eig(b, q1) > 0.5);
  assert.ok(update(b, q1, new Fraction("3/2"))[DEMO[0]] >= SURE);
  const other = update(b, q1, null);
  assert.ok(other[DEMO[0]] > other[DEMO[1]]);
});

test("reteach templates never leak the answer; the filter catches written numbers", () => {
  for (const r of RULES)
    for (const i of [...ITEMS, ...PROBES]) if (r.predict(i)) assert.ok(!leaks(r.reteach(i), solve(i)), `${r.id} on ${i.id}`);
  assert.ok(leaks("it is 1/12", new Fraction("1/12")));
  assert.ok(leaks("try 0.5", new Fraction("1/2")));
});
