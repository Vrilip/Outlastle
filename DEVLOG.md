# Outlastle: development log

What I changed and why, what broke, and which parts Claude Code did.

## 2026-12-08: Supabase instead of MySQL + Express

**Changed**

- switched from trying to make Mysql work as a database to supabase. Supabase easier since its hosted postgres sql and it got things that work with angular.
- making changes and getting the database ready --> changed times and region for how ot works.

**Why**

- reason behind this is cz backend isn't graded and I don't want to bother with the main issues regarding mysql.
- security for the system is more secure within supabase since it has built in hashing as well as works well on admin security for row level security.
- Free plan allows me up to 50k users so no issues there

## 2026-12-11: The Angular project

**Changed**

- Added the Angular app, with the first `AuthService`, auth guard and admin guard files. They have no real logic yet.
- Added the Supabase client (`core/supabase.client.ts`) and the environment files.
- Added `netlify.toml` for hosting on Netlify. Every path goes to `index.html`, so refreshing a deep link doesn't give a 404.
- Added `CLAUDE.md` (coding instructions for Claude Code) and `.mcp.json`, which connects it to the Angular CLI.

## 2026-12-11 (later): Matching the repo to my plan

I wanted the planned layout in place before the real work started

**Changed**

- **File names:** `auth.ts` → `auth.service.ts` (class `Auth` → `AuthService`), `auth-guard.ts` → `auth.guard.ts`, `admin-guard.ts` → `admin.guard.ts`, along with their spec files and imports.
- **Database files:** an empty `supabase/schema.sql` and a `supabase/seed/` folder.
- **Placeholders:** `core/puzzle-day.ts`, `game/attribute-types.ts` and `game/compare.ts` only have comments in them. The game modes, data services, pages and shared components are empty folders.
- I started this DEVLOG.

**AI:** Claude Code did the renames

## 2026-12-11 (later): Routes and placeholder pages

**Changed**

- Every route in my plan has a placeholder page: home, play, login, register, stats, admin, one user's admin page, and not found. Each is only a heading and a line of text.
- The routes are in `app.routes.ts`, each lazy-loaded with its own title. `/stats` uses `authGuard` and the two admin pages use `adminGuard`, but both guards let everyone through until auth is built.
- With `withComponentInputBinding()` in `app.config.ts`, `:mode` and `:id` arrive as component inputs, so I don't read them from `ActivatedRoute`.
- I replaced the Angular welcome page with a simple shell: a nav bar and a `<main>` around the router outlet. `app.spec.ts` is updated to match.
- I rewrote the README for this project: stack, running it locally, routes, the Supabase key and the free-plan pause.

**Decision:** lazy loading, because each page becomes its own small file and the first load stays small.

**AI:** Claude Code wrote the placeholder pages, routes, shell and README.

## 2026-12-13: Database, auth, and the first two playable modes

created a very simple layout that shows all of the playable games on the website.

**Changed: database and login**

- **Tables:**
  I added: `profiles`, `game_results` (one row per user, day and mode), `characters`, `maps`, `rigs`, `rig_tiers` and `amps` as tables for the future. A trigger creates a profile on sign-up - works through supabase to check if its a gmail address (only @gmail.com).
- **Security:**
  cz of the tables each of them has row level security where game data can be read by anyone but user and result data can not
- **Seed files:**
  made a quick template for the rigs - still nothing in it
- **Auth:**
  `AuthService` --> makes sure profile sign ups / logins work correctly, similarly `authGuard` sends logged-out users to the login page and brings them back afterwards. With that `guestGuard` was added for non-logged in users to stay off certain pages.
- **Login and register**
  added login and register pages and stuff.

**Changed: the game**

- **Daily puzzle**
  (`core/puzzle-day.ts`): basically picks the answer for the day to be playable. The entire pool of where it picks from is set as ids and its always constant after the set date.
- **Comparison engine**
  (`game/compare.ts`): 4 kinda of attributes in the tables to compare: exact, partial, numeric and ordered. Rigs get one extra rule: the right Rig at the wrong tier is partial.
- **Mode configs**
  (`game/modes/`) makes sure things compare with their own things - rigs w rig atributes, characters w character atributes
- **Data services:**
  `DatasetService` loads the answer pools, `ResultsService` finds and saves results, and `GuessStorageService` keeps today's guesses in localStorage.
- **Shared components:**
  makes it so whenever you type it attempts to autocomplete

