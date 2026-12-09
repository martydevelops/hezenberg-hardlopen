# Component specs: GGZ Hezenberg running-plan clone

Source: `replica/recon.md` Components table, cross-checked against the screenshots in
`replica/screens/`. Every component below is rebuilt with the tokens in `tokens.json` /
`tailwind.config.js` — no raw hex, no magic numbers. Four components from the recon's table are
**deliberately not built** (listed at the end) because the features behind them are out of scope
for this clone (paywall, subscription, ads) — see `recon.md`'s Out of scope section and
`architecture.md`.

**2026-12-08 update:** the accent family now uses Hezenberg's own real logo colours (green
`#00873A`, teal `#3E8C7E`, lime `#7A8A1A` — contrast-fixed from the raw logo hues, see
`tokens.json`), not a neutral placeholder. Because the primitives below reference semantic
classNames (`bg-accent`, `text-accent-highlight`, …) rather than hex values, no component spec or
primitive code needed to change — only `tokens.json`/`tokens.css`/`tailwind.config.js`. This also
unlocked a 3rd accent tone (`accent-highlight`, the lime) for "done"/progress states, so those no
longer have to reuse the main accent colour — see Hero image, Step row, and Map view below.

---

```
Button (primary)
  variants   filled (accent bg, on-accent text), ghost (text accent, no fill), danger (destructive — new, for "delete my data")
  sizes      sm 32px, md 40px, lg 48px — original only shows one large pill size (~56px tall);
             sm/md added for secondary actions the original doesn't have yet (e.g. "cancel", list-row actions)
  states     default, pressed (scale 0.98 + 8% darken), focus-visible (2px ring, accent, RN: focus ring
             only matters for any Bluetooth-keyboard/TV-remote navigation — rare but free to support),
             disabled (40% opacity, no press feedback), loading (spinner replaces label, label kept for
             screen readers via accessibilityLabel)
  tokens     bg accent, text on-accent, radius pill, font lg/700 (sm/md use sm/base sizes)
  a11y       accessibilityRole="button", accessibilityState.disabled set, loading state announces
             "bezig" via accessibilityLiveRegion rather than silently spinning
  used on    S03 (START TRAINING), S04 (pause/resume/stop), S09 (delete-my-data confirm), S13 (connect Strava)

App bar
  variants   with back button (sub-screens), without back button (top-level tabs), with trailing
             icon(s) (share — kept; settings — kept; the original's gear icon moves to a dedicated tab
             item or stays as a trailing icon, implementer's call, see Settings list row below)
  states     default only — the original shows no scroll-collapse or search state
  tokens     bg accent (Hezenberg green, see tokens.json), text on-accent, title lg/700, subtitle sm/400
             at 85% opacity
  a11y       title is an accessibilityRole="header"; back button has accessibilityLabel="Terug"
  used on    all screens

Bottom tab bar
  variants   4 tabs, not 5: Trainingen (running-figure icon), Aangepast (wrench), Statistieken (list),
             Voortgang (trend-arrow). The original's 5th tab ("Apps" — cross-promoted ads for other
             AxiomRun apps) is dropped outright, it has no place in a clone built for GGZ Hezenberg's
             clients.
  states     selected (accent underline + accent icon tint), unselected (text-muted icon tint) — no
             locked state exists in the clone: every tab is fully reachable, there is no paywall
             gating any of them (contrast with the original, where Voortgang sits behind "Activeren")
  tokens     bg accent, icon on-accent/70% unselected, on-accent selected, 2px underline accent
  a11y       accessibilityRole="tablist" / each item accessibilityRole="tab", accessibilityLabel
             spells out the Dutch tab name even though the original shows icons only
  used on    S01/S02, S07, S06, S11

Hero image with goal text and progress icons
  variants   per level (own photography/illustration, never the original's images — see recon's
             Out of scope)
  states     current (accent running-figure markers), done (accent-highlight checkmark — the logo's
             lime tone, giving "done" a distinct colour from "current" instead of reusing accent
             twice) — the "locked" state
             from the original does not exist here: every level is reachable from first launch,
             there is no in-app purchase gate
  tokens     overlay bg accent at 55% over the image for text legibility, goal text on-accent/lg,
             progress icons on-accent
  a11y       the goal text and day count are read by screen readers as a single phrase ("Niveau 1,
             doel 20 minuten hardlopen, 4 weken, 3 dagen per week"), not as separate fragments
  used on    S01/S02, S03

Step row (routine list item)
  variants   run, walk
  states     upcoming (text-muted), current (text + accent left-edge bar), done (text-muted +
             accent-highlight checkmark)
  tokens     icon accent (run) / text-muted (walk), text base/400, "n minuten" text-muted
  a11y       the current step is also announced through the voice-cue system (features.csv "Voice
             feedback"), not only shown visually — don't rely on colour alone for the current-step state
  used on    S03, S04

Summary line (stopwatch + total, runner + run time)
  variants   none
  states     default
  tokens     icon text-muted, numbers text/600, "minuten" label text-muted/sm
  used on    S03

Stats card / totals row
  variants   distance, pace, speed, calories, steps — any subset, not all five at once (S03's
             summary line only shows two; S06's totals row shows three)
  states     filled, empty ("Nog geen trainingen" placeholder — new copy, the original's own empty
             state wording was never captured and must be written fresh anyway)
  tokens     value text display/700 (or hero/700 for a single hero number, e.g. total distance),
             label text-muted/xs, icon accent-muted (large-text pairing only, see tokens.json)
  used on    S05, S06

Session row (history list item)
  variants   none
  states     default, pressed (8% accent overlay) — tapping opens S05 for that session
  tokens     avatar circle bg accent-muted/text on-accent (day-letter), date text-muted/sm, duration+
             distance text/base, calories+pace text-muted/sm
  a11y       accessibilityRole="button", full row read as one phrase ("8 december, 7 minuten, 2.6
             kilometer, 199 calorieën")
  used on    S06

Map view
  variants   route line over a map tile layer
  states     loading (skeleton + "Zoeken naar GPS-signaal…"), no-GPS (icon + retry button — new,
             the original's handling of this was never observed), has-route (polyline in accent)
  tokens     polyline stroke accent-muted (the logo's teal — keeps the route line visually distinct
             from accent-green UI chrome like buttons and the app bar), start marker accent, end
             marker accent-highlight
  used on    S04, S05

Settings list row
  variants   icon + label only (matches the original's own S09 pattern) — but the row content itself
             changes a lot from the original, see note below
  states     default, pressed
  tokens     icon text-muted, label text/base
  a11y       accessibilityRole="button" (navigates) or accessibilityRole="switch" where the row is a
             toggle (e.g. voice on/off) rather than a navigation target
  used on    S09
  NOTE — content differs from the original by design: no "Ik" (no client identity exists), no
  "Cloud" sign-in row, no "Abonnementen" row (no subscription exists). Kept/added instead:
  "Algemene instellingen" (beep volume, voice on/off, language), "Schema" (plan/reminder
  preferences), "Meldingen" (local reminder notifications), "Strava koppelen" (new — connect/
  disconnect, shows connection status), "Back-up" (new — export/import an encrypted file, replaces
  the original's account-based cloud sync), "Verwijder mijn gegevens" (new — destructive, see
  Button/danger above; also triggers the Strava-deauthorize step from architecture.md's "parts
  that bite"), "Privacybeleid".

Strava connect card (new, not in the original)
  variants   not connected (explain + "Connect met Strava" button), connected (shows "Verbonden met
             Strava" + an account-agnostic status only — no athlete name or photo is stored or
             shown, per the Privacy constraint; just a green/neutral connected indicator and a
             disconnect action)
  states     not-connected, connecting (loading), connected, error (token expired / revoked — prompts
             reconnect)
  tokens     connected indicator uses success token; error state uses danger token; everything else
             as Settings list row
  a11y       connection state is announced as text, not colour alone ("Verbonden" / "Niet verbonden")
  used on    S09 / S13

Backup export/import row + confirm dialog (new, not in the original)
  variants   export (writes an encrypted file via the OS share sheet), import (picks a file, asks
             for confirmation before overwriting local data)
  states     default, exporting/importing (loading), success (toast — new copy), error
  tokens     dialog uses surface bg, danger-coloured confirm button only for the destructive
             "overwrite on import" path; export itself is non-destructive and uses the plain
             primary button
  used on    S09

Delete-my-data confirmation dialog (new, not in the original)
  variants   single variant: explains exactly what gets deleted (local database, SecureStore
             tokens) and that it will also attempt to revoke the Strava link, asks for an explicit
             confirm tap, not a single accidental tap
  states     default, deleting (loading), done (app returns to a first-launch-like empty state)
  tokens     danger button for the confirm action, bg surface for the dialog body
  used on    S09
```

## Not built (out of scope — see recon.md "Out of scope")

These four appeared in the recon's Components table but have no place in this clone, since the
features they serve (paywall, subscription, ads) are explicitly dropped:

- **Bottom "Activeren" bar** — there is nothing to unlock; the clone ships fully open.
- **Price card** (Maandelijks / Halfjaarlijks / Levenslang) — no subscription exists.
- **"AD" badge cross-promo card** — no advertising exists; the whole "Apps" tab is dropped (see
  Bottom tab bar above).
- **Blurred locked chart** — the original's Voortgang charts were paywalled; the clone's Voortgang
  tab shows the same duration/distance charts, just never blurred or gated.

## Next

Build these as primitives in isolation (a `/design` route inside the Expo app, screenshot each
one) before any real screen — see the skill's Step 4. Then `/replica-build`.
