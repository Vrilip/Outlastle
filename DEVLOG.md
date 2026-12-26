# Outlastle Dev Log

This is my log of every change to Outlastle, in date order: what I changed, why, what I rejected, and what broke. I built the project with Claude Code, so "I" covers both what I did myself and what I had it do for me. The **AI use** line in each entry says who did what.

## 2026-12-08: I switched the backend from MySQL + Express to Supabase

**What I changed**

- My proposal planned a Node.js + Express API in front of a MySQL database. I replaced both with Supabase: hosted Postgres, built-in auth, and an API that the Angular app calls directly with `@supabase/supabase-js`.
- I created the Supabase project in the Frankfurt region. The project URL and publishable key are in `src/environments/environment.ts`.

**Why**

- The backend isn't graded, so I want it as thin as possible. This way I don't have to write, host and keep an Express server running.
- The database, auth and API are all hosted in one place, so I don't need separate database hosting.
- Sign-up, login, sessions and password hashing are built in. I don't have to write my own JWT handling.
- The project guidelines name Supabase as an allowed backend.
- Admin security moves into the database as row-level security (RLS) policies, so it can't be bypassed from the browser.
- The free plan (500 MB database, 50,000 monthly active users) is far more than I need.

**What I rejected**

- **My own Express API + MySQL**, as in the proposal: more code and two extra things to host, for a part that isn't graded.
- **Firebase:** it's a NoSQL document store. My data is relational (streaks, per-user stats, one result per user, day and mode), and that's easier to do in SQL with triggers and constraints.

**Trade-offs**

- Free Supabase projects pause after a week without activity, so I have to open the app every few days until grades are out. I noted this in the README.
- I promised a MySQL schema in the proposal. There is no MySQL version now, only the Postgres schema in `supabase/schema.sql`.

**AI use**

- Claude Code drafted this entry from my plan.

## 2026-12-11: I set up the Angular project

**What I changed**

- I added the Angular app, with its first `AuthService`, auth guard and admin guard files, still empty of real logic.
- I added the Supabase client (`core/supabase.client.ts`) and the environment files.
- I added `netlify.toml` for hosting on Netlify. It sends every path to `index.html`, so refreshing a deep link doesn't give a 404.
- I added `CLAUDE.md`, the coding instructions for Claude Code, and `.mcp.json`, which connects it to the Angular CLI.

## 2026-12-11: I set up the project layout

**What I changed**

- I renamed the core files to the names in my plan: `auth.ts` → `auth.service.ts` (class `Auth` → `AuthService`), `auth-guard.ts` → `auth.guard.ts`, `admin-guard.ts` → `admin.guard.ts`, with their spec files and imports.
- I added an empty `supabase/schema.sql` and the `supabase/seed/` folder.
- `core/puzzle-day.ts`, `game/attribute-types.ts` and `game/compare.ts` exist as placeholders with only comments in them, and the game modes, data services, pages and shared components have empty folders.
- I started this DEVLOG.

**Why**

- I wanted the repo to match my planned layout before the real work started.

**AI use**

- Claude Code made the renames and the empty skeleton. It wrote no logic.

## 2026-12-11: I added the routes and placeholder pages

**What I changed**

- I added a placeholder page for every route in my plan: home, play, login, register, stats, admin, one user's admin page, and a not-found page. Each one only had a heading and a line of text.
- I added all the routes in `app.routes.ts`. Each page is lazy-loaded and has its own title. `/stats` uses `authGuard`, and the two admin pages use `adminGuard`. Both guards let everyone through until I built auth.
- I added `withComponentInputBinding()` in `app.config.ts`, so `:mode` and `:id` arrive as component inputs and I don't have to read them from `ActivatedRoute`.
- I replaced the Angular welcome page with a simple shell: a nav bar and a `<main>` around the router outlet. I updated `app.spec.ts` to match.
- I rewrote the README for this project: stack, running it locally, routes, the Supabase key and the free-plan pause.

**Why**

- Lazy loading puts each page in its own small file, so the first load stays small.

**Checked**

- The build passes with 8 lazy chunks, one per page, and 5 tests pass.
- I still had to confirm the Netlify deploy and that refreshing `/play/rig` works on the live site. I closed that on Dec 20.

**AI use**

- Claude Code wrote the placeholder pages, routes, app shell and README.

## 2026-12-13: I built the database, auth, and the Character and Rig modes

**What I changed**

- **Database:** I added the tables `profiles`, `game_results` (one row per user, day and mode), `characters`, `maps`, `rigs`, `rig_tiers` and `amps`. A trigger creates a profile when someone signs up.
- **Security:** RLS is on for every table. Anyone can read the game data. A user can only read their own profile and results, and can only add their own results, for today or yesterday in Skopje time. There are no update policies, so nobody can change their role or streaks from the browser.
- **Seed files:** I added templates for Rigs and Characters, with no rows yet.
- **Auth:** `AuthService` can sign up, log in and log out, and keeps the user and profile as signals. `authGuard` sends logged-out users to the login page and brings them back afterwards. I also added `guestGuard`, for keeping logged-in users off the login and register pages.
- **Login and register pages:** I built both with Signal Forms. The nav shows Log in and Register, or the username and Log out.
- **Daily puzzle:** `core/puzzle-day.ts` works out the date in Skopje and picks the answer. It sorts the pool by id, shuffles it with a fixed seed per mode, and moves one item per day from the launch day, 2026-12-14.
- **Comparison engine:** `game/compare.ts` compares four kinds of attributes: exact, partial, numeric and ordered. Rigs have an extra rule: the right Rig at the wrong tier counts as partial.
- **Mode configs:** each mode has its own small config in `game/modes/`. Character compared role, affiliation, games and first appearance. Rig compared Rig, tier, cooldown and uses, and every Rig and tier pair is its own answer.
- **Data services:** `DatasetService` loads the answer pools, `ResultsService` finds and saves results, and `GuessStorageService` keeps today's guesses in localStorage.
- **Shared components:** I added the guess input with autocomplete, the guess row, the attribute tile (colour, icon and text, plus Higher or Lower), and a loading, error and empty state.
- **Playing:** Character and Rig became playable. A win is saved when you're logged in, including a win you made as a guest before logging in. You can't replay a day you've already solved. Map and Amp said "not ready yet".
- **Styles:** I added a dark theme with readable contrast, visible focus rings and a skip link.

