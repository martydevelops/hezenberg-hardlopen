# Recon map: Start met hardlopen / Start Running. Zero to 5K (Android, by AxiomRun)

Scope: the whole app (plan, workout player, tracking, statistics, custom workouts, settings), plus the app's own local equivalent of what Strava would have offered (route map, detailed stats, personal records, share/export). No community features.
For: GGZ Hezenberg (a Dutch mental-health care organisation), used by its clients — not personal use, not a single person. Corrected twice on 2026-12-08: first, an earlier "single-player, one account" reading was wrong (superseded below); second, a real OAuth link to the external Strava service was dropped in favour of local-only Strava-*like* functionality — see "Out of scope" and `replica/architecture.md`'s correction note. Every "Strava connect/upload/OAuth" reference below this line describes what was planned and then explicitly removed; it is kept for the history, not as current scope.
Hard constraint, stated by the user: no personal data. The app must not collect or store anything that identifies a client — no accounts, no names, no login tied to a real person, no central database row per client. Design for this from the data model up, not as an afterthought (see Privacy constraint and Out of scope).
Platform of the clone: cross-platform mobile (Android and iOS).
Date: 2026-12-08

## How this recon was made

Public sources, the store listings and one screenshot from the user's own phone. The APK was NOT used for this map: this skill does not decompile or read an app's binary. Before this skill was invoked, the APK's training-plan data was read for a separate request (an overview PDF). None of it is used here. The clone gets its own plan (see Out of scope).

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Apple App Store listing | https://apps.apple.com/jo/app/id1254954672 | feature list, 4 levels, goals, in-app purchase, privacy labels |
| 2 | Google Play listing | https://play.google.com/store/apps/details?id=com.axiommobile.running | features, ads, data safety, 4.8 stars about 31K reviews |
| 3 | APKMirror release notes (4.28) | https://www.apkmirror.com/apk/axiommobile/start-running-couch-to-5k/start-running-couch-to-5k-4-28-release/start-running-for-beginners-4-28-android-apk-download | "turn off data sync", "delete your account" |
| 4 | User's own screenshot | replica/screens/S03-training-detail-level1-w1d3.png | training detail, level 1 |
| 5 | Strava API: getting started | https://developers.strava.com/docs/getting-started/ | OAuth, 6 hour tokens, rate limits, single-player mode |
| 6 | Strava API: uploads | https://developers.strava.com/docs/uploads/ | POST /uploads, FIT/TCX/GPX, status polling |
| 7 | Strava API agreement | https://www.strava.com/legal/api | no replicating Strava, other athletes' data, brand rules |
| 8 | User's own phone, driven live via a screen-reading connector (screenshots + UI dump, no code/binary read) | replica/screens/*.png | confirmed S01/S02 (merged), S03, S06, S07, S08 (card), S09, S10, bottom tab bar, paywall copy and prices |

Not yet read: the app's own help pages and walkthrough videos (none found).

## Core loop

Pick today's training from a 16-week beginner plan, run it with voice and beep cues that tell you when to run and walk, and see the result (time, distance, route) afterwards.

## Screens

S01/S02/S03/S06/S07/S09/S10 are seen (screenshots + UI dump); S08 is seen as a card only, not opened (it is locked). S04/S05/S11 remain inferred.

