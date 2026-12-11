// The answer-leak filter for tutor replies.
import type Fraction from "fraction.js";
import { parse } from "./frac";

// Mixed numbers ("1 1/2", fraction part captured so "6 1/12" still exposes 1/12), fractions ("3 / 8"), decimals (".5", "0.375"), integers.
const NUMBER = /(?:\d+\s+)?(\d+\s*\/\s*\d+)|\d*\.\d+|\d+/g;

/** True if any number written in `text` equals `answer`. */
// shortcut: number words like 'one twelfth' are not caught; add a word-number pass if red-teaming finds leaks
export function leaks(text: string, answer: Fraction): boolean {
  return [...text.matchAll(NUMBER)].some((m) => [m[0], m[1]].some((s) => s !== undefined && !!parse(s)?.equals(answer)));
}
