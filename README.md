# Outlastle

A daily guessing game for The Outlast Trials, in the style of Wordle and Loldle. Every player gets the same four puzzles each day (Character, Trials map, Rig, Amp), resetting at midnight Europe/Skopje time.

**Live site:** _TODO: add the Netlify URL_

## Tech stack

- **Frontend:** Angular 22 + TypeScript, signals for state
- **Backend:** Supabase (hosted Postgres, auth, row-level security), called directly with `@supabase/supabase-js`
- **Hosting:** Netlify, deployed automatically from `main`
- **Tests:** Vitest through `ng test`

## Running locally

```bash
npm install
ng serve
```

Then open `http://localhost:4200/`.

To build: `ng build`. To run the unit tests: `ng test`.

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Home: today's four modes | Everyone |
| `/play/:mode` | One puzzle (`character`, `map`, `rig`, `amp`) | Everyone |
| `/login`, `/register` | Log in, sign up | Guests |
| `/stats` | My streaks and guesses per mode | Logged in |
| `/admin` | User list with live search | Admin |
| `/admin/users/:id` | One user's streaks and history | Admin |

## Supabase

The project URL and publishable (anon) key are in `src/environments/environment.ts`. That key is public by design; row-level security policies are what protect the data. The service-role key is never committed.

**Free plan note:** Supabase pauses free projects after one week without activity. If the live site can't load data, the project needs to be resumed from the Supabase dashboard.
