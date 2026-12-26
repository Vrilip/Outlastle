# Outlastle: dev log

What I changed and why, what broke along the way, and where Claude Code stepped in.

## 2026-12-08: Supabase instead of MySQL + Express

**Changed**

- My proposal had a Node.js + Express API sitting in front of a MySQL database. I swapped both out for Supabase: hosted Postgres, built-in auth, and an API I can hit straight from Angular via `@supabase/supabase-js`.
- Set up the Supabase project in Frankfurt. The URL and publishable key live in `src/environments/environment.ts`.

**Why**

- The backend isn't graded, so I want as little of it as possible. With Supabase there's no Express server to write, host, or look after, and I don't have to find a separate database host.
- Sign-up, login, sessions, and password hashing are already built in, so I don't have to write my own JWT logic.
- Admin rules live in the database as row-level security (RLS) policies, which nobody can bypass from the browser.
- The project guidelines allow Supabase, and the free tier (500 MB database, 50,000 MAUs) is way more than I need.

## 2026-12-11: The Angular project

**Changed**

- Created the Angular app, plus the first `AuthService`, auth guard, and admin guard files (empty for now).
- Added the Supabase client (`core/supabase.client.ts`) and environment files.
- Added `netlify.toml` for Netlify hosting so every route goes to `index.html` and refreshing any page doesn't give a 404.
- Added `CLAUDE.md` (coding rules for Claude Code) and `.mcp.json` to connect it to the Angular CLI.

## 2026-12-11 (later): Matching the repo to my plan

I wanted the folders and files from my plan in place before starting on real features.

**Changed**

- **Renames:** `auth.ts` -> `auth.service.ts` (`Auth` -> `AuthService`), `auth-guard.ts` -> `auth.guard.ts`, `admin-guard.ts` -> `admin.guard.ts`, plus their specs and imports.
- **Database files:** created a blank `supabase/schema.sql` and a `supabase/seed/` directory.
- **Stubs:** `core/puzzle-day.ts`, `game/attribute-types.ts`, and `game/compare.ts` only have comments in them. Game modes, data services, pages, and shared components are empty folders for now.
- Started this dev log.

**AI:** Claude Code handled the renames.

## 2026-12-11 (later): Routes and placeholder pages

**Changed**

- Created placeholder pages for every planned route (home, play, login, register, stats, admin, per-user admin, and not found), each just a heading and a line of text.
- Set up lazy-loaded routes, each with its own title, in `app.routes.ts`. Put `authGuard` on `/stats` and `adminGuard` on the admin routes. Both let everyone through until auth exists.
- Enabled `withComponentInputBinding()` in `app.config.ts` so `:mode` and `:id` go straight into component inputs and I don't have to read `ActivatedRoute`.
- Replaced the Angular starter page with a basic nav bar and a `<main>` around `<router-outlet>`, and updated `app.spec.ts` to match.
- Rewrote the README to cover the stack, local setup, routes, Supabase key usage, and free-tier pausing.

**Decision:** With lazy loading, each page is its own file, so the first download stays small.

**AI:** Claude Code wrote the placeholder pages, routes, nav bar layout, and README.

## 2026-12-13: Database, auth, and the first two playable modes

You can actually play Character and Rig now.

**Changed: database and login**

- **Tables:** `profiles`, `game_results` (one row per user, day, and mode), `characters`, `maps`, `rigs`, `rig_tiers`, and `amps`, plus a sign-up trigger that creates a profile row.
- **Security:** RLS is on for all tables. Anyone can read the game data. Users can read only their own profile and results, and insert their own results only for today or yesterday in Skopje time. There are no update policies, so nobody can edit roles or streaks from the browser.
- **Seed files:** starter templates for Rigs and Characters, still empty of rows.
- **Auth:** `AuthService` handles sign-up, login, and logout, and shares the user and profile as signals. `authGuard` sends logged-out users to login and brings them back after. I also added `guestGuard` to keep signed-in users off login/register.
- **Login and register** pages now work, using Signal Forms. Nav switches between Log in / Register and username / Log out.

**Changed: the game**

- **Daily puzzle** (`core/puzzle-day.ts`): picks the answer from today's date in Skopje. It sorts the pool by ID, shuffles it with a fixed seed for each mode, and moves one item per day since launch on 2026-12-14.
- **Comparison engine** (`game/compare.ts`): handles exact, partial, numeric, and ordered attributes. Rigs get one extra rule, where the right Rig at the wrong tier counts as partial.
- **Mode configs** under `game/modes/`: one small config per mode. Character compares role, affiliation, games, and first appearance. Rig compares Rig, tier, cooldown, and uses, and every Rig + tier pair is its own answer.
- **Data services:** `DatasetService` loads answer pools, `ResultsService` reads and saves results, and `GuessStorageService` saves today's guesses in `localStorage`.
- **Shared components:** autocomplete guess input, guess row, attribute tile (color, icon, text, plus Higher/Lower), and loading/error/empty states.
- **Gameplay:** wins are saved when you're logged in, even if you solved the puzzle as a guest first. You can't replay a solved day. Map and Amp still show "not ready yet".
- **Styling:** dark theme with good contrast, visible focus outlines, and a skip link.

