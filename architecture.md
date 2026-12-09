# Architecture: running-plan app for GGZ Hezenberg (a rebuild of "Start met hardlopen"'s core features)

Reads `replica/recon.md` and `replica/features.csv`. This plan departs from the skill's usual
default stack (Next.js + Postgres + Supabase Auth + Stripe) on purpose: the recon's hard
constraint is **no personal data, no backend database, everything encrypted on the client's own
phone**. Multiple clients will use the app, but there is no account system at all — one install,
one anonymous client, one encrypted local database.

**2026-12-08 correction:** the original's "connect your Strava account and upload a run" feature
is dropped entirely — not just deferred. The user clarified they want Strava's *functionality*
(route map, detailed pace/elevation stats, personal records, sharing a finished run), not a live
link to the real external Strava service. A real Strava link would mean OAuth tokens, a
client_secret relay, Strava's full API-review process, and a client's run data leaving the device
for a third party's servers — all of which cut directly against the hard "no backend, nothing
leaves the device" constraint above. Building the equivalent functionality ourselves, fully local,
is both the better fit and the simpler build. This removes the stateless relay, the Strava OAuth
routes, the deauthorization webhook, and the `strava_upload_status`/`strava_activity_id` columns
from everything below — see `replica/schema.sql`'s updated header for the replacement.

## Stack