**Decisions**

- The Supabase client is an injection token (`SUPABASE`).
- Only win results are saved so solved always true
- results only work for today and yesterday. this makes it so people cant solve daily puzzles ahead. Yesterday works because its cruel to make people sotp playing if they start playing it on 11:59
- rig mode got some changes to make it have no overlaps

**AI:** Claude Code helped with making supabase work - schemas. The auth, mode configs, services, components and tests were made by claude. puzzle day, comparison engine were made by me. Main issues were auth so it helped mostly with that

## 2026-12-13 (later): Real Rig data

**Changed**

- **`supabase/seed/rigs.sql` is filled in:** 6 Rigs (Stun, Blind, Heal, X-Ray, Barricade, Jammer) × 8 tiers, so 48 answers. The numbers come from the Outlast Wiki, and `RIGS_DATA.md` shows where.
- **`cooldown_seconds` went from a number to text, and there's a new text column, `range_m`.** Each holds one number, or two written as `'a, b'`:
  - Blind's range is its smoke range and trigger range.
  - Barricade's cooldown is its cooldown and install time.
  - Blind gets a second cooldown value of 30 from tier 5. X-Ray has a second value of 8 at every tier.
- A check constraint guards that format, and `schema.sql` updates a table made by an earlier run.
- `DatasetService` reads the text but keeps only the first number, so the Cooldown tile still compares numbers.

**Decisions**

- Some Rigs have two values where the table had room for one. I tried separate nullable columns first and dropped them, because one text value is easier to read and enter. The trade-off is that the database can't compare it as a number, so the app has to parse it.
- X-Ray's cooldown holds its total charge. The Jammer's holds its start cooldown, because the real one depends on the target.
- Left out: conditional effects (Stun tier 5 and Blind tier 5), and the Knife, which is an Imposter Rig.

**AI:** Claude Code helped write the schema change and the seed file, seed file needed lots of work

## 2026-12-13 (later): Simpler partial tiles

**Changed**

- "Partly right" is now just "Partial", and the guess summary for screen readers says "partial" too.
- Higher and Lower arrows only show on wrong tiles, so a partial tile never has one. There's a test for it.

**AI:** Claude Code made the change and the test.

## 2026-12-13 (later): Range, and both cooldown numbers

**Changed**

- Rig guesses have a new Range column after Uses.
- Cooldown and Range used to show only the first number. Now they show all of them: "72 s, 3.5 s" for Barricade, "4.25 m, 1.5 m" for Blind.
- A new rule, `compareNumberLists`, compares two numbers at once:
  - all the same → correct
  - first number different → wrong, with an arrow for that number
  - first the same, the rest different → partial, no arrow
- New tests cover the rule, the parsing and the Rig columns.

**Decision:** one arrow can only point one way, so it follows the main value. Partial then means "the main value is right, the second one isn't".

**AI:** Claude Code ran the tests.

## 2026-12-13 (later): Repo cleanup

**Changed**

- I added `RIGS_DATA.md` to the repo.
- I stopped tracking `PLAN.md` and put it in `.gitignore`. It stays on my computer as personal notes.

**Why**

- plan was getting to out of hand and wasn't reliable enough to track. Some parts were fine like the main idea but with time went off rails

**AI:** Claude Code made the change.

## 2026-12-13 (later): Different columns for Character

**Changed**

- **Role, games and first appearance → game origin, gender and career.** Only affiliation stays.
- Affiliation, game origin and gender are compared exactly, with no arrows. Career is a list: all the same is correct, at least one shared is partial, none shared is wrong.
- `game_origin` only accepts the four game names, and every character needs at least one career.
- `schema.sql` changes the columns itself when it's run again. The seed template is rewritten for them, with new tests.

**Why:** these columns describe the characters better. Game origin only says which game someone comes from, so an arrow toward an older or newer game made no sense.

**AI:** Claude Code made the change and the tests.

## 2026-12-13 (later): Upper and lower case don't matter any more

**Changed:** comparisons ignore case, and spaces at the start or end, so 'Murkoff' matches 'murkoff'. It's in the shared engine, so every mode gets it, with tests.

**Why:** one capital letter typed differently in the data shouldn't turn a right answer into a wrong tile.

**AI:** Claude Code made the change and the tests.

## 2026-12-13 (later): Affiliation becomes a list

**Changed**

