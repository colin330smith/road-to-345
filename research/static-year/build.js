// The static year: every day as the app itself prescribes it when every gate is clean and every test is made at
// its target (with the post-test restart the app applies). The built app is opened in a browser with the clock
// set to each day in turn, and what Today shows is read off the page.
//
// Usage: node research/static-year/build.js <out.json> [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--state backup.json] [dates to print]
//   default range: the Road Book's (cadence.js FROM .. TO)
//   --state: the lifter's own backup (More -> Back up now). His logs, gates, test entries, schedule and
//            specialization are used as they are; only what has not happened yet is filled from the line.
const pw = require("playwright"), path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const E = require(path.join(ROOT, "engine.js")), C = require("./cadence.js");
const argv = process.argv.slice(2), flag = (n) => { const i = argv.indexOf("--" + n); return i >= 0 ? argv.splice(i, 2)[1] : null; };
const FROM = flag("from") || C.FROM, TO = flag("to") || C.TO, STATEFILE = flag("state");
const OUT = argv.shift() || path.join(__dirname, "year.json"), PRINT = argv;
const dkOf = (t) => new Date(t).toISOString().slice(0, 10);

// 1. the state for the 3/4/5 line: every gate clean; Jan 1 made C.JAN (pins Wave 7 at 96%); the June test trained
//    through (no pin, v70); the meet date Jan 1, 2028, which repeats week 2 of Waves 14-17 so the final test lands
//    on Fri Dec 31, 2027. A backup's own entries win over all of it.
const own = STATEFILE ? JSON.parse(fs.readFileSync(STATEFILE, "utf8")) : null;
const ownShifts = own && own.settings && Array.isArray(own.settings.shifts) && own.settings.shifts.length ? own.settings.shifts : null;
const SHIFTS = ownShifts || E.meetAlign(C.MEET, [], Date.parse(C.FROM), 0).segments;
let gates = {}; for (let w = 6; w <= 20; w++) gates[w] = { bn: "clean", sq: "clean", dl: "clean" };
if (own && own.gates) for (const [w, g] of Object.entries(own.gates)) gates[w] = { ...(gates[w] || {}), ...g };
let testMax = own && own.testMax ? JSON.parse(JSON.stringify(own.testMax)) : {};
const made = (w, L) => testMax[w] && testMax[w][L] && Number.isFinite(testMax[w][L].made);
const tests = {};
{ const cb = E.cbFor(6, gates), att = E.testAttempts(cb), day6 = E.sessionDayUTC(6, 4, 5, SHIFTS), third = {};
  for (const L of E.LIFTS) {
    // a test not yet lifted is assumed made at the line's number, or at the app's own target when that is higher
    third[L] = made(6, L) ? testMax[6][L].made : Math.max(C.JAN[L], att[L].a3);
    if (!made(6, L)) { const r = E.applyTestEntry(testMax, gates, 6, L, "made", third[L], day6, SHIFTS); testMax = r.testMax; gates = r.gates; }
  }
  tests[dkOf(day6)] = { wave: 6, base: cb, sq: [att.sq.a1, att.sq.a2, third.sq], bn: [att.bn.a1, att.bn.a2, third.bn], dl: [att.dl.a1, att.dl.a2, third.dl], app: { sq: att.sq.a3, bn: att.bn.a3, dl: att.dl.a3 } }; }
for (const T of [12, 18]) { const cb = E.cbFor(T, gates), att = E.testAttempts(cb);
  tests[dkOf(E.sessionDayUTC(T, 4, 5, SHIFTS))] = { wave: T, base: cb, sq: [att.sq.a1, att.sq.a2, att.sq.a3], bn: [att.bn.a1, att.bn.a2, att.bn.a3], dl: [att.dl.a1, att.dl.a2, att.dl.a3], app: { sq: att.sq.a3, bn: att.bn.a3, dl: att.dl.a3 } }; }
