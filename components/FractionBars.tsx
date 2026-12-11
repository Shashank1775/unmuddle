"use client";

import Fraction from "fraction.js";
import { useState } from "react";
import { parse } from "@/lib/frac";
import { MathText } from "./Text";

// Text colors, drawn in SVG through currentColor so one class serves fill and stroke.
const TILES = ["text-tile-1", "text-tile-2", "text-tile-3", "text-tile-4"];

/** Both manipulatives draw from this: parsed values with their tile color, their common denominator, and the scale. */
export function measure(values: string[]) {
  const vals = values.flatMap((v, k) => {
    const f = parse(v);
    return f ? [{ v, f, tile: TILES[k % TILES.length] }] : [];
  });
  return {
    vals,
    lcm: Number(vals.reduce((l, { f }) => l.lcm(f.d), new Fraction(1))),
    max: Math.max(1, ...vals.map(({ f }) => f.valueOf())),
  };
}

export default function FractionBars({ values }: { values: string[] }) {
  const [split, setSplit] = useState(1);
  const { vals, lcm, max } = measure(values);
  // The whole is cut into the values' common pieces, so split pieces line up across every bar.
  const rows = [
    { label: "1 whole", len: 1, pieces: lcm, den: lcm, tile: "text-rule" },
    ...vals.map(({ v, f, tile }) => ({ label: v, len: f.valueOf(), pieces: Number(f.n), den: Number(f.d), tile })),
  ];

  return (
    <div className="space-y-5">
      <div
        role="img"
        aria-label={`Fraction bars: 1 whole, ${values.join(", ")}${split > 1 ? `, each piece split into ${split}` : ""}`}
        className="space-y-2.5"
      >
        {rows.map(({ label, len, pieces, den, tile }, k) => (
          <div key={k} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4">
            <span className="text-right text-xl">
              <MathText text={label} />
            </span>
            <svg viewBox={`0 0 ${max} 1`} preserveAspectRatio="none" className="h-11 w-full overflow-visible" aria-hidden>
              {Array.from({ length: Math.floor(max) + 1 }, (_, x) => (
                <line key={x} x1={x} x2={x} y1={-0.2} y2={1.2} className="stroke-rule" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
              ))}
              <rect width={len} height={1} fill="currentColor" className={tile} />
              {Array.from({ length: Math.max(0, pieces * split - 1) }, (_, c) => (
                <line
                  key={c}
                  x1={(c + 1) / (den * split)}
                  x2={(c + 1) / (den * split)}
                  y1={0}
                  y2={1}
                  className="stroke-sheet"
                  strokeWidth={(c + 1) % split ? 1 : 3}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <rect width={len} height={1} fill="none" className="stroke-ink" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 sm:pl-[5.5rem]">
        <span className="font-semibold">Split each piece into</span>
        <button className="btn-quiet px-3.5 disabled:opacity-40" aria-label="Fewer pieces" disabled={split === 1} onClick={() => setSplit(split - 1)}>
          −
        </button>
        <output aria-live="polite" className="math w-8 text-center text-2xl font-bold">
          {split}
        </output>
        <button className="btn-quiet px-3.5 disabled:opacity-40" aria-label="More pieces" disabled={split === 12} onClick={() => setSplit(split + 1)}>
          +
        </button>
      </div>
    </div>
  );
}
