# Outlastle

A daily guessing game for The Outlast Trials, in the style of Wordle and Loldle. Every player gets the same four puzzles each day (Character, Trials map, Rig, Amp), resetting at midnight Europe/Skopje time.

**Live site:** https://outlastle.netlify.app/ (currently in beta)

## What you can do

- **Daily:** guess the answer for each mode. Every guess shows, attribute by attribute, whether you are correct (✓), partial (~) or wrong (✗), with Higher / Lower for numbers and seasons. A hint unlocks after 5 wrong guesses, and a solved puzzle can be shared as a grid of squares.
- **Endless:** as many rounds as you like, with its own streak for each mode. It never counts for the daily streak.
- **With an account:** results and streaks are saved. The stats page has streaks, a year of activity, results per mode, charts of your guesses and Endless stats. You can also search for players and add them as friends to see their stats.
- **Admins** can search all users and open anyone's stats and history.

Guests can play everything; their guesses and Endless streaks stay on their own device.

## Tech stack

- **Frontend:** Angular 22 + TypeScript, signals for state
- **Backend:** Supabase (hosted Postgres, auth, row-level security), called directly with `@supabase/supabase-js`
- **Hosting:** Netlify, deployed automatically from `main`
- **Tests:** Vitest through `ng test`

## Running locally

You need Node.js and npm.

```bash
npm install
npm start
```

Then open `http://localhost:4200/`.

To build: `npm run build`. To run the unit tests once: `npm test -- --watch=false`.

A local copy uses the same Supabase project as the live site, so results saved while logged in are real.

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Home: today's four modes | Everyone |
| `/play/:mode` | One puzzle (`character`, `map`, `rig`, `amp`) | Everyone |
| `/endless/:mode` | Endless rounds of one mode | Everyone |
| `/login`, `/register` | Log in, sign up | Guests |
| `/stats` | My streaks, activity, results and charts per mode, Endless stats and friends | Logged in |
| `/users/:id` | A friend's stats | Logged in, friends only |
| `/admin` | User list with live search | Admin |
| `/admin/users/:id` | One user's streaks and history | Admin |

## Data shape

The game data is read from Supabase; answers are picked in the browser from the date and a fixed seed per mode (`src/app/core/puzzle-day.ts`), so every player gets the same ones. The source is the [Outlast Wiki](https://outlast.fandom.com/wiki/), with some corrections; the notes at the top of each file in `supabase/seed/` say how it was read.

| Table | Rows | Compared attributes |
| --- | --- | --- |
| `characters` | 55 | Affiliation (list), game origin, gender, career (list) |
| `maps` | 66 | Environment, Prime Asset, objectives, release season, type (Trial or MK-Challenge) |
| `rigs` + `rig_tiers` | 6 Rigs × 8 tiers | Rig, tier, cooldown, uses, range, duration |
| `amps` | 33 | Category, unlock level, Invasion effect, effect type |

| Table | What it holds |
| --- | --- |
| `profiles` | One row per user: username, role (`player` or `admin`), current, longest and perfect streak |
| `game_results` | One row per user, day and mode: number of guesses. A trigger updates the streaks |
| `endless_stats` | One row per user and mode: rounds solved, total guesses, current and best streak |
| `friends` | Who added whom. Adding is one-way, like following |

Each mode's attributes and how they are compared are a small config in `src/app/game/modes/`.

**Known limit:** 13 maps (in 5 groups) and 2 Amps have the same values as another item in every column, so a wrong guess can show only correct tiles. *Introduction* and *Farewell* are one example.

## The hard part: the daily puzzle and the comparison

**Picking the answer** (`src/app/core/puzzle-day.ts`). Everyone gets the same answer without a server choosing it:

1. The date is worked out in Skopje time, so a phone in another time zone still gets the same day.
2. Each mode has a fixed seed. The items are sorted by id and shuffled with that seed, so every device gets the same order.
3. The game takes one item per day from that order. One time through is a cycle, so nothing repeats until every item has been the answer once. The next cycle is shuffled again with a new seed (the mode's seed plus the cycle number).
4. A cycle only has items that were added before it started (`added_on`). A new item waits for the next cycle, so adding it never changes an answer from the past or the current cycle.

**Comparing a guess** (`src/app/game/compare.ts`). Each attribute in `src/app/game/modes/` says how it is compared:

| Type | Result | Example |
| --- | --- | --- |
| Exact | Correct or wrong | Environment |
| Partial | Partial if the lists share something | Career |
| Numeric | Wrong tiles show Higher or Lower | Unlock level |
| Ordered | Same, by position in time | Release season |

Rigs are the special case. Every Rig has 8 tiers, and each Rig and tier together is its own answer (48 in total), with that tier's own cooldown, uses, range and duration. The right Rig at the wrong tier is partial, and another Rig is wrong. When there are two numbers in one column (Barricade's cooldown is `90, 3.5`), the first one decides the arrow, and the tile is partial if only the second one is different.

**Tested edge cases:** one second before and exactly at midnight in Skopje, summer time, a device in another time zone, adding an item in the middle of a cycle, going from one cycle to the next, and a streak after a missed day.

## Supabase

The project URL and publishable (anon) key are in `src/environments/environment.ts`. That key is public by design; row-level security policies are what protect the data. The service-role key is never committed.

**Setting up the database:** open the Supabase SQL editor and run `supabase/schema.sql` (tables, row-level security, triggers and functions), then the files in `supabase/seed/` (the game dataset). All of them are safe to run again.

**Free plan note:** Supabase pauses free projects after one week without activity. If the live site can't load data, the project needs to be resumed from the Supabase dashboard.

**Making an admin:** set `role` to `admin` for that user in the `profiles` table, from the Supabase dashboard. The app can't change roles.

## AI tools used

**Claude Code** was used throughout. `CLAUDE.md` holds the coding instructions it was given, and `.mcp.json` connects it to the Angular CLI. The **AI** notes in `DEVLOG.md` say what it did for each change.

**Gemini** was used to make the mock-up that the visual design is based on.

What Claude Code did and what I did:

- **Written by Claude Code, from my requests:** most of the code, tests and SQL, the game data gathered from the wiki, and drafts of the documentation.
- **Written by me, following its instructions and code samples:** the share button, stable daily answers, hints and the Endless board. Claude Code reviewed and corrected these.
- **Decided by me:** the game and its modes, which attributes to compare, corrections to the data, Endless instead of an archive, how friends and stats work, and the visual design, which started from the HTML mock-up I made with Gemini.
