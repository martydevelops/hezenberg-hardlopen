-- Local, on-device SQLite schema for the "Start met hardlopen"-style clone, built for GGZ Hezenberg.
-- Engine: SQLite with SQLCipher-style transparent encryption at rest (op-sqlite), one database
-- file per installed app, per device. There is no server-side database — see architecture.md.
--
-- Deliberately absent, by the Privacy constraint in replica/recon.md:
--   - no users / accounts / clients table of any kind
--   - no owner_id / user_id column anywhere (one device = one client, by construction)
--   - no row level security (N/A for SQLite; the equivalent protection is the OS keychain-held
--     encryption key plus normal app sandboxing — see architecture.md)
--
-- Also absent: Level / Training / Step tables. The training plan is the clone's own authored
-- content (not user data), bundled with the app as static JSON (plan.json) and versioned with
-- app releases, not stored in this database. sessions.training_ref below is a free-text pointer
-- into that static content, not a SQL foreign key.
--
-- Also absent: anything Strava. Corrected 2026-12-08: the real Strava account link (OAuth,
-- tokens, upload) was dropped entirely in favour of building the equivalent functionality
-- locally — route map, personal records, share/export. There was never a strava_link table (the
-- plan was always to keep tokens in SecureStore, not SQL), and now there is nothing to keep there
-- either: no token of any kind exists anywhere in this app. `session_steps` below is what the
-- local functionality needed instead.

pragma journal_mode = WAL;
pragma foreign_keys = on;

-- A single logged training/freestyle/custom-workout run, recorded on this device only.
create table sessions (
  id              text primary key,                 -- app-generated uuid (crypto.randomUUID())
  training_ref    text,                               -- e.g. "level1-week1-day3"; null for freestyle
  custom_workout_id text references custom_workouts(id) on delete set null,
  is_freestyle    integer not null default 0 check (is_freestyle in (0,1)),
  started_at      text not null,                      -- ISO8601 UTC
  ended_at        text,                                -- null while a session is in progress
  distance_m      real not null default 0,
  steps_count     integer,
  calories        real,                                -- null unless the client opted in to weight input
  avg_speed_mps   real,
  created_at      text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at      text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  constraint ended_after_started check (ended_at is null or ended_at >= started_at)
);
create index idx_sessions_started_at on sessions (started_at);
create index idx_sessions_custom_workout_id on sessions (custom_workout_id);

-- GPS track for a session, written incrementally while the run is in progress (not only at the
-- end) so a crash or OS kill mid-run loses at most the last few points, not the whole route.
create table route_points (
  id          integer primary key autoincrement,
  session_id  text not null references sessions(id) on delete cascade,
  seq         integer not null,
  lat         real not null,
  lng         real not null,
  elevation_m real,
  recorded_at text not null                          -- ISO8601 UTC
);
create unique index idx_route_points_session_seq on route_points (session_id, seq);

-- The run/walk intervals *as actually performed* during a session (distinct from the plan's
-- intended steps, which live in bundled plan.json) — added 2026-12-08 so per-interval pace and
-- personal records can be computed locally, replacing what the Strava upload would have given a
-- client. Written incrementally as each interval finishes, same crash-safety reasoning as
-- route_points.
create table session_steps (
  id          text primary key,                        -- app-generated uuid
  session_id  text not null references sessions(id) on delete cascade,
  seq         integer not null,
  kind        text not null check (kind in ('run','walk')),
  started_at  text not null,                            -- ISO8601 UTC
  ended_at    text,                                      -- null while this interval is in progress
  distance_m  real                                       -- distance covered during this interval only
);
create unique index idx_session_steps_session_seq on session_steps (session_id, seq);

-- Client-authored custom run/walk workouts (the clone's version of S07's "Creëer workout",
-- shipped unlocked since there is no paywall in this clone).
create table custom_workouts (
  id         text primary key,                        -- app-generated uuid
  name       text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

create table custom_workout_steps (
  id                text primary key,
  custom_workout_id text not null references custom_workouts(id) on delete cascade,
  seq               integer not null,
  kind              text not null check (kind in ('run','walk')),
  minutes           integer not null check (minutes > 0),
  unique (custom_workout_id, seq)
);
create index idx_custom_workout_steps_workout_id on custom_workout_steps (custom_workout_id);

-- Single-row settings table (id is always 1): beep volume, voice on/off, language, local
-- reminder preferences. No cloud_sync_on field: cloud sync with an account does not exist
-- in this clone (see Privacy constraint).
create table settings (
  id                 integer primary key check (id = 1),
  beep_volume        real not null default 0.8 check (beep_volume between 0 and 1),
  voice_on           integer not null default 1 check (voice_on in (0,1)),
  language           text not null default 'nl',
  reminders_enabled  integer not null default 0 check (reminders_enabled in (0,1)),
  reminder_time      text                               -- "HH:MM" local time, null if disabled
);
insert into settings (id) values (1);
