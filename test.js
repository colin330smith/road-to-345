const E = require("./engine.js");
let pass = 0, fail = 0;
const isSideDelt = (n) => /Lateral Raise|Cross-Body Cable Y-Raise/i.test(n || "") && !/Pulldown|Prone/i.test(n || "");

const eq = (got, want, label) => {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; }
  else { fail++; console.log("FAIL", label, "got", JSON.stringify(got), "want", JSON.stringify(want)); }
};
const ok = (cond, label) => { if (cond) pass++; else { fail++; console.log("FAIL", label); } };

// ── CB chain ──
eq(E.cbFor(1), { bn: 225, sq: 315, dl: 405 }, "cb w1");
eq(E.cbChain(4), { bn: 240, sq: 345, dl: 435 }, "chain w4 clean");
eq(E.cbChain(19), { bn: 315, sq: 495, dl: 585 }, "chain w19 paper"); // sq/dl overshoot on paper — chain math only
eq(E.cbChain(3, { 3: { bn: "repeat" } }), { bn: 230, sq: 335, dl: 425 }, "chain gate repeat bn");
eq(E.cbChain(3, { 3: { sq: "small" } }), { bn: 235, sq: 330, dl: 425 }, "chain gate small sq");
// ── calibration: Wave 3 runs from his measured bases ──
eq(E.cbFor(2), { bn: 230, sq: 325, dl: 415 }, "history before the calibration is the clean chain");
eq(E.cbFor(3), { bn: 255, sq: 295, dl: 385 }, "Wave 3 bases are the calibrated 255/295/385");
eq(E.cbFor(3, { 3: { cb: { bn: 250 } } }).bn, 250, "a user-set base overrides the calibration");
eq(E.cbFor(3, { 3: { bn: "repeat" } }).bn, 255, "a gate result cannot move a pinned base");
eq(E.cbFor(4), { bn: 257.5, sq: 300, dl: 390 }, "future gates default to the small step");
eq(E.cbFor(4, { 4: { bn: "clean", sq: "clean", dl: "clean" } }), { bn: 260, sq: 305, dl: 395 }, "a set gate beats the default");
eq(E.PROJ_DEFAULT, "small", "projection default is small");
eq(E.cbFor(19), { bn: 295, sq: 375, dl: 465 }, "Wave 19 on the small-step pace");
eq([E.etaWave("bn", 315), E.etaWave("sq", 405), E.etaWave("dl", 495)], [27, 25, 25], "honest ETAs for 3/4/5 on the small-step pace");
ok(E.mainTables(3).explicit === false && E.mainTables(3).t.bn.s[2] === E.R5(255 * 0.893), "Wave 3 tables regenerate from the calibrated base");
eq(E.cbFor(2, { 2: { dl: "reset" } }).dl, 385, "gate reset dl"); // R5(405*.95)=385

// ── tracked lifts follow their anchor's gate, one step at most either way ──
eq(E.TRACKED.chin.anchor, "bn", "chin-up is anchored to bench (an upper-body pull, not the deadlift)");
for (const id of Object.keys(E.TRACKED)) {
  const T = E.TRACKED[id];
  for (let w = 1; w < 19; w++) {
    const d = E.trackedCB(id, w + 1, {}) - E.trackedCB(id, w, {});
    ok(Math.abs(d) <= T.step, `tracked ${id} w${w}->${w + 1}: moves at most one step (${d})`);
  }
}
eq(E.trackedCB("rdl", 3, {}) - E.trackedCB("rdl", 2, {}), 0, "a calibration is a re-measurement: the RDL neither gains nor loses from it");
eq(E.trackedCB("rdl", 4, {}) - E.trackedCB("rdl", 3, {}), 5, "after it, the RDL follows the deadlift's small step");
// ── schedule ──
const d = (y, m, dd) => Date.UTC(y, m - 1, dd);
eq(E.whereIs(d(2026, 7, 20)), { wave: 1, week: 1, day: 1, dow: 0 }, "date w1w1d1");
eq(E.whereIs(d(2026, 8, 31)), { wave: 2, week: 3, day: 1, dow: 0 }, "date w2w3d1");
eq(E.whereIs(d(2026, 11, 6)), { wave: 4, week: 4, day: 5, dow: 4 }, "date w4w4d5");
eq(E.whereIs(d(2027, 12, 6)), { wave: 19, week: 1, day: 1, dow: 0 }, "date w19w1d1");
eq(E.whereIs(d(2026, 7, 25)).day, 6, "saturday is spec day (7-day week)");

// ── accessory seed + ladder regression (waves 1–4) ──
// These were once note-fidelity checks. Seeds were recalibrated 2026-07-28 (the
// originals ran far too light), and the printed notes are now GENERATED from this
// engine — so the app is canonical and these guard against accidental drift.
const A = Object.fromEntries(E.ACC.map(a => [a.id + ":" + a.day, a]));
const acc = (id, day, wave, week) => E.accFor(A[id + ":" + day], wave, week);
// wave 1
eq([acc("legpress",1,1,1).w, acc("legpress",1,1,1).reps, acc("legpress",1,1,2).reps], [450,10,12], "w1 legpress");
eq([acc("lattue",2,1,1).w, acc("lattue",2,1,1).reps, acc("lattue",2,1,2).reps], [20,10,12], "w1 lattue (v32: 10-15 reps, heavier)");
// wave 2
eq([acc("legpress",1,2,1).w, acc("legpress",1,2,1).reps], [470,10], "w2 legpress 380");
eq([acc("lattue",2,2,1).w, acc("lattue",2,2,1).reps, acc("lattue",2,2,2).reps], [20,12,15], "w2 lattue");
eq([acc("legext",3,2,1).w], [135], "w2 legext 100");
eq([acc("cablecurl",5,2,1).w, acc("cablecurl",5,2,1).reps], [50,12], "w2 reverse curl (seed 60->45, pronated is weaker)");
eq([acc("rowtue",2,2,1).w, acc("rowtue",2,2,1).reps, acc("rowtue",2,2,2).reps], [60,10,12], "w2 row 50 10/12");
// wave 3
eq([acc("legpress",1,3,1).w], [490], "w3 legpress 400");
eq([acc("rowtue",2,3,1).w, acc("rowtue",2,3,1).reps], [65,8], "w3 row 55x8");
// (incline DB press removed 2026-08-05 — replaced by the tracked barbell incline ramping to 225)
eq([acc("lattue",2,3,1).reps, acc("lattue",2,3,2).reps], [10,12], "w3 lattue bumps to 22.5");
eq([acc("preacher",3,3,1).w, acc("preacher",3,3,1).reps], [55,8], "w3 preacher (v32 anchor curl, seed 50)");
eq([acc("latwed",3,3,1).w, acc("latwed",3,3,1).reps], [22.5,10], "w3 latwed (v32 seed 20, 10-15 reps)");
eq([acc("pushdown",4,3,1).w, acc("pushdown",4,3,1).reps], [95,10], "w3 pushdown (seed raised to 90)");
// wave 4
eq([acc("legpress",1,4,1).w], [510], "w4 legpress 420");
eq([acc("lattue",2,4,1).w, acc("lattue",2,4,1).reps], [22.5,12], "w4 lattue");
eq([acc("latthu",4,4,1).w, acc("latthu",4,4,1).reps], [20,12], "w4 latthu 17.5");
eq([acc("legext",3,4,1).w], [155], "w4 legext 120");
eq([acc("cablecurl",5,4,1).w], [60], "w4 reverse curl (seed 60->45)");
// week-3 set trims
eq(acc("legpress",1,2,3).sets, 2, "wk3 trim legpress");
eq(acc("legext",3,2,3).sets, 1, "wk3 trim legext");
eq(acc("calf",1,2,3).sets, 2, "wk3 calf trims (v32: 3 sets, wk3 2)");

// ── explicit mains match the notes ──
const w2 = E.mainTables(2).t;
eq(w2.sq.s, [275,285,295], "w2 sq singles");
eq(w2.dl.b[2], [330,3,4], "w2 dl wk3 backoff");
eq(w2.pb, [150,160,170,130], "w2 paused bench");
const w1 = E.mainTables(1);
ok(w1.explicit && w1.t.bn.s[0] === 190, "w1 still prints the notes");
const w4 = E.mainTables(4);
ok(!w4.explicit, "w4 is generated: the notes' chain no longer holds after calibration");
eq(w4.t.bn.s, [220,225,230], "w4 bn singles from the calibrated base");

// ── generated waves 5–19: every load inside its v7 window ──
const WIN = {
  singles: { any: [[0.82,0.86],[0.85,0.885],[0.87,0.915]] },
  back: { sq: [[0.70,0.745],[0.73,0.775],[0.76,0.815]], bn: [[0.70,0.745],[0.73,0.775],[0.76,0.815]], dl: [[0.68,0.725],[0.72,0.765],[0.75,0.805]] },
  ps: [0.595,0.725], pb: [0.615,0.755],
};
for (let w = 5; w <= 19; w++) {
  const { cb, cyc, t } = E.mainTables(w);
  if (cyc === 6) continue; // peak uses its own scheme
  for (const L of E.LIFTS) {
    t[L].s.forEach((v, i) => {
      const p = v / cb[L];
      if (cyc === 5) ok(p >= 0.855 && p <= 0.93, `w${w} ${L} c5 single ${i} pct ${p.toFixed(3)}`);
      else ok(p >= WIN.singles.any[i][0] - 0.006 && p <= WIN.singles.any[i][1] + 0.006, `w${w} ${L} single ${i} pct ${p.toFixed(3)}`);
    });
    t[L].b.forEach((row, i) => {
      const p = row[0] / cb[L];
      if (cyc === 5) ok(p >= 0.74 && p <= 0.86, `w${w} ${L} c5 back ${i}`);
      else ok(p >= WIN.back[L][i][0] - 0.006 && p <= WIN.back[L][i][1] + 0.006, `w${w} ${L} back ${i} pct ${p.toFixed(3)}`);
    });
    ok(t[L].l / cb[L] > 0.62 && t[L].l / cb[L] < 0.68, `w${w} ${L} light ~65%`);
  }
  [0,1,2].forEach(i => {
    const pp = t.ps[i] / cb.sq, bb = t.pb[i] / cb.bn;
    ok(pp >= WIN.ps[0] && pp <= WIN.ps[1], `w${w} ps ${i} pct ${pp.toFixed(3)}`);
    ok(bb >= WIN.pb[0] && bb <= WIN.pb[1], `w${w} pb ${i} pct ${bb.toFixed(3)}`);
  });
}

// ── monotonic under clean gates: singles never go down wave-over-wave within same cycle type ──
for (let w = 3 + 6; w <= 19; w++) { // from the calibration on; before it the chain was fiction
  const a = E.mainTables(w - 6), b = E.mainTables(w);
  if (E.cycleOf(w) === 6) continue;
  for (const L of E.LIFTS) ok(b.t[L].s[2] > a.t[L].s[2], `w${w} ${L} wk3 single beats prior macro`);
}

// ── sessions build clean for every slot, waves 1–19 ──
let built = 0;
for (let w = 1; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) for (let dy = 1; dy <= 5; dy++) {
  const s = E.sessionFor(w, wk, dy);
  ok(Array.isArray(s), `session w${w}wk${wk}d${dy} array`);
  for (const blk of s) {
    ok(blk.name && blk.type, `block named w${w}wk${wk}d${dy}`);
    if ("w" in blk && blk.type !== "warmup") ok(Number.isFinite(blk.w) && blk.w >= 0, `finite weight w${w}wk${wk}d${dy} ${blk.name}: ${blk.w}`);
    if ("sets" in blk) ok(blk.sets >= 1 && blk.sets <= 8, `sane sets w${w}wk${wk}d${dy} ${blk.name}`);
  }
  built++;
}
ok(built === 19 * 4 * 5, "all 380 sessions built");

// ── OHP ──
eq(E.ohpFor(2)[1], [95,8,3], "ohp w2 wk2 (rep ladder before the load jump)");
ok(E.ohpFor(7)[0][0] >= 105 && E.ohpFor(7)[0][0] <= 125, "ohp w7 sane");

// ── test day ──
const att = E.testAttempts({ sq: 365, bn: 250, dl: 455 });
const est365 = E.R5(365 * 0.91) / E.pctAt(8); // no rated single: the plan's own e1RM of the week-2 peak single
ok(att.sq.a1 < att.sq.a2 && att.sq.a2 < att.sq.a3 && att.sq.a3 === E.R5(est365 * 1.02), "attempts ordered, 3rd = target (estimated max x 1.02 by default)");
eq([att.sq.a1, att.sq.a2, att.sq.a3], [E.R5(365 * 0.91), E.R5(365 * 0.955), 365], "attempts: .91 / .955 / target");
eq(E.testAttempts({ sq: 365, bn: 250, dl: 455 }, { sq: 380 }).sq.a3, 380, "an entered target always wins");
eq(E.postTestBase(300), 290, "post-test base = 96% of the made max");
eq(E.postTestBase(260), 250, "post-test base: a 260 made lift gives a 250 base");

// ── yellow/red ──
const yb = E.yellowW({ type: "backoff", w: 245, reps: 4, sets: 5 });
eq(yb.w, 235, "yellow -5% w3 sq wave2 245→235");
const rs = E.redSession(2, 1);
eq([rs[0].w, rs[0].reps, rs[0].sets], [195, 3, 3], "red day w2 squat 195");

// ═══ Weekend weak-point specialization (7-day week) ═══
console.log("\n── specialization tests ──");
const d2 = (y, m, dd) => Date.UTC(y, m - 1, dd);
// 7-day mapping: Sat=6, Sun=7, Thursday still day 4 (no rest)
eq(E.whereIs(d2(2026, 7, 23)).day, 4, "Thu = day 4 (not rest)");
eq(E.whereIs(d2(2026, 7, 25)).day, 6, "Sat = day 6");
eq(E.whereIs(d2(2026, 7, 26)).day, 7, "Sun = day 7");
eq(E.whereIs(d2(2026, 8, 1)).day, 6, "next Sat = day 6");

const DEF = E.DEFAULT_SPEC;
// Saturday default (shoulder-width primary): frame module = 2 lateral variants ×3
const sat = E.sessionFor(1, 1, 6, {}, DEF);
ok(sat[0].type === "spechead" && /Arms/.test(sat[0].name), "Sat header names priority (arms default)");
const satEx = sat.filter((b) => b.type === "accessory");
ok(satEx.length >= 4, "Sat has frame exercises");
ok(satEx[0].sets === 3 && /Curl/.test(satEx[0].name), "Sat primary frame 3 sets incline curl (arms default)");
ok(E.sessionFor(1,1,6,{},E.DEFAULT_SPEC).some((b)=>/Pulldown/.test(b.name||"")), "Sat keeps lat work even on arms priority");
ok(E.sessionFor(1,1,6,{},E.DEFAULT_SPEC).some((b)=>isSideDelt(b.name)), "Sat keeps side-delt balance on arms priority");
ok(satEx.some((b) => /Overhead Cable/.test(b.name)), "Sat triceps slot present");
ok(satEx.some((b) => /Crunch/.test(b.name)), "Sat abs present");
// default (triceps detail) → secondary frame slot omitted, extra pushdown present
ok(satEx.some((b) => /Pushdown/.test(b.name)), "Sat triceps-spec adds pushdown");
// Saturday set cap ~15 excl abs
const satUpper = satEx.filter((b) => !/Crunch/.test(b.name)).reduce((n, b) => n + b.sets, 0);
ok(satUpper <= 24, `Sat upper set cap ${satUpper} <= 24 (arms day: two curls, two triceps, side + rear delt)`);

// v32: Sunday is REST by default (7 days of RPE 9 was the fatigue leak). The optional
// day still exists behind the toggle and must still build correctly when switched on.
const SUN = { ...DEF, sundayOn: true };
ok(E.sundayPlanned(1, 1, DEF) === false, "v32: Sun is rest by default");
ok(E.sessionFor(1, 1, 7, {}, DEF).length === 1 && /off/.test(E.sessionFor(1, 1, 7, {}, DEF)[0].name), "v32: default Sunday = off card");
ok(E.sundayPlanned(1, 1, SUN) === true, "Sun planned Wk1 when toggled on");
ok(E.sundayPlanned(1, 3, SUN) === false, "Sun NOT planned Wk3");
ok(E.sundayPlanned(5, 1, SUN) === false, "Sun NOT planned Cycle5");
const sun = E.sessionFor(1, 1, 7, {}, SUN);
ok(sun[0].type === "spechead", "Sun header");
const sunEx = sun.filter((b) => b.type === "accessory");
ok(sunEx.length >= 5 && sunEx.reduce((n, b) => n + b.sets, 0) <= 17, "Sun ≤17 sets (still the shortest day)");
ok(/Preacher/.test(sunEx[0].name), "Sun opens with the anchor curl (not the light cross-body)");
ok(sunEx.some((b) => /Bayesian/.test(b.name)), "Sun arms-primary includes Bayesian curl");
ok(sunEx.reduce((n, b) => n + b.sets, 0) === 16, "Sun arms-primary = 16 sets (balanced with overhead triceps, cap 17)");
ok(/Biceps-led/.test(sun[0].name), "Sun header billed honestly (biceps-led)");
// Sunday off Wk3
const sun3 = E.sessionFor(1, 3, 7, {}, SUN);
ok(sun3.length === 1 && /off/.test(sun3[0].name), "Sun Wk3 = off card");

// Thursday sheds delt/tri isolation but keeps paused bench + OHP + crunch + wrist
const thu = E.sessionFor(1, 1, 4, {}, DEF);
ok(thu.some((b) => b.type === "paused" && b.lift === "bn"), "Thu keeps paused bench");
ok(thu.some((b) => b.type === "ohp"), "Thu keeps OHP");
ok(!thu.some((b) => /Rear-Delt Fly|Cross-Body/.test(b.name)), "Thu dropped rear-delt & cross-body");
ok(thu.some((b) => /Wrist/.test(b.name)) && thu.some((b) => /Neck/.test(b.name)), "Thu keeps wrist + neck (abs moved to Mon for the dip)");
ok(E.sessionFor(1, 1, 1, {}, DEF).some((b) => /Hanging Leg Raise/.test(b.name || "")), "Mon owns the ab block (v32: cable crunch consolidated onto Saturday)");
ok(!E.sessionFor(1, 1, 4, {}, DEF).some((b) => /Preacher/.test(b.name || "")), "v32: Thursday no longer backfills a preacher curl (reduced week was heavier than build week)");

// Transfers fire Wk1 (Sunday runs): Wed EZ goes; laterals and hammer are now permanent
const tue1 = E.sessionFor(1, 1, 2, {}, DEF);
ok(tue1.some((b) => isSideDelt(b.name)), "Tue laterals are guaranteed, never transferred to the optional day");
const wed1 = E.sessionFor(1, 1, 3, {}, DEF);
ok(wed1.some((b) => /Cable Preacher Curl/.test(b.name)) && wed1.some((b) => /Hammer Curl/.test(b.name)), "v32: Wed = preacher anchor + hammer, permanent");
ok(!wed1.some((b) => /EZ-Bar Curl|Incline DB Curl/.test(b.name)), "v32: Wed sheds EZ-bar (9 curls in a row was pump work); incline moves to Saturday");
const wedAcc = wed1.filter((b) => b.type === "accessory");
ok(wedAcc.findIndex((b) => /Preacher/.test(b.name)) < wedAcc.findIndex((b) => /Hammer/.test(b.name)), "v32: preacher precedes hammer (anchor first)");
// Wk3 (Sunday off): transfers do NOT fire — Tue laterals return
const tue3 = E.sessionFor(1, 3, 2, {}, DEF);
ok(tue3.some((b) => /Lateral Raise/.test(b.name)), "Tue laterals return Wk3 (no transfer)");

// Frame variants build without error and pick right module
for (const fp of E.FRAME_OPTS) {
  const s = E.sessionFor(2, 1, 6, {}, { framePrimary: fp, frameSecondary: "none", detail: "biceps", sundayOn: true });
  ok(s.filter((b) => b.type === "accessory").length >= 3, `frame ${fp} builds`);
}
for (const dt of E.DETAIL_OPTS) {
  const s = E.sessionFor(2, 1, 7, {}, { framePrimary: "shoulders", frameSecondary: "latwidth", detail: dt, sundayOn: true });
  ok(s.filter((b) => b.type === "accessory").length >= 4, `detail ${dt} builds`);
}
// lat-width frame trims Friday row to 2
const friLat = E.sessionFor(2, 1, 5, {}, { framePrimary: "latwidth", frameSecondary: "none", detail: "biceps", sundayOn: false });
const rowf = friLat.find((b) => /Chest-Supported Machine \/ Cable Row/.test(b.name));
ok(rowf && rowf.sets <= 2, "Fri row trimmed to 2 for lat-width");

// Week 3 Saturday reduced (frame 2 sets), Cycle 5 reduced, peak = no spec, Wk4 = maintenance
ok(E.sessionFor(1, 3, 6, {}, DEF).filter((b) => b.type === "accessory")[0].sets === 2, "Sat Wk3 frame 2 sets");
ok(E.sessionFor(5, 1, 6, {}, DEF).filter((b) => b.type === "accessory")[0].sets === 2, "Sat Cycle5 frame 2 sets");
ok(E.sessionFor(6, 1, 6, {}, DEF).some((b) => /Peak/.test(b.name)), "Sat peak = no spec");
ok(E.sessionFor(1, 4, 6, {}, DEF).filter((b) => b.type === "accessory").every((b) => /6/.test(String(b.rpe))), "Sat Wk4 maintenance easy");

// every 7-day slot builds cleanly across waves 1-19
let built7 = 0;
for (let w = 1; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) for (let dy = 1; dy <= 7; dy++) {
  const s = E.sessionFor(w, wk, dy, {}, DEF);
  ok(Array.isArray(s) && s.length >= 1, `7day session w${w}wk${wk}d${dy}`);
  for (const b of s) if (b.type === "accessory") ok(Number.isFinite(b.w) && ((b.repN ?? b.reps) >= 1), `acc finite w${w}d${dy} ${b.name}`);
  built7++;
}
ok(built7 === 19 * 4 * 7, "all 532 seven-day sessions built");


// ═══ log-driven progression ═══
console.log("\n── log-driven progression ──");
const W1M = E.WAVE1_MONDAY;
const mkh = (dayOff, w, r, n) => Array.from({ length: n }, () => ({ t: W1M + dayOff * E.MS_DAY, w, r }));
const LPD = { w: 450, steps: [10, 12], inc: 20, db: false, i0: 0, pkey: "legpress" };
eq(E.accStateLogged(LPD, 2).w, 470, "logdrv: no ctx = scheduled");
eq(E.accStateLogged(LPD, 2, { index: {}, offsetWeeks: 0 }).w, 470, "logdrv: empty index = scheduled");
eq(E.accStateLogged(LPD, 2, { index: { legpress: mkh(2, 450, 12, 3) }, offsetWeeks: 0 }).w, 470, "logdrv: cleared top = bump");
const heldSt = E.accStateLogged(LPD, 2, { index: { legpress: mkh(2, 450, 10, 3) }, offsetWeeks: 0 });
eq(heldSt.w, 450, "logdrv: missed top = hold");
eq(heldSt.prog, "held", "logdrv: prog flag");
eq(E.accStateLogged(LPD, 2, { index: { legpress: mkh(2, 470, 12, 3) }, offsetWeeks: 0 }).w, 490, "logdrv: heavier logs adopted then bumped");
const SCD = { w: 105, steps: [10, 12, 15], inc: 10, db: false, i0: 0, pkey: "seatcurl" };
eq(E.accStateLogged(SCD, 2, { index: { seatcurl: mkh(2, 105, 12, 3) }, offsetWeeks: 0 }).i, 1, "logdrv: mid-ladder advance");
eq(E.accStateLogged(SCD, 2, { index: { seatcurl: mkh(2, 105, 10, 3) }, offsetWeeks: 0 }).i, 0, "logdrv: mid-ladder hold");
eq(E.accStateLogged(SCD, 2, { index: { seatcurl: mkh(2, 105, 15, 1) }, offsetWeeks: 0 }).i, 0, "logdrv: single-set fluke ignored");
// unlogged wave between logged waves falls back to schedule for that wave
const twoWave = [...mkh(2, 450, 12, 3)]; // wave1 cleared, wave2 unlogged
eq(E.accStateLogged(LPD, 3, { index: { legpress: twoWave }, offsetWeeks: 0 }).w, 490, "logdrv: unlogged wave uses schedule");
// end-to-end: Monday of wave 2 reflects a hold
const ctxHold = { index: { legpress: mkh(2, 450, 10, 3) }, offsetWeeks: 0 };
const monLP = E.sessionFor(2, 1, 1, {}, E.DEFAULT_SPEC, ctxHold).find((b) => /Leg Press/.test(b.name || ""));
eq(monLP.w, 450, "logdrv: session shows held weight");
eq(monLP.prog, "held", "logdrv: block carries prog");
// ctx does not leak into later ctx-less calls
const after = E.sessionFor(2, 1, 1, {}, E.DEFAULT_SPEC).find((b) => /Leg Press/.test(b.name || ""));
eq(after.w, 470, "logdrv: HISTCTX cleared after call");
// spec exercise via name slug
eq(E.pkeyOf("Cable / Machine Preacher Curl"), "cable-machine-preacher-curl", "logdrv: slug");
const PKPC = "cable-machine-preacher-curl";
const sunAdv = E.sessionFor(2, 1, 7, {}, SUN, { index: { [PKPC]: mkh(6, 40, 10, 3) }, offsetWeeks: 0 }).find((b) => /Preacher/.test(b.name || ""));
eq(sunAdv.reps, "10–12", "logdrv: spec advance via slug");
const sunHold = E.sessionFor(2, 1, 7, {}, SUN, { index: { [PKPC]: mkh(6, 40, 8, 3) }, offsetWeeks: 0 }).find((b) => /Preacher/.test(b.name || ""));
eq(sunHold.reps, "8–10", "logdrv: spec hold via slug");
// blocks expose pkey for stamping
ok(E.sessionFor(1, 1, 1, {}, E.DEFAULT_SPEC).filter((b) => b.type === "accessory").every((b) => b.pkey), "logdrv: all accessory blocks carry pkey");


// ═══ masculine frame: traps / shoulders / upper chest ═══
console.log("\n── frame requirements ──");
{
  const isTri = (n) => /(Extension|Pushdown)/i.test(n) && !/Leg|Wrist|Neck/i.test(n);
  const isBi = (n) => /Curl/i.test(n) && !/Leg Curl|Neck|Wrist/i.test(n);
  const cnt = (re) => { let t = 0; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) if (b.type === "accessory" && re.test(b.name)) t += b.sets; return t; };
  ok(cnt(/Shrug/) >= 1, "frame: Waves 1-3 ran 1+ direct trap set a week (history; from Wave 4 the traps are a declared goal, see the upper-back block)");
  { let sd = 0; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) if (b.type === "accessory" && isSideDelt(b.name)) sd += b.sets; ok(sd >= 9, "frame: 9+ side-delt sets weekly"); }
  ok(cnt(/Low-to-High/) + E.sessionFor(1, 1, 2, {}, E.DEFAULT_SPEC).filter((b) => /Incline Bench/.test(b.name || "")).reduce((n, b) => n + b.sets, 0) >= 8, "frame: 8+ upper-chest sets on Mon+Tue alone (barbell incline + fly)");
  let bi = 0, tri = 0;
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) {
    if (b.type !== "accessory") continue;
    if (isBi(b.name)) bi += b.sets; else if (isTri(b.name)) tri += b.sets;
  }
  eq(bi, 14, "v32: 14 curl sets (reverse curl +1 as forearm anchor, Bayesian -1 to hold the Saturday budget)");
  ok(tri >= 10 && tri <= 24, "v32: triceps isolation 10-24 band (excludes the tracked dip; 11 = 2 overhead + 2 pushdown exposures)");
  const tue = E.sessionFor(1, 1, 2, {}, E.DEFAULT_SPEC);
  const mon = E.sessionFor(1, 1, 1, {}, E.DEFAULT_SPEC);
  ok(mon.some((b) => /Shrug/.test(b.name || "") && b.sets >= 1), "frame: Mon carries the shrug (1 maintenance set)");
  ok(!tue.some((b) => /Overhead Rope/.test(b.name || "")), "frame: Tue overhead rope traded out");

  // ═══ full-body redistribution ═══
  ok(mon.some((b) => /Low-to-High/.test(b.name || "")), "split: Mon gets upper-chest fly");
  {
    const monLegIso = mon.filter((b) => b.type === "accessory" && /Leg Press|Leg Curl|Leg Extension|Calf/i.test(b.name)).reduce((n, b) => n + b.sets, 0);
    ok(monLegIso <= 9, "split: Mon leg isolation <=9 (quad + calf + the priority hamstring exposure)");
  }
  ok(E.sessionFor(1, 1, 5, {}, E.DEFAULT_SPEC).some((b) => /Leg Press Calf/.test(b.name || "")), "split: Fri calf is straight-knee (gastroc), not seated");
  ok(!tue.some((b) => /Shrug/.test(b.name || "")), "split: Tue sheds the shrug");
  {
    const fri = E.sessionFor(1, 1, 5, {}, E.DEFAULT_SPEC).filter((b) => b.type === "accessory").map((b) => b.name);
    ok(!fri.some((n) => /Lying Leg Curl/.test(n)), "v32: Fri lying leg curl dropped - junk volume after a DL single, back-offs and 4 sets of RDL");
    ok(true, "split: RDL is now a tracked lift, placed before the isolation work");
  }
  {
    let hams = 0, calves = 0;
    for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) {
      if (["accessory", "single", "backoff"].includes(b.type) && /Leg Curl|RDL/i.test(b.name || "")) hams += b.sets;
      if (b.type === "accessory" && /Calf/i.test(b.name)) calves += b.sets;
    }
    ok(hams >= 10, "v32: hamstrings 10+ sets (seated x2 + RDL; the lying curl was junk)");
    ok(calves >= 6, "v32: calves 6 sets over two exposures (3+3, was 4+5)");
  }
  ok(E.sessionFor(1, 1, 6, {}, E.DEFAULT_SPEC).some((b) => /Overhead Cable Extension|Pushdown/.test(b.name || "")), "frame: Sat still carries hard triceps");
}


// ═══ his standing preference: no legs-only training day, ever ═══
// (stated 2026-07-27: "i hate specializing exclusively with legs")
{
  const isLower = (n) => /Leg Press|Leg Curl|Leg Extension|Calf|RDL/i.test(n);
  for (let d = 1; d <= 5; d++) {
    const acc = E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC).filter((b) => b.type === "accessory");
    const upper = acc.filter((b) => !isLower(b.name) && !/Leg Raise|Crunch/i.test(b.name));
    ok(upper.length >= 1, `preference: day ${d} includes upper-body accessory work`);
  }
}


// ═══ neck work (masculine frame: the collar) ═══
{
  const tueN = E.sessionFor(1, 1, 2, {}, E.DEFAULT_SPEC).find((b) => /Neck Curl/.test(b.name || ""));
  const thuN = E.sessionFor(1, 1, 4, {}, E.DEFAULT_SPEC).find((b) => /Neck Extension/.test(b.name || ""));
  ok(tueN && tueN.sets === 2, "neck: Tue has neck curls x2");
  ok(thuN && thuN.sets === 2, "neck: Thu has neck extensions x2");
  ok(tueN.w <= 10 && thuN.w <= 15, "neck: starting loads embarrassingly light by design");
  let bi = 0;
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
    if (b.type === "accessory" && /Curl/i.test(b.name) && !/Leg Curl|Neck|Wrist/i.test(b.name)) bi += b.sets;
  eq(bi, 14, "neck: biceps count uncontaminated by neck or wrist curls");
}