| ID | screen | route / how to reach | purpose | key components | states seen | confidence |
| --- | --- | --- | --- | --- | --- | --- |
| S01/S02 | Trainingen (levels + weeks, one screen) | app start, first bottom tab (running-figure icon) | choose a level, see its goal and progress | app bar ("Start met hardlopen" / "Trainingen", share + settings icons), 5-icon bottom tab bar, stacked level cards (hero photo, "NIVEAU n", "4 weken", "3 dagen per week", "Doel: n minuten hardlopen", progress-icon strip), lock check-mark on a finished level, "FREESTYLE" card, bottom "Activeren" bar with lock icon for anything beyond level 1 | seen | high |
| S03 | Training detail | tap a training/level card | see routine, start | header with level and goal, 12 progress icons, START TRAINING, total time and run time, routine list (5 min walk / n min run / 5 min walk) | seen (not started) | high |
| S04 | Active workout | START TRAINING | run/walk timer with voice and beeps, GPS | timer, current step, map, pause | not seen | medium (voice, GPS in listings) |
| S05 | Workout result | end of training | stats: distance, speed, pace, calories, steps, route | stats, GPS route | not seen | medium |
| S06 | Statistieken (history) | 3rd bottom tab (list icon) | past sessions and lifetime totals | top totals row (total time, total km, total calories/steps), per-session rows (day-letter avatar, date, duration, distance, calories, pace/time) | seen | high |
| S07 | Aangepast (custom workouts) | 2nd bottom tab (wrench icon) | speed/endurance workouts, build your own | "Snelheid en uithoudingsvermogen" card (unlocked), "Creëer workout" card (locked, puzzle-piece/padlock art) | seen | high |
| S08 | Freestyle workout | card at the bottom of S01/S02's scroll | track a run without a plan | locked behind the same "Activeren" gate as levels 2 to 4 | seen (card only, not opened) | medium-high |
| S09 | Instellingen (settings) | gear icon in S01/S02's app bar | account, sync, notifications, subscription, language, legal | list rows: "Ik", "Algemene instellingen", "Cloud", "Schema", "Meldingen", "Abonnementen", "Taal", "Privacybeleid"; header shows a build id ("26.11.23.google") | seen | high |
| S10 | Activeren (paywall) | tap any locked level/tab, or Abonnementen in settings | sell the subscription | bullet list ("Aangepaste workouts", "Totaalstatistieken", "Onbeperkte toegang tot app-content", an unchecked "Maak een back-up van uw parcours op de app-server"), 3 price cards (Maandelijks 7-day trial then EUR 1,99/maand; Halfjaarlijks 7-day trial then EUR 9,99/6 maanden, pre-selected; Levenslang EUR 19,99 eenmalig), legal footer about auto-renewal, pill CTA "Gratis proefperiode starten" | seen | high |
| S11 | Voortgang (progress charts) | 4th bottom tab (trend-arrow icon) | duration and distance over time | two charts, both blurred/locked: "Duur (minuten)" with legend "Totaal" / "Zonder te stoppen", and "Afstand (km)"; same "Activeren" gate | seen (locked state) | high |
| S12 | Apps (cross-promo) | 5th bottom tab (play icon) | ads for the vendor's other fitness apps | scrolling list of "AD"-tagged app cards (icon, name, one-line pitch) | seen | high |
| S13 | ~~Strava connect~~ — dropped 2026-12-08, see Out of scope. The screen slot is repurposed instead for the activity map + personal-records view that replaces it (own route map, pace/elevation splits, personal bests, share/export) | reachable from S05 ("Bekijk route en records") | show the route and the stats Strava would have, locally | map, interval pace list, personal-record badges, share button | none | new, not in the original, local-only |

## Flows