**Decisions**

- Wrapped the Supabase client in an injection token (`SUPABASE`) so tests can use a fake one and never touch the network.
- Only wins are recorded (`solved` is always true), with unlimited guesses like Loldle.
- You can only save wins for today or yesterday (Skopje time). That stops people from adding wins for other days through the console, but still counts wins right around midnight.
- Added a Tier tile to Rig mode (not in my original proposal) because two tiers with the same cooldown and uses would otherwise look the same.

**Still open**

- Adding rows reshuffles the pool and changes past answers. (Fixed on Dec 20.)
- Supabase email confirmation is on by default, and the register page handles it.
- Initial bundle is 499 kB, right on the 500 kB warning threshold.

**AI:** Claude Code helped build the schema, auth, puzzle-day logic, comparison engine, mode configs, services, components, and tests. It did most of the work on auth, where I got stuck.

## 2026-12-13 (later): Real Rig data

**Changed**

- **Populated `supabase/seed/rigs.sql`:** 6 Rigs (Stun, Blind, Heal, X-Ray, Barricade, Jammer) x 8 tiers = 48 answers, taken from the Outlast Wiki and written up in `RIGS_DATA.md`.
- **Changed `cooldown_seconds` to text and added `range_m` (text):** each stores either a single number or `'a, b'`:
  - Blind `range_m`: smoke range and trigger range.
  - Barricade `cooldown_seconds`: cooldown and install time.
  - Blind `cooldown_seconds`: adds a second value of `30` starting at tier 5; X-Ray has a second value of `8` across all tiers.
- Added a check constraint for that format and updated `schema.sql` so it can update an existing table.
- `DatasetService` parses the string and keeps only the first number for now so comparing Cooldown as a number keeps working.

**Decisions**

- I dropped my first idea, separate nullable columns, and went with one text field. It's easier to read and type, but the app has to parse it and the database can't compare it as a number.
- For X-Ray, `cooldown_seconds` is the total charge. For Jammer it's the base cooldown, since the real time depends on the target.
- Left out effects that only happen in some cases (Stun tier 5, Blind tier 5) and the Imposter Knife Rig.

**AI:** Claude Code helped write the schema update and seed file, though the seed data took a lot of back-and-forth to get right.

## 2026-12-13 (later): Simpler partial tiles

**Changed**

- Renamed "Partly right" to "Partial" (including in the screen-reader guess summary).
- Higher/Lower arrows now show only on wrong tiles, never on partial ones. Added a test for it.

**AI:** Claude Code made the change and wrote the test.

## 2026-12-13 (later): Range, and both cooldown numbers

**Changed**

- Added a `Range` column after `Uses` on Rig guesses.
- Cooldown and Range now show all their values, not just the first (for example, `72 s, 3.5 s` on Barricade and `4.25 m, 1.5 m` on Blind).
- Added `compareNumberLists` to compare two-number values:
  - All equal -> exact match
  - First differs -> wrong, with an arrow for the first value
  - First matches, rest differ -> partial, no arrow
- Added tests for `compareNumberLists`, parsing, and Rig columns.

**Decision:** An arrow can only point one way, so it follows the first value. If the first value matches but the others don't, it's partial.

**AI:** Claude Code ran the tests.

## 2026-12-13 (later): Repo cleanup

**Changed**

- Added `RIGS_DATA.md` to version control.
- Took `PLAN.md` out of git and added it to `.gitignore`, so it's just my own local notes.

**Why**

- `PLAN.md` was getting messy and no longer matched the project. Parts of the main idea still held up, but other details were way off.

**AI:** Claude Code made the edit.

## 2026-12-13 (later): Different columns for Character

**Changed**

- Swapped **role, games, and first appearance** for **game origin, gender, and career**, keeping **affiliation**.
- Affiliation, game origin, and gender have to match exactly and have no arrows. Career is a list, so all the same is exact, some in common is partial, and nothing in common is wrong.
- `game_origin` can only be one of the four game names, and every character needs at least one career.
- Made `schema.sql` safe to run again (it updates the existing table), updated the seed template, and added tests.

**Why:** Game origin, gender, and career fit the cast better, and Higher/Lower arrows on a game origin made no sense.

**AI:** Claude Code made the changes and wrote the tests.

## 2026-12-13 (later): Upper and lower case don't matter any more

**Changed:** The shared comparison engine now ignores upper/lower case and extra spaces at the start or end, so `'Murkoff'` matches `'murkoff'` across all modes. Added tests.

