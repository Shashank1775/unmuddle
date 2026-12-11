"use client";

import Fraction from "fraction.js";
import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { measure } from "./FractionBars";
import { MathText } from "./Text";

const ROW = 48; // px per value label; each value gets its own row so close values never overlap

export default function NumberLine({ values }: { values: string[] }) {
  const [guess, setGuess] = useState<number | null>(null); // in ticks from 0
  const { vals, lcm, max } = measure(values);
  const top = Math.ceil(max);
  // shortcut: ticks capped at 24 per unit; use labelled major ticks if items get finer
  const per = Math.min(24, lcm);
  const steps = top * per;
  const y = vals.length * ROW + 24; // the line
  const g = guess === null ? null : new Fraction(guess, per);
  const at = (x: number) => `${(x / top) * 100}%`;
  const move = (t: number) => setGuess(Math.max(0, Math.min(steps, t)));

  function click(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    move(Math.round(((e.clientX - r.left) / r.width) * steps));
  }

  function key(e: KeyboardEvent<HTMLDivElement>) {
    const t = guess ?? 0;
    const next = ({ ArrowRight: t + 1, ArrowUp: t + 1, ArrowLeft: t - 1, ArrowDown: t - 1, Home: 0, End: steps } as Record<string, number>)[e.key];
    if (next === undefined) return;
    e.preventDefault();
    move(next);
  }

  return (
    <div className="space-y-3">
      <div className="px-6">
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Your guess on a number line from 0 to ${top}, with ${values.join(" and ")} marked`}
          aria-valuemin={0}
          aria-valuemax={top}
          aria-valuenow={g?.valueOf() ?? 0}
          aria-valuetext={g?.toFraction() ?? "No guess yet"}
          onClick={click}
          onKeyDown={key}
          className="relative cursor-pointer select-none rounded-sm"
          style={{ height: y + 96 }}
        >
          <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            {vals.map(({ f, tile }, k) => (
              <line key={k} x1={at(f.valueOf())} x2={at(f.valueOf())} y1={(k + 1) * ROW} y2={y} stroke="currentColor" className={tile} strokeWidth={2} strokeDasharray="2 4" />
            ))}
            <line x1="0%" x2="100%" y1={y} y2={y} className="stroke-ink" strokeWidth={2} />
            {Array.from({ length: steps + 1 }, (_, t) => (
              <line
                key={t}
                x1={at(t / per)}
                x2={at(t / per)}
                y1={y - (t % per ? 6 : 12)}
                y2={y + (t % per ? 6 : 12)}
                className={t % per ? "stroke-ink-soft" : "stroke-ink"}
                strokeWidth={t % per ? 1 : 2}
              />
            ))}
            {vals.map(({ f, tile }, k) => (
              <circle key={k} cx={at(f.valueOf())} cy={y} r={8} fill="currentColor" className={`${tile} stroke-sheet`} strokeWidth={2.5} />
            ))}
            {g && (
              <g className="fill-hypo stroke-hypo">
                <line x1={at(g.valueOf())} x2={at(g.valueOf())} y1={y - 22} y2={y + 22} strokeWidth={3} />
                <circle cx={at(g.valueOf())} cy={y} r={5} />
              </g>
            )}
          </svg>
          {vals.map(({ v, f }, k) => (
            <span key={k} className="absolute -translate-x-1/2 bg-sheet px-1 text-2xl" style={{ left: at(f.valueOf()), top: k * ROW }}>
              <MathText text={v} />
            </span>
          ))}
          {Array.from({ length: top + 1 }, (_, n) => (
            <span key={n} className="math absolute -translate-x-1/2 text-ink-soft" style={{ left: at(n), top: y + 16 }}>
              {n}
            </span>
          ))}
          {g && (
            <span
              className="absolute -translate-x-1/2 whitespace-nowrap text-lg font-semibold text-hypo"
              style={{ left: at(g.valueOf()), top: y + 44 }}
            >
              Your guess <MathText text={g.toFraction()} />
            </span>
          )}
        </div>
      </div>
      <p className="text-sm text-ink-soft">Click the line, or use the arrow keys, to mark where you think the answer is.</p>
    </div>
  );
}