**Why**

- I turned the Supabase client into an injection token (`SUPABASE`), because a plain export couldn't be replaced in tests without touching the network.
- I only save a result on a win, so `solved` is always true. There's no guess limit, as in Loldle.
- The date check stops anyone from saving results for other days from the browser console. I allow yesterday too, so a win right at midnight still saves.
- I added a Tier tile to Rig mode, which wasn't in my proposal. Without it, two tiers with the same cooldown and uses can't be told apart.

**Checked**

- The build passes and 54 tests pass. They cover midnight in Skopje, summer time, a device in another time zone, the daily pick, every kind of comparison and the wrong-tier case.
- At this point I hadn't run `schema.sql` or tried anything against the real database, and the game tables were empty.

**Still open that day**

- Adding an item reshuffled the pool and changed past answers. I solved this on Dec 20.
- Supabase asks new users to confirm their email by default. The register page handles this.
- The first load was 499 kB, right at the 500 kB warning limit.

**AI use**

- Claude Code wrote all of this: the schema, auth, puzzle day, comparison engine, mode configs, services, components and tests.

## 2026-12-13: I added the Rig data

**What I changed**

- I filled `supabase/seed/rigs.sql` with 6 Rigs (Stun, Blind, Heal, X-Ray, Barricade, Jammer) × 8 tiers, so 48 answers. The numbers come from the Outlast Wiki, and `RIGS_DATA.md` shows where.
- I changed `cooldown_seconds` to text and added a text column `range_m`. Each holds one number, or two written as `'a, b'`:
  - Blind's range is its smoke range and trigger range.
  - Barricade's cooldown is its cooldown and install time.
  - Blind has a second cooldown value of 30 from tier 5, and X-Ray has a second value of 8 at every tier.
- A check constraint keeps that format, and `schema.sql` updates a table made by an earlier run.
- `DatasetService` read the text and kept only the first number, so the Cooldown tile still compared numbers.

**Why**

- Some Rigs have two values where the table had room for one. I tried separate nullable columns first and dropped them, because one text value is easier to read and to enter.
- The trade-off is that the database can't compare these values as numbers, so the app has to parse them.

**Decisions about the data**

- X-Ray's cooldown holds its total charge, and the Jammer's holds its start cooldown, because the real one depends on the target.
- I don't store conditional effects (Stun tier 5 and Blind tier 5).
- I left out the Knife, which is an Imposter Rig.

**AI use**

- Claude Code wrote the schema change and the seed file.

## 2026-12-13: I simplified the partial tiles

**What I changed**

- A partial tile now says "Partial" instead of "Partly right". The guess summary for screen readers says "partial" too.
- A tile only shows a Higher or Lower arrow when the guess is wrong, so a partial tile never shows one.
- I added a test for this.

**AI use**

- Claude Code made the change and the test.

## 2026-12-13: I made Rig mode show Range and both cooldown values

**What I changed**

- Rig guesses have a new Range column after Uses.
- Cooldown and Range now show every number instead of only the first. Barricade shows "72 s, 3.5 s" and Blind shows "4.25 m, 1.5 m".
- I added a rule for comparing two numbers (`compareNumberLists`):
  - Every number the same: correct.
  - First number different: wrong, with an arrow for that first number.
  - First number the same but the rest different: partial, with no arrow.
- I added tests for the rule, the parsing and the Rig columns.

**Why**

- One arrow can only point one way, so it follows the main value. Partial tells the player that the main value is right but the second one isn't.

**AI use**

- Claude Code made the change and the tests.

## 2026-12-13: I cleaned up what's in the repo

**What I changed**

- I added `RIGS_DATA.md` to the repo.
- I stopped tracking `PLAN.md` and listed it in `.gitignore`. It stays on my computer as personal notes.

**AI use**

- Claude Code made the change.

## 2026-12-13: I changed what Character mode compares

**What I changed**

- I replaced role, games and first appearance with game origin, gender and career. Affiliation stays.
- Affiliation, game origin and gender are compared exactly, with no arrows. Career is a list: all the same is correct, at least one shared is partial, none shared is wrong.
- `game_origin` only accepts the four game names, and every character needs at least one career.
- `schema.sql` makes the column changes itself when it's run again.
- I rewrote the seed template for the new columns and added tests for them.

**Why**

- These columns describe the characters better. Game origin only says which game a character comes from, so I didn't want an arrow toward an older or newer game.

**AI use**

- Claude Code made the change and the tests.

## 2026-12-13: I made text comparisons ignore case

**What I changed**

