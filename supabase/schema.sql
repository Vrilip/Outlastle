-- Outlastle database: tables, row-level security (RLS) policies and triggers.
-- Run the whole file in the Supabase SQL editor. It is safe to run again:
-- tables are only created if missing, and functions, triggers and policies are replaced.
--
-- To make someone an admin, set their role in the SQL editor (the app can't):
--   update public.profiles set role = 'admin' where username = 'their_name';


-- =====================================================================
-- Users
-- =====================================================================

-- One row per account. Created by the handle_new_user trigger below, never by the app.
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  username          text not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  role              text not null default 'player' check (role in ('player', 'admin')),
  current_streak    integer not null default 0 check (current_streak >= 0),
  longest_streak    integer not null default 0 check (longest_streak >= 0),
  perfect_streak    integer not null default 0 check (perfect_streak >= 0),
  last_solved_date  date,
  last_perfect_date date,
  created_at        timestamptz not null default now()
);

-- One row per user, puzzle day and mode. The unique key is what blocks replaying a day.
create table if not exists public.game_results (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  puzzle_date date not null,
  mode        text not null check (mode in ('character', 'map', 'rig', 'amp')),
  guesses     integer not null check (guesses > 0),
  solved      boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (user_id, puzzle_date, mode)
);


-- =====================================================================
-- Dataset
-- Every id is a lowercase slug (e.g. 'stun-rig') that never changes,
-- because the daily answer is picked from the pool sorted by id.
-- =====================================================================

create table if not exists public.characters (
  id          text primary key check (id ~ '^[a-z0-9-]+$'),
  name        text not null unique,
  affiliation text[] not null check (cardinality(affiliation) > 0),  -- every group, e.g. '{"Ex-Pop"}'
  game_origin text not null check (game_origin in
                ('Outlast', 'Outlast: Whistleblower', 'Outlast 2', 'The Outlast Trials')),
  gender      text not null,
  career      text[] not null check (cardinality(career) > 0)  -- every career, e.g. '{"Reagent"}'
);

-- Brings a characters table made by an earlier run of this file up to date.
-- The new columns are not null with no default, so adding them only works while the table is empty.
alter table public.characters
  drop column if exists role,
  drop column if exists games,
  drop column if exists first_appearance;
alter table public.characters
  add column if not exists game_origin text not null check (game_origin in
    ('Outlast', 'Outlast: Whistleblower', 'Outlast 2', 'The Outlast Trials')),
  add column if not exists gender text not null,
  add column if not exists career text[] not null check (cardinality(career) > 0);

-- affiliation used to be one text value: turn each existing value into a one-item list.
do $$
begin
  if (select data_type from information_schema.columns
      where table_schema = 'public' and table_name = 'characters' and column_name = 'affiliation') = 'text' then
    alter table public.characters
      alter column affiliation type text[] using array[affiliation],
      add constraint characters_affiliation_check check (cardinality(affiliation) > 0);
  end if;
end;
$$;

create table if not exists public.maps (
  id             text primary key check (id ~ '^[a-z0-9-]+$'),
  name           text not null unique,
  environment    text not null,
  prime_asset    text,
  objectives     smallint not null check (objectives > 0),
  release_season text not null check (release_season ~ '^(Full Release|Season \d+(\.\d+)?)$'),
  type           text not null check (type in ('TRIAL', 'MK-CHALLENGE'))
);

-- environment used to be called area, and type used to be called size:
-- rename them in a maps table made by an earlier run of this file.
do $$
begin
  if exists (select from information_schema.columns
      where table_schema = 'public' and table_name = 'maps' and column_name = 'area') then
    alter table public.maps rename column area to environment;
  end if;
  if exists (select from information_schema.columns
      where table_schema = 'public' and table_name = 'maps' and column_name = 'size') then
    alter table public.maps rename column size to type;
  end if;
end;
$$;

-- release_season used to be a number, and type used to be small, medium or large.
-- The new checks reject old rows, so this only works if the table is empty or already up to date.
alter table public.maps
  drop constraint if exists maps_release_season_check,
  drop constraint if exists maps_size_check,
  drop constraint if exists maps_type_check;
alter table public.maps
  alter column release_season type text,
  add constraint maps_release_season_check check (release_season ~ '^(Full Release|Season \d+(\.\d+)?)$'),
  add constraint maps_type_check check (type in ('TRIAL', 'MK-CHALLENGE'));

create table if not exists public.rigs (
  id   text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null unique
);

