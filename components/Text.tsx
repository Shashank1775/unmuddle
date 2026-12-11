// How the UI writes math and quotes a student's words. No hooks, so server and client pages share it.
import type { ReactNode } from "react";

/** Text with every a/b stacked as a fraction, in the slab math face. The one way the UI shows math. */
export function MathText({ text }: { text: string }) {
  return (
    <span className="math">
      {text.split(/(-?\d+\/\d+)/).map((s, k) => {
        if (k % 2 === 0) return s;
        const [n, d] = s.split("/");
        return (
          <span key={k} className="mx-[0.08em] inline-flex flex-col items-center align-middle text-[0.8em] leading-[1.1]">
            <span className="sr-only">{s}</span>
            <span aria-hidden className="w-full border-b-[0.07em] border-current px-[0.15em] text-center">
              {n}
            </span>
            <span aria-hidden>{d}</span>
          </span>
        );
      })}
    </span>
  );
}

/** The explanation with the evidence quote under a highlighter stroke. */
export function marked(text: string, quote: string | null): ReactNode {
  const at = quote ? text.indexOf(quote) : -1;
  if (!quote || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="mark">{quote}</span>
      {text.slice(at + quote.length)}
    </>
  );
}