- Comparisons now ignore upper and lower case, and spaces at the start or end. 'Murkoff' matches 'murkoff'.
- This is in the shared comparison engine, so every mode gets it. It has tests.

**Why**

- A capital letter typed differently in the data shouldn't turn a right answer into a wrong tile.

**AI use**

- Claude Code made the change and the tests.

## 2026-12-13: I made affiliation a list

**What I changed**

- A character can now belong to more than one group, for example Ex-Pop and Murkoff. Affiliation is compared like career, so sharing one group is partial.
- `schema.sql` turns an existing text value into a list with one item, so no rows are lost.
- All 51 characters in `supabase/seed/characters.sql` now write affiliation as a list.
- I added tests for the partial match.

**Why**

- Some characters belong to more than one group, and sharing one should count for something.

**AI use**

- Claude Code made the change and the tests.

## 2026-12-14: I added streaks, the stats page and the home page

**What I changed**

- **Streaks:** a database trigger updates the current, longest and perfect streak after a win is saved. The current streak goes up by 1 the day after the last win, stays the same on the same day, and goes back to 1 after a gap. A perfect day needs all four modes. The trigger locks the profile row, so two results saved at once can't both read the old streak.
- **Showing a streak:** the database only updates streaks on a win, so after a missed day the saved number is out of date. `shownStreak` shows it as 0 once the last win is older than yesterday.
- **Stats page:** `/stats` shows the three streaks and a table with solved puzzles, average guesses and best result per mode.
- **Home page:** four mode cards show today's status: solved in N guesses, in progress, not played yet, or coming soon (Map and Amp). Logged-in players see their streak, and guests are asked to log in.
- When you're logged in, the status comes from your saved results. Otherwise it comes from your device, so I now store a "solved" flag next to the guesses.
- The app reads the profile again after a win, so the new streak shows without a reload.

**Checked**

- 81 tests pass and the build passes. I hadn't tried the trigger on the real database yet. I did that later (see Dec 20).

**Known limits**

- If a result for yesterday is saved after one for today, which can happen around midnight, it doesn't change the streak.
- The first load went 470 bytes over the 500 kB warning limit.

**AI use**

- Claude Code wrote the trigger, the helpers, the components and the tests.

## 2026-12-14: What broke in the first week and how I fixed it

- **Character database.** My first columns (role, games, first appearance) didn't describe the characters well, so I replaced them. The first edit of the seed file didn't run, for three reasons: a column name had a space in it (`game origin`), it listed columns the table didn't have, and a semicolon in the middle cut the statement short. I then changed the table and the seed together, and `schema.sql` now updates an existing table itself. Career and then affiliation became lists, because some characters have more than one.
- **Rigs database.** Some Rigs have two values where the table had room for one. I tried separate columns and dropped them. The values are now text with one or two numbers, and the database checks the format.
- **Missing Rig values in the game.** The game kept only the first number of a cooldown and didn't load range at all. Rig guesses now show both numbers and have a Range column.
- **Confusing arrows and tiles.** One arrow can't describe two numbers, so it now follows the first one. Partial tiles never show an arrow, and game origin has none.
- **Text comparisons.** 'Murkoff' and 'murkoff' counted as different. Comparisons now ignore case.
- **Testing the Supabase client.** It was a plain export, so tests would have used the network. It's now an injection token, with a fake client for tests.
- **Repo contents.** `RIGS_DATA.md` was missing from the repo and `PLAN.md` was tracked by mistake. I fixed both.

**AI use**

- Claude Code made most of these fixes, as the entries above say, and drafted this summary from them and the git history.

## 2026-12-14: I added the live URL

**What I changed**

- The README now links the live site: https://outlastle.netlify.app/
- I filled in two open notes in earlier entries: the Supabase region, and that there is no MySQL version.

**AI use**

- Claude Code made these edits.

## 2026-12-16: I prepared the database for maps and Amps

**What I changed**

- I added seed templates for maps and Amps, laid out like the other two, with notes for each column.
- **Amps:** I replaced the `cost` column with `has_invasion_effect` (true or false).
- **Maps:** I renamed `area` to `environment`.
- `schema.sql` makes both changes in an existing database.

**Why**

- Both modes needed data before I could make them playable.

**AI use**

- Claude Code wrote the templates and made the column changes.

## 2026-12-16: I added the Amp data

**What I changed**

- I added 27 Reagent Amps and 6 Imposter Gadgets from the Outlast Wiki: name, category, unlock level, and whether they have an effect in Invasion.
- The wiki has no effect types, so the Amps are grouped into Stealth, Throwables, Access, Recharge, Items, Speed, Healing and Survival. The seed file explains each one.

**Why**

- I put the Gadgets in the same table because they are the Imposters' version of Amps. Their category is Gadget, and they all count as having an Invasion effect because they only exist there. Four effect types are only for Gadgets: Disruption, Trap, Detection and Lure.

**Known limit**

- Slippers and Noise Reduction have the same value in every column, so a guess can't tell them apart.

**Checked**

- A script compared the rows with the wiki page.

**AI use**

- Claude Code read the wiki page, chose the effect types, wrote the rows and ran the script.

## 2026-12-16: I added the Trials map data

**What I changed**

- I added 66 trials from the Outlast Wiki: name, environment, Prime Asset, number of objectives, release season and type.
- `release_season` is now text, for example 'Season 0', 'Full Release' or 'Season 7.2'.
- I renamed `size` to `type`. It now holds TRIAL or MK-CHALLENGE instead of small, medium or large.
- Closed beta and early access trials are both Season 0, so the database no longer accepts those two names.

