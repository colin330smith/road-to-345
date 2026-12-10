// The whole plan as ONE Apple Notes note, rendered from the engines so it can never drift from the app.
// It is the map, not the day-by-day loads: those live in the app (and the Road Book).
// Usage: node research/static-year/note.js [YYYY-MM-DD] [out.txt] [weight] [maintenance] [body fat %]
// (python3 sync.py plan [date] [weight] [maintenance] [body fat %] calls it; without the lifter's numbers the
// food road is the line's own)
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const E = require(path.join(ROOT, "engine.js")), N = require(path.join(ROOT, "nutrition.js")), G = require(path.join(ROOT, "goals.js")), C = require("./cadence.js");
const GOAL = { bn: 315, sq: 405, dl: 495 };
const W0 = 191, MAINT = N.MODES.maintain.kcal, BF0 = 19; // the planning start: the app runs the same rules on the lifter's own numbers
const DAYS = ["Mon — Comp Squat + Legs", "Tue — Comp Bench + Back", "Wed — Paused Squat + Arms", "Thu — Paused Bench + OHP", "Fri — Comp Deadlift + Back", "Sat — Frame Spec", "Sun — Rest"];
// a day's lifts by name, from the engine's own session: a top set and its back-offs fold into one entry
function dayList(blocks) {
  const out = [], top = new Set();
  for (const b of blocks) {
    if (["warmup", "cooldown", "conditioning", "spechead", "note", "test"].includes(b.type)) continue;
    const name = b.name.replace(/\s*\((Mon|Tue|Wed|Thu|Thursday|Fri|Sat)\)$/, ""), m = name.match(/^(.*?) — (top single|top set|back-offs)$/);
    if (m && m[2] !== "back-offs") { top.add(m[1]); out.push(`${m[1]} (${m[2]} + back-offs)`); }
    else if (m && top.has(m[1])) continue;
    else out.push(name);
  }
  return out.join(" · ");
}
const dkOf = (t) => new Date(t).toISOString().slice(0, 10), ms = (dk) => Date.parse(dk), addDays = (dk, n) => dkOf(ms(dk) + n * 86400000);
const fmt = (dk, o) => new Date(dk + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...o });
const md = (dk) => fmt(dk, { month: "short", day: "numeric" }), wmd = (dk) => fmt(dk, { weekday: "short", month: "short", day: "numeric" }).replace(",", "");
const mdy = (dk) => fmt(dk, { month: "short", day: "numeric", year: "numeric" });
const num = (x) => x.toLocaleString("en-US"), r1 = (x) => (Math.round(x * 10) / 10).toFixed(1), usd = (x) => "$" + Math.round(x);
const tri = (cb) => `${cb.bn} / ${cb.sq} / ${cb.dl}`; // bench / squat / deadlift, the order of 3/4/5 and of the app's header
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// The 3/4/5 line exactly as the Road Book builds it: every gate clean from Wave 6, the Jan 1 test made at C.JAN
// (which pins Wave 7 at 96%), the June test trained through, and the Jan 1, 2028 meet date's four repeated weeks.
function theLine(jan) {
  let gates = {}; for (let w = 6; w <= 20; w++) gates[w] = { bn: "clean", sq: "clean", dl: "clean" };
  const shifts = E.meetAlign(C.MEET, [], ms(C.FROM), 0).segments, J = jan || C.JAN, tests = [];
  const cb6 = E.cbFor(6, gates), att6 = E.testAttempts(cb6);
  tests.push({ wave: 6, dk: dkOf(E.sessionDayUTC(6, 4, 5, shifts)), base: cb6, att: att6, made: J });
  let tm = {};
  for (const L of E.LIFTS) { const r = E.applyTestEntry(tm, gates, 6, L, "made", J[L], E.sessionDayUTC(6, 4, 5, shifts), shifts); tm = r.testMax; gates = r.gates; }
  for (const T of [12, 18]) { const cb = E.cbFor(T, gates), att = E.testAttempts(cb); tests.push({ wave: T, dk: dkOf(E.sessionDayUTC(T, 4, 5, shifts)), base: cb, att, made: { sq: att.sq.a3, bn: att.bn.a3, dl: att.dl.a3 } }); }
  return { gates, shifts, tests };
}
// how many of the eleven gates after the January restart (into Waves 8-18) can be small and still make the goal
function slack(line, L) {
  let ok = 0;
  for (let k = 1; k <= 11; k++) {
    const g = JSON.parse(JSON.stringify(line.gates));
    for (let w = 18; w > 18 - k; w--) g[w][L] = "small";
    if (E.testAttempts(E.cbFor(18, g))[L].a3 >= GOAL[L]) ok = k; else break;
  }
  return ok;
}
// rows of [date, text] folded into one entry per date, in the order given
const byDate = (rows) => { const m = new Map(); for (const [d, x] of rows) m.set(d, [...(m.get(d) || []), x]); return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)); };
// a short name for a dish and for a shopping line
const dish = (id) => N.RECIPES.find((r) => r.id === id).name.split(",")[0].replace("Rotisserie-style ", "").replace("Cast-iron ", "");
const item = (i) => {
  const P = N.PRICE[i.food] || {}, name = i.name.replace("; shiitake for the ahi", "").replace(/ with peel$/, "s").replace(" / Parmigiano-Reggiano, hard", "").replace(", carton", "").replace(" / scallions", "").replace(" / London broil", " (London broil)");
  return (P.each != null ? cap(i.buy) : `${name} — ${i.buy}`) + (i.where !== "Costco" ? ` (${i.where})` : "");
};

