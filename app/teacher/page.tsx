"use client";

import { useEffect, useState } from "react";
import { MathText, marked } from "@/components/Text";
import { RULE, solve } from "@/lib/bugrules";
import { parse } from "@/lib/frac";
import { ITEM, ITEMS, itemText } from "@/lib/items";
import { SEED } from "@/lib/seed";
import { clearAttempts, loadAttempts, onAttemptsChange } from "@/lib/store";
import type { Attempt } from "@/lib/types";
import styles from "./pulse.module.css";

// Rows for attempts without a rule; these keys never collide with rule ids.
const UNSURE = "unsure";
const CORRECT = "correct";

const rowOf = (a: Attempt) => a.ruleId ?? (parse(a.answer)?.equals(solve(ITEM[a.itemId])) ? CORRECT : UNSURE);
const label = (row: string) => RULE[row]?.name ?? (row === CORRECT ? "Correct" : "Not sure yet");
const students = (list: Attempt[]) => new Set(list.map((a) => a.student)).size;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Attempts saved under an item id that no longer exists would crash solve().
const known = (list: Attempt[]) => list.filter((a) => ITEM[a.itemId]);

type Pick = { row: string; item: string | null }; // item null = the whole row

export default function TeacherPage() {
  const [live, setLive] = useState<Attempt[]>([]);
  const [fresh, setFresh] = useState<string | null>(null); // newest attempt that arrived from another tab
  const [pick, setPick] = useState<Pick | null>(null);

  useEffect(() => {
    setLive(known(loadAttempts()));
    return onAttemptsChange((next) => {
      const ok = known(next);
      setLive(ok);
      const a = ok.at(-1);
      if (!a) return;
      setFresh(a.id);
      setPick({ row: rowOf(a), item: a.itemId });
    });
  }, []);

  // A teacher's pick brings the panel into view; a live arrival only selects, so the page never jumps on its own.
  const choose = (p: Pick) => {
    setPick(p);
    document.getElementById("group")?.scrollIntoView({ block: "start" });
  };

  const all = [...SEED, ...live].map((a) => ({ ...a, row: rowOf(a) }));
  const liveIds = new Set(live.map((a) => a.id));
  const of = (row: string, item: string | null = null) => all.filter((a) => a.row === row && (!item || a.itemId === item));
  const rows = [...Object.keys(RULE).sort((x, y) => students(of(y)) - students(of(x))), UNSURE, CORRECT].filter((r) => of(r).length);
  const max = Math.max(...rows.flatMap((r) => ITEMS.map((i) => of(r, i.id).length)));

  const total = students(all);
  const flagged = students(all.filter((a) => a.ruleId));
  const top = rows[0];

  const sel = pick && of(pick.row, pick.item).length ? pick : { row: top, item: null };
  const group = of(sel.row, sel.item);
  const rule = RULE[sel.row];
  const askItem = sel.item ? ITEM[sel.item] : ITEMS.reduce((b, i) => (of(sel.row, i.id).length > of(sel.row, b.id).length ? i : b));

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pt-6">
        <div className="max-w-3xl">
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Class map</h1>
          <p className="mt-4 text-xl leading-relaxed">
            {plural(total, "student")} and {plural(all.length, "attempt")}. {flagged} of them ({Math.round((100 * flagged) / total)}%)
            have steps that match a known mistake. Most common: <span className="font-semibold text-hypo">{label(top)}</span>,{" "}
            {plural(students(of(top)), "student")}.
          </p>
          <p className="mt-2 text-ink-soft">Synthetic demo class of {students(SEED)} students, plus live attempts from this browser.</p>
        </div>
        {live.length > 0 && (
          <button
            className="btn-quiet"
            onClick={() => {
              clearAttempts(); // the storage event only fires in other tabs, so update this one by hand
              setLive([]);
            }}
          >
            Clear live attempts
          </button>
        )}
      </header>

      <div className="sheet mt-8 overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-left">
          <caption className="sr-only">Students whose steps match each mistake, per problem. Select a row or a cell to see its reteach group.</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 bg-sheet px-4 pb-3 align-bottom text-sm font-semibold text-ink-soft">
                Steps that match
              </th>
              <th scope="col" className="px-3 pb-3 align-bottom text-sm font-semibold text-ink-soft">
                Students
              </th>
              {ITEMS.map((i) => (
                <th key={i.id} scope="col" className="min-w-[4.5rem] px-1.5 pb-3 pt-5 text-center align-bottom text-sm font-normal leading-snug">
                  <MathText text={itemText(i)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isRule = !!RULE[row];
              return (
                <tr key={row}>
                  <th scope="row" className="sticky left-0 z-10 min-w-44 border-t border-rule bg-sheet p-1 sm:min-w-64">
                    <button
                      aria-pressed={sel.row === row && !sel.item}
                      onClick={() => choose({ row, item: null })}
                      className={`w-full rounded-md px-3 py-1.5 text-left leading-snug hover:bg-paper aria-pressed:bg-paper ${isRule ? "" : "text-ink-soft"}`}
                    >
                      {label(row)}
                    </button>
                  </th>
                  <td className="math border-t border-rule px-3 text-center text-lg text-ink-soft">{students(of(row))}</td>
                  {ITEMS.map((i) => {
                    const cell = of(row, i.id);
                    const share = cell.length / max;
                    const hot = cell.some((a) => a.id === fresh);
                    return (
                      <td key={i.id} className="border-t border-rule p-1">
                        {cell.length > 0 && (
                          <button
                            key={hot ? fresh : "cell"} // a new key remounts the button, so the pulse replays per arrival
                            aria-pressed={sel.row === row && sel.item === i.id}
                            aria-label={`${plural(cell.length, "attempt")}: ${label(row)}, ${itemText(i)}`}
                            onClick={() => choose({ row, item: i.id })}
                            style={{
                              background: `color-mix(in oklab, var(--color-${isRule ? "hypo" : "ink-soft"}) ${Math.round(12 + 73 * share)}%, var(--color-sheet))`,
                            }}
                            className={`math block h-10 w-full rounded-md text-lg font-bold aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 ${
                              share > 0.5 ? "text-sheet" : isRule ? "text-hypo" : "text-ink"
                            } ${hot ? styles.pulse : ""}`}
                          >
                            {cell.length}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="group" aria-live="polite" className="sheet mt-6 p-5 sm:p-7">
        <h2 id="group" className="font-display text-2xl font-bold">
          Reteach group
        </h2>
        <p className="mt-1 text-lg">
          <span className={`font-semibold ${rule ? "text-hypo" : "text-ink-soft"}`}>{label(sel.row)}</span>
          {sel.item && (
            <>
              {" "}on <MathText text={itemText(ITEM[sel.item])} />
            </>
          )}
        </p>
        <p className="mt-1 text-ink-soft">{new Intl.ListFormat("en").format([...new Set(group.map((a) => a.student))])}</p>
        {rule && (
          <p className="mt-5 max-w-3xl border-l-4 border-hypo pl-4 text-lg">
            <span className="font-semibold">Ask the group: </span>
            {rule.reteach(askItem)}
          </p>
        )}
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {group.map((a) => (
            <li key={a.id} className="rounded-lg border border-rule p-4">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-ink-soft">
                <span className="font-semibold text-ink">{a.student}</span>
                {liveIds.has(a.id) && <span className="rounded bg-ink px-1.5 text-xs font-semibold text-paper">Live</span>}
                <span>
                  <MathText text={itemText(ITEM[a.itemId])} /> answered <MathText text={a.answer} />
                </span>
                {rule && (
                  <span className="ml-auto text-sure">
                    reproduced {a.reproduced} of {a.asked}
                  </span>
                )}
              </div>
              <q className="mt-2 block text-lg">{marked(a.explanation, a.evidence)}</q>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
