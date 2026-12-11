# Unmuddle architecture

A fractions/decimals tutor that diagnoses before it teaches. Each misconception is code that computes the wrong
answer it predicts. A wrong answer is matched against those rules, the student's explanation is read for evidence,
one probe question separates the rules that still fit, and the reteach never gives the answer away.
Next.js 16 (App Router, TS) + Tailwind 4, no database, deployable to Vercel. Inspired by arXiv 2611.14557
"Probe Before You Preach" (Xu, Yu, Xia); cite it, never use the title as our slogan.

## Data flow

```
/learn (client)
  item + typed answer + "because..."
     │ parse() [lib/frac]  ── correct? (solve) ──> "That's right", saveAttempt
     ▼ wrong
  POST /api/diagnose {itemId, answer, explanation}
     │  candidates(item, answer)    [lib/bugrules: rules that reproduce the answer, exact rationals]
     │  chatJSON(pick ∈ candidates ∪ {neither}, evidence)   [lib/llm → Adaption, store:false]
     │  evidence must be a verbatim substring, else pick = null
     │  no key / LLM error → offline: rule.cues keyword match
     ▼ Diagnosis {candidates, pick, evidence, source}
  belief = prior(item, candidates, pick)          [lib/probe]
  while (q = nextProbe(belief, asked))            [max EIG over PROBES, SLIP model]
     ask q → belief = update(belief, q, parse(answer))
     ▼
  "Your steps match: <rule.name> (reproduced k of n answers)"   or "Not sure yet"
  POST /api/tutor {itemId, ruleId, history} → Socratic turn
     │  LLM reply → leak filter (any number in the text equal to solve(item) → template instead, blocked:true)
     │  no key / error → rule.reteach(item) template
     ▼
  manipulative: <FractionBars> or <NumberLine> (rule.tool)
  saveAttempt(...) → localStorage ──'storage' event──> /teacher in another tab updates live

/teacher (client): SEED (25 synthetic students, lib/seed) + loadAttempts() → misconception map + evidence quotes
```

## File map (owner in brackets; each file has exactly one owner)

| File | Owner | What |
|---|---|---|
| `lib/types.ts` | lead, frozen | All shared data shapes (Item, Rule, Belief, Diagnosis, Turn, TutorReply, Attempt) and `MAX_CHARS`, the one text-length limit |
| `lib/frac.ts` | lead, frozen | `parse(s)`: the one typed-number parser |
| `lib/llm.ts` | lead, frozen | `chatJSON(name, schema, messages)`: the one LLM call (Adaption, strict json_schema, store:false); null → fall back |
| `lib/store.ts` | lead, frozen | `loadAttempts / saveAttempt / clearAttempts / onAttemptsChange` (localStorage + 'storage' event) |
| `app/layout.tsx`, `app/globals.css` | lead, frozen | Fonts, nav, footer, design tokens and component classes |
| `package.json`, `next.config.ts`, `tsconfig.json`, `.env.example`, `.gitignore`, `ARCHITECTURE.md` | lead, frozen | |
| `lib/bugrules.ts` | A, engine | `RULES`, `RULE`, `solve`, `reproduces`, `candidates`, `hypotheses` |
| `lib/items.ts` | A | `ITEMS` (practice), `PROBES`, `ITEM`, `itemText` |
| `lib/probe.ts` | A | `SLIP`, `SURE`, `MAX_PROBES`, `prior`, `eig`, `nextProbe`, `update` |
| `lib/leak.ts` | A | `leaks(text, answer)`: the answer-leak filter |
| `lib/engine.test.ts` | A | The only test file (bugrules + probe EIG + leak) |
| `app/api/diagnose/route.ts`, `app/api/tutor/route.ts` | A | Route handlers |
| `app/learn/**` | B, student UI | The student loop |
| `components/FractionBars.tsx`, `components/NumberLine.tsx` | B | Manipulatives (SVG); `measure()` is their shared scale |
| `components/Text.tsx` | B | `MathText` (stacked fractions) and `marked` (evidence highlighter), shared by every page |
| `app/page.tsx` | C | Landing |
| `app/teacher/**` | C | Class misconception map |
| `app/about/**` | C | How it works, limitations, attribution, AI disclosure |
| `lib/seed.ts` | C | `SEED: Attempt[]`, the synthetic class |
| `README.md` | C | Setup, demo script, attribution |

## HTTP contracts

- `POST /api/diagnose` body `DiagnoseRequest` → `Diagnosis`. 400 `{error}` on unknown item, unparseable answer, or an empty explanation or one over `MAX_CHARS` (600).
- `POST /api/tutor` body `TutorRequest` → `TutorReply`. 400 `{error}` on unknown item/rule or history over 10 turns or `MAX_CHARS` per turn.

## Env

| Var | Where | Effect |
|---|---|---|
| `ADAPTION_API_KEY` | `.env.local` and Vercel project env | Enables LLM diagnosis and tutor. Missing → offline mode: keyword evidence + template tutor, labelled in the UI via `source`. |

## Demo path

The six-step video script lives in [README.md](README.md#demo-path).

## Commands

- `npm install`, `npm run dev`, `npm run build`
- `npm run check` = `tsc --noEmit` + `npm test` (`tsx --test lib/engine.test.ts`, node:test + node:assert)

## Conventions

- Ponytail: smallest code that fully works, no speculative options, one implementation of every rule. Grep before adding a helper.
- Numbers: always `fraction.js` (via `parse` for user input). Never floats for math. Display with `f.toFraction()`.
- UI: only the tokens and classes in `app/globals.css` (`bg-paper text-ink border-rule bg-marker text-hypo text-sure bg-tile-1..4 font-display`, `.btn .btn-quiet .sheet .field .mark .math .graph`).
  Violet (`hypo`) = still a hypothesis, teal (`sure`) = confirmed or correct. No red for wrong answers.
  Child-safe copy: "Your steps match…", never "You have misconception X".
- No Gemini anywhere. No names collected.