**Why**

- The old columns couldn't hold these values.
- I don't count sub-objectives or objectives for introductory difficulty. If a trial has no objective list, I use the number of rows in the wiki's Hints table.
- 'Season N.1' is the first update after a season's launch that added trials, and 'Season N.2' is the second. This matches Red Barrels' own numbering for Season 7. The wiki only gives dates, so I worked the labels out from those.
- I left out Escape, 1960, because it's no longer playable and the wiki lists no objectives for it.

**Checked**

- Scripts checked that ids and names are unique, and that every row in all four seed files fits the database. I corrected two season labels afterwards: Change the Program is Season 7.1 and Kill the Snitch is Season 0.

**AI use**

- Claude Code read the wiki pages, worked out the season labels, wrote the rows and the schema change, and ran the scripts.

## 2026-12-16: I changed how dates are shown

**What I changed**

- The home and play pages show dates as `16.12.2026` instead of `2026-12-16`, with a new `displayDate` helper and a test.

**Why**

- Only the text on the page changes. The database, saved guesses and daily pick keep `YYYY-MM-DD`, because they compare and store dates in that form.

**AI use**

- Claude Code made the change and the test.

## 2026-12-16: I made the Map and Amp modes playable

**What I changed**

- I added the configs and loaders for both modes and switched them on, so all four daily puzzles can be played.
- Map compares environment, Prime Asset, objectives, release season and type. Objectives and release season show Higher or Lower.
- Amp compares category, unlock level, Invasion effect and effect type. Unlock level shows Higher or Lower.

**Why**

- Release season is text, so `seasonRank` turns it into a position in time. Higher means the answer came out later.
- With all four modes on, a perfect day is possible for the first time.

**Checked**

- 86 tests pass and the build passes. The live database returns 66 maps and 33 Amps.

**AI use**

- Claude Code wrote the configs, the loaders and the tests.

## 2026-12-17: I added Duration to the Rig data

**What I changed**

- `rig_tiers` has a new column `duration_seconds`: how long a Rig's effect lasts. It holds one number or `Unlimited`, and all 48 tiers have a value.

| Rig | Tiers 1–3 | Tiers 4–8 |
| --- | --- | --- |
| Stun | 5 | 8 |
| Blind | 15 | 20 |
| Heal | 2 | 4 |
| Jammer (hack speed) | 4 | 2.5 |
| X-Ray | 8 | 8 |
| Barricade | Unlimited | Unlimited |

**Why**

- The column is on the tiers and not on the Rigs, because the tier 4 upgrade changes the value for Stun, Blind, Heal and the Jammer.
- I store the Jammer's hack speed, because the wiki lists no duration for it. It's the time for most targets; a Secret Room door takes longer.
- Stun uses its duration against normal enemies, not against Reagent Imposters.

**Known limit**

- X-Ray's 8 seconds is also the second number in its cooldown.

**Checked**

- A script checked all 48 rows.

**AI use**

- I decided that the Jammer should use its hack speed. Claude Code read the wiki page and wrote the rows and the schema change.

## 2026-12-17: I added Duration to Rig mode

**What I changed**

- Rig guesses have a Duration column after Range, with Higher and Lower arrows. The home page's Rig text mentioned it too.

**Why**

- `Unlimited` counts as higher than every number, so Barricade still gets an arrow.

**Checked**

- 88 tests pass and the build passes. I tried three guesses in the browser at desktop and phone width. The durations were made up, because the live table didn't have the column yet.

**AI use**

- Claude Code wrote the column and the tests, and did the browser check.

## 2026-12-19: I added the admin pages

**What I changed**

- **Database:** a function `is_admin()` and two policies let admins read every profile and result. They can't add or change any.
- **Guard:** `adminGuard` now really checks. Guests go to the login page, players go home, and admins get through. Only admins see the Admin link.
- **`/admin`:** a table of all users, with a search box that filters by username as you type. Screen readers hear how many users are shown.
- **`/admin/users/:id`:** one user's streaks, results per mode and full history, newest first.
- I added `UsersService`, a shared `user-table` component, and a shared `mode-summary` table that `/stats` uses too.

**Why**

- `is_admin()` is `security definer`. A policy on `profiles` that read `profiles` directly would call itself forever.
- The guard only hides the pages. The real protection is in the database: a player who calls the API directly still only gets their own rows.
- The search filters the list that's already loaded. That's fine for a small user list, but with thousands of users it should search in the database.
- I set the admin role by hand in the SQL editor. There's no update policy on `profiles`, so nobody can make themselves an admin.

**My RLS test on the live site**

1. I ran the new function and policies in Supabase and made `FilipTest2` an admin.
2. In the browser console, I ran a script that read `profiles` and `game_results` straight from the Supabase API with my login token and no filters.
3. As the player `FilipTest1`, I got 1 profile (my own) and 9 results, all my own.
4. As the admin `FilipTest2`, I got all 4 profiles and all 11 results. The 2 extra results belong to another user, so the player really was blocked.

I had to type `allow pasting` in Chrome's console first. My first try also failed, because I had pasted the Markdown fence lines along with the code.

**Checked**

- 99 tests pass and the build passes. As a guest, `/admin/users/abc` goes to the login page.

**AI use**

- Claude Code wrote the function, policies, guard, pages, tests and the console script. I ran the SQL and the RLS test.

## 2026-12-19: I changed my plan for Dec 19–22