-- Each Rig has 8 upgrade tiers. Each (rig, tier) pair is one possible Rig answer.
-- Values are cumulative: a tier includes every upgrade bought before it.
-- cooldown_seconds and range_m are text: one number, or two as 'a, b'.
--   cooldown_seconds  seconds before the Rig can be used again. X-Ray stores its
--                     total charge here; Jammer stores its start cooldown.
--                     Barricade: 'cooldown, install time', e.g. '90, 3.5'.
--                     Blind from tier 5 and X-Ray carry a second value too,
--                     e.g. '180, 30' and '10, 8'.
--   uses              uses before the cooldown starts (Barricade: barricades carried)
--   range_m           effect range in metres (Barricade: '0').
--                     Blind: 'smoke range, trigger range', e.g. '2.25, 1.5'.
--   duration_seconds  how long the effect lasts: one number, or 'Unlimited'
--                     (Barricade). Jammer stores its hack speed here. Nullable, so it
--                     can be added to a table that already has rows; seed/rigs.sql
--                     fills every row.
create table if not exists public.rig_tiers (
  rig_id           text not null references public.rigs (id) on delete cascade,
  tier             smallint not null check (tier between 1 and 8),
  upgrade_name     text not null,
  cooldown_seconds text not null check (cooldown_seconds ~ '^\d+(\.\d+)?(, \d+(\.\d+)?)?$'),
  uses             smallint not null check (uses > 0),
  range_m          text not null check (range_m ~ '^\d+(\.\d+)?(, \d+(\.\d+)?)?$'),
  duration_seconds text check (duration_seconds ~ '^(\d+(\.\d+)?|Unlimited)$'),
  primary key (rig_id, tier)
);

-- Brings a rig_tiers table made by an earlier run of this file up to date.
-- range_m is not null with no default, so adding it only works while the table is empty.
alter table public.rig_tiers
  drop column if exists trigger_range_m,
  drop column if exists install_time_s,
  drop constraint if exists rig_tiers_cooldown_seconds_check,
  drop constraint if exists rig_tiers_range_m_check,
  drop constraint if exists rig_tiers_duration_seconds_check;
alter table public.rig_tiers add column if not exists range_m text not null;
alter table public.rig_tiers add column if not exists duration_seconds text;
alter table public.rig_tiers
  alter column cooldown_seconds type text,
  alter column range_m type text,
  add constraint rig_tiers_cooldown_seconds_check check (cooldown_seconds ~ '^\d+(\.\d+)?(, \d+(\.\d+)?)?$'),
  add constraint rig_tiers_range_m_check check (range_m ~ '^\d+(\.\d+)?(, \d+(\.\d+)?)?$'),
  add constraint rig_tiers_duration_seconds_check check (duration_seconds ~ '^(\d+(\.\d+)?|Unlimited)$');

create table if not exists public.amps (
  id                  text primary key check (id ~ '^[a-z0-9-]+$'),
  name                text not null unique,
  category            text not null,
  unlock_level        smallint not null check (unlock_level >= 0),
  has_invasion_effect boolean not null,  -- does it have an effect in the Invasion game mode?
  effect_type         text not null
);

-- Brings an amps table made by an earlier run of this file up to date.
-- The new column is not null with no default, so adding it only works while the table is empty.
alter table public.amps drop column if exists cost;
alter table public.amps add column if not exists has_invasion_effect boolean not null;


