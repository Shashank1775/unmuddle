import Fraction from "fraction.js";

/** The one parser for typed numbers: "3/8", " 3 / 8 ", "1 1/2", "0.375", ".5", "6". Null if not a number. */
export function parse(s: string): Fraction | null {
  try {
    return new Fraction(s.trim().replace(/\s*\/\s*/g, "/"));
  } catch {
    return null;
  }
}