**What I changed (plan only, no code)**

- The new plan has friends with requests, a friends leaderboard, the nice-to-haves from my proposal (sharing a result, a hint and an archive) and the fix that keeps past answers stable. Parts of this changed again on Dec 20 and 21.

**What I found by comparing my plan with my proposal**

- The stats charts, a must-have, weren't built yet.
- Adding items without changing past answers was never scheduled, so I made it its own task.
- I hadn't written down the known cheating trade-off anywhere.
- I no longer needed to ask both professors about sharing a database with the Databases course, because that was about the MySQL plan.

**AI use**

- Claude Code compared the two files and wrote the new plan section.

## 2026-12-20: I added the share result button

**What I changed**

- After a win, a "Copy result" button copies the mode, the date, the number of guesses, a grid of squares (🟩 correct, 🟨 partial, 🟥 wrong) and the site's link.
- `game/share.ts` builds the text, and the shared `share-button` component copies it.

**Why**

- The text never includes names or values, so sharing can't spoil the answer.
- Screen readers announce "Copied!". If the browser blocks the clipboard, the text shows in a box to copy by hand.
- There's no button for a puzzle solved on another device, because this device doesn't have the guesses.

**Checked**

- New tests cover the text, copying, and a blocked clipboard. The tests and build pass.

**AI use**

- I made the changes myself, following step-by-step instructions and code samples from Claude Code, which also reviewed the result.

## 2026-12-20: I made the daily answers stable

**What I changed**

- Every game data table has a new column `added_on`. Existing rows have the day before launch, and new rows get the day they're added. Players never see it.
- `pickDaily` now works in cycles. A cycle goes through its pool once, one item per day. Its pool is every item added before the cycle started.

**Why**

- Before this, adding one item reshuffled the whole pool and changed past and future answers. Now a new item waits for the next cycle.
- Items added on the day a cycle starts wait too. Otherwise they could change an answer people had already seen that morning.
- The first cycle uses the same seed and items as before, so no current answer changed. Amp's first cycle is the shortest and ends on Jan 15.

**What I rejected**

- **A schedule table:** I'd have to fill in answers ahead of time and keep a second copy of the picking logic in SQL.
- **Seasons:** someone has to decide when each one starts. Cycles start by themselves.

**Rules I have to follow**

- I must never delete a row from the game data, because that changes old answers.
- I must never set `added_on` by hand or backdate it.

**Checked**

- New tests cover adding an item, joining in the next cycle, the unchanged first cycle, and no repeats. I ran the SQL in Supabase, and all four tables return `added_on`.

**AI use**

- I made the changes myself, following step-by-step instructions and code samples from Claude Code, which also reviewed the result and added the comment on `pickDaily`.

## 2026-12-20: I added hints

**What I changed**

- After 5 wrong guesses, a "Show hint" button reveals one attribute of the answer: game origin for Character, environment for Trials map, the Rig for Rig (you still have to find the tier), and category for Amp. Before that, a line says how many wrong guesses are left.
- Each mode's config names its hint attribute (`hintKey`).
- The device remembers that you opened the hint, so it stays after a refresh. Keyboard focus moves to the hint when it opens.
- The shared result says "with a hint" when you used one.

**What I decided**

- A win with a hint still counts for streaks. It shows in the shared text, so the database didn't have to change.
- The hint is only remembered on one device, so someone could open it on one and play on another. That's fine for a friend group.
- I picked attributes that narrow the answer down without naming it.

**Checked**

- New tests cover the Rig and Map hints and the shared text. The tests and build pass.

**AI use**

- I made the changes myself, following step-by-step instructions and code samples from Claude Code. Its sample tests had a bug (an apostrophe inside single quotes). It fixed that, the missing `hintKey` in three modes, the hint styles and a misplaced comment, and reviewed the result.

## 2026-12-20: I spaced out the shared result

**What I changed**

- The squares in the shared result looked squished together in a chat, so they now have a space between them. The test expects this too.

**AI use**

- Claude Code made the change.

## 2026-12-20: I formatted the code

**What I changed**

- I ran Prettier over the code, in two commits. The app works the same as before.

## 2026-12-20: I chose Endless mode instead of the archive

**What I changed (plan only, no code yet)**

- I dropped the archive of past days. In its place I planned Endless mode: unlimited rounds with a random answer, which never count for the daily streak.
- Each mode gets its own Endless streak: rounds solved in a row, with a current and a best number.

**Why**

- I think Endless is much more enjoyable and replayable than an archive. An archive would be fun, but it would take away from keeping up the daily streak and the fear of missing out. If you can play past days later, missing one doesn't matter.
- I only want streaks per mode in Endless, so the daily streak stays the one that matters.
- The stable answers are still useful without an archive, because adding data never changes a day's answer.

**AI use**

- I made the decision and gave the reasons. Claude Code updated the plan.

## 2026-12-20: I added the Endless streak logic

**What I changed**

- `game/endless.ts` picks a random answer, never the same one twice in a row, and works out the streak after a win or giving up.
- `EndlessStorageService` keeps each mode's streak in localStorage and ignores broken values.
- I had started adding streak columns to the daily stats table. They're gone again, because streaks per mode are only for Endless.

**What I decided**

- You can always keep guessing in Endless, so nothing would ever end a streak. A "Give up" button shows the answer and resets it to 0.
- Leaving a round after guessing counts as giving up, so you can't skip a hard one by refreshing. Leaving without guessing doesn't count.

**Checked**

