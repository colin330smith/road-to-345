# Road to 3/4/5

Training tracker for a 19-wave powerbuilding program, now **Model 2** (from Wave 4, Oct 12, 2026; Waves 1–3 are Model 1 history).
Goal: **315 bench / 405 squat / 495 deadlift at a USPA drug-tested meet, 200 lb @ 15% body fat, 16" arms, 3D shoulders, a prominent upper chest and upper back, and a shredded back after the Phase 2 cut.**

**📱 Live app (this is the real one):** https://colin330smith.github.io/road-to-345/
Install on iPhone: open in Safari → Share → **Add to Home Screen**. Runs standalone, works fully offline, logs live in on-device `localStorage`.

> There is also a Claude Artifact copy. It does **not** share logs with the PWA and is currently behind. The PWA is canonical.

---

## Quick start

```bash
git clone https://github.com/colin330smith/road-to-345.git
cd road-to-345

python3 build.py --check     # build + syntax check
node test.js                 # ~14,000 assertions — must pass
python3 -m http.server 8471  # open http://localhost:8471/road-to-345.html
```

No dependencies, no package manager. Python 3 and Node are used only to build and test — the app itself is one self-contained HTML file.

---

## Architecture

Four source files splice into two deliverables. **Never edit the deliverables** — they are generated and your changes will be overwritten.

| File | Role | Edit? |
|---|---|---|
| `engine.js` | All programming logic — waves, cycle bases, gates, session building, progression | ✅ |
| `fig.js` | IK-rigged stick-figure movement demos (canvas) | ✅ |
| `nutrition.js` | Fuel: modes, the decision rule, menus, supplements | ✅ |
| `goals.js` | **Model 2** goal tracking: Navy body-fat trend (DXA-calibratable), lean mass, flexed arm, shoulder ÷ waist, required vs measured pace, photo day; `muscleSets` for the Body map | ✅ |
| `anatomy.js` | Front and back anatomy paths (react-native-body-highlighter, MIT, notice kept in the file) regrouped into the goal muscles, plus the SVG renderer for the Body map and the Now card | ✅ |
| `app-shell.html` | UI, styling, state, rendering. Holds the `/*==ENGINE==*/`, `/*==FIGS==*/`, `/*==NUTRI==*/` and `/*==GOALS==*/` markers | ✅ |
| `ui-test.js` | Playwright UI tests against the built app (fake clock) | ✅ |
| `test.js` | Test suite | ✅ |
| `build.py` | Splices the above into the two outputs | ✅ |
| `road-to-345.html` | **generated** — standalone single file | ❌ |
| `index.html` | **generated** — PWA (adds `<head>`, manifest, SW registration) | ❌ |
| `sw.js` | Service worker / offline cache. Version bumped by `build.py --bump` | ✅ |
| `manifest.webmanifest`, `icon-*.png` | PWA install metadata | ✅ |
| `figtest.html` | Visual grid of every movement figure at 3 rep phases | ✅ |

### `engine.js` — the important one

Pure logic, no DOM. Exported as `ENGINE`; works under Node (`require`) and in the browser.

- **Cycle bases (CB)** chain forward from `START = {bn:225, sq:315, dl:405}`. Each wave's gate result (`clean` / `small` / `repeat` / `reset`) sets the next wave's CB — see `cbFor(wave, gates)`.
- **Calibration.** `CALIBRATION` pins measured bases (Wave 3: bench 255 / squat 295 / deadlift 385). A gate's own `cb` overrides it. Gates nobody has set default to `clean` up to the calibration and to `small` after it (`PROJ_DEFAULT`); `cbChain()` keeps the pure notes arithmetic.
- **Waves 1–2 print the notes** in `NOTES` verbatim. Any explicit base or non-clean gate at or before a wave regenerates its tables from `PCT`, so Waves 3+ are generated.
- **Autoregulation (Rules A–D).** The lifter rates the last set of a block Easy / On target / Hard (typed RPE wins). A: today's rated single scales that lift's back-offs (±5%). C: the next exposure moves ±5% or one increment off the last rating. D: `withAutoGates()` proposes each unset gate from the wave's last rated single against the plan's own model. See EVIDENCE.md.
- **6-wave macrocycles.** `cycleOf(wave)` → 1 Calibration, 2 Build, 3 Accumulate, 4 Specificity, 5 Intensification, 6 Peak (test day).
- **7-day week.** `sessionFor(wave, week, day, gates, spec)` where day 1=Mon squat, 2=Tue bench, 3=Wed paused squat, 4=Thu paused bench+OHP, 5=Fri deadlift, 6=Sat frame specialization, 7=Sun optional arms.
- **Double progression** drives every accessory through `accState()` — rep waypoints advance per wave, then weight climbs by `inc` and reps reset. Both the weekday `ACC` array and the weekend `sx()` spec exercises use it.
- **Weekend specialization** picks a `framePrimary` (arms / latwidth / shoulders / upperchest / upperback / traps) plus a `detail`. When Sunday runs (Weeks 1–2, Wave 4 on), Monday's Bayesian curl and Tuesday's overhead extension move to it (`SUNDAY_MOVES`) and its overhead extension runs 2 sets, so the arm block stays inside the caps; a Sunday exercise that shares a Saturday name logs under `sun-<key>`.