**Why:** Mixed upper and lower case in the seed data shouldn't make a right answer count as wrong.

**AI:** Claude Code made the change and wrote the tests.

## 2026-12-13 (later): Affiliation becomes a list

**Changed**

- Turned `affiliation` into a list so characters with multiple groups (such as Ex-Pop and Murkoff) get a partial match when they share at least one group.
- Updated `schema.sql` to turn the existing text values into lists of one without losing rows.
- Updated all 51 characters in `supabase/seed/characters.sql` to the list format and added partial-match tests.

**AI:** Claude Code did the changes and tests.

## 2026-12-14: Streaks, stats and a real home page

**Changed**

- **Streaks:** Added a DB trigger that works out the current, longest, and perfect streaks on each saved win. The current streak goes up the next day, stays the same on the same day, and goes back to 1 after a missed day. A perfect day needs all four modes.
- **Stats page (`/stats`):** Shows the three streaks plus a summary table for each mode (solved count, average guesses, best score).
- **Home page:** Four mode cards that show how you're doing today (`Solved in N guesses`, `In progress`, `Not played yet`, or `Coming soon` for Map and Amp). Logged-in users see their streak, and guests are asked to log in.
- The status comes from the DB if you're logged in, and from local storage if not (I added a `solved` flag next to the saved guesses).
- Loads the profile again after a win, so the new streak shows up right away without a refresh.

**Decisions**

- Locked the profile row inside the trigger so two saves at the same time can't read old streak counts.
- The trigger only runs on wins, so an old streak number can stay in the DB after missed days. `shownStreak` shows `0` once the last win is older than yesterday.

**Known limits**

- Saving yesterday's win after today's (possible around midnight) won't update the streak.
- Initial bundle is now 470 bytes over the 500 kB warning limit.

**AI:** Claude Code wrote the trigger, helpers, components, and tests.

## 2026-12-14 (later): What broke in the first week

- **Character columns.** The first set of attributes was weak, so I replaced it with game origin, gender, and career. My first seed edit failed because of a space in `game origin`, columns that didn't exist, and an extra semicolon that cut off the statement. The fix was to update the schema and seed together and have `schema.sql` update existing tables. Career and affiliation later became lists for characters with more than one.
- **Rig columns.** Attributes with two values didn't fit in one number column. I gave up on separate nullable columns and used text in a set format, checked by the database.
- **Missing Rig values.** The first version kept only the first cooldown number and ignored range. Guesses now show every value and have a `Range` column.
- **Confusing arrows.** The arrow now follows only the first number, with no arrows on partial matches or game origin.
- **Case sensitivity.** `'Murkoff'` vs `'murkoff'` didn't match. Comparisons now ignore case and extra spaces.
- **Testing the Supabase client.** Switched from a plain export to an injection token, so tests can use a fake client and make no network calls.
- **Repo cleanup.** Added `RIGS_DATA.md` and took `PLAN.md` out of git.

**AI:** Claude Code made most of these fixes (as noted above) and put this recap together from the log and git history.

## 2026-12-14 (later): The live URL

**Changed**

- Added the link to the live site (`https://outlastle.netlify.app/`) to the README.
- Filled in two earlier notes: which region Supabase is in, and that there's no MySQL version.

**AI:** Claude Code made the updates.

## 2026-12-16: Getting the database ready for maps and Amps

Got the schema and seed templates ready so I could build Map and Amp.

**Changed**

- Replaced `cost` with `has_invasion_effect` (boolean) for Amps.
- Renamed `area` to `environment` for maps.
- Added updates for both in `schema.sql` that are safe to run more than once.
- Created seed templates for maps and Amps in the same layout as the others, with notes for each column.

**AI:** Claude Code wrote the templates and schema updates.

## 2026-12-16 (later): Amp data

**Changed**

- Added 27 Reagent Amps and 6 Imposter Gadgets from the Outlast Wiki: name, category, unlock level, and Invasion effect flag.
- Added effect types (not present on the wiki): Stealth, Throwables, Access, Recharge, Items, Speed, Healing, and Survival, documented in the seed file.

**Decision:** Gadgets are the Imposter version of Amps, so they go in the same table, under category `Gadget`. They all have `has_invasion_effect = true` since they're Invasion-only. Four effect types are Gadget-only: Disruption, Trap, Detection, and Lure.

**Known limit:** Slippers and Noise Reduction have the same values in every column, so guesses can't tell them apart.

**AI:** Claude Code scraped/read the wiki page, wrote the rows, and ran the seed script.

## 2026-12-16 (later): Trials map data

**Changed**

