# Outlastle build plan

Working plan from Dec 8 to the final submission on Dec 27. Tick items off as you go and commit after each one.

**Key dates:** checkpoint demo **Mon Dec 14** (routing, 2–3 real screens, real data flowing, repo link, deployed URL) · final submission **Sun Dec 27**.

---

## 0. Backend decision: Supabase instead of MySQL + Express

- Supabase = hosted Postgres + built-in auth + an API your Angular app calls directly with `@supabase/supabase-js`. No Express server, no separate DB hosting.
- It is listed by name as an allowed backend in the project guidelines.
- Admin security moves into the database as **row-level security (RLS)** policies.
- Free plan: 500 MB database, 50,000 monthly active users. **Free projects pause after 1 week with no activity**: open the app every few days until grades are out, and say so in the README.
- The proposal said MySQL + Express. Send the professor a one-line note about the switch, and log it in `DEVLOG.md` (what changed and why).

---

## 1. Project structure

```
outlastle/
├─ supabase/
│  ├─ schema.sql          # tables, RLS policies, triggers (run in Supabase SQL editor)
│  └─ seed/              # dataset inserts: characters, maps, rigs, rig_tiers, amps
├─ src/app/
│  ├─ core/
│  │  ├─ supabase.client.ts      # createClient(url, key) from environment
│  │  ├─ auth.service.ts         # signUp, signIn, signOut, current user + profile as signals
│  │  ├─ auth.guard.ts           # logged-in routes
│  │  ├─ admin.guard.ts          # admin routes (UI only; real check is RLS)
│  │  └─ puzzle-day.ts           # Skopje day number + seeded selection (THE HARD PART)
│  ├─ game/
│  │  ├─ attribute-types.ts      # exact | partial | numeric | ordered
│  │  ├─ compare.ts              # comparison engine (THE HARD PART)
│  │  └─ modes/                  # one config per mode: character, map, rig, amp
│  ├─ data/                      # services that load dataset + save results
│  ├─ features/
│  │  ├─ home/  play/  stats/  auth/  admin/  admin-user/
│  └─ shared/
│     ├─ guess-input/            # autocomplete
│     ├─ guess-row/
│     ├─ attribute-tile/         # colour + icon + arrow + text label
│     ├─ mode-card/
│     ├─ streak-badge/
│     ├─ stats-chart/
│     ├─ user-table/
│     └─ async-state/            # loading / empty / error wrapper
├─ DEVLOG.md
├─ README.md
└─ PLAN.md
```

That is 8+ shared components, which covers the "5–7 reusable components" requirement.

## 2. Routes

| Path | Component | Guard |
| --- | --- | --- |
| `/` | HomeComponent | none |
| `/play/:mode` | PlayComponent (mode = character, map, rig, amp) | none; saving needs login |
| `/login`, `/register` | AuthComponents | redirect if logged in |
| `/stats` | StatsComponent | authGuard |
| `/admin` | AdminComponent | adminGuard |
| `/admin/users/:id` | AdminUserComponent | adminGuard |
| `**` | NotFound | none |

---

## 3. Database (Supabase / Postgres)

Write this yourself in `supabase/schema.sql`, run it in the SQL editor, and commit it. Sketch:

**Tables**

- `profiles`: `id uuid` (PK, references `auth.users`), `username text unique`, `role text default 'player'` (`'player' | 'admin'`), `current_streak int`, `longest_streak int`, `perfect_streak int`, `last_solved_date date`, `last_perfect_date date`.
- `game_results`: `id`, `user_id uuid` → profiles, `puzzle_date date`, `mode text` (check in the four modes), `guesses int`, `solved boolean`, `created_at`. **Unique (`user_id`, `puzzle_date`, `mode`)**.
- Dataset: `characters`, `maps`, `rigs`, `rig_tiers` (`rig_id`, `tier` 1–8, `upgrade_name`, `cooldown_seconds`, `uses`), `amps`. Every row has a stable `id` that never changes.

**Triggers**

- On insert into `auth.users` → create a `profiles` row (the standard Supabase "handle_new_user" pattern).
- After insert into `game_results` where `solved`:
  - `current_streak`: +1 if `puzzle_date = last_solved_date + 1`, unchanged if same day, else reset to 1. Update `longest_streak` and `last_solved_date`.
  - `perfect_streak`: when that user now has 4 solved rows for `puzzle_date`, +1 if `puzzle_date = last_perfect_date + 1`, else reset to 1.

**RLS (turn it on for every table)**

- Dataset tables: anyone can `select`.
- `game_results`: a user can `insert` and `select` only rows where `user_id = auth.uid()`.
- `profiles`: a user can `select` their own row; admins can `select` all.
- Admin check: a `security definer` function `is_admin()` that reads the caller's role, used in the admin policies.
- Make yourself admin by editing your `role` in the Supabase table editor.
- **Test it:** log in as a normal user and try to read another user's rows from the browser console. It must return nothing. Write that test down in the DEVLOG.

**Streak shown on screen:** the stored `current_streak` goes stale if a user skips a day. The frontend shows 0 when `last_solved_date` is older than yesterday. Unit-test this.

---

## 4. The hard part

### 4a. Puzzle day (Skopje time)

```ts
// Day number that every device agrees on, whatever its own time zone.
export function puzzleDay(now = new Date()): number {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Skopje' }).format(now); // "2026-12-09"
  return Math.floor(Date.parse(`${ymd}T00:00:00Z`) / 86_400_000);
}
```

### 4b. Seeded selection