// the app is seeded WITHOUT the line's future test entry: a test card must show its attempts, not a finished test
const LINE = { logs: {}, gates, testMax: {}, bw: {}, settings: { offsetWeeks: 0, shifts: SHIFTS, meetDate: C.MEET }, v32: 1, lastBackup: dkOf(Date.parse(FROM) - 86400000), seen: { m2: 1 } };
const STATE = own ? { ...own, gates, testMax: own.testMax || {}, settings: { ...(own.settings || {}), shifts: SHIFTS, meetDate: (own.settings && own.settings.meetDate) || C.MEET }, seen: { ...(own.seen || {}), m2: 1 }, lastBackup: dkOf(Date.parse(FROM) - 86400000) } : LINE;
const CORE = /(— top single|— back-offs|— top set|— opener|— light|Paused |^Overhead Press$)/;
const CYC = ["", "Calibration", "Build", "Accumulate", "Specificity", "Intensification", "Peak"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SKIP = /^(📏|🍳|Fuel —|Session note|Mobility$|TEST DAY)/;
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York" });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e))); page.on("dialog", (d) => d.accept());
  await page.clock.install({ time: new Date(FROM + "T07:05:00") });
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("r345.v1", JSON.stringify(s)); sessionStorage.setItem("seeded", "1"); } }, STATE);
  await page.goto("file://" + path.join(ROOT, "road-to-345.html"));
  const days = [];
  for (let t = Date.parse(FROM); t <= Date.parse(TO); t += 86400000) {
    const dk = dkOf(t);
    await page.clock.setSystemTime(new Date(dk + "T07:05:00"));
    const r = await page.evaluate(() => {
      viewDate = todayUTC(); render();
      const loc = E.whereIs(viewDate, SHIFT());
      const cards = [...document.querySelectorAll("#view > .card")].map((c) => {
        const eb = ((c.querySelector(".eyebrow") || {}).textContent || "").trim(), rxEl = c.querySelector(".rx");
        return { cls: c.className, eb, rx: rxEl ? rxEl.innerText.replace(/\s+/g, " ").trim() : "", lines: (c.innerText || "").split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 14) };
      });
      return { loc, cards, cb: E.cbFor(loc.wave, GX()), key: keyOf(viewDate), ctx: (document.querySelector("#ctxline") || {}).textContent || "" };
    });
    if (r.key !== dk) throw new Error("date mismatch " + dk + " vs " + r.key);
    const d = { d: dk, dow: DOW[new Date(t).getUTCDay()], w: r.loc.wave, k: r.loc.week, n: r.loc.day, cyc: CYC[((r.loc.wave - 1) % 6) + 1], cb: r.cb, min: null, lifts: [], warm: [], notes: [] };
    // the header's own name for the day ("Thu — Paused Bench + OHP" -> "Paused Bench + OHP")
    { const m = r.ctx.match(/· \w{3} — (.+?) ·/); if (m) d.label = m[1]; }
    for (const c of r.cards) {
      if (/\bnow\b/.test(c.cls)) { const m = c.lines.join(" ").match(/~(\d+) min left/); if (m) d.min = +m[1]; continue; }
      if (SKIP.test(c.eb)) continue;
      if (/^Show week/i.test(c.eb)) { d.show = c.lines.slice(1, -1); continue; }
      if (/warm-up$/i.test(c.eb)) { d.warm.push({ n: c.eb, t: c.lines.slice(1).join(", ") }); continue; }
      if (c.rx) {
        const n = c.eb.split(" · ")[0], l = CORE.test(n) ? { n, rx: c.rx } : { n, rx: c.rx, a: 1 }, cmd = c.lines.find((x) => /^Meet commands:/.test(x));
        if (cmd) l.cmd = cmd;                                                   // the meet commands the card carries
        if (c.lines.some((x) => /^Estimate — no history yet/.test(x))) l.est = 1; // a load with no log behind it
        d.lifts.push(l);
      } else d.notes.push({ n: c.eb, t: c.lines.slice(1).join(" ").slice(0, 600) });
    }
    if (tests[dk]) d.test = tests[dk];
    days.push(d);
  }
  await b.close();
  const engine = (fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").match(/r345-v\d+/) || ["r345-?"])[0];
  const waves = []; for (let w = 6; w <= 18; w++) waves.push({ w, cyc: CYC[((w - 1) % 6) + 1], from: dkOf(E.waveStartUTC(w, SHIFTS)), cb: E.cbFor(w, gates) });
  fs.writeFileSync(OUT, JSON.stringify({ built: dkOf(Date.now()), from: FROM, to: TO, engine, own: own ? 1 : 0, shifts: SHIFTS, gates, tests, waves, days }));
  // 2. the day-by-day checks
  const train = days.filter((d) => d.lifts.length), over = train.filter((d) => d.min != null && d.min > (d.n === 6 ? 85 : 75));
  console.log(engine, FROM, "to", TO, own ? "| on the lifter's own state" : "| on the line", "| days", days.length, "| training days", train.length, "| rest or test days", days.length - train.length, "| page errors", errs.length, errs.slice(0, 2).join(" ; "));
  console.log("lift rows", train.reduce((n, d) => n + d.lifts.length, 0), "| warm-up ramps", days.reduce((n, d) => n + d.warm.length, 0), "| bytes", fs.statSync(OUT).size);
  console.log("sessions over the time budget:", over.length ? over.map((d) => d.d + " " + d.min + "min").join(", ") : "none", "| longest weekday", Math.max(0, ...train.filter((d) => d.n < 6).map((d) => d.min || 0)), "min, longest Saturday", Math.max(0, ...train.filter((d) => d.n === 6).map((d) => d.min || 0)), "min");
  console.log("training days without a minutes estimate:", train.filter((d) => d.min == null).length, "| weekdays (Mon-Fri) with no lifts:", days.filter((d) => d.n <= 5 && !d.lifts.length && !d.test).map((d) => d.d).join(", ") || "none");
  console.log("tests:", Object.entries(tests).map(([k, v]) => `${k} sq ${v.sq.join("/")} bn ${v.bn.join("/")} dl ${v.dl.join("/")}`).join(" | "));
  for (const dk of PRINT) { const d = days.find((x) => x.d === dk); if (d) console.log(dk, d.dow, `W${d.w}.${d.k} d${d.n}`, d.label, d.min, "min ::", d.lifts.map((l) => l.n + " [" + l.rx + "]").join(" | ").slice(0, 520), "::", d.notes.map((x) => x.n).join(" / ")); }
  if (errs.length) process.exit(1);
})();
