# Outlastle Dev Log

## 2026-12-08: Backend switch from MySQL + Express to Supabase

> Draft written by Claude Code from PLAN.md section 0. Rewrite it in your own words before you submit.

**What changed**
- The proposal planned a Node.js + Express API in front of a MySQL database. That is replaced by Supabase: hosted Postgres, built-in auth, and an API the Angular app calls directly with `@supabase/supabase-js`.
- Created the Supabase project (region: TODO, e.g. Frankfurt). The project URL and publishable key are in `src/environments/environment.ts`.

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
- The proposal promised a MySQL schema shared with the Databases course. TODO: say how this is handled now (the Postgres schema in `supabase/schema.sql`, or keep a MySQL version for that course).
- TODO: send the professor a one-line note about the switch.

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
- Rewrote `README.md` for the project (stack, running locally, routes, Supabase key note, free-plan pause note). The live URL is still a TODO.

**Why**
- These are the Dec 9 "skeleton + deploy" tasks from PLAN.md. Lazy loading keeps each page in its own small chunk, so the first load stays small.
- The SPA fallback was already in `netlify.toml` (`/* → /index.html 200`). It does the same job as `public/_redirects`, so refreshing `/play/rig` shouldn't 404.

**Checked**
- `ng build` passes (8 lazy chunks, one per page) and `ng test` passes (5 tests).

**Still to do (needs the Netlify account)**
- Confirm automatic deploys from `main` are on, open the live `/play/rig` and refresh it to check it doesn't 404, and put the live URL in the README.

**AI use**
- Claude Code wrote the placeholder components, routes, app shell and README, and drafted the Dec 8 entry above.
