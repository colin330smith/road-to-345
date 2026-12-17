#!/usr/bin/env python3
"""
Generate wave-note and calendar text FROM the engine.

The Apple Notes wave notes and the ~80 calendar event descriptions used to be
hand-written, which meant every program change silently made them wrong. This
renders both from engine.js so the app stays the single source of truth.

    python3 sync.py notes 1 2 3 4     # wave note bodies -> out/note-waveN.txt
    python3 sync.py cal 1 2 3 4       # per-day event descriptions -> out/cal-waveN.json
    python3 sync.py plan [YYYY-MM-DD] [weight] [maintenance] [body fat %]
                                      # the whole plan as ONE note -> out/note-plan.txt
    python3 sync.py ics [FROM] [TO] [backup.json]
                                      # the daily workouts as a calendar feed -> out/cal-days.json + workouts.ics

The plan note (research/static-year/note.js) is the consolidated Apple Notes version: the 3/4/5 line, the
year wave by wave, the week, the food road, the two-week Costco cart, body marks, test and meet days and the
key dates, all rendered from engine.js / nutrition.js / goals.js for the given day (default: today). Give your
7-day average weight (and measured maintenance, tape body fat) to run the food road on your own numbers.

The calendar feed (research/static-year/build.js + calendar.js) opens the built app in a browser with the clock
set to each day from FROM (default: today) to TO (default: 104 days on), reads what Today shows, and writes one
event a day to workouts.ics, which GitHub Pages serves beside the app: a phone subscribes to it once and every
rebuild reaches the calendar. It needs Playwright, like ui-test.js. Give the lifter's own backup (More -> Back
up now) to build it from his logs and gates; without one it is the plan's line, every mark hit. test.js checks
the feed row by row against the engine, so rebuild it after any program change.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent
OUT = ROOT / "out"
DAY = ["", "Mon — Comp Squat + Legs", "Tue — Comp Bench + Back", "Wed — Paused Squat + Arms",
       "Thu — Paused Bench + OHP", "Fri — Comp Deadlift + Back", "Sat — Frame Spec", "Sun — Rest"]


def sessions(wave):
    """Ask the engine for every session in a wave."""
    js = """
    const E = require('./engine.js');
    const wave = %d, out = {};
    for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
      out[wk + '-' + d] = E.sessionFor(wave, wk, d, {}, E.DEFAULT_SPEC)
        .map(b => ({ type: b.type, name: b.name, w: b.w, reps: b.reps, sets: b.sets,
                     rpe: b.rpe, db: b.db, note: b.note, rows: b.rows, lastHard: b.lastHard, added: b.added, cap: b.cap , lp: b.lp, hyp: b.hyp}));
    }
    const t = E.mainTables(wave, {});
    const tr = {};
    for (const id of ['inc', 'chin', 'dip', 'rdl']) tr[id] = { cb: E.trackedCB(id, wave, {}), goal: E.TRACKED[id].goal };
    console.log(JSON.stringify({ blocks: out, cb: t.cb, cyc: t.cyc, cycName: E.CYCLE_NAME[t.cyc],
      tracked: tr, start: E.waveStartUTC(wave, 0) }));
    """ % wave
    r = subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def line(b):
    if b["type"] == "warmup":
        return "  " + " · ".join(f"{r[0]} × {r[1]}" for r in b["rows"])
    if b["type"] in ("conditioning", "cooldown", "test", "spechead", "note"):
        return f"  {b['name']}" + (f" — {b['note']}" if b.get("note") else "")
    w = "BW" if b.get("w") == 0 else f"+{b['w']}" if b.get("added") else b.get("w")
    tail = " · per hand" if b.get("db") else ""
    hard = ("  ← last set RPE 9–10" + (", then 3–5 lengthened partials" if b.get("lp") else "")) if b.get("lastHard") else "  (filler — superset into rests)" if str(b.get("cap") or "").startswith("FILLER") else "  (primer — before the first press, warm-up effort)" if str(b.get("cap") or "").startswith("PRIMER") else ""
    cue = f"\n    {b['note']}" if b["type"] == "single" and b.get("note") and "Meet commands" in b["note"] else ""
    return f"  {b['name']}: {w} × {b['reps']} × {b['sets']} @ RPE {b['rpe']}{tail}{hard}{cue}"


def render_day(blocks):
    return "\n".join(line(b) for b in blocks)


def note_body(wave, data):
    cb = data["cb"]
    tr = data["tracked"]
    L = [f"💪 WAVE {wave} — {data['cycName'].upper()}" + (" · MODEL 2" if wave >= 4 else ""),
         "",
         f"CYCLE BASES: bench {cb['bn']} · squat {cb['sq']} · deadlift {cb['dl']}",
         f"TRACKED: incline {tr['inc']['cb']} → {tr['inc']['goal']} · "
         f"chin-up +{tr['chin']['cb']} → +{tr['chin']['goal']} · "
         f"dip +{tr['dip']['cb']} → +{tr['dip']['goal']} · "
         f"RDL {tr['rdl']['cb']} → {tr['rdl']['goal']}",
         "",
         "ARMS ARE THE CALLING CARD. 13 in → 16 in. Chin-up drives the biceps side,",
         "dip the triceps side, and TRICEPS ARE ~55% OF UPPER-ARM MUSCLE —",
         "so they carry the larger share, most of it overhead and at length.",
         "Chin-up, dip, RDL and incline all climb like the big three do.",
         ""] + ([
         "UPPER BACK + 3D SHOULDERS (Wave 4+): traps 6 direct sets a week (Mon anchor + Sat Y-shrug),",
         "rear delts 9 (Tue anchor, Thu face pull, Sat raise), side delts 13. Friday's row is the",
         "high-elbow upper-back row; Tuesday's stays the tucked lat row. Band external rotation",
         "primes the shoulders before both pressing days.",
         ""] if wave >= 4 else []) + [
         "v34 — EXERCISE AUDIT. Paused work is now half specificity, half real 6–8-rep growth sets.",
         "Arm and leg anchors finish with lengthened partials. Priority muscles come first. Dips upright.",
         ("v32 — FEWER SETS, REAL RESTS. ~18–22 working sets a day, Sunday is REST." if wave < 4 else
          "WAVE 4+: ~20–27 working sets a weekday, inside 75 minutes on the app's clock. Sunday is REST."),
         "One failure set per muscle per day (marked ←); everything else stops at RPE 8.",
         "Compounds get 3 min rest, isolation 90 s. Filler sets ride inside main-lift rests.",
         "",
         "⚠️ THIS NOTE IS GENERATED FROM THE APP. The app is the source of truth —",
         "it adapts loads to what you actually log. Use this only as a reference.",
         "Printed weights are FLOORS: if a set is easy, add weight and log it.",
         ""]
    for wk in range(1, 5):
        L += ["━" * 34, f"WEEK {wk}" + ("  (deload)" if wk == 4 else "  (reduced sets)" if wk == 3 else ""), "━" * 34, ""]
        for d in range(1, 8):
            blocks = data["blocks"][f"{wk}-{d}"]
            if not blocks:
                continue
            L += [DAY[d], render_day(blocks), ""]
    return "\n".join(L)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "notes"
    OUT.mkdir(exist_ok=True)
    if mode == "plan":
        import datetime
        day = sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat()
        r = subprocess.run(["node", "research/static-year/note.js", day, str(OUT / "note-plan.txt"), *sys.argv[3:6]], cwd=ROOT, capture_output=True, text=True, check=True)
        print(r.stdout.strip())
        sys.exit(0)
    if mode == "ics":
        import datetime
        today = datetime.date.today()
        frm = sys.argv[2] if len(sys.argv) > 2 else today.isoformat()
        to = sys.argv[3] if len(sys.argv) > 3 else (datetime.date.fromisoformat(frm) + datetime.timedelta(days=103)).isoformat()
        cmd = ["node", "research/static-year/build.js", str(OUT / "cal-days.json"), "--from", frm, "--to", to]
        if len(sys.argv) > 4:
            cmd += ["--state", sys.argv[4]]
        subprocess.run(["python3", "build.py", "--check"], cwd=ROOT, capture_output=True, text=True, check=True)  # the feed is read off a fresh build
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        print(r.stdout.strip() or r.stderr.strip()[:600])
        if r.returncode:
            sys.exit(r.returncode)
        r = subprocess.run(["node", "research/static-year/calendar.js"], cwd=ROOT, capture_output=True, text=True, check=True)
        print(r.stdout.strip())
        sys.exit(0)
    waves = [int(x) for x in sys.argv[2:]] or [1, 2, 3, 4]
    for w in waves:
        data = sessions(w)
        if mode == "notes":
            p = OUT / f"note-wave{w}.txt"
            p.write_text(note_body(w, data), encoding="utf-8")
            print(f"wrote {p} ({len(p.read_text(encoding='utf-8')):,} chars)")
        else:
            evs = {}
            for wk in range(1, 5):
                for d in range(1, 8):
                    blocks = data["blocks"][f"{wk}-{d}"]
                    if not blocks:
                        continue
                    evs[f"{wk}-{d}"] = (
                        f"Wave {w} · Week {wk} · {DAY[d]}\n"
                        f"CB {data['cb']['bn']}/{data['cb']['sq']}/{data['cb']['dl']}\n\n"
                        + render_day(blocks)
                        + "\n\nWeights are floors — log what you actually lift; the app adapts.\n"
                        "Full session + demos: Road to 3/4/5 app."
                    )
            p = OUT / f"cal-wave{w}.json"
            p.write_text(json.dumps({"start": data["start"], "events": evs}, indent=1), encoding="utf-8")
            print(f"wrote {p} ({len(evs)} events)")