// o = { w, maint, bf }: the lifter's own 7-day average, measured maintenance and tape body fat on `today`. Without
// them the food road is the line's own (191 lb and 2,800 on Dec 8, 2026), cut down to what is still ahead.
function planNote(today, o) {
  o = o || {};
  const line = theLine(), { gates, shifts, tests } = line, [tJan, tJun, tFin] = tests;
  const loc = E.whereIs(ms(today), shifts), wave = Math.max(1, loc.wave || 1), start = (w) => dkOf(E.waveStartUTC(w, shifts));
  const road = { ...C.ROAD, mid: tJun.dk, test: tFin.dk };
  const own = Number.isFinite(+o.w) && +o.w > 0, w0 = own ? +o.w : W0, maint = own && Number.isFinite(+o.maint) && +o.maint > 0 ? +o.maint : MAINT, bf0 = Number.isFinite(+o.bf) && +o.bf > 0 ? +o.bf : BF0;
  const origin = own || today < C.FROM ? today : C.FROM, lean0 = w0 * (1 - bf0 / 100), rate = N.PACE.target, WK = 7 * 86400000;
  const F0 = N.foodRoad({ today: origin, w: w0, maint, lean: lean0, road });
  const kc = (mode, w) => N.targets(mode, 0, maint).kcal + Math.round((N.ROAD.kcalLb * (w - w0)) / 25) * 25;
  const phases = F0.phases.filter((p) => p.to >= today).map((p) => {
    if (p.from >= today) return p;
    const wT = p.mode === "gain" ? Math.min(p.w1, p.w0 + (rate * (ms(today) - ms(p.from))) / WK) : p.w0;
    return { ...p, from: today, w0: Math.round(wT * 10) / 10, kcal0: kc(p.mode, wT) };
  });
  const F = { ...F0, phases, checks: F0.checks.filter((c) => c.dk >= today) };
  const kcalNow = F.phases.length ? F.phases[0].kcal0 : F.cut.kcal, cart = N.shopList2(today, kcalNow), items = cart.sections.flatMap((s) => s.items);
  const app = (fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").match(/r345-(v\d+)/) || [, "?"])[1];
  const bar = (t) => ["━".repeat(18), t, "━".repeat(18), ""];
  const L = [];

  // ── title ──
  L.push("🏁 ROAD TO 3/4/5 — THE WHOLE PLAN",
    `Lifts, food, Costco, body and meets in one note. Built from the app (${app}) for ${wmd(today)}, ${today.slice(0, 4)}.`,
    "The app is the source of truth: it adapts to what you log. This note is the map.", "");

  // ── the dated rows: tests first, then the cadence, then tasks, then holidays ──
  const tidy = (x) => x.replace("at the top of this book", "at the top of the Road Book").replace("This book shows", "This note shows");
  const testRows = tests.map((t) => [t.dk, t.wave === 6 ? "MAX TEST." : t.wave === 12 ? "MEET OR TEST, trained through." : "FINAL TEST."]);
  const cadence = [...C.shopDays().map((d) => [d, `Costco run, about ${usd(cart.total)}.`]),
    ...C.measureDays().filter((d) => !(C.TASKS[d] || []).some((x) => /^Baseline/.test(x))).map((d) => [d, "Measure and photo day."]), ...C.barberDays().map((d) => [d, "Barber."])];
  const taskRows = Object.entries(C.TASKS).flatMap(([d, arr]) => arr.map((x) => [d, tidy(x)])), holRows = Object.entries(C.HOLIDAY);

  // ── right now ──
  const nextTest = tests.find((t) => t.dk >= today), wkEnd = addDays(start(wave + 1), -1), now = F.phases[0] || null, nxt = F.phases[1] || null;
  const soon = byDate([...testRows, ...cadence, ...taskRows, ...holRows].filter(([d]) => d >= today && d <= addDays(today, 28)));
  L.push(...bar(`🚨 RIGHT NOW · ${wmd(today)}`));
  L.push(`Wave ${wave} · ${E.CYCLE_NAME[E.cycleOf(wave)]} · week ${loc.week} of 4 (${md(start(wave))} – ${md(wkEnd)}).` + (nextTest ? ` ${nextTest.wave === 18 ? "Final test" : nextTest.wave === 12 ? "June meet or test" : "Max test"} ${wmd(nextTest.dk)}, ${Math.round((ms(nextTest.dk) - ms(today)) / 86400000)} days out.` : ""));
  if (now) L.push(`Food: ${N.MODES[now.mode].label} at ${num(now.kcal0)} kcal through ${md(now.to)}` + (nxt ? `, then ${N.MODES[nxt.mode].label} from ${wmd(nxt.from)}.` : "."));
  else L.push(`Food: the cut. ${N.MODES.trim.label} at ${num(F.cut.kcal)} kcal, a trim at a time, by the tape.`);
  L.push("Next four weeks:");
  for (const [d, xs] of soon) L.push(`• ${wmd(d)} — ${xs.join(" ")}`);
  L.push("");

  // ── the target ──
  L.push(...bar("🎯 THE TARGET"));
  L.push(`${GOAL.bn} bench · ${GOAL.sq} squat · ${GOAL.dl} deadlift at the final test, ${wmd(tFin.dk)}, ${tFin.dk.slice(0, 4)}, lifted to USPA rules.`,
    `Bodyweight ${F.target} lb through the meets (the 90 kg class), then the cut to ${N.ROAD.cutTo}% from ${mdy(F.cut.from)}.`,
    `The long game: ${G.TARGETS.bw} lb at ${G.TARGETS.bf}% with ${G.TARGETS.arm} in arms.`,
    "This is your target line, not a forecast. It asks for two to three times the yearly gain reported for competitive lifters, so the app keeps adjusting: if a single does not move under its cap, the gate drops.", "");

  // ── the line ──
  const s = { bn: slack(line, "bn"), sq: slack(line, "sq"), dl: slack(line, "dl") };
  const alt = theLine({ ...C.JAN, bn: tJan.att.bn.a3 }).tests[2].made.bn;
  L.push(...bar("📈 THE LINE · bench / squat / deadlift"));
  L.push(`Bases today (Wave ${wave}): ${tri(E.cbFor(wave, gates))}`,
    `${wmd(tJan.dk)} · max test: ${tri(tJan.made)} (third attempts)`,
    `${wmd(start(7))} · restart: ${tri(E.cbFor(7, gates))} (96% of what you made)`,
    `${wmd(tJun.dk)} · meet or test: ${tri(tJun.made)} (trained through: nothing restarts)`,
    `${wmd(start(13))} · carry on: ${tri(E.cbFor(13, gates))}`,
    `${wmd(tFin.dk)} · final test: ${tri(tFin.made)}`,
    `Goal: ${tri(GOAL)}`,
    `• Every gate clean: +${E.gateDelta("bn", "clean", 300)} bench, +${E.gateDelta("sq", "clean", 300)} squat and deadlift each wave, eleven waves in a row.`,
    `• Room for error: of those eleven gates the squat can take ${s.sq} small ones, the deadlift ${s.dl}, the bench ${s.bn}.`,
    `• Bench on ${md(tJan.dk)}: the line needs ${C.JAN.bn}. The app's target is ${tJan.att.bn.a3}, so take ${C.JAN.bn} only if the second attempt (${tJan.att.bn.a2}) moves well. From ${tJan.att.bn.a3} the bench line ends at ${alt}.`,
    `• Today's bases assume a clean gate into Wave 6 (from ${tri(E.cbFor(5, gates))}). If your Road card shows different bases, every load on this line shifts by the same amount.`, "");

  // ── the year ──
  L.push(...bar("🗓 THE YEAR, WAVE BY WAVE"));
  for (let w = Math.max(6, wave); w <= 18; w++) {
    const weeks = Math.round((ms(start(w + 1)) - ms(start(w))) / (7 * 86400000)), t = tests.find((x) => x.wave === w);
    L.push(`W${w} · ${md(start(w))} · ${E.CYCLE_NAME[E.cycleOf(w)]} · ${tri(E.cbFor(w, gates))}` + (weeks > 4 ? ` · ${weeks} weeks (week 2 repeats)` : "") + (t ? ` · ${w === 18 ? "FINAL TEST" : w === 12 ? "MEET OR TEST" : "TEST"} ${wmd(t.dk)}` : ""));
  }
  L.push("A wave is four weeks: weeks 1–3 load, week 4 deloads or tests. Six waves make a macro: Calibration, Build, Accumulate, Specificity, Intensification, Peak.", "");

  // ── the week ──
  // the split shown is the current wave's first week, or Wave 7's (the first of 2027) while the Wave 6 peak runs
  const showW = Math.max(7, wave), wk7 = [], byDay = []; for (let d = 1; d <= 7; d++) { const b = E.sessionFor(showW, 1, d, gates, E.DEFAULT_SPEC); wk7.push(...b); byDay.push(dayList(b)); }
  const reg = G.weekRegions(wk7), mus = G.muscleSets(wk7);
  L.push(...bar("🏋️ THE WEEK · 7:00–8:30 AM"));
  DAYS.forEach((d, i) => { L.push(d); if (byDay[i]) L.push(`  ${byDay[i]}`); });
  L.push(`(The lifts are Wave ${showW}'s${wave < showW ? `, from ${md(start(showW))}. Until the ${md(tJan.dk)} test you are in the peak, which runs lighter` : ""}. The app has the loads, sets and reps for every day.)`,
    "• Every session fits inside 75 minutes on the app's clock.",
    "• Main lift: a top single under its RPE cap, then back-offs. Rate it as it felt: the rating sets the back-offs and the gate.",
    "• One failure set per muscle per day: the app marks which. Everything else stops at RPE 8.",
    "• Rest 3 minutes on compounds, 90 seconds on isolation.",
    `• Gate day, per lift: clean +${E.gateDelta("bn", "clean", 300)} bench and +${E.gateDelta("sq", "clean", 300)} squat or deadlift · small +${E.gateDelta("bn", "small", 300)} and +${E.gateDelta("sq", "small", 300)} · repeat 0 · reset −${Math.round((-E.gateDelta("sq", "reset", 300) / 300) * 100)}%. Tap what is true.`,
    `• Direct sets a week${wave < showW ? ` from ${md(start(showW))}` : ""} (Wave ${showW}, week 1): ${["curls", "triceps", "upperChest", "sideDelts", "rearDelts", "traps", "rows"].map((k) => `${G.REGION_LABEL[k].toLowerCase()} ${reg[k]}`).join(" · ")}. Lats ${mus.lats} counting every pull.`, "");

  // ── food ──
  const T = (m) => N.targets(m, 0, maint), mac = (m) => `${N.MODES[m].label} ${T(m).p}P / ${T(m).f}F / ${T(m).c}C`;
  const rng = (a, b, f) => (a === b ? f(a) : `${f(a)} → ${f(b)}`), span = (a, b) => `${a.slice(0, 4) === b.slice(0, 4) ? md(a) : mdy(a)} – ${mdy(b)}`;
  const slot = (type, id) => N.DAY[type].find((x) => x[0] === id)[1];
  L.push(...bar("🍚 FOOD · the food road"));
  L.push(own ? `From your numbers on ${md(today)}: ${w0} lb and a ${num(maint)} maintenance.` : `The line starts from ${W0} lb and a ${num(MAINT)} maintenance on ${mdy(C.FROM)}. The app runs the same rules on your own weigh-ins and measured maintenance.`);
  for (const p of F.phases) L.push(`• ${span(p.from, p.to)} · ${N.MODES[p.mode].label} · ${rng(p.kcal0, p.kcal1, num)} kcal · ${rng(p.w0, p.w1, (x) => x)} lb${p.mode === "gain" ? ` (+${N.PACE.target} lb a week)` : ""}`);
  L.push(`• From ${mdy(F.cut.from)} · ${N.MODES.trim.label} · ${num(F.cut.kcal)} kcal · about 1 lb a week, until the tape reads ${F.cut.to}%`,
    `Macros at a ${num(maint)} maintenance: ${mac("maintain")} · ${mac("gain")} · ${mac("trim")}. Carbs take every change.`,
    `• Why ${F.target} lb: the 90 kg limit is ${N.ROAD.limit[90]} lb and the meet can weigh you in the same morning. ${F.target} sits ${N.ROAD.margin} lb inside it, about twice a normal morning's swing on the scale. No water cut is planned.`,
    `• After the June meet you choose the class for the final meet on the app's Food road: stay at 90 kg and hold ${F.target} lb, or lift at 100 kg and gain to ${N.ROAD.goal} lb. 3/4/5 counts the same in either class. This note shows the 90 kg line.`,
    "• No January trim on this line. The gain also stops if the waist is up 1 in since the gain began: then you hold, and the trim waits for the final test.",
    `• The day: ${slot("shift", "pre")} pre-lift shake · ${slot("shift", "bfast")} breakfast · ${slot("shift", "lunch")} lunch · ${slot("shift", "snack")} snack · dinner ${slot("shift", "dinner")} from the cold bag on a shift, ${slot("off", "dinner")} at home on a night off.`);
  // the budget rotation's two cooks and one worked day, from the engine (the rotation in force is restored after)
  const mon = "2026-11-02", wasBudget = N.blockOf(mon) === N.BUDGET_ROTATION[N.weekIndex(mon)].a; // which rotation is in force now
  N.useRotation("budget");
  try {
    const sun = cart.from, tue = addDays(sun, 2), cooks = (wk) => N.prepWeek(wk, kcalNow).map((c) => `${c.day} cooks ${dish(c.items[0].rid)} and ${dish(c.items[1].rid)} for ${c.title.split("covers ")[1]}`).join("; ");
    L.push(`• Two cooks a week on the budget rotation. Week of ${md(sun)}: ${cooks(sun)}. Week of ${md(addDays(sun, 7))}: ${cooks(addDays(sun, 7))}. Batch food is eaten within three days.`);
    const pl = N.dayPlan("shift", kcalNow, tue);
    L.push(`A shift day (${wmd(tue)}, ${pl.size}):`);
    for (const it of pl.items) L.push(`  ${it.time} ${it.meal.name.split(" · ")[0]} (${it.meal.kcal} kcal · ${it.meal.p}P)`);
    L.push(`  Total ${num(pl.total.kcal)} kcal · ${pl.total.p}P · fibre ${pl.total.fib} g`);
  } finally { N.useRotation(wasBudget ? "budget" : "standard"); }
  L.push("The rules:");
  N.RULES.forEach((x, i) => L.push(`${i + 1}. ${x.t}`));
  L.push("");

  // ── Costco ──
  const runs = C.shopDays().filter((d) => d >= today).slice(0, 4), est = items.filter((i) => i.est).length;
  const kg = (g) => (g >= 1000 ? (g / 1000).toFixed(1) + " kg" : g + " g");
  L.push(...bar(`🧾 COSTCO · every second Saturday · about ${usd(cart.total)}`));
  L.push(`Next runs: ${runs.map(md).join(" · ")}. The cart is for ${num(cart.kcal)} kcal, in whole packs, from an empty fridge.`, "");
  for (const sec of cart.sections) { L.push(`${sec.section.toUpperCase()} · ${usd(sec.items.reduce((a, i) => a + i.cost, 0))}`); for (const i of sec.items) L.push(`• ${item(i)}`); L.push(""); }
  L.push(`• About ${usd(cart.eaten)} of the ${usd(cart.total)} is eaten in the two weeks. The rest is pack size that carries into the next run: frozen chicken, bread, eggs, egg whites, cottage cheese.`,
    `• Not in the total: the pantry. Two weeks use ${cart.pantryUse.slice(0, 8).map((x) => `${x.name.replace(/ \(.*\)$/, "").replace(/, .*$/, "").toLowerCase()} ${kg(x.g)}`).join(" · ")}, plus spices and sauces.`);
  if (cart.whey) L.push(`• Whey is the pantry item that matters: ${cart.whey.g} g a fortnight is ${cart.whey.share}% of the ${cart.whey.unit} (about ${usd(cart.whey.bag)}), so about ${usd(cart.whey.cost)} a fortnight and a new bag every ${Math.round(cart.whey.weeks)} weeks. A run that includes the bag goes over $300 if you also buy every pack.`);
  L.push("• Freeze the meat for every cook after the first on the day you buy it. Move each cook's meat to the fridge two nights before.",
    "• Salad greens, mushrooms, cucumbers and bananas will not all keep two weeks: buy the second week's the next weekend. Same items, same total.",
    `• ${items.length - est} of the ${items.length} prices are reported averages (price trackers and a 2026 guide, read Dec 2026); the other ${est} are estimates. The shelf decides.`,
    `• The same cart covers every stretch of 2027. On the cut it is about ${usd(N.shopList2(today, F.cut.kcal).total)}.`,
    "• In the app: Trends → Fuel → Prep & Costco list → 2 weeks · budget → Use the budget rotation.", "");

  // ── supplements ──
  L.push(...bar("💊 SUPPLEMENTS"));
  L.push(`Every product ${N.CERT}. No exceptions, whey and caffeine included.`);
  for (const x of N.SUPPS) L.push(`• ${x.name}: ${x.dose}`);
  L.push("");

  // ── body ──
  const t0 = own && today > road.gainFrom ? today : road.gainFrom; // where the gain starts counting
  const mark = (d) => Math.max(w0, Math.min(F.target, w0 + (d < t0 ? 0 : (rate * (ms(d) - ms(t0))) / WK)));
  const mdays = C.measureDays().filter((d) => d >= today), climb = mdays.filter((d, i) => i === 0 || mark(mdays[i - 1]) < F.target - 1e-9);
  const end = mark(road.test), lean = lean0 + 0.6 * (end - w0), bf = Math.round((1 - lean / end) * 100);
  L.push(...bar("📏 BODY"));
  L.push("• Every morning: weigh in after the bathroom, before food or drink, same scale. Log last night's sleep.",
    "• Measure day every four weeks, Monday morning before food: waist, neck, flexed arm, shoulders, chest, then photos.",
    `• Weight marks, 7-day average from ${w0} lb: ${climb.map((d) => `${md(d)} ${r1(mark(d))}`).join(" · ")}${climb.length < mdays.length ? `, then ${r1(F.target)} on every measure day through ${md(road.test)}` : ""}.`,
    `• Arms: ${E.ARM_START} in flexed in July 2026; the mark is ${E.ARM_GOAL} in. Half an inch to an inch in a year of gaining is a good result, so ${E.ARM_GOAL} is the mark to chase, not a promise.`,
    `• Body fat: the year ends near ${Math.round(end)} lb at roughly ${bf - 1} to ${bf}%, assuming about ${bf0}% at the start and three fifths of the gain as muscle. ${N.ROAD.cutTo}% does not happen in a year of gaining.`,
    `• 2028: the cut starts ${wmd(F.cut.from)}. Trims of six weeks at most, two weeks at maintenance between them, until the tape reads ${N.ROAD.cutTo}%: about ${Math.round(lean / 0.85)} lb, or about ${Math.round(lean0 / 0.85)} lb if the gain adds no muscle. Then the slow gain toward ${G.TARGETS.bw} lb at ${G.TARGETS.bf}% starts again.`, "");

  // ── test and meet days ──
  const att = (t) => `${wmd(t.dk)}: bench ${t.att.bn.a1} / ${t.att.bn.a2} / ${t.att.bn.a3} · squat ${t.att.sq.a1} / ${t.att.sq.a2} / ${t.att.sq.a3} · deadlift ${t.att.dl.a1} / ${t.att.dl.a2} / ${t.att.dl.a3}`;
  const checks = F.checks, same = checks.length === 2 && checks[0].w === checks[1].w;
  L.push(...bar("🏆 TEST AND MEET DAYS"));
  L.push("• Order on the day: squat, bench, deadlift. Opener about 91%, second about 95.5%, third is the target. Take the third only if the second moved well.");
  for (const t of tests.filter((x) => x.dk >= today)) L.push(`• ${att(t)}${t.wave === 6 ? ` (the line takes ${C.JAN.bn} on the bench)` : ""}`);
  L.push("• USPA loads kilograms in 2.5 kg steps: hand in the kg numbers the app shows (the opener rounds down).");
  if (checks.length) L.push(`• Class: 90 kg is ${N.ROAD.limit[90]} lb. On the line you weigh ${same ? `${r1(checks[0].w)} lb at both the June meet and the final test` : checks.map((c) => `${r1(c.w)} lb at the ${c.id === "june" ? "June meet" : "final test"}`).join(" and ")}: ${r1(Math.min(...checks.map((c) => c.inside)))} lb inside.`);
  L.push("• Weigh-in: the morning of the meet, or up to 24 hours before if the director offers it. One official weigh-in, and you can step back on the scale until the session closes. Weigh in the way you weigh every morning.");
  for (const [k, name] of [["sq", "Squat"], ["bn", "Bench"], ["dl", "Deadlift"]]) L.push(`• ${name} commands: ${E.COMMANDS[k].replace("Meet commands: ", "")}`);
  L.push("");

  // ── in the app ──
  L.push(...bar("📲 WHAT YOU DO IN THE APP"));
  L.push(`1. Once: More → Settings → meet date ${mdy(C.MEET)}. It adds four repeated weeks in the second half and puts the final test on ${wmd(tFin.dk)}.`,
    `2. ${md(tJan.dk)}: test, then enter the three lifts you made on the Wave 6 sheet. Wave 7 restarts at 96% of them.`,
    `3. ${md(road.gainFrom)}: switch to GAIN. The app calls it.`,
    `4. When your 7-day average reaches ${F.target} lb the app calls MAINTAIN. Hold it through the June meet.`,
    "5. Every gate day: tap clean for a lift when its week-3 single was at or under the RPE cap. If it was not, tap what is true.",
    `6. ${md(tJun.dk)}: meet or test. Enter the lifts you made. Nothing restarts.`,
    "7. After the June meet: choose the class for the final meet on the Food road sheet.",
    `8. ${md(tFin.dk)}: the final test. The cut starts ${wmd(F.cut.from)}, and the app calls each trim.`, "");

  // ── what decides it ──
  L.push(...bar("😴 WHAT DECIDES IT"));
  L.push("Eight hours of sleep, the food target every day, and no missed sessions. After a late shift, lift later in the day instead of cutting sleep.", "");

  // ── grooming ──
  const barber = C.barberDays().filter((d) => d >= today).slice(0, 3);
  L.push(...bar("✂️ GROOMING · from your Face Plan"));
  L.push(`Barber every second Wednesday (next: ${barber.map(md).join(" · ")}): cut, line-up, beard lines. Every Sunday: trim the beard, redo the lines, fresh pillowcase. Skin routine every morning and night.`, "");

  // ── key dates ──
  L.push(...bar("📅 KEY DATES"));
  let yr = "";
  for (const [d, xs] of byDate([...testRows, ...taskRows, ...holRows].filter(([x]) => x >= today))) {
    if (d.slice(0, 4) !== yr) { yr = d.slice(0, 4); L.push(yr); }
    L.push(`• ${wmd(d)} — ${xs.join(" ")}`);
  }
  L.push("", `Generated from the app's engine (${app}). To refresh it: python3 sync.py plan. After the ${md(tJan.dk)} test the line is rebuilt from the lifts you made.`);
  return L.join("\n") + "\n";
}

if (require.main === module) {
  // node note.js [date] [out.txt] [weight] [maintenance] [body fat %]
  const today = /^\d{4}-\d{2}-\d{2}$/.test(process.argv[2] || "") ? process.argv[2] : dkOf(Date.now());
  const text = planNote(today, { w: parseFloat(process.argv[4]), maint: parseFloat(process.argv[5]), bf: parseFloat(process.argv[6]) }), out = process.argv[3] && process.argv[3] !== "-" ? process.argv[3] : null;
  if (out) { fs.writeFileSync(out, text, "utf8"); console.log(`wrote ${out} (${text.length.toLocaleString("en-US")} chars, ${text.split("\n").length} lines)`); }
  else process.stdout.write(text);
}
module.exports = { planNote, theLine, slack, GOAL, W0, MAINT, BF0 };