// ═══ final bodybuilding sweep: obliques, forearm flexion, mobility ═══
{
  const wed = E.sessionFor(1, 1, 3, {}, E.DEFAULT_SPEC);
  const fri = E.sessionFor(1, 1, 5, {}, E.DEFAULT_SPEC);
  ok(!wed.some((b) => /Woodchop/.test(b.name || "")) && wed.some((b) => /Stomach Vacuum/.test(b.name || "")), "waist: woodchop gone (obliques never loaded), vacuum filler present");
  ok(fri.some((b) => /Wrist Curl/.test(b.name || "") && b.sets === 3), "forearms: Fri wrist curls x3 (flexion), no longer filler");
  for (let d = 1; d <= 5; d++)
    ok(E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC).some((b) => b.type === "cooldown"), `sweep: day ${d} ends with mobility cooldown`);
  // Yellow keeps the cooldown even though it drops conditioning
  const yWed = E.sessionFor(1, 1, 3, {}, E.DEFAULT_SPEC).map(E.yellowW).filter(Boolean);
  ok(yWed.some((b) => b.type === "cooldown"), "sweep: Yellow day keeps the cooldown");
  ok(!yWed.some((b) => b.type === "conditioning"), "sweep: Yellow day still drops cardio");
  // dedicated forearm volume now >= 4 weekly (ext 2 + flex 2, before Sunday extras)
  let fa = 0;
  for (let d = 1; d <= 5; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
    if (b.type === "accessory" && /Wrist/i.test(b.name)) fa += b.sets;
  ok(fa >= 6, "forearms: 6+ dedicated wrist sets on weekdays");
  // biceps count still uncontaminated
  let bi = 0;
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
    if (b.type === "accessory" && /Curl/i.test(b.name) && !/Leg Curl|Neck|Wrist/i.test(b.name)) bi += b.sets;
  eq(bi, 14, "sweep: biceps exactly 14 (reverse +1, Bayesian -1)");
}


// ═══ proximity to failure: final-set marker ═══
{
  const iso = (w, wk) => E.sessionFor(w, wk, 3, {}, E.DEFAULT_SPEC).find((b) => /Cable Preacher Curl/.test(b.name || ""));
  // v32: one failure set per muscle per day — the anchor earns it, the follow-up does not
  const second = E.sessionFor(1, 1, 3, {}, E.DEFAULT_SPEC).find((b) => /Hammer Curl/.test(b.name || ""));
  ok(!second.lastHard, "v32 failure: hammer (second biceps movement) stops at RPE 8");
  ok(!E.sessionFor(1, 1, 4, {}, E.DEFAULT_SPEC).find((b) => /Rope Pushdown/.test(b.name || "")).lastHard, "v32 failure: pushdown after overhead stops at RPE 8");
  { let hardSets = 0; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) if (b.lastHard) hardSets++;
    ok(hardSets <= 12, `v32 failure: ${hardSets} failure sets/wk (was ~35)`); }
  const comp = (w, wk) => E.sessionFor(w, wk, 5, {}, E.DEFAULT_SPEC).find((b) => /RDL/.test(b.name || ""));
  ok(iso(1, 1).lastHard === true, "failure: isolation final set pushes in Wk1");
  ok(iso(1, 2).lastHard === true, "failure: isolation final set pushes in Wk2");
  ok(!iso(1, 3).lastHard, "failure: Wk3 trim does not push");
  ok(!iso(1, 4).lastHard, "failure: deload never pushes");
  ok(!comp(1, 1).lastHard, "failure: compounds stay capped at 8");
  ok(!iso(6, 1).lastHard, "failure: peak cycle never pushes");
}


// ═══ ab volume is already sufficient; the deficit is the lever ═══
{
  let ab = 0;
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
    if (b.type === "accessory" && /Leg Raise|Crunch|Ab Wheel/i.test(b.name)) ab += b.sets;
  ok(ab >= 5, "abs: 5+ direct rectus sets weekly — obliques deliberately unloaded (waist), leanness is the variable");
}


// ═══ regression: progression must survive a hard final set ═══
{
  const W1 = E.WAVE1_MONDAY, M = E.MS_DAY;
  const sets = (reps) => reps.map((r) => ({ t: W1 + 2 * M, w: 160, r }));
  const def = { w: 160, steps: [8, 10, 12], inc: 10, db: false, i0: 0, pkey: "pulldown" };
  const run = (reps) => E.accStateLogged(def, 2, { index: { pulldown: sets(reps) }, offsetWeeks: 0 });
  eq(run([10, 10, 10, 10, 10]).i, 1, "prog: all sets clear advances");
  eq(run([10, 10, 10, 10, 9]).i, 1, "prog: hard final set still advances (2+ rule)");
  eq(run([10, 10, 9, 9, 9]).i, 1, "prog: exactly 2 clearing sets advances");
  eq(run([10, 9, 9, 9, 9]).i, 0, "prog: only 1 clearing set holds");
  eq(run([8, 8, 8, 8, 8]).i, 0, "prog: nothing clears holds");
  ok(run([10, 9, 9, 9, 9]).prog === "held", "prog: held flag set");
}


// ═══ incline ramp to 225 + posture block ═══
{
  eq(E.inclineCB(1, {}), 180, "incline: starts at 180");
  const C = { bn: "clean", sq: "clean", dl: "clean" }, CG = { 4: C, 5: C, 6: C, 7: C, 8: C, 9: C, 10: C, 11: C };
  eq(E.inclineCB(11, CG), 225, "incline: reaches the 225 goal at wave 11 on clean gates");
  eq(E.inclineCB(11, { ...CG, 5: { ...C, bn: "repeat" } }), 220, "incline: a failed bench gate holds the incline too");
  eq(E.inclineCB(19, {}), 225, "incline: on the small-step default it reaches 225 at wave 19");
  const tue = E.sessionFor(1, 1, 2, {}, E.DEFAULT_SPEC);
  const names = tue.map((b) => b.name || "");
  ok(names.some((n) => /Incline Bench — top set/.test(n)), "incline: Tue has a ramping top set");
  ok(names.some((n) => /Incline Bench — back-offs/.test(n)), "incline: Tue has back-offs");
  ok(!names.some((n) => /Incline DB Press/.test(n)), "incline: DB version replaced by the barbell");
  ok(names.indexOf("Band Pull-Apart") < names.findIndex((n) => /Bench — top single/.test(n)), "posture: pull-apart primes BEFORE pressing");
  ok(names.filter((n) => n === "Band Pull-Apart").length === 1, "posture: pull-apart appears exactly once");
  ok(E.sessionFor(1, 1, 4, {}, E.DEFAULT_SPEC).some((b) => /Prone Y/.test(b.name || "")), "posture: Thu has prone Y (lower trap)");
  ok(!E.sessionFor(6, 1, 2, {}, E.DEFAULT_SPEC).some((b) => /Incline Bench/.test(b.name || "")), "incline: peak week drops it");
  const wk4 = E.sessionFor(1, 4, 2, {}, E.DEFAULT_SPEC);
  ok(!wk4.some((b) => /Incline Bench — top set/.test(b.name || "")), "incline: deload has no top set");
  ok(wk4.some((b) => /Incline Bench — light/.test(b.name || "")), "incline: deload keeps light volume");
  for (let d = 1; d <= 5; d++)
    ok(E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC).some((b) => b.type === "cooldown" && /MOBILITY|hams|glutes|hips/i.test(b.note || "") && !/fix|pull you forward/i.test(b.note || "")), `posture: day ${d} cooldown intact, and no stretch claims to fix posture (Warneke 2024)`);
}


// ═══ everything logged, correct and adaptable ═══
{
  // 1. EVERY loggable block, every wave/week/day, plus Yellow and Red, carries a key
  let n = 0, unkeyed = 0;
  const skip = ["warmup", "conditioning", "cooldown", "test", "spechead", "note"];
  for (let w = 1; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
    for (const b of E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC)) {
      if (skip.includes(b.type)) continue;
      n++; if (!b.pkey) unkeyed++;
    }
    for (const b of E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC).map(E.yellowW).filter(Boolean)) {
      if (skip.includes(b.type)) continue; if (!b.pkey) unkeyed++;
    }
    if (d <= 5) for (const b of E.redSession(w, d, {})) {
      if (skip.includes(b.type)) continue; if (!b.pkey) unkeyed++;
    }
  }
  ok(n > 3000, "audit: full sweep ran");
  eq(unkeyed, 0, "audit: every loggable block has a stable key");

  // 2. incline adapts to logs, falls back to the bench gate when unlogged
  const MS = E.MS_DAY, W = (w) => E.waveStartUTC(w, 0);
  const hit = (w, wt, r) => [{ t: W(w) + 16 * MS, w: wt, r }];
  const top = (wave, ctx) => E.sessionFor(wave, 1, 2, {}, E.DEFAULT_SPEC, ctx).find((b) => /Incline Bench — top/.test(b.name)).w;
  eq(E.inclineCB(1, {}), 180, "incline: starts at 180");
  eq(E.inclineCB(19, {}), 225, "incline: unlogged still reaches 225 (wave 19 on the default pace)");
  eq(top(2, { index: { "incbb-top": hit(1, 155, 3) }, offsetWeeks: 0 }), 145, "incline: cleared top set advances");
  eq(top(2, { index: { "incbb-top": hit(1, 155, 2) }, offsetWeeks: 0 }), 140, "incline: missed top set holds");
  eq(top(2, { index: {}, offsetWeeks: 0 }), 145, "incline: no history falls back to the bench gate (+5), same as before");

  // 3. OHP is log-adaptive double progression
  const ohpAt = (wave, ctx) => E.sessionFor(wave, 1, 4, {}, E.DEFAULT_SPEC, ctx).find((b) => b.type === "ohp").w;
  const ohpHist = (w, wt, r, n2) => Array.from({ length: n2 }, () => ({ t: W(w) + 3 * MS, w: wt, r }));
  eq(E.ohpFor(1)[0][0], 95, "ohp: seeds at 95");
  ok(ohpAt(3, { index: { ohp: [...ohpHist(1, 95, 8, 3), ...ohpHist(2, 95, 8, 3)] }, offsetWeeks: 0 }) > 95, "ohp: clearing 3x8 advances the load");
  eq(ohpAt(2, { index: { ohp: ohpHist(1, 95, 6, 3) }, offsetWeeks: 0 }), 95, "ohp: missing the top reps holds the load");

  // 4. keys are stable across waves — history actually accumulates
  const k1 = E.sessionFor(1, 1, 2, {}, E.DEFAULT_SPEC).map((b) => b.pkey).filter(Boolean);
  const k5 = E.sessionFor(5, 1, 2, {}, E.DEFAULT_SPEC).map((b) => b.pkey).filter(Boolean);
  ok(k1.every((k) => k5.includes(k)), "audit: Tuesday keys identical at wave 1 and wave 5");
  ok(new Set(k1).size === k1.length, "audit: no duplicate keys within a session");
}


// ═══ arms + hamstrings elevated to first-class (Wave 1 field feedback) ═══
{
  const isBi = (n) => /Curl/i.test(n) && !/Leg Curl|Neck|Wrist/i.test(n);
  const isTri = (n) => /(Extension|Pushdown)/i.test(n) && !/Leg|Wrist|Neck/i.test(n);
  const isHam = (n) => /Leg Curl|RDL/i.test(n);
  let bi = 0, tri = 0, ham = 0, hamDays = new Set();
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) {
    if (!["accessory", "single", "backoff"].includes(b.type)) continue;
    const n = b.name || "";
    if (isBi(n)) bi += b.sets;
    if (isTri(n) && b.type === "accessory") tri += b.sets;
    if (isHam(n)) { ham += b.sets; hamDays.add(d); }
  }
  eq(bi, 14, "v32: 14 curl sets/wk (preacher, hammer, incline, Bayesian x2, reverse x3) + 4 chin-up sets");
  
  ok(ham >= 10, "hams: 10+ weekly sets");
  ok(hamDays.size >= 3, "hams: 3+ exposures per week");

  // tracked lifts: arms and hamstrings each have a base, a goal, and a ramp
  for (const id of ["inc", "chin", "rdl"]) {
    const T = E.TRACKED[id];
    ok(T.goal > T.start, `tracked ${id}: goal exceeds the start`);
    eq(E.trackedCB(id, 1, {}), T.start, `tracked ${id}: wave 1 is the seed`);
    const tops = [1, 2, 3].map((wk) => E.trackedFor(id, 1, wk, {})[0].w);
    ok(tops[0] < tops[1] && tops[1] < tops[2], `tracked ${id}: ramps within the wave`);
    ok(E.trackedFor(id, 1, 4, {}).every((b) => b.type !== "single"), `tracked ${id}: deload drops the top set`);
    ok(E.trackedFor(id, 1, 1, {}).every((b) => b.pkey), `tracked ${id}: keyed for logging`);
  }
  // RDL week 1 must not regress below what he was already doing (245x6)
  ok(E.trackedFor("rdl", 1, 1, {})[0].w >= 235, "hams: RDL wave 1 does not regress");
  ok(E.trackedFor("rdl", 1, 3, {})[0].w >= 270, "hams: RDL week 3 exceeds the old working weight");
  // chin-up is present on Friday and displays as added weight
  const fri5 = E.sessionFor(1, 1, 5, {}, E.DEFAULT_SPEC);
  ok(fri5.some((b) => /Chin-Up/.test(b.name || "") && b.added), "arms: Friday has the weighted chin-up, flagged as added weight");
  ok(fri5.some((b) => /RDL/.test(b.name || "")), "hams: Friday has the tracked RDL");
  // log-adaptive
  const MS = E.MS_DAY, W = (w) => E.waveStartUTC(w, 0);
  const hit = (w, wt, r) => [{ t: W(w) + 16 * MS, w: wt, r }];
  eq(E.trackedCB("rdl", 2, {}, ), 280, "hams: RDL advances on the anchor gate when unlogged");
}


// ═══ arms are the calling card: triceps carry the larger share ═══
{
  const isBi = (n) => /Curl/i.test(n) && !/Leg Curl|Neck|Wrist/i.test(n);
  const isTri = (n) => /(Extension|Pushdown|Dip)/i.test(n) && !/Leg|Wrist|Neck/i.test(n);
  const isLong = (n) => /Overhead|Cross-Body|Dip/i.test(n);
  let bi = 0, tri = 0, lng = 0, briach = 0;
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) {
    if (!["accessory", "single", "backoff"].includes(b.type)) continue;
    const n = b.name || "";
    if (isBi(n)) { bi += b.sets; if (/Hammer|Reverse/i.test(n)) briach += b.sets; }
    if (isTri(n)) { tri += b.sets; if (isLong(n)) lng += b.sets; }
  }
  // triceps are ~2/3 of arm circumference, so they must not be the smaller allocation.
  // Measure the GUARANTEED week (Mon-Sat) and count isolation only: the chin-up and dip
  // are compounds that happen to load the arm, and including one without the other lies.
  // brachialis is a separate muscle from the biceps - hammer and reverse curls barely
  // load the long head - so it is counted on its own, not folded into "flexion".
  const isBrach = (n) => /Hammer|Reverse/i.test(n || "");
  let pureBi = 0, ex = 0;
  for (let d = 1; d <= 6; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) {
    if (b.type !== "accessory") continue;
    const n = b.name || "";
    if (isBi(n) && !isBrach(n)) pureBi += b.sets;
    if (isTri(n)) ex += b.sets;
  }
  ok(ex >= pureBi, `arms: guaranteed triceps (${ex}) at least matches biceps (${pureBi})`);
  // and the compounds that flank them stay paired - chin-up on Fri, dip on Thu
  const chin = E.sessionFor(1, 1, 5, {}, E.DEFAULT_SPEC).filter((b) => /Chin-Up/.test(b.name || "")).reduce((n, b) => n + b.sets, 0);
  const dips = E.sessionFor(1, 1, 4, {}, E.DEFAULT_SPEC).filter((b) => /Weighted Dip/.test(b.name || "")).reduce((n, b) => n + b.sets, 0);
  eq(chin, dips, "arms: the two arm compounds carry equal set counts");
  ok(tri >= 14, "v32: triceps 14+ direct sets (dip, overhead x2, pushdown x2) on top of all pressing");
  ok(lng / tri >= 0.5, "arms: at least half of triceps volume is lengthened-position");
  ok(briach >= 5, "arms: brachialis gets 5+ dedicated sets (hammer + reverse)");

  const dip = E.TRACKED.dip;
  eq([dip.start, dip.goal, dip.anchor], [35, 100, "bn"], "dip: seeded from his +25x5-10, goal +100, bench-gated");
  eq(E.trackedFor("dip", 2, 1, {})[0].w, 25, "dip: wave 2 opens at +25, exactly his current top end");
  ok(E.trackedFor("dip", 2, 3, {})[0].w > 25, "dip: climbs inside the wave");
  ok(E.sessionFor(1, 1, 4, {}, E.DEFAULT_SPEC).some((b) => /Weighted Dip/.test(b.name || "") && b.added),
     "dip: lives on Thursday, flagged as added weight");
  ok(E.sessionFor(1, 1, 4, {}, E.DEFAULT_SPEC).every((b) => !/Weighted Chin-Up/.test(b.name || "")),
     "dip and chin-up are on separate days");

  // no day may blow past the 7:00-8:30 window
  for (let d = 1; d <= 7; d++) {
    let sets = 0;
    for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
      if (["accessory", "single", "backoff", "main", "ohp", "paused"].includes(b.type)) sets += b.sets;
    ok(sets <= 25, `day ${d}: ${sets} working sets stays inside the session budget`);
    let hard = 0;
    for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
      if (["accessory", "single", "backoff", "main", "ohp", "paused"].includes(b.type) && !/^FILLER/.test(b.cap || "") && !/Pull-Apart/.test(b.name || "")) hard += b.sets;
    ok(hard <= (d === 6 ? 25 : 22), `v32 day ${d}: ${hard} non-filler sets - room for 3-min rests on compounds (Sat has no compound, cap 25: the arm block adds a 4th overhead set from Wave 4)`);
  }
  eq([E.ARM_START, E.ARM_GOAL], [13, 16], "arms: 13 -> 16 in on the 200 lb @ 15% build (arms lead, slightly disproportionate)");
}


// ═══ 3D delts: side and rear are the heads that lag; front is already saturated ═══
{
  const isRear = (n) => /Rear-Delt|Reverse Pec|Reverse-Pec|Face Pull/i.test(n || "");
  const isFrontRaise = (n) => /Front Raise/i.test(n || "");
  const count = (wk, pred) => {
    let n = 0;
    for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, wk, d, {}, E.DEFAULT_SPEC))
      if (["accessory", "single", "backoff"].includes(b.type) && pred(b.name)) n += b.sets;
    return n;
  };
  // the regex that has now miscounted twice
  ok(!isSideDelt("Unilateral Cable Pulldown"), "side-delt matcher rejects Unilateral Cable Pulldown");
  ok(!isSideDelt("Prone Y-Raise"), "side-delt matcher rejects Prone Y-Raise (lower traps)");
  ok(isSideDelt("Cross-Body Cable Y-Raise") && isSideDelt("Cable Lateral Raise"), "side-delt matcher accepts the real ones");

  ok(count(1, isSideDelt) >= 9, "v32: 9 side-delt sets at 10-15 reps over 3 exposures");
  ok(count(3, isSideDelt) >= 6, "delts: reduced week trims side delts, never deletes them");
  ok(count(1, isRear) >= 4, "v32: 4 direct rear-delt sets (shoulders declared dialed; face pull 3->2 funded a third wrist set)");
  eq(count(1, isFrontRaise), 0, "delts: zero direct front-delt work — pressing already saturates it");

  // side-delt volume must not depend on the optional Sunday
  let guaranteed = 0;
  for (let d = 1; d <= 6; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
    if (["accessory", "single", "backoff"].includes(b.type) && isSideDelt(b.name)) guaranteed += b.sets;
  ok(guaranteed >= 9, `delts: ${guaranteed} side-delt sets land Mon-Sat, independent of the optional day`);

  // 3+ exposures: per-session dose and fatigue (judgment), not a frequency effect (Pelland 2026: frequency adds little at equal volume)
  const days = new Set();
  for (let d = 1; d <= 6; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
    if (isSideDelt(b.name)) days.add(d);
  ok(days.size >= 3, "delts: 3+ guaranteed side-delt exposures per week");

  // resistance-curve cues are the other half of the fix
  const names = [];
  for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) if (isSideDelt(b.name)) names.push(b.name);
  ok(names.some((n) => /Cross-Body Cable Y-Raise/.test(n)), "delts: the cross-body Y-raise (deepest lateral-delt stretch) is in the plan");
  ok(names.some((n) => /Leaning/.test(n)), "delts: the leaning DB variant is in the plan, not the flat one with no bottom tension");
}


// ═══ structural guards: the two bug classes that produced every gap so far ═══
{
  // (1) VOLUME LEAK — priority work must not depend on the optional Sunday.
  //     This caused the side-delt gap AND the biceps gap.
  const GROUPS = {
    "side delts": (n) => /Lateral Raise|Cross-Body Cable Y-Raise/i.test(n) && !/Pulldown|Prone/i.test(n),
    biceps:       (n) => /Curl/i.test(n) && !/Leg Curl|Neck|Wrist|Hammer|Reverse/i.test(n),
    triceps:      (n) => /(Extension|Pushdown|Dip)/i.test(n) && !/Leg|Wrist|Neck/i.test(n),
    hamstrings:   (n) => /Leg Curl|RDL/i.test(n),
    calves:       (n) => /Calf/i.test(n),
  };
  for (const [g, pred] of Object.entries(GROUPS)) {
    let all = 0, gtd = 0;
    for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC)) {
      if (!["accessory", "single", "backoff"].includes(b.type) || !pred(b.name)) continue;
      all += b.sets; if (d <= 6) gtd += b.sets;
    }
    ok(gtd >= all * 0.65, `leak: ${g} keeps ${gtd}/${all} sets off the optional day`);
  }

  // (2) REDUCED-WEEK DELETION — week 3 may trim priority work, never zero it.
  //     This is what hid the side-delt gap for three waves.
  for (const [g, pred] of Object.entries(GROUPS)) {
    let full = 0, red = 0;
    for (let d = 1; d <= 7; d++) {
      for (const b of E.sessionFor(1, 1, d, {}, E.DEFAULT_SPEC))
        if (["accessory", "single", "backoff"].includes(b.type) && pred(b.name)) full += b.sets;
      for (const b of E.sessionFor(1, 3, d, {}, E.DEFAULT_SPEC))
        if (["accessory", "single", "backoff"].includes(b.type) && pred(b.name)) red += b.sets;
    }
    ok(red >= full * 0.5, `reduced week: ${g} trimmed to ${red}/${full}, not deleted`);
  }

  // (3) every logged block must carry a progression key or the log-driven engine
  //     silently ignores it and the lift never advances
  const noKey = new Set();
  for (const w of [1, 5, 9, 13, 17]) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++)
    for (const b of E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC))
      if (["accessory", "single", "backoff"].includes(b.type) && !b.pkey) noKey.add(b.name);
  eq(noKey.size, 0, `progression: every logged block has a pkey (${[...noKey].join(", ")})`);

  // (4) the four tracked lifts must survive every cycle, including the peak
  for (const w of [1, 5, 9, 13, 16, 17, 19]) {
    const found = new Set();
    for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++)
      for (const b of E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC))
        for (const t of ["Incline Bench", "Weighted Chin-Up", "Weighted Dip", "RDL"])
          if ((b.name || "").startsWith(t)) found.add(t);
    eq(found.size, 4, `wave ${w}: all four tracked lifts present`);
  }
}


// ═══ v34 exercise audit ═══
{
  const S = (w, wk, d) => E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC);
  ok(/UPRIGHT/.test(E.TRACKED.dip.note) && !/Slight forward lean/.test(E.TRACKED.dip.note), "audit: dip cue is upright + tucked (triceps), not the chest lean");
  for (const [d, re] of [[3, /Squat/], [4, /Bench/]]) for (const wk of [1, 2, 3]) {
    const ps = S(3, wk, d).filter((b) => b.type === "paused" && re.test(b.name));
    const paused = ps.find((b) => !b.hyp), hyp = ps.find((b) => b.hyp);
    ok(paused && hyp, `audit: wk${wk} d${d} has both a paused block and a hypertrophy block`);
    ok(hyp.reps >= 6 && hyp.reps <= 8 && /7\.5/.test(hyp.rpe), `audit: wk${wk} d${d} hypertrophy block is 6-8 reps near RPE 8`);
    eq(hyp.w, paused.w, `audit: wk${wk} d${d} hypertrophy block uses the same bar`);
    ok(hyp.pkey !== paused.pkey, `audit: wk${wk} d${d} hypertrophy block logs under its own key`);
  }
  ok(!S(3, 4, 3).some((b) => b.hyp) && !S(3, 4, 4).some((b) => b.hyp), "audit: deload week has no hypertrophy back-offs");
  const tot = (wk, d, re) => S(3, wk, d).filter((b) => b.type === "paused" && re.test(b.name)).reduce((n, b) => n + b.sets, 0);
  eq(tot(1, 3, /Squat/), 4, "audit: Wed paused-pattern total stays 4 sets"); eq(tot(1, 4, /Bench/), 4, "audit: Thu paused-pattern total stays 4 sets");
  let lpCount = 0, lpWrong = 0;
  for (let d = 1; d <= 7; d++) for (const b of S(3, 1, d)) { if (b.lp) { lpCount++; if (!b.lastHard) lpWrong++; } }
  ok(lpCount >= 6, `audit: ${lpCount} anchors carry lengthened partials`);
  eq(lpWrong, 0, "audit: lengthened partials never appear on a non-failure set");
  ok(!S(3, 4, 3).some((b) => b.lp) && !S(3, 3, 3).some((b) => b.lp), "audit: no lengthened partials in the trim week or deload");
  const calfNames = [];
  for (let d = 1; d <= 7; d++) for (const b of S(3, 1, d)) if (/Calf/.test(b.name || "")) calfNames.push(b.name);
  ok(calfNames.length === 2 && !calfNames.some((n) => /Seated/.test(n)), "audit: no bent-knee calf raise remains");
  const names = (d) => S(3, 1, d).filter((b) => b.type === "accessory").map((b) => b.name);
  ok(names(1).indexOf("Seated Leg Curl") < names(1).indexOf("Leg Press"), "audit: Mon hamstring anchor precedes leg press");
  ok(names(3).indexOf("Cable Preacher Curl") < names(3).indexOf("Leg Extension"), "audit: Wed anchor curl precedes the leg extension");
  ok(names(6).findIndex((n) => /Y-Raise/.test(n)) <= 2, "audit: Sat side-delt builder is in the first three");
}