- Added 66 trials from the Outlast Wiki with name, environment, Prime Asset, objective count, release season, and type.
- Changed `release_season` to text (e.g., `'Season 0'`, `'Full Release'`, `'Season 7.2'`).
- Changed `size` to `type` (`TRIAL` or `MK-CHALLENGE` instead of small/medium/large).
- Put closed beta and early access trials under `'Season 0'` and removed those old values from the DB checks.

**Decisions**

- Objective counts leave out sub-objectives and introductory-difficulty objectives. If a trial has no objective list, I count the rows in the wiki's Hints table instead.
- Used `'Season N.1'` and `'Season N.2'` for trial updates after a season's launch, like Red Barrels' Season 7 names. Claude Code worked these out from the wiki dates.
- Left out `Escape, 1960` since it's no longer playable and has no objective list on the wiki.

**Mistakes caught:** Two season labels were wrong. *Change the Program* belongs to `Season 7.1` and *Kill the Snitch* belongs to `Season 0`.

**AI:** Claude Code read the wiki pages, worked out the season labels, wrote the rows and schema update, and ran the scripts.

## 2026-12-16 (later): Changing how dates are shown

**Changed:** Dates on the home and play screens now show as `16.12.2026` instead of `2026-12-16`, using a `displayDate` helper with unit tests.

Stored dates, saved guesses, and daily selection keys stay `YYYY-MM-DD` so they're easy to store and compare.

**AI:** Claude Code wrote the helper and test and changed the UI.

## 2026-12-16 (later): All four modes are playable

**Changed**

- Map and Amp are playable now, with their own configs and loaders, instead of saying "Coming soon".
- Map compares environment, Prime Asset, objectives, release season, and type, with Higher/Lower arrows on objectives and release season.
- Amp compares category, unlock level, Invasion effect, and effect type, with Higher/Lower on unlock level.
- A "perfect day" (all four modes solved) is possible for the first time.

**Decision:** Added `seasonRank` to put the season labels in release order, so Higher/Lower means released later or earlier.

**AI:** Claude Code wrote the configs, loaders, and tests.

## 2026-12-17: Duration in the Rig data

**Changed:** Added `duration_seconds` to `rig_tiers` for effect duration (a number or `'Unlimited'`) across all 48 tiers.

| Rig                 | Tiers 1-3 | Tiers 4-8 |
| ------------------- | --------- | --------- |
| Stun                | 5         | 8         |
| Blind               | 15        | 20        |
| Heal                | 2         | 4         |
| Jammer (hack speed) | 4         | 2.5       |
| X-Ray               | 8         | 8         |
| Barricade           | Unlimited | Unlimited |

**Decisions**

- Placed the column on `rig_tiers` rather than `rigs` because tier 4 upgrades change values for Stun, Blind, Heal, and Jammer.
- Used Jammer hack speed since the wiki doesn't list a duration (applies to most targets; Secret Room doors take longer).
- Stun duration is for standard enemies, not Reagent Imposters.

**Known limit:** X-Ray's `8` seconds matches the second number in its cooldown.

**AI:** Choosing hack speed was my call; Claude Code read the wiki and wrote the schema update and rows.

## 2026-12-17 (later): Duration in the game

**Changed:** Added a `Duration` column after `Range` on Rig guesses with Higher/Lower arrows, and mentioned it in the Rig description on the home page.

**Decision:** `'Unlimited'` counts as higher than any number, so Barricade still gets arrows.

**AI:** Claude Code built the column and tests and checked it in the browser.

## 2026-12-19: Admin pages

**Changed**

- **Guard:** Updated `adminGuard` so guests go to login, non-admins go home, and only admins get in. Only admins see the Admin nav link.
- **Database:** Added `is_admin()` (`security definer`) and two RLS policies that let admins read, but not change, all profiles and results.
- **`/admin`:** User table you can filter by username as you type, with a count of the users shown that screen readers announce.
- **`/admin/users/:id`:** A page for one user with their streaks, stats for each mode, and all their results, newest first.
- **Shared UI/data:** Added `UsersService`, `user-table`, and a reusable `mode-summary` table shared with `/stats`.

**Decisions**

- Used `security definer` on `is_admin()` to avoid an endless loop when a `profiles` policy reads `profiles`.
- Route guards only control which pages you can open. RLS protects the data itself, including from direct API calls.
- For now, the filter runs in the browser on the already loaded user list (fine for a few users, but with a lot more it would have to search on the server).
- I set admin roles by hand in the SQL editor. `profiles` has no update policy, so nobody can make themselves admin.

**Testing RLS on the live site**

1. Applied the function and policies in Supabase and made `FilipTest2` an admin.
2. Ran an unfiltered query against `profiles` and `game_results` in the browser console using my auth token.
3. As `FilipTest1` (regular user): got 1 profile (mine) and 9 results (all mine).
4. As `FilipTest2` (admin): got all 4 profiles and all 11 results, so the regular player really couldn't see the other user's 2 results.