- A character can belong to more than one group, for example Ex-Pop and Murkoff. Affiliation is now compared like career, so sharing one group is partial. Before, it was all or nothing.
- `schema.sql` turns an existing text value into a list with one item, so no rows are lost.
- All 51 characters in `supabase/seed/characters.sql` use the list format, and the partial match has tests.

**AI:** Claude Code made the change and the tests.

## 2026-12-14: Streaks, stats and a real home page

**Changed**

- **Streaks:**
  trigger - upgates streaks so logest perfect and current after a win. Current one goes up by 1 after the win day and goes back to one if u stop and goes back to one after a gap of innactivity. Perfect day needs all 4 modes to be won.
- **Stats page:**
  `/stats` shows the three streaks, average guesses and best result per mode.
- **Home page:**
  home page got changed to 4 cards where each shows if games in progress or not or how many guesses, streaks are shown for loggged in players. If logged in stats come from table if not then from local device.

**Decisions**

- trigger locks profile row now, this cz two results saved at once would mess w the streak. Database only looks at streaks after win, this means `showStreak` shows 0 after a missed day

**Known limits**

- If yesterday's result is saved after today's, which can happen around midnight, it doesn't change the streak.

**AI:** Claude Code wrote the trigger, the helpers, the components and the tests.

## 2026-12-14 (later): What broke in the first week

- **Character columns.**
  the main colums for character didn't work so I changed them. got origin name as well as career and affiliation to make work.
- **Rig columns.**
  Rigs kinda worked but not really, changed it so multiple values work for one column since the wiki states they have 2 cooldowns for example.
- **Missing Rig values.**
  From changing how the rigs work game didn't display properly so changed how it displays the column and range works now.
- **Text comparisons.**
  cases ignored now for ease

**AI:** Claude Code made most of these fixes I just pointed to them.

## 2026-12-14 (later): The live URL

**Changed**

- The README links the live site: https://outlastle.netlify.app/
- I filled in two open notes in earlier entries: the Supabase region, and that there's no MySQL version.

**AI:** Claude Code made these edits.

## 2026-12-16: Getting the database ready for maps and Amps

Both modes needed data before they could be playable.

**Changed**

- Making changes to amps and maps like `cost` with `has_invasion_effect` as a bool, `area` to `environment`.
- Scraping data and adding data after some time, other notes will continue.

**AI:** Claude Code helped w the changes of the columns.

## 2026-12-16 (later): Amp data

**Changed**

- Added 27 Reagent Amps and 6 Imposter Gadgets from the Outlast Wiki: name, category, unlock level, and whether they have an effect in Invasion.
- Added effect types, which the wiki doesn't have: Stealth, Throwables, Access, Recharge, Items, Speed, Healing and Survival. The seed file explains each one.

**Decision:** Gadgets share the table with Amps, because they're the Imposters' version of them. Their category is Gadget, and they all count as having an Invasion effect because they only exist there. Four effect types are theirs alone: Disruption, Trap, Detection and Lure.

**Known limit:** Slippers and Noise Reduction have the same value in every column, so a guess can't tell them apart.

**AI:** Claude Code read the wiki page, wrote the rows and ran the script.

## 2026-12-16 (later): Trials map data

**Changed**

- Added 66 trials from the Outlast Wiki: name, environment, Prime Asset, number of objectives, release season and type.
- `release_season` is text now, for example 'Season 0', 'Full Release' or 'Season 7.2'.
- `size` became `type`. It holds TRIAL or MK-CHALLENGE, not small, medium or large.
- Closed beta and early access trials are both Season 0, so the database no longer accepts those two names.

**Decisions**

- Counting objectives: sub-objectives and introductory-difficulty objectives don't count. A trial with no objective list uses the number of rows in the wiki's Hints table.
- Season labels: 'Season N.1' is the first update after a season's launch that added trials, 'Season N.2' the second. That matches Red Barrels' own numbering for Season 7. The wiki only gives dates, so Claude Code worked the labels out from those.
- Left out: Escape, 1960. It's no longer playable and the wiki lists no objectives for it.

**Mistakes caught:** I corrected two season labels. Change the Program is Season 7.1 and Kill the Snitch is Season 0.

**AI:** Claude Code read the wiki pages, worked out the season labels, wrote the rows and the schema change, and ran the scripts.

## 2026-12-16 (later): Changing how dates are shown