-- =====================================================================
-- New-user trigger
-- When someone signs up, copy the username they chose (sent by the app as
-- user metadata) into a new profiles row. security definer lets it insert
-- past RLS; search_path = '' stops it from resolving names it shouldn't.
-- =====================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =====================================================================
-- Streak trigger
-- After a solved result is saved, update the player's streaks in profiles.
-- security definer, because players have no update policy on profiles.
--
-- current_streak  days in a row with at least one solved puzzle (any mode).
--                 Same day again → unchanged; the day after last_solved_date → +1;
--                 later than that → back to 1.
-- longest_streak  the highest current_streak ever reached.
-- perfect_streak  days in a row with all four modes solved, counted the same way.
-- A result for a day before last_solved_date (e.g. yesterday's puzzle saved
-- just after midnight, after today's) doesn't change the streaks.
-- The app shows a streak as 0 when its last date is older than yesterday.
-- =====================================================================

create or replace function public.update_streaks()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p            public.profiles%rowtype;
  modes_solved integer;
begin
  -- Lock the row, so two results saved at the same moment can't both read the old streak.
  select * into p from public.profiles where id = new.user_id for update;
  if not found then
    return new;
  end if;

  if p.last_solved_date is null or new.puzzle_date > p.last_solved_date then
    p.current_streak := case when new.puzzle_date = p.last_solved_date + 1 then p.current_streak + 1 else 1 end;
    p.longest_streak := greatest(p.longest_streak, p.current_streak);
    p.last_solved_date := new.puzzle_date;
  end if;

  select count(distinct mode) into modes_solved
  from public.game_results
  where user_id = new.user_id and puzzle_date = new.puzzle_date and solved;

  if modes_solved = 4 and (p.last_perfect_date is null or new.puzzle_date > p.last_perfect_date) then
    p.perfect_streak := case when new.puzzle_date = p.last_perfect_date + 1 then p.perfect_streak + 1 else 1 end;
    p.last_perfect_date := new.puzzle_date;
  end if;

  update public.profiles set
    current_streak    = p.current_streak,
    longest_streak    = p.longest_streak,
    last_solved_date  = p.last_solved_date,
    perfect_streak    = p.perfect_streak,
    last_perfect_date = p.last_perfect_date
  where id = new.user_id;

  return new;
end;
$$;

drop trigger if exists on_game_result_saved on public.game_results;
create trigger on_game_result_saved
  after insert on public.game_results
  for each row
  when (new.solved)
  execute function public.update_streaks();


-- =====================================================================
-- Admin check
-- =====================================================================

-- Whether the logged-in user is an admin. The admin policies below call it.
-- security definer lets it read profiles past RLS: a policy on profiles that
-- read profiles itself would loop forever.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;


-- =====================================================================
-- Row-level security
-- With RLS on and no matching policy, a query returns nothing (select)
-- or is refused (insert/update/delete).
-- =====================================================================

alter table public.profiles     enable row level security;
alter table public.game_results enable row level security;
alter table public.characters   enable row level security;
alter table public.maps         enable row level security;
alter table public.rigs         enable row level security;
alter table public.rig_tiers    enable row level security;
alter table public.amps         enable row level security;

-- profiles: you can read only your own row. There is no insert/update policy,
-- so nobody can change their own role or streaks from the browser.
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Admins can read every profile (for /admin), but still can't change any:
-- there is no update policy for admins either.
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles
  for select to authenticated
  using ((select public.is_admin()));

-- game_results: you can read and add only your own rows, and only for the
-- current Skopje day (or yesterday, so a win right at midnight still saves).
-- There is no update/delete policy, so a saved result can't be changed.
drop policy if exists "Users read own results" on public.game_results;
create policy "Users read own results" on public.game_results
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Admins can read every result (for /admin/users/:id), but not add or change any.
drop policy if exists "Admins read all results" on public.game_results;
create policy "Admins read all results" on public.game_results
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Users add own results" on public.game_results;
create policy "Users add own results" on public.game_results
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and puzzle_date between (now() at time zone 'Europe/Skopje')::date - 1
                        and (now() at time zone 'Europe/Skopje')::date
  );

-- Dataset tables: anyone, logged in or not, can read. Only the SQL editor can write.
drop policy if exists "Anyone reads characters" on public.characters;
create policy "Anyone reads characters" on public.characters
  for select to anon, authenticated using (true);

drop policy if exists "Anyone reads maps" on public.maps;
create policy "Anyone reads maps" on public.maps
  for select to anon, authenticated using (true);

drop policy if exists "Anyone reads rigs" on public.rigs;
create policy "Anyone reads rigs" on public.rigs
  for select to anon, authenticated using (true);

drop policy if exists "Anyone reads rig tiers" on public.rig_tiers;
create policy "Anyone reads rig tiers" on public.rig_tiers
  for select to anon, authenticated using (true);

drop policy if exists "Anyone reads amps" on public.amps;
create policy "Anyone reads amps" on public.amps
  for select to anon, authenticated using (true);

-- When each dataset row was added (Skopje date). An item only joins the daily
-- answer pool in the first cycle that starts after this date, so adding items
-- never changes a past day's answer. Never set this by hand, and never delete rows.
-- Existing rows get 2026-12-13, the day before launch, so they're in the first cycle.
alter table public.characters add column if not exists added_on date not null default '2026-12-13';
alter table public.maps       add column if not exists added_on date not null default '2026-12-13';
alter table public.rig_tiers  add column if not exists added_on date not null default '2026-12-13';
alter table public.amps       add column if not exists added_on date not null default '2026-12-13';

-- From now on, new rows get the day they were added.
alter table public.characters alter column added_on set default ((now() at time zone 'Europe/Skopje')::date);
alter table public.maps       alter column added_on set default ((now() at time zone 'Europe/Skopje')::date);
alter table public.rig_tiers  alter column added_on set default ((now() at time zone 'Europe/Skopje')::date);
alter table public.amps       alter column added_on set default ((now() at time zone 'Europe/Skopje')::date);


-- =====================================================================
-- Endless mode stats (added 2026-12-20)
-- One row per player and mode: rounds solved, guesses used on them, and the
-- streak of rounds solved in a row. Players can't write this table: the app
-- calls record_endless_round(), which works the numbers out on the server.
-- Endless rounds never touch game_results or the daily streaks in profiles.
-- =====================================================================

