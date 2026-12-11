import { MathText } from "@/components/Text";
import { candidates, RULE, RULES } from "@/lib/bugrules";
import { ITEM, itemText } from "@/lib/items";
import { eig, MAX_PROBES, prior, SLIP, SURE } from "@/lib/probe";

// Worked example, computed by the engine: the demo answer 3 to 1/2 ÷ 6, and the probe 3/4 ÷ 2.
const { p1, q1 } = ITEM;
const wrong = RULE["mult-instead-of-div"].predict(p1)!;
const pair = candidates(p1, wrong).map((id) => RULE[id]);
const bits = eig(prior(p1, pair.map((r) => r.id), null), q1);
const pct = (p: number) => `${Math.round(p * 100)}%`;

const h2 = "mt-16 font-display text-3xl font-bold";
const list = "mt-5 space-y-3 pl-5 marker:text-ink-soft";

export default function AboutPage() {
  return (
    <article className="max-w-3xl pt-6 text-lg leading-relaxed">
      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">How Unmuddle works</h1>
      <p className="mt-4 text-xl">
        A wrong answer usually has a reason behind it. Unmuddle tries to find that reason, checks it with one more question,
        and only then helps.
      </p>

      <h2 className={h2}>Three layers</h2>
      <ol className={`${list} list-decimal`}>
        <li>
          <b>Mistakes written as code.</b> {RULES.length} common fraction and decimal mistakes are functions that compute, with
          exact fractions, the wrong answer each one gives on any problem. A student&apos;s answer is checked against all of
          them, and the rules that reproduce it exactly are the candidates.
        </li>
        <li>
          <b>The student&apos;s own words as evidence.</b> An AI model reads the explanation and picks one candidate, or none.
          It has to quote the words that back its pick, and code keeps the pick only if that quote is really in the
          explanation.
        </li>
        <li>
          <b>One more question, then a hint.</b> When more than one rule still fits, Unmuddle asks the follow-up question that
          best tells them apart. Then a tutor asks guiding questions with fraction bars or a number line, without stating the
          answer.
        </li>
      </ol>

      <h2 className={h2}>Choosing the follow-up question</h2>
      <p className="mt-5">
        Every rule still in play predicts an answer to each possible follow-up. Unmuddle assumes a student follows their own
        rule except for a slip {pct(SLIP)} of the time. For each follow-up it works out how much the answer is expected to
        shrink the uncertainty about which rule fits, measured in bits (expected information gain), and asks the best one.
        After the student answers, Bayes&apos; rule updates each rule&apos;s probability. It stops once one rule reaches{" "}
        {pct(SURE)}, or after {MAX_PROBES} follow-ups.
      </p>
      <figure className="sheet mt-6 overflow-hidden">
        <p className="graph math px-6 py-8 text-xl sm:px-8 sm:text-2xl">gain(q) = H(rules) − Σ P(answer) × H(rules | answer)</p>
        <figcaption className="border-t border-rule px-6 py-5 text-base sm:px-8">
          A student answers <MathText text={wrong.toFraction()} /> to <MathText text={itemText(p1)} />. Two rules give that:{" "}
          <span className="text-hypo">{pair[0].name.toLowerCase()}</span>, and{" "}
          <span className="text-hypo">{pair[1].name.toLowerCase()}</span>. On <MathText text={itemText(q1)} /> they predict{" "}
          <MathText text={pair[0].predict(q1)!.toFraction()} /> and <MathText text={pair[1].predict(q1)!.toFraction()} />, so
          asking it is worth <b className="math">{bits.toFixed(2)}</b> bits while both are equally likely.
        </figcaption>
      </figure>

      <h2 className={h2}>What the AI does and does not do</h2>
      <ul className={`${list} list-disc`}>
        <li>
          The model is qwen3.5-397b, an open model hosted by Adaption and called through its OpenAI-compatible chat
          completions API. Every request sets <code className="math">store: false</code>.
        </li>
        <li>It only chooses among rules the code matched to the answer, or says none fits. It cannot invent a diagnosis.</li>
        <li>Its quote must appear exactly in the student&apos;s explanation. If it does not, the pick is dropped.</li>
        <li>
          Tutor replies are checked for the answer. Code pulls every number and fraction out of a reply, and if any equals the
          answer, the reply is replaced with a written hint.
        </li>
        <li>
          Without an API key, Unmuddle runs offline: evidence comes from matching key phrases and hints come from written
          templates. The page labels which mode produced each result.
        </li>
        <li>No names or accounts. A student&apos;s explanation is sent to the model only when a key is set.</li>
        <li>No Gemini models are used.</li>
      </ul>

      <h2 className={h2}>Limitations</h2>
      <ul className={`${list} list-disc`}>
        <li>
          Only {RULES.length} hand-written rules, for fractions and decimals only. A mistake outside them shows up as
          &ldquo;Not sure yet&rdquo;.
        </li>
        <li>The class map shows a synthetic class written for the demo. Unmuddle has not been evaluated with real students.</li>
        <li>
          Without a key, the keyword match for evidence is crude. The answer-leak filter reads digits and fractions, so it
          misses answers written in words, like &ldquo;one twelfth&rdquo;.
        </li>
        <li>Attempts are saved in this browser only. There is no server or database.</li>
      </ul>

      <h2 className={h2}>Credits</h2>
      <ul className={`${list} list-disc`}>
        <li>
          The follow-up question idea comes from{" "}
          <a href="https://arxiv.org/abs/2611.14557" className="underline">
            &ldquo;Probe Before You Preach&rdquo; by Xu, Yu and Xia (arXiv 2611.14557)
          </a>
          .
        </li>
        <li>Exact arithmetic by fraction.js (MIT license).</li>
        <li>Zilla Slab and Atkinson Hyperlegible Next from Google Fonts (SIL Open Font License).</li>
      </ul>

      <h2 className={h2}>How this was built</h2>
      <p className="mt-5">
        Unmuddle was built with AI coding assistants. Every practice item, rule and line of the synthetic class was written for
        this project. No Kaggle or MAP data was used.
      </p>
    </article>
  );
}