**Changed:** the home and play pages show `16.12.2026` where they used to show `2026-12-16`, through a new `displayDate` helper with a test.

Only the text on the page is different. The database, saved guesses and daily pick keep `YYYY-MM-DD`, because they store and compare dates in that form.

**AI:** Claude Code made the change and the test.

## 2026-12-16 (later): All four modes are playable

**Changed**

- **Map and Amp:**
  both went from "coming soon" to playable, so now all 4 modes work and a perfect day is actually possible.
- **What Map compares:**
  environment, Prime Asset, objectives, release season and type. Objectives and season show Higher or Lower.
- **What Amp compares:**
  category, unlock level, Invasion effect and effect type. Only unlock level shows Higher or Lower.

**Decision:** release season is text so it can't be compared like a number. `seasonRank` turns it into an order, Higher means the answer came out later.

**AI:** Claude Code wrote the configs, the loaders and the tests.

## 2026-12-17: Duration in the Rig data

**Changed:** `rig_tiers` has a new column, `duration_seconds`: how long a Rig's effect lasts. It holds one number or `Unlimited`, and all 48 tiers have a value.

| Rig                 | Tiers 1–3 | Tiers 4–8 |
| ------------------- | --------- | --------- |
| Stun                | 5         | 8         |
| Blind               | 15        | 20        |
| Heal                | 2         | 4         |
| Jammer (hack speed) | 4         | 2.5       |
| X-Ray               | 8         | 8         |
| Barricade           | Unlimited | Unlimited |

**Decisions**

- The column sits on the tiers, not the Rigs, because the tier 4 upgrade changes the value for Stun, Blind, Heal and the Jammer.
- The wiki lists no duration for the Jammer, so I went with its hack speed. That's the time for most targets; a Secret Room door takes longer.
- Stun uses its duration against normal enemies, not against Reagent Imposters.

**Known limit:** X-Ray's 8 seconds is also the second number in its cooldown.

**AI:** using the hack speed was my decision. Claude Code read the wiki page and wrote the rows and the schema change.

## 2026-12-17 (later): Duration in the game

**Changed:** Rig guesses have a Duration column after Range, with Higher and Lower arrows. The Rig text on the home page mentions it too.

**Decision:** `Unlimited` counts as higher than every number, so Barricade still gets an arrow.

**AI:** Claude Code wrote the column and the tests, and did the browser check.

## 2026-12-19: Admin pages

**Changed**

- **Guard:**
  made it so `adminGuard` not let anyone through only admins --> guests go to the login page, players go to home.
- **Database:**
  added `is_admin()` so I can make profiles admins and let admins read every profile.
- **`/admin`:**
  table of users for admins to search
- **`/admin/users/:id`:**
  shows everything about the user
- **Shared pieces:**
  a new `UsersService`, a `user-table` component, and a `mode-summary` table that `/stats` uses too.

**Decisions**

- `is_admin()` uses `security definer` to avoid infinite recursion. A policy on `profiles` that queried `profiles` directly would trigger itself in a loop.
- Route guards only hide UI; RLS enforces access. Even if a player calls the API directly, database row-level security restricts them to their own rows.
- Client-side search works now, but won't scale. Filtering already-loaded users is fine for small lists, but should move to database queries once user counts reach the thousands.
- Admin roles are assigned manually in the SQL editor. Because `profiles` has no update policy, users cannot promote themselves to admin.

**Testing RLS on the live site**

did testing on live site with 2 profiles, filiptest1 and filiptest2 (admin), tests passed

**AI:** Claude Code helped write the function, policies, guard, tests and the console script. I ran the SQL and the RLS test.

## 2026-12-19 (later): New plan for Dec 19–22

This only changes the plan, no code.

**Changed**

- **Added:** friends with requests, a friends leaderboard, the nice-to-haves from my proposal (sharing a result, a hint and an archive), and the fix that keeps past answers stable. Parts of this changed again on Dec 20 and 21.
- **Dropped:** asking both professors about sharing a database with the Databases course. That was about the MySQL plan.

**Missing when compared with my proposal**

- The stats charts, a must-have, weren't built yet.
- Adding items without changing past answers was never scheduled, so it's its own task now.
- The known cheating trade-off wasn't written down anywhere.

**AI:** Claude Code compared the plan with the proposal and wrote the new plan section.

## 2026-12-20: Sharing a result

**Changed**