create table if not exists public.endless_stats (
  user_id        uuid    not null references public.profiles (id) on delete cascade,
  mode           text    not null check (mode in ('character', 'map', 'rig', 'amp')),
  rounds_solved  integer not null default 0 check (rounds_solved >= 0),
  total_guesses  integer not null default 0 check (total_guesses >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak    integer not null default 0 check (best_streak >= current_streak),
  updated_at     timestamptz not null default now(),
  primary key (user_id, mode)
);

-- Records one finished Endless round for the logged-in player and returns
-- their new row for that mode. p_solved false means they gave up (or left a
-- round after guessing): the current streak goes back to 0, the best stays.
create or replace function public.record_endless_round(p_mode text, p_guesses integer, p_solved boolean)
returns public.endless_stats
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid    uuid := (select auth.uid());
  result public.endless_stats;
begin
  if uid is null then
    raise exception 'Log in to save Endless rounds';
  end if;
  if p_mode is null or p_mode not in ('character', 'map', 'rig', 'amp') then
    raise exception 'Unknown mode: %', p_mode;
  end if;
  if p_solved and (p_guesses is null or p_guesses < 1 or p_guesses > 1000) then
    raise exception 'A solved round needs between 1 and 1000 guesses';
  end if;

  insert into public.endless_stats (user_id, mode) values (uid, p_mode)
  on conflict (user_id, mode) do nothing;

  update public.endless_stats s set
    rounds_solved  = s.rounds_solved + case when p_solved then 1 else 0 end,
    total_guesses  = s.total_guesses + case when p_solved then p_guesses else 0 end,
    current_streak = case when p_solved then s.current_streak + 1 else 0 end,
    best_streak    = greatest(s.best_streak, case when p_solved then s.current_streak + 1 else 0 end),
    updated_at     = now()
  where s.user_id = uid and s.mode = p_mode
  returning * into result;

  return result;
end;
$$;

revoke execute on function public.record_endless_round(text, integer, boolean) from public, anon;
grant execute on function public.record_endless_round(text, integer, boolean) to authenticated;

alter table public.endless_stats enable row level security;

-- You can read only your own Endless stats; admins can read everyone's.
-- There is no insert/update policy: only record_endless_round() writes.
drop policy if exists "Users read own endless stats" on public.endless_stats;
create policy "Users read own endless stats" on public.endless_stats
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Admins read all endless stats" on public.endless_stats;
create policy "Admins read all endless stats" on public.endless_stats
  for select to authenticated
  using ((select public.is_admin()));


-- =====================================================================
-- Friends (added 2026-12-21)
-- Adding a friend is one-way, like following: once you add someone, you can
-- see their profile, daily results and Endless stats. They don't have to add
-- you back, and adding them doesn't let them see yours.
-- =====================================================================

create table if not exists public.friends (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  friend_id  uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.friends enable row level security;

-- You can see, add and remove only your own friends.
drop policy if exists "Users read own friends" on public.friends;
create policy "Users read own friends" on public.friends
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add own friends" on public.friends;
create policy "Users add own friends" on public.friends
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove own friends" on public.friends;
create policy "Users remove own friends" on public.friends
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Whether the logged-in user has added `target` as a friend. The policies
-- below call it. security definer so it reads friends without going through RLS.
create or replace function public.is_friend(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.friends
    where user_id = (select auth.uid()) and friend_id = target
  );
$$;

-- Your friends' profiles, daily results and Endless stats can be read, never changed.
drop policy if exists "Users read friends' profiles" on public.profiles;
create policy "Users read friends' profiles" on public.profiles
  for select to authenticated
  using ((select public.is_friend(id)));

drop policy if exists "Users read friends' results" on public.game_results;
create policy "Users read friends' results" on public.game_results
  for select to authenticated
  using ((select public.is_friend(user_id)));

drop policy if exists "Users read friends' endless stats" on public.endless_stats;
create policy "Users read friends' endless stats" on public.endless_stats
  for select to authenticated
  using ((select public.is_friend(user_id)));

-- Finds players by username (part of it, ignoring case), for the search box
-- in the header. Returns only id and username, so profiles stay private to
-- everyone else. Needs at least 2 characters; leaves you out; at most 10 names.
create or replace function public.search_users(p_query text)
returns table (id uuid, username text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := btrim(coalesce(p_query, ''));
begin
  if (select auth.uid()) is null then
    raise exception 'Log in to search for players';
  end if;
  if length(q) < 2 then
    return;
  end if;
  -- % and _ match anything in LIKE; usernames contain _, so escape them.
  q := replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_');
  return query
    select p.id, p.username
    from public.profiles p
    where p.username ilike '%' || q || '%'
      and p.id <> (select auth.uid())
    order by length(p.username), p.username
    limit 10;
end;
$$;

revoke execute on function public.search_users(text) from public, anon;
grant execute on function public.search_users(text) to authenticated;
