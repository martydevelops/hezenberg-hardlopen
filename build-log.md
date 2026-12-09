# Build log

One line per screen. "Harder than expected" is called out explicitly rather
than left for later to discover.

- **S01/S02 — Trainingen (levels+weeks)** — 2026-12-08 — done. Reads real
  session history to compute per-level progress dots. No paywall gate.
- **S03 — Training detail** — 2026-12-08 — done. Routine list, totals, start
  button wired to the real training plan content.
- **S04 — Active workout** — 2026-12-08 — partial. Foreground timer, spoken
  step cues (expo-speech) and foreground GPS tracking work. **Not done**:
  background operation (screen off / app backgrounded) — needs
  expo-task-manager + a foreground-service notification on Android and a
  background location mode on iOS, flagged in architecture.md as the riskiest
  part of the whole clone. Calories and step count are not computed (no
  pedometer wired up, and I didn't want to fake a number).
- **S05 — Workout result** — 2026-12-08 — done for the fields that exist
  (duration, distance, pace). Calories column shows "nog niet berekend"
  rather than a made-up figure.
- **S06 — Statistieken (history)** — 2026-12-08 — done. Reads real totals
  and session list from the database; correct empty state when there's
  nothing yet.
- **S07 — Aangepast (custom workouts)** — 2026-12-08 — stub only. The
  workout-builder UI (pick run/walk blocks, save, reuse) is real scope, not a
  afternoon add-on — next build round.
- **S08 — Freestyle** — not started. In the clone this is just "start a
  session with no training plan attached" — small once S04's background
  mode is solid; low priority until then.
- **S09 — Instellingen** — 2026-12-08 — partial. Voice on/off toggle is
  real and persists. "Schema", "Meldingen", "Back-up maken", "Privacybeleid"
  are stub rows (no-op). "Verwijder mijn gegevens" shows the confirmation
  dialog but the actual wipe (drop DB file, clear SecureStore, call Strava
  deauth if linked) is not implemented — this is the one row I'd want done
  before any real client touches the app, since a confirmation dialog that
  doesn't delete anything is worse than not having the row.
- **S10 — Paywall** — not built, by design (see recon.md "Out of scope").
- **S11 — Voortgang** — 2026-12-08 — stub. Shows real totals as text, no
  charts yet. Unlocked, unlike the original.
- **S12 — Apps (cross-promo)** — not built, by design — the tab itself is
  dropped.
- **S13 — Route en records (repurposed, was Strava connect)** — 2026-12-08,
  second pass — done. The real Strava account link was dropped entirely (see
  recon.md's second 2026-12-08 correction) in favour of local functionality:
  route map (Leaflet in a WebView, not react-native-maps — no Google Maps
  key), per-interval pace from the new `session_steps` table, personal
  records (fastest pace / longest distance / longest duration, all computed
  from local session history), and share/export as a GPX file via the OS
  share sheet. No account, no OAuth, no server anywhere in this flow.
- **Reach estimate ("hoever kun je komen")** — 2026-12-08, new, on S03 — done.
  A simple local circle (pace × time), explicitly not a true street-network
  isochrone — that would need either an online routing service (breaks "no
  network") or a heavy offline routing engine + map data bundle (big scope
  increase the user didn't ask for). Collapsed by default so it doesn't get
  in the way of starting a training.

## Harder than expected

- The original's "every level unlocked, no gating" requirement turned the
  Hero/LevelCard component simpler than the spec implied (no locked state to
  build at all) — the actual complexity moved to computing "which training is
  next" per level from session history, which the design phase hadn't
  modeled.
- Deciding what NOT to fake (calories, step count) took longer than writing
  the screens that need them. Shipping an empty state is more honest than a
  plausible-looking wrong number, especially for a care-org's clients.
- The Strava correction (see recon.md) landed after the relay/OAuth
  architecture was already designed and partly scaffolded. Reworking it was
  cheaper than it looked: once "local functionality instead of a real link"
  was the brief, most of the pieces (route capture, stats, a map) already
  existed from the vertical slice — the real new work was `session_steps`
  (needed for per-interval pace, which plain `route_points` can't give you)
  and picking a map approach that doesn't need a paid API key.
- Bundling Leaflet's JS/CSS verbatim (rather than loading it from a CDN
  inside the WebView) was a late addition once "offline-first" was said out
  loud — worth doing for ~160KB, since a map feature that silently doesn't
  load at all without a connection is a worse failure mode than one that
  loads but shows grey tiles.

## 2026-12-08 — finishing round (S08, S07, S09, S11, background GPS/audio)

- **S08 Freestyle** — `app/workout/freestyle.tsx`: open-ended timer (a single
  `{kind:'run', minutes: Infinity}` step through the existing
  `useWorkoutTimer`, so stopping is always manual), GPS, one `session_steps`
  row spanning the whole run. Reuses the plan flow's result/review/records
  screens unchanged — a freestyle session is just a session with no
  `training_ref`. Reachable from a new "Vrij lopen" card at the bottom of
  S01/S02.
- **S07 Custom workouts** — builder (`app/custom/builder.tsx`: add/remove
  run/walk blocks, set minutes, name and save) + list screen
  (`app/(tabs)/aangepast.tsx`: saved workouts, start, delete). Starting one
  routes through the *same* `app/workout/active.tsx` as a plan training —
  generalized it to load steps from either `getTrainingById` (trainingId
  param) or `getCustomWorkoutSteps` (customWorkoutId param). The one real
  wrinkle: `useWorkoutTimer`'s `isFinished` was computed once at mount from
  `steps.length`, which broke for custom workouts (steps arrive async, after
  the hook's first render with an empty array) — fixed by re-evaluating
  "finished" whenever `steps.length` changes, but only before the timer has
  actually started ticking, so it can't un-finish a session already in
  progress.
- **S09 Settings, finished**:
  - *Schema + Meldingen* consolidated into one screen
    (`settings/reminders.tsx`): a single daily reminder time, via
    `expo-notifications`' `DAILY` trigger. Deliberately simpler than the
    original's per-weekday schedule — documented here rather than silently
    shipped as equivalent.
  - *Back-up maken/herstellen* (`settings/backup.tsx` + `src/lib/backup.ts`):
    own `.hzb` format — AES-256-CBC via `crypto-js`, keyed by a
    user-chosen passphrase through PBKDF2 (250k iterations), with the salt
    and IV from `expo-crypto`'s CSPRNG rather than crypto-js's own
    `Math.random` fallback (not secure in this environment). Export shares
    the file through the OS share sheet; import picks a file with
    `expo-document-picker`, decrypts, and replaces every table's rows inside
    the local DB. New dependencies: `crypto-js`, `expo-document-picker`.
  - *Privacybeleid* (`settings/privacy.tsx`): own text, written for this
    clone and this care organization specifically.
  - *Verwijder mijn gegevens* is now a real wipe (`repo.ts`'s
    `wipeAllData`): every row of every table, settings reset to defaults,
    reminder cancelled. (It empties the tables rather than deleting the
    SQLCipher file itself, to avoid detaching the on-device encryption key
    from the file it protects — functionally a full erasure of personal
    data either way; uninstalling the app remains the nuclear option if a
    truly new encryption key is ever wanted.)
- **S11 Voortgang** — real charts: `src/components/WeeklyBarChart.tsx` (bars
  via `react-native-svg`, no external charting library, viewBox stretched to
  the container width) fed by `src/lib/progress.ts`'s weekly bucketing
  (Monday–Sunday, last 8 weeks, including empty weeks). Distance and
  duration charts plus the same personal-records read S13 uses.
- **Background GPS (S04)** — `src/background/locationTask.ts` defines the
  `expo-task-manager` task at module scope (required so it's registered
  before the OS can relaunch the app in the background to deliver a fix);
  `useGpsTrack.ts` now requests background location permission and, if
  granted, uses `Location.startLocationUpdatesAsync` with a foreground
  service notification instead of a plain `watchPositionAsync`, falling back
  to foreground-only tracking if background permission is denied. Each fix
  is now written to the database immediately (`repo.addRoutePoint`, called
  from both the foreground screen and indirectly through the background
  task's handler) rather than only in a bulk insert at the end, so an app
  kill during a background-tracked run loses at most the one in-flight
  point. Audio (voice cues) needed no extra plumbing: iOS's `audio`
  background mode and Android's foreground service both keep the JS process
  alive, which is what `expo-speech` needs.

## Harder than expected (this round)

- `useWorkoutTimer`'s finished-state bug above (steps arriving after mount)
  — a case the original single-caller (plan trainings, steps known
  synchronously) never exercised.
- Picking a backup encryption approach that's actually sound in a React
  Native environment: `crypto-js`'s one-line "password-based" API uses an
  insecure random source for its salt here, so it had to be the lower-level
  explicit-key-and-IV path instead, with the randomness sourced from
  `expo-crypto`.
- None of S07/S08/S09/S11/background-GPS could be run on a device or
  emulator in this sandbox — see "Not yet run" below. Background location in
  particular is the one piece of this whole build I'd want checked on a real
  phone before trusting it: the pattern is the documented Expo one, but nothing
  here has actually seen a screen turn off mid-run.

## Not yet run

This whole build has not been executed on a device or emulator — the cloud
sandbox it was written in has neither. See `app/README.md` → "What I could
not verify in this environment" for the exact steps to actually run and check
it. That section now includes: background location surviving a real
screen-off/backgrounding cycle, the EAS cloud build itself, and the backup
export/import round-trip on-device.

## Next

Feature work is done — every screen in the inventory is built, no stubs
left. `/replica-test` (click through every flow, write it up) is the
logical next step once there's a device or emulator to run it against.
Meanwhile: the EAS cloud build, once an `EXPO_TOKEN` is provided, to produce
an installable APK.
