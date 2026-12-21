# Outlastle Dev Log

## 2026-12-08: Backend switch from MySQL + Express to Supabase

> Draft written by Claude Code from PLAN.md section 0. Rewrite it in your own words before you submit.

**What changed**

- The proposal planned a Node.js + Express API in front of a MySQL database. That is replaced by Supabase: hosted Postgres, built-in auth, and an API the Angular app calls directly with `@supabase/supabase-js`.
- Created the Supabase project (region: Frankfurt). The project URL and publishable key are in `src/environments/environment.ts`.

**Why**

- No Express server to write, host and keep running. The backend isn't graded, so it should be as thin as possible.
- No separate database hosting. Supabase hosts Postgres, auth and the API in one place.
- Auth (sign-up, login, sessions, password hashing) comes built in, instead of hand-rolling JWTs.
- Supabase is named as an allowed backend in the project guidelines.
- Admin security moves into the database as row-level security (RLS) policies, so it can't be bypassed from the browser.
- The free plan (500 MB database, 50,000 monthly active users) is far more than this project needs.

**Rejected options**

- **Own Express API + MySQL** (the original proposal): more code and two extra things to host, for a part of the project that isn't graded.
- **Firebase:** a NoSQL document store. Streaks, unique (user, day, mode) results and per-user stats are relational data, and are easier to express in SQL with triggers and constraints.

**Trade-offs and to-dos**

- Free Supabase projects pause after a week of no activity. Open the app every few days until grades are out (noted in the README).
- The proposal promised a MySQL schema. All database handling is now done through Supabase: the Postgres schema is in `supabase/schema.sql`, and there is no separate MySQL version.

## 2026-12-11: Project layout set up

**What changed**

- Renamed the core files to the planned names: `auth.ts` → `auth.service.ts` (class `Auth` → `AuthService`), `auth-guard.ts` → `auth.guard.ts`, `admin-guard.ts` → `admin.guard.ts`, along with their `.spec.ts` files and imports.
- Added `supabase/schema.sql` (empty) and `supabase/seed/`.
- Added placeholder files `core/puzzle-day.ts`, `game/attribute-types.ts` and `game/compare.ts` (comments only, no logic yet).
- Added empty folders with `.gitkeep`: `game/modes/`, `data/`, `features/{home,play,stats,auth,admin,admin-user}/`, `shared/{guess-input,guess-row,attribute-tile,mode-card,streak-badge,stats-chart,user-table,async-state}/`.
- Added this DEVLOG.

**Why**

- So the repo matches the layout in PLAN.md before real work starts.

**AI use**

- Claude Code made the renames and the empty skeleton. It wrote no logic.

## 2026-12-11: Routes and placeholder pages (PLAN tasks for Dec 9)

**What changed**

- Added a placeholder page component for every route in PLAN.md section 2: `features/home/home.ts`, `play/play.ts`, `auth/login.ts`, `auth/register.ts`, `stats/stats.ts`, `admin/admin.ts`, `admin-user/admin-user.ts`, plus `features/not-found/not-found.ts` for the `**` route. Each one just shows a heading and a line of text.
- `app.routes.ts`: all routes, each lazy-loaded with `loadComponent` and given a page title. `/stats` uses `authGuard`; `/admin` and `/admin/users/:id` use `adminGuard`. Both guards still return `true` until auth is built (Dec 10).
- `app.config.ts`: added `withComponentInputBinding()`, so `:mode` and `:id` arrive as component `input()`s instead of being read from `ActivatedRoute`.
- Replaced the Angular welcome page in `app.html` with a minimal shell: a nav bar of links and a `<main>` around the `<router-outlet>`. Updated `app.spec.ts` to match.
- Rewrote `README.md` for the project (stack, running locally, routes, Supabase key note, free-plan pause note). The live URL was added on Dec 14: https://outlastle.netlify.app/

**Why**

- These are the Dec 9 "skeleton + deploy" tasks from PLAN.md. Lazy loading keeps each page in its own small chunk, so the first load stays small.
- The SPA fallback was already in `netlify.toml` (`/* → /index.html 200`). It does the same job as `public/_redirects`, so refreshing `/play/rig` shouldn't 404.

**Checked**

- `ng build` passes (8 lazy chunks, one per page) and `ng test` passes (5 tests).

**Still to do (needs the Netlify account)**

- Confirm automatic deploys from `main` are on, open the live `/play/rig` and refresh it to check it doesn't 404, and put the live URL in the README.

**AI use**

- Claude Code wrote the placeholder components, routes, app shell and README, and drafted the Dec 8 entry above.

## 2026-12-13: Database, auth, Character and Rig modes, saving results (PLAN tasks for Dec 10–12)

**What changed**

