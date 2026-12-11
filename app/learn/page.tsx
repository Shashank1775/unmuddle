"use client";

import { useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import FractionBars from "@/components/FractionBars";
import NumberLine from "@/components/NumberLine";
import { MathText, marked } from "@/components/Text";
import { RULE, reproduces, solve } from "@/lib/bugrules";
import { parse } from "@/lib/frac";
import { ITEMS, itemText } from "@/lib/items";
import { SURE, eig, nextProbe, prior, update } from "@/lib/probe";
import { saveAttempt } from "@/lib/store";
import { MAX_CHARS, type Attempt, type Belief, type DiagnoseRequest, type Diagnosis, type Item, type Turn, type TutorReply, type TutorRequest } from "@/lib/types";

const HINT = "Type a number like 3/8, 1 1/2 or 0.375.";
const EXPLAIN = "Add a few words about how you got it.";
const UNREACHABLE = "Couldn't reach Unmuddle. Check your connection and try again.";
const MAX_REPLIES = 4;

type Answer = { item: Item; answer: string }; // answers[0] is the problem itself, the rest are probes
type Note = Turn & Partial<TutorReply>;

/** The top hypothesis if it is sure (else null), and how many of the student's answers it reproduces. */
function verdict(belief: Belief, answers: Answer[]) {
  const [id, p] = Object.entries(belief).reduce((a, b) => (b[1] > a[1] ? b : a));
  const k = answers.filter((a) => reproduces(id, a.item, parse(a.answer))).length;
  return { ruleId: p >= SURE ? id : null, k, n: answers.length };
}

/** Enter submits; Shift+Enter keeps a new line. */
function enterSubmits(e: KeyboardEvent<HTMLTextAreaElement>) {
  if (e.key !== "Enter" || e.shiftKey) return;
  e.preventDefault();
  e.currentTarget.form?.requestSubmit();
}

export default function LearnPage() {
  const [i, setI] = useState(0);
  return (
    <>
      <h1 className="sr-only">Practice</h1>
      {/* key: a new problem starts from fresh state */}
      <Session key={i} item={ITEMS[i]} number={i + 1} next={() => setI((i + 1) % ITEMS.length)} />
    </>
  );
}

function Session({ item, number, next }: { item: Item; number: number; next: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [d, setD] = useState<Diagnosis | null>(null);
  const [belief, setBelief] = useState<Belief>({});
  const [q, setQ] = useState<Item | null>(null);
  const [chat, setChat] = useState<Note[]>([]);

  const right = answers.length > 0 && !d; // only a correct answer is recorded without a diagnosis
  const v = d && !q ? verdict(belief, answers) : null; // set once probing is over
  const ruleId = v?.ruleId ?? null;
  const replies = chat.filter((t) => t.role === "student").length;

  async function post<T>(label: string, url: string, body: DiagnoseRequest | TutorRequest): Promise<T | null> {
    setBusy(label);
    setError(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(`${url} ${res.status}`);
      return await res.json();
    } catch {
      setError(UNREACHABLE);
      return null;
    } finally {
      setBusy(null);
    }
  }

  function save(rest: Pick<Attempt, "answer" | "explanation" | "ruleId" | "evidence" | "reproduced" | "asked">) {
    saveAttempt({ id: crypto.randomUUID(), student: "This browser", at: Date.now(), itemId: item.id, ...rest });
  }

  /** Reads the answer box. Shows the typing hint and returns null when it isn't a number. */
  function readAnswer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const answer = String(form.get("answer")).trim();
    const value = parse(answer);
    setError(value ? null : HINT);
    return value && !busy ? { answer, value, form } : null;
  }

  async function ask(ruleId: string | null, history: Note[]) {
    const reply = await post<TutorReply>("Thinking of a good question…", "/api/tutor", { itemId: item.id, ruleId, history });
    if (reply) setChat([...history, { role: "tutor", ...reply }]);
    return reply !== null;
  }

  /** Takes in a new belief and answer list; when no probe is worth asking, records the attempt and starts the tutor. */
  function step(diag: Diagnosis, b: Belief, list: Answer[], because: string) {
    const probe = nextProbe(b, list.slice(1).map((a) => a.item.id));
    setBelief(b);
    setAnswers(list);
    setQ(probe);
    if (probe) return;
    const { ruleId, k, n } = verdict(b, list);
    const evidence = ruleId && diag.pick === ruleId ? diag.evidence : null;
    save({ answer: list[0].answer, explanation: because, ruleId, evidence, reproduced: k, asked: n });
    ask(ruleId, []);
  }

  async function check(e: FormEvent<HTMLFormElement>) {
    const read = readAnswer(e);
    if (!read) return;
    const because = String(read.form.get("because")).trim();
    if (!because) return setError(EXPLAIN);
    setExplanation(because);
    if (read.value.equals(solve(item))) {
      setAnswers([{ item, answer: read.answer }]);
      return save({ answer: read.answer, explanation: because, ruleId: null, evidence: null, reproduced: 0, asked: 1 });
    }
    const diag = await post<Diagnosis>("Reading your explanation…", "/api/diagnose", {
      itemId: item.id,
      answer: read.answer,
      explanation: because,
    });
    if (!diag) return;
    setD(diag);
    step(diag, prior(item, diag.candidates, diag.pick), [{ item, answer: read.answer }], because);
  }

  function answerProbe(e: FormEvent<HTMLFormElement>) {
    const read = readAnswer(e);
    if (!read || !d || !q) return;
    step(d, update(belief, q, read.value), [...answers, { item: q, answer: read.answer }], explanation);
  }

  async function reply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const text = String(new FormData(form).get("reply")).trim();
    if (text && !busy && (await ask(ruleId, [...chat, { role: "student", text }]))) form.reset();
  }

  return (
    <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
      <section aria-label="Worksheet" className="sheet overflow-hidden">
        <div className="graph border-b border-rule px-6 pb-10 pt-6 sm:px-10">
          <p className="text-sm font-semibold text-ink-soft">
            Problem {number} of {ITEMS.length}
          </p>
          <p className={`mt-8 text-4xl font-bold ${item.op === "compare" ? "sm:text-5xl" : "sm:text-6xl"}`}>
            <MathText text={itemText(item)} />
          </p>
        </div>

        <div className="space-y-8 px-6 py-7 sm:px-10">
          {answers.length === 0 ? (
            <AnswerForm onSubmit={check} busy={!!busy} error={error}>
              <label className="grid min-w-60 flex-1 grid-rows-[auto_1fr] gap-1.5">
                <span className="font-semibold">Because…</span>
                <textarea
                  name="because"
                  rows={2}
                  maxLength={MAX_CHARS}
                  readOnly={!!busy}
                  onKeyDown={enterSubmits}
                  placeholder="How did you get it?"
                  className="field resize-none"
                />
              </label>
            </AnswerForm>
          ) : (
            <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-[auto_minmax(0,1fr)]">
              <div>
                <dt className="text-sm font-semibold text-ink-soft">Your answer</dt>
                <dd className={`text-4xl font-bold ${right ? "text-sure" : ""}`}>
                  <MathText text={answers[0].answer} />
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-ink-soft">Because…</dt>
                <dd className="mt-1 text-xl">{marked(explanation, d?.evidence ?? null)}</dd>
              </div>
            </dl>
          )}

          {right && (
            <div className="flex flex-wrap items-center gap-5">
              <p className="font-display text-3xl font-bold text-sure">That&apos;s right.</p>
              <button autoFocus className="btn" onClick={next}>
                Next problem
              </button>
            </div>
          )}

          {answers.slice(1).map((a) => (
            <div key={a.item.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-rule pt-6 text-2xl">
              <MathText text={itemText(a.item)} />
              <span className="text-base text-ink-soft">You said</span>
              <span className="font-bold">
                <MathText text={a.answer} />
              </span>
            </div>
          ))}

          {q && (
            <div key={q.id} className="space-y-5 border-t border-rule pt-6">
              <p className="font-semibold text-hypo">One more question so I can be sure.</p>
              <p className="text-4xl font-bold sm:text-5xl">
                <MathText text={itemText(q)} />
              </p>
              <AnswerForm onSubmit={answerProbe} busy={!!busy} error={error} />
            </div>
          )}
        </div>
      </section>

      <aside
        aria-live="polite"
        aria-labelledby="thinking"
        className="border-t-2 border-hypo/25 pt-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l-2 lg:border-t-0 lg:pl-8 lg:pt-1"
      >
        <h2 id="thinking" className="font-display text-2xl font-bold">
          What Unmuddle is thinking
        </h2>

        {!d && (
          <p className="mt-3 text-ink-soft">
            {busy ??
              (right
                ? "Nothing to untangle here."
                : "When an answer is off, I look for the steps that would lead to it, then ask one more question to be sure.")}
          </p>
        )}

        {d && (
          <div className="mt-4 space-y-6">
            {d.source === "offline" && <p className="text-sm text-ink-soft">Offline mode: matched key words (no AI key set)</p>}

            <div>
              <h3 className="font-semibold">My guesses so far</h3>
              <ul className="mt-3 space-y-4">
                {Object.entries(belief).map(([id, p]) => (
                  <li key={id}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span>{RULE[id].name}</span>
                      <span className="math text-ink-soft">{Math.round(p * 100)}%</span>
                    </div>
                    <div aria-hidden className="mt-1.5 h-3 overflow-hidden rounded-full bg-rule/60">
                      <div
                        className={`h-full rounded-full transition-[width,background-color] duration-700 ease-out ${p >= SURE ? "bg-sure" : "bg-hypo"}`}
                        style={{ width: `${p * 100}%` }}
                      />
                    </div>
                    {id === d.pick && d.evidence && (
                      <p className="mt-1.5 text-sm text-ink-soft">
                        Your words: <span className="mark text-ink">{d.evidence}</span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {q && (
              <details className="text-sm">
                <summary className="cursor-pointer font-semibold text-hypo">Why this question?</summary>
                <p className="mt-2 text-ink-soft">Each guess predicts a different answer:</p>
                <ul className="mt-2 space-y-1.5">
                  {Object.keys(belief).map((id) => {
                    const p = RULE[id].predict(q);
                    return (
                      <li key={id} className="flex items-center justify-between gap-4">
                        <span>{RULE[id].name}</span>
                        {p ? (
                          <span className="text-lg">
                            <MathText text={p.toFraction()} />
                          </span>
                        ) : (
                          <span className="text-ink-soft">doesn&apos;t apply</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-2 text-ink-soft">
                  Expected to narrow it down by <span className="math text-ink">{eig(belief, q).toFixed(2)}</span> bits
                </p>
              </details>
            )}

            {v &&
              (v.ruleId ? (
                <div className="border-l-4 border-sure pl-4">
                  <p className="font-display text-xl font-bold text-sure">Your steps match: {RULE[v.ruleId].name}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    Consistent with this rule: reproduced {v.k} of {v.n} answers
                  </p>
                </div>
              ) : (
                <p className="font-display text-xl font-bold">Not sure yet. Let&apos;s look at it together.</p>
              ))}
          </div>
        )}
      </aside>

      {v && (
        <section aria-label="Let's look at it together" className="sheet space-y-6 px-6 py-7 sm:px-10">
          <ol aria-live="polite" className="space-y-4">
            {chat.map((t, k) =>
              t.role === "tutor" ? (
                <li key={k} className="max-w-prose">
                  {t.source === "template" && !t.blocked && <p className="text-sm font-semibold text-ink-soft">Offline hint</p>}
                  <p className="text-xl">{t.text}</p>
                  {t.blocked && <p className="mt-1 text-sm text-ink-soft">A hint that gave away the answer was replaced.</p>}
                </li>
              ) : (
                <li key={k} className="ml-auto w-fit max-w-prose rounded-lg bg-paper px-4 py-2">
                  {t.text}
                </li>
              ),
            )}
          </ol>
          {busy && <p className="text-ink-soft">{busy}</p>}
          {error && <p role="alert">{error}</p>}
          {!chat.length && !busy && error && (
            <button className="btn-quiet" onClick={() => ask(ruleId, [])}>
              Try again
            </button>
          )}

          <div className="rounded-lg border border-rule p-3 sm:p-5">
            {ruleId && RULE[ruleId].tool === "line" ? <NumberLine values={[item.a, item.b]} /> : <FractionBars values={[item.a, item.b]} />}
          </div>

          {chat.length > 0 && replies < MAX_REPLIES && (
            <form onSubmit={reply} className="flex flex-wrap items-end gap-3">
              <label className="grid min-w-60 flex-1 gap-1.5">
                <span className="font-semibold">Your reply</span>
                <input name="reply" autoComplete="off" maxLength={MAX_CHARS} className="field" />
              </label>
              <button className="btn" disabled={!!busy}>
                Send
              </button>
            </form>
          )}

          <button className="btn-quiet" onClick={next}>
            Try another problem
          </button>
        </section>
      )}
    </div>
  );
}

/** The answer box, any extra fields, the Check button and the inline message. Enter in the answer box submits. */
function AnswerForm({
  onSubmit,
  busy,
  error,
  children,
}: {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  busy: boolean;
  error: string | null;
  children?: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap gap-4">
      <label className="grid w-40 grid-rows-[auto_1fr] gap-1.5">
        <span className="font-semibold">Your answer</span>
        <input name="answer" autoFocus autoComplete="off" readOnly={busy} className="field math text-2xl" />
      </label>
      {children}
      <button className="btn self-end" disabled={busy}>
        Check
      </button>
      {error && (
        <p role="alert" className="basis-full font-semibold">
          {error}
        </p>
      )}
    </form>
  );
}
