import Link from "next/link";
import type { ReactNode } from "react";
import FractionBars from "@/components/FractionBars";
import { MathText } from "@/components/Text";
import { RULE, RULES } from "@/lib/bugrules";
import { ITEM, itemText } from "@/lib/items";

// The demo: two different rules give the same wrong answer to 1/2 ÷ 6, and the probe 3/4 ÷ 2 tells them apart.
const PAIR = [RULE["mult-instead-of-div"], RULE["whole-by-den"]];
const { p1, q1 } = ITEM;
const wrong = PAIR[0].predict(p1)!.toFraction();

const STEPS: [string, ReactNode][] = [
  [
    "Find the rules that explain the answer",
    <>
      Each of {RULES.length} common fraction and decimal mistakes is written as code that works out the exact wrong answer it
      gives. For <MathText text={itemText(p1)} />, two of them give {wrong}.
    </>,
  ],
  [
    "Ask the one question that tells them apart",
    <>
      On <MathText text={itemText(q1)} />, the first gives <MathText text={PAIR[0].predict(q1)!.toFraction()} /> and the second
      gives <MathText text={PAIR[1].predict(q1)!.toFraction()} />. The student&apos;s answer settles it.
    </>,
  ],
  [
    "Reteach with fraction bars or a number line",
    "The tutor asks instead of tells. A hint that contains the answer is blocked and swapped for a written one.",
  ],
];

export default function Home() {
  return (
    <>
      <figure className="sheet graph mt-4 grid overflow-hidden md:grid-cols-[minmax(0,1fr)_18rem]">
        <p className="math px-6 py-10 text-6xl font-bold sm:px-12 sm:text-8xl md:py-20">
          <MathText text={itemText(p1)} /> ={" "}
          <span className="relative inline-block px-[0.2em]">
            {wrong}
            {/* A teacher's pen loop around the answer. */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
              <path
                d="M60 -2C88 0 103 27 101 55C99 86 72 104 44 101C14 98 -3 74 0 45C3 17 30 -5 68 2"
                fill="none"
                strokeWidth={3}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-hypo"
              />
            </svg>
          </span>
        </p>
        <figcaption className="flex flex-col justify-center border-t-2 border-hypo/40 bg-sheet/85 px-6 py-6 md:border-l-2 md:border-t-0">
          <ul className="space-y-6">
            {PAIR.map((r) => (
              <li key={r.id} className="text-hypo">
                <span className="block font-semibold leading-snug">{r.name}</span>
                <span className="text-ink-soft">gives</span> <MathText text={r.predict(p1)!.toFraction()} />
              </li>
            ))}
          </ul>
        </figcaption>
      </figure>

      <section className="mt-12 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-end">
        <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Two different mistakes give the same {wrong}.
        </h1>
        <div>
          <p className="text-xl leading-relaxed">
            Unmuddle asks one more question to find out which, then helps without giving the answer away.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/learn" className="btn">
              Try a problem
            </Link>
            <Link href="/teacher" className="btn-quiet">
              Open the class map
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="how" className="mt-24 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h2 id="how" className="font-display text-3xl font-bold">
            How it works
          </h2>
          <ol className="mt-8 space-y-8">
            {STEPS.map(([title, body], k) => (
              <li key={k} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3">
                <span className="math text-3xl font-bold text-hypo">{k + 1}</span>
                <div>
                  <h3 className="font-display text-xl font-bold">{title}</h3>
                  <p className="mt-1 text-ink-soft">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <figure className="sheet self-start p-6 sm:p-8">
          <figcaption className="mb-6 text-lg">
            <span className="text-ink-soft">First question for a student who multiplied: </span>
            {PAIR[0].reteach(p1)}
          </figcaption>
          <FractionBars values={[p1.a]} />
        </figure>
      </section>

      <p className="mt-20 max-w-3xl border-t border-rule pt-6 text-ink-soft">
        The AI can only choose among rules the code already matched, and its quote has to appear word for word in what the
        student wrote. <Link href="/about" className="font-semibold text-ink underline">What the AI does and does not do</Link>
      </p>
    </>
  );
}