- After a win there's a "Copy result" button. It copies the mode, the date, the number of guesses, a grid of squares (🟩 correct, 🟨 partial, 🟥 wrong) and the site's link.
- `game/share.ts` builds the text, and the shared `share-button` component copies it.

**Decisions**

- The text never has names or values in it, so sharing can't spoil the answer.
- Screen readers announce "Copied!". If the browser blocks the clipboard, the text shows in a box to copy by hand.
- A puzzle solved on another device gets no button, because this device doesn't have the guesses.

**AI:** I made the changes myself, following step-by-step instructions and code samples from Claude Code, which also reviewed the result.

## 2026-12-20 (later): Daily answers that stay put

Before this, adding one new item reshuffled everything and changed past and future answers.

**Changed**

- **`pickDaily` works in cycles:**
  a cycle goes through every item once, one per day. If I add something new it waits for the next cycle, so the current answers don't change.
- **`added_on` column:**
  every game table has the date an item was added, that's how it knows what goes in which cycle. Players never see it.

**Decisions**

- items added on the same day a cycle starts also wait, otherwise the answer could change after people already played that day
- the first cycle keeps the same items and order so nothing changed for the current answers. Amp has the shortest one, ends on Jan 15

**Rejected**

- _A schedule table_: I'd have to fill in the answers ahead of time and have the picking logic in two places.
- _Seasons_: someone has to start each one, cycles start on their own.

**Rules for me from now on**

- never delete a row from the game data, it changes old answers
- never set `added_on` by hand

**AI:** I made the changes myself, following step-by-step instructions and code samples from Claude Code. It also reviewed the result and added the comment on `pickDaily`.

## 2026-12-20 (later): Hints

**Changed**

- **A "Show hint" button after 5 wrong guesses.** It reveals one attribute: game origin for Character, environment for Trials map, the Rig for Rig (you still have to find the tier), and category for Amp. Before that, a line says how many wrong guesses are left.
- Each mode's config names its hint attribute (`hintKey`).
- The device remembers an opened hint, so it survives a refresh. Keyboard focus moves to it when it opens.
- The shared result says "with a hint" when you used one.

**Decisions**

- A win with a hint still counts for streaks. It shows in the shared text, so the database didn't have to change.
- The hint is remembered on one device only. Someone could open it on one and play on another, which is fine for a friend group.
- I picked attributes that narrow the answer down without naming it.

**Mistakes caught:** the sample tests from Claude Code had an apostrophe inside single quotes. `hintKey` was also missing in three modes, and a comment was in the wrong place.

**AI:** I made the changes myself, following step-by-step instructions and code samples from Claude Code. It fixed the mistakes above and the hint styles, and reviewed the result.

## 2026-12-20 (later): Room between the squares

**Changed:** the squares in a shared result looked squished together in a chat, so there's a space between them now. The test expects it too.

**AI:** Claude Code made the change.

## 2026-12-20 (later): Formatting

**Changed:** I ran Prettier over the code, in two commits. The app works the same as before.

## 2026-12-20 (later): Endless mode instead of an archive

This is a change of plan, with no code yet.

**Changed**

- I changed the idea of having an archive instead of endless since its simpler and works better.

**Why**

- The main reason why endless was created instead of archive is because ease of not messing with the streaks - making it more enjoyable for people who want to play more but not have infinite days.

## 2026-12-20 (later): Endless streak logic

**Changed**

- `game/endless.ts` picks a random seed that isn't the same twice in a row
- `EndlessStorageService` keeps streaks locally

**Decisions**

- It's fun to have streaks for how many u guessed for endless so best thing to do is make a seperate counter for how many you've done
- Leaving a round after guessing counts as giving up, so you can't skip a hard one by refreshing. Leaving without a guess doesn't count.

**What broke:** my daily columns had their headers in the wrong order and broke the build.

**AI:** Claude Code helped with the logic, the storage and the tests, and took out my daily columns.

## 2026-12-20 (later): The Endless board

**Changed**

- Endless has a board now: the same guess box, tiles and hint as the daily one, plus "Next round", "Give up", and your streak, best and rounds solved.
- Guesses are only kept in memory, so a refresh starts a new round.
- New tests cover solving two rounds, giving up, and leaving a round.

**Decisions**

- The guesses, hint and give-up state are `linkedSignal`s that depend on the answer. A new answer clears all of them with no extra code.
- The streak is loaded once and saved only after a guess or giving up, so working it out has no side effects.