- 123 tests pass and the build passes.

**AI use**

- Claude Code wrote the logic, the storage and the tests. It also took out my daily columns, which had their headers in the wrong order and broke the build.

## 2026-12-20: I built the Endless board

**What I changed**

- The Endless board has the same guess box, tiles and hint as the daily one, plus "Next round" and "Give up" buttons and your streak, best and rounds solved.
- Guesses are only kept in memory, so a refresh starts a new round.
- New tests cover solving two rounds, giving up, and leaving a round.

**Why it's built this way**

- The guesses, hint and give-up state are `linkedSignal`s that depend on the answer. Setting a new answer clears all of them with no extra code.
- The streak is loaded once and only saved after a guess or giving up, so working it out has no side effects.

**Checked**

- 126 tests pass and the build passes.

**AI use**

- I wrote the board following Claude Code's instructions and code. Claude Code then fixed a missing import that broke the build, a heading that showed "Solved in…" twice, an outdated comment, and a save in the wrong place. It also added the tests.

## 2026-12-20: I added the Endless page and closed old to-dos

**What I changed**

- I added the page and route `/endless/:mode`. It explains that Endless has its own streak and links back to the daily puzzle.
- The daily board links to Endless after a win.
- I raised the first-load warning limit from 500 kB to 550 kB. The app was at about 502 kB, mostly Angular and the Supabase client, which every page needs.

**Old to-dos I closed**

- Refreshing deep links on the live site works.
- The live site is still the Dec 14 version on purpose. I'm not redeploying for now, to save Netlify credits.
- I checked the streak trigger and the admin pages myself on the live Supabase project.
- Map and Amp have both been played to a win in the browser.
- I accept the data limits I noted earlier, so they aren't to-dos.

**Checked**

- 126 tests pass and the build passes. In the browser, as a guest: two wins gave a streak of 2, giving up reset it but kept the best, refreshing after a guess reset it, each mode had its own streak, and an unknown mode showed a message.

**AI use**

- Claude Code wrote the page, route, link and limit change, went through the old to-dos and ran the browser checks. I checked Netlify and Supabase.

## 2026-12-20: I told Gluskin, Manera and Dennis apart

**What I changed**

- Eddie Gluskin's career is now Patient and Enforcer, and Frank Manera's is Patient and Cannibal. Dennis stays Patient only.

**Why**

- All three had the same values in every column, so a wrong guess could show four green tiles. A script compared all 51 characters. These three were the only match, and now there are none.
- "Enforcer" is spelled as it is for Marta, so the two share a career.

**AI use**

- I chose the new careers. Claude Code edited the data and ran the script.

## 2026-12-20: I put Endless on the home page and saved it to the database

**What I changed**

- Every card on the home page has a Daily and an Endless button.
- A new `endless_stats` table holds rounds solved, total guesses, and current and best streak for each player and mode. Players can read their own rows and admins can read all. Nobody can write to it directly: the app calls `record_endless_round()`, which does the counting on the server.
- Logged-in players see their saved streak, and every round is recorded. If saving fails, the result box says so. Guests keep their streak on the device.
- `/stats` now has two parts, Daily puzzles and Endless. The admin page for a user shows Endless too.

**Why**

- Endless has its own table so it can never affect the daily results or streaks.
- The numbers are worked out in the database, so a player can't set their own streak. They could still send made-up rounds, because the answer is picked in the browser. I accept that for a friend group.
- For a logged-in player, a round left after guessing is recorded as given up the next time Endless opens on that device.
- Screen readers hear "Daily Rig puzzle" and "Endless Rig", so the buttons on the four cards can be told apart.

**Checked**

- 136 tests pass and the build passes. I checked the home page and the Endless link in the browser as a guest.

**AI use**

- I asked for Endless on the home page, saved streaks and the split stats page. Claude Code wrote the SQL, the code and the tests.

## 2026-12-21: I added friends, player search and confirm password

**What I changed**

- **Database:** a `friends` table, where you can only read, add and remove your own rows. New policies let you read the profile and results of anyone you've added, but not change them.
- **Search:** logged-in players have a "Find players" box in the header. It returns up to 10 usernames and nothing else about them. You can add a player from the results, or open their stats if you've already added them.
- **Friends on `/stats`:** a column on the right lists your friends. Hovering over one, or tabbing to them, shows their daily streaks, and clicking opens their stats. On a phone the list is below the stats.
- **Friend page:** `/users/:id` shows a friend's stats like your own, with a button to remove them. For anyone you haven't added, it says you can only see friends' stats.
- **Register:** a Confirm password field. The account is only created when both passwords match exactly.
- The streaks and the table per mode moved into a shared `DailyStats` component.

**Why I changed the plan**

- I had planned friend requests that need accepting. Now you search for a player and add them straight away, and you can see a friend's whole stats page. Adding is one-way, like following: you see their stats, but they don't see yours.
- That made the `/friends` page and the request count unnecessary, so I dropped them.

**What broke**

- A small gap between a friend's name and their streaks made the streaks close when the pointer moved onto them. The gap is now covered.

**Checked**

- 149 tests pass and the build passes.
- I ran the SQL in Supabase. When logged out, the friends and Endless tables return nothing and both functions refuse the call.
- With me logged in as FilipTest2, searching, adding, hovering, opening and removing a friend all worked.
- Not checked: that a normal player can't open the stats of someone they haven't added. My test account is an admin, and admins can read everyone.

**AI use**