**Got stuck:** Chrome DevTools made me type `allow pasting` first, and then my first paste failed because I'd copied the Markdown code-fence lines too.

**AI:** Claude Code wrote the function, policies, guard, pages, tests, and console test snippet. I ran the SQL and checked RLS on the live project.

## 2026-12-19 (later): New plan for Dec 19-22

I only changed the plan here, no code yet.

**Changed**

- **Added:** friends/following flow, friends leaderboard, proposal nice-to-haves (shareable result, hint, archive), and a way to grow the pool without changing past answers (later revised on Dec 20-21).
- **Dropped:** asking professors about sharing a DB with the Databases course (left over from the MySQL plan).

**Missing when compared with my proposal**

- Stats charts (marked must-have in the proposal) weren't built yet.
- I hadn't planned when to fix past daily answers changing when I add rows.
- I hadn't written down the cheating trade-off.

**AI:** Claude Code compared the plan with the proposal and wrote the updated plan section.

## 2026-12-20: Sharing a result

**Changed**

- Added a "Copy result" button after a win that copies mode, date, guess count, a square grid (green/yellow/red squares), and the site URL.
- The text is put together in `game/share.ts`, and a shared `share-button` component copies it.

**Decisions**

- Left names and attribute values out of the share text to avoid spoilers.
- Screen readers announce `"Copied!"`, and if the browser blocks copying, you get a box to copy from by hand.
- Hid the button when a puzzle was solved on another device since the guesses aren't saved on this one.

**AI:** I wrote the code following Claude Code's step-by-step instructions and snippets, and Claude Code reviewed the result.

## 2026-12-20 (later): Daily answers that stay put

Until now, adding a row reshuffled the pool and changed past and future answers (the open problem from Dec 13).

**Changed**

- **Cycle-based `pickDaily`:** Each cycle goes through its pool once (one item per day), using only items added before the cycle started. New items wait for the next cycle.
- **Added `added_on` to all game data tables:** Existing rows got the day before launch, and new rows get the day they're added (players don't see this).

**Decisions**

- Items added on the day a cycle starts also wait until the next cycle so the answer doesn't change in the middle of the day for people who played in the morning.
- Kept the first cycle's seed and initial pool intact so existing answers didn't change. Amp has the shortest cycle, ending Jan 15.

**Rejected**

- *Schedule table:* I'd have to fill in answers ahead of time and keep a second copy of the picking logic in SQL.
- *Seasons:* I'd have to set start dates by hand, and cycles move on by themselves.

**Rules for me from now on**

- Never delete rows from game data tables (it would change past answers).
- Never set `added_on` by hand or to an earlier date.

**AI:** I made the changes from Claude Code's step-by-step instructions and code samples; Claude Code reviewed the code and added the `pickDaily` comment.

## 2026-12-20 (later): Hints

**Changed**

- Added a "Show hint" button after 5 wrong guesses that reveals one attribute: game origin (Character), environment (Map), Rig name while keeping tier hidden (Rig), or category (Amp). Before that, a counter shows how many guesses are left until it unlocks.
- Added `hintKey` to each mode config.
- Opened hints are saved on the device, so they're still there after a refresh. Keyboard focus moves to the hint when it opens, and shared results say `"with a hint"` if you used one.

**Decisions**

- Wins with a hint still count toward streaks. The hint only shows in the share text, so the schema didn't have to change.
- Saving hints per device is good enough for a friend group, even if someone switches devices.
- Picked attributes that narrow things down without giving away the answer.

**Mistakes caught:** Claude Code's sample tests had an apostrophe inside single quotes that broke the string, three modes were missing `hintKey`, and one comment sat in the wrong spot.

**AI:** I coded this one from Claude Code's instructions and snippets. Claude Code fixed the test, config, and comment problems and the hint styles, then reviewed the final changes.

## 2026-12-20 (later): Room between the squares

**Changed:** Added spacing between emoji squares in shared results so they don't stick together in chat apps, and updated the test.

**AI:** Claude Code made the edit.

## 2026-12-20 (later): Formatting

**Changed:** Ran Prettier across the repo in two commits without changing how anything works.

## 2026-12-20 (later): Endless mode instead of an archive

Plan change only, no code yet.

**Changed**

- **Replaced the planned past-day archive with Endless mode:** unlimited random rounds that don't affect daily streaks.
- Added per-mode Endless streaks (current and best consecutive solves).

**Why**

- Endless feels a lot more replayable. With an archive there'd be less FOMO, and missing a day wouldn't matter as much.
- Only Endless has per-mode streaks, so the daily streak stays the main one.
- Answers that stay put still matter without an archive, because adding items won't change the daily picks.

**AI:** The idea and the reasons are mine; Claude Code updated the plan.

## 2026-12-20 (later): Endless streak logic

