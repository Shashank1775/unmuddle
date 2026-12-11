# Unmuddle

A fractions and decimals tutor that diagnoses before it teaches.

A wrong answer like `1/2 ÷ 6 = 3` does not say what went wrong: a student who multiplied instead of dividing and a student
who divided the whole number by the bottom number both get 3, and each needs a different reteach. Unmuddle writes twelve
common mistakes as code, so each one computes the exact wrong answer it predicts. It finds the rules that reproduce the
student's answer, reads the student's own explanation for evidence, asks the one follow-up question that best tells the
remaining rules apart, and then reteaches with fraction bars or a number line without ever giving the answer away.
Teachers get a class map of who shares which mistake, with each student's own words as evidence.

## How it uses Adaption

All AI runs on [Adaption](https://adaptionlabs.ai)'s OpenAI-compatible Chat Completions API
(`POST https://api.prod.adaptionlabs.ai/api/v1/chat/completions`) with the hosted open model `qwen3.5-397b`. There is one
client, `lib/llm.ts` (plain `fetch`, no SDK), and every request uses strict `json_schema` output, `temperature: 0` and
`store: false`. The model has two jobs, and code checks its work both times:

| Call | The model does | Code guarantees |
|---|---|---|
| `/api/diagnose` | Picks which candidate rule the student's explanation shows, or `neither`, and quotes the words that show it | The pick is an `enum` of rules the code already matched to the answer, so it cannot invent a diagnosis. The quote must appear verbatim in the explanation, or the pick is dropped. |
| `/api/tutor` | Writes one short Socratic question that uses the manipulative on screen | Every number and fraction in the reply is parsed and compared exactly with the answer. A reply that leaks it is replaced by a written hint, and the UI says so. |

Without `ADAPTION_API_KEY` the app runs offline: evidence comes from key phrases and hints from written templates. The UI
labels every offline result, so the demo never pretends.

## Architecture

```
/learn (client)                                    server routes                         lib (pure TS, exact rationals)
answer + "because..." ── wrong ──> POST /api/diagnose ─ candidates(item, answer) ──────> bugrules: 12 rules, predict() each
                                       │             └─ Adaption: pick ∈ candidates, verbatim quote (else keyword cues)
  belief = prior(diagnosis) <──────────┘
  while nextProbe(belief): ask it, belief = update(...)  ───────────────────────────────> probe: max expected info gain, Bayes
  "Your steps match: <rule> (reproduced k of n)"
  POST /api/tutor ─ Adaption Socratic turn ─ leaks(reply, answer)? ─> template  ───────> leak: exact number match
  <FractionBars> / <NumberLine>
  saveAttempt ─> localStorage ─'storage' event─> /teacher in another tab updates live (plus 25 synthetic students, lib/seed)
```

- **Mistakes as code** (`lib/bugrules.ts`): each rule's `predict(item)` returns the exact `fraction.js` answer the bug
  gives, or null if it does not apply. `candidates()` keeps the rules that reproduce the student's answer.
- **Probe before you preach** (`lib/probe.ts`): for each probe question, each rule in play predicts an answer. With a 10%
  slip model, Unmuddle asks the probe with the highest expected information gain, updates with Bayes' rule, and stops
  at 90% or after two probes. For the demo, `3/4 ÷ 2` is worth about 0.65 bits and one answer moves the top rule to 96%.
- **No database:** attempts live in the visitor's browser. `/teacher` merges them with a seeded synthetic class.

Full data flow, file map, HTTP contracts and conventions: [ARCHITECTURE.md](ARCHITECTURE.md).

## Run it

```bash
npm install
cp .env.example .env.local   # optional: set ADAPTION_API_KEY to turn on the AI
npm run dev                  # http://localhost:3000
npm run check                # type check + the engine tests
npm run build                # production build
```

## Demo path

1. Open `/teacher` in a second tab, then `/learn`. Problem 1 is `1/2 ÷ 6`. Answer `3`, because "half of 6 is 3".
2. Two rules reproduce 3: *multiplies instead of dividing* and *divides the whole number by the bottom number*.
   "half of" is highlighted as evidence, and the margin leans toward the first (60/40) while both stay in play.
3. The probe is `3/4 ÷ 2`. "Why this question?" shows each rule's prediction (3/2 vs 1/2) and the bits it is worth.
   Answer `3/2`.
4. The bars move to 96/4: "Your steps match: Multiplies instead of dividing. Reproduced 2 of 2 answers."
5. The tutor asks a guiding question next to fraction bars. It never says 1/12.
6. Switch to `/teacher`: "This browser" has landed in the class map with a Live tag and the quote.

## Deploy

Import the repository in Vercel (framework preset Next.js) and set `ADAPTION_API_KEY` in the project's environment
variables. No other services are needed.

## Attribution and limitations

- The follow-up question idea comes from "Probe Before You Preach" by Xu, Yu and Xia,
  [arXiv 2611.14557](https://arxiv.org/abs/2611.14557).
- [fraction.js](https://github.com/rawify/Fraction.js) (MIT) for exact arithmetic. Zilla Slab and Atkinson Hyperlegible
  Next from Google Fonts (SIL Open Font License).
- Built with AI coding assistants. Every item, rule and synthetic student was written for this project; no Kaggle or MAP
  data.
- Twelve hand-written rules, fractions and decimals only. A mistake outside them shows as "Not sure yet". The class map
  uses a synthetic class, and the app has not been evaluated with real students. The leak filter reads digits, not number
  words. More on the `/about` page.
