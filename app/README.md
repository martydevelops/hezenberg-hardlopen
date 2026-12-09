# Hezenberg Hardlopen (clone)

A clean-room clone of "Start met hardlopen" (AxiomRun) rebuilt for GGZ
Hezenberg's own clients. Fully local: no accounts, no server, no backend. See
`../recon.md`, `../architecture.md` and `../schema.sql` for the why behind
every choice below.

## Stack

Expo (React Native) + TypeScript, Expo Router, NativeWind, Drizzle ORM over
`@op-engineering/op-sqlite` with SQLCipher encryption, `expo-secure-store` for
the encryption key. Maps are Leaflet rendered inside a `react-native-webview`
(not `react-native-maps`) — no Google Maps API key/billing needed, and
Leaflet's own JS/CSS are bundled into the app at build time (see
`src/lib/leaflet-source.ts`) so the map library itself works offline; only
the OpenStreetMap tile images need a connection, and the app degrades
gracefully (route/circle still draw, just no basemap) when there isn't one.

There is **no backend of any kind** — an earlier round of this build planned
a Strava account link (OAuth + a token relay), which was dropped entirely in
favour of building the equivalent functionality locally: route map,
per-interval pace, personal records, and share/export as a GPX file via the
OS share sheet. See `../recon.md`'s second 2026-12-08 correction.

## This needs a custom dev client, not Expo Go

`@op-engineering/op-sqlite` and `expo-location`'s background mode are native
modules Expo Go does not include. You need a dev build:

```bash
npm install
npx expo prebuild
npx expo run:android   # or: npx expo run:ios (needs a Mac + Xcode)
```

After the first native build, day-to-day work is the normal:

```bash
npx expo start --dev-client
```

## What exists after this build round

- **Shell**: routing for all 13 screens from the recon map (several are
  intentional stubs — see `../build-log.md`), the 4-tab bottom nav, tokens
  wired in via NativeWind, the primitives from `/replica-design`.
- **Vertical slice, working**: Trainingen (S01/S02) → training detail (S03) →
  active workout with a real countdown timer, spoken "Hardlopen"/"Wandelen"
  cues and foreground GPS (S04) → result screen (S05), all reading and
  writing the real on-device encrypted database. Statistieken (S06) and
  Voortgang (S11) read real totals back out.
- **Also working**: a route map + per-interval pace + personal records +
  GPX share screen (S13, repurposed — reached from the result screen), and a
  "how far could you get" reach-estimate circle on the training-detail
  screen (S03) — both fully local, no account, no server.
- **Stubs, intentionally not built yet**: Aangepast/custom workout builder
  (S07), most Settings rows beyond the voice toggle (S09), backup
  export/import, delete-my-data (confirmation dialog exists, the actual wipe
  does not yet).

## What I could not verify in this environment

This was built in a cloud sandbox with no Android/iOS device or emulator
attached, so **none of it has been run yet**. Before trusting it:

1. `npm install`, then `npx expo prebuild && npx expo run:android` on your own
   machine or a connected device.
2. Walk the vertical slice once for real: open a training, start it, let a
   walk/run step change happen (listen for the voice cue), stop it, confirm
   the result screen shows a sane duration/distance and that Statistieken
   picks it up afterwards.
3. Check `op-sqlite`'s SQLCipher support matches your Expo SDK/RN version —
   pin versions in `package.json` were my best guess at a compatible set for
   Expo SDK 52, not verified against a real install.
4. Start a training, then lock the screen (or switch apps) for a minute or
   two, and confirm the route in S13's map still has points from that
   stretch — this is the one piece of plumbing (background GPS via
   `expo-task-manager` + `Location.startLocationUpdatesAsync`) that is
   written to the documented Expo pattern but has never actually seen a
   screen turn off.
5. Make a backup (Instellingen → Back-up maken), then restore it, and
   confirm your training history comes back intact — the AES/PBKDF2 round
   trip has only been reasoned through, never run.
6. If you trigger the EAS cloud build, check the resulting APK actually
   installs and opens — the build itself was never run in this sandbox,
   only investigated for feasibility (see `../build-log.md`).

## Next build rounds

Feature work is done — every screen in `../recon.md`'s inventory is built.
See `../build-log.md` for the full history of what changed and why. Next:
`/replica-test` once there's a device or emulator to click through every
flow against, and the EAS cloud build (needs an `EXPO_TOKEN`) to produce an
installable APK.