**What broke:** a missing import stopped the build, a heading showed "Solved in…" twice, a comment was outdated, and one save was in the wrong place.

**AI:** I wrote the board following Claude Code's instructions and code. Claude Code fixed the four problems above and added the tests.

## 2026-12-20 (later): The Endless page, and closing old to-dos

**Changed**

- **New page and route, `/endless/:mode`.** It explains that Endless has its own streak and links back to the daily puzzle. The daily board links to it after a win.
- **First-load warning limit: 500 kB → 550 kB.** The app is at about 502 kB, mostly Angular and the Supabase client, which every page needs.

**To-dos closed**

- Refreshing deep links on the live site works.
- I checked the streak trigger and the admin pages myself on the live Supabase project.
- Map and Amp have both been played to a win in the browser.
- The live site is still the Dec 14 version on purpose. I'm not redeploying for now, to save Netlify credits.
- I accept the data limits I noted earlier, so they aren't to-dos.

**AI:** Claude Code wrote the page, route, link and limit change, went through the old to-dos and ran the browser checks. I checked Netlify and Supabase.

## 2026-12-20 (later): Telling Gluskin, Manera and Dennis apart

All three had the same values in every column, so a wrong guess could show four green tiles.

**Changed**

- Eddie Gluskin's career is now Patient and Enforcer, and Frank Manera's is Patient and Cannibal. Dennis stays Patient only.

"Enforcer" is spelled as it is for Marta, so the two share a career.

**AI:** I chose the new careers. Claude Code edited the data and ran the script.

## 2026-12-20 (later): Endless on the home page and in the database

**Changed**

- **Home page:**
  every card has a Daily and an Endless button now.
- **Streaks:**
  for logged in players Endless streaks are saved in the database and not on the device. Guests still have theirs on the device.
- **Database:**
  new table `endless_stats` with rounds solved, total guesses, current and best streak for each player and mode. Nobody can write to it directly, the app calls `record_endless_round()` and the database does the counting.
- **Stats:**
  `/stats` is split into Daily puzzles and Endless, and admins can see Endless for a user too.

**Decisions**

- Endless has its own table so it can't mess with the daily streaks
- the database counts the streak so players can't just set their own. They could still send fake rounds cz the answer is picked in the browser, but that's fine for a friend group
- if a logged in player leaves a round after guessing, it counts as giving up the next time they open Endless on that device

**AI:** I asked for Endless on the home page, saved streaks and the split stats page. Claude Code wrote the SQL, the code and the tests.

## 2026-12-21: Friends, player search and confirm password

I had planned friend requests that need accepting. Now you search for a player and add them straight away, and you can see their whole stats page. It's one-way, like following: you see their stats, they don't see yours. That made the `/friends` page and the request count unnecessary, so I dropped them.

**Changed**

- **Database:**
  made a friends table for only reading so players can view friends.
- **Search:**
  a "Find players" box in the header for logged-in players. shows up to 10 people and theres an add button
- **Friends on `/stats`:**
  in stats added 'friends' where u can see your friends
- **Friend page, `/users/:id`:**
  clicking on a friend in the friends page goes to their profile as a friend
- **Register:**
  added confirm password to register

**AI:** Claude helped with sql and logic

## 2026-12-21 (later): The terminal look

**Changed**

- **The whole site is restyled**
  got a new theme and remade the entire site to actually look good and not a blank page.
- **New status bar:**
  puzzle date, cowntdown and screen effects added.
- **Screen effects:**
  screen effects can be turned on and off, effects include colour fringe, rolling bar like a crt, vigentee...
- **New footer:** says the site is currently in beta and is fan-made.

**Decisions**

- the grey-green text from the mock-up was too hard to read so it's lighter now (contrast went from 3.5:1 to 6.9:1)
- moving effects are off for people who have reduced motion on, and in Windows high-contrast mode all effects are hidden
- only the look is from the mock-up, not the game logic

**AI:** Prompted Gemini for hours to make a style as a templete, then made Claude Code ported the design and wrote the status bar and footer.

## 2026-12-21 (later): Tidier header, cards and boards

**Changed**

- **Header:** fits on one line from 1024px wide, even for an admin. A very long username is cut short with "…".
- **Home cards:** I took out the descriptions.
- **Guess boards:** as wide as the guess box and lined up with it, with equal columns and bigger cells. On a phone the board scrolls sideways.
- **Text:** a slightly stronger red and cyan colour fringe.
- **Home page intro:** I reworded it myself.

