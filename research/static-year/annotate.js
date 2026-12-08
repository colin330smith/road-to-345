// Adds the fixed body, food, measurement, grooming and calendar notes to the generated year.
// Usage: node research/static-year/annotate.js <raw.json> <out.json>
// It may be run again on its own output: every field it writes is rebuilt from scratch.
const fs = require("fs"), path = require("path");
const N = require(path.join(__dirname, "../../nutrition.js"));
const [RAW, OUT] = process.argv.slice(2);
const y = JSON.parse(fs.readFileSync(RAW, "utf8"));
const day = (s) => Date.parse(s), dk = (t) => new Date(t).toISOString().slice(0, 10);
// The food road (v71): hold to Jan 3, gain 0.25 lb a week from Jan 4 to the class weight (2.4 lb inside the 90 kg
// limit), hold through the meets. The page caps the marks from the weight the lifter enters, so `wd` is uncapped.
const ROAD = { gainFrom: "2027-01-04", mid: "2027-06-18", test: "2027-12-31", cls: 90 };
const GAIN_FROM = ROAD.gainFrom, RATE = N.PACE.target;
const MEASURE = new Set(["2026-12-14"]); for (let t = day("2027-01-04"); t <= day(y.to); t += 28 * 86400000) MEASURE.add(dk(t));
const BARBER = new Set(); for (let t = day("2026-12-09"); t <= day(y.to); t += 14 * 86400000) BARBER.add(dk(t));
const SHOP = new Set(); for (let t = day("2026-12-12"); t <= day(y.to); t += 14 * 86400000) SHOP.add(dk(t)); // every second Saturday
const TASKS = {
  "2026-12-08": ["App: set the meet date to Jan 1, 2028 on the More tab. It adds four repeated weeks in the second half, and the final test moves to Fri Dec 31, 2027."],
  "2026-12-14": ["Baseline: tape and photos this morning, then enter your weight and arm at the top of this book."],
  "2027-01-01": ["Face plan week 6: beard decision. Take a front and a profile photo.", "After the test: enter the three lifts you made on the Wave 6 sheet."],
  "2027-01-04": ["Food: switch to GAIN today. The app calls it: on this line there is no January trim."],
  "2027-02-12": ["Face plan week 12: first proper photo set. Book the orthodontist consult."],
  "2027-02-20": ["Face plan month 3: see a dermatologist if shaving bumps or dark marks persist."],
  "2027-03-20": ["Face plan month 4: beard density review."],
  "2027-05-14": ["Quarterly photo set."],
  "2027-06-07": ["Dental clean due this month."],
  "2027-06-14": ["Meet week. Weigh in the way you weigh every morning: after the bathroom, before food or drink. The 90 kg limit is 198.4 lb."],
  "2027-06-18": ["After the meet: enter the lifts you made. This test is trained through, so nothing restarts."],
  "2027-06-20": ["Gate into Wave 13: tap clean for each lift whose third attempt you made."],
  "2027-06-21": ["Decide the class for the final meet on the app's Food road: 90 kg holds at 196 lb, 100 kg runs the gain to 200 lb. This book shows the 90 kg line."],
  "2027-08-13": ["Quarterly photo set."],
  "2027-11-12": ["Quarterly photo set."],
  "2027-11-20": ["Hairline check: compare temple photos with a year ago."],
  "2027-12-27": ["Final test week. Weigh in the way you weigh every morning. The cut starts Monday, Jan 3, 2028: the app calls it."],
};
const HOLIDAY = {
  "2026-12-25": "Christmas Day. If the gym is closed, do this session on Sat Dec 26. That is still six days before the test.",
  "2027-01-01": "New Year's Day. Check the gym's hours. If you worked late on New Year's Eve, sleep first and test in the afternoon, or test on Sat Jan 2.",
  "2027-05-31": "Memorial Day. Check the gym's hours.",
  "2027-07-05": "Independence Day, observed. Check the gym's hours.",
  "2027-09-06": "Labor Day. Check the gym's hours.",
  "2027-11-25": "Thanksgiving. If the gym is closed, do this session on Sun Nov 28.",
  "2027-12-24": "Christmas Eve. Gyms close early, so lift in the morning.",
  "2027-12-31": "New Year's Eve. Gyms close early, so test in the morning, before your shift.",
};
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
y.app = "v71";
fs.writeFileSync(OUT, JSON.stringify(y));
const mon = y.days.filter((d) => d.dow === "Mon");
console.log("bytes", fs.statSync(OUT).size, "| measure days", [...MEASURE].length, "| barber days", [...BARBER].filter((x) => x >= y.from).length, "| Costco runs", y.days.filter((d) => d.shop).length, "| repeated weeks", mon.filter((d) => d.rep).map((d) => d.d).join(", "));
console.log("uncapped gain: Jan 4 +" + mon.find((d) => d.d === "2027-01-04").wd, "| May 24 +" + mon.find((d) => d.d === "2027-05-24").wd, "| Jun 14 +" + mon.find((d) => d.d === "2027-06-14").wd, "| hold at", y.body.hold, "| list $" + y.list.total);