- I asked for all of these features. Claude Code wrote the SQL, the code and the tests, and did the browser checks.

## 2026-12-21: I gave the site a terminal design

**What I changed**

- I restyled the site from my own "Sinyala Terminal" mock-up. The mock-up used Tailwind, but I kept the app's own SCSS.
  - It has a dim green palette and three new fonts: IBM Plex Mono, Oswald and Share Tech Mono.
  - The mode links look like terminal tabs, the cards look like panels, and the guess box has a `>_` prompt.
  - The tiles have muted green, amber and red colours, and keep their icons and text.
  - The home page has a "Murkoff Corporation // Project Lathe" line above a large title.
- A new status bar shows the puzzle date, a countdown to the next puzzle, and a Screen effects switch.
- The screen effects (scanlines, dark corners, a rolling bar, a colour fringe) are only decoration. The switch turns them off and the device remembers it.
- A new footer says the site is currently in beta and is fan-made.

**What I decided**

- The mock-up's grey-green text was too faint (3.5:1 contrast), so I used a lighter one (6.9:1).
- The moving effects are off for people who prefer reduced motion, and all effects are hidden in Windows high-contrast mode.
- I only took the look from the mock-up, not its game logic.
- On the two days a year when the clocks change, the countdown is an hour off.

**Checked**

- 153 tests pass and the build passes. I checked the home page, a play page, the switch and the phone layout in the browser.

**AI use**

- I made the design choice and asked for the beta notice. Claude Code ported the design and wrote the status bar and footer.

## 2026-12-21: I tidied the header, home cards and boards

**What I changed**

- Text has a slightly stronger red and cyan colour fringe.
- The header fits on one line from 1024px wide, even for an admin. A very long username is cut short with "…".
- The home cards no longer have descriptions.
- The guess boards are as wide as the guess box and line up with it. The columns are equal and the cells are bigger. On a phone the board scrolls sideways.
- I reworded the home page intro myself.

**What broke**

- The footer was drawn over the guess drop-down list. I fixed that.

**Checked**

- 153 tests pass and the build passes. I measured the header and the board's alignment in the browser. I also made three test guesses with saving blocked, and removed them afterwards.

**AI use**

- Claude Code made the changes I asked for, except the intro, and checked them in the browser.

## 2026-12-21: I added the activity calendar

**What I changed**

- The stats pages have a calendar of the past year, like GitHub's contribution graph. A day gets greener for each daily board solved, and turns gold if any board was solved on the first guess. A summary line and a legend are below it.
- The Give up button in Endless now looks like the Endless button on the home page.

**Accessibility**

- The calendar is a real table, and every day is written out for screen readers. The same text shows on hover. On a phone it scrolls sideways.

**Checked**

- 162 tests pass and the build passes. The calendar showed my one solved day in green. A gold day is only covered by the tests, because my test account has no first-try win.

**AI use**

- I asked for the calendar and the button change. Claude Code built both.

## 2026-12-24: I updated my plan

**What I changed (plan only, no code)**

- I added two reminders: rewrite this DEVLOG in my own words, and build the stats charts.

**AI use**

- Claude Code added my notes to the plan.

## 2026-12-25: I checked the requirements, fixed bugs and finished the README

**Bugs found and fixed**

- **Skip link:** "Skip to content" took keyboard users from a puzzle to the home page. It now moves to the content of the page you're on.
- **Login and register:** both pages worked, but you could still open them while already logged in, because `guestGuard` wasn't connected to the routes. Now it is. A new test checks that every guarded route has its guard.
- **Text in the corners:** the dark corners from my Dec 21 design were drawn on top of the page and made text there too faint (about 1.8:1 contrast). They're now behind the content. Placeholder text is lighter too.
- **Long usernames** ran off the side of a phone screen. They now wrap.
- **Admin and user pages:** two sections had the same name for screen readers, and some pages had no main heading while loading or on an error.
- **Wording:** "Solved in 1 guesses" now says "1 guess".

**Loading and error messages I added**

- **Home:** the cards say "Checking…" until today's results are in, and a failed load shows an error with a retry.
- **Endless:** the saved streak has a loading message and an error. You can only retry between rounds, because loading in the middle of one would record it as given up.
- **Player search:** a failed search is announced and can be retried.

**Cleanup and documentation**

- I removed the unused `GAMES` list, the unused `.panel` style and an empty placeholder file.
- I fixed a wrong note in `RIGS_DATA.md`.
- I extended the README with what you can do in the app, the data shape, how to make an admin, and which AI tools I used.

**What changed from my proposal**

- **Backend:** Supabase instead of MySQL with a Node and Express API.
- **Character:** affiliation, game origin, gender and career, instead of role, affiliation, game and first appearance.
- **Trials map:** environment instead of area, and type instead of size.
- **Rig:** I added tier, range and duration.
- **Amp:** Invasion effect instead of cost.
- **Archive:** Endless mode instead.
- **Added:** friends, player search and the activity calendar.
- **Charts:** drawn in HTML and CSS instead of with a chart library (see the next entry).
- **SQL views:** not used. The trigger keeps the streaks in `profiles`, and `game/stats.ts` works out the averages and charts from the saved results.
- **HTTP interceptors:** not needed. The Supabase client adds the login token to each request itself.
- **Not built:** the friends leaderboard, which was a nice-to-have.

**Known trade-off**

- The browser works out the answer from the date and a fixed seed, so a determined player could find it and cheat. The browser also sends the number of guesses. I accept this for a friend group, because it means I don't need a server that picks and checks answers.

