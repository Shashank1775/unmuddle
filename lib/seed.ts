// The synthetic demo class for /teacher: 25 anonymous students, written for this project. Deterministic (no randomness).
import { candidates, RULE, solve } from "./bugrules";
import { parse } from "./frac";
import { ITEM } from "./items";
import type { Attempt } from "./types";

// [student, rule (null = correct or not sure yet), item, explanation, evidence quote, typed answer for not-sure-yet rows]
type Row = [string, string | null, string, string, string | null, string?];

const ROWS: Row[] = [
  ["S01", "mult-instead-of-div", "p1", "i took half of 6 and thats 3", "half of 6"],
  ["S01", "mult-instead-of-div", "p7", "you multiply them so 1 times 1 and 2 times 4", "you multiply them"],
  ["S02", "mult-instead-of-div", "p1", "6 cut in half is 3", "cut in half"],
  ["S03", "mult-instead-of-div", "p1", "1/2 times 6 is 3", "1/2 times 6"],
  ["S03", "decimal-mult-places", "p9", "3 times 2 is 6 and it stays in the tenths", "stays in the tenths"],
  ["S04", "mult-instead-of-div", "p1", "its half of the 6 so 3 i think", "half of the 6"],
  ["S05", "mult-instead-of-div", "p7", "i multiplyed across and got 1/8", "multiplyed across"],
  ["S05", "flip-in-multiply", "p4", "keep change flip so its 2/5 times 5/3", "keep change flip"],
  ["S06", "whole-by-den", "p1", "6 divided by the 2 on the bottom is 3", "divided by the 2 on the bottom"],
  ["S07", "whole-by-den", "p1", "i did 6 divided by 2 cuz 2 is the bottom number", "2 is the bottom number"],
  ["S08", "invert-first", "p1", "flip the 1/2 so its 2 and then 2 times 6", "flip the 1/2"],
  ["S08", "invert-first", "p7", "flip the first one and multiply", "flip the first one"],
  ["S09", "across", "p2", "add the tops and add the bottoms", "add the tops and add the bottoms"],
  ["S09", "across", "p10", "take away the tops then take away the bottoms", "take away the bottoms"],
  ["S10", "across", "p2", "1 plus 1 is 2 and 2 plus 3 is 5", "2 plus 3 is 5"],
  ["S10", "keep-bigger-den", "p10", "3 minus 1 is 2 and i kept the 4 becuase its bigger", "kept the 4 becuase its bigger"],
  ["S11", "across", "p2", "i just went straight across", "straight across"],
  ["S12", "mul-keep-den", "p4", "2 times 3 is 6 and the bottom stays 5 like when you add", "the bottom stays 5"],
  ["S13", "longer-decimal", "p3", "0.45 is bigger becuase 45 is more than 5", "45 is more than 5"],
  ["S13", "decimal-right-align", "p6", "i lined up the numbers on the right and added", "lined up the numbers on the right"],
  ["S14", "longer-decimal", "p3", "it has more digits so its bigger", "more digits"],
  ["S15", "longer-decimal", "p3", "0.45 is longer", "longer"],
  ["S16", "longer-decimal", "p3", "two numbers after the dot is more then one", "two numbers after the dot"],
  ["S17", "bigger-den-bigger", "p5", "4 is bigger than 3 so 1/4 is bigger", "4 is bigger than 3"],
  ["S18", "bigger-den-bigger", "p5", "fourths have more peices", "more peices"],
  ["S19", "bigger-den-bigger", "p5", "bigger number on the bottom means its more", "bigger number on the bottom"],
  ["S20", "shorter-decimal", "p8", "0.4 is tenths and tenths are bigger than hundreths", "tenths are bigger than hundreths"],
  ["S21", null, "p1", "i turned 6 into 1/6 and multiplied", null],
  ["S22", null, "p5", "thirds are bigger peices than fourths", null],
  ["S23", null, "p6", "lined up the dots then added", null],
  ["S24", null, "p2", "i timesed them i think?", null, "1/6"],
  ["S25", null, "p7", "i dont really know how to divide these", null, "4"],
];

export const SEED: Attempt[] = ROWS.map(([student, ruleId, itemId, explanation, evidence, typed], i) => {
  const item = ITEM[itemId];
  const wrong = ruleId ? RULE[ruleId].predict(item) : typed ? parse(typed) : null;
  if (process.env.NODE_ENV !== "production") {
    if (evidence && !explanation.includes(evidence)) throw new Error(`seed ${student}: evidence is not in the explanation`);
    if ((ruleId || typed) && (!wrong || wrong.equals(solve(item)))) throw new Error(`seed ${student}: no wrong answer on ${itemId}`);
  }
  const f = wrong ?? solve(item);
  // Confirmed rules needed a probe (2 of 2) only when another rule also reproduced the first answer.
  const reproduced = ruleId ? (candidates(item, f).length > 1 ? 2 : 1) : 0;
  return {
    id: `${student}-${itemId}`,
    student,
    at: Date.UTC(2026, 11, 10, 14) + i * 97_000,
    itemId,
    answer: item.a.includes(".") ? f.toString() : f.toFraction(), // typed in the item's own notation
    explanation,
    ruleId,
    evidence,
    reproduced,
    asked: Math.max(reproduced, 1),
  };
});