**What broke:** the footer was drawn over the guess drop-down list. That's fixed now.

**AI:** Claude Code made the changes I asked for, except the intro, and checked them in the browser.

## 2026-12-21 (later): Activity calendar

**Changed**

- **The stats pages have a calendar of the past year**, like GitHub's contribution graph. A day gets greener for each daily board solved, and turns gold if any board was solved on the first guess. A summary line and a legend are below it.
- The Give up button in Endless now looks like the Endless button on the home page.

**Decision:** the calendar is a real table, with every day written out for screen readers. The same text shows on hover. On a phone it scrolls sideways.

**AI:** I asked for the calendar and the button change. Claude Code built both.

## 2026-12-25: Requirements check, bug fixes and the README

**Fixed**

- **Skip link:**
  "Skip to content" sent keyboard users from a puzzle to the home page, now it stays on the page you're on.
- **Login and register:**
  you could still open both while logged in cz `guestGuard` was never connected to the routes. Now it is, and there's a test for it.
- **Dark corners:**
  they were drawn on top of the page so text there was hard to read. They're behind everything now.
- **Long usernames:**
  went off the screen on a phone, now they wrap.
- **Admin and user pages:**
  some headings were missing or had the same name for screen readers.
- **Wording:**
  "Solved in 1 guesses" is now "1 guess".

**Added: loading and error messages**

- **Home:**
  cards say "Checking…" while loading, and if it fails you get an error with a retry.
- **Endless:**
  same thing for the saved streak. You can only retry between rounds, otherwise the round would count as given up.
- **Player search:**
  if the search fails it tells you and you can try again.

**Cleaned up**

- removed code that wasn't used, and fixed a wrong note in `RIGS_DATA.md`
- README now has what you can do in the app, the data shape, how to make an admin and which AI tools I used

**What changed from my proposal**

| Part       | Proposal                                  | Now                                      |
| ---------- | ----------------------------------------- | ---------------------------------------- |
| Backend    | MySQL with a Node and Express API         | Supabase                                 |
| Character  | role, affiliation, game, first appearance | affiliation, game origin, gender, career |
| Trials map | area, size                                | environment, type                        |
| Rig        | no tier, range or duration                | all three added                          |
| Amp        | cost                                      | Invasion effect                          |
| Past days  | archive                                   | Endless mode                             |
| Charts     | chart library                             | HTML and CSS (see the next entry)        |

- **Added:** friends, player search and the activity calendar.
- **SQL views, not used:** the trigger keeps the streaks in `profiles`, and `game/stats.ts` works out the averages and charts from the saved results.
- **HTTP interceptors, not needed:** the Supabase client adds the login token to each request itself.
- **Not built:** the friends leaderboard, which was a nice-to-have.

**Known trade-off:** the browser picks the answer from the date and a fixed seed, and it also sends the number of guesses, so someone who really wants to can cheat. I'm fine with that for a friend group, cz otherwise I'd need a server to pick and check the answers.

**AI:** Claude Code ran the checks, made the fixes, and wrote the tests and the README.

## 2026-12-25 (later): Stats charts

This was the last must-have from my proposal that wasn't built.

**Changed**

- **Two charts:**
  average guesses per mode, and how many dailies were solved in 1, 2, 3... guesses. 10 or more is one bar cz Character can take over 20.
- **Where:**
  on my stats page, a friend's stats page and the admin page for a user. If nothing is solved yet it shows a short message.
- **Code:**
  `shared/stats-chart` is the bar chart, `shared/daily-charts` puts both together and `guessDistribution` does the counting.

**Rejected:** _a chart library_. In my proposal I said something like Chart.js, but it draws on a canvas which screen readers can't read, and it's a lot for two simple bar charts. Mine are tables with CSS bars and the number is next to each bar.

**AI:** I asked for the charts. Claude Code built them and wrote the tests.

## 2026-12-25 (later): A new favicon

**Changed:** the browser tab has a new icon instead of the default Angular one. It's the Outlast Wiki's favicon, rotated 15 degrees to the left, saved in `public/favicon.ico` at 16, 32 and 48 pixels.

**AI:** I chose the icon and the rotation. Claude Code rotated it and added it.

## 2026-12-26: Tests for the daily board and the data services