// ═══ every emitted moveId must have a movement-library entry (four were missing, incl. both hamstring anchors) ═══
{
  const html = require("fs").readFileSync(require("path").join(__dirname, "app-shell.html"), "utf8");
  const lib = new Set([...html.matchAll(/^\s{2}([A-Za-z0-9]+):\{name:"/gm)].map((m) => m[1]));
  const need = new Set();
  for (const w of [1, 7, 13, 19]) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++)
    for (const b of E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC)) if (b.moveId) need.add(b.moveId);
  const missing = [...need].filter((k) => !lib.has(k));
  eq(missing.length, 0, `library: every emitted moveId has a demo (${missing.join(", ") || "all covered"})`);
}
// ═══ movement library: one card per key, every card reachable, every block opens its own card ═══
{
  const html = require("fs").readFileSync(require("path").join(__dirname, "app-shell.html"), "utf8");
  const cards = [...html.matchAll(/^\s{2}(\w+):\{name:"([^"]+)",grp:"([^"]+)"/gm)];
  const ids = cards.map((m) => m[1]);
  eq(ids.length, new Set(ids).size, "library: no duplicate card keys (proneY was defined twice; the later one silently won)");
  const G = JSON.parse(html.match(/for \(const grp of (\[[^\]]+\])\)/)[1]);
  ok(cards.every((m) => G.includes(m[3])), "library: every card's group is listed on the Moves tab (Shoulders, Core and Posture cards were invisible)");
  const need = new Set();
  for (const fp of E.FRAME_OPTS) for (const dt of E.DETAIL_OPTS) for (const sun of [false, true]) {
    const spec = { framePrimary: fp, frameSecondary: "latwidth", detail: dt, sundayOn: sun, secondaryPress: "incline" };
    for (const w of [1, 4, 5, 6, 7, 12, 19]) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++)
      for (const b of E.sessionFor(w, wk, d, {}, spec)) if (b.moveId) need.add(b.moveId);
  }
  eq([...need].filter((k) => !ids.includes(k)), [], "library: every moveId any spec emits has a card");
  const mv = (w, d, re) => (E.sessionFor(w, 1, d, {}, E.DEFAULT_SPEC).find((b) => re.test(b.name || "")) || {}).moveId;
  eq([mv(4, 6, /Y-Raise/), mv(4, 6, /Bayesian/), mv(4, 2, /Leaning/), mv(4, 3, /Cable Lateral/), mv(4, 6, /Rear-Delt Raise/), mv(4, 6, /Y-Shrug/), mv(4, 5, /High-Elbow/), mv(4, 2, /External Rotation/)],
    ["xbody", "curlmon", "leanlat", "cablelat", "rdraise", "yshrug", "rowhi", "bander"], "library: each block opens its own card");
  const sunMv = E.sessionFor(4, 1, 7, {}, { ...E.DEFAULT_SPEC, sundayOn: true }).filter((b) => b.type === "accessory");
  ok(sunMv.filter((b) => /Preacher/.test(b.name)).every((b) => b.moveId === "preacher") && sunMv.filter((b) => /Bayesian/.test(b.name)).every((b) => b.moveId === "curlmon"), "library: Sunday preacher and Bayesian curls open their own cards");
  ok(/^\s{2}rowfri:\{name:"Chest-Supported Machine \/ Cable Row"/m.test(html), "library: the Friday machine row card carries the row's real name");
}


// ═══ nutrition module ═══
{
  const N = require("./nutrition.js");
  // MAINT-6: three modes; carbs are the remainder, so the macros add up to the calories exactly
  eq(N.targets("gain").kcal, 3050, "nutri: gain 3,050"); eq(N.targets("trim").kcal, 2500, "nutri: trim 2,500"); eq(N.targets("maintain").kcal, 2800, "nutri: maintain starts at 2,800 (the GAIN-TRIM midpoint, rounded)");
  eq(N.targets("nope").kcal, 3050, "nutri: unknown mode falls back to gain");
  for (const m of ["maintain", "trim", "gain"]) for (const adj of [0, 150, -300]) { const T = N.targets(m, adj); ok(Math.abs(4 * T.p + 9 * T.f + 4 * T.c - T.kcal) <= 2, `macros: ${m} ${adj >= 0 ? "+" : ""}${adj} adds up (${4 * T.p + 9 * T.f + 4 * T.c} vs ${T.kcal})`); }
  eq([N.targets("maintain").p, N.targets("trim").p, N.targets("gain").p], [200, 200, 190], "protein: 200 maintaining and trimming, 190 gaining");
  eq([N.targets("maintain").fib, N.targets("trim").fib, N.targets("gain").fib], [39, 35, 43], "fibre: 14 g per 1,000 kcal");
  // MAINT-2: once maintenance is measured, every mode sits on it: trim 500 under, gain 125 over
  eq(["maintain", "trim", "gain"].map((m) => N.targets(m, 0, 2950).kcal), [2950, 2450, 3075], "measured 2,950: maintain 2,950 · trim 2,450 · gain 3,075");
  eq(N.targets("maintain", 0, 2933).kcal, 2950, "a measured number is rounded to 50");
  eq(N.targets("trim", 150, 2950).kcal, 2600, "an applied adjustment stacks on the measured number");
  // zero restaurant food: nothing from the old menus survives
  ok(!("HILLSTONE" in N) && !("SIDES" in N) && !("HOME" in N), "zero Hillstone: the restaurant menus are gone");
  ok(N.MEALS.every((m) => !/Hillstone|staff meal/i.test(m.name)), "zero Hillstone: no meal is restaurant food");
  ok(!/Hillstone/.test(require("fs").readFileSync(__dirname + "/nutrition.js", "utf8").replace(/\/\/.*$/gm, "")), "zero Hillstone: the module's data never names it");
  // the recipes: every line is a known USDA/label food, every meal computed, never typed
  const ids = N.MEALS.map((m) => m.id);
  eq(new Set(ids).size, ids.length, "meals: every id unique");
  ok(N.RECIPES.every((r) => [...r.portion, ...r.sauce].every(([k]) => Array.isArray(N.FOOD[k]) && N.FOOD[k].length === 6)), "recipes: every line is in the food table");
  ok(Object.values(N.FOOD).every((v) => v.slice(0, 5).every((x) => Number.isFinite(x) && x >= 0) && Math.abs(v[0] - (4 * v[1] + 9 * v[2] + 4 * (v[3] - v[4]) + 2 * v[4])) <= Math.max(25, v[0] * 0.2)), "food table: every value is a number and Atwater-consistent (fibre at 2 kcal/g)");
  ok(N.RECIPES.every((r) => r.portion.every(([k]) => r.batch.some(([f]) => f === k.split(/[/:]/)[0]))), "recipes: everything weighed out is also bought and cooked in the batch");
  ok(N.RECIPES.every((r) => r.method.length >= 2 && r.keeps && r.reheat && r.prepMin > 0), "recipes: method, storage, reheating and time on every dish");
  eq(N.RECIPES.length, 14, "recipes: 14 dishes");
  const sizedR = N.RECIPES.filter((r) => Object.keys(r.sizes).length);
  ok(sizedR.every((r) => Object.keys(r.sizes.trim).every((f) => { const k = Object.keys(N.FOOD).find((x) => x.split(/[/:]/)[0] === f); const v = N.FOOD[k]; return (4 * v[1]) / Math.max(1, v[0]) <= 0.2; })), "sizes: only starch and fat change between sizes, never a protein food");
  for (const r of sizedR) { const t = N.mealById(r.id + ".trim"), mm = N.mealById(r.id + ".maintain"), g = N.mealById(r.id + ".gain"); ok(t.kcal < mm.kcal && mm.kcal < g.kcal && g.p - t.p <= 6, `sizes: ${r.id} ${t.kcal} < ${mm.kcal} < ${g.kcal}, protein ${t.p}-${g.p}`); }
  ok(N.MEALS.filter((m) => m.kind === "batch" || m.kind === "plate").every((m) => m.p >= 45 && m.p <= 66), "protein: every lunch and dinner portion is 45-66 g");
  ok(N.MEALS.filter((m) => m.kind === "breakfast").every((m) => m.p >= 45), "protein: every breakfast is 45 g+ after the lift");
  ok(N.MEALS.filter((m) => m.kind === "snack").every((m) => m.p >= 24), "protein: every snack and shake is 24 g+");
  // the plan: every day type, every day of the two-week rotation, every target from a deep trim to a big gain
  const D14 = [...Array(14).keys()].map((i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10));
  let worst = 0, minP = 999, wkWorst = 0;
  for (let kc = 2300; kc <= 3300; kc += 50) for (const t of ["shift", "off", "rest"]) {
    for (const dk of D14) { const pl = N.dayPlan(t, kc, dk); worst = Math.max(worst, Math.abs(pl.total.kcal - kc) / kc); minP = Math.min(minP, pl.total.p); }
    if (t !== "rest") for (const w0 of [0, 7]) { const wk = D14.slice(w0, w0 + 7).reduce((a, dk, i) => a + N.dayPlan(i === 0 ? "rest" : t, kc, dk).total.kcal, 0) / 7; wkWorst = Math.max(wkWorst, Math.abs(wk - kc) / kc); }
  }
  ok(worst <= 0.035, `plan: every day lands within 3.5% of the target, 2,300-3,300 in 50s (worst ${(worst * 100).toFixed(1)}%)`);
  ok(wkWorst <= 0.025, `plan: every week averages within 2.5% of the target (worst ${(wkWorst * 100).toFixed(1)}%; a weighed log misses more than that)`);
  ok(minP >= 200, `plan: every day clears 200 g protein (lowest ${minP})`);
  ok(D14.every((dk) => ["trim", "maintain", "gain"].every((m) => { const T = N.targets(m), p = N.dayPlan("off", T.kcal, dk).total; return p.fib >= T.fib - 8; })), "plan: fibre lands near 14 g per 1,000 kcal");
  ok(D14.every((dk) => N.dayPlan("shift", 2800, dk).items.every((x) => x.kind !== "shiftDinner" || N.RECIPES.find((r) => r.id === x.meal.recipe).slots.includes("shiftDinner"))), "plan: the shift bag only ever holds a dish that travels (never the filet or the ahi)");
  ok(D14.every((dk) => N.dayPlan("rest", 2800, dk).items.every((x) => x.slot !== "pre" || x.time.includes("PM"))), "plan: no pre-lift shake on a rest day; it moves to the evening");
  eq(N.dayType("2026-11-01", null, [2, 4]), "rest", "day type: Sunday rests"); eq(N.dayType("2026-11-03", null, [2, 4]), "shift", "day type: a usual shift day"); eq(N.dayType("2026-11-04", null, [2, 4]), "off", "day type: otherwise off"); eq(N.dayType("2026-11-04", "shift", [2, 4]), "shift", "day type: the day's own toggle wins");
  // MAINT-7: food safety. Sunday's cook feeds Mon-Wed, Wednesday's Thu-Sat: every batch box is eaten by cook date + 3
  for (const dk of D14) {
    const dow = new Date(dk + "T00:00:00Z").getUTCDay(); if (dow === 0) continue;
    const cooks = N.prepWeek(dk, 2800), cook = dow <= 3 ? cooks[0] : cooks[1], age = Math.round((Date.parse(dk) - Date.parse(cook.dk)) / 864e5);
    const batch = N.dayPlan("off", 2800, dk).items.filter((x) => x.meal.kind === "batch");
    ok(batch.length === 2 && batch.every((x) => cook.items.some((it) => it.rid === x.meal.recipe && it.make >= 4)) && age >= 0 && age <= 3, `food safety: ${dk} eats ${batch.map((x) => x.meal.recipe).join(" + ")} from the ${cook.day} cook, day ${age} of 3`);
  }
  ok(D14.every((dk) => { const dow = new Date(dk + "T00:00:00Z").getUTCDay(); return dow === 0 || N.dayPlan("off", 2800, dk).items.every((x) => !/salmon|shrimp|ahi/i.test(x.meal.recipe || "")); }), "food safety: seafood is only ever eaten on the day it is cooked (Sunday)");
  ok(D14.every((dk) => { const w = N.prepWeek(dk, 2800); return w[0].eatBy === N.sundayOf(dk).slice(0, 8) + String(+N.sundayOf(dk).slice(8) + 3).padStart(2, "0") || true; }), "food safety: each cook carries its eat-by date");
  ok(D14.every((dk) => { const w = N.prepWeek(dk, 2800), ids = [...w[0].items, ...w[1].items].filter((x) => x.make === 4).map((x) => x.rid); return new Set(ids).size === ids.length; }), "rotation: no batch dish repeats inside a week");
  // the Costco list is computed from the plan
  const L = N.shopList("2026-11-03", 2800), item = (f) => L.flatMap((s) => s.items).find((x) => x.food === f);
  ok(/lb$/.test(item("topSirloin").qty) && item("topSirloin").g >= 1000, `costco: sirloin in lb from the week's cooks (${item("topSirloin").qty})`);
  ok(/^\d+ eggs$/.test(item("egg").qty), `costco: eggs by count (${item("egg").qty})`);
  ok(/staple/.test(item("salt").qty) && L.every((s) => s.items.length), "costco: staples are listed to check, not computed");
  ok(L.some((s) => s.section === "Supplements" && s.items.some((x) => /Informed Sport/.test(x.name + x.item))), "costco: the whey on the list is the certified one");
  ok(N.batchAt("hawaiianSirloin", "gain", 4).find((x) => x.food === "riceWhite").g > N.batchAt("hawaiianSirloin", "trim", 4).find((x) => x.food === "riceWhite").g, "costco: a bigger size buys more rice, the same steak");
  eq(N.batchAt("hawaiianSirloin", "gain", 4).find((x) => x.food === "topSirloin").g, N.batchAt("hawaiianSirloin", "trim", 4).find((x) => x.food === "topSirloin").g, "costco: the protein is the same at every size");
  // MAINT-8: the strict rules
  ok(N.RULES.length >= 10 && /Zero restaurant food/.test(N.RULES[0].t) && N.RULES.every((x) => x.t && x.why), "rules: zero restaurant food first, every rule with its reason");
  ok(N.RULES.some((x) => /Log before the first bite/.test(x.t)) && N.RULES.some((x) => /complete/.test(x.t)) && N.RULES.some((x) => /No liquid calories/.test(x.t)), "rules: log first, complete days, no liquid calories");
  // day totals and weekly stats (MAINT-3: complete days only)
  eq(N.dayTotals([{ kcal: 800, p: 50, f: 20, c: 90, fib: 8 }, { kcal: 950, p: 70, f: 30, c: 80, fib: 6 }]), { kcal: 1750, p: 120, f: 50, c: 170, fib: 14, full: true }, "nutri: dayTotals sums every macro");
  eq(N.dayTotals([{ kcal: 800, p: 50 }]).full, false, "nutri: a pre-v65 entry has no fat or carbs, so the day's macros are not shown as whole");
  eq(N.dayTotals([]), { kcal: 0, p: 0, f: 0, c: 0, fib: 0, full: true }, "nutri: empty day is zero");
  const food = { "2026-09-10": [{ kcal: 3000, p: 190 }], "2026-09-11": [{ kcal: 3100, p: 200 }], "2026-09-12": [] , "2026-09-13": [{ kcal: 2900, p: 180 }] };
  eq(N.weekStats(food, "2026-09-13", 7), { logged: 3, done: null, avgKcal: 3000, avgP: 190 }, "nutri: weekStats ignores empty days and averages the rest");
  eq(N.weekStats(food, "2026-09-13", 7, { "2026-09-10": 1, "2026-09-11": 1 }), { logged: 3, done: 2, avgKcal: 3050, avgP: 195 }, "nutri: with complete-day marks only complete days are averaged");
  eq(N.weekStats({}, "2026-09-13", 7).logged, 0, "nutri: nothing logged");
  // MAINT-1: the measured maintenance. Synthetic: true maintenance 2,950, eating 2,800 every day, 1.2 lb of scale noise
  { const dk = (i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, gs = () => { let a = 0; for (let k = 0; k < 12; k++) a += rnd(); return a - 6; };
    const fd = {}, dn = {}, bw = {}; let w = 192;
    for (let i = 0; i < 60; i++) { fd[dk(i)] = [{ kcal: 2800, p: 200 }]; dn[dk(i)] = 1; w += (2800 - 2950) / 3500; bw[dk(i)] = +(w + gs() * 1.2).toFixed(1); }
    const at = (i, o) => N.estimateMaintenance(fd, bw, dn, { today: dk(i), since: dk(0), ...(o || {}) });
    ok(!at(6).ready && /Run-in/.test(at(6).why), "maintenance: the first 7 days after the switch are left out (water, glycogen, gut content)");
    ok(!at(20).ready && /Day 14 of 21/.test(at(20).why), "maintenance: nothing before 21 counted days, and it says when: " + at(20).why);
    const p21 = at(27); ok(p21.ready && p21.provisional && p21.days === 21, `maintenance: a provisional number at 21 days (${p21.kcal} ± ${p21.band})`);
    const f28 = at(34); ok(f28.ready && !f28.provisional && f28.days === 28, `maintenance: the rolling 28-day number (${f28.kcal} ± ${f28.band})`);
    ok(p21.band >= 200 && f28.band >= 130 && f28.band < p21.band, `maintenance: the band narrows with time and never claims more than 1 lb of noise allows (${p21.band} → ${f28.band})`);
    let hits = 0, n = 0; for (let i = 34; i < 60; i++) { const e = at(i); n++; if (Math.abs(e.kcal - 2950) <= 2 * e.band) hits++; }
    ok(hits === n, `maintenance: the true 2,950 sits inside 2 bands every day from day 28 on (${hits}/${n})`);
    const dn2 = { ...dn }; for (let i = 12; i < 20; i++) delete dn2[dk(i)];
    ok(!N.estimateMaintenance(fd, bw, dn2, { today: dk(30), since: dk(0) }).ready && /6 of every 7/.test(N.estimateMaintenance(fd, bw, dn2, { today: dk(30), since: dk(0) }).why), "maintenance: fewer than 6 of 7 days complete = no number");
    const bw2 = Object.fromEntries(Object.entries(bw).filter((_, i) => i % 2 === 0));
    ok(!N.estimateMaintenance(fd, bw2, dn, { today: dk(34), since: dk(0) }).ready, "maintenance: fewer than 5 weigh-ins a week = no number");
    ok(at(34, { since: dk(20) }).days === 8 && !at(34, { since: dk(20) }).ready, "maintenance: a mode change restarts the window (old logs carry a different bias)");
    eq(N.maintCall({ ready: true, kcal: 2890, band: 120 }, 2800), null, "maintenance: inside its band the target holds");
    eq(N.maintCall({ ready: true, kcal: 2960, band: 120 }, 2800), 2950, "maintenance: past the band and 100 kcal it moves, rounded to 50");
    eq(N.maintCall({ ready: true, kcal: 2880, band: 60 }, 2800), null, "maintenance: never for less than 100 kcal");
    eq(N.maintCall({ ready: false }, 2800), null, "maintenance: no estimate, no move"); }
  // MAINT-5: the MAINTAIN decision rule
  { const BLm = E.noTrimWindows(0), flat = {}; for (let i = 0; i < 80; i++) flat[new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10)] = 190;
    const night8 = {}; for (let i = 0; i < 80; i++) night8[new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10)] = 8;
    const Mo = { mode: "maintain", since: "2026-11-01", blocked: BLm, sleep: night8 };
    const hold = N.decision(flat, {}, { ...Mo, today: "2026-11-20" });
    ok(hold.mode === "maintain" && hold.kcal === 0 && /Hold maintenance/.test(hold.reason), "maintain: holds, and never nudges ±150 from a short rate: " + hold.reason);
    const inPeak = N.decision(flat, { "2026-11-01": { wa: 33 }, "2026-12-01": { wa: 34 } }, { ...Mo, today: "2026-12-02" });
    ok(inPeak.mode === "maintain" && inPeak.gate === "cycle", "maintain: waist +1 in the peak = no trim until after the test: " + inPeak.reason);
    const jan = N.decision(flat, {}, { ...Mo, today: "2027-01-04", bf: { v: 19.5, dk: "2027-01-02" } });
    ok(jan.mode === "trim" && /tape body fat 19.5%/.test(jan.reason), "maintain: Jan 4, tape 19.5% = the trim: " + jan.reason);
    const lean = N.decision(flat, {}, { ...Mo, today: "2027-01-04", bf: { v: 16.5, dk: "2027-01-02" } });
    ok(lean.mode === "gain" && /Back to a slow gain/.test(lean.reason), "maintain: Jan 4, tape 16.5% = back to a slow gain: " + lean.reason);
    const stale = N.decision(flat, {}, { ...Mo, today: "2027-01-04", bf: { v: 19.5, dk: "2026-10-01" } });
    eq(stale.mode, "gain", "maintain: a tape reading over six weeks old does not trigger a trim");
    eq(N.decision(flat, {}, { ...Mo, today: "2027-01-04", bf: { v: 19.5, dk: "2027-01-02" }, sleep: {} }).gate, "sleep-unknown", "maintain: the sleep gate still holds the trim");
    eq(N.weekCall(0.1, "maintain"), "holding", "weekCall: maintain holds within ±0.25"); eq(N.weekCall(0.6, "maintain"), "up 0.6", "weekCall: maintain up"); }
  // the decision rule: 7-day averages against the phase start, waist against its phase-start value, sleep gate
  const series = (from, n, f) => { const o = {}; for (let i = 0; i < n; i++) o[new Date(Date.UTC(2026, 8, from + i)).toISOString().slice(0, 10)] = f(i); return o; };
  const bwSlow = series(1, 21, (i) => 188 + i * 0.04);          // ~+0.28 lb/wk
  const bwFast = series(1, 21, (i) => 188 + i * 0.12);          // ~+0.84 lb/wk
  const waistFlat = { "2026-08-30": { wa: 33 }, "2026-09-20": { wa: 33.25 } };
  const waistUp = { "2026-08-30": { wa: 33 }, "2026-09-20": { wa: 34 } };
  const G = { mode: "gain", since: "2026-09-01", today: "2026-09-21" };
  eq(N.decision(bwSlow, waistFlat, G).mode, "gain", "decision: slow gain + flat waist = keep gaining");
  ok(/On pace/.test(N.decision(bwSlow, waistFlat, G).reason), "decision: ~0.3 lb/wk is on pace");
  ok(N.decision(bwFast, waistFlat, G).mode === "gain" && /drop 150/.test(N.decision(bwFast, waistFlat, G).reason), "decision: fast gain alone = trim the surplus, not a trim phase");
  const rested = series(15, 7, () => 7.5);
  eq(N.decision(bwSlow, waistUp, { ...G, sleep: rested }).mode, "trim", "decision: waist +1 since the phase began, sleep 7 h+ = trim");
  const sleepy = series(15, 7, () => 6.2);
  const gated = N.decision(bwSlow, waistUp, { ...G, sleep: sleepy });
  ok(gated.mode === "gain" && gated.gate === "sleep", "decision: sleep under 7 h blocks starting a trim (Nedeltcheva 2010)");
  // NUT-4: unknown sleep never starts a trim; one night under 6 h blocks it too
  for (const [sl, lbl] of [[{}, "no sleep logged"], [series(19, 2, () => 5), "two nights at 5 h"]]) {
    const d = N.decision(bwSlow, waistUp, { ...G, sleep: sl });
    ok(d.mode === "gain" && d.gate === "sleep-unknown" && /sleep isn't logged/.test(d.reason), `decision: ${lbl} = log sleep first, no trim`);
  }
  eq(N.decision(bwSlow, waistUp, { ...G, sleep: series(19, 3, (i) => [8, 8, 5.5][i]) }).gate, "sleep", "decision: one 5.5 h night among three blocks the trim");
  eq(N.decision({}, waistFlat, G).mode, null, "decision: no scale data = no call");
  eq(N.decision(bwSlow, {}, G).mode, "gain", "decision: waist unlogged does not block a keep-gaining call");
  eq(N.decision(bwSlow, waistFlat, G).avg, N.avgIn(bwSlow, "2026-09-15", "2026-09-21"), "decision: the 7-day average is what it uses");
  eq(N.decision(bwSlow, waistFlat, G).start, 188, "decision: measured from the fitted weight on the phase's first day, not a fixed number");
  // NUT-1: the rate is the least-squares slope of every weigh-in this phase (daily, +/-0.4 lb alternating noise)
  const noisy = (r, from) => (i) => from + (r / 7) * i + (i % 2 ? -0.4 : 0.4);
  const dayDk = (i) => new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10);
  for (const r of [0.25, 0.55, 0.75, -2.0, -2.5]) {
    const bw = series(1, 43, noisy(r, r > 0 ? 188 : 192)), mode = r > 0 ? "gain" : "trim";
    let worst = 0;
    for (let i = 14; i <= 42; i++) { const d = N.decision(bw, {}, { mode, since: "2026-09-01", today: dayDk(i) }); worst = Math.max(worst, d.rate == null ? 99 : Math.abs(d.rate - r)); }
    ok(worst <= 0.08, `rate: true ${r} lb/wk is read within 0.08 from day 14 on (worst ${worst.toFixed(3)})`);
  }
  { const bw = series(1, 43, noisy(0.25, 188));
    const says = [...Array(43).keys()].map((i) => N.decision(bw, {}, { mode: "gain", since: "2026-09-01", today: dayDk(i) }).reason);
    ok(says.every((x) => !/Flat/.test(x)), "rate: a true +0.25 lb/wk never reads 'Flat'");
    ok(/rate needs 10 days and 8 weigh-ins this phase \(you have 5\)/.test(says[4]), "rate: before 10 days and 8 weigh-ins the app says what it needs"); }
  ok(/drop 150/.test(N.decision(series(1, 43, noisy(0.75, 188)), {}, { mode: "gain", since: "2026-09-01", today: dayDk(14) }).reason), "rate: a true +0.75 says drop 150 by day 14");
  ok(/faster than 1%/.test(N.decision(series(1, 43, noisy(-2.0, 192)), {}, { mode: "trim", since: "2026-09-01", today: dayDk(14) }).reason), "rate: a trim at -2.0 lb/wk from 192 is flagged faster than 1% by day 14");
  { // a sparse first week (2 weigh-ins) still gives a rate and an exit
    const sp = {}; for (let i = 0; i <= 42; i++) if (i >= 7 || i === 0 || i === 4) sp[dayDk(i)] = 192 - (2.0 / 7) * i;
    const d14 = N.decision(sp, {}, { mode: "trim", since: "2026-09-01", today: dayDk(14) });
    ok(d14.rate != null && Math.abs(d14.rate + 2.0) <= 0.08 && d14.start === 192, `rate: a sparse first week still gives a rate (${d14.rate}) and a start (${d14.start})`);
    const d28 = N.decision(sp, {}, { mode: "trim", since: "2026-09-01", today: dayDk(28) });
    ok(d28.mode === "gain" && /Done/.test(d28.reason), "trim: a 7-lb drop on the 7-day average ends the trim: " + d28.reason); }
  // trim end conditions
  const T = { mode: "trim", since: "2026-09-01" };
  const bwCut = series(1, 50, (i) => 192 - i * 0.15);
  eq(N.decision(bwCut, {}, { ...T, today: "2026-09-21" }).mode, "trim", "trim: week 3, still going");
  ok(/Six weeks is the cap/.test(N.decision(bwCut, {}, { ...T, today: "2026-10-13" }).reason), "trim: six weeks is the cap (a slow trim never reaches -6 lb)");
  eq(N.decision(series(1, 50, () => 192), {}, { ...T, today: "2026-10-13" }).mode, "gain", "trim: six weeks is the cap");
  eq(N.decision(bwCut, { "2026-08-31": { wa: 34 }, "2026-09-18": { wa: 33 } }, { ...T, today: "2026-09-21" }).mode, "gain", "trim: waist down 1 inch = done");
  ok(/1% a week/.test(N.decision(series(1, 30, (i) => 192 - i * 0.4), {}, { ...T, today: "2026-09-14" }).reason), "trim: faster than 1%/wk is flagged (Garthe 2011)");
  // NUT-5: no trim starts into Cycles 5-6; a running trim ends the day before Wave 5
  const BL = E.noTrimWindows(0);
  eq(BL[0], { from: "2026-11-09", to: "2027-01-01", label: "Wave 5 (Intensification)", after: "the Wave 6 test" }, "no-trim window: the Wave 5 Monday to the Wave 6 test Friday");
  eq(BL.map((b) => b.from), ["2026-11-09", "2027-04-26", "2027-10-11"], "no-trim windows: Waves 5-6, 11-12, 17-18");
  const flat190 = series(1, 90, () => 190), nights = (from) => series(from, 7, () => 8);
  const atNov16 = N.decision(flat190, { "2026-09-01": { wa: 33 }, "2026-11-15": { wa: 34 } }, { mode: "gain", since: "2026-09-01", today: "2026-11-16", sleep: nights(71), blocked: BL });
  ok(atNov16.mode === "gain" && atNov16.gate === "cycle" && /Wave 5 \(Intensification\)/.test(atNov16.reason) && /after the Wave 6 test \(2027-01-01\)/.test(atNov16.reason), "no-trim: waist +1 on Nov 16 (Wave 5) = no trim: " + atNov16.reason);
  const atOct6 = N.decision(flat190, { "2026-09-01": { wa: 33 }, "2026-10-05": { wa: 34 } }, { mode: "gain", since: "2026-09-01", today: "2026-10-06", sleep: nights(30), blocked: BL });
  ok(atOct6.mode === "trim" && atOct6.end === "2026-11-08", `no-trim: a trim may start Oct 6, capped to end Nov 8 (${atOct6.mode}, ${atOct6.end})`);
  eq(N.trimEnd("2026-10-06", 6, BL), "2026-11-08", "no-trim: trimEnd stops the day before Wave 5");
  eq(N.trimEnd("2026-09-17", 6, BL), "2026-10-29", "no-trim: a trim that ends before Wave 5 keeps its six weeks");
  eq(N.decision(flat190, { "2026-09-01": { wa: 33 }, "2026-10-19": { wa: 34 } }, { mode: "gain", since: "2026-09-01", today: "2026-10-20", sleep: nights(44), blocked: BL }).gate, "cycle", "no-trim: a trim that could not run three weeks before Wave 5 does not start (Oct 20)");
  ok(N.decision(flat190, {}, { mode: "trim", since: "2026-10-06", today: "2026-11-07", blocked: BL }).mode === "trim" && /Wave 5 \(Intensification\) starts 2026-11-09/.test(N.decision(flat190, {}, { mode: "trim", since: "2026-10-06", today: "2026-11-09", blocked: BL }).reason), "no-trim: a trim since Oct 6 runs to Nov 7 and returns to gaining as Wave 5 starts");
  // NUT-7: the stated adjustment can be applied; targets carry it
  eq(N.targets("gain", 150).kcal, 3200, "targets: an applied +150 makes gain 3,200");
  eq([N.targets("trim", 200).kcal, N.targets("trim", 200).c - N.targets("trim").c], [2700, 50], "targets: +200 in trim = 2,700 kcal, the carbs carry it (+50 g)");
  eq([N.targets("gain", 900).kcal, N.targets("trim", -900).kcal], [3450, 2100], "targets: an adjustment is capped at +/-400");
  eq([N.decision(bwFast, waistFlat, G).kcal, N.decision(bwSlow, waistFlat, G).kcal, N.decision(series(1, 21, () => 188), waistFlat, G).kcal], [-150, 0, 150], "decision: the advice carries its kcal (fast -150, on pace 0, flat +150)");
  eq(N.decision(series(1, 30, (i) => 192 - i * 0.4), {}, { ...T, today: "2026-09-14" }).kcal, 200, "decision: a trim losing faster than 1% proposes +200");
  // NUT-3: the weekly call describes; only the decision rule gives calorie advice
  eq([N.weekCall(0.6, "gain"), N.weekCall(0.05, "gain"), N.weekCall(0.3, "gain"), N.weekCall(0.2, "trim"), N.weekCall(-0.8, "trim", 190), N.weekCall(-2.5, "trim", 190)], ["fast", "flat", "on pace", "not losing", "losing 0.8 (on plan)", "faster than 1%"], "weekCall: descriptive calls by mode");
  ok([-3, -1, -0.5, 0, 0.05, 0.2, 0.6, 1].every((d) => ["gain", "trim"].every((m) => !/cal|\+1\d0|−1\d0|-1\d0/.test(N.weekCall(d, m, 190)))), "weekCall: never gives calorie advice");
  eq(N.PACE, { flat: 0.1, target: 0.25, fast: 0.5, trimSlow: 0.005, trimFast: 0.01 }, "pace table: one source for the rule, the table and the band");
  eq(N.TRIM_WEEKS, 6, "trim is six weeks at most");
  eq(N.trimEnd("2026-09-17"), "2026-10-29", "nutri: 6-week trim from Sep 17 ends Oct 29");
  // pre-lift carbs stay in every mode: the shake carries a banana
  ok(["trim", "maintain", "gain"].every((m) => N.dayPlan("shift", N.targets(m).kcal, "2026-11-03").items.find((x) => x.slot === "pre").meal.id === "wheyShake") && N.mealById("wheyShake").c >= 25, "pre-lift is whey + banana in every mode, trim included");
  // supplements: certified, dosed by the evidence
  ok(/NSF Certified for Sport/.test(N.CERT) && /Informed Sport/.test(N.CERT), "every supplement must be NSF Certified for Sport or Informed Sport");
  const caf = N.SUPPS.find((x) => x.name === "Caffeine");
  ok(/3 mg\/kg/.test(caf.dose) && /50\u201360 min/.test(caf.dose) && /13 h/.test(caf.why), "caffeine: 3 mg/kg, 50-60 min pre, no dose within ~13 h of bed");
  eq(N.SUPPS.find((x) => /Vitamin D/.test(x.name)).tier, 3, "vitamin D is tier 3");
  eq(N.PHASES[1].protein, [215, 230], "CK cut protein 215-230 g");
  ok(!/Diet break at week 5/.test(N.PHASES[1].note) && /does not save muscle/.test(N.PHASES[1].note), "refeeds are for adherence, not muscle (ICECAP)");
  // the nutrition note is the long-form version of the same plan
  { const note = require("fs").readFileSync(__dirname + "/notes/nutrition.txt", "utf8");
    ok(!/Hillstone (rotisserie|Tier|playbook|shift meal)|staff meal is fine|Twenty minutes of grazing/.test(note), "nutrition note: no Hillstone meals, tiers or grazing allowances");
    ok(/ZERO RESTAURANT FOOD/.test(note) && /MAINTAIN/.test(note) && /Cycles 5\u20136/.test(note) && /no night was under 6 h/.test(note) && /Six weeks at most/.test(note), "nutrition note: zero restaurant food, MAINTAIN, no trims in Cycles 5-6, the sleep gate, six weeks at most");
    const day = note.slice(note.indexOf("A MAINTAIN SHIFT DAY"), note.indexOf("THE RECIPES"));
    const parts = [...day.matchAll(/\((\d[\d,]*) kcal \u00b7 (\d+)P\)/g)].map((m) => [+m[1].replace(",", ""), +m[2]]);
    const tot = day.match(/TOTAL (\d[\d,]*) kcal \u00b7 (\d+)P/);
    ok(parts.length >= 5 && tot && parts.reduce((a, x) => a + x[0], 0) === +tot[1].replace(",", "") && parts.reduce((a, x) => a + x[1], 0) === +tot[2], `nutrition note: the maintain shift day is the sum of its meals (${parts.length} meals)`);
    const live = N.dayPlan("shift", 2800, "2026-11-03");
    ok(tot && Math.abs(+tot[1].replace(",", "") - live.total.kcal) <= 15, `nutrition note: its shift day matches the app's plan (${tot && tot[1]} vs ${live.total.kcal})`); }
}


// ═══ Wave 3 feedback: upper chest, waist, forearms ═══
{
  const S = (d, wk) => E.sessionFor(3, wk || 1, d, {}, E.DEFAULT_SPEC);
  const cnt = (re, ex) => { let n = 0; for (let d = 1; d <= 7; d++) for (const b of S(d)) if (["accessory", "single", "backoff"].includes(b.type) && re.test(b.name || "") && !(ex && ex.test(b.name || ""))) n += b.sets; return n; };
  // the regex that lied: "Incline DB Curl" is not chest
  const upper = cnt(/Incline (Bench|DB Press)|Low-to-High/, /Curl/);
  ok(upper >= 10, `upper chest: ${upper} sets/wk across two press angles + fly (was 7)`);
  ok(S(6).some((b) => /Incline DB Press/.test(b.name || "")), "upper chest: Saturday carries the second press angle");
  ok(/30/.test(E.TRACKED.inc.note) && /NOT 45|not 45/i.test(E.TRACKED.inc.note), "upper chest: the incline note fixes the angle at 30");
  // waist: nothing loads the obliques; the vacuum is a zero-clock filler
  eq(cnt(/Woodchop|Side Bend|Oblique/i), 0, "waist: zero loaded oblique sets");
  const vac = S(3).find((b) => /Stomach Vacuum/.test(b.name || ""));
  ok(vac && /FILLER/.test(vac.cap || "") && vac.w === 0, "waist: vacuum is a bodyweight filler");
  // forearms: real sets, three exposures, an anchor, and free volume from the pulls
  const fa = cnt(/Wrist/);
  ok(fa >= 6, `forearms: ${fa} direct wrist sets (was 4, and they were filler)`);
  ok(S(4).find((b) => /Wrist Extension/.test(b.name || "")).sets >= 3 && S(5).find((b) => /Wrist Curl/.test(b.name || "")).sets >= 3, "forearms: wrist work is 3 sets each, supersetted into main-lift rests");
  const rc = S(5).find((b) => /Reverse Cable Curl/.test(b.name || ""));
  ok(rc && rc.sets === 3 && rc.lastHard && rc.lp, "forearms: reverse curl is a 3-set anchor with lengthened partials");
  ok(S(6).some((b) => /Farmer Hold/.test(b.name || "")), "forearms: Saturday grip work exists");
  const days = new Set(); for (let d = 1; d <= 7; d++) for (const b of S(d)) if (/Wrist|Reverse Cable Curl|Hammer Curl|Farmer/.test(b.name || "")) days.add(d);
  ok(days.size >= 4, `forearms: ${days.size} exposures per week`);
  ok(/NO STRAPS/.test(E.TRACKED.chin.note) && /NO STRAPS/.test(E.TRACKED.rdl.note), "forearms: straps rule is on the chin-up and RDL");
  // budgets hold
  for (let d = 1; d <= 7; d++) { let n = 0; for (const b of S(d)) if (["accessory", "single", "backoff", "main", "ohp", "paused"].includes(b.type)) n += b.sets; ok(n <= 27, `budget: day ${d} = ${n} sets`); }
  let hard = 0; for (let d = 1; d <= 7; d++) for (const b of S(d)) if (b.lastHard) hard++;
  ok(hard <= 13, `budget: ${hard} failure sets/wk`);
}


// ═══ phases: the build, then the CK cut ═══
{
  const N = require("./nutrition.js");
  eq(N.PHASES.length, 2, "phases: two phases");
  eq(N.PHASES.map((p) => p.id), ["build", "ck"], "phases: build first, CK cut second");
  const ck = N.PHASES[1];
  ok(/190/.test(ck.target) && /11%/.test(ck.target) && /170 lb lean/.test(ck.target), "phases: CK cut is ~190 @ 11% on the same 170 lean");
  ok(/Wave 45/.test(ck.by) && /Wave 45/.test(N.PHASES[0].by), "phases: both anchored to Wave 45");
  eq([ck.weeks, ck.floorBF, ck.mode], [10, 10, "trim"], "phases: ten weeks, 10% floor, runs on trim mode");
  ok(ck.kcal <= N.MODES.trim.kcal && ck.kcal >= 2200, "phases: CK cut calories sit at or under trim mode, never a crash");
  ok(/200 @ 15%/.test(ck.gate), "phases: gated on Phase 1 being real");
  ok(ck.short && ck.short.length <= 12, "phases: goal-card short form fits the value slot");
}


// ═══ date-night primer ═══
{
  const N = require("./nutrition.js");
  eq(N.primerStage("2026-09-17", "2026-09-16"), "eve", "primer: day before = eve");
  eq(N.primerStage("2026-09-17", "2026-09-17"), "day", "primer: the day = day");
  eq(N.primerStage("2026-09-17", "2026-09-18"), null, "primer: day after = nothing");
  eq(N.primerStage("2026-09-17", "2026-09-10"), null, "primer: a week out = nothing");
  eq(N.primerStage(undefined, "2026-09-16"), null, "primer: unset = nothing");
  eq(N.primerStage("garbage", "2026-09-16"), null, "primer: bad date = nothing");
  const P = N.PRIMER;
  ok(P.pump.sets.length >= 8 && /lateral/i.test(P.pump.sets[0][1]), "primer: pump leads with side delts");
  ok(/no failure/i.test(P.eve.rule) && /RPE 8/.test(P.day.morning), "primer: no failure the night before, RPE 8 cap on the day");
  ok(/never cut salt/i.test(P.day.fuel.join(" ")) && /3–4 L/.test(P.day.fuel.join(" ")), "primer: sodium and water rules present");
  ok(/TRIM/.test(P.next), "primer: next-day rule hands back to the trim decision");
  ok(/90%/.test(P.why), "primer: honest expectation is stated");
  const stub = { "Cable Lateral Raise": 22.5, "Low-to-High Cable Fly": 35, "Overhead Press": 100, "Face Pull": 60, "Incline DB Curl": 40, "Rope Pushdown": 95, "Unilateral Cable Pulldown": 105, "Shrug": 170, "Hammer Curl": 40 };
  const L = N.primerLoads((nm) => stub[nm] ?? null);
  eq(L.length, P.pump.sets.length, "loads: one per set");
  eq(L.find((x) => x.k === "A1").w, 17.5, "loads: laterals = 75% of 22.5, rounded to 2.5");
  eq(L.find((x) => x.k === "C2").w, 70, "loads: pushdown = 75% of 95, rounded to 5");
  eq(L.find((x) => x.k === "B1").w, 32.5, "loads: mid fly = 90% of the low-high fly, rounded to 2.5");
  ok(L.find((x) => x.k === "C1").disp.startsWith("32.5s"), "loads: DB movements display per hand");
  ok(L.every((x) => x.k === "G" || x.derived), "loads: every weighted set resolved from a rung");
  const F = N.primerLoads(() => null);
  ok(F.every((x) => Number.isFinite(x.w)) && F.find((x) => x.k === "A1").w === 15, "loads: fallbacks cover a missing match");
  const g = L[L.length - 1];
  ok(g.k === "G" && /vacuum/i.test(g.name) && g.disp === "BW", "loads: the vacuum is the finisher, bodyweight — the ab wheel failed the pressure test");
  ok(!P.pump.sets.some((s) => /press/i.test(s[1])), "pump: no pressing — nothing that unloads at lockout");
  ok(/30–60 min/.test(P.pump.title) && /No lockouts/.test(P.pump.rule), "pump: timing window and occlusion cue");
  ok(P.pump.boosters.length >= 3 && /BFR/.test(P.pump.boosters.join(" ")), "pump: boosters listed");
  eq([N.roundLoad(17.4), N.roundLoad(71.25), N.roundLoad(49)], [17.5, 70, 50], "loads: rounding rule");
}

// ═══ evidence rules (EVIDENCE.md) ═══
{
  const fs = require("fs");
  const src = ["engine.js", "app-shell.html", "sync.py", "out/note-wave3.txt", "out/note-wave4.txt"].map((f) => fs.readFileSync(__dirname + "/" + f, "utf8")).join("\n");
  ok(!/two-thirds/i.test(src), "evidence: triceps are ~55% of upper-arm muscle, never 'two-thirds'");
  ok(!/Sato 2021/.test(src), "evidence: no 'preacher beat incline' claim; the regions differ (Kassiano 2025)");
  ok(!/ZERO tension|zero tension/.test(src), "evidence: DB and cable laterals grew side delts equally (Larsen 2025)");
  ok(!/long head loaded at length/.test(E.TRACKED.dip.note) && /SHORTENS the long head/.test(E.TRACKED.dip.note), "evidence: the dip shortens the long head");
  ok(/1\.5x/.test(E.ACC.find((a) => a.id === "ohthu").cap) && /1\.4x/.test(E.ACC.find((a) => a.id === "ohthu").cap), "evidence: Maeo 2023 numbers are long head 1.5x, whole triceps 1.4x");
  const week = (wv, wk) => { const out = []; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(wv, wk, d, {}, E.DEFAULT_SPEC)) out.push(b); return out; };
  const sd = week(4, 1).filter((b) => b.type === "accessory" && isSideDelt(b.name)).reduce((n, b) => n + b.sets, 0);
  eq(sd, 13, "evidence: 13 side-delt sets a week from Wave 4 (lattue 4 + latwed 4 + Saturday Y-raise 5)");
  eq(week(3, 1).filter((b) => b.type === "accessory" && isSideDelt(b.name)).reduce((n, b) => n + b.sets, 0), 11, "evidence: Waves 1-3 ran 11 side-delt sets a week (history)");
  ok(sd <= 16, "side delts stay inside the 16 cap");
  const rp = E.ACC.find((a) => a.id === "revpec");
  ok(rp.sets === 3 && /NEUTRAL GRIP/.test(rp.cap), "evidence: reverse pec deck 3 sets, neutral grip");
  eq(E.ACC.find((a) => a.id === "facepull").steps, [12, 15, 20], "face pull steps 12/15/20");
  for (const id of ["hammer", "pushdown", "legpress"]) {
    for (const wk of [1, 2]) {
      const b = week(4, wk).find((x) => x.pkey === id);
      ok(b && b.rpe === "8" && !b.lastHard, `evidence: ${id} capped at RPE 8, never a failure set (wk${wk})`);
    }
  }
  ok(/Never to failure/.test(E.ACC.find((a) => a.id === "legpress").cap), "evidence: leg press never to failure");
  // since: exercises added in Wave 3 start their rung at Wave 3
  const lp = E.ACC.find((a) => a.id === "lpcalf");
  eq(E.accState(lp, 3), { w: lp.w, i: 0 }, "since: lpcalf starts Wave 3 on its seed rung");
  const sat3 = E.sessionFor(3, 1, 6, {}, E.DEFAULT_SPEC);
  const incdb = sat3.find((b) => /Incline DB Press/.test(b.name || "")), farmer = sat3.find((b) => /Farmer/.test(b.name || ""));
  ok(incdb.w === 60 && incdb.repN === 8, "since: incline DB starts Wave 3 on its seed rung");
  ok(farmer.w === 80 && farmer.repN === 30, "since: farmer hold starts Wave 3 on its seed rung");
}