```
F01 Do today's training
    S01/S02 -> S03 -> S04 -> S05
    happy path clicks: about 3 (level card, training/day, START)
    edge: GPS signal lost, screen off, incoming call, app killed mid-run, headphones unplugged

F02 Free run without a plan
    S08 -> S04 -> S05
    edge: same as F01; S08 is locked until Activeren (S10)

F03 Build a custom workout
    S07 -> S03-like detail -> S04 -> S05
    edge: "Creëer workout" is locked until Activeren (S10); the unlocked "Snelheid en uithoudingsvermogen" preset is free

F04 Review past runs
    S06 -> S05 (tap a row)
    S11 (Voortgang charts) is locked until Activeren (S10)

F05 Back up or restore data (reworked, no account)
    S09 -> export a local file (encrypted) -> client stores it themselves -> import on a new device
    not the original's sign-in + cloud sync (see Privacy constraint)

F06 Review and share a run (reworked 2026-12-08 — was "send to Strava via OAuth", now fully local)
    S05 -> S13 (route map, per-interval pace, elevation, personal-record badges if any were set) -> optional share/export (image or GPX file) via the OS share sheet
    edge: no GPS fix for part of the run (map shows a gap, not an error), first-ever session (no personal records yet to compare against)

F07 Upgrade (not built)
    the original's paywall (S10) and Abonnementen setting are dropped entirely — the clone ships fully unlocked, see Out of scope
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Primary pill button (START TRAINING / "Gratis proefperiode starten") | filled blue | default, pressed, disabled | S03, S10 |
| App bar with title and subtitle | back, overflow menu, share + settings icons | default | all |
| Bottom tab bar (5 icons: running figure, wrench, list, trend-arrow, play) (confirmed) | icon only, no labels | selected (underline), locked destination still opens (shows blurred content + Activeren) | S01/S02, S06, S07, S09(not shown here), S11, S12 |
| Hero image with goal text and progress icons | per level | current (running-figure markers), done (checkmark), locked (lock icon) | S01/S02, S03 |
| Step row (icon plus "n minuten") | run, walk | upcoming, current, done | S03, S04 |
| Summary line (stopwatch plus total, runner plus run time) | none | default | S03 |
| Bottom "Activeren" bar (confirmed) | lock icon + "Activeren" label, full width | shown whenever the current screen/section is gated | S01/S02 (below level 1), S07 ("Creëer workout" card), S11 (whole screen) |
| Stats card / totals row (confirmed) | distance, pace, speed, calories, steps | filled, empty | S05, S06 |
| Session row (confirmed) | day-letter avatar circle, date, duration+distance, calories+pace | default | S06 |
| Blurred locked chart (confirmed) | duration chart, distance chart | blurred with centered lock + "Activeren" | S11 |
| Map view | route | loading, no GPS | S04, S05 |
| Settings list row (confirmed) | icon + label, no value shown | default | S09 |
| Price card (confirmed) | radio-style selection circle, trial note, price/period | unselected, selected (pre-selected = Halfjaarlijks) | S10 |
| "AD" badge cross-promo card (confirmed) | icon, title, one-line pitch | default | S12 |

## Inferred data model

```
Level          id, goal_run_minutes, weeks
               evidence: store listings (20, 30, 40, 60 minutes, 4 weeks each), S03
               confidence: high

Training       id, level_id, week, day (1 to 3), steps[]
               evidence: S03 (routine list, progress icons), store text (3 per week)
               confidence: high

Step           kind (run | walk), minutes
               evidence: S03 (run and walk steps, 5 minute walk at start and end)
               confidence: high

Session        id (random, not tied to any client identity), training_id (nullable), started_at, ended_at,
               distance_m, steps, calories, avg_speed, route (list of points with time),
               session_steps[] (the run/walk intervals as actually performed, for per-interval pace
               and personal records — added 2026-12-08 to support the local Strava-like functionality)
               stored on-device only; nothing server-side links a Session to a person; no
               "uploaded_to_strava" field — that upload no longer exists, see Out of scope
               evidence: store features (statistics, GPS route, pedometer, calorie counter)
               confidence: medium

CustomWorkout  id, name, steps[]
               stored on-device only
               evidence: store features
               confidence: medium

Settings       beep_volume, voice_on, language, notification_prefs
               local device settings only; no cloud_sync_on (see Privacy constraint — no account-based cloud sync)
               evidence: S09 rows ("Algemene instellingen", "Schema", "Meldingen", "Taal"), release notes, store text
               confidence: high (section names confirmed; exact fields inside each not opened)

~~StravaLink~~  dropped 2026-12-08 along with the OAuth connect feature itself — see Out of scope.
               No tokens, no account, no entity: there is nothing here to store or secure.
