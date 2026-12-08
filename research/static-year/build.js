// The static year: every day from 2026-12-08 to 2027-12-31 as the app itself prescribes it when every
// gate is clean and every test is made at its target (with the post-test restart the app applies).
// Usage: node research/static-year/build.js <out.json>
const pw = require("playwright"), path = require("path"), fs = require("fs");
const E = require("../../engine.js");
const OUT = process.argv[2] || path.join(__dirname, "year.json");
const FROM = "2026-12-08", TO = "2027-12-31", TESTS = [6, 12, 18];
// 1. the state for the 3/4/5 line: every gate clean; Jan 1 made 315 / 270 / 410 (pins Wave 7 at 96%); the June
//    test trained through (no pin, v70); the meet date Jan 1, 2028, which repeats week 2 of Waves 14-17 so the
//    final test lands on Fri Dec 31, 2027.
let gates = {}; for (let w = 6; w <= 20; w++) gates[w] = { bn: "clean", sq: "clean", dl: "clean" };
const SHIFTS = E.meetAlign("2028-01-01", [], Date.parse(FROM), 0).segments;
const JAN = { sq: 315, bn: 270, dl: 410 };
let testMax = {}; const tests = {};
{ const cb = E.cbFor(6, gates), att = E.testAttempts(cb);
  tests[new Date(E.sessionDayUTC(6, 4, 5, SHIFTS)).toISOString().slice(0, 10)] = { wave: 6, base: cb, sq: [att.sq.a1, att.sq.a2, JAN.sq], bn: [att.bn.a1, att.bn.a2, JAN.bn], dl: [att.dl.a1, att.dl.a2, JAN.dl] };
  for (const L of E.LIFTS) { const r = E.applyTestEntry(testMax, gates, 6, L, "made", JAN[L], E.sessionDayUTC(6, 4, 5, SHIFTS), SHIFTS); testMax = r.testMax; gates = r.gates; } }
for (const T of [12, 18]) { const cb = E.cbFor(T, gates), att = E.testAttempts(cb);
  tests[new Date(E.sessionDayUTC(T, 4, 5, SHIFTS)).toISOString().slice(0, 10)] = { wave: T, base: cb, sq: [att.sq.a1, att.sq.a2, att.sq.a3], bn: [att.bn.a1, att.bn.a2, att.bn.a3], dl: [att.dl.a1, att.dl.a2, att.dl.a3] }; }
const STATE = { logs: {}, gates, testMax: {}, bw: {}, settings: { offsetWeeks: 0, shifts: SHIFTS, meetDate: "2028-01-01" }, v32: 1, lastBackup: "2026-12-07", seen: { m2: 1 } };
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
  await page.goto("file://" + path.join(__dirname, "..", "..", "road-to-345.html"));
  const days = [];
  for (let t = Date.parse(FROM); t <= Date.parse(TO); t += 86400000) {
    const dk = new Date(t).toISOString().slice(0, 10);
    await page.clock.setSystemTime(new Date(dk + "T07:05:00"));
    const r = await page.evaluate(() => {
      viewDate = todayUTC(); render();
      const loc = E.whereIs(viewDate, SHIFT());
      const cards = [...document.querySelectorAll("#view > .card")].map((c) => {
        const eb = ((c.querySelector(".eyebrow") || {}).textContent || "").trim(), rxEl = c.querySelector(".rx");
        return { cls: c.className, eb, rx: rxEl ? rxEl.innerText.replace(/\s+/g, " ").trim() : "", lines: (c.innerText || "").split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 14) };
      });
      return { loc, cards, cb: E.cbFor(loc.wave, GX()), key: keyOf(viewDate) };
    });
    if (r.key !== dk) throw new Error("date mismatch " + dk + " vs " + r.key);
    const d = { d: dk, dow: DOW[new Date(t).getUTCDay()], w: r.loc.wave, k: r.loc.week, n: r.loc.day, cyc: CYC[((r.loc.wave - 1) % 6) + 1], cb: r.cb, min: null, lifts: [], warm: [], notes: [] };
    for (const c of r.cards) {
      if (/\bnow\b/.test(c.cls)) { const m = c.lines.join(" ").match(/~(\d+) min left/); if (m) d.min = +m[1]; continue; }
      if (SKIP.test(c.eb)) continue;
      if (/^Show week/i.test(c.eb)) { d.show = c.lines.slice(1, -1); continue; }
      if (/warm-up$/i.test(c.eb)) { d.warm.push({ n: c.eb, t: c.lines.slice(1).join(", ") }); continue; }
      if (c.rx) { const n = c.eb.split(" · ")[0]; d.lifts.push(CORE.test(n) ? { n, rx: c.rx } : { n, rx: c.rx, a: 1 }); }
      else d.notes.push({ n: c.eb, t: c.lines.slice(1).join(" ").slice(0, 200) });
    }
    if (tests[dk]) d.test = tests[dk];
    days.push(d);
  }
  await b.close();
  const waves = []; for (let w = 6; w <= 18; w++) waves.push({ w, cyc: CYC[((w - 1) % 6) + 1], from: new Date(E.waveStartUTC(w, SHIFTS)).toISOString().slice(0, 10), cb: E.cbFor(w, gates) });
  fs.writeFileSync(OUT, JSON.stringify({ built: "2026-12-08", from: FROM, to: TO, engine: "r345-v70", shifts: SHIFTS, tests, waves, days }));
  // 2. the day-by-day checks
  const train = days.filter((d) => d.lifts.length), over = train.filter((d) => d.min != null && d.min > (d.n === 6 ? 85 : 75));
  console.log("days", days.length, "| training days", train.length, "| rest or test days", days.length - train.length, "| page errors", errs.length);
  console.log("lift rows", train.reduce((n, d) => n + d.lifts.length, 0), "| warm-up ramps", days.reduce((n, d) => n + d.warm.length, 0), "| bytes", fs.statSync(OUT).size);
  console.log("sessions over the time budget:", over.length ? over.map((d) => d.d + " " + d.min + "min").join(", ") : "none", "| longest weekday", Math.max(...train.filter((d) => d.n < 6).map((d) => d.min || 0)), "min, longest Saturday", Math.max(...train.filter((d) => d.n === 6).map((d) => d.min || 0)), "min");
  console.log("training days without a minutes estimate:", train.filter((d) => d.min == null).length, "| weekdays (Mon-Fri) with no lifts:", days.filter((d) => d.n <= 5 && !d.lifts.length && !d.test).map((d) => d.d).join(", ") || "none");
  console.log("tests:", Object.entries(tests).map(([k, v]) => `${k} sq ${v.sq.join("/")} bn ${v.bn.join("/")} dl ${v.dl.join("/")}`).join(" | "));
  for (const dk of process.argv.slice(3)) { const d = days.find((x) => x.d === dk); console.log(dk, d.dow, `W${d.w}.${d.k} d${d.n}`, d.min, "min ::", d.lifts.map((l) => l.n + " [" + l.rx + "]").join(" | ").slice(0, 420), "::", d.notes.map((x) => x.n).join(" / ")); }
})();
