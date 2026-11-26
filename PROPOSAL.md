# Outlastle: Internet Programming Project Proposal

Filip Stojkovski, 6223 · Internet Programming, UACS, 2026 · November 2026

## Overview

Outlastle is a daily guessing game for The Outlast Trials, in the style of Loldle and Wordle. Every player gets the same four puzzles each day: guess the Character, the Trials map, the Rig and the Amp, with each wrong guess revealing how close its attributes are to the answer.

**Who it is for:** me and my friend group who play The Outlast Trials together. We want a shared daily challenge to compare results and keep streaks going between sessions.

## Game modes

Each mode has its own answer pool and its own set of compared attributes, so comparison rules are defined per category in configuration rather than hardcoded. The attributes below are a first draft and will be finalised while building the dataset.

| Mode | What the player guesses | Feedback given |
| --- | --- | --- |
| Character | A character | Role (Reagent, Prime Asset, other), affiliation, game it appears in, first appearance: exact or partial match |
| Trials map | A Trials map | Area, Prime Asset, number of objectives, release season/patch, size: exact, or higher/lower where ordered |
| Rig | An exact Rig upgrade, e.g. Stun Rig, Tier 4 "Extended Duration" | Rig type (exact), cooldown (higher/lower), number of uses before cooldown (higher/lower). Unlock level is not compared, since every Rig unlocks at level 2. Cooldown and uses change with the upgrade tier, so each Rig has 8 different states the answer can be in |
| Amp | An Amp | Category, unlock level, cost, effect type: exact, or higher/lower for numbers |

Feedback per attribute: green (exact), yellow (partial match), red (no match), with an up/down arrow for numeric and ordered values. Each state also has its own icon and text label (a tick, a tilde, a cross), so the game never relies on colour alone and stays playable for colour-blind players.

## Features

### Must have

- Four daily puzzles (Character, Trials map, Rig, Amp), identical for every player, resetting at midnight Europe/Skopje time
- Guess input with live autocomplete over the dataset, and animated per-attribute feedback
- Sign up, log in and log out, with passwords hashed and a JWT session
- Results saved per user, day and mode, with the number of guesses
- Personal stats page: current streak, longest streak, **perfect streak** (days with all four modes solved), and average guesses per mode shown as charts
- Admin panel: live search over all users, and a detail page per user showing their streaks and history
- Loading, empty and error states for every request; responsive layout; keyboard-playable guessing; feedback readable without colour (icons and labels)

### Nice to have

- Shareable result grid (emoji squares, like Wordle) copied to the clipboard
- Archive of past days' puzzles, playable without affecting streaks
- Friends leaderboard for the day
- Hint after a set number of wrong guesses

## Technologies

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Angular + TypeScript | Covered in class; built-in routing, guards, HTTP interceptors and DI suit an app with auth and several views |
| State | Angular signals + services | Game and session state are small and per-user; a store library like NgRx would be overkill. Signals keep the guess board and stats reactive |
| Charts | A lightweight chart library (e.g. Chart.js) | Guess-distribution and per-mode stats on the stats and admin pages |
| Backend | Node.js + Express API | A thin layer between Angular and MySQL: auth, saving results, stats and admin endpoints. Not graded, so kept minimal |
| Database | MySQL | Shared with my Databases course project, where the schema, views and triggers are developed |
| Tests | Angular's test runner (Jasmine/Karma or Jest) | Unit tests for the daily seed, the comparison engine and streak display logic |
| Hosting | A static host for Angular (e.g. Netlify or Vercel), plus hosted Node and MySQL services | The deployed app must reach a public API and database; SPA fallback configured so deep links work |

## The hard part: a seeded daily puzzle and a tier-aware comparison engine

The hardest problem has two connected parts. First, every player must get the same four answers each day, computed in the browser, without repeats and without a server choosing them. Second, guesses must be compared across attributes of different kinds, including Rig upgrades, where one Rig has 8 tier states, each with its own cooldown and number of uses.

**Approach**

1. Work out the current puzzle day as a day number in Europe/Skopje time, so every device agrees on the date regardless of its own time zone.
2. For each mode, shuffle the full answer pool once with a seeded pseudo-random generator (a fixed seed per mode), then step through the shuffled list by day number. This gives a full cycle with no repeats before the pool runs out.
3. Run the attribute comparison through a small rule engine: each attribute declares its type (exact, partial list, numeric, ordered), and the engine returns the colour, icon and arrow. For Rigs the answer is a specific Rig and tier, so the engine compares that tier's own cooldown and uses, and tells apart the right Rig at the wrong tier from a wrong Rig.

**Edge cases I will test:** midnight rollover, a device in a different time zone, adding new items to the pool without changing past days' answers, and streak breaks across missed days.

**Known trade-off:** because the answer is computable in the browser, a determined player could cheat. For a friend-group game this is acceptable; I will note it in the DEVLOG rather than move answer selection to the server.

## Data source and backend

**Game data:** a real dataset I build by hand from my own play of The Outlast Trials and the community wiki, covering characters, Trials maps, Rigs and Amps with the attributes above. It is stored in MySQL and served through the API. I will document its shape in the README and commit it in pieces.

**User data:** stored in MySQL through a small Express API. This database is also my project for the Databases course, so the schema is designed there.

| Table | Holds |
| --- | --- |
| users | Username, email, password hash, role (player or admin) |
| game_results | User, date, mode, number of guesses, solved; one row per user, day and mode (unique key) |
| characters, maps, rigs, amps | The game dataset and its compared attributes |

- A **trigger** on `game_results` updates each user's current and perfect streak.
- **Views** provide per-user stats and averages for the stats page and admin panel.
- Admin access is enforced **in the API** by checking the role from the JWT, not only by an Angular route guard.

Only the frontend is graded here; the backend is kept as thin as possible. I will confirm with both professors that sharing the database between the two courses is allowed.

## Views, routes and components

| Route | View | Access |
| --- | --- | --- |
| `/` | Home: today's four modes and their status | Everyone |
| `/play/:mode` | Puzzle for one mode (character, map, rig, amp) | Everyone; results saved when logged in |
| `/login`, `/register` | Sign in and sign up | Guests |
| `/stats` | My streaks, perfect streak, guesses per mode | Logged in |
| `/admin` | User list with live search | Admin (route guard + API check) |
| `/admin/users/:id` | One user's streaks and history | Admin |

**Planned reusable components:** guess input with autocomplete, guess row with attribute tiles, attribute tile (colour + arrow), mode card, streak badge (normal and perfect), stats chart, user table with search, and a shared loading/empty/error state component.