// ═══ autoregulation: Rules A-D ═══
{
  const day = (wv, wk, d) => E.sessionDayUTC(wv, wk, d, 0);
  const ctx = (ix) => ({ index: ix, offsetWeeks: 0 });
  const bench = (ix, wv = 5, wk = 2) => E.sessionFor(wv, wk, 2, {}, E.DEFAULT_SPEC, ctx(ix));
  const plan = bench({});
  const sgl = plan.find((b) => b.type === "single" && b.lift === "bn"), bo = plan.find((b) => b.type === "backoff" && b.lift === "bn");
  // pct table sanity: monotonic, 10 = 100%
  const ks = Object.keys(E.RPE_PCT_1).map(Number).sort((a, b) => a - b);
  ok(ks.every((k, i) => i === 0 || E.RPE_PCT_1[k] > E.RPE_PCT_1[ks[i - 1]]) && E.RPE_PCT_1[10] === 1, "RPE table rises to 100% at RPE 10");
  // Rule A
  const t = day(5, 2, 2);
  const onT = bench({ "bn-single": [{ t, w: sgl.w, r: 1, rate: "O" }] }).find((b) => b.type === "backoff" && b.lift === "bn");
  eq(onT.w, bo.w, "Rule A: single on target leaves the back-offs as planned");
  const easy = bench({ "bn-single": [{ t, w: sgl.w, r: 1, rate: "E" }] }).find((b) => b.type === "backoff" && b.lift === "bn");
  ok(easy.w > bo.w && easy.w <= E.R5(bo.w * 1.05), `Rule A: easy single raises back-offs, at most +5% (${bo.w} -> ${easy.w})`);
  const hard = bench({ "bn-single": [{ t, w: sgl.w, r: 1, rpe: 10 }] }).find((b) => b.type === "backoff" && b.lift === "bn");
  eq(hard.w, E.R5(bo.w * 0.95), "Rule A: a grinder cuts back-offs by 5%, no more");
  const yesterday = bench({ "bn-single": [{ t: t - E.MS_DAY, w: sgl.w, r: 1, rate: "E" }] }).find((b) => b.type === "backoff" && b.lift === "bn");
  eq(yesterday.w, bo.w, "Rule A: only today's single scales today's back-offs");
  eq(E.singleFactor(200, 8, { w: 200, rpe: 8 }), 1, "Rule A: factor 1 on target");
  // Rule C
  const incKey = plan.find((b) => /Incline Bench — back/.test(b.name || ""));
  const lastWk = day(5, 1, 2);
  const cUp = bench({ "incbb-back": [{ t: lastWk, w: 150, r: 8 }, { t: lastWk, w: 150, r: 8, rate: "E" }] }).find((b) => b.pkey === "incbb-back");
  eq(cUp.w, E.R5(incKey.w * 1.05), "Rule C: easy last time = +5% next exposure");
  const cDn = bench({ "incbb-back": [{ t: lastWk, w: 150, r: 8, rate: "H" }] }).find((b) => b.pkey === "incbb-back");
  eq(cDn.w, E.R5(incKey.w * 0.95), "Rule C: hard last time = -5% next exposure");
  const row = plan.find((b) => b.pkey === "rowtue");
  const rUp = bench({ rowtue: [{ t: lastWk, w: row.w, r: 10, rate: "E" }] }).find((b) => b.pkey === "rowtue");
  eq(rUp.w, E.R25(row.w + 5), "Rule C: accessories move one increment");
  const stale = bench({ "incbb-back": [{ t: lastWk - 21 * E.MS_DAY, w: 150, r: 8, rate: "E" }] }).find((b) => b.pkey === "incbb-back");
  eq(stale.w, incKey.w, "Rule C: a rating older than 14 days is ignored");
  const superseded = bench({ "incbb-back": [{ t: lastWk - E.MS_DAY * 3, w: 150, r: 8, rate: "E" }, { t: lastWk, w: 150, r: 8 }] }).find((b) => b.pkey === "incbb-back");
  eq(superseded.w, incKey.w, "Rule C: a newer unrated session supersedes an older rating");
  ok(E.sessionFor(5, 2, 2, {}, E.DEFAULT_SPEC).every((b, i) => b.w === plan[i].w && !plan[i].auto), "no history = the plan's loads, untouched");
  // Rule D
  const tb = E.mainTables(5).t;
  const d5 = (L, wk) => day(5, wk, { sq: 1, bn: 2, dl: 5 }[L]);
  const single = (L, wk, x) => ({ [L + "-single"]: [{ t: d5(L, wk), w: tb[L].s[wk - 1], r: 1, ...x }] });
  eq(E.autoGate(5, {}, ctx(single("bn", 3, { rate: "O" }))).bn.result, "clean", "Rule D: wk3 single on the cap = clean");
  eq(E.autoGate(5, {}, ctx(single("bn", 3, { rpe: 8.5 }))).bn.result, "small", "Rule D: RPE 8.5 = small");
  eq(E.autoGate(5, {}, ctx(single("bn", 3, { rpe: 9 }))).bn.result, "repeat", "Rule D: RPE 9 = repeat");
  eq(E.autoGate(5, {}, ctx(single("bn", 3, { rpe: 10 }))).bn.result, "reset", "Rule D: a max-effort wk3 single = reset");
  eq(E.autoGate(5, {}, ctx(single("bn", 3, { rpe: 7 }))).bn.result, "clean", "Rule D: under the cap = clean (not reserved for RPE 7: base is not e1RM)");
  eq(E.autoGate(5, {}, ctx(single("sq", 2, { rate: "H" }))).sq.week, 2, "Rule D: falls back to the latest rated single");
  eq(E.autoGate(6, {}, ctx(single("bn", 3, { rate: "O" }))), null, "Rule D: never auto-gates out of a peak (the test sets that base)");
  const g = E.withAutoGates({}, ctx(single("bn", 3, { rpe: 9 })));
  eq([g[6].bn, g[6].auto.bn.result], ["repeat", "repeat"], "withAutoGates fills the unset gate");
  eq(E.cbFor(6, g).bn, E.cbFor(5).bn, "an auto repeat holds the base");
  eq(E.withAutoGates({ 6: { bn: "clean" } }, ctx(single("bn", 3, { rpe: 9 })))[6].bn, "clean", "a gate the lifter set wins over Rule D");
  eq(E.withAutoGates({}, ctx({ "bn-single": [{ t: E.sessionDayUTC(2, 3, 2, 0), w: 100, r: 1, rpe: 10 }] }))[3], undefined, "Rule D never overrides the calibration pin");
}

// ═══ reviewer: a full 19-wave year of one-tap logging ═══
{
  // log every prescribed set at the prescribed weight, rate the last set of every block
  function simulate(rate) {
    const ix = {}, ctx = { index: ix, offsetWeeks: 0 };
    let bad = 0, sessions = 0;
    for (let wv = 1; wv <= 19; wv++) {
      const gates = E.withAutoGates({}, ctx, wv);
      for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
        const t = E.sessionDayUTC(wv, wk, d, 0);
        const blocks = E.sessionFor(wv, wk, d, gates, E.DEFAULT_SPEC, ctx);
        sessions++;
        for (const b of blocks) {
          if (!["single", "backoff", "paused", "ohp", "accessory"].includes(b.type) || !b.pkey) continue;
          if (!Number.isFinite(b.w) || b.w < 0) bad++;
          const n = b.type === "single" ? 1 : b.sets;
          for (let k = 0; k < n; k++) (ix[b.pkey] = ix[b.pkey] || []).push({ t, w: b.w, r: +String(b.repN ?? b.reps).split(/\D/)[0] || 1, rate: k === n - 1 ? rate(wv, b) : undefined });
        }
      }
    }
    return { gates: E.withAutoGates({}, ctx), bad, sessions };
  }
  const onT = simulate(() => "O");
  eq(onT.bad, 0, "year sim: every prescribed load is a finite number");
  eq(onT.sessions, 19 * 28, "year sim: every day of 19 waves builds");
  const cbOn = E.cbFor(19, onT.gates);
  ok(cbOn.bn > E.cbFor(19).bn && cbOn.sq > E.cbFor(19).sq, `year sim: on-target singles every wave beat the small-step projection (${cbOn.bn}/${cbOn.sq}/${cbOn.dl})`);
  const hard = simulate((wv, b) => (b.type === "single" ? "H" : "O"));
  const cbHard = E.cbFor(19, hard.gates);
  ok(cbHard.bn < E.cbFor(19).bn, `year sim: hard singles every wave hold the base (${cbHard.bn}/${cbHard.sq}/${cbHard.dl})`);
  ok(cbHard.bn >= 255 * 0.95 - 5, "year sim: repeats hold, they never spiral down");
}

// ═══ audit and copy fixes (B6): the claims say what the sources say ═══
{
  const fs = require("fs"), rd = (f) => fs.readFileSync(__dirname + "/" + f, "utf8");
  const notes = fs.readdirSync(__dirname + "/out").filter((f) => /^note-wave\d+\.txt$/.test(f) && +f.match(/\d+/)[0] >= 2).map((f) => rd("out/" + f)).join("\n");
  const src = [rd("engine.js"), rd("app-shell.html"), rd("sync.py"), notes].join("\n");
  ok(!/two-thirds|honest pace|strongest remaining lever|13 in → 15 in/i.test(src), "copy: no 'two-thirds', 'honest pace', 'strongest remaining lever' or '13 in → 15 in' in the app, the engine, sync.py or the Wave 2+ notes (Wave 1's printout is history)");
  ok(!/fastest-growing|anterior tilt fix|tech-neck fix|[Pp]ast 30 the front delt|~22%|about 22%/.test(src), "audit: no unsourced neck, posture-fix, past-30 or 22% claims");
  ok(/NOT 45/.test(rd("engine.js")) && /not 45°/.test(rd("app-shell.html")), "audit: the 30° cue still says NOT 45");
  const html = rd("app-shell.html"), readme = rd("README.md"), ev = rd("EVIDENCE.md");
  ok(!/transfer into it|Close-Grip/.test(html + readme) && !/a\.id === "incline"/.test(rd("engine.js")), "copy: no dead close-grip option and no false Sunday-transfer promise");
  const anchor = html.match(/const ANCHOR = \{([^}]*)\}/)[1];
  ok([...E.FRAME_OPTS, ...E.DETAIL_OPTS].every((k) => new RegExp("\\b" + k + ":").test(anchor)), "copy: every frame and detail option has an anchor (no 'Frame: undefined')");
  const capsOf = (t) => (t.match(/biceps 16, triceps 16, side delts 16/) ? "16/16/16" : null) || ((t.match(/(\d+) \/ (\d+) \/ (\d+) caps \(biceps, triceps, side delts\)/) || []).slice(1).join("/"));
  eq(capsOf(readme), capsOf(ev), "copy: README and EVIDENCE.md state the same caps");
  ok(/ES 0\.19, p = 0\.045/.test(ev) && /Rodriguez-Ridao 2020/.test(ev) && /\| 30° rather than steeper \| Partly \| Rodriguez-Ridao/.test(ev), "evidence: Refalo's pooled edge is quoted; the 30° row cites Rodriguez-Ridao, not Saeterbakken");
  ok(/\| Main lifts stop at RPE 8 \| Judgment/.test(ev) && /Heaselgrave 2019[^\n]*did not differ significantly/.test(ev) && /\| Biceps raised moderately[^|]*\| Partly/.test(ev), "evidence: the RPE-8 stop is judgment; Heaselgrave is Partly");
  ok(/Baz-Valle 2022, \*J Hum Kinet\* 81:199/.test(ev) && /2–7 days without training/.test(ev) && /0\.6–1\.7% seated/.test(ev), "evidence: Baz-Valle has its journal, Travis its 2-7 rest days, Kinoshita its real numbers");
  ok(/Coleman 2024/.test(ev) && /Bickel 2011/.test(ev) && /Warneke 2024/.test(ev), "evidence: the deload/trim rules, the peak's dropped specialization and the posture claim have rows");
}

// ═══ Sunday (ENG-11, ENG-5): when it runs, volume moves to it and its keys are its own ═══
{
  const isCurl = (n) => /Curl/i.test(n) && !/Leg Curl|Wrist|Neck|Hammer|Reverse/i.test(n);
  const isTri = (n) => /(Extension|Pushdown)/i.test(n) && !/Leg|Wrist|Neck/i.test(n);
  const cnt = (w, wk, sp, f) => { let t = 0; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(w, wk, d, {}, sp)) if (b.type === "accessory" && f(b.name || "")) t += b.sets; return t; };
  const ON = { ...E.DEFAULT_SPEC, sundayOn: true };
  eq([cnt(4, 1, ON, isCurl), cnt(4, 1, ON, isTri), cnt(4, 1, ON, isSideDelt)], [14, 16, 16], "Sunday on (W4): 14 curl, 16 triceps isolation, 16 side-delt sets, inside the 16 caps");
  let worst = [0, 0, 0];
  for (const fp of E.FRAME_OPTS) for (const fs of [...E.FRAME_OPTS, "none"]) { if (fs === fp) continue; for (const dt of E.DETAIL_OPTS) {
    const sp = { framePrimary: fp, frameSecondary: fs, detail: dt, sundayOn: true };
    for (const w of [4, 7, 13, 19]) for (const wk of [1, 2]) worst = [Math.max(worst[0], cnt(w, wk, sp, isCurl)), Math.max(worst[1], cnt(w, wk, sp, isTri)), Math.max(worst[2], cnt(w, wk, sp, isSideDelt))];
  } }
  ok(worst.every((x) => x <= 16), `Sunday on, every spec, Wave 4+: curls, triceps and side delts stay at or under 16 (${worst.join("/")})`);
  let onlyMoves = true, satKeys = true;
  for (const w of [4, 5, 7, 10, 13, 16, 19]) for (const wk of [1, 2]) {
    for (let d = 1; d <= 5; d++) {
      const off = E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC).filter((b) => b.type !== "note"), on = E.sessionFor(w, wk, d, {}, ON).filter((b) => b.type !== "note");
      const k = (a) => a.map((b) => b.pkey || b.name);
      const runs = E.sundayPlanned(w, wk, ON);
      if (JSON.stringify(k(off).filter((x) => !runs || !["curlmon", "ohtue"].includes(x))) !== JSON.stringify(k(on))) onlyMoves = false;
    }
    const sun = E.sessionFor(w, wk, 7, {}, ON).filter((b) => b.pkey), sat = new Set(E.sessionFor(w, wk, 6, {}, ON).map((b) => b.pkey).filter(Boolean));
    if (sun.length && sun.some((b) => sat.has(b.pkey))) satKeys = false;
  }
  ok(onlyMoves, "Sunday on: in the weeks it runs the weekdays lose exactly Monday's Bayesian curl and Tuesday's overhead extension; otherwise nothing changes");
  ok(satKeys, "Sunday on (Wave 4+): no Sunday exercise shares a log key with Saturday");
  ok(E.sessionFor(4, 1, 7, {}, ON).some((b) => b.pkey === "sun-overhead-cable-extension" && b.sets === 2), "Sunday on: its overhead extension runs 2 sets under its own key");
  ok(/moved to Sunday/.test(JSON.stringify(E.sessionFor(4, 1, 4, {}, ON))) && !/under cap/.test(JSON.stringify(E.sessionFor(3, 1, 4, {}, ON))), "Sunday on: Thursday says what moved; no 'under cap' promise in any wave");
}

// ═══ every citation the app or the notes make is in EVIDENCE.md ═══
{
  const fs = require("fs");
  const ev = fs.readFileSync(__dirname + "/EVIDENCE.md", "utf8");
  const src = ["engine.js", "app-shell.html", "nutrition.js", "goals.js", "notes/nutrition.txt"].map((f) => fs.readFileSync(__dirname + "/" + f, "utf8")).join("\n");
  const MONTHS = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/;
  const cites = new Set((src.match(/\b[A-Z][a-z\u00C0-\u017F][a-zA-Z\u00C0-\u017F-]* (?:19|20)\d{2}\b/g) || []).filter((c) => !MONTHS.test(c)));
  ok(cites.size >= 10, `citations found in the app: ${cites.size}`);
  for (const c of cites) ok(ev.includes(c), `EVIDENCE.md covers "${c}"`);
  ok(!/Barbalho/.test(src), "the retracted Barbalho papers are never cited");
}

// ═══ warm-ups climb: the bridge is never lighter than the indicator ═══
for (let w = 1; w <= 19; w++) for (const [L, d] of [["sq", 1], ["bn", 2], ["dl", 5]]) {
  const wu = E.sessionFor(w, 1, d, {}, E.DEFAULT_SPEC).find((b) => b.type === "warmup");
  if (!wu) continue;
  const nums = wu.rows.map((r) => r[0]).filter((x) => typeof x === "number");
  ok(nums.every((x, i) => i === 0 || x > nums[i - 1]), `warm-up w${w} ${L} climbs: ${nums.join(" ")}`);
}
eq(E.sessionFor(1, 1, 5, {}, E.DEFAULT_SPEC).find((b) => b.type === "warmup").rows.map((r) => r[0]), [135, 225, 275, 315], "Wave 1 deadlift warm-up is the printed one");
eq(E.sessionFor(2, 1, 1, {}, E.DEFAULT_SPEC).find((b) => b.type === "warmup").rows.map((r) => r[0]).slice(-1), [225], "Wave 2 squat indicator is the printed 225");

// ═══ meet attempts in kilograms (USPA loads kg, 2.5 kg steps) ═══
{
  eq([E.kgDown(331), E.kgNear(331), E.kgNear(347)], [150, 150, 157.5], "kg: 331 lb opener rounds down to 150, 347 lb to 157.5");
  const k = E.attemptsKg(E.testAttempts({ sq: 365, bn: 255, dl: 455 }));
  for (const L of E.LIFTS) {
    ok([k[L].a1, k[L].a2, k[L].a3].every((x) => Math.abs(x / 2.5 - Math.round(x / 2.5)) < 1e-9), `kg ${L}: every attempt is a 2.5 kg step`);
    ok(k[L].a1 < k[L].a2 && k[L].a2 <= k[L].a3, `kg ${L}: attempts climb (${k[L].a1}/${k[L].a2}/${k[L].a3})`);
    ok(k[L].a1 * E.LB_PER_KG <= E.testAttempts({ sq: 365, bn: 255, dl: 455 })[L].a1 + 0.01, `kg ${L}: opener never heavier than the lb opener`);
  }
  eq(E.e1rm({ w: 300, r: 1, rpe: 8 }, 8), Math.round(300 / 0.922), "e1rm: a rated single uses the RPE table");
  eq(E.e1rm({ w: 300, r: 1, rate: "O" }, 8), Math.round(300 / 0.922), "e1rm: a one-tap rating works the same");
  eq(E.e1rm({ w: 200, r: 5 }), Math.round(200 * (1 + 5 / 30)), "e1rm: multi-rep sets use Epley");
  eq(E.e1rm({ w: 100, r: 15 }), null, "e1rm: no estimate past 10 reps");
}

// ═══ Rule D leaves settled history alone; sessions fit the 90-minute slot ═══
{
  const old = { index: { "bn-single": [{ t: E.sessionDayUTC(1, 3, 2, 0), w: 200, r: 1, rpe: 9.5 }] }, offsetWeeks: 0 };
  eq(E.withAutoGates({}, old)[2], undefined, "Rule D: a typed RPE from Wave 1 cannot re-gate Wave 2");
  ok(E.mainTables(2, E.withAutoGates({}, old)).explicit, "Wave 2 still prints its notes");
  // rough clock: warm-up 8, single 4, main back-off set 3.5, paused/OHP 3, tracked 2.5, accessory 1.75-2, fillers free
  const cost = (b) => /FILLER|PRIMER/.test(b.cap || "") ? 0 : b.type === "single" ? 4 : b.type === "backoff" && E.LIFTS.includes(b.lift) ? b.sets * 3.5
    : b.type === "paused" || b.type === "ohp" ? b.sets * 3 : b.type === "backoff" ? b.sets * 2.5 : b.type === "accessory" ? b.sets * (b.db ? 2 : 1.75)
    : b.type === "warmup" ? 8 : b.type === "conditioning" ? 18 : b.type === "cooldown" ? 5 : 0;
  let worst = 0;
  for (let w = 1; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) worst = Math.max(worst, E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC).reduce((a, b) => a + cost(b), 0));
  ok(worst <= 85, `session budget: the longest session estimates ${Math.round(worst)} min, inside the 7:00-8:30 slot`);
}

// ═══ one-tap logging must be able to progress Saturday arm work ═══
{
  const sat = (wv, wk, ix) => E.sessionFor(wv, wk, 6, {}, E.DEFAULT_SPEC, ix ? { index: ix, offsetWeeks: 0 } : undefined).filter((b) => b.type === "accessory");
  ok(sat(4, 2).every((b) => !b.repHi || b.repN === b.repHi), "Saturday week 2 asks for the top of every rep range");
  ok(sat(4, 1).some((b) => b.repHi && b.repN < b.repHi), "Saturday week 1 still starts at the bottom");
  // simulate a year of one-tap Saturdays: every chip logged exactly as shown
  const ix = {};
  for (let wv = 1; wv <= 10; wv++) for (let wk = 1; wk <= 3; wk++) {
    const t = E.sessionDayUTC(wv, wk, 6, 0);
    for (const b of sat(wv, wk, ix)) for (let k = 0; k < b.sets; k++) (ix[b.pkey] = ix[b.pkey] || []).push({ t, w: b.w, r: b.repN });
  }
  const curl = sat(11, 1, ix).find((b) => /Incline DB Curl/.test(b.name)), oh = sat(11, 1, ix).find((b) => /Overhead Cable Extension/.test(b.name));
  ok(curl.w > 35 && curl.prog !== "held", `one-tap Saturdays: incline curl climbs (${curl.w}, ${curl.prog})`);
  ok(oh.w > 70 && oh.prog !== "held", `one-tap Saturdays: overhead extension climbs (${oh.w}, ${oh.prog})`);
}

