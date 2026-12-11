# What you need to do (Unmuddle, SLAY HACKS)

Deadline: Fri Dec 25, 5:00 PM ET. Plan to record and submit on Dec 23-24. The app already runs offline with no key,
so steps 1-4 can happen in any order before you record.

1. **Join the hackathon.** On https://slayy-hacks.devpost.com click "Join hackathon". Read the rules page for the video
   length limit, required submission fields and the AI-use disclosure wording, and tell me if any of them differ from
   step 8.
2. **Create an Adaption account through the SLAY referral link** (this is how the participant credits are applied):
   https://adaptionlabs.ai/app/auth/referral?ref=slay-hacks. While you are there, read Adaption's Terms of Service for any
   rule about users under 18. The tutor is aimed at grades 4-8; tell me what it says so the pitch and `/about` match.
3. **Create an API key** in the Adaption dashboard (API keys page). Then, in the project folder:
   ```bash
   cp .env.example .env.local
   ```
   Open `.env.local` and set `ADAPTION_API_KEY=` to your key. Never paste the key in chat or commit it (`.env*` is
   already gitignored, except `.env.example`).
4. **Check the AI path once.** Run `npm run dev`, open http://localhost:3000/learn and do the demo path from the README.
   With the key working, the "Offline mode" and "Offline hint" labels disappear. If they still show, the terminal running
   `npm run dev` prints a line starting with `[llm]` that explains why. The most likely cause is that the model
   `qwen3.5-397b` is not enabled for your key; list your models with
   ```bash
   curl https://api.prod.adaptionlabs.ai/api/v1/models -H "Authorization: Bearer $ADAPTION_API_KEY"
   ```
   and tell me which ones you have (the model id is one line in `lib/llm.ts`). This path has not been run with a real key
   yet, so do this step before recording.
5. **Put the code on GitHub.** Create a public repository and push this folder (I did not push or commit anything).
   Confirm `.env.local` is not in the commit.
6. **Deploy on Vercel (free Hobby plan).** Sign in with GitHub, "Add New Project", import the repository (preset
   Next.js), add the environment variable `ADAPTION_API_KEY` with your key, and deploy. Open the live URL and run the demo
   path once there.
7. **Record the demo video** following "Demo path" in the README: open `/teacher` in a second tab first, then do
   `/learn` problem 1. Show "Why this question?", the 96% verdict, the tutor hint with the bars, then switch to the
   `/teacher` tab. Use "Clear live attempts" on `/teacher` before each take so the map starts clean.
8. **Submit on Devpost:** repository link, live Vercel link, video, and in the description: the problem, the three layers,
   how Adaption is used (README "How it uses Adaption"), the citation of arXiv 2611.14557 "Probe Before You Preach" by
   Xu, Yu and Xia as the inspiration, and a note that the project was built with AI coding assistants.