**Checked**

- 176 tests pass and the build passes. Every test case in my plan was already covered.
- The accessibility checker axe found no problems on any page, at desktop or phone width. The logged-in pages used made-up data, not a real account.
- axe can't judge text under the screen effects, so I calculated that contrast. Tile text is at least 5.8:1. Muted text is 6.6:1, and just under the 4.5:1 minimum only on the darkest scanlines.
- An Endless guess works with only the keyboard.
- Not checked: a real phone, a screen reader, and that a normal account can't see a non-friend's stats.

**AI use**

- Claude Code ran the checks, made the fixes, and wrote the tests and the README.

## 2026-12-25: I added the stats charts

**What I changed**

- My stats page, a friend's stats page and the admin page for a user have two new charts:
  - Average guesses per mode.
  - How many daily puzzles were solved in 1, 2, 3… guesses, with percentages. 10 or more share one bar, because Character can take over 20.
- If nothing is solved yet, a short message shows instead.
- `shared/stats-chart` is a reusable bar chart, `shared/daily-charts` puts the two together, and `guessDistribution` does the counting.

**Why I didn't use a chart library**

- My proposal suggested something like Chart.js. It draws on a canvas, which screen readers can't read, and it's an extra dependency for two simple bar charts. My charts are real tables with CSS bars, and every value is written next to its bar.

**Checked**

- 183 tests pass and the build passes. axe found no problems on the three pages at desktop, tablet and phone width, using made-up results. I haven't checked them with a real account's results yet.

**AI use**

- I asked for the charts. Claude Code built them and wrote the tests.

## 2026-12-25: I added my own favicon

**What I changed**

- The browser tab shows a new icon instead of the default Angular one. It's the Outlast Wiki's favicon, rotated 15 degrees to the left, saved in `public/favicon.ico` at 16, 32 and 48 pixels.

**AI use**

- I chose the icon and the rotation. Claude Code rotated it and added it.

## 2026-12-26: I added tests for the daily board and the data services

**What I changed**

- **Daily board:** 11 tests cover guessing, keeping the board after a refresh, the hint, and saving a win. They also cover a win made as a guest, a failed save, and a puzzle already solved on another device.
- **Data services:** 31 tests cover the six services that had none: results, saved guesses, Endless stats, friends, users and the game data.
- `src/testing/stub-db.ts` gives the tests the real Supabase client with a stand-in network. They check the request that would be sent, for example that a result is looked up by user, mode and day, and never reach the real database.

**Why**

- These parts save the results and streaks, but had no tests of their own.

**Checked**

- 225 tests pass (42 new) and the build passes. No bugs turned up in the app.
- To see if the new tests really catch mistakes, ten bugs were put into a copy of the code. All ten were caught.
- Not covered: the streak trigger and the security policies, because they run inside the database.

**AI use**

- I asked for the tests. Claude Code wrote and checked them.

## 2026-12-26: I fixed and tidied the styles

**Bugs found and fixed**

- **Scanlines:** they stayed on when Screen effects was off, because their flicker animation overrode the rule that hides them. The switch now stops the animation too.
- **Colour fringe:** the mode tabs and outlined buttons kept it when the effects were off. The switch now clears it everywhere.
- **Outlined buttons:** Endless turned solid on hover and looked just like Daily, because the general button style was more specific. It now stays outlined. Give up uses the same style.

The Dec 21 entry says the switch turns the effects off. That was only partly true until now.

**Tidying**

- Colours that were typed out in several places are now variables: the dark panel background, the panel gradient, the amber text and the green glow.
- I merged the split rules for `h1` and the board's table headings.
- Two comments gave the wrong contrast for tile text. It's at least 7.7:1, not 9.7:1.

**Checked**

- 225 tests pass and the build passes.
- The styles of every element were compared before and after on five pages, and none changed. The three fixes were checked in the browser on the home page.

**AI use**

- I asked for a check of the SCSS and for the fixes. Claude Code found the bugs, fixed them and tidied the styles.

## 2026-12-26: I fixed how the app handles failed saves, logins and tab switches

**Bugs found and fixed**

- **A win could go to the wrong account.** Guesses were stored per browser, so if I solved a puzzle and logged out, the next account to log in there got my win. Guesses are now stored per account. Games played as a guest go to the first account that logs in, so logging in to save a win still works.
- **An Endless streak could survive leaving a round.** If saving it failed, the app forgot the round and "Try again" brought the old streak back. The same mix-up between accounts could happen here too.
- **An Endless win was lost if it couldn't be saved.** Rounds that fail to send now stay on the device and are sent first next time, in order. There's also a "Try again" button.
- **Switching browser tabs reloaded the daily board**, because Supabase sends the login again each time. The app now sees that it's still the same player.
- **The profile could be wrong.** It could come back after logging out, and it disappeared when a refresh failed.
- **Being offline showed "Failed to fetch"** when logging in, registering or saving a win. The message now says to check the connection.

**Known limits**

- If an Endless win reaches the database but the reply gets lost, sending it again counts it twice. Fixing that needs a change to the database function.
- The browser decides if a guess is right, so a player could send a fake result.

**Checked**

- 249 tests pass, 24 of them new, and the build passes. Putting nine of the mistakes back one at a time made the tests fail each time.
- I had it tried in the browser with a made-up login and stand-in replies, not a real account.

**AI use**

- I asked for a check of the API handling and for the fixes. Claude Code found the bugs, fixed them and wrote the tests.