These parts save the results and streaks but had no tests of their own.

**Changed**

- **Daily board:**
  11 new tests - guessing, refreshing, the hint, saving a win, winning as a guest, a failed save, and a puzzle already solved on another device.
- **Data services:**
  31 new tests for the six services that had none.
- **`src/testing/stub-db.ts`:**
  a fake network for the tests, so they check what would be sent but never touch the real database.

**Not covered:** the streak trigger and the security policies, cz they run inside the database.

**AI:** I asked for the tests. Claude Code wrote and checked them.

## 2026-12-26 (later): Fixing the styles

The switch for the screen effects from Dec 21 didn't turn everything off.

**Fixed**

- **Scanlines:**
  stayed on with effects off cz their animation overrode the rule that hides them. The switch stops the animation too now.
- **Colour fringe:**
  stayed on the mode tabs and some buttons, now it goes away everywhere.
- **Outlined buttons:**
  Endless turned solid on hover and looked the same as Daily, now it stays outlined. Give up uses the same style.

**Tidied**

- colours that were repeated in a lot of places are variables now
- merged some style rules that were split up, and fixed two comments with the wrong contrast number

**AI:** I asked for a check of the SCSS and for the fixes. Claude Code found the bugs, fixed them and tidied the styles.

## 2026-12-26 (later): Failed saves, logins and tab switches

**Fixed**

- **Wins going to the wrong account:**
  guesses were saved per browser, so if I solved a puzzle and logged out, the next account to log in there got my win. Now they're saved per account. Guest games go to the first account that logs in.
- **Keeping an Endless streak after leaving:**
  if the save failed the app forgot the round, so you could leave and keep your streak. Not any more.
- **Losing an Endless win:**
  if a round can't be saved it stays on the device and gets sent later, in order. There's also a "Try again" button.
- **Switching tabs:**
  going to another browser tab and back reloaded the daily board, cz Supabase sends the login again. Now the app sees it's the same player.
- **Profile:**
  it could come back after logging out, or disappear if a refresh failed.
- **Being offline:**
  it only said "Failed to fetch", now it tells you to check your connection.

**Known limits**

- if an Endless win gets saved but the reply gets lost, sending it again counts it twice. Fixing it needs a change in the database function
- the browser decides if a guess is right, so a player could send a fake result

**AI:** I asked for a check of the API handling and for the fixes. Claude Code found the bugs, fixed them and wrote the tests.

## 2026-12-27: Last check before submitting

**Fixed**

- **Guest wins not being saved:**
  if you solved a puzzle as a guest and then logged in, it only got saved if you opened that puzzle again. The home page said "Solved" but the streak didn't count. Now it saves as soon as you log in, yesterday's puzzle too.
- **Date in the header:**
  it stayed on the old day after midnight until you refreshed.
- **Scrolling:**
  a new page could open halfway down, now it starts at the top.
- **Player search:**
  a friend you removed could still show "Stats" and not "Add".
- **Stats page:**
  if the streaks didn't load, the daily results were hidden too. Now they still show and there's a "Try again" button.

**Data**

- 4 characters were only in the live database and not in the repo: Nick Tremblay, Night Hunter, Otto and Arora Kress, and Pouncer. Now `characters.sql` has all 55.
- on a new database the daily puzzle had no answers, cz every row counted as added after the launch. The seed files fix that now, the live database stays the same.

**README:** added Gemini to the AI tools and fixed the number of characters.

**Known limits**

- 13 maps have the same values as another map in every column, so a wrong guess can be all green. Introduction and Farewell for example. To fix it I'd need another column.

**AI:** I asked for a check of the whole project and for the fixes. Claude Code found the problems, fixed them, wrote the tests and wrote this entry in my style.

## 2026-12-27 (later): Cleaning up the code

**Changed**

- **Daily and Endless boards:**
  both had their own copy of the guess table and the hint, so changing something meant doing it twice. Now they share `guess-table` and `hint-box`. The game works the same as before.
- **Coming soon:**
  removed it, all 4 modes are playable so it never showed.
- **Page titles:**
  every daily page was called "Play" in the browser tab, now it says which mode it is, like "Daily Rig".
- **README:**
  added a part about how the daily answer gets picked and how guesses are compared.

**AI:** I asked for what could still be improved and for the changes. Claude Code made them, wrote the tests and wrote this entry in my style.