### Invariants worth not breaking

- Weekly caps: **biceps 16, triceps 16, side delts 16.** From Wave 4 the arm block runs 11 curl and 15 triceps isolation sets (Mon curl, Tue overhead extension, 4th Sat overhead set); side delts run 13 sets (Tue 4, Wed 4, Sat 5).
- Upper back and 3D shoulders (Wave 4+): 6 direct trap sets (Mon shrug 3, the trap anchor; Sat Y-shrug 3), 9 direct rear-delt sets (Tue reverse pec deck 3, the rear-delt anchor; Thu face pull 3; Sat raise 3), 7 row sets (Tue tucked lat row 4, Fri high-elbow upper-back row 3). No trap or grip work in the 24 h before the deadlift. Reduced weeks trim the Saturday pulldown to 2 sets, never delete it.
- Waves 1–3 are history: a test hashes every Wave 1–3 prescription for every spec. Gate any prescription change with `from: 4`, `up: {from: 4}` or `wave >= 4`. Cue text and library links may be corrected everywhere.
- Wave 4+ budget (every spec): every weekday estimates 75 min or less on the test clock; non-filler sets at most 27 on a weekday and 34 on Saturday. Monday's hanging leg raise runs 2 sets from Wave 4 to pay for the shrug.
- Main lifts stop at **RPE 8**. Week 3 trims accessory sets, week 4 is a deload, cycle 6 drops specialization entirely.
- Waves 1–2 output must equal the printed notes.
- Every evidence claim in the app has a test and a row in EVIDENCE.md.
- Yellow mode (engine, `histCtx.ready === "Y"`) = single capped at RPE 7 (from Wave 4 at the load that is RPE 7), −5% on back-offs, 2 sets per accessory with nothing past RPE 8. Red = 3×3 @ 60%, logged under `<lift>-red` and never fed to Rule C.
- Meet day: every peak single and the test card use the targets typed on the Road sheet; with none, the target is the estimated max × 1.02. Week 3 of a peak practises the kilogram opener. From Wave 4 the Specificity and peak singles carry the USPA commands.
- `node ui-test.js` (after `python3 build.py`) drives the built app in headless Chromium; it needs a global Playwright and skips without one.
- Nutrition: `decision()` is the only calorie advice; `PACE` drives the rule, the weekly table and the chart band; the rate is a least-squares line over the phase; no trim starts or runs in Cycles 5–6 (`noTrimWindows`), and no trim starts on unknown sleep.
- Schedule shifts are dated (`settings.shifts`): a shift starts after the last logged day and never relabels history. Every date goes through `waveStartUTC` / `sessionDayUTC` / `whereIs` with `SHIFT()`; never add weeks to a date by hand.
- Every state that reaches the app goes through `sanitizeState` + `normalize` (load and import). Sets are stored under the exercise key (`skeyOf`), so two blocks of one session must never share a key (`setSpec` refuses a secondary frame equal to the primary).

---

## Workflow

```bash
# 1. edit engine.js / fig.js / app-shell.html
# 2. rebuild + verify
python3 build.py --check && node test.js

# 3. look at it
python3 -m http.server 8471
#    → http://localhost:8471/road-to-345.html

# 4. ship
python3 build.py --bump        # MUST bump, or installed phones keep serving stale cache
git add -A && git commit -m "..." && git push
#    GitHub Pages redeploys in 1–3 min
```

### Changing a movement figure

Figures are 2-bone IK rigs in a 100×100 box, ground at y=90, lifter facing +x. Each archetype is a function of `k` (0 = start of rep, 1 = end).

```bash
python3 build.py && python3 -m http.server 8471
# → http://localhost:8471/figtest.html   every archetype at k = 0 / 0.5 / 1
```

**Always eyeball `figtest.html` before shipping figure changes.** The math can be valid and the pose still look broken.

### Gotcha: the service worker will lie to you

`index.html` registers a service worker that aggressively caches the whole origin. Once you have loaded `index.html` on `localhost:8471`, it intercepts **every** request on that port — including `road-to-345.html` — and you will keep seeing stale builds no matter how hard you reload.

```js
// paste in DevTools console to break out
(async () => {
  for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
  for (const k of await caches.keys()) await caches.delete(k);
  location.reload();
})()
```

---

## Data

Everything is `localStorage` under the key `r345.v1`, on the device running the app:

```js
{
  logs:     { "2026-07-20": { r: "G", sleep: 7.5, note: "", swap: { rowhi: "Seated Cable Row (wide grip)" }, sets: { "sq-back": [{w,r,rpe,k,rate,cap,ed}], "r:sq-red": [] } } },  // keyed by exercise key ("r:" on a Red day); rate: "E"|"O"|"H" on the last set; cap = the RPE cap shown; ed = edited off-plan
  bw:       { "2026-07-20": 182 },
  gates:    { 2: { sq: "clean", bn: "repeat" }, 7: { cb: { bn: 265 } } },  // cb = 96% of a test max
  testMax:  { 6: { sq: { target: 365, made: 370 } } },  // target drives attempts; made (test day on) sets the next base at 96%
  spec:     { framePrimary: "arms", frameSecondary: "latwidth", detail: "triceps", sundayOn: true },
  ledger:   {},
  meas:     { "2026-09-27": { ar: 14.75 } },   // each field optional: an entry stores only what was typed
  food:     { "2026-09-27": [{ id: "rotis", name, kcal, p }] },
  nutri:    { mode: "trim", since: "2026-09-17", adj: 200, adjAt: "2026-09-27" },   // adj = applied kcal change (±400), reset by a mode change
  settings: { shifts: [{ from: "2026-12-14", weeks: 1 }], meetDate: "2027-07-10" }   // dated shifts; the old offsetWeeks migrates to one segment from Wave 1
}
```

`r345.v1.prev` holds the state from before the last import (More → Data → Undo last import).

No backend. **More → Data → Back up now** opens the share sheet (save to iCloud Drive / Files); import takes the file or pasted text, says how many days it replaces, skips unreadable entries and can be undone. Today shows a reminder when the last backup is 7+ days old (`lastBackup`).

---

## Log-driven progression (how it decides)

Every logged set is stamped with a stable exercise key (`k`: the `ACC` id for weekday work, a name slug for weekend spec work). At each wave boundary, `accStateLogged()` replays the log:

- **Advance** — some session that wave hit the **top of the rep range on 2+ sets** at ≥ the rung weight.
- **Adopt** — if that qualifying session was logged *heavier* than prescribed, the user's weight becomes the new rung (printed loads are floors).
- **Hold** — logged sets exist but didn't clear the top → the rung stays put, and the card shows "⏸ Holding".
- **Fallback** — nothing logged for an exercise that wave → scheduled advance, same as the old behavior.

Sets logged before this feature (no `k` stamp) are ignored by the replay; the fallback covers those waves. Mains stay gate-driven; Week 4 stays flat.

## Known gaps / next up

- The Claude Artifact copy is behind the PWA and has a version conflict.

---

## Companion pieces (outside this repo)

- **Apple Notes** — `🏁 ROAD TO 3/4/5 — THE WHOLE PLAN` (the consolidated note: line, year, week, food road, Costco cart, body, meets, key dates), `💪 WAVE 1–4` (printed wave notes), `🍚 NUTRITION — 200 @ 15% + 3/4/5` (recipes, cooks and rules; its "right now" is superseded by the plan note)
- **Apple Calendar** — `Road to 3/4/5 · Workouts`, a subscribed calendar fed by `workouts.ics` beside the app (More → Subscribe to the workout calendar): every training day 7:00–8:30 AM with a 30-minute alert, plus the test, the taper and the gate days. The older one-calendar-per-wave events (Waves 1–4) were pushed by `push_cal.py`.

## Keeping Notes and Calendar in sync

The Apple Notes wave notes and the calendar event descriptions used to be hand-written, so every program change silently made them wrong. They are now **generated from the engine**:

```bash
python3 sync.py notes 1 2 3 4   # -> out/note-waveN.txt   (paste into Apple Notes)
python3 sync.py cal   1 2 3 4   # -> out/cal-waveN.json   (drives the AppleScript push)
python3 sync.py plan            # -> out/note-plan.txt    (the whole plan as one note, for today; paste into Apple Notes)
python3 sync.py ics [FROM] [TO] # -> out/cal-days.json + workouts.ics   (the calendar feed; needs Playwright)
```

`calendar.html` beside the app is the one-tap way in: on a phone it hands the feed to Calendar, on a Mac it shows the Mac steps first (File → New Calendar Subscription, paste the address, Location On My Mac), and it shows the address to paste by hand. A phone and a Mac each need the calendar in their own list.

`sync.py ics` opens the built app with the clock set to each day in turn, reads what Today shows, and writes one calendar event a day. GitHub Pages serves `workouts.ics` beside the app, so a phone subscribes once and every rebuild reaches the calendar. `test.js` checks the feed against the engine row by row and against the app version in `sw.js`, so rebuild it after any program change and after every version bump.

Run both after any program change. The app is the source of truth; those artifacts are downstream copies.