| layer | choice | why |
| --- | --- | --- |
| app | Expo (React Native) + TypeScript, custom dev client (not Expo Go) | cross-platform per recon; a dev client is required anyway for the native encrypted-SQLite and background-location modules below |
| local database | SQLite via **op-sqlite** with SQLCipher encryption, one `.db` file per install | transparent AES-256 encryption at rest; swap: WatermelonDB+SQLCipher only if offline multi-device sync is ever wanted (it isn't — see Privacy constraint) |
| ORM | Drizzle ORM (SQLite dialect) | typed schema and migrations against the local file; no reason to hand-write SQL for a schema this small |
| secrets | expo-secure-store (iOS Keychain / Android Keystore) | holds the SQLCipher key *outside* the database file itself — losing the .db file alone (e.g. a phone backup) is not enough to read it |
| "auth" | **none** | hard requirement: no accounts, no login, no name tied to a client — see recon's Privacy constraint |
| payments | **none** | the original's paywall is dropped entirely; the clone ships fully unlocked (features.csv: Ads/IAP = skip) |
| content | static `plan.json` bundled with the app (levels, weeks, trainings, steps) | this is the clone's own authored training content, not user data — it doesn't belong in a per-client database, and shipping it as a bundled asset means plan edits go out as a normal app update |
| background work | expo-location (background mode) + expo-task-manager for GPS; expo-av/expo-speech for voice cues; a persistent foreground-service notification on Android (OS requirement for background location) | replaces the original's "keep running with screen off" — the hardest technical risk in features.csv |
| local notifications | expo-notifications, scheduled on-device only | optional training reminders (S09 "Meldingen"); never a push server, nothing to deliver from outside the device |
| files | expo-file-system + expo-sharing | writes/reads the client-triggered encrypted export/import backup file (replaces the original's account-based cloud sync); also hands a finished run's share image or GPX file to the OS share sheet — the replacement for "upload to Strava" |
| maps | `react-native-webview` running a bundled Leaflet map (not react-native-maps) | no Google Maps API key/billing needed; renders the route polyline, the "how far could you get" reach-estimate circle, and the personal-records view — the local replacement for Strava's activity map. Leaflet's own JS/CSS are inlined into the app at build time (offline-first: the library loads with zero network); only the raster tile images still come from OpenStreetMap's servers over the network, same tile-image dependency any map has, and Leaflet degrades gracefully (grey squares, route still drawn) when offline |
| hosting (app) | TestFlight (iOS) / Google Play **internal testing track** (Android), distributed to GGZ Hezenberg's own clients/devices | this is an internal clinical-context tool, not a public consumer app — do not ship it to the public stores |
| hosting (anything else) | **none** | there is no server-side component left in this architecture at all, now that the Strava relay is gone |

Rows intentionally left as "none": email, jobs (server-side), traditional database, multi-tenant auth, any server at all. There is nothing server-side to run a cron against, and nothing to host beyond the app itself.

## Schema

Tables: 6 (`sessions`, `route_points`, `session_steps`, `custom_workouts`, `custom_workout_steps`, `settings`) — all local, all inside one encrypted SQLite file. `session_steps` is new in this round: it records the actual run/walk intervals *as performed* during a session (not just the plan's intended steps), which is what makes per-interval pace and personal records possible without Strava. No `users`/`accounts`/`strava_link` table exists or ever will: see `replica/schema.sql` for the full rationale.

Access rules: there is no row-level security because there are no rows belonging to different people in the same database — each device holds exactly one client's data, protected by (a) normal OS app-sandboxing, (b) the SQLCipher encryption key, which itself only exists in that device's Keychain/Keystore. This is the local equivalent of "one authorisation check per query": the check is "is this the right device," enforced by hardware-backed key storage rather than a WHERE clause.

```sql
-- see replica/schema.sql (full file, with rationale comments)
```

## API

There is no internal CRUD API, and — since the 2026-12-08 correction dropped the real Strava
link — **no external API either**. The app makes zero network calls in normal operation. The UI
layer calls the local database directly through Drizzle; "sharing" a finished run means handing a
locally-generated image or GPX file to the OS share sheet (`expo-sharing`), which is not a network
call the app itself makes — what the client does with the share sheet afterward (AirDrop it,
attach it to a WhatsApp message, manually upload it to whatever service they personally use) is
entirely their own choice and outside this app.

Jobs: none server-side. On-device background work only (GPS tracking task, audio cue scheduler, optional local reminder) — see Stack.

## The parts that bite

- **Time zones:** `started_at`/`ended_at` stored as UTC ISO8601 in SQLite; the UI converts to the device's local zone for display. No server schedule exists to be affected by DST.
- **Races:** low risk by construction (one writer: the app itself, to its own file) — but a session recording in progress needs WAL mode (set in schema.sql) plus incremental writes of `route_points` *and* `session_steps` as the run happens, not just one write at the end, so an app kill mid-run loses at most a few seconds of track, not the whole session or its per-interval splits.
- **Personal-record computation:** "fastest 5 km" etc. needs a consistent definition (fastest *continuous* 5 km within a session vs. fastest session that happens to cover ≥5 km) — pick one, document it next to the query, and don't silently change it later or old records become incomparable to new ones.
- **Search:** not needed yet — history (S06) is a simple date-sorted list.
- **Realtime / offline:** offline-first, deliberately. Every feature that matters — plan, timer, voice/beep cues, GPS logging, history, personal records, the reach-estimate circle — works with zero connectivity, because they're all pure local computation over the local database. The one partial exception is the *basemap imagery* under the route/circle (OpenStreetMap tile images): without a connection those tiles just don't load and the map area shows plain grey squares, but the route line, circle and every number on screen still render correctly — nothing about the app's core function depends on a network connection existing.
- **Email deliverability:** not applicable — the app sends no email.
- **Multi-tenancy:** explicitly not applicable. There is no shared backend to be multi-tenant in; "tenancy" is just "one phone."
- **AVG/GDPR-style deletion:** trivial by construction — "delete my data" wipes the local encrypted `.db` file and the SecureStore entries; nothing exists anywhere else to delete, and (now that Strava is gone) no external authorization to separately revoke either.

## Build order

1. **Vertical slice** (proves the two hardest risks — background timer/audio reliability and local encrypted storage — before anything else): a single bundled Level 1 training, S03 → a bare-bones timer screen (voice/beep cues, no GPS yet, distance stubbed) → write one row to `sessions` → a minimal S05 showing duration only.
   Screens: S03, S04 (minimal), S05 (minimal). Tables: `sessions`, `settings`. No GPS yet.

2. **Must-haves**, by area (from `features.csv`):
   - *plan:* full levels/weeks content and progress marking (S01/S02), complete training detail (S03)
   - *workout:* real run/walk timer, pause/resume, 5-minute warm-up/cool-down, reliable background operation with the screen off
   - *tracking:* real GPS route capture into `route_points` and `session_steps`, distance/speed/pace, map view (S04/S05)
   - *history:* per-session statistics (S05), freestyle workout unlocked (S08)
   - *settings:* full S09 screen, local encrypted export/import backup, a working "delete my data" action
   - *own Strava-like functionality:* route map on S05, per-interval pace/elevation stats, personal records computed from session history, share/export a finished run (image or GPX) via the OS share sheet — no account, no network call, see the 2026-12-08 correction at the top of this file
   Screens: S01, S02, S03, S04, S05, S08, S09. Tables: all six.

3. **Should-haves:** progress-icon polish, built-in pedometer, calorie counter (flag: even opt-in, a weight input is a health-adjacent figure — keep it clearly optional per the Privacy constraint's spirit), full session history with charts (S06), custom workouts (S07).
   Screens: S06, S07. Tables: `custom_workouts`, `custom_workout_steps`.

4. **Could-haves:** haptic cues, dark mode/larger text, health-platform sync (Apple Health / Google Fit / Health Connect — note: this is itself another privacy-sensitive integration and deserves its own explicit scoping decision later, not a default "yes").

5. **Fixes from `/replica-entrepreneur`:** not yet run — do that once there's a working build to compare against real user feedback on the original.

## Summary

Stack in one line: Expo/React Native app with an on-device SQLCipher-encrypted SQLite database and **no backend at all** — not even the one stateless relay this plan used to need, now that the real Strava link is dropped in favour of building the equivalent functionality (route map, stats, personal records, share/export) locally. Tables: 6. Routes: 0. Riskiest two parts: (1) reliable GPS + audio cues with the screen off and the OS trying to kill the background task, (2) getting `session_steps` recorded accurately enough, live, that per-interval pace and personal records are trustworthy rather than approximate. Next step: `/replica-design` (already run; see `replica/design/`).