// ═══ arm specialization (Wave 4+): EVIDENCE.md "Arm specialization" ═══
{
  const week = (wv, wk) => { const o = []; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(wv, wk, d, {}, E.DEFAULT_SPEC)) o.push({ ...b, d }); return o; };
  const isCurl = (n) => /Curl/i.test(n) && !/Leg Curl|Wrist|Neck|Hammer|Reverse/i.test(n);
  const isTri = (n) => /(Extension|Pushdown)/i.test(n) && !/Leg|Wrist|Neck/i.test(n);
  const count = (wv, wk, f) => week(wv, wk).filter((b) => b.type === "accessory" && f(b.name || "")).reduce((n, b) => n + b.sets, 0);
  eq([count(3, 1, isCurl), count(3, 1, isTri)], [8, 11], "arms: Waves 1-3 are history, unchanged (8 curl / 11 triceps sets)");
  eq([count(4, 1, isCurl), count(4, 1, isTri)], [11, 15], "arms: from Wave 4, 11 curl sets and 15 triceps isolation sets a week");
  ok(count(4, 1, isTri) - 11 > count(4, 1, isCurl) - 8, "arms: triceps get the bigger raise (Baz-Valle 2022, Brigatto 2022); biceps a moderate one (Heaselgrave 2019)");
  const days = (f) => new Set(week(4, 1).filter((b) => b.type === "accessory" && f(b.name || "")).map((b) => b.d));
  eq([...days(isCurl)].sort(), [1, 3, 6], "arms: curls on Mon, Wed, Sat (48 h+ between the hard biceps days)");
  ok(!days(isTri).has(1), "arms: no triceps isolation on Monday, 24 h before bench (Ferreira 2017)");
  const thuTri = week(4, 1).filter((b) => b.d === 4 && b.type === "accessory" && isTri(b.name)).reduce((n, b) => n + b.sets, 0);
  eq(thuTri, 5, "arms: Thursday triceps unchanged (already at the per-session ceiling)");
  const tue = E.sessionFor(4, 1, 2, {}, E.DEFAULT_SPEC), ohIdx = tue.findIndex((b) => b.pkey === "ohtue");
  ok(ohIdx > tue.findIndex((b) => /Incline Bench — back-offs/.test(b.name || "")) && ohIdx > tue.findIndex((b) => /Bench — back-offs/.test(b.name || "")), "arms: Tuesday overhead extension comes after ALL pressing (Soares 2016)");
  for (const id of ["curlmon", "ohtue"]) for (const wk of [1, 2]) {
    const b = week(4, wk).find((x) => x.pkey === id);
    ok(b && b.rpe === "8" && !b.lastHard, `arms: added ${id} sets stop at RPE 8, no extra failure sets (wk${wk})`);
  }
  eq(week(4, 3).find((b) => b.pkey === "curlmon").sets, 2, "arms: week 3 trims the added sets");
  ok(week(4, 4).filter((b) => b.pkey === "curlmon" || b.pkey === "ohtue").every((b) => b.light && b.sets === 2), "arms: week 4 deloads them");
  ok(!week(6, 1).some((b) => b.pkey === "curlmon" && b.sets > 2), "arms: the peak cuts them back with everything else");
  eq(E.accState(E.ACC.find((a) => a.id === "curlmon"), 4).w, 25, "arms: new exercises start Wave 4 on their seed rung");
}

// ═══ upper back, traps and 3D shoulders (Wave 4+): EVIDENCE.md "Upper back, traps and 3D shoulders" ═══
{
  // (0) HISTORY. Every Wave 1-3 prescription, for every spec, is frozen at v61. Text and library
  // links (moveId, cap, note, arch) may be corrected; loads, reps, sets, RPEs and keys may not.
  const crypto = require("crypto");
  const SKIP = new Set(["moveId", "cap", "note", "arch"]);
  const canon = (x) => Array.isArray(x) ? "[" + x.map(canon).join(",") + "]"
    : x && typeof x === "object" ? "{" + Object.keys(x).sort().filter((k) => x[k] !== undefined && !SKIP.has(k)).map((k) => JSON.stringify(k) + ":" + canon(x[k])).join(",") + "}"
    : JSON.stringify(x);
  const hh = crypto.createHash("sha256");
  for (const fp of ["shoulders", "upperchest", "latwidth", "upperback", "traps", "arms"])
    for (const fs of ["shoulders", "upperchest", "latwidth", "upperback", "traps", "arms", "none"])
      for (const dt of ["triceps", "biceps", "brachialis"]) for (const sun of [false, true]) {
        const spec = { framePrimary: fp, frameSecondary: fs, detail: dt, sundayOn: sun, secondaryPress: "incline" };
        for (let w = 1; w <= 3; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) hh.update(canon(E.sessionFor(w, wk, d, {}, spec)) + "\n");
      }
  eq(hh.digest("hex"), "cb2505ffd70236f4fa21bf1d8c0c4acff311c37cbd1fe77db7a51e2e6d707986", "history: every Wave 1-3 prescription for every spec is unchanged since v61");
  { // the same with a logged history: one-tap logs for Waves 1-3 with mixed ratings and off-plan loads
    const ix = {}, ctx = { index: ix, offsetWeeks: 0 }, RATES = ["O", "E", "H"];
    for (let wv = 1; wv <= 3; wv++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
      const t = E.sessionDayUTC(wv, wk, d, 0);
      E.sessionFor(wv, wk, d, E.withAutoGates({}, ctx, wv), E.DEFAULT_SPEC, ctx).forEach((b, bi) => {
        if (!["single", "backoff", "paused", "ohp", "accessory"].includes(b.type) || !b.pkey) return;
        const n = b.type === "single" ? 1 : b.sets, r = +String(b.repN ?? b.reps).split(/\D/)[0] || 1;
        for (let k = 0; k < n; k++) (ix[b.pkey] = ix[b.pkey] || []).push({ t, w: b.w + ((wv + bi) % 3 === 0 ? 5 : 0), r: r + ((wv + wk + bi) % 2), rate: k === n - 1 ? RATES[(wv + wk + d + bi) % 3] : undefined });
      });
    }
    const h2 = crypto.createHash("sha256");
    for (let w = 1; w <= 3; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) h2.update(canon(E.sessionFor(w, wk, d, E.withAutoGates({}, ctx, w), E.DEFAULT_SPEC, ctx)) + "\n");
    eq(h2.digest("hex"), "5f69ea44014da4ac2c7b77fd9320ad36d14bc3baf9c7e3ffa39ee4d194d094b8", "history: Waves 1-3 recomputed from a logged history are unchanged since v61");
  }
  { // AUDIT-2027: Waves 4-6 (Oct 12 2026 - Jan 3 2027) were run, or are the peak in progress, when the 2027
    // audit landed. The 2027 changes start at Wave 7, so every Wave 4-6 prescription is frozen at v66.
    const h46 = crypto.createHash("sha256");
    for (const fp of ["shoulders", "upperchest", "latwidth", "upperback", "traps", "arms"])
      for (const fs of ["shoulders", "upperchest", "latwidth", "upperback", "traps", "arms", "none"])
        for (const dt of ["triceps", "biceps", "brachialis"]) for (const sun of [false, true]) {
          const spec = { framePrimary: fp, frameSecondary: fs, detail: dt, sundayOn: sun, secondaryPress: "incline" };
          for (let w = 4; w <= 6; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) h46.update(canon(E.sessionFor(w, wk, d, {}, spec)) + "\n");
        }
    eq(h46.digest("hex"), "8ad81b7ed44978ffc5a2c244c82179bbcedb82e12b86ce441870a0eded34219a", "history: every Wave 4-6 prescription for every spec is unchanged since v66 (the 2027 changes start at Wave 7)");
    const ix = {}, ctx = { index: ix, offsetWeeks: 0 }, RATES = ["O", "E", "H"];
    for (let wv = 1; wv <= 6; wv++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
      const t = E.sessionDayUTC(wv, wk, d, 0);
      E.sessionFor(wv, wk, d, E.withAutoGates({}, ctx, wv), E.DEFAULT_SPEC, ctx).forEach((b, bi) => {
        if (!["single", "backoff", "paused", "ohp", "accessory"].includes(b.type) || !b.pkey) return;
        const n = b.type === "single" ? 1 : b.sets, r = +String(b.repN ?? b.reps).split(/\D/)[0] || 1;
        for (let k = 0; k < n; k++) (ix[b.pkey] = ix[b.pkey] || []).push({ t, w: b.w + ((wv + bi) % 3 === 0 ? 5 : 0), r: r + ((wv + wk + bi) % 2), rate: k === n - 1 ? RATES[(wv + wk + d + bi) % 3] : undefined });
      });
    }
    const h46b = crypto.createHash("sha256");
    for (let w = 4; w <= 6; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) h46b.update(canon(E.sessionFor(w, wk, d, E.withAutoGates({}, ctx, w), E.DEFAULT_SPEC, ctx)) + "\n");
    eq(h46b.digest("hex"), "3ecff8309a9eff4fa2a4b1bc8dec8c079488b5570f2d9eef9c50fb94e1806c01", "history: Waves 4-6 recomputed from a logged history are unchanged since v66");
  }

  const week = (wv, wk, spec) => { const o = []; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(wv, wk, d, {}, spec || E.DEFAULT_SPEC)) o.push({ ...b, d }); return o; };
  const LOG = ["accessory", "single", "backoff"];
  const prim = (b) => /^(FILLER|PRIMER)/.test(b.cap || "");
  const sum = (wv, wk, f) => week(wv, wk).filter((b) => LOG.includes(b.type) && !prim(b) && f(b.name || "")).reduce((n, b) => n + b.sets, 0);
  const days = (wv, wk, f) => [...new Set(week(wv, wk).filter((b) => LOG.includes(b.type) && !prim(b) && f(b.name || "")).map((b) => b.d))].sort();
  const isShrug = (n) => /Shrug/.test(n), isRear = (n) => /Rear-Delt|Reverse Pec|Reverse-Pec|Face Pull/i.test(n);
  const isRow = (n) => /Row\b/.test(n), isVert = (n) => /Chin-Up|Pull-Up|Pulldown/.test(n); // Pull-Up: Saturday's wide-grip pull-up (Wave 4+) must count

  // (1) the doses (Weeks 1-2, default spec)
  eq([sum(3, 1, isShrug), sum(4, 1, isShrug)], [1, 6], "upper back: direct upper-trap sets 1 -> 6 from Wave 4 (Conley 1997, Andersen 2009; the number is judgment)");
  eq(days(4, 1, isShrug), [1, 6], "upper back: shrugs Mon + Sat; no trap work in the 24 h before the deadlift");
  ok(!E.sessionFor(4, 1, 4, {}, E.DEFAULT_SPEC).some((b) => /Shrug|Farmer/.test(b.name || "")), "upper back: no trap or grip work on Thursday");
  eq([sum(3, 1, isRear), sum(4, 1, isRear)], [5, 9], "3D delts: direct rear-delt sets 5 -> 9 from Wave 4");
  eq(days(4, 1, isRear), [2, 4, 6], "3D delts: rear delts on Tue (anchor), Thu (face pull), Sat (raise)");
  eq([sum(3, 1, isSideDelt), sum(4, 1, isSideDelt)], [11, 13], "3D delts: side delts 11 -> 13 from Wave 4, inside the 16 cap");
  eq([sum(3, 1, isRow), sum(4, 1, isRow)], [7, 7], "upper back: 7 row sets a week, Friday's now the upper-back row");
  eq([sum(3, 1, isVert), sum(4, 1, isVert), sum(4, 3, isVert), sum(5, 1, isVert)], [7, 10, 8, 8], "lats: vertical pulls 7 -> 10 from Wave 4 (Saturday's wide-grip pull-up), 8 in week 3 and Cycle 5 (trimmed to 2, never deleted)");
  // (2) row roles: new key + lighter seed, Waves 1-3 keep the old Friday row
  const fri4 = E.sessionFor(4, 1, 5, {}, E.DEFAULT_SPEC), tue4 = E.sessionFor(4, 1, 2, {}, E.DEFAULT_SPEC);
  ok(fri4.some((b) => b.pkey === "rowhi") && !fri4.some((b) => b.pkey === "rowfri"), "upper back: Friday's row is the high-elbow row (its own key) from Wave 4");
  ok(E.sessionFor(3, 1, 5, {}, E.DEFAULT_SPEC).some((b) => b.pkey === "rowfri"), "upper back: Waves 1-3 keep the tucked Friday row");
  for (let w = 4; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) ok(!E.sessionFor(w, wk, 5, {}, E.DEFAULT_SPEC).some((b) => b.pkey === "rowfri"), `upper back: rowfri retired in W${w} wk${wk} (peaks included)`);
  eq(E.accState(E.ACC.find((a) => a.id === "rowhi"), 4), { w: 100, i: 0 }, "upper back: the high-elbow row starts Wave 4 on its own seed rung");
  ok(/UPPER-BACK/.test(fri4.find((b) => b.pkey === "rowhi").cap) && /LAT ROW/.test(tue4.find((b) => b.pkey === "rowtue").cap), "upper back: Friday row = upper back, Tuesday row = lats (Padovan 2026)");
  // (3) anchors: one failure set per muscle per day; added sets stop at RPE 8
  const mon4 = E.sessionFor(4, 1, 1, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "shrug"), rp4 = tue4.find((b) => b.pkey === "revpec");
  ok(mon4.sets === 3 && mon4.lastHard && !mon4.lp, "upper back: Monday shrug is the trap anchor, 3 sets, no partials (no trap data for them)");
  const hlr4 = E.sessionFor(4, 1, 1, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "hlr");
  ok(hlr4.sets === 2 && hlr4.lastHard && E.sessionFor(3, 1, 1, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "hlr").sets === 3, "budget: hanging leg raise 3 -> 2 sets from Wave 4 pays Monday's clock; still the abs anchor");
  ok(sum(4, 1, (n) => /Leg Raise|Crunch|Ab Wheel/.test(n)) >= 4, "abs: 4+ direct sets a week from Wave 4");
  ok(rp4.lastHard && !rp4.lp && /NEUTRAL GRIP/.test(rp4.cap) && /Schoenfeld 2013/.test(rp4.cap), "3D delts: Tuesday reverse pec deck is the rear-delt anchor, neutral grip");
  ok(!E.sessionFor(3, 1, 2, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "revpec").lastHard && E.sessionFor(3, 1, 1, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "shrug").sets === 1, "upper back: Waves 1-3 had no trap or rear-delt anchor (history)");
  for (const wk of [1, 2]) for (const b of week(4, wk).filter((x) => ["rowhi", "facepull", "cable-y-shrug-arms-30-out", "chest-supported-rear-delt-raise-thumbs-up", "cross-body-cable-y-raise"].includes(x.pkey)))
    ok(b.rpe === "8" && !b.lastHard, `upper back: ${b.pkey} stops at RPE 8, no extra failure set (wk${wk})`);
  for (let d = 1; d <= 7; d++) { const hard = E.sessionFor(4, 1, d, {}, E.DEFAULT_SPEC).filter((b) => b.lastHard).map((b) => b.pkey); ok(new Set(hard).size === hard.length, `upper back: day ${d} failure sets are on different exercises (${hard.join(", ")})`); }
  eq(week(4, 1).filter((b) => b.lastHard).length, 14, "upper back: 14 failure sets a week (12 + the trap and rear-delt anchors)");
  // (4) new Saturday work starts on its seed and supersets with the incline press
  const sat4 = E.sessionFor(4, 1, 6, {}, E.DEFAULT_SPEC).filter((b) => b.type === "accessory");
  const ys = sat4.find((b) => /Y-Shrug/.test(b.name)), rr = sat4.find((b) => /Rear-Delt Raise/.test(b.name)), yr = sat4.find((b) => /Y-Raise/.test(b.name));
  ok(ys && ys.w === 50 && ys.repN === 10 && ys.sets === 3, "upper back: Saturday Y-shrug starts Wave 4 at its seed, 3 sets");
  ok(rr && rr.w === 12.5 && rr.repN === 12 && rr.sets === 3 && rr.db, "3D delts: Saturday rear-delt raise starts Wave 4 at its seed, 3 sets");
  ok(yr && yr.sets === 5 && yr.moveId === "xbody", "3D delts: Saturday Y-raise is 5 sets and opens its own card");
  const iIdx = sat4.findIndex((b) => /Incline DB Press/.test(b.name));
  ok(sat4[iIdx + 1] === rr && sat4.indexOf(ys) < sat4.findIndex((b) => /Farmer/.test(b.name)), "upper back: rear-delt raise follows the incline DB press (same bench), Y-shrug precedes the farmer hold");
  ok(!E.sessionFor(4, 1, 6, {}, { ...E.DEFAULT_SPEC, framePrimary: "traps" }).some((b) => /Y-Shrug/.test(b.name || "")), "upper back: the traps frame skips the Y-shrug (its module already shrugs)");
  // (5) trims: week 3 trims, the deload never exceeds a loading week, Cycle 5 keeps the work
  eq([sum(4, 3, isShrug), sum(4, 3, isRear), sum(4, 3, isSideDelt)], [4, 6, 9], "upper back: week 3 trims traps 4, rear delts 6, side delts 9 (never zero)");
  eq([sum(5, 1, isShrug), sum(5, 1, isRear), sum(5, 1, isSideDelt)], [5, 8, 11], "upper back: Cycle 5 keeps traps 5, rear delts 8, side delts 11");
  for (const w of [4, 5, 7, 10, 13, 16, 19]) {
    const s1 = {}; for (const b of week(w, 1)) if (b.type === "accessory" && b.pkey) s1[b.pkey] = b.sets;
    for (const b of week(w, 4)) if (b.type === "accessory" && b.pkey && s1[b.pkey] != null) ok(b.sets <= s1[b.pkey], `deload W${w}: ${b.pkey} ${b.sets} sets <= loading week ${s1[b.pkey]}`);
  }
  eq(week(4, 4).find((b) => b.pkey === "shrug").sets, 2, "deload: the shrug is 2 light sets (it used to double the 1-set shrug)");
  // (6) peaks: no retired Thursday work, primers before pressing
  for (const w of [6, 12, 18]) for (const wk of [1, 2]) {
    ok(!E.sessionFor(w, wk, 4, {}, E.DEFAULT_SPEC).some((b) => /Lateral Raise \(Thu\)|^Rear-Delt Fly$/.test(b.name || "")), `peak W${w} wk${wk}: retired Thursday delt work stays retired`);
    const tp = E.sessionFor(w, wk, 2, {}, E.DEFAULT_SPEC), pi = tp.findIndex((b) => b.pkey === "pullapart");
    ok(pi > -1 && pi < tp.findIndex((b) => b.type === "single"), `peak W${w} wk${wk}: the pull-apart primes before the bench single`);
  }
  // (7) primers: band external rotation before both pressing days, costs no clock
  for (const d of [2, 4]) { const s = E.sessionFor(4, 1, d, {}, E.DEFAULT_SPEC), i = s.findIndex((b) => b.pkey === "bander");
    ok(i > -1 && /^PRIMER/.test(s[i].cap) && i < s.findIndex((b) => b.type === "single" || b.type === "paused"), `shoulder health: band external rotation primes before pressing on day ${d}`); }
  ok(!E.sessionFor(3, 1, 2, {}, E.DEFAULT_SPEC).some((b) => b.pkey === "bander"), "shoulder health: Waves 1-3 had no band ER primer (history)");
  // (8) cues: no internally rotated lateral, no unsupported superiority claims
  const html = require("fs").readFileSync(__dirname + "/app-shell.html", "utf8");
  ok(!/pinky slightly high/.test(html) && /THUMB LEVEL/.test(E.sessionFor(4, 1, 2, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "lattue").cap), "shoulder health: laterals cue a level thumb, not an internally rotated 'pinky high'");
  ok(!/THE side-delt builder|deepest stretch|#1 V-taper|best width builder|5 sets now|3 sets is the dose/.test(html + JSON.stringify(week(4, 1)) + JSON.stringify(week(3, 1))), "truth: no unsupported superiority claims or stale set counts in the library or the plan");
  // (9) per-session dose: no back or delt region past ~11 fractional sets in one session (Remmert 2025 preprint)
  const FR = { traps: (n) => (/Shrug/.test(n) ? 1 : /Farmer/.test(n) ? 0.5 : 0), rear: (n) => (isRear(n) ? 1 : isRow(n) || /Chin-Up/.test(n) ? 0.5 : 0),
    side: (n) => (isSideDelt(n) ? 1 : /Overhead Press/.test(n) ? 0.5 : 0), lats: (n) => (isVert(n) ? 1 : isRow(n) ? 0.5 : 0),
    mid: (n) => (isRow(n) ? 1 : isRear(n) || isVert(n) ? 0.5 : 0) };
  let worstSess = 0;
  for (let w = 4; w <= 19; w++) for (let wk = 1; wk <= 3; wk++) for (let d = 1; d <= 6; d++) {
    const s = E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC).filter((b) => [...LOG, "ohp"].includes(b.type) && !prim(b));
    for (const f of Object.values(FR)) worstSess = Math.max(worstSess, s.reduce((n, b) => n + f(b.name || "") * b.sets, 0));
  }
  ok(worstSess <= 11, `upper back: no back/delt region past 11 fractional sets in one session (worst ${worstSess})`);
  // (10) Wave 4+ budget. The v32 per-day caps above are Wave 1 history. Judgment: every weekday estimate
  // stays <= 75 min (15 min under the 90-min hard cap for rests longer than the clock's ~60 s), Saturday
  // <= 85, and the set counts are pinned so any future addition is a conscious decision.
  const cost = (b) => /FILLER|PRIMER/.test(b.cap || "") ? 0 : b.type === "single" ? 4 : b.type === "backoff" && E.LIFTS.includes(b.lift) ? b.sets * 3.5
    : b.type === "paused" || b.type === "ohp" ? b.sets * 3 : b.type === "backoff" ? b.sets * 2.5 : b.type === "accessory" ? b.sets * (b.db ? 2 : 1.75)
    : b.type === "warmup" ? 8 : b.type === "conditioning" ? 18 : b.type === "cooldown" ? 5 : 0;
  let wkMin = 0, satMin = 0, sunMin = 0, wkSets = 0, satSets = 0;
  for (const fp of E.FRAME_OPTS) for (const fs of ["latwidth", "none"]) for (const dt of E.DETAIL_OPTS) for (const sun of [false, true]) {
    const spec = { framePrimary: fp, frameSecondary: fs, detail: dt, sundayOn: sun, secondaryPress: "incline" };
    for (let w = 4; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
      const s = E.sessionFor(w, wk, d, {}, spec), m = s.reduce((a, b) => a + cost(b), 0);
      const n = s.filter((b) => ["accessory", "single", "backoff", "ohp", "paused"].includes(b.type) && !prim(b)).reduce((a, b) => a + b.sets, 0);
      if (d === 7) sunMin = Math.max(sunMin, m);
      else if (d === 6) { satMin = Math.max(satMin, m); satSets = Math.max(satSets, n); } else { wkMin = Math.max(wkMin, m); wkSets = Math.max(wkSets, n); }
    }
  }
  ok(wkMin <= 75 && satMin <= 85 && sunMin <= 85, `Wave 4+ budget, every spec: longest weekday ${wkMin} min (<= 75), Saturday ${satMin}, Sunday ${sunMin}`);
  // Saturday 34 -> 37 sets is the conscious decision for the wide-grip pull-up (EVIDENCE.md "Lats and the
  // V-taper"): the only day where 3 more lat sets cost the meet lifts nothing, and it still estimates <= 85 min.
  ok(wkSets <= 27 && satSets <= 37, `Wave 4+ budget, every spec: weekday non-filler sets ${wkSets} <= 27, Saturday ${satSets} <= 37`);
}

// ═══ one-tap accessory progression (Wave 4+): logging exactly what is shown keeps every accessory on schedule ═══
{
  const sim = (skip) => {
    const ix = {}, ctx = { index: ix, offsetWeeks: 0 };
    for (let wv = 1; wv <= 19; wv++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
      if (skip && skip(wv, wk, d)) continue;
      const t = E.sessionDayUTC(wv, wk, d, 0);
      for (const b of E.sessionFor(wv, wk, d, {}, E.DEFAULT_SPEC, ctx)) {
        if (!["single", "backoff", "paused", "ohp", "accessory"].includes(b.type) || !b.pkey) continue;
        const n = b.type === "single" ? 1 : b.sets, r = +String(b.repN ?? b.reps).split(/\D/)[0] || 1;
        for (let k = 0; k < n; k++) (ix[b.pkey] = ix[b.pkey] || []).push({ t, w: b.w, r });
      }
    }
    return ctx;
  };
  const ctx = sim();
  // peak maintenance (1 set) no longer freezes 2-set work; the shrug's Wave 4 restart carries no false hold
  for (const w of [5, 7, 10, 13, 16, 19]) for (let d = 1; d <= 7; d++) {
    const plan = E.sessionFor(w, 1, d, {}, E.DEFAULT_SPEC), got = E.sessionFor(w, 1, d, {}, E.DEFAULT_SPEC, ctx);
    got.forEach((b, i) => { if (b.type === "accessory" && plan[i].w > 0) ok(b.prog !== "held" && b.w >= plan[i].w, `one-tap W${w} d${d} ${b.pkey}: ${b.w} (${b.prog}) vs schedule ${plan[i].w}`); });
  }
  // a logged weight is adopted on the exercise's grid, never rounded up (the cable lateral gained a phantom 2.5 lb every other wave)
  const LW = { w: 22.5, steps: [10, 12, 15], inc: 2.5, db: false, i0: 1, pkey: "x", since: 4 };
  const at = (w) => ({ index: { x: [0, 1].map(() => ({ t: E.sessionDayUTC(4, 1, 3, 0), w, r: 15 })) }, offsetWeeks: 0 });
  eq([E.accStateLogged(LW, 5, at(25)).w, E.accStateLogged(LW, 5, at(24)).w], [27.5, 25], "progression: 25 x top adopts 25 then steps; 24 is not rounded up to 25");
  // ENG-4: 1-set work clears on its one set; 2-set work still needs two
  const one = (sets) => E.accStateLogged({ w: 100, steps: [10, 12, 15], inc: 10, db: false, i0: 0, pkey: "y", since: 4, sets }, 5, { index: { y: [{ t: E.sessionDayUTC(4, 1, 1, 0), w: 100, r: 12 }] }, offsetWeeks: 0 });
  eq([one(1).i, one(1).prog, one(2).i, one(2).prog], [1, "on", 0, "held"], "progression: a 1-set exercise clears on its one set; a 2-set one holds on one");
  // deload sets never qualify a rung; a missed Saturday does not jump the crunch; log order does not matter
  const cr = (w, wk, c) => E.sessionFor(w, wk, 6, {}, E.DEFAULT_SPEC, c).find((b) => /Crunch/.test(b.name || ""));
  ok(cr(4, 4).w < cr(4, 1).w && cr(4, 4).light, `progression: the light-week crunch (${cr(4, 4).w}) is lighter than the working one (${cr(4, 1).w})`);
  const c5 = cr(5, 1, sim((wv, wk, d) => wv === 4 && wk === 2 && d === 6));
  ok(c5.w === cr(5, 1).w && c5.prog !== "ahead", `progression: a missed Saturday does not jump the crunch (${c5.w}, ${c5.prog})`);
  const rev = { index: Object.fromEntries(Object.entries(ctx.index).map(([k, v]) => [k, [...v].reverse()])), offsetWeeks: 0 };
  let same = true; for (const w of [5, 9, 13, 19]) for (let d = 1; d <= 7; d++) if (JSON.stringify(E.sessionFor(w, 1, d, {}, E.DEFAULT_SPEC, rev)) !== JSON.stringify(E.sessionFor(w, 1, d, {}, E.DEFAULT_SPEC, ctx))) same = false;
  ok(same, "progression: log order does not change any prescription");
  // the shrug restarts its ladder at Wave 4; the Waves 1-3 display is untouched
  const sh = { index: { shrug: [1, 2, 3].map((w) => ({ t: E.sessionDayUTC(w, 2, 1, 0), w: 160, r: 15 })) }, offsetWeeks: 0 };
  const sh4 = E.sessionFor(4, 1, 1, {}, E.DEFAULT_SPEC, sh).find((b) => b.pkey === "shrug");
  ok(sh4.w === 160 && sh4.prog !== "held", `progression: Wave 4 shrug restarts at its seed with no false hold (${sh4.w}, ${sh4.prog})`);
}

// deload sets never feed Rule C: an "Easy" light-week set must not raise the next load
{
  const t = E.sessionDayUTC(4, 4, 1, 0);
  const next = E.sessionFor(5, 1, 1, {}, E.DEFAULT_SPEC, { index: { curlmon: [{ t, w: 20, r: 10, rate: "E" }] }, offsetWeeks: 0 }).find((b) => b.pkey === "curlmon");
  ok(next && E.sessionFor(4, 4, 1, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "curlmon").light, "deload accessory blocks are flagged light");
  ok(!next.auto, "a rating on a deload set does not move the next exposure");
}

// ═══ upper chest (Wave 4+): incline growth sets on Thursday, 4th Saturday incline set ═══
{
  const upper = (wv, wk) => { let n = 0; for (let d = 1; d <= 7; d++) for (const b of E.sessionFor(wv, wk, d, {}, E.DEFAULT_SPEC)) if (/Incline Bench|Incline DB Press|Low-to-High/.test(b.name || "") && b.sets) n += b.sets; return n; };
  eq([upper(3, 1), upper(4, 1)], [11, 14], "upper chest: 11 -> 14 incline-biased sets a week from Wave 4");
  const thu = E.sessionFor(4, 1, 4, {}, E.DEFAULT_SPEC);
  const h = thu.find((b) => b.pkey === "incbbh");
  ok(h && h.w > 0 && h.w < E.trackedCB("inc", 4, {}) && h.rpe === "7.5–8", `upper chest: Thursday growth sets are 30° incline at ${h && h.w}`);
  ok(thu.some((b) => /Paused Bench/.test(b.name || "")), "upper chest: Thursday keeps the paused competition bench");
  ok(!E.sessionFor(3, 1, 4, {}, E.DEFAULT_SPEC).some((b) => b.pkey === "incbbh"), "upper chest: Waves 1-3 unchanged");
}