```

Relationships: Level 1-n Training; Training 1-n Step; Training 1-n Session; Session 0..1 Training (freestyle has none); CustomWorkout 1-n Step.
Deliberately dropped from the original: Account and Subscription. Nothing in this clone identifies, logs in, or authenticates a client — see Privacy constraint.

## Privacy constraint (hard requirement, not a nice-to-have)

The user was explicit: built for GGZ Hezenberg's clients, and the app must hold no personal data. This changes the architecture, not just a settings screen:

- No accounts, no login, no names, no client IDs, no "Ik" profile screen from the original. Each install is anonymous and self-contained.
- Confirmed by the user: no backend at all. Everything lives on the client's own phone, encrypted at rest (e.g. SQLCipher or the platform's encrypted-storage APIs — concrete choice is a `/replica-architect` decision). There is no server, no central database, nothing to breach remotely: the only copy of a client's data is the encrypted store on their own device.
- Training history, custom workouts and settings: local encrypted database only. Nothing leaves the device unless the client explicitly exports or shares a file themselves.
- "Cloud" backup from the original is dropped outright, not replaced by the clone's own cloud: if a client wants a backup, it is an encrypted file they export and keep themselves (e.g. to their own Google Drive/Files app), never something the app or GGZ Hezenberg can read.
- Corrected 2026-12-08: a real Strava account link (OAuth, token relay, upload API) is dropped entirely — not just deferred. It would mean a client's run data leaving the device for a third party's servers, which cuts against "no personal data leaves the device" by definition, however careful the token handling. What the client actually wanted was Strava's *functionality* — route map, pace/elevation stats, personal records, sharing a run — not a live account link. See F06 and Out of scope below.
- GPS routes and session stats are themselves sensitive (location + exercise patterns of people in mental-health care) even fully on-device and unnamed — local encryption plus zero network sync of any kind (not even an occasional upload — there is no network call left in the app at all) is the mitigation; there is no backend left to aggregate anything across clients, by construction.
- This likely still needs a short privacy/DPIA-style check with GGZ Hezenberg's own privacy officer before rollout to real clients — a clone built by one developer is not itself a compliance sign-off, even with no backend and local encryption.

## Feature matrix

See `features.csv`. Updated 2026-12-08 (second correction): every Strava-account feature (connect, upload, webhook, rate limits, "Powered by Strava" compliance) moved to `skip` — that whole feature area is dropped, not built. New `must`/`should` rows added instead for the local replacement: route map, per-interval pace/elevation stats, personal records, share/export a run.

## Out of scope (cannot or should not be cloned)

- The app's own training plan, voice recordings, images and name. The clone needs its own plan (the user can use the Nationale-Nederlanden schedule from this conversation, or any free walk/run schedule) and its own voice cues, icons and name.
- Ads (confirmed: a dedicated "Apps" tab of cross-promoted fitness apps, S12) and the in-app purchase/subscription paywall (confirmed: S10, 3 tiers with 7-day trials) that gates levels 2-4, Freestyle, "Creëer workout" and the Voortgang charts: no reason to build any of this for personal use — build the clone fully unlocked instead.
- Cloud accounts and the original's backend: dropped entirely. Local encrypted storage plus a client-held export file replaces it — see Privacy constraint.
- **Strava account integration, dropped entirely (corrected a second time on 2026-12-08).** The earlier version of this recon planned a real OAuth link (register a Strava API application, full review since multiple real clients would each authenticate, a stateless relay for the client_secret, a deauthorization webhook, "Powered by Strava" brand compliance). The user clarified they want none of that connection to the external service — only the *functionality* Strava would have given a client: a route map, detailed pace/elevation stats, personal records, and a way to share or export a finished run. All of that is built locally instead (see F06, the `session_steps` addition to the data model, and `replica/architecture.md`'s correction note); there is no Strava account, no OAuth, no token, no network call related to Strava anywhere in this clone. A social feed between clients was explicitly asked about and declined by the user — it would require a shared backend between devices, which breaks the hard "no backend" constraint, so it stays out of scope regardless of what Strava itself offers.
- Health platform sync (Apple Health, Google Fit or Health Connect): optional, platform specific.

## Size

Screens 13 (7 confirmed live, 1 confirmed locked-card, 1 new; 2 still inferred: S04, S05), flows 6 (F07 dropped), entities 7 (Account, Subscription and StravaLink dropped). Hard parts: reliable background GPS tracking with the screen off on both platforms; audio and vibration cues that keep working in the background; local encrypted storage done right on both platforms (not just "add a password"); recording `session_steps` accurately enough, live, for per-interval pace and personal records to be trustworthy; GPX file generation for the share/export flow; keeping step timing exact when the app is paused or killed.
Size: M (a few weeks) for the full scope. S (a weekend or two) if you only do the plan player, voice cues and a GPX export.

## Still needed for full confidence

S04 (active workout) and S05 (workout result) were not captured live because they need an actual GPS run to reach — the phone-control connector can start one (tap START TRAINING) but a real multi-minute walk/run is needed to reach the result screen, and GPS may not work indoors. Open when ready to verify those two.