**Changed**

- Added `game/endless.ts` to pick random answers (never the same one twice in a row) and work out streaks when you win or give up.
- Added `EndlessStorageService` to store per-mode streaks in `localStorage` and ignore broken data.
- **Removed** the streak columns I had started adding to the daily stats table, because per-mode streaks belong only to Endless.

**Decisions**

- Added a "Give up" button (reveals the answer and resets streak to `0`) because unlimited guesses alone would never end a streak.
- Leaving after at least one guess counts as giving up, so players can't refresh to skip hard rounds. Leaving with zero guesses doesn't count.

**What broke:** The headers on my daily stats columns were in the wrong order and broke the build.

**AI:** Claude Code wrote the logic, storage service, and tests, and removed my daily stats columns.

## 2026-12-20 (later): The Endless board

**Changed**

- Built the Endless board with the same guess input, tiles, and hint as the daily one, plus "Next round", "Give up", and counters for current streak, best streak, and rounds solved.
- Guesses are only kept in memory, so refreshing starts a new round.
- Added tests for solving two rounds in a row, giving up, and leaving in the middle of a round.

**Decisions**

- Guesses, the hint, and giving up are `linkedSignal`s tied to the current answer, so a new answer resets them all by itself.
- The streak is loaded once and saved only on a guess or give-up, so just working it out never changes anything.

**What broke:** A missing import broke the build, a heading repeated `"Solved in…"`, a comment was out of date, and one save happened in the wrong spot.

**AI:** I built the board from Claude Code's instructions and code; Claude Code fixed the four issues and added the tests.

## 2026-12-20 (later): The Endless page, and closing old to-dos

**Changed**