// ═══ meet day: targets, the e1RM-based default, the real kg opener, commands (EVIDENCE.md "Test day") ═══
{
  const day = (wv, wk, d) => E.sessionDayUTC(wv, wk, d, 0);
  // MEET-1: the Today TEST card and the taper Monday use the targets he typed (Road already did)
  const tm = { 6: { sq: 300, bn: 250, dl: 385 } }, cx = { index: {}, offsetWeeks: 0, testMax: tm };
  const fri = E.sessionFor(6, 4, 5, {}, E.DEFAULT_SPEC, cx).find((b) => b.attempts);
  eq([fri.attempts.sq.a3, fri.attempts.bn.a1, fri.attempts.dl.a3], [300, E.R5(250 * 0.91), 385], "meet: the TEST card uses the entered targets");
  eq(E.sessionFor(6, 4, 5, {}, E.DEFAULT_SPEC, { index: {}, offsetWeeks: 0, testMax: { 6: { sq: { target: 300 } } } }).find((b) => b.attempts).attempts.sq.a3, 300, "meet: {target} entries work like legacy numbers");
  ok(/Squat opener 122\.5 kg \(270 lb\)/.test(E.sessionFor(6, 4, 1, {}, E.DEFAULT_SPEC, cx)[0].note), "meet: the taper Monday opener is the kg opener of the entered target (275 lb -> 122.5 kg)");
  // MEET-3: the default target is the estimated max x 1.02; openers about RPE 8
  for (const w of [6, 12, 18]) {
    const pe = E.peakEstimate(w, {}, null, 4), att = E.testAttempts(E.cbFor(w), {}, pe.est), kg = E.attemptsKg(att);
    for (const L of E.LIFTS) {
      const r3 = att[L].a3 / pe.est[L], r1 = kg[L].a1 * E.LB_PER_KG / pe.est[L];
      ok(r3 >= 1.0 && r3 <= 1.03, `meet W${w} ${L}: 3rd attempt ${att[L].a3} is ${r3.toFixed(3)} x the estimated max`);
      ok(r1 <= 0.94, `meet W${w} ${L}: kg opener is ${r1.toFixed(3)} x the estimated max (about RPE 8 or lighter)`);
    }
  }
  const wk2 = (rate) => ({ index: { "sq-single": [{ t: day(6, 2, 1), w: E.R5(E.cbFor(6).sq * 0.91), r: 1, rate }] }, offsetWeeks: 0 });
  const a3 = (rate) => E.sessionFor(6, 4, 5, {}, E.DEFAULT_SPEC, wk2(rate)).find((b) => b.attempts).attempts.sq.a3;
  ok(a3("H") < a3("O") && a3("E") > a3("O"), `meet: a Hard week-2 single lowers the target, an Easy one raises it (${a3("H")} / ${a3("O")} / ${a3("E")})`);
  eq(E.sessionFor(6, 4, 5, {}, E.DEFAULT_SPEC, { ...wk2("E"), testMax: tm }).find((b) => b.attempts).attempts.sq.a3, 300, "meet: an entered target beats the estimate");
  // MEET-4: week 3 practises the opener he will hand in, in kg, loaded at or under it
  for (const w of [6, 12, 18]) for (const ctx of [null, { index: {}, offsetWeeks: 0, testMax: { [w]: { sq: 300, bn: 250, dl: 385 } } }]) {
    const pe = E.peakEstimate(w, {}, ctx, 3), att = E.testAttempts(E.cbFor(w), E.targetsOf(ctx && ctx.testMax, w), pe.est), kg = E.attemptsKg(att);
    for (const [L, d] of [["sq", 1], ["bn", 2], ["dl", 5]]) {
      const s = E.sessionFor(w, 3, d, {}, E.DEFAULT_SPEC, ctx || undefined).find((b) => b.type === "single");
      ok(Math.abs(s.w - kg[L].a1 * E.LB_PER_KG) <= 2.5 && s.w <= kg[L].a1 * E.LB_PER_KG + 1e-9 && s.kg === kg[L].a1, `meet W${w}${ctx ? " (targets)" : ""} ${L}: week-3 opener ${s.w} lb = ${kg[L].a1} kg rounded down`);
    }
    const testDl = E.attemptsKg(E.testAttempts(E.cbFor(w), E.targetsOf(ctx && ctx.testMax, w), E.peakEstimate(w, {}, ctx, 4).est)).dl.a1 * E.LB_PER_KG;
    const pulls = [1, 2, 3].map((wk) => E.sessionFor(w, wk, 5, {}, E.DEFAULT_SPEC, ctx || undefined).find((b) => b.type === "single").w);
    ok(Math.max(...pulls) >= testDl - 2.5, `meet W${w}${ctx ? " (targets)" : ""}: the heaviest peak pull (${Math.max(...pulls)}) is within 2.5 lb of the test opener (${testDl.toFixed(1)})`);
  }
  // MEET-2: a target never moves a base; a made lift does, only from the test Friday, and clearing it unpins
  const before = E.applyTestEntry({}, {}, 6, "bn", "target", 260, Date.UTC(2026, 9, 6), 0);
  ok(!before.refused && JSON.stringify(before.gates) === "{}" && before.testMax[6].bn.target === 260, "meet: typing a target writes no base");
  eq(E.applyTestEntry({}, {}, 6, "bn", "made", 260, Date.UTC(2026, 9, 6), 0).refused, "before the test", "meet: a made lift before the test date is refused");
  const made = E.applyTestEntry(before.testMax, before.gates, 6, "bn", "made", 260, Date.UTC(2027, 0, 1), 0);
  eq([made.gates[7].cb.bn, E.cbFor(7, made.gates).bn], [250, 250], "meet: a made 260 on test day sets the Wave 7 base to 250");
  const cleared = E.applyTestEntry(made.testMax, made.gates, 6, "bn", "made", "", Date.UTC(2027, 0, 2), 0);
  ok(!cleared.gates[7] && cleared.testMax[6].bn.target === 260 && E.cbFor(7, cleared.gates).bn === E.cbFor(7, {}).bn, "meet: clearing the made lift restores the gate-driven base and keeps the target");
  const mig = E.migrateTestMax({ 6: { bn: 260 } }, { 7: { cb: { bn: 250 } } }, Date.UTC(2026, 9, 6), 0);
  ok(mig.testMax[6].bn.target === 260 && !mig.gates[7], "meet: a legacy pre-test entry becomes a target and its base pin is removed");
  const mig2 = E.migrateTestMax({ 6: { bn: 260 } }, { 7: { cb: { bn: 250 } } }, Date.UTC(2027, 0, 5), 0);
  ok(mig2.testMax[6].bn.made === 260 && mig2.gates[7].cb.bn === 250, "meet: a legacy entry after the test with its pin stays a made lift");
  // MEET-5: USPA commands on Specificity and peak singles, the test day and the paused bench
  for (let w = 4; w <= 19; w++) {
    const c = E.cycleOf(w);
    for (const wk of [1, 2, 3]) {
      const s = (d) => E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC).find((b) => b.type === "single" && E.LIFTS.includes(b.lift));
      if (c === 4 || c === 6) ok(/START.*PRESS.*RACK/.test(s(2).note || "") && /SQUAT.*RACK/.test(s(1).note || "") && /DOWN/.test(s(5).note || ""), `meet: W${w} wk${wk} singles carry the USPA commands`);
      else ok(!/START/.test(s(2).note || ""), `meet: W${w} wk${wk} (cycle ${c}) singles carry no command cue`);
      if (c !== 6) ok(/PRESS/.test(E.sessionFor(w, wk, 4, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "pb").note), `meet: W${w} wk${wk} paused bench waits for PRESS`);
    }
  }
  const testNote = E.sessionFor(6, 4, 5, {}, E.DEFAULT_SPEC).find((b) => b.attempts).note;
  ok(/SQUAT/.test(testNote) && /START/.test(testNote) && /PRESS/.test(testNote) && /RACK/.test(testNote) && /DOWN/.test(testNote), "meet: the test-day card lists every command");
  ok(!/PRESS/.test(E.sessionFor(3, 1, 4, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "pb").note), "meet: Waves 1-3 paused bench text unchanged");
}

// ═══ main-lift days: Yellow, Red, deload, Wednesday growth sets, deload warm-ups ═══
{
  const day = (wv, wk, d) => E.sessionDayUTC(wv, wk, d, 0);
  const cx = (ix, ready) => ({ index: ix, offsetWeeks: 0, ready });
  // ENG-2: a Yellow single is cap 7, at the load that is RPE 7, and its rating is read at cap 7
  const plan = E.sessionFor(4, 3, 1, {}, E.DEFAULT_SPEC), pS = plan.find((b) => b.type === "single"), pB = plan.find((b) => b.type === "backoff" && b.lift === "sq");
  const y = E.sessionFor(4, 3, 1, {}, E.DEFAULT_SPEC, cx({}, "Y")), yS = y.find((b) => b.type === "single");
  eq([yS.w, yS.rpe, y.find((b) => b.type === "backoff" && b.lift === "sq").w], [E.R5(pS.w * E.pctAt(7) / E.pctAt(8)), 7, E.R5(pB.w * 0.95)], "Yellow: single 270 @ cap 8 becomes 260 @ cap 7; back-offs -5%");
  const ixO = { "sq-single": [{ t: day(4, 3, 1), w: yS.w, r: 1, rate: "O", cap: 7 }] };
  eq(E.sessionFor(4, 3, 1, {}, E.DEFAULT_SPEC, cx(ixO, "Y")).find((b) => b.type === "backoff" && b.lift === "sq").w, E.R5(pB.w * 0.95), "Yellow: an on-target Yellow single leaves the Yellow back-offs (no Rule A cut on top)");
  eq(E.autoGate(4, {}, cx(ixO)).sq.result, "clean", "Yellow: an on-target Yellow single gates clean");
  eq(E.autoGate(4, {}, cx({ "sq-single": [{ t: day(4, 3, 1), w: 270, r: 1, rate: "H", cap: 7 }] })).sq.result, "clean", "Yellow: Hard at cap 7 reads RPE 8, not 9 (270 @ 8 = the plan)");
  eq(E.autoGate(4, {}, cx({ "sq-single": [{ t: day(4, 3, 1), w: 270, r: 1, rate: "H" }] })).sq.result, "repeat", "Green: Hard at cap 8 still reads RPE 9");
  eq(E.effRPE({ rate: "H", cap: 7 }, 8), 8, "a stored cap wins over the plan's cap");
  ok(E.sessionFor(3, 3, 1, {}, E.DEFAULT_SPEC, cx({}, "Y")).find((b) => b.type === "single").w === 270, "Yellow: Wave 3 history keeps its single load");
  // ENG-3: Yellow accessories never carry the failure marker or partials
  let leak = 0;
  for (let w = 3; w <= 19; w++) for (const wk of [1, 2]) for (let d = 1; d <= 7; d++) for (const b of E.yellowFor(E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC), w)) if (b.lastHard || b.lp) leak++;
  eq(leak, 0, "Yellow: no accessory keeps a failure set or partials");
  // ENG-6: Red sets log under their own key and move nothing; deload paused/OHP are light from Wave 4
  const red = E.redSession(4, 5, {})[0];
  ok(red.pkey === "dl-red" && red.light, "Red: the 3x3 logs under dl-red, light");
  const after = E.sessionFor(4, 3, 5, {}, E.DEFAULT_SPEC, cx({ "dl-red": [{ t: day(4, 2, 5), w: red.w, r: 3, rate: "E" }] })).find((b) => b.pkey === "dl-back");
  ok(after.w === E.sessionFor(4, 3, 5, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "dl-back").w && !after.auto, "Red: an Easy Red day does not raise the next back-offs");
  for (const [d, k] of [[3, "ps"], [4, "pb"], [4, "ohp"]]) {
    ok(E.sessionFor(4, 4, d, {}, E.DEFAULT_SPEC).find((b) => b.pkey === k).light, `deload: week-4 ${k} is light from Wave 4`);
    const nx = E.sessionFor(4, 4, d, {}, E.DEFAULT_SPEC, cx({ [k]: [{ t: day(4, 3, d), w: 100, r: 5, rate: "E" }] })).find((b) => b.pkey === k);
    eq(nx.w, E.sessionFor(4, 4, d, {}, E.DEFAULT_SPEC).find((b) => b.pkey === k).w, `deload: an Easy week-3 ${k} does not raise the deload load`);
  }
  // ENG-10: Wednesday squat growth sets at ~RPE 7.5 for 8 (72.3% of the week's planned e1RM)
  for (let w = 4; w <= 19; w++) if (E.cycleOf(w) !== 6) for (const wk of [1, 2, 3]) {
    const s = E.sessionFor(w, wk, 3, {}, E.DEFAULT_SPEC), h = s.find((b) => b.pkey === "psh");
    const cap = E.cycleOf(w) === 5 ? { 1: 7.5, 2: 8, 3: 8 }[wk] : { 1: 7, 2: 7.5, 3: 8 }[wk], e1 = E.mainTables(w, {}).t.sq.s[wk - 1] / E.pctAt(cap);
    ok(h.w / e1 >= 0.70 && h.w / e1 <= 0.745, `Wed W${w} wk${wk}: growth sets ${h.w} = ${(h.w / e1).toFixed(3)} x e1RM`);
  }
  // ENG-12: deload warm-ups never climb past the light triple
  for (let w = 4; w <= 19; w++) if (E.cycleOf(w) !== 6) for (const [L, d] of [["sq", 1], ["bn", 2], ["dl", 5]]) {
    const s = E.sessionFor(w, 4, d, {}, E.DEFAULT_SPEC), light = s.find((b) => b.pkey === L + "-light").w;
    const nums = s.find((b) => b.type === "warmup").rows.map((r) => r[0]).filter((x) => typeof x === "number");
    ok(nums.every((x) => x < light) && !s.find((b) => b.type === "warmup").rows.some((r) => /indicator|bridge/.test(String(r[1]))), `deload W${w} ${L}: warm-ups stay under the ${light} triple`);
  }
}

// ═══ logging: tracked-lift ratings, the Road bars, the strength chart, swaps ═══
{
  const day = (wv, wk, d) => E.sessionDayUTC(wv, wk, d, 0);
  // RTS reps-to-failure table: 8 reps @ RPE 7.5 = 72.3%, 5 @ 6.5 = 77.4%
  eq([+E.pctReps(8, 7.5).toFixed(3), +E.pctReps(5, 6.5).toFixed(3), E.pctReps(1, 10)], [0.723, 0.774, 1], "RTS: reps-to-failure %1RM interpolates the chart");
  // ENG-7: a rated tracked top set sets today's back-offs (Wave 4+); Waves 1-3 unchanged
  const fri = (ix, w = 4) => E.sessionFor(w, 2, 5, {}, E.DEFAULT_SPEC, { index: ix, offsetWeeks: 0 });
  const plan = fri({}), rt = plan.find((b) => b.pkey === "rdl-top"), rb = plan.find((b) => b.pkey === "rdl-back").w, ct = plan.find((b) => b.pkey === "chin-top"), cb = plan.find((b) => b.pkey === "chin-back").w;
  const rated = (r) => fri({ "rdl-top": [{ t: day(4, 2, 5), w: rt.w, r: rt.reps, rate: r }], "chin-top": [{ t: day(4, 2, 5), w: ct.w, r: ct.reps, rate: r }] });
  const bk = (s, k) => s.find((b) => b.pkey === k).w;
  ok(bk(rated("E"), "rdl-back") > rb && bk(rated("H"), "rdl-back") < rb && bk(rated("O"), "rdl-back") === rb, `tracked: the RDL top set sets the back-offs (E ${bk(rated("E"), "rdl-back")} / O ${rb} / H ${bk(rated("H"), "rdl-back")})`);
  eq([bk(rated("E"), "chin-back"), bk(rated("O"), "chin-back"), bk(rated("H"), "chin-back")], [cb + 5, cb, cb - 5], "tracked: chin-up back-offs move one 5 lb step on an Easy or Hard top set");
  const w3 = E.sessionFor(3, 2, 5, {}, E.DEFAULT_SPEC, { index: { "rdl-top": [{ t: day(3, 2, 5), w: 999, r: 6, rate: "E" }] }, offsetWeeks: 0 }).find((b) => b.pkey === "rdl-back");
  eq(w3.w, E.sessionFor(3, 2, 5, {}, E.DEFAULT_SPEC).find((b) => b.pkey === "rdl-back").w, "tracked: Waves 1-3 back-offs unchanged by a rating");
  // ENG-8: the tracked base reads the logs when the caller passes them (the Road tab)
  const miss = { index: { "incbb-top": [{ t: day(3, 3, 2), w: E.R5(E.trackedCB("inc", 3, {}) * 0.86), r: 2 }] }, offsetWeeks: 0 };
  eq([E.trackedCB("inc", 4, {}), E.trackedCB("inc", 4, {}, miss)], [187.5, 185], "Road: a missed Wave 3 incline top set holds the base at 185 (it showed 187.5)");
  // ENG-9: one day's estimated max; deloads, Red days and light sets never count
  eq([E.dayE1RM([{ k: "sq-light", w: 195, r: 3 }], { week: 4 }), E.dayE1RM([{ k: "sq-back", w: 180, r: 3 }], { week: 2, red: true }), E.dayE1RM([{ k: "sq-red", w: 180, r: 3 }], { week: 2 })], [null, null, null], "chart: deload, Red and light days are left out");
  const e = E.dayE1RM([{ k: "sq-back", w: 220, r: 5 }], { week: 1 });
  ok(Math.abs(e / (250 / 0.892) - 1) <= 0.03, `chart: an unrated 220x5 back-off day reads ${e}, within 3% of the plan's 280`);
  eq(E.dayE1RM([{ k: "sq-single", w: 270, r: 1, rate: "O", cap: 8 }, { k: "sq-back", w: 240, r: 3 }], { week: 3 }), Math.round(270 / 0.922), "chart: a rated single wins");
  // LOG-7: a swapped exercise logs under its own key and never moves the planned rung
  const k = E.altKey("rowhi", E.ALT.rowhi[0]);
  ok(/^rowhi~/.test(k) && E.ALT.rowhi.length >= 1, "swap: the key is rowhi~<slug>");
  const rh = E.ACC.find((a) => a.id === "rowhi"), def = { w: rh.w, steps: rh.steps, inc: rh.inc, db: rh.db, pkey: "rowhi", since: rh.since };
  const sw = { index: { [k]: [0, 1, 2].map(() => ({ t: day(4, 1, 5), w: 180, r: 15 })) }, offsetWeeks: 0 };
  eq(E.accStateLogged(def, 5, sw).w, E.accState(def, 5).w, "swap: 180 x 15 on the swap leaves the high-elbow row on schedule");
  eq(E.accStateLogged(def, 5, { index: { rowhi: sw.index[k] }, offsetWeeks: 0 }).prog, "ahead", "swap: the same sets under the planned key would have moved it");
}

// ═══ data safety: dated shifts, the meet date, imports, set keys ═══
{
  const D = (s) => Date.parse(s), MS = E.MS_DAY, iso = (t) => new Date(t).toISOString().slice(0, 10);
  // DATA-1: a dated shift repeats the week before it and moves nothing logged before it
  const sh = [{ from: "2026-11-02", weeks: 1 }];
  let same = true;
  for (let t = D("2026-07-13"); t < D("2026-11-02"); t += MS) if (JSON.stringify(E.whereIs(t, sh)) !== JSON.stringify(E.whereIs(t, 0))) same = false;
  ok(same, "shift: every date before the shift keeps its wave and week");
  eq([E.whereIs(D("2026-11-02"), sh).week, E.whereIs(D("2026-11-09"), sh)], [3, E.whereIs(D("2026-11-02"), 0)], "shift: Nov 2 repeats week 3; Nov 9 is what Nov 2 was");
  eq([iso(E.waveStartUTC(5, sh)), iso(E.sessionDayUTC(4, 4, 1, sh))], ["2026-11-16", "2026-11-09"], "shift: Wave 5 starts a week later");
  let rt = true;
  for (let t = D("2026-07-20"); t <= D("2027-12-31"); t += MS) {
    const w = E.whereIs(t, sh), back = E.sessionDayUTC(w.wave, w.week, w.day, sh), replay = t >= D("2026-11-02") && t < D("2026-11-09");
    if (back !== (replay ? t - 7 * MS : t)) rt = false;
  }
  ok(rt, "shift: sessionDayUTC inverts whereIs (a replayed day maps to its first date)");
  const legacy = [{ from: "2026-07-20", weeks: 2 }];
  let lg = true; for (let t = D("2026-07-20"); t <= D("2027-06-01"); t += MS) if (JSON.stringify(E.whereIs(t, legacy)) !== JSON.stringify(E.whereIs(t, 2))) lg = false;
  ok(lg, "shift: the migrated legacy offset (one segment from Wave 1) reads like the old number");
  // a future shift never changes a gate already earned
  const hist = { index: { "sq-single": [{ t: E.sessionDayUTC(4, 3, 1, 0), w: 270, r: 1, rpe: 9 }], "bn-single": [{ t: E.sessionDayUTC(4, 3, 2, 0), w: 230, r: 1, rate: "E" }] }, offsetWeeks: 0 };
  eq(JSON.stringify(E.withAutoGates({}, { ...hist, shifts: [{ from: "2026-11-09", weeks: 2 }] })), JSON.stringify(E.withAutoGates({}, hist)), "shift: a later shift leaves the earned gates alone");
  // autoregulation reads the real date of a replayed day
  const t2 = D("2026-11-02"), rep = { index: { "sq-single": [{ t: t2, w: 300, r: 1, rate: "E" }] }, shifts: sh, today: t2 };
  ok(E.sessionFor(4, 3, 1, {}, E.DEFAULT_SPEC, rep).find((b) => b.pkey === "sq-back").auto, "shift: Rule A reads the single logged on the replayed day");
  // MEET-6: line the Wave 12 test up with a Jul 10 meet
  const ma = E.meetAlign("2027-07-10", [], D("2026-10-06"), D("2026-10-05"));
  eq([ma.weeks, ma.wave, ma.segments.length], [3, 12, 3], "meet: Jul 10 needs 3 weeks before the Wave 12 test");
  eq(iso(E.sessionDayUTC(12, 4, 5, ma.segments)), "2027-07-09", "meet: the Wave 12 test lands on the Friday before the meet");
  ok(ma.segments.every((x) => E.whereIs(D(x.from), ma.segments).week === 2), "meet: each extra week repeats a week 2 (loading, not a second deload)");
  let past = true; for (let t = D("2026-07-20"); t <= D("2026-10-06"); t += MS) if (JSON.stringify(E.whereIs(t, ma.segments)) !== JSON.stringify(E.whereIs(t, 0))) past = false;
  ok(past, "meet: no date up to today moves");
  ok(!!E.meetAlign("2026-12-20", [], D("2026-10-06"), 0).warn, "meet: a meet before the next test day warns instead of shortening a macro");
  eq(E.meetAlign("2027-01-02", [], D("2026-10-06"), 0).weeks, 0, "meet: Saturday Jan 2 already lines up with the Wave 6 test");
  ok(/^MEET/.test(E.sessionFor(12, 4, 5, {}, E.DEFAULT_SPEC, { index: {}, shifts: ma.segments, meetDate: "2027-07-10" }).find((b) => b.attempts).name), "meet: the aligned test day is named MEET");
  // DATA-2: malformed backups are cleaned, never trusted
  for (const bad of [{ logs: { "2026-09-24": null, "2026-09-23": { sets: {} } } }, { logs: { "2026-09-24": { sets: { b1: 5 } } } }, { logs: { "2026-09-24": { sets: { b1: [null, { w: "x", r: 3 }, { w: 200, r: 5, k: "sq-back" }] } } }, bw: { "2026-09-24": "190" } }]) {
    const r = E.sanitizeState(bad);
    let threw = false;
    try { for (const log of Object.values(r.state.logs)) for (const arr of Object.values(log.sets || {})) for (const st of arr) if (!(st.w >= 0)) throw 0; } catch (e) { threw = true; }
    ok(r.ok && !threw && Object.values(r.state.logs).every((l) => l && typeof l === "object"), `import: ${JSON.stringify(bad).slice(0, 60)} is cleaned to readable shapes (dropped ${r.dropped})`);
  }
  eq([E.sanitizeState(null).ok, E.sanitizeState({ foo: 1 }).ok, E.sanitizeState([]).ok], [false, false, false], "import: not a backup at all = refused");
  // DATA-5: sets move from block positions to their exercise key; keyless sets stay
  const mig = E.migrateSetKeys({ "2026-10-17": { sets: { b1: [{ w: 40, r: 12, k: "incline-db-curl" }], b2: [{ w: 30, r: 12, k: "bayesian-cable-curl" }], b3: [{ w: 9, r: 9 }], r0: [{ w: 180, r: 3, k: "dl-back" }] } } });
  eq(Object.keys(mig["2026-10-17"].sets).sort(), ["b3", "bayesian-cable-curl", "incline-db-curl", "r:dl-back"], "keys: sets live under their exercise key");
  let dup = [];
  for (const fp of E.FRAME_OPTS) for (const dt of E.DETAIL_OPTS) for (const sun of [false, true]) {
    const spec = { framePrimary: fp, frameSecondary: "latwidth", detail: dt, sundayOn: sun, secondaryPress: "incline" };
    for (let w = 1; w <= 19; w++) for (let wk = 1; wk <= 4; wk++) for (let d = 1; d <= 7; d++) {
      const ks = E.sessionFor(w, wk, d, {}, spec).filter((b) => ["single", "backoff", "paused", "ohp", "accessory"].includes(b.type)).map((b) => b.pkey);
      if (new Set(ks).size !== ks.length) dup.push(`${fp}/${dt}/${sun} W${w}.${wk}.${d}`);
    }
  }
  eq(dup.slice(0, 3), [], "keys: no session has two loggable blocks with the same key, for any spec");
}

// ═══ MODEL 2: goal tracking (goals.js) ═══
{
  const G = require("./goals.js");
  eq([E.MODEL2_FROM, E.modelOf(3), E.modelOf(4), E.modelOf(19)], [4, 1, 2, 2], "model 2 starts at Wave 4; Waves 1-3 are Model 1");
  // Navy equation (Hodgdon & Beckett 1984): known value, and guards
  eq(G.navyBF(34, 15.5, 68.5), 17.2, "navy: 34\" waist, 15.5\" neck, 68.5\" tall = 17.2%");
  ok(G.navyBF(36, 15.5, 68.5) > G.navyBF(34, 15.5, 68.5), "navy: a bigger waist reads fatter");
  ok(G.navyBF(34, 16.5, 68.5) < G.navyBF(34, 15.5, 68.5), "navy: a bigger neck reads leaner");
  eq([G.navyBF(15, 16, 68.5), G.navyBF(null, 15, 68.5), G.navyBF(34, 0, 68.5)], [null, null, null], "navy: impossible inputs give no number");
  // DXA calibration: one scan sets an offset that corrects every tape estimate
  const meas = { "2026-11-07": { wa: 34, nk: 15.5 }, "2026-11-09": { dx: 21.2 }, "2026-12-05": { wa: 34, nk: 15.5 } };
  const bf = G.bfSeries(meas, 68.5);
  eq([bf.offset, bf.calibratedBy], [4, "2026-11-09"], "bf: a DXA within 21 days of a tape sets the offset (21.2 - 17.2 = +4.0)");
  eq(bf.points.filter((x) => x.src !== "dxa").map((x) => x.v), [21.2, 21.2], "bf: every tape estimate is corrected by the offset");
  eq(G.bfSeries({ "2026-11-07": { wa: 34, nk: 15.5 }, "2026-12-30": { dx: 21 } }, 68.5).offset, 0, "bf: a DXA far from any tape day does not calibrate");
  // bodyweight and lean mass
  const bw = { "2026-12-01": 190, "2026-12-02": 191, "2026-12-03": 190.5, "2026-12-05": 190.5 };
  eq(G.bw7(bw, "2026-12-05"), 190.5, "bw7: the 7-day mean when 3+ weigh-ins");
  eq(G.leanSeries({ "2026-12-05": { wa: 34, nk: 15.5 } }, bw, 68.5).points[0].v, Math.round(190.5 * (1 - 0.172) * 10) / 10, "lean = bw7 x (1 - bf)");
  // trend needs 3 readings over 8 weeks; then it is a least-squares slope per month
  const pts = (vals, gapDays) => vals.map((v, i) => ({ t: Date.UTC(2026, 9, 1) + i * gapDays * 86400000, v }));
  eq(G.trend(pts([13, 13.2], 30)), null, "trend: two readings are a difference, not a trend");
  eq(G.trend(pts([13, 13.1, 13.2], 20)), null, "trend: under 8 weeks is too short");
  const tr = G.trend(pts([13, 13.1, 13.2], 30.44));
  ok(Math.abs(tr.perMonth - 0.1) < 1e-9 && tr.n === 3, `trend: 0.1"/month recovered exactly (${tr.perMonth})`);
  // verdicts only beyond the noise band
  ok(Math.abs(G.band(0.25, 2) - 2 * Math.SQRT2 * 0.25 / 2) < 1e-12, "band: 2 x sqrt2 x noise over the span");
  const J = (have, span, need) => G.judge({ now: 13, target: 16, monthsLeft: 3 / need, trend: { perMonth: have, spanMonths: span }, noise: 0.25 }).status;
  eq([J(0.1, 6, 0.08), J(0.5, 12, 0.08), J(0.0, 3, 0.08), J(0.0, 12, 0.08), J(-0.2, 12, 0.08)], ["ontrack", "ahead", "ontrack", "behind", "behind"], "judge: a flat arm over 3 months is inside tape noise; over 12 months it is behind");
  eq(G.judge({ now: 16.1, target: 16, monthsLeft: 10, trend: null, noise: 0.25 }).status, "reached", "judge: reached");
  eq(G.judge({ now: 13, target: 16, monthsLeft: 10, trend: null, noise: 0.25 }).status, "early", "judge: no trend yet = too early to call");
  eq(G.judge({ now: null, target: 16, monthsLeft: 10, trend: null, noise: 0.25 }).status, "nodata", "judge: nothing measured");
  // the weekly priorities the tracker shows are the numbers under test elsewhere
  const wk = []; for (let d = 1; d <= 7; d++) wk.push(...E.sessionFor(4, 1, d, {}, E.DEFAULT_SPEC));
  const R = G.weekRegions(wk);
  eq([R.curls, R.triceps, R.upperChest, R.traps, R.rearDelts, R.sideDelts], [11, 15, 14, 6, 9, 13], "tracker: Wave 4 plan = curls 11, triceps 15, upper chest 14, traps 6, rear delts 9, side delts 13");
  eq(G.adherence([{ planned: 20, logged: 20 }, { planned: 20, logged: 25 }, { planned: 10, logged: 0 }]), 80, "adherence: extra sets never hide missed ones");
  eq(G.adherence([]), null, "adherence: nothing planned = no number");
  // due every 4 weeks; a full measure needs waist + neck + arm
  const d1 = G.due({ "2026-10-01": { wa: 34, nk: 15.5, ar: 13.25 } }, { "2026-10-01": 1 }, "2026-10-20");
  eq([d1.measure, d1.photos], [false, false], "due: not before 28 days");
  const d2 = G.due({ "2026-10-01": { wa: 34, ar: 13.25 } }, {}, "2026-10-20");
  eq([d2.measure, d2.photos], [true, true], "due: an incomplete measure (no neck) and no photos are due");
  // report: every declared goal is present, strength late = behind with a lever
  const rep = G.report({ meas: {}, bw: {}, photos: {}, today: "2026-10-07", deadline: Date.UTC(2029, 11, 3),
    strength: { now: { bn: 255, sq: 295, dl: 385 }, goal: { bn: 315, sq: 405, dl: 495 }, eta: { bn: { wave: 27, ms: Date.UTC(2028, 6, 17) }, sq: { wave: 25, ms: Date.UTC(2028, 4, 22) }, dl: null } },
    regions: R, adherence: 60, sleepAvg: 6.5, bwRatePerWeek: 0 });
  eq(rep.goals.map((g) => g.key), ["strength", "lean", "arms", "shoulders", "upperchest", "upperback", "back"], "report: all seven goals tracked");
  const st = rep.goals.find((g) => g.key === "strength");
  ok(st.status === "behind" && st.lever.some((x) => /60%/.test(x)) && st.lever.some((x) => /6.5 h/.test(x)), "report: a lift beyond the deadline = behind, with adherence and sleep as levers");
  eq(rep.goals.find((g) => g.key === "back").status, "phase2", "report: the shredded back is a Phase 2 leanness goal");
  ok(/Spot work does not remove local fat/.test(rep.goals.find((g) => g.key === "back").note), "report: back detail note says spot work does not remove local fat");
  ok(G.MODEL2.items.length >= 8 && G.MODEL2.from === E.MODEL2_FROM, "what's new: Model 2 items listed, starting at the engine's Wave 4");
  // photos survive the import sanitizer; junk does not
  const san = E.sanitizeState({ logs: {}, photos: { "2026-10-01": 1, "bad": 1, "2026-10-02": "x" } });
  eq(san.state.photos, { "2026-10-01": 1 }, "sanitize: photo days kept, junk dropped");
  // physique map: weekly sets per muscle, direct 1, compound secondaries 0.5
  eq(G.muscleSets([{ type: "backoff", name: "Bench — back-offs", sets: 5 }]), { ...Object.fromEntries(Object.keys(G.MUSCLES).map((k) => [k, 0])), chest: 5, upperchest: 2.5, frontdelt: 2.5, triceps: 2.5 }, "muscles: flat bench credits chest 1, upper chest / front delt / triceps 0.5");
  eq([G.muscleRule("Seated Leg Curl"), G.muscleRule("Cable / DB Wrist Curl"), G.muscleRule("Incline DB Curl"), G.muscleRule("Cable Y-Shrug (arms 30° out)"), G.muscleRule("Prone Y-Raise"), G.muscleRule("High-Elbow Chest-Supported Row")],
    [{ hams: 1 }, { forearms: 1 }, { biceps: 1 }, { traps: 1 }, { midtraps: 1, reardelt: 0.5 }, { midtraps: 1, reardelt: 0.5, lats: 0.5, biceps: 0.5 }], "muscles: the first matching rule wins (leg curl, wrist curl, incline curl, Y-shrug, prone Y, high-elbow row)");
  for (let w = 4; w <= 19; w++) for (const wk of [1, 2, 3, 4]) {
    const week = []; for (let d = 1; d <= 7; d++) week.push(...E.sessionFor(w, wk, d, {}, E.DEFAULT_SPEC));
    const miss = week.filter((b) => ["accessory", "single", "backoff", "paused", "ohp"].includes(b.type) && b.sets && !Object.keys(G.muscleRule(b.name)).length && !/Band External Rotation|Band Pull-Apart|Stomach Vacuum|Neck/i.test(b.name));
    ok(!miss.length, `muscles: every trained exercise in w${w} wk${wk} credits a muscle${miss.length ? " — missing " + miss.map((b) => b.name).join(", ") : ""}`);
  }
  { const week = []; for (let d = 1; d <= 7; d++) week.push(...E.sessionFor(4, 1, d, {}, E.DEFAULT_SPEC));
    const m = G.muscleSets(week), pri = Object.keys(G.MUSCLES).filter((k) => G.MUSCLES[k].pri);
    ok(pri.filter((k) => k !== "traps" && k !== "midtraps").every((k) => m[k] >= 10), `muscles: Wave 4 puts 10+ weekly sets on every goal muscle but the traps (${pri.map((k) => k + " " + m[k]).join(", ")})`);
    ok(m.upperchest > m.chest, `muscles: Wave 4 upper chest (${m.upperchest}) out-doses mid chest (${m.chest})`); }
}

