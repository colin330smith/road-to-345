// Adds the fixed body, food, measurement, grooming and calendar notes to the generated year.
// Usage: node research/static-year/annotate.js <raw.json> <out.json>
// It may be run again on its own output: every field it writes is rebuilt from scratch.
const fs = require("fs"), path = require("path");
const N = require(path.join(__dirname, "../../nutrition.js"));
const [RAW, OUT] = process.argv.slice(2);
const y = JSON.parse(fs.readFileSync(RAW, "utf8"));
const day = (s) => Date.parse(s), dk = (t) => new Date(t).toISOString().slice(0, 10);
// The calendar (food road dates, measure, barber and Costco days, tasks, holidays) lives in cadence.js, shared with
// the Apple Notes plan. The page caps the marks from the weight the lifter enters, so `wd` is uncapped here.
const C = require("./cadence.js");
const ROAD = C.ROAD, TASKS = C.TASKS, HOLIDAY = C.HOLIDAY;
const GAIN_FROM = ROAD.gainFrom, RATE = N.PACE.target;
const MEASURE = new Set(C.measureDays(y.to)), BARBER = new Set(C.barberDays(y.to)), SHOP = new Set(C.shopDays(y.to));
let prev = null;
for (const d of y.days) {
  delete d.food; delete d.wd; delete d.measure; delete d.barber; delete d.tasks; delete d.hol; delete d.shop;
  if (d.dow === "Mon") d.wd = d.d < GAIN_FROM ? 0 : Math.round(((day(d.d) - day(GAIN_FROM)) / (7 * 86400000)) * RATE * 100) / 100;
  if (MEASURE.has(d.d)) d.measure = 1;
  if (BARBER.has(d.d)) d.barber = 1;
  if (SHOP.has(d.d)) d.shop = 1;
  if (TASKS[d.d]) d.tasks = TASKS[d.d];
  if (HOLIDAY[d.d]) d.hol = HOLIDAY[d.d];
  if (d.dow === "Mon") { d.rep = prev && prev.w === d.w && prev.k === d.k ? 1 : 0; prev = d; }
}
// the two-week budget list, from the app's engine. One cart covers every calorie level of 2027 (checked below).
const sig = (L) => L.sections.flatMap((s) => s.items).map((i) => i.food + ":" + i.buy).join("|");
const L = N.shopList2("2026-12-08", 2800), same = [2800, 2850, 2900, 2925, 2975, 3025, 3050].every((k) => sig(N.shopList2("2026-12-08", k)) === sig(L));
if (!same) throw new Error("the two-week cart differs across the year's calorie levels: print one list per stretch instead");
y.list = { total: L.total, eaten: L.eaten, whey: L.whey, pantryUse: L.pantryUse, kcal: [2800, 3050], pantry: L.pantry, sections: L.sections.map((s) => ({ section: s.section, items: s.items.map((i) => ({ name: i.name, buy: i.buy, cost: i.cost, est: i.est ? 1 : 0, where: i.where })) })) };
y.body = { gainFrom: GAIN_FROM, rate: RATE, classLimit: N.ROAD.limit[90], hold: N.roadTarget(ROAD, ROAD.mid), goal: N.ROAD.goal, margin: N.ROAD.margin, mid: ROAD.mid, test: ROAD.test, kcalLb: N.ROAD.kcalLb,
  kcal: { maintain: N.targets("maintain", 0, 2800).kcal, gain: N.targets("gain", 0, 2800).kcal, trim: N.targets("trim", 0, 2800).kcal } };
y.app = "v72";
fs.writeFileSync(OUT, JSON.stringify(y));
const mon = y.days.filter((d) => d.dow === "Mon");
console.log("bytes", fs.statSync(OUT).size, "| measure days", [...MEASURE].length, "| barber days", [...BARBER].filter((x) => x >= y.from).length, "| Costco runs", y.days.filter((d) => d.shop).length, "| repeated weeks", mon.filter((d) => d.rep).map((d) => d.d).join(", "));
console.log("uncapped gain: Jan 4 +" + mon.find((d) => d.d === "2027-01-04").wd, "| May 24 +" + mon.find((d) => d.d === "2027-05-24").wd, "| Jun 14 +" + mon.find((d) => d.d === "2027-06-14").wd, "| hold at", y.body.hold, "| list $" + y.list.total);