- Write a small seeded PRNG (look up `mulberry32`) and a seeded Fisher–Yates shuffle.
- Per mode: sort the pool by `id`, shuffle with that mode's fixed seed, answer = `shuffled[(day - LAUNCH_DAY) % pool.length]`.
- Rig pool = every (rig, tier) pair, so each Rig contributes 8 possible answers.
- **Problem for you to solve and write up:** adding a new item to a pool reshuffles everything and changes past answers. Options: freeze each pool per "season" and only append new seasons, or keep an explicit schedule table. Pick one, explain it in the DEVLOG; this is good defense material.

### 4c. Comparison engine

```ts
type AttrType = 'exact' | 'partial' | 'numeric' | 'ordered';
interface AttrDef<T> { key: keyof T; label: string; type: AttrType; order?: string[] }
type Verdict = { state: 'correct' | 'partial' | 'wrong'; arrow?: 'up' | 'down' };
```

- `exact`: equal → correct, else wrong.
- `partial` (lists): equal → correct, overlap → partial, none → wrong.
- `numeric`: equal → correct, else wrong + arrow toward the answer.
- `ordered`: like numeric, using the index in `order`.
- **Rig special case:** right Rig at the wrong tier → the Rig name tile is `partial`; cooldown and uses compare against the answer tier's values.
- Each mode is just an `AttrDef[]` config. That makes the change request easier.

### 4d. Tests (write these first; they're the most valuable)

- `puzzleDay`: just before and after midnight Skopje; a UTC-8 device gives the same day as a Skopje device.
- Selection: same day → same answer; no repeat within one full cycle.
- `compare`: one test per attribute type, plus the Rig wrong-tier case.
- Streak display: solved yesterday → shows streak; last solved 2 days ago → shows 0.

---

## 5. Day-by-day to the checkpoint

### Tue Dec 8 (tonight)
- [ ] Create a Supabase project (region near you, e.g. Frankfurt). Note the project URL and the public anon/publishable key.
- [ ] `DEVLOG.md`: first entry. Why MySQL was dropped, why Supabase, what you rejected (Firebase, own Express API).

### Wed Dec 9: skeleton + deploy
- [ ] `ng new` in the repo (routing on, strict TS, SCSS). Commit.
- [ ] Add `@supabase/supabase-js`, `supabase.client.ts`, URL + key in `environment.ts`. The anon key is public by design; RLS is what protects data. Never commit the service-role key.
- [ ] All routes from section 2 with placeholder components. Commit.
- [ ] Deploy to Netlify or Vercel, set automatic deploys from `main`, and add the SPA fallback (Netlify: `public/_redirects` with `/* /index.html 200`). Check that refreshing `/play/rig` doesn't 404.
- [ ] Put the live URL in `README.md`.

### Thu Dec 10: database + auth
- [ ] `schema.sql`: tables + RLS + the new-user trigger. Run it, commit it.
- [ ] Register / login / logout pages; `AuthService` with signals; `authGuard`. Commit.
- [ ] Start the dataset: Rigs + all 8 tiers each (biggest chunk of data). Commit the seed file.

### Fri Dec 11: first playable mode
- [ ] `puzzle-day.ts` + tests. Commit.
- [ ] `compare.ts` + tests. Commit.
- [ ] Character dataset; Character mode playable on `/play/character` with `guess-input`, `guess-row` and `attribute-tile`. Commit.

### Sat Dec 12: Rig mode + saving
- [ ] Rig mode with tier-aware comparison. Commit.
- [ ] Save a result to `game_results` on win; block replay of today's puzzle. Commit.
- [ ] `async-state` component; use it everywhere data loads. Commit.

### Sun Dec 13: stats + polish for demo
- [ ] Streak trigger in SQL; stats page showing streaks. Commit.
- [ ] Home page with the four mode cards and today's status.
- [ ] Redeploy, test on your phone, test deep links.
- [ ] DEVLOG entry: what broke this week and how you fixed it.

### Mon Dec 14: checkpoint
- [ ] Demo: register → play Character and Rig → see the result saved and the streak on `/stats`.
- [ ] Hand in the repo link + deployed URL.
- [ ] Write down the change request the moment you get it.

**Minimum to show if time runs short:** routing, login, one playable mode with real data from Supabase, deployed.

---

## 6. Checkpoint to final

### Dec 15–17: remaining modes
- [ ] Map mode (including Prime Asset) and Amp mode: data + configs. Commit each separately.
- [ ] Stats charts (guesses per mode, guess distribution).

### Dec 17–19: admin
- [ ] `is_admin()` + admin RLS policies. Verify a normal user can't read other users.
- [ ] `/admin` user table with live search; `/admin/users/:id` detail. `adminGuard`.

### Dec 19–22: change request
- [ ] Plan it in the DEVLOG first (which parts it touches), then build it.

### Dec 22–24: requirements pass
- [ ] Accessibility: semantic HTML, labels on inputs, full keyboard play, tiles carry icon + text, not just colour.
- [ ] Responsive check on a phone.
- [ ] Every async call has loading / empty / error states.
- [ ] Tests from 4d all passing; add any you skipped.

### Dec 25–26: clean up and document
- [ ] Remove dead code and unused generated files.
- [ ] `README.md`: what it is, live URL, how to run locally, data shape, Supabase setup, **AI tools used and for what**, the free-plan pause note.
- [ ] Commit any AI instruction file you used (`CLAUDE.md`, `AGENTS.md`, ...).
- [ ] Final DEVLOG entry.

### Sun Dec 27: submit
- [ ] Deployed version matches the final commit.
- [ ] Submit repo, URL, README, DEVLOG. Optionally sign up for a defense slot.

---

## 7. Process rules (30% of the grade)

- Small commits with messages saying **what and why**: "Add seeded shuffle for daily puzzle", not "update".
- DEVLOG entry every 2–3 days: what you did, decisions + rejected options, where AI helped or was wrong, where you got stuck.
- Build and understand each piece yourself. In a defense you'll be asked to explain any file and make a live change.