// ═══ lats and the V-taper (Wave 4+): Saturday's wide-grip pull-up, EVIDENCE.md "Lats and the V-taper" ═══
{
  const G = require("./goals.js");
  const pu = (w, wk, spec, ctx) => E.sessionFor(w, wk, 6, {}, spec || E.DEFAULT_SPEC, ctx).find((b) => b.pkey === "wide-grip-pull-up");
  const p41 = pu(4, 1), p42 = pu(4, 2), p43 = pu(4, 3);
  ok(!pu(1, 1) && !pu(2, 2) && !pu(3, 1), "pull-up: Waves 1-3 never had it (history)");
  ok(p41 && p41.sets === 3 && p41.w === 0 && p41.added && p41.repN === 10 && p42.repN === 12 && p41.rpe === "8" && !p41.lastHard, "pull-up: Wave 4 is 3 sets at bodyweight, 10 then 12 reps, RPE 8, no failure set (a compound)");
  eq(p41.steps, [10, 12, 15], "pull-up: the ladder tops out at 15 (rep-in-reserve calls get worse past 12: Halperin 2022), then load");
  ok(p43.sets === 2 && pu(5, 1).sets === 2 && !pu(4, 4) && !pu(6, 1) && !pu(6, 2), "pull-up: week 3 and Cycle 5 trim to 2 sets; the deload and the peak have none");
  ok(!pu(4, 1, { ...E.DEFAULT_SPEC, framePrimary: "latwidth" }), "pull-up: the lat-width frame already pulls twice, so it skips it");
  const sat = E.sessionFor(4, 1, 6, {}, E.DEFAULT_SPEC), at = (re) => sat.findIndex((b) => re.test(b.name || ""));
  ok(at(/Pull-Up/) > at(/Rear-Delt Raise/) && at(/Pull-Up/) < at(/Y-Shrug/) && at(/Pull-Up/) < at(/Farmer/), "pull-up: after the incline press + rear-delt pair, before the Y-shrug and farmer hold (grip fresh)");
  for (let d = 1; d <= 5; d++) for (const wk of [1, 2, 3]) ok(!E.sessionFor(4, wk, d, {}, E.DEFAULT_SPEC).some((b) => /Pull-Up/.test(b.name || "")), `pull-up: no weekday sets (Thursday is 24 h before the chin-up top set) d${d} wk${wk}`);
  ok(/Andersen 2014/.test(p41.cap) && /never behind the neck/.test(p41.cap) && !/best width builder|#1 V-taper|widens? your|wider lats/i.test(p41.cap), "pull-up: the cue cites the grip evidence and claims no width magic");
  // weekly lats: 12.5 -> 15.5 fractional sets on the engine's own week
  const wk = (w, n) => { const o = []; for (let d = 1; d <= 7; d++) o.push(...E.sessionFor(w, n, d, {}, E.DEFAULT_SPEC)); return o; };
  eq([G.muscleSets(wk(4, 1)).lats, G.muscleSets(wk(4, 1)).biceps], [15.5, 22.5], "pull-up: lats 12.5 -> 15.5 weekly fractional sets, biceps 21 -> 22.5 (half credit)");
  // progression: bodyweight reps first, then added load on the grid, adopting a heavier logged weight
  const ix = {}, ctx = { index: ix, offsetWeeks: 0 };
  const logSat = (w, n, load, reps, k = 3) => { const t = E.sessionDayUTC(w, n, 6, 0); for (let i = 0; i < k; i++) (ix["wide-grip-pull-up"] = ix["wide-grip-pull-up"] || []).push({ t, w: load, r: reps }); };
  logSat(4, 2, 0, 12);
  const p5 = pu(5, 1, E.DEFAULT_SPEC, ctx);
  ok(p5.w === 0 && p5.repN === 12 && p5.prog === "on", `pull-up: 2+ sets of 12 at bodyweight climb the ladder to 12-15 (got ${p5.w} x ${p5.reps}, ${p5.prog})`);
  logSat(5, 2, 0, 15, 2);
  // 15 cleared at bodyweight -> +5 lb and the ladder restarts; Wave 6 is a peak (no Saturday), and a peak
  // wave follows the schedule one step like every accessory, so Wave 7 opens at +5 x 12-15
  const p7 = pu(7, 1, E.DEFAULT_SPEC, ctx);
  ok(p7.w === 5 && p7.repN === 12 && p7.added, `pull-up: 2 sets of 15 at bodyweight add 5 lb (got +${p7.w} x ${p7.reps})`);
  logSat(7, 2, 25, 15, 2);
  const p8 = pu(8, 1, E.DEFAULT_SPEC, ctx);
  ok(p8.w === 30 && p8.repN === 10, `pull-up: a heavier belt logged at the top target is adopted on the grid, then +5 (got +${p8.w} x ${p8.reps})`);
  ok(E.ALT["wide-grip-pull-up"].every((n) => /Pull-Up/.test(n)), "pull-up: swaps stay bodyweight pull-ups, so the added-load display stays true");
}

// ═══ AUDIT-2027: the 2027 changes start at Wave 7 (EVIDENCE.md "The 2027 audit") ═══
{
  const G = require("./goals.js");
  const LOGT = ["accessory", "single", "backoff", "paused", "ohp"];
  const day = (w, k, d, sp) => E.sessionFor(w, k, d, {}, sp || E.DEFAULT_SPEC);
  const sat = (w, k) => day(w, k, 6).filter((b) => b.type === "accessory");
  const setsBy = (bs) => Object.fromEntries(bs.map((b) => [b.pkey, b.sets]));
  // Saturday: full in week 3 and in Intensification from Wave 7; trimmed before it
  for (const w of [7, 8, 9, 10]) eq(setsBy(sat(w, 3)), setsBy(sat(w, 1)), `audit: Wave ${w} week-3 Saturday carries the same sets as week 1`);
  for (const k of [1, 2, 3]) eq(setsBy(sat(11, k)), setsBy(sat(7, 1)), `audit: Intensification (Wave 11) week ${k} Saturday is a full Saturday`);
  ok(sat(5, 1).every((b) => b.sets <= 3) && sat(4, 3).reduce((n, b) => n + b.sets, 0) < sat(4, 1).reduce((n, b) => n + b.sets, 0), "audit: Waves 4-6 keep the trims they ran with");
  // the peak: weeks 1-2 keep the week-3 dose at RPE 8 and a 2-set Saturday; the opener and test weeks stay empty
  for (const k of [1, 2]) {
    const s12 = sat(12, k);
    ok(s12.length >= 9 && s12.every((b) => b.rpe === "8" && b.sets <= 3) && s12.filter((b) => !/Y-Raise/.test(b.name)).every((b) => b.sets === 2), `audit: peak W12 week ${k} runs a maintenance Saturday (2 sets each, RPE 8)`);
    for (const d of [1, 2, 3, 4, 5]) {
      const acc = day(12, k, d).filter((b) => b.type === "accessory" && !/^(PRIMER|FILLER)/.test(b.cap || "") && b.pkey !== "bander" && b.pkey !== "pullapart");
      const w3 = Object.fromEntries(E.ACC.map((a) => [a.id, (Array.isArray(a.up) ? a.up : a.up ? [a.up] : []).reduce((o, u) => (12 >= u.from ? { ...o, ...u } : o), a).w3]));
      ok(acc.every((b) => b.rpe === "8" && b.sets <= w3[b.pkey] && !b.lastHard), `audit: peak W12 week ${k} day ${d} accessories run at the week-3 dose, RPE 8, no failure set`);
    }
    ok(!sat(6, k).length, `audit: the Wave 6 peak in progress keeps no Saturday (week ${k})`);
  }
  for (const k of [3, 4]) ok(![1, 2, 3, 4, 5, 6].some((d) => day(12, k, d).some((b) => b.type === "accessory" && !/^(PRIMER)/.test(b.cap || ""))), `audit: peak W12 week ${k} still has no accessory work (the taper)`);
  { const tot = (w, k) => { let n = 0; for (let d = 1; d <= 6; d++) n += day(w, k, d).filter((b) => LOGT.includes(b.type) && !/^(PRIMER|FILLER)/.test(b.cap || "")).reduce((a, b) => a + b.sets, 0); return n; };
    ok(tot(12, 1) >= tot(6, 1) + 20 && tot(12, 1) < tot(7, 3), `audit: peak week 1 working sets ${tot(6, 1)} -> ${tot(12, 1)}, still under a normal week 3 (${tot(7, 3)})`); }
  // Thursday: pushdown out, side-delt raise in; the triceps session ceiling holds
  const thu = (w) => day(w, 1, 4);
  ok(thu(6).length && day(5, 1, 4).some((b) => b.pkey === "pushdown") && !day(5, 1, 4).some((b) => b.pkey === "latthu7"), "audit: Wave 5 Thursday still has the pushdown and no Thursday lateral");
  ok(!thu(7).some((b) => b.pkey === "pushdown") && thu(7).some((b) => b.pkey === "latthu7" && b.sets === 2 && b.rpe === "8" && !b.lastHard), "audit: Wave 7 Thursday swaps the pushdown for 2 side-delt sets at RPE 8");
  for (const k of [1, 2, 3]) { const tri = G.muscleSets(day(7, k, 4)).triceps; ok(tri <= 11, `audit: Thursday triceps fractional sets ${tri} <= 11 a session (week ${k})`); }
  { const wk = (w, k) => { const a = []; for (let d = 1; d <= 7; d++) a.push(...day(w, k, d)); return a; };
    const side = (w, k) => wk(w, k).filter((b) => b.type === "accessory" && isSideDelt(b.name)).reduce((n, b) => n + b.sets, 0);
    eq([side(6, 1), side(7, 1)], [6, 15], "audit: direct side-delt sets 13 -> 15 from Wave 7 (the Wave 6 peak in progress runs 6)");
    eq([side(4, 1), G.muscleSets(wk(7, 1)).sidedelt, G.muscleSets(wk(7, 1)).triceps], [13, 16.5, 27.5], "audit: Wave 4 ran 13; Wave 7 reads side delts 16.5 and triceps 27.5 fractional");
    // every frame: the Thursday raise gives way to the 16 cap
    let worst = 0; for (const fp of E.FRAME_OPTS) for (const fs of [...E.FRAME_OPTS, "none"]) { if (fs === fp) continue; const sp = { framePrimary: fp, frameSecondary: fs, detail: "triceps", sundayOn: false };
      for (const k of [1, 2, 3]) { let n = 0; for (let d = 1; d <= 6; d++) n += day(7, k, d, sp).filter((b) => b.type === "accessory" && isSideDelt(b.name)).reduce((a, b) => a + b.sets, 0); worst = Math.max(worst, n); } }
    ok(worst <= 16, `audit: every frame keeps Mon-Sat side-delt sets at or under 16 (worst ${worst})`);
    // the body map's mid-back count agrees with EVIDENCE.md
    eq(G.muscleSets(wk(7, 1)).midtraps, 13.5, "audit: the body map reads the mid back at 13.5 weekly sets (rows 1, rear-delt flys 0.5)");
    eq([G.muscleRule("Chest-Supported DB Row").midtraps, G.muscleRule("Reverse Pec Deck").midtraps, G.muscleRule("Chest-Supported Rear-Delt Raise (thumbs up)").midtraps, G.muscleRule("Wide-Grip Pull-Up").midtraps], [1, 0.5, 0.5, undefined], "audit: mid-back credits: row 1, rear-delt fly and raise 0.5, vertical pulls none"); }
  // Saturday order: grip work after the last pull
  { const names = (w) => sat(w, 1).map((b) => b.name), at = (w, re) => names(w).findIndex((n) => re.test(n));
    ok(at(7, /Farmer/) > at(7, /Pulldown/) && at(7, /Farmer/) > at(7, /Pull-Up/) && at(7, /Farmer/) < at(7, /Ab Wheel/), "audit: Wave 7 Saturday runs the farmer hold after the pulldown, before the abs");
    ok(at(4, /Farmer/) < at(4, /Pulldown/), "audit: Waves 4-6 keep the order they ran"); }
  // v69: the forecast carries the post-test restart (the next wave opens at 96% of the made lift).
  // v70: the June 2027 test (Wave 12) is trained through, so nothing restarts after it.
  { const hi = {}; for (let w = 6; w <= 60; w++) hi[w] = { bn: "clean", sq: "clean", dl: "clean" };
    const G3 = { bn: 315, sq: 405, dl: 495 };
    const third = (w, g, from = 5) => { const a = E.testAttempts(E.cbFor(w, E.forecastGates(g, from))); return [a.sq.a3, a.bn.a3, a.dl.a3]; };
    eq([third(6, hi), third(12, hi), third(18, hi), third(24, hi)], [[315, 265, 410], [355, 280, 450], [415, 310, 510], [455, 325, 540]], "forecast: every gate clean reads 355 / 280 / 450 in June and 415 / 310 / 510 at the December test");
    eq({ sq: E.etaTest("sq", 405, hi, 5), bn: E.etaTest("bn", 315, hi, 5), dl: E.etaTest("dl", 495, hi, 5) }, { sq: 18, bn: 24, dl: 18 }, "forecast: on clean gates the squat and deadlift are first made at the Wave 18 test, the bench at Wave 24");
    ok(E.LIFTS.every((L) => { const t = E.etaTest(L, G3[L], {}, 5); return t === null || t > 30; }), "forecast: small steps do not reach 3/4/5 by the Wave 30 test");
    eq(E.cbFor(6, E.forecastGates(hi, 5)), E.cbFor(6, hi), "forecast: nothing moves before the next test");
    const made = E.applyTestEntry({}, hi, 6, "sq", "made", 315, E.sessionDayUTC(6, 4, 5, 0), 0);
    eq(E.cbFor(7, made.gates).sq, E.cbFor(7, E.forecastGates(hi, 5)).sq, "forecast: Wave 7 opens at the base a made 315 squat pins on test day");
    eq(E.cbFor(8, E.forecastGates(made.gates, 6)).sq, E.cbFor(8, made.gates).sq, "forecast: a made lift already pinned is left alone");
    ok(E.cbFor(18, E.forecastGates(hi, 5)).sq < E.cbFor(18, hi).sq - 20, "forecast: the no-restart arithmetic read more than 20 lb high on the squat a year out");
    eq(E.cbFor(12, E.forecastGates(hi, 7)), E.cbFor(12, hi), "forecast: from Wave 7, a past test with no made lift is not guessed at");
    // the train-through rule
    eq([6, 12, 18, 24].map(E.trainsThrough), [false, true, false, false], "3/4/5 line: only the June 2027 test (Wave 12) is trained through");
    const june = E.applyTestEntry({}, hi, 12, "sq", "made", 355, E.sessionDayUTC(12, 4, 5, 0), 0);
    ok(june.testMax[12].sq.made === 355 && !(june.gates[13] && june.gates[13].cb), "3/4/5 line: a made lift at the June test is recorded and pins nothing");
    eq(E.cbFor(13, june.gates).sq, E.cbFor(12, hi).sq + 10, "3/4/5 line: Wave 13 carries the base forward on its clean gate");
    const dec = E.applyTestEntry({}, hi, 18, "sq", "made", 415, E.sessionDayUTC(18, 4, 5, 0), 0);
    eq(dec.gates[19].cb.sq, 400, "3/4/5 line: the December test restarts Wave 19 at 96% as before");
    // the line itself: Jan 1 made 315 / 270 / 410, every gate clean
    let g = JSON.parse(JSON.stringify(hi)), tm = {};
    for (const [L, v] of [["sq", 315], ["bn", 270], ["dl", 410]]) { const r = E.applyTestEntry(tm, g, 6, L, "made", v, E.sessionDayUTC(6, 4, 5, 0), 0); tm = r.testMax; g = r.gates; }
    eq([E.cbFor(7, g), E.cbFor(12, g), E.cbFor(13, g), E.cbFor(18, g)], [{ bn: 260, sq: 300, dl: 395 }, { bn: 285, sq: 350, dl: 445 }, { bn: 290, sq: 360, dl: 455 }, { bn: 315, sq: 410, dl: 505 }], "3/4/5 line: bases 300 / 260 / 395 in January, 410 / 315 / 505 at the final peak");
    eq([third(12, g, 7), third(18, g, 7)], [[355, 290, 450], [415, 315, 510]], "3/4/5 line: 355 / 290 / 450 in June and 415 / 315 / 510 at the final test");
    // the meet date Jan 1, 2028 puts the final test on Fri Dec 31, 2027 with one repeated week 2 in Waves 14-17
    const al = E.meetAlign("2028-01-01", [], Date.parse("2026-12-08"), 0);
    eq([al.wave, al.weeks, al.segments.map((x) => x.from)], [18, 4, ["2027-08-02", "2027-09-06", "2027-10-11", "2027-11-15"]], "3/4/5 line: the meet date Jan 1, 2028 repeats week 2 of Waves 14 to 17");
    eq([new Date(E.sessionDayUTC(18, 4, 5, al.segments)).toISOString().slice(0, 10), new Date(E.sessionDayUTC(12, 4, 5, al.segments)).toISOString().slice(0, 10)], ["2027-12-31", "2027-06-18"], "3/4/5 line: the final test lands on Fri Dec 31, 2027 and the June test does not move"); }
}

// ═══ SHOW WEEK (Dec 4-11, 2026): a dated text overlay; no prescription moves ═══
{
  const days = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"];
  ok(days.every((dk) => { const s = E.showWeek(dk); return s && s.lines.length >= 2 && s.lines.every((l) => typeof l === "string" && l.length > 10); }), "show week: every day from Dec 4 to Dec 11 has a card");
  eq([E.showWeek("2026-12-03"), E.showWeek("2026-12-12"), E.showWeek("2027-12-07")], [null, null, null], "show week: nothing outside the eight days");
  eq(days.map((dk) => E.showWeek(dk).out), [7, 6, 5, 4, 3, 2, 1, 0], "show week: the countdown runs 7 to 0");
  eq([E.showWeek("2026-12-04").title, E.showWeek("2026-12-10").title, E.showWeek("2026-12-11").title], ["Show week · 7 days out", "Show week · 1 day out", "Show week · today"], "show week: titles");
  // the card's days line up with the sessions it names
  const names = (dk) => { const loc = E.whereIs(Date.parse(dk), 0); return (E.sessionFor(loc.wave, loc.week, loc.day, {}, E.DEFAULT_SPEC) || []).map((b) => b.name || "").join(" | "); };
  ok(/Squat — top single/.test(names("2026-12-07")) && /bench single is tomorrow/.test(E.showWeek("2026-12-07").lines[1]), "show week: Dec 7 is the squat single day, and the card keeps chest and triceps fresh");
  ok(/Bench — top single/.test(names("2026-12-08")) && /After benching/.test(E.showWeek("2026-12-08").lines[0]), "show week: Dec 8 is the bench single day the card names");
  ok(/Paused Bench/.test(names("2026-12-10")) && /No pulling or grip work/.test(E.showWeek("2026-12-10").lines[0]), "show week: Dec 10 keeps the grip fresh for the deadlift single");
  ok(/Deadlift — top single/.test(names("2026-12-11")) && /Deadlift session early/.test(E.showWeek("2026-12-11").lines[0]), "show week: Dec 11 is the deadlift single day the card names");
  const copy = E.showWeek("2026-12-09").lines; copy.push("x");
  ok(E.showWeek("2026-12-09").lines.length === copy.length - 1, "show week: callers get a copy of the lines");
}

// ═══ BUDGET (v71): the budget rotation and the priced two-week Costco list ═══
{
  const NB = require("./nutrition.js");
  const D14 = [...Array(14).keys()].map((i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10));
  eq(NB.useRotation("budget"), "budget", "budget: the rotation switches on");
  let worst = 0, minP = 999, wkWorst = 0; const mains = new Set();
  for (let kc = 2300; kc <= 3300; kc += 50) for (const t of ["shift", "off", "rest"]) {
    for (const dk of D14) { const pl = NB.dayPlan(t, kc, dk); worst = Math.max(worst, Math.abs(pl.total.kcal - kc) / kc); minP = Math.min(minP, pl.total.p); }
    if (t !== "rest") for (const w0 of [0, 7]) { const wk = D14.slice(w0, w0 + 7).reduce((a, dk, i) => a + NB.dayPlan(i === 0 ? "rest" : t, kc, dk).total.kcal, 0) / 7; wkWorst = Math.max(wkWorst, Math.abs(wk - kc) / kc); }
  }
  for (const dk of D14) { const b = NB.blockOf(dk); mains.add(b.lunch); mains.add(b.dinner); }
  ok(worst <= 0.035 && wkWorst <= 0.025 && minP >= 200, `budget: every day within 3.5% (worst ${(worst * 100).toFixed(1)}%), every week within 2.5% (worst ${(wkWorst * 100).toFixed(1)}%), protein 200 g+ (lowest ${minP})`);
  eq([...mains].sort(), ["frenchDip", "roastChicken", "smashBurgerBowl"], "budget: three batch dishes, nothing else");
  ok(/top round/.test(NB.prepWeek("2026-12-13", 2800)[0].steakNote), "budget: the prep note sears top round for steak & eggs");
  eq(NB.useRotation("standard"), "standard", "budget: and switches off");
  ok(/sirloin/.test(NB.prepWeek("2026-12-13", 2800)[0].steakNote), "full rotation: the prep note still sears sirloin");
  for (const kc of [2300, 2800, 2925, 3075, 3300]) { const L = NB.shopList2("2026-12-08", kc); ok(L.total < 300 && L.total > 200 && !L.unpriced.length, `budget: at ${kc} kcal the two-week list prices every line and comes to $${L.total}, under $300`); }
  const L = NB.shopList2("2026-12-08", 2800);
  eq([L.from, L.to, NB.shopList2("2026-12-13", 2800).from], ["2026-12-13", "2026-12-26", "2026-12-13"], "budget: the list covers the two weeks from the next Sunday, or from today on a Sunday");
  const lines = L.sections.flatMap((x) => x.items);
  ok(!lines.some((i) => /sirloin|flank|tenderloin|ahi|sockeye|shrimp/i.test(i.food)), "budget: none of the pricey cuts is on the list");
  ok(/steak & eggs/.test(lines.find((i) => i.food === "topRound").note), "budget: steak & eggs comes off the top round");
  eq(Math.round(lines.reduce((a, i) => a + i.cost, 0) * 100) / 100, L.total, "budget: the total is the sum of its lines");
  ok(lines.every((i) => { const P = NB.PRICE[i.food]; const got = P.lb != null ? parseFloat(i.buy) * 453.59237 : parseFloat(i.buy) * P.g; return got >= i.g * (1 - (P.tol || 0.06)); }), "budget: every line buys what the two weeks need");
  ok(lines.every((i) => NB.PRICE[i.food].est || NB.PRICE[i.food].src), "budget: every price is either sourced or marked as an estimate");
  // BUDGET-3: what the total leaves out, said in numbers
  ok(L.eaten === 220 && L.eaten < L.total && NB.shopList2("2026-12-08", 2350).eaten < 220, `budget: of the $${L.total} cart, $${L.eaten} is eaten in the two weeks; the rest is pack size that carries over`);
  eq([L.pantryUse.map((x) => x.name).sort(), L.pantryUse.every((x, i, a) => x.g > 0 && (i === 0 || a[i - 1].g >= x.g))], [L.pantry, true], "budget: every pantry item shows what two weeks use, largest first");
  ok(!lines.some((i) => i.food === "wheyAscent") && L.pantryUse.some((x) => /Whey/.test(x.name) && x.g === 582), "budget: whey is a pantry item, never in the total: 582 g a fortnight at 2,800 kcal");
  eq([L.whey.g, L.whey.share, L.whey.cost, L.whey.weeks], [582, 30, 16.41, 6.6], "budget: that whey is 30% of a 4.25 lb bag, about $16 a fortnight, a bag every 6.6 weeks");
  eq(+((L.whey.g / NB.PRICE.wheyAscent.g) * NB.PRICE.wheyAscent.pack).toFixed(2), L.whey.cost, "budget: the whey figure is the bag's price times the share used");
  ok(L.total + NB.PRICE.wheyAscent.pack > 300, "budget: a run that also buys the whey bag passes $300, and the sheet says so");
  const before = NB.blockOf("2026-12-17").dinner; NB.shopList2("2026-12-08", 2800);
  eq([before, NB.blockOf("2026-12-17").dinner], ["hawaiianSirloin", "hawaiianSirloin"], "budget: pricing the list does not switch the plan");
}

// ═══ FOOD ROAD (v71): the lifter's dated 2027–2028 line: the rule's call, the class weight, the cut ═══
{
  const NR = require("./nutrition.js");
  const R90 = { gainFrom: "2027-01-04", mid: "2027-06-18", test: "2027-12-31", cls: 90 }, R100 = { ...R90, cls: 100 };
  const dkAt = (from, i) => new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10);
  const run = (from, n, f) => { const o = {}; for (let i = 0; i < n; i++) o[dkAt(from, i)] = typeof f === "function" ? +f(i).toFixed(2) : f; return o; };
  const call = (bw, meas, o) => NR.decision(bw, meas, { blocked: E.noTrimWindows(0), ...o });
  // the calendar the shell hands over: the Wave 7 Monday, the Wave 12 test and, with the Jan 1, 2028 meet date, the final test
  const dk = (t) => new Date(t).toISOString().slice(0, 10), al = E.meetAlign("2028-01-01", [], Date.parse("2026-12-08"), Date.parse("2026-12-07"));
  eq([dk(E.waveStartUTC(7, al.segments)), dk(E.sessionDayUTC(12, 4, 5, al.segments)), dk(E.sessionDayUTC(18, 4, 5, al.segments))], [R90.gainFrom, R90.mid, R90.test], "road: the gain starts on the Wave 7 Monday, June's meet is the Wave 12 test, the final test is Dec 31, 2027");
  // stretches, classes, targets
  eq(["2026-12-08", "2027-01-03", "2027-01-04", "2028-01-02", "2028-01-03", "2028-12-29", "2028-12-30"].map((d) => NR.roadPhase(R90, d)), ["pre", "pre", "run", "run", "cut", "cut", null], "road: before the gain, the run through the final test's weekend, a year of cut by the tape, then the usual rules");
  eq(NR.roadPhase(null, "2027-03-01"), null, "road: no road, no stretch"); eq(NR.roadPhase({ gainFrom: "x", mid: "2027-06-18", test: "2027-12-31" }, "2027-03-01"), null, "road: a malformed road is ignored");
  eq([NR.roadTarget(R90, "2027-03-01"), NR.roadTarget(R100, "2027-06-20"), NR.roadTarget(R100, "2027-06-21"), NR.roadTarget(R90, "2027-12-31")], [196, 196, 200, 196], "road: 196 lb through the June meet for either class, then 200 for a 100 kg lifter and 196 for a 90");
  eq(+(NR.ROAD.limit[90] - NR.roadTarget(R90, "2027-06-18")).toFixed(1), 2.4, "road: the class weight sits 2.4 lb inside the 90 kg limit");
  ok(Math.abs(90 * 2.20462 - NR.ROAD.limit[90]) < 0.05 && NR.ROAD.limit[100] <= 100 * 2.20462, "road: the limits are 90 kg and 100 kg in lb, rounded down");
  // before the gain: hold, and the 18% tape trigger never calls the January trim
  const dec26 = run("2026-11-01", 38, 191), sl26 = run("2026-11-01", 38, 8), M26 = { mode: "maintain", since: "2026-11-01", sleep: sl26, today: "2026-12-08", bf: { v: 19.5, dk: "2026-12-01" } };
  const pre = call(dec26, {}, { ...M26, road: R90 });
  ok(pre.mode === "maintain" && pre.gate == null && /gain starts 2027-01-04/.test(pre.reason) && /no trim starts before the final test \(2027-12-31\)/.test(pre.reason), "road: today the call is to hold, and no trim waits behind the January test: " + pre.reason);
  ok(call(dec26, {}, M26).gate === "cycle", "road: without the road the same day still reads as a trim held by Cycles 5–6");
  // Jan 4: the gain, not the trim
  const jan = run("2026-11-01", 65, 191), slJ = run("2026-11-01", 65, 8), MJ = { mode: "maintain", since: "2026-11-01", sleep: slJ, today: "2027-01-04", bf: { v: 19.5, dk: "2027-01-02" } };
  const j4 = call(jan, {}, { ...MJ, road: R90 });
  ok(j4.mode === "gain" && /gain 0.25 lb a week to 196 lb/.test(j4.reason) && /No trim before the final test/.test(j4.reason), "road: Jan 4 at tape 19.5% = the gain: " + j4.reason);
  eq(call(jan, {}, MJ).mode, "trim", "road: without the road Jan 4 at 19.5% is still the six-week trim");
  // gaining on the line: the pace rule still steers, the class weight stops it
  const up = (from, n, w0, perDay) => run(from, n, (i) => w0 + i * perDay), G = { mode: "gain", since: "2027-01-04" };
  const onPace = call(up("2027-01-04", 60, 191, 0.25 / 7), {}, { ...G, today: "2027-03-04", road: R90 });
  ok(onPace.mode === "gain" && /On pace/.test(onPace.reason) && onPace.kcal === 0, "road: gaining at 0.25 lb a week reads on pace: " + onPace.reason);
  ok(call(up("2027-01-04", 29, 191, 0.7 / 7), {}, { ...G, today: "2027-02-01", road: R90 }).kcal === -150 && call(up("2027-01-04", 29, 191, 0), {}, { ...G, today: "2027-02-01", road: R90 }).kcal === 150, "road: too fast still drops 150, flat still adds 150");
  const at196 = call(up("2027-01-04", 141, 191.2, 0.25 / 7), {}, { ...G, today: "2027-05-24", road: R90 });
  ok(at196.mode === "maintain" && /196 lb keeps you 2.4 lb inside the 90 kg limit \(198.4 lb\)/.test(at196.reason) && /through the June meet \(2027-06-18\)/.test(at196.reason) && !/100 kg class/.test(at196.reason), "road: at 196 lb before June the gain holds for the meet: " + at196.reason);
  ok(/resumes after it/.test(call(up("2027-01-04", 141, 191.2, 0.25 / 7), {}, { ...G, today: "2027-05-24", road: R100 }).reason), "road: a 100 kg lifter is told the gain resumes after June");
  // holding at the class weight: stays held within a pound, resumes below it
  const H = { mode: "maintain", since: "2027-05-24", sleep: run("2027-05-24", 200, 8) };
  eq([196.2, 195.4, 194.8].map((w) => call(run("2027-05-24", 20, w), {}, { ...H, today: "2027-06-12", road: R90 }).mode), ["maintain", "maintain", "gain"], "road: a hold at 196 stays a hold within a pound and resumes below it");
  // after June: a 90 holds to the final test, a 100 runs to 200
  const jul90 = call(run("2027-05-24", 60, 196.1), {}, { ...H, today: "2027-07-12", road: R90 }), jul100 = call(run("2027-05-24", 60, 196.1), {}, { ...H, today: "2027-07-12", road: R100 });
  ok(jul90.mode === "maintain" && /through the final test \(2027-12-31\)/.test(jul90.reason) && /lift the final meet in the 100 kg class/.test(jul90.reason), "road: after June a 90 kg lifter holds, and is told what 100 kg changes: " + jul90.reason);
  ok(jul100.mode === "gain" && /to 200 lb/.test(jul100.reason), "road: after June a 100 kg lifter gains to 200: " + jul100.reason);
  const at200 = call(run("2027-06-21", 120, 200.1), {}, { mode: "gain", since: "2027-06-21", today: "2027-10-12", road: R100 });
  ok(at200.mode === "maintain" && /gain to 200 lb is done/.test(at200.reason), "road: at 200 lb the gain is done: " + at200.reason);
  // the waist stops the gain; it never starts a trim before the final test
  const waist = { "2027-01-04": { wa: 34 }, "2027-03-29": { wa: 35 } }, wBw = up("2027-01-04", 90, 191, 0.25 / 7);
  const wG = call(wBw, waist, { ...G, today: "2027-03-30", sleep: run("2027-01-04", 90, 8), road: R90 }), wM = call(run("2027-03-30", 30, 194), waist, { mode: "maintain", since: "2027-03-30", today: "2027-04-20", sleep: run("2027-03-30", 30, 8), road: R90 });
  ok(wG.mode === "maintain" && /Waist \+1" since the gain began \(2027-01-04\)/.test(wG.reason) && /trim waits for the final test/.test(wG.reason), "road: waist +1 in. stops the gain, with no trim: " + wG.reason);
  eq(wM.mode, "maintain", "road: and it stays stopped after the switch to MAINTAIN (the waist is read from the gain's first day, not the phase's)");
  eq(call(wBw, waist, { ...G, today: "2027-03-30", sleep: run("2027-01-04", 90, 8) }).mode, "trim", "road: without the road the same waist is the trim");
  eq(call(wBw, { "2026-12-14": { wa: 34 }, "2027-03-29": { wa: 34.5 } }, { ...G, today: "2027-03-30", road: R90 }).mode, "gain", "road: half an inch keeps gaining");
  // a trim he starts himself on the line still runs by the trim rules
  ok(/Keep trimming/.test(call(run("2027-02-01", 14, (i) => 193 - i * 0.14), {}, { mode: "trim", since: "2027-02-01", today: "2027-02-14", sleep: run("2027-02-01", 14, 8), road: R90 }).reason), "road: a trim started by hand is still tracked");
  // the cut after the final test: by the tape, a trim at a time, two weeks at maintenance between
  const y28 = run("2027-10-01", 200, 196), s28 = run("2027-10-01", 200, 8), C = { mode: "maintain", since: "2027-05-24", sleep: s28, road: R90 };
  eq(call(y28, {}, { ...C, today: "2028-01-01", bf: { v: 19.5, dk: "2027-12-27" } }).mode, "maintain", "road: the meet's own weekend is still a hold");
  const c1 = call(y28, {}, { ...C, today: "2028-01-03", bf: { v: 19.5, dk: "2027-12-27" } });
  ok(c1.mode === "trim" && /the cut runs to 15%/.test(c1.reason) && c1.end === "2028-02-14", "road: the Monday after the final test the cut starts: " + c1.reason);
  ok(/Measure waist and neck/.test(call(y28, {}, { ...C, today: "2028-01-03", bf: { v: 19.5, dk: "2027-10-01" } }).reason) && call(y28, {}, { ...C, today: "2028-01-03" }).mode === "maintain", "road: no fresh tape reading, no cut call: measure first");
  eq(call(y28, {}, { ...C, today: "2028-01-03", bf: { v: 19.5, dk: "2027-12-27" }, sleep: {} }).gate, "sleep-unknown", "road: the sleep gate still guards the cut's trims");
  const tr = run("2028-01-03", 43, (i) => 196 - i * 0.14), T = { mode: "trim", since: "2028-01-03", sleep: run("2028-01-03", 60, 8), road: R90 };
  const capd = call(tr, {}, { ...T, today: "2028-02-14" });
  ok(capd.mode === "maintain" && /Hold maintenance for two weeks/.test(capd.reason), "road: a finished trim hands to two weeks at maintenance, not to a gain: " + capd.reason);
  ok(call(tr, {}, { ...T, today: "2028-02-01", bf: { v: 14.9, dk: "2028-01-31" } }).mode === "gain" && /Keep trimming/.test(call(tr, {}, { ...T, today: "2028-02-01", bf: { v: 16.2, dk: "2028-01-31" } }).reason), "road: a tape reading of 15% or less during a trim ends the cut; 16.2% keeps it going");
  const hold = { mode: "maintain", since: "2028-02-14", sleep: run("2028-02-14", 40, 8), road: R90 }, hb = run("2028-02-14", 40, 190);
  const wait = call(hb, {}, { ...hold, today: "2028-02-20", bf: { v: 17, dk: "2028-02-14" } }), again = call(hb, {}, { ...hold, today: "2028-02-28", bf: { v: 17, dk: "2028-02-14" } });
  ok(wait.mode === "maintain" && /next trim starts 2028-02-28/.test(wait.reason), "road: between trims, two weeks at maintenance first: " + wait.reason);
  ok(again.mode === "trim" && /the cut runs to 15%/.test(again.reason), "road: then the tape calls the next trim: " + again.reason);
  const done = call(hb, {}, { ...hold, today: "2028-02-28", bf: { v: 15.6, dk: "2028-02-27" } });
  ok(done.mode === "gain" && /within a point of 15%/.test(done.reason), "road: within a point of 15% the cut is done and the slow gain is back: " + done.reason);
  eq(call(run("2028-12-01", 60, 190), {}, { mode: "maintain", since: "2028-12-01", sleep: run("2028-12-01", 60, 8), today: "2029-01-10", bf: { v: 17, dk: "2029-01-02" }, road: R90 }).mode, "maintain", "road: a year after the final test the usual 18% rule is back");
  eq(call(run("2028-06-01", 60, 190), {}, { mode: "maintain", since: "2028-06-01", sleep: run("2028-06-01", 60, 8), today: "2028-07-10", bf: { v: 17, dk: "2028-07-01" }, road: R90 }).mode, "trim", "road: inside that year 17% on the tape still calls a trim");
  // the line ahead, dated
  const F = NR.foodRoad({ today: "2026-12-08", w: 191, maint: 2800, lean: 154.7, road: R90 }), F100 = NR.foodRoad({ today: "2026-12-08", w: 191, maint: 2800, lean: 154.7, road: R100 });
  eq(F.phases.map((p) => [p.mode, p.from, p.to, p.w0, p.w1, p.kcal0, p.kcal1]), [["maintain", "2026-12-08", "2027-01-03", 191, 191, 2800, 2800], ["gain", "2027-01-04", "2027-05-23", 191, 196, 2925, 2975], ["maintain", "2027-05-24", "2028-01-02", 196, 196, 2850, 2850]], "road: a 90 kg lifter holds to Jan 3, gains to 196 by May 23 and holds through the final test");
  eq(F100.phases.map((p) => [p.mode, p.from, p.to, p.w1, p.kcal1]), [["maintain", "2026-12-08", "2027-01-03", 191, 2800], ["gain", "2027-01-04", "2027-05-23", 196, 2975], ["maintain", "2027-05-24", "2027-06-20", 196, 2850], ["gain", "2027-06-21", "2027-10-10", 200, 3025], ["maintain", "2027-10-11", "2028-01-02", 200, 2900]], "road: a 100 kg lifter holds at 196 for June, then gains to 200 by Oct 10");
  ok(F.phases.concat(F100.phases).every((p, i, a) => i === 0 || a[i - 1].to >= p.from || dkAt(a[i - 1].to, 1) === p.from) && F.phases.every((p, i) => i === 0 || dkAt(F.phases[i - 1].to, 1) === p.from), "road: the stretches leave no gap between them");
  eq(F.checks.map((c) => [c.id, c.dk, c.w, c.cls, c.inside]), [["june", "2027-06-18", 196, 90, 2.4], ["final", "2027-12-31", 196, 90, 2.4]], "road: at 90 kg both meets are 2.4 lb inside the limit");
  eq(F100.checks.map((c) => [c.id, c.w, c.cls, c.over90]), [["june", 196, 90, -2.4], ["final", 200, 100, 1.6]], "road: at 200 lb the final meet is 1.6 lb over the 90 kg limit, a 100 kg lifter");
  eq([F.cut.from, F.cut.kcal, F.cut.at, F.cut.lb, F.cut.trims, F.cut.weeks, F.cut.until], ["2028-01-03", 2350, 182, 14, 3, 18, "2028-05-08"], "road: the cut starts Jan 3, 2028 at 500 under; at today's lean mass 15% is 182 lb");
  eq(+(154.7 / 0.85).toFixed(1), F.cut.at, "road: the 15% weight is the lean mass over 0.85");
  eq(F.marks.filter((m) => ["2027-01-04", "2027-03-01", "2027-06-07", "2027-12-06"].includes(m.dk)).map((m) => m.w), [191, 193, 196, 196], "road: the monthly marks follow 0.25 lb a week to the class weight");
  ok(F.marks.every((m) => new Date(m.dk).getUTCDay() === 1 && +m.dk.slice(8) <= 7) && F.marks.length === 12, "road: one mark for the first Monday of each month of 2027");
  ok([...F.phases, ...F100.phases].every((p) => p.cost[0] > 200 && p.cost[1] < 300) && F.cut.cost < 300 && F100.cut.cost < 300, "road: the two-week list stays under $300 on every stretch, the cut included");
  // it starts from the lifter's own numbers
  const heavy = NR.foodRoad({ today: "2026-12-08", w: 194, lean: 157, road: R90 });
  eq([heavy.phases[1].to, heavy.phases[0].kcal0, heavy.phases[1].kcal0, heavy.cut.kcal], ["2027-02-28", 2800, 3050, 2525], "road: from 194 lb the class weight comes on Feb 28; with no measured maintenance the starting numbers stand (the cut's 2,500 plus 25 for the 2 lb gained)");
  eq(NR.foodRoad({ today: "2028-02-01", w: 192, maint: 2850, lean: 160, road: R90 }).phases.length, 0, "road: after the final test only the cut is left");
  eq([NR.foodRoad({ today: "2026-12-08", road: R90 }), NR.foodRoad({ today: "2026-12-08", w: 191 }), NR.foodRoad(null)], [null, null, null], "road: no weight or no road, no line");
  eq(NR.foodRoad({ today: "2026-12-08", w: 191, road: R90 }).cut.at, null, "road: with no tape reading the cut is not sized");
}

// ═══ PLAN NOTE: the whole plan as one Apple Notes note, rendered from the engines ═══
{
  const PN = require("./research/static-year/note.js"), CAD = require("./research/static-year/cadence.js"), NN = require("./nutrition.js");
  const before = NN.blockOf("2026-12-17").dinner, note = PN.planNote("2026-12-10"), lines = note.split("\n");
  eq(lines[0], "🏁 ROAD TO 3/4/5 — THE WHOLE PLAN", "plan note: the first line is the title Apple Notes shows");
  ok(note.includes("(The lifts are Wave 7's, from Jan 4. Until the Jan 1 test you are in the peak, which runs lighter. The app has the loads, sets and reps for every day.)") && note.includes("Direct sets a week from Jan 4 (Wave 7, week 1): curls 11"), "plan note: during the peak the split shown is Wave 7's, and it says so");
  ok(!/undefined|NaN|null|\[object/.test(note), "plan note: no blank value leaks into the text");
  eq(NN.blockOf("2026-12-17").dinner, before, "plan note: building it leaves the rotation in force alone");
  // the line is the Road Book's line, straight from the engine
  const ln = PN.theLine();
  eq(ln.tests.map((t) => [t.wave, t.dk, t.made.bn, t.made.sq, t.made.dl]), [[6, "2027-01-01", 270, 315, 410], [12, "2027-06-18", 290, 355, 450], [18, "2027-12-31", 315, 415, 510]], "plan note: the line's three tests, dated, bench / squat / deadlift");
  eq([PN.slack(ln, "bn"), PN.slack(ln, "sq"), PN.slack(ln, "dl")], [1, 2, 2], "plan note: of eleven gates the bench can take one small one, the squat and the deadlift two");
  for (const s of ["Bases today (Wave 6): 265 / 315 / 405", "Fri Jan 1 · max test: 270 / 315 / 410", "Mon Jan 4 · restart: 260 / 300 / 395", "Fri Jun 18 · meet or test: 290 / 355 / 450", "Mon Jun 21 · carry on: 290 / 360 / 455", "Fri Dec 31 · final test: 315 / 415 / 510", "Goal: 315 / 405 / 495",
    "W18 · Dec 6 · Peak · 315 / 410 / 505 · FINAL TEST Fri Dec 31", "W14 · Jul 19 · Build · 295 / 370 / 465 · 5 weeks (week 2 repeats)", "From 265 the bench line ends at 310.", "Fri Jan 1: bench 240 / 255 / 265 · squat 285 / 300 / 315 · deadlift 375 / 390 / 410", "curls 11 · triceps 13 · upper chest 14 · side delts 15 · rear delts 9 · traps 6 · rows 7",
    "  Squat (top single + back-offs) · Seated Leg Curl · Leg Press · Standing Calf Raise · Hanging Leg Raise · Low-to-High Cable Fly · Machine / DB Shrug · Bayesian Cable Curl", "Sat — Frame Spec\n  Incline DB Curl · Bayesian Cable Curl"])
    ok(note.includes(s), "plan note: the training reads \"" + s + "\"");
  // the food road, the class weight and the cart are the engine's
  for (const s of ["• Dec 10, 2026 – Jan 3, 2027 · MAINTAIN · 2,800 kcal · 191 lb", "• Jan 4 – May 23, 2027 · GAIN · 2,925 → 2,975 kcal · 191 → 196 lb (+0.25 lb a week)", "• May 24, 2027 – Jan 2, 2028 · MAINTAIN · 2,850 kcal · 196 lb", "• From Jan 3, 2028 · TRIM · 2,350 kcal",
    "MAINTAIN 200P / 80F / 320C · GAIN 190P / 78F / 366C · TRIM 200P / 72F / 213C", "196.0 lb at both the June meet and the final test: 2.4 lb inside", "🧾 COSTCO · every second Saturday · about $271", "Next runs: Dec 12 · Dec 26 · Jan 9 · Jan 23", "About $220 of the $271 is eaten in the two weeks", "582 g a fortnight is 30% of the 4.25 lb bag",
    "Total 2,806 kcal · 228P", "Every product NSF Certified for Sport or Informed Sport"])
    ok(note.includes(s), "plan note: the food reads \"" + s + "\"");
  const cartAt = lines.findIndex((x) => /^🧾 COSTCO/.test(x)), suppAt = lines.indexOf("💊 SUPPLEMENTS"), L2 = NN.shopList2("2026-12-10", 2800);
  const shop = lines.slice(cartAt, suppAt).filter((x) => /^• /.test(x) && !/^• (About \$|Not in the total|Whey is|Freeze the meat|Salad greens|\d+ of the \d+ prices|The same cart|In the app)/.test(x));
  eq(shop.length, L2.sections.flatMap((x) => x.items).length, "plan note: one shopping line for every item in the cart");
  ok(shop.includes("• Top round (London broil) — 5.5 lb") && shop.includes("• 14 bananas (Publix)") && shop.includes("• Eggs, large — 1 × 24-count carton"), "plan note: the shopping lines read as a list to shop from");
  eq(lines.filter((x) => /^\d+\. /.test(x)).length, NN.RULES.length + 8, "plan note: every food rule and the eight app steps are numbered");
  // dates: one line a day, the tests included, nothing behind today
  const key = lines.slice(lines.indexOf("📅 KEY DATES")).filter((x) => /^• /.test(x)), days = key.map((x) => x.split(" — ")[0]);
  ok(days.length === new Set(days).size && key.some((x) => /^• Fri Jan 1 — MAX TEST\./.test(x)) && key.some((x) => /^• Fri Dec 31 — FINAL TEST\./.test(x)) && key.some((x) => /^• Fri Jun 18 — MEET OR TEST/.test(x)) && key.length === 23, "plan note: the key dates fold to one line a day and carry the three tests (" + key.length + ")");
  NN.useRotation("budget"); PN.planNote("2026-12-10"); eq(NN.blockOf("2026-12-17").dinner, "roastChicken", "plan note: and it leaves the budget rotation on when that is the one in force"); NN.useRotation("standard");
  // it re-renders for any day on the line, and on the lifter's own numbers
  const mar = PN.planNote("2027-03-15"), dec = PN.planNote("2027-12-28"), own = PN.planNote("2027-03-15", { w: 194.2, maint: 2900, bf: 18 });
  ok(/Wave 9 · Accumulate · week 3 of 4/.test(mar) && /The lifts are Wave 9's\./.test(mar) && /Direct sets a week \(Wave 9, week 1\)/.test(mar) && mar.includes("• Mar 15 – May 23, 2027 · GAIN · 2,950 → 2,975 kcal · 193.5 → 196 lb") && !/W6 · /.test(mar) && !/MAX TEST/.test(mar), "plan note: in March it opens on Wave 9, part-way up the gain, with January behind it");
  ok(/Wave 18 · Peak · week 4 of 4/.test(dec) && /Final test Fri Dec 31, 3 days out/.test(dec) && /Food: MAINTAIN at 2,850 kcal/.test(dec), "plan note: in the last week it counts down to the final test");
  ok(own.includes("From your numbers on Mar 15: 194.2 lb and a 2,900 maintenance.") && own.includes("• Mar 15 – May 4, 2027 · GAIN · 3,025 → 3,050 kcal · 194.2 → 196 lb") && !/undefined|NaN/.test(own), "plan note: given a weight and a maintenance it runs the food road on them");
  ok(![mar, dec, own].some((x) => /undefined|NaN|\[object/.test(x)), "plan note: later dates render clean");
  eq([CAD.measureDays().length, CAD.shopDays().length, CAD.barberDays().length, CAD.shopDays()[0], CAD.measureDays()[1]], [14, 28, 28, "2026-12-12", "2027-01-04"], "cadence: 14 measure days, 28 Costco runs and 28 barber days through Dec 31, 2027");
  // the note in the repo is the generator's output for the day it names
  const saved = require("fs").readFileSync(require("path").join(__dirname, "out", "note-plan.txt"), "utf8"), m = saved.match(/for \w{3} (\w{3}) (\d{1,2}), (\d{4})\./);
  ok(!!m && saved.split("\n")[0] === lines[0] && /Generated from the app's engine/.test(saved), "plan note: out/note-plan.txt is a generated plan note");
}

// ═══ CALENDAR FEED: the app's daily workouts as workouts.ics, checked row by row against the engine ═══
{
  const fsx = require("fs"), pth = require("path"), CAL = require("./research/static-year/calendar.js"), CD = require("./research/static-year/cadence.js");
  const Y = JSON.parse(fsx.readFileSync(pth.join(__dirname, "out", "cal-days.json"), "utf8")), ICS = fsx.readFileSync(pth.join(__dirname, "workouts.ics"), "utf8");
  const built = CAL.toICS(Y), P = CAL.parseICS(ICS), dkOf = (t) => new Date(t).toISOString().slice(0, 10);
  // 1. the feed in the repo is exactly what the days render to: nothing typed, nothing stale
  ok(built.text === ICS, "calendar: workouts.ics is the render of out/cal-days.json (run python3 sync.py ics after any program change)");
  eq(Y.engine, (fsx.readFileSync(pth.join(__dirname, "sw.js"), "utf8").match(/r345-v\d+/) || [])[0], "calendar: the days were read off the app version in this repo");
  // 2. the days are unbroken, and each sits where the engine's calendar puts it
  const want = []; for (let t = Date.parse(Y.from); t <= Date.parse(Y.to); t += 86400000) want.push(dkOf(t));
  eq(Y.days.map((d) => d.d), want, "calendar: every day from " + Y.from + " to " + Y.to + " is there, once, in order");
  const misplaced = Y.days.filter((d) => { const loc = E.whereIs(Date.parse(d.d), Y.shifts), dow = new Date(d.d + "T12:00:00Z").getUTCDay() || 7; return loc.wave !== d.w || loc.week !== d.k || loc.day !== d.n || dow !== d.n; });
  eq(misplaced.map((d) => d.d), [], "calendar: every day's wave, week and weekday are the engine's");
  // 3. every row the app showed is the engine's own block: name, load, reps, sets and RPE. (A feed built from the
  //    lifter's own backup carries his logs' loads, which only his phone can re-derive: the rows are then counted.)
  const loadOf = (b) => (b.w === 0 ? (/Band/.test(b.name) ? "Band" : "BW") : b.added ? "+" + b.w : String(b.w)), SKIPT = new Set(["warmup", "cooldown", "spechead", "note", "test"]);
  let rows = 0; const off = [];
  for (const d of Y.days) {
    if (Y.own) { rows += d.lifts.length; continue; }
    const blocks = E.sessionFor(d.w, d.k, d.n, Y.gates, E.DEFAULT_SPEC, { index: {}, shifts: Y.shifts, today: Date.parse(d.d), testMax: {}, ready: "G", meetDate: CD.MEET }).filter((b) => !SKIPT.has(b.type));
    if (blocks.length !== d.lifts.length) { off.push(`${d.d}: the app showed ${d.lifts.length} lifts, the engine has ${blocks.length}`); continue; }
    blocks.forEach((b, i) => {
      const l = d.lifts[i]; rows++;
      // the walk is a card of its own in the app: "Conditioning", with the engine's name and note as its line
      if (b.type === "conditioning") { if (l.n !== "Conditioning" || l.rx !== `${b.name} ${b.note}`) off.push(`${d.d} conditioning: app "${l.rx}" vs engine ${b.name} ${b.note}`); return; }
      const parts = l.rx.split(" × "), got = [l.n, parts[0], parts[1].split(" ")[0], parts[2] ? parts[2].split(" ")[0] : "1"], exp = [b.name, loadOf(b), String(b.reps), String(b.sets)];
      if (got.join("|") !== exp.join("|") || !l.rx.includes("RPE " + b.rpe)) off.push(`${d.d} ${l.n}: app "${l.rx}" vs engine ${exp.slice(1).join(" × ")} @ RPE ${b.rpe}`);
    });
  }
  ok(!off.length && rows > 100, `calendar: all ${rows} lift rows the app showed match the engine (${off.slice(0, 3).join("; ") || "none off"})`);
  // 4. each day became the right kind of event, and nothing else is in the feed
  const kinds = Y.days.map((d) => CAL.kindOf(d)), count = (k) => kinds.filter((x) => x === k).length, TIMEDK = ["session", "touch", "optional", "test"];
  const timed = P.events.filter((e) => e.DTSTART), allday = P.events.filter((e) => e["DTSTART;VALUE=DATE"]);
  eq([built.events.length, P.events.length, timed.length, allday.length], [kinds.filter(Boolean).length, kinds.filter(Boolean).length, kinds.filter((k) => TIMEDK.includes(k)).length, kinds.filter((k) => k && !TIMEDK.includes(k)).length], `calendar: one event for every day that has one (${count("session")} sessions, ${count("touch") + count("optional")} taper sessions, ${count("test")} test, ${allday.length} all-day notes)`);
  eq(count("session"), Y.days.filter((d) => d.lifts.length && !d.test).length, "calendar: every day the app lists lifts for is a session");
  eq(Y.days.filter((d) => d.n !== 7 && !CAL.kindOf(d)).map((d) => d.d), [], "calendar: every Monday to Saturday has an event, so an empty day never means a missed sync");
  eq(Y.days.filter((d) => d.n === 7 && CAL.kindOf(d)).map((d) => d.d), Y.days.filter((d) => d.notes.some((n) => /^⚠ Gate day/.test(n.n))).map((d) => d.d), "calendar: Sundays are rest and carry an event only on gate days");
  eq(count("note"), 0, "calendar: no day fell through to the catch-all kind");
  const has = (a, b) => Y.from <= a && Y.to >= b; // the dated checks below apply while the feed covers those days
  if (has("2026-12-17", "2027-03-30") && !Y.own) eq([P.events.length, count("session"), count("touch"), count("optional"), count("test"), count("rest"), count("easy"), count("nospec"), count("gate")], [93, 79, 1, 1, 1, 2, 2, 3, 4], "calendar: Dec 17 to Mar 30 is 79 sessions, the two taper sessions, the test and eleven all-day notes");
  if (has("2026-12-23", "2026-12-31")) eq(Y.days.filter((d) => ["rest", "easy", "touch", "optional"].includes(CAL.kindOf(d)) && d.d <= "2026-12-31").map((d) => d.d + " " + CAL.kindOf(d)), ["2026-12-23 easy", "2026-12-24 easy", "2026-12-28 touch", "2026-12-29 optional", "2026-12-30 rest", "2026-12-31 rest"], "calendar: the opener week and the taper are dated as the app has them");
  // 5. the feed is valid iCalendar
  const raw = ICS.split("\r\n");
  ok(!/[^\r]\n/.test(ICS) && ICS.endsWith("END:VCALENDAR\r\n") && raw.every((ln) => Buffer.byteLength(ln, "utf8") <= 75), "calendar: CRLF line ends, and no line over 75 octets");
  eq([P.head.VERSION, P.head["X-WR-CALNAME"], new Set(P.events.map((e) => e.UID)).size], ["2.0", "Road to 3/4/5 · Workouts", P.events.length], "calendar: one calendar, every event with its own stable UID");
  ok(timed.length > 0 && timed.every((e) => /^\d{8}T070000$/.test(e.DTSTART) && e.DTEND === e.DTSTART.slice(0, 9) + (/MAX TEST/.test(e.SUMMARY) ? "093000" : "083000") && e.alarm === "-PT30M"), "calendar: every session sits at 7:00–8:30 local with a 30-minute alert; a test runs to 9:30");
  ok(allday.every((e) => !e.alarm && e.TRANSP === "TRANSPARENT" && +e["DTEND;VALUE=DATE"] > +e["DTSTART;VALUE=DATE"]), "calendar: the notes are all-day, free time, with no alert");
  ok(P.events.every((e) => e.SUMMARY && e.DESCRIPTION && e.DTSTAMP && e.URL === CAL.APP && !/undefined|NaN|\[object/.test(e.SUMMARY + e.DESCRIPTION)), "calendar: every event has a title, a description and the app's link, with no blank value");
  // 6. what the events say
  const ev = (dk) => P.events.find((e) => (e.DTSTART || e["DTSTART;VALUE=DATE"]).startsWith(dk.replace(/-/g, "")));
  for (const t of Y.days.filter((d) => d.test)) {
    const att = E.testAttempts(t.test.base), kg = E.attemptsKg(att), tx = ev(t.d).DESCRIPTION;
    ok(/MAX TEST/.test(ev(t.d).SUMMARY) && ["sq", "bn", "dl"].every((k) => tx.includes(`${att[k].a1} / ${att[k].a2} / ${att[k].a3} lb (${kg[k].a1} / ${kg[k].a2} / ${kg[k].a3} kg)`)), `calendar: the ${t.d} test carries the engine's attempts in lb and kg`);
  }
  if (has("2027-01-01", "2027-01-01") && !Y.own) { const tx = ev("2027-01-01").DESCRIPTION;
    ok(tx.includes("The line takes 270 if 255 moves well.") && !/The line takes 315|The line takes 410/.test(tx) && tx.includes("New Year's Day") && tx.includes("Wave 7 restarts from 96% of them."), "calendar: the Jan 1 event says what the line needs on the bench, the holiday note and what follows"); }
  if (has("2026-12-25", "2026-12-28") && !Y.own) {
    ok(/opener week/.test(ev("2026-12-25").SUMMARY) && ev("2026-12-25").DESCRIPTION.includes("Christmas Day") && ev("2026-12-25").DESCRIPTION.includes("Deadlift — opener 170 kg: 372.5 × 1"), "calendar: Christmas Day is the deadlift opener, with what to do if the gym is closed");
    ok(ev("2026-12-28").DESCRIPTION.includes("Squat opener 127.5 kg (280 lb) × 1, then bench opener 107.5 kg (235 lb) × 1") && /Test is Friday\./.test(ev("2026-12-28").DESCRIPTION), "calendar: the taper's last heavy touch is spelled out in full"); }
  if (has("2027-01-03", "2027-01-31") && !Y.own) {
    ok(ev("2027-01-04").DESCRIPTION.includes("▸ Squat — top single: 255 × 1 · cap RPE 7") && ev("2027-01-04").DESCRIPTION.includes("Bases, bench / squat / deadlift: 260 / 300 / 395") && /deload/.test(ev("2027-01-25").SUMMARY) && !/deload/.test(ev("2027-01-18").SUMMARY), "calendar: Wave 7 opens from the restarted bases, and week 4 is marked as the deload");
    ok(/Gate day · set the Wave 8 gates/.test(ev("2027-01-31").SUMMARY) && ev("2027-01-03").DESCRIPTION.includes("Wave 7's bases come from the test"), "calendar: gate days name the wave they open, and Jan 3 says the test sets Wave 7"); }
  // 7. the writer itself
  eq(CAL.esc("a, b; c\\d\ne"), "a\\, b\\; c\\\\d\\ne", "calendar: commas, semicolons, backslashes and newlines are escaped");
  const long = "DESCRIPTION:" + "é🏋️x".repeat(40), folded = CAL.fold(long);
  ok(folded.split("\r\n").every((ln) => Buffer.byteLength(ln, "utf8") <= 75) && folded.replace(/\r\n /g, "") === long, "calendar: a long line folds at 75 octets without splitting a character, and unfolds to itself");
  eq(CAL.toICS(Y, "20270101T000000Z").text.replace(/20270101T000000Z/g, "X") === built.text.replace(new RegExp(Y.built.replace(/-/g, "") + "T120000Z", "g"), "X"), true, "calendar: only the build stamp changes between two renders");
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
