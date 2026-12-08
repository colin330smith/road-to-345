// Year arithmetic with the engine's own rules: every gate at one result, every test made at its target,
// and the post-test reset (next wave's base = 96% of the made lift) applied the way the app applies it.
const E = require("../../engine.js");
const TESTS = [6, 12, 18, 24, 30], day = (w) => new Date(E.sessionDayUTC(w, 4, 5, 0)).toISOString().slice(0, 10);
function run(result, over) {
  let gates = {}; for (let w = 6; w <= 31; w++) gates[w] = { bn: result, sq: result, dl: result };
  let tm = {}; const rows = [];
  for (const T of TESTS) {
    const cb = E.cbFor(T, gates), att = E.testAttempts(cb);
    const made = {}; for (const L of E.LIFTS) made[L] = (over && over[T] && over[T][L]) || att[L].a3;
    rows.push({ T, date: day(T), base: cb, made });
    for (const L of E.LIFTS) { const r = E.applyTestEntry(tm, gates, T, L, "made", made[L], E.sessionDayUTC(T, 4, 5, 0), 0); tm = r.testMax; gates = r.gates; }
  }
  return { rows, gates };
}
const show = (label, r) => { console.log(label); for (const x of r.rows) console.log(`  W${x.T} test ${x.date}: base sq ${x.base.sq} bn ${x.base.bn} dl ${x.base.dl} -> made sq ${x.made.sq} bn ${x.made.bn} dl ${x.made.dl}`); };
const clean = run("clean"); show("EVERY GATE CLEAN, EVERY TEST MADE AT TARGET", clean);
show("EVERY GATE SMALL", run("small"));
console.log("no-reset arithmetic (what the Road card forecast used): W12", JSON.stringify(E.cbFor(12, (() => { const g = {}; for (let w = 6; w <= 31; w++) g[w] = { bn: "clean", sq: "clean", dl: "clean" }; return g; })())), "W18", JSON.stringify(E.cbFor(18, (() => { const g = {}; for (let w = 6; w <= 31; w++) g[w] = { bn: "clean", sq: "clean", dl: "clean" }; return g; })())));
// what Jan 1 has to show for 3/4/5 at the Dec 3, 2027 test on clean gates
const need = {};
for (const [L, goal, lo, hi, step] of [["sq", 405, 300, 380, 2.5], ["bn", 315, 250, 320, 2.5], ["dl", 495, 390, 470, 2.5]]) {
  for (let v = lo; v <= hi; v += step) { const r = run("clean", { 6: { [L]: v } }); if (r.rows[2].made[L] >= goal) { need[L] = v; break; } }
}
console.log("Jan 1 made lifts that put 3/4/5 on the Dec 3, 2027 test with every gate clean:", JSON.stringify(need));
console.log("bases by wave, all clean with resets:"); for (let w = 6; w <= 19; w++) { const c = E.cbFor(w, clean.gates); console.log(`  W${w} ${new Date(E.waveStartUTC(w, 0)).toISOString().slice(0, 10)} sq ${c.sq} bn ${c.bn} dl ${c.dl}`); }