- Added `/endless/:mode` with a note on Endless streaks, a link back to the daily puzzle, and a link from the daily win screen to Endless.
- Raised the initial bundle warning limit from `500 kB` to `550 kB` (it's around `502 kB` now, mostly Angular and the Supabase client, which every page needs).

**To-dos closed**

- Refreshing any page works on the live site.
- Checked the streak trigger and admin pages on the live Supabase project.
- Played both Map and Amp to a win in the browser.
- I'm holding off on redeploying the live site (still on the Dec 14 build) to save Netlify credits.
- The data limits I noted earlier are on purpose, so I'm not counting them as bugs.

**AI:** Claude Code wrote the page, route, and links, raised the bundle limit, went through the old to-dos, and ran browser checks; I checked Netlify and Supabase.

## 2026-12-20 (later): Telling Gluskin, Manera and Dennis apart

Eddie Gluskin, Frank Manera, and Dennis all had the same attribute values, so a wrong guess could show four green tiles.

**Changed**

- Updated careers to `Patient` + `Enforcer` for Eddie Gluskin and `Patient` + `Cannibal` for Frank Manera, leaving Dennis as `Patient` only.

Spelled `Enforcer` to match Marta so they share that career tag.

**AI:** I picked the careers; Claude Code updated the seed data and ran the script.

## 2026-12-20 (later): Endless on the home page and in the database

**Changed**

- **Home page:** Added separate Daily and Endless buttons to each mode card.
- **Streaks and rounds in the database:** For logged-in players, streaks and every round are saved to the DB, with an error message if saving fails. Guests keep streaks locally.
- **New `endless_stats` table:** Tracks rounds solved, total guesses, and current/best streak per user and mode. Players read their own rows, admins read all, nobody writes directly, and `record_endless_round()` works out the new numbers in the database.
- **Stats & admin:** Split `/stats` into Daily puzzles and Endless sections, and added Endless stats to the per-user admin pages.

**Decisions**

- Kept `endless_stats` separate from the daily tables so Endless never touches daily results or streaks.
- `record_endless_round()` works out the streak itself, so nobody can just send a fake one. The answer is still picked in the browser, so you could cheat, but that's fine for a friend group.
- If a logged-in player leaves in the middle of a round, it's saved as given up the next time they open Endless on that device.
- Gave each button its own label for screen readers (e.g., `"Daily Rig puzzle"` vs. `"Endless Rig"`).

**AI:** I asked for the home page buttons, saved streaks, and split stats view; Claude Code wrote the SQL, application code, and tests.

## 2026-12-21: Friends, player search and confirm password

I switched from mutual friend requests to one-way follows. You search for a player, add them right away, and can see their full stats page, but they don't automatically see yours. I didn't need a `/friends` page or request badges any more, so I cut both.

**Changed**

- **Database:** Added a `friends` table where you can only read, insert, and delete your own rows, plus policies that let you read, but not change, the profiles and results of people you follow.
- **Search:** Added a "Find players" input in the header for logged-in players. It returns up to 10 usernames and nothing else. You can add a player right there, or open their stats if you already follow them.
- **Friends on `/stats`:** Added a right-hand column (moves below stats on mobile). Hovering or tabbing over a friend shows their daily streaks; clicking opens their stats.
- **Friend page (`/users/:id`):** Shows a friend's stats in the same layout as your own, with a remove button. If you haven't added them, you get a message saying you can only view friends' stats.
- **Register:** Added a Confirm password field; the account is only created when both passwords match exactly.
- Moved streaks and the per-mode summary table into a shared `DailyStats` component.

**What broke:** A small gap between a friend's name and their streaks made the streak popup close when you moved the mouse across, so I closed the gap.

**AI:** I asked for all of these features; Claude Code wrote the SQL, application code, and tests, and ran the browser checks.

## 2026-12-21 (later): The terminal look

**Changed**

- **Full site restyle** based on my "Sinyala Terminal" mock-up (moved from Tailwind to my own SCSS):
  - Dim green colors with IBM Plex Mono, Oswald, and Share Tech Mono.
  - Mode links styled as terminal tabs, cards as panels, and the guess box with a `>_` prompt.
  - Softer green, amber, and red tiles that still have their icons and text.
  - "Murkoff Corporation // Project Lathe" header line above a large display title on the home page.
- **Status bar:** Shows the puzzle date, a countdown to the next puzzle, and a Screen effects toggle.
- **Screen effects:** Scanlines, dark corners, a rolling scan bar, and red/cyan color edges on text, all just for looks. The toggle turns them off, and the device remembers it.
- **Footer:** Added a beta notice and a note that the site is fan-made.

**Decisions**

- Swapped the mock-up's faint grey-green text (3.5:1 contrast) for a lighter one with 6.9:1 contrast.
- Turned off moving effects under `prefers-reduced-motion` and hid all effects in Windows high-contrast mode.
- Kept only the visual styling from the mock-up, not its game logic.

**Known limit:** On daylight saving change days, the next-puzzle countdown is off by an hour.

**AI:** I chose the look and asked for the beta notice; Claude Code moved the styling over and built the status bar and footer.

## 2026-12-21 (later): Tidier header, cards and boards

**Changed**

- **Header:** Fits on a single line from 1024px wide (even for admins), cutting off long usernames with `"…"`.
- **Home cards:** Removed card descriptions.
- **Guess boards:** Same width as the guess box and lined up with it, with equal columns and bigger cells. They scroll sideways on narrow screens.
- **Text:** Slightly stronger red and cyan edges.
- **Home intro:** Rewrote the intro text myself.

**What broke:** The footer overlapped the guess autocomplete dropdown; fixed the layering so the dropdown sits on top.

**AI:** Claude Code made the changes I asked for (except the intro rewrite) and checked them in the browser.

## 2026-12-21 (later): Activity calendar

**Changed**

- **Stats activity calendar:** Added a GitHub-style grid of the past year to stats pages. Cells get a deeper green with each daily puzzle solved and turn gold when any puzzle is solved on guess 1, with a summary line and legend below.
- Restyled Endless's "Give up" button to match the home page's Endless buttons.

**Decision:** The calendar is a real table with a full label for each day, for screen readers and on hover. It scrolls sideways on mobile.

**AI:** I asked for the calendar and button styling; Claude Code built both.

## 2026-12-25: Requirements check, bug fixes and the README

**Fixed**

- "Skip to content" now takes keyboard users to the content of the page they're on, not the home page.
- Put `guestGuard` on the login and register routes (I had never hooked it up) and added a test that checks the guard on every guarded route.
- The dark corners from Dec 21 sat on top of the page and dropped text contrast there to ~1.8:1. I moved them behind the content and made placeholder text lighter.
- Long usernames now wrap instead of running off mobile screens.
- On the admin and user pages, renamed duplicate screen-reader section labels and made sure there's always a main heading, even while loading or showing an error.
- `"Solved in 1 guesses"` now says `"1 guess"`.

**Added: loading and error messages**

- **Home:** Cards show `"Checking…"` while today's results load, and an error with a retry button if that fails.
- **Endless:** Saved streaks have loading and error messages too. You can only retry between rounds, so a retry never counts as giving up.
- **Player search:** If search fails, it now says so (to screen readers too) and lets you retry.

**Cleaned up**

- Removed the unused `GAMES` list, unused `.panel` rule, and an empty placeholder file.
- Fixed a wrong note in `RIGS_DATA.md`.
- The README now covers the app's features, how the data looks, how to make someone an admin, and the AI tools I used.

**What changed from my proposal**

| Part | Proposal | Now |
| --- | --- | --- |
| Backend | MySQL with a Node and Express API | Supabase |
| Character | role, affiliation, game, first appearance | affiliation, game origin, gender, career |
| Trials map | area, size | environment, type |
| Rig | no tier, range or duration | all three added |
| Amp | cost | Invasion effect |
| Past days | archive | Endless mode |
| Charts | chart library | HTML and CSS (see next entry) |

- **Added:** Friends, player search, and the activity calendar.
- **SQL views (skipped):** The trigger stores streaks in `profiles`, and `game/stats.ts` works out the averages and chart numbers from saved results.
- **HTTP interceptors (skipped):** The Supabase client adds the auth tokens by itself.
- **Left for later:** Friends leaderboard (nice-to-have).

**Known trade-off:** The browser picks the answer from the date and a fixed seed, and it also sends the guess count, so people could cheat. That's fine for a friend group, so I didn't build a server to pick and check answers.

**AI:** Claude Code ran the checks, made the fixes, and wrote the tests and the README updates.

## 2026-12-25 (later): Stats charts

These are the must-have charts I noted as missing on Dec 19.

**Changed**

- **Two charts** across my stats page, friend stats pages, and per-user admin pages:
  - Average guesses per mode.
  - Solved daily puzzles by guess count (`1, 2, 3…` with percentages), with `10+` as one group, since Character can take over 20 guesses.
- If you haven't solved anything yet, you get a short message instead.
- Added `shared/stats-chart` (reusable bar chart), `shared/daily-charts` (both charts together), and `guessDistribution`.

**Rejected:** *Charting library* (such as Chart.js). Canvas-based charts are worse for screen readers, and a library is a lot of extra weight for two simple bar charts. I went with real tables, CSS bars, and visible numbers instead.

**AI:** I asked for the charts; Claude Code built them and wrote the tests.

## 2026-12-25 (later): A new favicon

**Changed:** Updated the browser tab icon from the default Angular logo to the Outlast Wiki favicon rotated 15 degrees counterclockwise, saved in `public/favicon.ico` at 16x16, 32x32, and 48x48 pixels.

**AI:** I picked the icon and rotation angle; Claude Code rotated it and added the asset.

## 2026-12-26: Tests for the daily board and the data services

These save results and streaks but had no unit tests of their own yet.

**Changed**

- **Daily board:** Added 11 tests covering guessing, keeping guesses after a refresh, hints, saving wins, saving a guest win after login, failed saves, and puzzles already solved on another device.
- **Data services:** Added 31 tests across the six untested services: results, saved guesses, Endless stats, friends, users, and game data.
- **`src/testing/stub-db.ts`:** Gives tests the real Supabase client with a fake network, so they can check what each query asks for (like results for one user, mode, and day) without touching the live database.

**Not covered:** The streak trigger and RLS policies, since those run inside Postgres.

**AI:** I asked for the tests; Claude Code wrote and checked them.

## 2026-12-26 (later): Fixing the styles

On Dec 21 I wrote that the Screen effects toggle turns the effects off. Until now that was only partly true.

**Fixed**

- **Scanlines:** The flicker animation overrode the rule that hides scanlines when Screen effects are off. Stopping the animation fixed it.
- **Red/cyan edges:** They stayed on mode tabs and outlined buttons with effects off. Now they go away everywhere.
- **Outlined buttons:** Endless buttons filled in on hover like Daily buttons because the base button styles won over theirs. Now they stay outlined and match the Give up button.

**Tidied**

- Moved repeated colors (dark panel background, panel gradient, amber text, green glow) into variables.
- Merged split rules for `h1` and board table headings.
- Corrected two comments that listed tile text contrast as `9.7:1` instead of at least `7.7:1`.

**AI:** I asked for an SCSS check and fixes; Claude Code found the issues, fixed them, and cleaned up the styles.

## 2026-12-26 (later): Failed saves, logins and tab switches

**Fixed**

- **Wins going to the wrong account:** Guesses were saved per browser, not per account, so if you won, logged out, and logged in as someone else, the win could go to that account. Guesses are now stored per account. A guest solve goes to the first account that logs in, so logging in after a win still saves it.
- **Endless streaks coming back after failed saves:** When a save failed, the round was dropped and `"Try again"` brought back the old streak. There was a similar risk of mixing up accounts.
- **Endless wins lost when a save failed:** Rounds that didn't save now wait on the device and are sent first, in order. There's also a `"Try again"` button.
- **Reloading on tab switch:** Supabase sends the login state again when you switch tabs. The daily board now sees it's the same user and doesn't reload.
- **Old or missing profile:** The profile now clears on logout and no longer disappears when a refresh fails.
- **Offline errors:** Replaced raw `"Failed to fetch"` errors during login, registration, and win saves with a message to check your connection.

**Known limits**

- If an Endless win is saved in the DB but the reply gets lost, retrying can count it twice. To fix that I'd have to change the database function.
- Guesses are checked in the browser, so someone could send fake results.

**AI:** I asked Claude Code to check how the app handles API calls and fix what was wrong. It found the issues, fixed them, and wrote the tests.
