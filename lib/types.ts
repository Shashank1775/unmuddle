// Shared data shapes. Frozen: owned by the lead; builders import, never redefine.
import type Fraction from "fraction.js";

export type Op = "add" | "sub" | "mul" | "div" | "compare";

/** One question. Operands are written exactly as shown to the student, in lowest terms ("1/2", "6", "0.45").
 *  For "compare" the student answers with the operand they think is larger. */
export type Item = { id: string; op: Op; a: string; b: string };

/** An executable misconception: predict() computes the wrong answer this bug produces, or null if it does not apply. */
export type Rule = {
  id: string;
  name: string; // child-safe description of the step, e.g. "Adds the tops and adds the bottoms"
  ops: Op[];
  predict: (item: Item) => Fraction | null;
  cues: string[]; // lowercase phrases that signal this bug in an explanation (offline evidence)
  reteach: (item: Item) => string; // template Socratic question; never states the item's answer
  tool: "bars" | "line"; // manipulative that fits the reteach
};

/** rule id -> probability, sums to 1 */
export type Belief = Record<string, number>;

/** Longest explanation or chat turn in characters: the inputs' maxLength and both routes' 400 check. */
export const MAX_CHARS = 600;

export type DiagnoseRequest = { itemId: string; answer: string; explanation: string };
export type Diagnosis = {
  candidates: string[]; // ids of rules whose predict() reproduces the answer (computed server-side)
  pick: string | null; // one of the hypotheses (candidates, or every rule for the item's op when candidates is empty), or null = "Neither / not sure yet"
  evidence: string | null; // verbatim substring of the explanation backing pick (checked in code)
  source: "llm" | "offline";
};

export type Turn = { role: "tutor" | "student"; text: string };
export type TutorRequest = { itemId: string; ruleId: string | null; history: Turn[] };
export type TutorReply = { text: string; source: "llm" | "template"; blocked: boolean }; // blocked: LLM reply leaked the answer and was replaced

/** One finished student attempt. Persisted in localStorage by /learn, shown on /teacher (seeded ones come from lib/seed.ts). */
export type Attempt = {
  id: string;
  student: string; // anonymous label: "S07" for seeded students, "This browser" for live ones
  at: number; // epoch ms
  itemId: string;
  answer: string; // as typed
  explanation: string;
  ruleId: string | null; // null = answered correctly, or not sure yet
  evidence: string | null;
  reproduced: number; // how many of the student's answers this rule reproduced...
  asked: number; // ...out of how many answers (original + probes)
};