- `supabase/schema.sql`: tables `profiles`, `game_results` (unique on user, day and mode), `characters`, `maps`, `rigs`, `rig_tiers`, `amps`. RLS is on for every table: dataset tables are readable by anyone; a user can read only their own profile; a user can read and insert only their own results, and only for today or yesterday in Skopje time. There are no update policies, so nobody can change their own role or streaks from the browser. The `handle_new_user` trigger creates the profile row from the username sent at sign-up.
- `supabase/seed/rigs.sql` and `characters.sql`: templates only, no rows yet.
- `core/supabase.client.ts` is now an injection token (`SUPABASE`), so tests can swap in a fake client (`src/testing/fake-supabase.ts`).
- `AuthService`: `signUp`, `signIn`, `signOut`, with `user`, `profile` and `isLoggedIn` as signals. `authGuard` sends logged-out users to `/login?returnUrl=…`; the new `guestGuard` keeps logged-in users off `/login` and `/register`.
- Login and register pages built with Signal Forms. The nav shows Log in/Register, or the username and Log out.
- `core/puzzle-day.ts`: Skopje date and day number, `mulberry32`, seeded Fisher–Yates shuffle, and `pickDaily` (sort the pool by id, shuffle with the mode's seed, step one item per day from `LAUNCH_DAY` = 2026-12-14).
- `game/attribute-types.ts` + `game/compare.ts`: the comparison engine (exact, partial, numeric, ordered) and the Rig rule: right Rig at the wrong tier makes the Rig tile partial.
- `game/modes/`: one config per mode. Character compares role, affiliation, games (partial) and first appearance (ordered by game release). Rig compares Rig, tier, cooldown and uses; every (Rig, tier) pair is its own answer.
- `data/`: `DatasetService` (loads the pools), `ResultsService` (finds and saves results), `GuessStorageService` (keeps today's guesses in localStorage).
- Shared components: `guess-input` (autocomplete using the ARIA combobox pattern), `guess-row`, `attribute-tile` (colour, icon and a text label, plus "Higher"/"Lower"), and `async-state` (loading, error with retry, empty).
- `/play/character` and `/play/rig` are playable. A win is saved to `game_results` when logged in, including a win made as a guest before logging in. A day already solved (on this device or saved in the database) can't be replayed. Map and Amp show "not ready yet".
- Global styles: dark theme with AA-contrast colours, visible focus rings, a skip link.

**Why**

- The Supabase client became a token because a plain export could not be replaced in tests without touching the network.
- Results are inserted only on a win, so `solved` is always true for now. There's no guess limit, as in Loldle.
- The date check in the insert policy stops anyone from saving results for past or future days from the browser console. Yesterday is allowed too, so a win right at midnight still saves.
- A Tier tile was added to Rig mode, which the proposal didn't list. Without it, two tiers with the same cooldown and uses can't be told apart. Remove it if it makes the mode too easy.

**Checked**

- `ng build` passes. `ng test` passes: 54 tests, including `puzzleDay` (midnight in Skopje, summer time, a UTC-8 device), selection (same day gives the same answer, no repeat in a cycle), one `compare` test per attribute type, and the Rig wrong-tier case.
- Not yet checked: `schema.sql` hasn't been run, the dataset tables are empty, and nothing has been tried against the real Supabase project. The RLS test from PLAN section 3 still needs doing.

**Open decisions**

- Adding an item to a pool reshuffles it and changes past answers (PLAN 4b). Choosing seasons or a schedule table is still to do.
- Supabase asks new users to confirm their email by default. The register page handles this, but turning it off under Authentication → Sign In / Providers makes testing faster.
- The initial bundle is 499 kB, right at the 500 kB warning budget. Most of that is the Supabase client, which the nav needs on every page.

**AI use**

- Claude Code wrote all of the above: schema, auth, puzzle-day, compare engine, mode configs, services, components, tests, and this entry.

## 2026-12-13: Rig data added

**What changed**

- `rig_tiers` in `supabase/schema.sql`: `cooldown_seconds` is now text, and a new text column `range_m` holds the effect range. Each holds one number, or two as `'a, b'`: Blind's range is `'smoke range, trigger range'` (e.g. `'2.25, 1.5'`), and Barricade's cooldown is `'cooldown, install time'` (e.g. `'90, 3.5'`). Blind from Recharge (tier 5) on carries a second cooldown value of 30 (e.g. `'180, 30'`), and every X-Ray tier a second value of 8 (e.g. `'10, 8'`). Every cooldown in the seed is quoted as a string, even single numbers. A check constraint keeps that format. `alter table` statements bring a table made by an earlier run up to date.
- `supabase/seed/rigs.sql` now holds real rows: 6 Rigs (Stun, Blind, Heal, X-Ray, Barricade, Jammer) × 8 tiers = 48 Rig answers, taken from the Outlast Wiki (see `RIGS_DATA.md`).
- `DatasetService` reads `cooldown_seconds` as text and keeps the first number, so the Cooldown tile still compares numbers.

**Why**

- Blind has two ranges and Barricade has an install time. Separate nullable columns (`trigger_range_m`, `install_time_s`) were tried first, then dropped: putting the second value next to the first, as text, is simpler to read and to enter.
- The trade-off is that the database can't compare these values as numbers, so the app parses them.

**Open decisions**

- X-Ray's `cooldown_seconds` holds its total charge, and Jammer's holds its start cooldown (the real one depends on the target).
- Conditional effects (Stun tier 5, Blind tier 5) aren't stored.
- The Knife (Imposter Rig) is left out.
- Range isn't shown in the game yet: Rig mode still compares Rig, tier, cooldown and uses.

**AI use**

- Claude Code wrote the schema change, the seed file and this entry.

## 2026-12-13: Partial tiles show only "Partial"

**What changed**

- A partial tile now reads "~ Partial" instead of "~ Partly right", and the guess summary for screen readers says "partial" too.
- The tile shows a Higher/Lower arrow only on a wrong verdict, so a partial tile never shows one, even if a mode's compare rule returns an arrow with it.
- New test in `attribute-tile.spec.ts` checks this.

**AI use**

- Claude Code made the change, the test and this entry.

## 2026-12-13: Rig mode shows Range and both cooldown values

**What changed**

- Rig guesses now have a Range column (from `rig_tiers.range_m`), after Uses.
- Cooldown and Range keep every number from the database instead of only the first, so Barricade shows "72 s, 3.5 s" (cooldown, install time) and Blind shows "4.25 m, 1.5 m" (smoke range, trigger range).
- New `compareNumberLists` rule for these columns: every number equal → correct; first number different → wrong with a Higher/Lower arrow for that first number; first number equal but the rest different (e.g. Barricade 72, 3.5 vs 72, 2.5, or Blind 180 vs 180, 30) → partial, with no arrow.
- Tests for the new rule, the parsing and the Rig mode columns.

**Why**

- One arrow can only point one way, so it follows the main value (the cooldown or the main range). Partial tells the player the main value is right but the second one isn't.

**AI use**

- Claude Code made the change, the tests and this entry.

## 2026-12-13: Repo contents

**What changed**

- `RIGS_DATA.md` (where the Rig numbers come from) is now in the repo.
- `PLAN.md` is no longer tracked and is listed in `.gitignore`. The file stays on disk as personal notes.

**AI use**

- Claude Code made the change and this entry.

## 2026-12-13: Character mode switched to affiliation, game origin, gender and career

**What changed**

- The `characters` table now has `affiliation`, `game_origin`, `gender` and `career` (a list). `role`, `games` and `first_appearance` are dropped. `schema.sql` drops and adds the columns itself when it is run again, which works because the table has no rows yet.
- `game_origin` only accepts the four game names (a check constraint), and `career` must hold at least one career.
- Character mode compares: Affiliation, Game origin and Gender exactly (correct or wrong, no Higher/Lower arrow); Career as a list, so all careers the same → correct, at least one shared → partial, none shared → wrong.
- `supabase/seed/characters.sql` template rewritten for the new columns, with notes on how to fill it in.
- Tests for the new Character columns.

**Why**

- These columns were chosen to describe the characters better. Game origin is just which game a character comes from, so an arrow toward an older or newer game wasn't wanted.

**AI use**

- Claude Code made the change, the tests and this entry.

## 2026-12-13: Text comparisons ignore case

**What changed**

- Exact and list comparisons now ignore upper/lower case and spaces at the start or end, so 'Murkoff' matches 'murkoff' and 'REAGENT' counts as a shared career with 'Reagent'.
- This is in the shared comparison engine (`compare.ts`), so the Map and Amp modes get it too.
- Tests for the new rule.

**Why**

- A capital letter typed differently in the dataset shouldn't turn a right answer into a wrong tile.

**AI use**

- Claude Code made the change, the tests and this entry.

## 2026-12-13: Affiliation is a list, with partial matches

**What changed**

- `characters.affiliation` is now a list (`text[]`), like `career`. A character can belong to more than one group, e.g. `'{"Ex-Pop", "Murkoff"}'`.
- The Affiliation tile works like Career: all groups the same → correct, at least one shared → partial, none shared → wrong.
- `schema.sql` turns an existing text `affiliation` into a one-item list, so a table that already has rows keeps them.
- The 51 rows in `supabase/seed/characters.sql` now write affiliation as a list.
- Tests for the Affiliation partial.

**Why**

- Some characters belong to more than one group, and sharing one of them should count as partly right.

**AI use**

- Claude Code made the change, the tests and this entry.

## 2026-12-14: Streaks, stats page and home page (PLAN tasks for Dec 13)

**What changed**

- `schema.sql`: the `update_streaks` trigger runs after a solved result is saved. It updates `current_streak` (+1 the day after `last_solved_date`, unchanged on the same day, back to 1 after a gap), `longest_streak`, and `perfect_streak` (days with all four modes solved). It is `security definer` because players can't update `profiles` themselves, and it locks the profile row so two results saved at once can't both read the old streak.
- `game/stats.ts`: `shownStreak` shows a stored streak as 0 once its last day is older than yesterday (the database only updates streaks on a win, so after a missed day the number is stale). `summarizeByMode` counts solved puzzles, average and best guesses per mode. Both have unit tests.
- `/stats`: current, longest and perfect streak, and a per-mode table (solved, average guesses, best). It re-reads the profile when it opens, so the streaks are current.
- `/` (home): four mode cards (new `mode-card` component) with today's status: solved in N guesses, in progress, not played yet, or coming soon for Map and Amp. A logged-in player sees their current streak (new `streak-badge` component); a guest sees a prompt to log in.
- The status comes from the saved result when logged in, otherwise from this device: the game board now stores a "solved" flag in localStorage next to the guesses.
- After a win is saved, the app re-reads the profile, so the new streak shows without a reload.

**Checked**

- `ng test`: 81 tests pass. `ng build` passes.
- Not checked yet: the trigger against the real database. Run `schema.sql` again, win a puzzle, and check `profiles` in the table editor.

**Open decisions**

- The initial bundle is now 500.47 kB, 470 bytes over the 500 kB warning budget (a warning, not an error). Either raise the warning budget in `angular.json` or find what to trim.
- A result saved for yesterday after one for today (the midnight case) doesn't change the streak.

**AI use**

- Claude Code wrote the trigger, the helpers, the components, the tests and this entry.

## 2026-12-14: What broke this week and how it was fixed

> Draft written by Claude Code from the entries above and the git history. Rewrite it in your own words before you submit.

- **Character database.** The first columns (role, games, first appearance) didn't describe the characters well, so they were replaced by affiliation, game origin, gender and career. The first edit of the seed file didn't run: a column name had a space in it (`game origin`), it listed columns the table didn't have, and a semicolon in the middle cut the statement short. The table and the seed were changed together, and `schema.sql` now updates an existing table itself. Career and then affiliation became lists, because some characters have more than one, so sharing one counts as partial.
- **Rigs database.** Some Rigs have two values where the table had room for one: Blind has a smoke range and a trigger range, Barricade has a cooldown and an install time. Separate nullable columns were tried first and dropped; the values are now text holding one or two numbers (e.g. '90, 3.5'), with a check constraint on the format.
- **How the game shows database attributes.** The game first kept only the first number of a cooldown and didn't load range at all, so Barricade's install time and every Rig's range were missing from the guesses. Rig guesses now show both numbers and have a Range column. One arrow can't describe two numbers, so the arrow follows the first value, and a match on the first value but not the second shows partial. Partial tiles never show Higher or Lower, Game origin lost its arrows, and text comparisons now ignore case ('Murkoff' and 'murkoff' were counted as different).
- **The Supabase client couldn't be tested.** It was a plain export, so tests would have hit the network. Fixed by making it an injection token (`SUPABASE`) and adding a fake client for tests.
- **Repo contents.** `RIGS_DATA.md` was left untracked and `PLAN.md` was tracked by mistake; fixed, and `PLAN.md` is now in `.gitignore`.

## 2026-12-14: Live site URL

**What changed**

- `README.md` now links the live site: https://outlastle.netlify.app/
- Filled in the open to-dos in earlier entries: the Supabase region (Frankfurt), and how the database is handled (all through Supabase, no MySQL version).

**AI use**

- Claude Code made these edits.

## 2026-12-16: Seed file templates for maps and Amps

**What changed**

- Added `supabase/seed/maps.sql` and `supabase/seed/amps.sql`, laid out like the characters and rigs seeds: column notes and a re-runnable insert. They hold no data yet, only a commented-out example row.

**Why**

- The Map and Amp modes need seed data. The templates are based only on the columns and checks in `schema.sql`, so the real rows still have to be filled in.

**Amps: `cost` replaced by `has_invasion_effect`**

- `schema.sql` and `seed/amps.sql`: the `cost` column is gone, and `has_invasion_effect` (true or false) takes its place. `schema.sql` also updates an existing `amps` table, as long as it is empty.

**Maps: `area` renamed to `environment`**

- `schema.sql` and `seed/maps.sql`: same column, new name. `schema.sql` also renames it in an existing `maps` table, keeping any rows.

**Checked**

- Not run against the database yet.

**AI use**

- Claude Code wrote both templates, made the column changes and wrote this entry.

## 2026-12-16: Amp data

**What changed**

- `supabase/seed/amps.sql` now holds the 27 Reagent Amps and 6 Imposter Gadgets from the Outlast Wiki's Amps page: name, category (Tool, Skill, Medicine), unlock level, and whether the wiki lists an effect in Invasion.
- `effect_type` is our own grouping, because the wiki has none: Stealth, Throwables, Access, Recharge, Items, Speed, Healing, Survival. Each one is explained at the top of the file.

**Why**

- The Amp mode needs seed data.
- The 6 Imposter Gadgets on the same page are in the same table, because they are the Imposters' version of Amps. Their category is Gadget, and `has_invasion_effect` is true for all of them because they only exist in Invasion. Four effect types are used only by Gadgets: Disruption, Trap, Detection, Lure.

**Open decisions**

- Slippers and Noise Reduction have the same value in every column, so a guess can't tell them apart.

**Checked**

- A script compared category, unlock level and Invasion effect with the wiki page for the 27 Reagent Amps, and the Gadgets' names and number. The seed has not been run against the database yet.

**AI use**

- Claude Code read the wiki page, chose the effect types, and wrote the rows and this entry.

## 2026-12-16: Trials map data

**What changed**

- `supabase/seed/maps.sql` now holds 66 trials from the Outlast Wiki's Trial Environments pages: name, environment, Prime Asset, number of objectives, release season, and type (TRIAL or MK-CHALLENGE).
- `schema.sql`: `release_season` is now text (e.g. 'Season 0', 'Full Release', 'Season 7.2') and `size` is 'TRIAL' or 'MK-CHALLENGE' instead of small, medium or large. It also updates an existing `maps` table, as long as it is empty.
- `schema.sql`: the `release_season` check no longer allows 'Closed Beta' and 'Early Access', because the seed calls both 'Season 0'.
- `schema.sql` and `seed/maps.sql`: `size` is renamed to `type`, because it holds TRIAL or MK-CHALLENGE. `schema.sql` also renames it in an existing table.

**Why**

- The Map mode needs seed data, and the old columns couldn't hold these values.
- Objectives: 'Introductory difficulty' objectives and sub-objectives aren't counted. Trials without an objective list use the number of rows in the Hints table.
- 'Season N.1' means the first update after season N's launch that added trials, and 'Season N.2' the second. This matches Red Barrels' own numbering for Season 7 (7.1 in September 2026, 7.2 in October). The wiki only gives dates, so the labels come from those. Trials from the closed beta and early access are Season 0.

**Open decisions**

- `release_season` is text, so a Higher/Lower arrow in the Map mode needs an order defined in code.
- Escape, 1960 is left out: it is no longer playable and the wiki lists no objectives for it.

**Checked**

- By script: ids and names are unique, and the example rows match, except for two season labels changed afterwards: Change the Program is Season 7.1 (official numbering) and Kill the Snitch is Season 0. The seed has not been run against the Supabase database yet.
- By script: every row of all four seed files fits the columns and checks in `schema.sql`.

**AI use**

- Claude Code read the wiki pages, worked out the season labels, and wrote the rows, the schema change and this entry.

## 2026-12-16: Dates shown as day.month.year

**What changed**

- The home page and the play page show the puzzle date as `16.12.2026` instead of `2026-12-16`, using a new `displayDate` helper in `core/puzzle-day.ts`.

**Why**

- Only the displayed text changes. The database, the saved guesses in localStorage and the daily pick keep `YYYY-MM-DD`, because they compare and store dates in that form.

**Checked**

- Unit test for `displayDate`; `ng test` and `ng build` pass.

**AI use**

- Claude Code made the change, the test and this entry.

## 2026-12-16: Map and Amp modes are playable

**What changed**

- New mode configs `game/modes/map.ts` and `game/modes/amp.ts`, loaders for both tables in `data/dataset.service.ts`, and both modes switched on in `game/modes/mode.ts`. All four daily puzzles can now be played.
- Map columns: Environment, Prime Asset, Objectives (Higher/Lower), Release season (Higher/Lower), Type.
- Amp columns: Category, Unlock level (Higher/Lower), Invasion effect (Yes/No), Effect type.

**Why**

- Release season is text in the database, so `seasonRank` turns it into a position in time: Season 0, Full Release, Season 1, Season 1.1, and so on. Higher means the answer came out later. This settles the open decision in the "Trials map data" entry.
- With all four modes on, a perfect day (and so the perfect streak) is possible for the first time.

**Checked**

- `ng test`: 86 tests pass. `ng build` passes, with the same bundle budget warning as before.
- The live Supabase tables return 66 maps and 33 Amps with the columns the app asks for.
- Not checked yet: playing both modes in the browser.

**AI use**

- Claude Code wrote the configs, the loaders, the tests and this entry.

## 2026-12-17: Rig duration added

**What changed**

- `rig_tiers` in `supabase/schema.sql` has a new text column `duration_seconds`: how long the Rig's effect lasts. It holds one number or `Unlimited`.
- `supabase/seed/rigs.sql` fills it for all 48 tiers. Tiers 1-3, then 4-8: Stun 5 and 8, Blind 15 and 20, Heal 2 and 4. Jammer 4 and 2.5 (its hack speed). X-Ray is 8 and Barricade `Unlimited` at every tier.

**Why**

- The column is on `rig_tiers` and not `rigs`, because the Extended Duration upgrade (tier 4) changes the value for Stun, Blind and Heal, and Improved Jammer (also tier 4) changes it for the Jammer.
- The wiki's Rigs page lists no duration for the Jammer, so its hack speed is stored instead. That is the time for most targets; a Secret Room door takes 6 seconds, then 5. Stun uses the duration against normal enemies (the wiki gives 5.5 seconds against Reagent Imposters).
- The column is nullable, so `schema.sql` can add it to a table that already has rows.

**Still open**

- X-Ray's 8 seconds is also the second number in its `cooldown_seconds`.

**Checked**

- By script: all 48 rows have 7 values and a duration the column's check accepts. The files have not been run against the Supabase database by Claude Code.

**AI use**

- Claude Code read the wiki page and wrote the rows, the schema change and this entry.

## 2026-12-17: Rig mode shows Duration

**What changed**

- Rig guesses have a Duration column (from `rig_tiers.duration_seconds`), after Range, with Higher/Lower arrows. The home page's Rig text mentions it too.

**Why**

- `Unlimited` (Barricade) is read as infinity, so it counts as higher than every number and still gets an arrow.
- For the Jammer, the column shows its hack speed, because it has no duration.

**Before deploying**

- The live `rig_tiers` table didn't have `duration_seconds` when this was written. Rig mode can't load until the column is added in Supabase.

**Checked**

- `ng test`: 88 tests pass. `ng build` passes, with the same bundle budget warning as before.
- Three guesses in the browser, at desktop and phone width, with the durations simulated because the live column was missing.

**AI use**

- Claude Code wrote the column, the tests and this entry.

## 2026-12-19: Admin pages (PLAN tasks for Dec 17–19)

**What changed**

- `supabase/schema.sql`: a function `is_admin()` and two policies, "Admins read all profiles" and "Admins read all results". Admins can read every profile and result, but can't add or change any.
- `adminGuard` is real now: guests go to `/login` (and come back afterwards), players go home, admins get through. An Admin link shows in the nav for admins only.
- `/admin`: every user in a table (new shared `user-table` component), with a search box that filters by username as you type. A line under the box says how many users are shown, and screen readers announce it.
- `/admin/users/:id`: the user's streaks, results per mode and full history, newest first.
- New `UsersService` (`data/users.service.ts`) reads the profiles. The per-mode table from `/stats` moved into a shared `mode-summary` component, so `/stats` and the user page both use it.

**Why**

- `is_admin()` is `security definer`: a policy on `profiles` that read `profiles` directly would call itself forever. Inside the function the read skips RLS, so it can check the caller's role.
- The guard only hides the pages. A player who calls the API from the console still gets only their own rows, because the database checks `is_admin()` itself.
- The search filters the list already loaded in the browser, with no new request per keystroke. That's fine for a class-sized user list; with thousands of users it should search in the database instead.
- The Admin role is set by hand in the SQL editor (the command is at the top of `schema.sql`). There is still no update policy on `profiles`, so nobody can make themselves an admin from the browser.

**RLS test (PLAN section 3), on the live site, 2026-12-19**

- Ran `schema.sql`'s new function and policies in the Supabase SQL editor, and made `FilipTest2` an admin there.
- Then, in the browser console, logged in, a script read `profiles` and `game_results` straight from the Supabase API with the login token (`select=*`, no filters):
- As player `FilipTest1`: 1 profile (its own) and 9 results, all its own. Results 4 and 5 were missing.
- As admin `FilipTest2`: all 4 profiles and all 11 results. Results 4 and 5 belong to `BathroomToaster`, so the player really was blocked from another user's rows.
- Pasting into Chrome's console first needs `allow pasting` typed in. The first try also failed because the Markdown fence lines got pasted along with the code.

**Checked**

- `ng test`: 99 tests pass, with new ones for the guard, the search filter and both admin pages. `ng build` passes; the bundle budget warning is now 1.24 kB over (was 470 bytes).
- In the browser as a guest: `/admin/users/abc` goes to `/login?returnUrl=%2Fadmin%2Fusers%2Fabc`, and there's no Admin link. Not checked yet: the `/admin` pages themselves, logged in as an admin.

**AI use**

- Claude Code wrote the function, policies, guard, pages, tests and this entry.

## 2026-12-19: Plan for Dec 19–22 changed to friends, leaderboard and nice to haves

**What changed (PLAN.md only, no code)**

- Dec 19–22 is now friends (send, accept, decline and cancel requests, friends list, remove), a leaderboard for you and your friends, and the proposal's four nice to haves: share result, hint, archive, and the stable-answers fix the archive needs.
- Section 2 has the new routes `/friends`, `/leaderboard`, `/archive` and `/archive/:date/:mode`.
- Section 3 has a `friendships` table, its RLS rules, and two `security definer` functions, `find_player()` and `friends_leaderboard()`.

**Why**

- Friends get read access through functions instead of through `profiles` and `game_results` policies. A policy grants whole rows, so a friend would see every column; the functions return only the username, guesses and streaks. They also stand in for the "views for per-user stats" the proposal planned for MySQL.
- `find_player()` only matches an exact username, so a player can't use it to list every account.

**Gaps found by comparing PLAN.md with PROPOSAL.md**

- Stats charts (a must have) were planned for Dec 15–17 and aren't built yet. They're carried over to the top of Dec 19–22.
- The proposal's edge case "adding new items to the pool without changing past days' answers" was in section 4b but never scheduled. It's now its own task, before the archive, because an archive is useless if past answers change.
- The proposal's known trade-off (answers can be worked out in the browser, so a player could cheat) wasn't written down anywhere. It's now on the Dec 25–26 list, along with a summary of what changed from the proposal.
- Not carried over: asking both professors about sharing the database with the Databases course. That was about the MySQL plan, and Supabase replaced it (Dec 8 entry).

**AI use**

- Claude Code compared the two files and wrote the new plan section and this entry.

## 2026-12-20: Share result button

**What changed**

- After a win, a "Copy result" button copies the result to the clipboard: the mode, the date, the guess count, and one row of squares per guess, oldest first (🟩 correct, 🟨 partial, 🟥 wrong), plus the site's link.
- `game/share.ts` builds the text (`resultText`). The new shared component `shared/share-button` does the copying. The game board shows it in the result box.

**Why**

- The text never includes item names or tile values, so sharing can't spoil the answer for friends.
- "Copied!" appears in a live region, so screen readers announce it. If the browser blocks the clipboard, the text is shown in a box to copy by hand.
- There's no button on "Already solved today" (solved on another device), because there are no guesses on this device to build a grid from.

**Checked**

- New unit tests for the text and for the button (copied, and clipboard blocked). `ng test` and `ng build` pass.

**AI use**

- I made the changes myself, following step-by-step instructions and code samples from Claude Code, which also reviewed the result.

## 2026-12-20: Stable daily answers (append-only cycles)

**What changed**

- `characters`, `maps`, `rig_tiers` and `amps` have a new column `added_on` (a Skopje date). Existing rows are `2026-12-13`, the day before launch; new rows get the day they're added.
- The loaders read it onto each item as `addedOn`. It isn't one of any mode's attributes, so players never see it in the game.
- `pickDaily` now works in cycles. A cycle steps through its pool once, one item per day, shuffled with the mode's seed plus the cycle number. A cycle's pool is every item added before the cycle starts.

**Why**

- Before, adding one item reshuffled the whole pool and changed past and future answers (PLAN 4b, and the proposal's edge case). Now an item added today waits for the next cycle, so no past day and no day in the current cycle changes. The archive needs this.
- The pool counts items added _before_ a cycle starts, not on the same day. Otherwise an item added during the day a cycle began would change an answer people had already seen that morning.
- The first cycle keeps the same seed and items as before, so no current answer moved when this went live. Amp's first cycle is the shortest and ends on Jan 15.

**Rejected options**

- **Schedule table:** works, but needs answers filled in ahead of time and a second copy of the pick logic in SQL.
- **Seasons:** close to this, but someone has to decide when each season starts. Cycles start by themselves when the last one runs out.

**Rules this depends on**

- Never delete a dataset row: that shrinks an old cycle's pool and changes its answers.
- Never set `added_on` by hand, and never backdate it: that puts an item into an old cycle.

**Checked**

- New tests: adding an item leaves every day of the current cycle the same; a new item joins in the next cycle; the first cycle matches the old answers; no repeats within a cycle. `ng test` and `ng build` pass.
- The SQL is run in Supabase: all four tables return `added_on`.

**AI use**

- I made the changes myself, following step-by-step instructions and code samples from Claude Code, which also reviewed the result and added the doc comment on `pickDaily`.

## 2026-12-20: Hints

**What changed**

- After 5 wrong guesses, a "Show hint" button appears under the guess box. It reveals one attribute of the answer: game origin for Character, environment for Trials map, which Rig for Rig (you still have to find the tier), and category for Amp. Before that, a line says how many wrong guesses are left until the hint.
- Each mode's config names its hint attribute (`hintKey`), and `buildPool` turns it into the label and display text, using the same formatting as the tiles.
- Opening the hint is remembered in localStorage for that day and mode, so a refresh keeps it shown. Focus moves to the hint when it opens, because the button disappears.
- The share text says "Solved in N guesses with a hint" when the hint was used.

**Decisions**

- A win with a hint still counts for streaks. The share text is where it shows, so the database doesn't change.
- The hint is only remembered on the device it was opened on, so a player could open it on one device and play on another. That's fine for a friend-group game.
- I picked attributes that narrow the answer down without naming it.

**Checked**

- Unit tests for the Rig and Map hints and for the share text with a hint. `ng test` and `ng build` pass.

**AI use**

- I made the changes myself, following step-by-step instructions and code samples from Claude Code. Claude Code's sample tests had a bug (an apostrophe inside single quotes); it also fixed that, the missing `hintKey` in three modes, the hint styles, and a misplaced comment, and reviewed the result.

## 2026-12-20: Spaces in the shared result grid

**What changed**

- The squares in each row of the shared result now have one space between them (`🟥 🟨 🟩`), and the share test expects that.

**Why**

- Without spaces the rows looked squished together when pasted into a chat.

**AI use**

- Claude Code made the change.

## 2026-12-20: Plan change: Endless mode instead of the archive, and a streak per mode

**What changed (PLAN.md only, no code yet)**

- The archive of past days is dropped. In its place, Endless mode (`/endless/:mode`): unlimited rounds with a random answer each time, never saved and never counted for streaks.
- New: a separate streak for each game mode in Endless mode: rounds solved in a row, with a current and best number. The daily streak stays as it is.
- Share result, hints and stable answers are ticked off in the plan.

**Why**

- Endless mode is much more enjoyable and replayable than an archive. An archive would be fun, but it would take away from the fun of keeping up the daily streak and the fear of missing out: if past days can be played later, missing one doesn't matter.
- Endless rounds aren't saved, so the daily puzzle stays the only thing that counts for streaks.
- The per-mode streak is for Endless only, so the daily streak stays the one shared streak that the fear of missing out is about.
- The stable-answers fix was planned for the archive, but it's still useful: adding data never changes a day's answer.

**AI use**

- Claude Code updated PLAN.md and wrote this entry, using my reasons for the change.

## 2026-12-20: Endless streak per mode (helpers and storage)

**What changed**

- `game/endless.ts`: `randomAnswer` picks a round's answer (never the same twice in a row), and `afterGuess`, `afterGiveUp` and `resumeStreak` work out a mode's Endless streak.
- `data/endless-storage.service.ts`: keeps each mode's streak (current, best, and whether a round is open) in localStorage under `outlastle:endless:<mode>`, and ignores broken values.
- The per-mode streak columns I'd started adding to the daily stats table were taken out again: per-mode streaks are for Endless only.

**Decisions**

- In Endless you can always keep guessing, so nothing would ever break a streak. A "Give up" button that reveals the answer resets the streak to 0.
- Leaving a round after guessing in it (refresh, closing the tab) counts as giving up, so you can't skip a hard round by reloading. Opening Endless and leaving without guessing doesn't count.
- The streak is kept in localStorage, not the database, because Endless rounds are never saved. It works for guests too, but only on that device.

**Checked**

- Unit tests for the pick, the streak rules and the storage. `ng test` (123 tests) and `ng build` pass.

**AI use**

- Claude Code wrote the helpers, the storage service and their tests, and took out my per-mode columns from the daily stats table (they also had their headers in the wrong order and broke the build without a `today` input).

## 2026-12-20: Endless board

**What changed**

- `features/endless/endless-board.ts` and `.html`: the board for Endless rounds. Same guess box, tiles and hint as the daily board, a random answer each round, a "Next round" button after a win, a "Give up" button that shows the answer, and the mode's streak, best and rounds solved this visit.
- Guesses are kept in memory, so a refresh starts a new round. Only the streak is saved, in localStorage.
- New component tests: solving two rounds gives a streak of 2 and saves it; giving up shows the answer and resets the streak but keeps the best; leaving a round after a wrong guess resets the streak when the page opens again.

**Decisions**

- `guessIds`, `hintShown` and `gaveUp` are `linkedSignal`s with the answer as their source, so setting a new answer in `nextRound()` clears the guesses, closes the hint and the result box with no extra code.
- The streak is loaded once when the board opens and is only saved after a guess or a give-up, so working it out stays free of side effects.

**Checked**

- `ng test` (126 tests) and `ng build` pass. The page and route came in the next entry, and the browser check is there.

**AI use**

- I wrote the board following Claude Code's instructions and code. Claude Code then fixed a missing `EndlessStreak` import that broke the build, a heading that showed "Solved in…" twice (and also when giving up), a stale doc comment, and a save inside the streak signal's computation, then added the component tests.

## 2026-12-20: Endless page and route, and old to-dos closed

**What changed**

- `features/endless/endless.ts`: the Endless page. It loads the mode's pool and shows the board, says Endless has its own streak and doesn't count for the daily streak, and links back to the daily puzzle. Unknown modes get the same "Unknown mode" message as `/play`.
- `app.routes.ts`: `/endless/:mode`, lazy-loaded, titled "Endless · Outlastle".
- `game-board.html`: "Keep playing in Endless mode" under the result after a win, and under "Already solved today".
- `angular.json`: the initial bundle warning budget went from 500 kB to 550 kB (the error limit stays 1 MB). This settles the open decision from Dec 14. The first load is about 502 kB, and most of it is Angular and the Supabase client, which the nav needs on every page, so there was nothing to trim without making login state load late.

**Old to-dos, checked through the DEVLOG**

- Dec 11, Netlify: refreshing `/play/rig`, `/stats` and an unknown path on the live site returns 200, so the SPA fallback works, and the live URL is in the README. The live site is still the Dec 14 version on purpose: I'm not redeploying for now to save Netlify build credits, so the newer features are only on GitHub until then.
- Dec 13, database: `schema.sql` was run and RLS was tested live on Dec 19 (see the admin entry). Stable answers were settled on Dec 20.
- Dec 13, Range not shown in Rig mode: done the same day ("Rig mode shows Range and both cooldown values").
- Dec 14, streak trigger against the real database, and Dec 19, `/admin` pages as an admin: I checked these myself on the live Supabase project; Netlify and Supabase are both fine.
- Dec 16, playing Map and Amp in the browser: both played to a win on the local server (Amp on Dec 20 for the hints, Map today).
- The data notes (Slippers and Noise Reduction look the same, the Knife and Escape 1960 left out, X-Ray and Jammer values, the midnight streak case) are accepted decisions, not to-dos.

**Checked**

- `ng test` (126 tests) and `ng build` pass, with no budget warning now.
- In the browser on the local server, as a guest:
  - `/endless/rig`: two solved rounds show "Streak: 2 · Best: 2" and save it; "Next round" clears the table and moves focus to the guess box; "Give up" shows "You gave up." and the answer, moves focus to it, and drops the streak to 0 while the best stays.
  - Refreshing after a guess in an unfinished round shows the streak as 0, with the best kept.
  - `/endless/map` has its own streak (0), and `/endless/nope` says "Unknown mode".
  - Solving today's `/play/map` shows the "Keep playing in Endless mode" link to `/endless/map`.

**AI use**

- Claude Code wrote the page, route, link and budget change, went through the DEVLOG for open to-dos, ran the checks and wrote this entry. The Netlify and Supabase status comes from me.

## 2026-12-20: Gluskin, Manera and Dennis told apart

**What changed**

- `supabase/seed/characters.sql`: Eddie Gluskin's career is now Patient and Enforcer, and Frank Manera's is Patient and Cannibal. Dennis stays Patient only.

**Why**

- Eddie Gluskin, Frank Manera and Dennis had the same affiliation, game origin, gender and career, so guessing one when another was the answer showed four green tiles without being correct. A script compared all 51 characters the way the game does (lists ignore order, case doesn't matter): these three were the only match, and after the change there are none.
- "Enforcer" is spelled the same as on Marta, so the two share a career for partial matches.
- Dennis isn't the only Patient-only character (The Twins are too), but his game origin is different, so they never look the same.

**Checked**

- The duplicate check script finds 0 groups of identical characters in the seed. The live table needs the update below run in the Supabase SQL editor (or the whole seed file run again).

**AI use**

- I chose the new careers. Claude Code edited the seed, ran the check, wrote the SQL update and this entry.

## 2026-12-20: Endless from the home page, saved to the database, and split stats

**What changed**

- Home page: every mode card has two buttons, Daily and Endless, so Endless is there from the start. The card title is no longer a link. The intro mentions Endless.
- `supabase/schema.sql`: new `endless_stats` table, one row per player and mode (rounds solved, total guesses, current and best streak). Players can only read their own rows and admins can read all; nobody can write the table directly. The app calls the new `record_endless_round(mode, guesses, solved)` function, which adds a solved round or resets the streak after giving up, on the server.
- `EndlessStatsService` reads the table and calls the function. On the Endless board, a logged-in player sees their saved streak, and every solved or given-up round is recorded; if saving fails, the result box says so. Guests keep the streak in localStorage as before, and the Endless page tells them to log in to save it.
- `/stats` is now in two parts: **Daily puzzles** (the streaks and the by-mode table, unchanged for now) and **Endless** (rounds solved, average guesses and best streak for each mode). `/admin/users/:id` shows the Endless table too.
- Shared `EndlessSummary` table component and `summarizeEndless`, and a `.button-link` style for links that look like buttons.

**Decisions**

- Endless gets its own table instead of rows in `game_results`, so daily results and the daily streaks are never affected, and the stats are kept as running totals instead of a row per round.
- The numbers are worked out in the database function, not in the browser, so a player can't set their own streak from the console. They could still send made-up rounds, since the answer is picked in the browser; for a friend-group game that's acceptable.
- Leaving a round after guessing still counts as giving up. For a logged-in player it is recorded the next time Endless opens on the same device.
- The button labels are "Daily Rig puzzle" and "Endless Rig" for screen readers, so the four cards' buttons can be told apart; they start with the visible word, so voice control still works.

**Checked**

- `ng test` (136 tests) and `ng build` pass. New tests cover the summary, the saved streak, recording a solved round, giving up and a round left open, a failed save, the card buttons, and the admin user page's Endless table.
- In the browser on the local server, as a guest: the home cards show Daily and Endless at desktop and phone width, and Endless on the Rig card opens `/endless/rig` with the log-in note.
- Not checked yet: the new SQL hasn't been run, so saving rounds and the Endless part of `/stats` haven't been tried against the real database.

**AI use**

- I asked for Endless on the home page, database-backed Endless streaks and the split stats page. Claude Code wrote the SQL, the service, the board, home, stats and admin changes, the tests and this entry.

## 2026-12-21: Friends, player search and confirm password

**What changed**

- `supabase/schema.sql`: new Friends block.
  - `friends` table (`user_id`, `friend_id`, `created_at`), one row per friend you've added. You can only read, add and remove your own rows.
  - `is_friend(target)`, a `security definer` function like `is_admin()`. New policies use it so you can read the profile, `game_results` and `endless_stats` of anyone you've added. Nobody can change them.
  - `search_users(query)`: id and username of up to 10 players whose username contains the text (at least 2 characters, ignoring case, never you). It only returns those two columns, so searching doesn't open up anyone's profile.
- Header: once logged in, a "Find players" search box sits left of the username. Results show **Add** for other players and a **Stats** link for friends. After adding, focus moves to the new Stats link, and screen readers hear how many players were found and who was added. Escape or clicking outside closes the results.
- `/stats`: friends take the right-hand eighth of the page (a 7 : 1 grid; on a phone the list drops below the stats). Hovering over a friend, or tabbing to them, shows their daily streaks (current, longest, perfect). The streaks stay open while the pointer moves onto them, and Escape hides them. Clicking a friend opens their stats.
- New `/users/:id` page (logged in only): the friend's stats laid out like `/stats` (Daily puzzles, then Endless), with a button to remove them. Anyone you haven't added shows as "You can only see the stats of players you've added as friends".
- The streaks and by-mode table moved into a shared `DailyStats` component, used by `/stats` and the friend page.
- Register: a **Confirm password** field. The account is only created when it matches the password exactly, character for character; otherwise it says "The passwords don't match."

**Plan change**

- The plan had friend *requests* (pending, then accepted) and kept friends' tables closed, showing only a leaderboard through functions. I asked instead for players to be searchable and added straight away, and for a friend's whole stats page. So adding is one-way, like following: adding someone lets you see their stats; they don't have to add you back, and it doesn't let them see yours. The `/friends` page and the request count in the nav are dropped; the leaderboard is still to do.

**Checked**

- `ng test` (149 tests) and `ng build` pass. New tests cover the search box (no search under 2 characters, matches, adding, Escape), the friends list (empty, link and streaks, Escape), the friend page (stats, not a friend, remove) and confirm password (mismatch blocks sign-up, exact match signs up).
- In the browser on the local server: the register page shows Confirm password, and different passwords show the error.
- After I ran the Endless and Friends SQL in Supabase: logged out, `friends` and `endless_stats` return nothing and `search_users()` and `record_endless_round()` refuse the call.
- In the browser on the local server, logged in as FilipTest2: searching "te" found FilipTest1 and BathroomToaster but not me; Add put FilipTest1 in the friends column and moved focus to the Stats link; the friend was still there after a reload; hovering showed their daily streaks; clicking opened their stats page; Remove took me back to `/stats` with no friends. No console errors.
- Fixed while checking: there was a small gap between a friend's name and their streaks, so the streaks closed while the pointer moved onto them. The gap is now covered.
- Not checked: that a player can't open the stats of someone they haven't added. My test account is an admin, and admins can read everyone. Logged out, those tables return nothing.

**AI use**

- I asked for friends, the header search, the friends column on `/stats` and confirm password. Claude Code wrote the SQL, the service, the components, the tests and this entry.

## 2026-12-21: Terminal design and beta notice

**What changed**

- Restyled the site after my "Sinyala Terminal" design mock-up (a single HTML file made with Tailwind). The design is ported into the app's own SCSS and CSS variables, not by adding Tailwind.
  - Dim green CRT palette, with IBM Plex Mono for body text, Oswald for headings and Share Tech Mono for labels (Google Fonts, linked in `index.html`).
  - Mode links in the header look like terminal tabs. Cards and the result box are recessed "terminal" panels. The guess box has a `>_` prompt.
  - Tiles use the mock-up's muted green, amber and crimson cells. They still show the ✓ / ~ / ✗ icon and text, so colour is never the only signal.
  - Home page has the "Murkoff Corporation // Project Lathe" kicker above a large title.
- New status bar above the navigation (`shared/status-bar`): today's puzzle date, a countdown to the next puzzle (midnight, Skopje time), and a **Screen effects** switch.
- CRT overlays (scanlines, vignette, rolling refresh bar, colour fringe) are decoration only: `aria-hidden`, they never catch clicks, and the switch turns them off. The choice is saved on the device.
- New footer on every page: "Outlastle is currently in beta", plus a fan-made disclaimer.

**Design decisions**

- The mock-up's muted grey-green text (`#5c6e62`) only reaches 3.5:1 contrast, below WCAG AA. Muted text uses `#8fa396` instead (6.9:1), and the corner vignette is lighter than in the mock-up so text near the edges stays readable.
- With `prefers-reduced-motion`, the flicker and rolling bar are off. In Windows high-contrast mode the overlays are hidden.
- The mock-up's own game logic, local stats and Random Trial were not copied. Only the look was used; the app's Supabase game stays as it is.
- The countdown counts from Skopje's wall clock, so on the two days a year the clocks change it is an hour off for that day.

**Checked**

- 153 tests pass, including 4 new ones for the status bar (countdown, switch, saved setting). The build passes.
- In the browser: home, a play page, the switch (turns the effects off and saves it) and a phone-width layout. No console errors.
- Not checked: guess tiles with real guesses, since a guess on the test account would save a real result for today.

**AI use**

- Claude Code ported the mock-up into the Angular styles and wrote the status bar and footer. I chose the design, and asked for the beta notice.

## 2026-12-21: Header on one line, cleaner home cards, bigger board cells

**What changed**

- Text has a slightly stronger red/cyan colour fringe (chromatic aberration). Mode tabs and outlined buttons get a softer version. The Screen effects switch still turns it off.
- The header fits on one line on screens 1024px and wider, even for an admin (six tabs, search, name and Log out). The tabs and gaps are tighter, the search box is narrower, and a long username is cut short with "…". Smaller screens still wrap.
- Home cards show only the mode name, today's status and the Daily / Endless buttons. The descriptions are gone.
- Guess boards (Daily and Endless): the table now spans the same width as the guess box, with its outer edges lined up with the input. All columns are the same width, cells are taller (5rem) so values fit, and the guessed name is a box like the tiles. On a phone the table keeps a minimum width and scrolls sideways.
- Fixed: the footer was drawn over the guess drop-down list.
- I also reworded the home page intro myself.

**Checked**

- 153 tests pass and the build passes.
- In the browser at 1024px and 1280px wide, logged in as an admin: the header is one line (60px tall). The board's left and right edges line up with the guess box to within 1px.
- The board was checked with three wrong Daily Rig guesses, with database writes blocked in the page. Those guesses were then removed from the browser's storage, so today's Rig puzzle is unplayed again.

**AI use**

- Claude Code made the changes I asked for and checked them in the browser.

## 2026-12-21: Activity calendar on the stats pages, Give up button

**What changed**

- New **Activity** calendar in the Daily puzzles part of `/stats` and a friend's stats page, between the streaks and "By mode". It works like GitHub's contribution graph.
  - One square per day for the past year (53 Monday-to-Sunday weeks, ending today).
  - The square gets greener for each daily board solved that day, from 1 to 4.
  - A day turns gold when any board was solved on the first guess.
  - Below it: a summary line ("N boards solved on M days in the past year, K gold days…") and a Less → More / First try legend.
- The logic is a pure function in `game/activity.ts`. The calendar is `shared/activity-calendar`.
- The **Give up** button in Endless now looks like the outlined Endless button on the home page, instead of a text link.

**Accessibility**

- The calendar is a real table with a caption, weekday row headers and "Week of …" column headers. Every square has its day written out for screen readers (for example "21.12.2026: 3 boards solved, one on the first try"), and the same text shows on hover.
- It sits in a labelled region that scrolls sideways on a phone.
- The legend is hidden from screen readers, since each square already says what it means.

**Checked**

- 162 tests pass, including new ones for the calendar logic and the component. The build passes.
- In the browser: the calendar shows my one solved day (20.12) in green. The month labels read Jan to Dec, with no overlap. The Give up button matches. No console errors.
- Not checked in the browser: a gold square, as the test account has no first-try solve. This is covered by the tests.

**AI use**

- Claude Code built the calendar and the button change I asked for.
