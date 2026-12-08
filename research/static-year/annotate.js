// Adds the fixed body, measurement, grooming and calendar notes to the generated year.
// Usage: node research/static-year/annotate.js <raw.json> <out.json>
const fs = require("fs");
const [RAW, OUT] = process.argv.slice(2);
const y = JSON.parse(fs.readFileSync(RAW, "utf8"));
const day = (s) => Date.parse(s), dk = (t) => new Date(t).toISOString().slice(0, 10);
const GAIN_FROM = "2027-01-04", HOLD_FROM = "2027-09-13", RATE = 0.25, CAP = 9;
const MEASURE = new Set(["2026-12-14"]); for (let t = day("2027-01-04"); t <= day(y.to); t += 28 * 86400000) MEASURE.add(dk(t));
const BARBER = new Set(); for (let t = day("2026-12-09"); t <= day(y.to); t += 14 * 86400000) BARBER.add(dk(t));
const TASKS = {
  "2026-12-08": ["App: set the meet date to Jan 1, 2028 on the Meet card. It adds four repeated weeks in the second half, and the final test moves to Fri Dec 31, 2027."],
  "2026-12-14": ["Baseline: tape and photos this morning, then enter your weight and arm at the top of this book."],
  "2027-01-01": ["Face plan week 6: beard decision. Take a front and a profile photo.", "After the test: enter the three lifts you made on the Wave 6 sheet."],
  "2027-01-04": ["Food: choose GAIN from today, even if the app suggests a trim."],
  "2027-02-12": ["Face plan week 12: first proper photo set. Book the orthodontist consult."],
  "2027-02-20": ["Face plan month 3: see a dermatologist if shaving bumps or dark marks persist."],
  "2027-03-20": ["Face plan month 4: beard density review."],
  "2027-05-14": ["Quarterly photo set."],
  "2027-06-07": ["Dental clean due this month."],
  "2027-06-18": ["After the meet: enter the lifts you made. This test is trained through, so nothing restarts."],
  "2027-06-20": ["Gate into Wave 13: tap clean for each lift whose third attempt you made."],
  "2027-08-13": ["Quarterly photo set."],
  "2027-09-13": ["Food: at 200 lb, switch from GAIN to MAINTAIN and hold through the final test."],
  "2027-11-12": ["Quarterly photo set."],
  "2027-11-20": ["Hairline check: compare temple photos with a year ago."],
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
  d.food = d.d < GAIN_FROM ? "MAINTAIN" : d.d < HOLD_FROM ? "GAIN" : "MAINTAIN";
  if (d.dow === "Mon") d.wd = d.d < GAIN_FROM ? 0 : Math.min(CAP, Math.round(((day(d.d) - day(GAIN_FROM)) / (7 * 86400000)) * RATE * 100) / 100);
  if (MEASURE.has(d.d)) d.measure = 1;
  if (BARBER.has(d.d)) d.barber = 1;
  if (TASKS[d.d]) d.tasks = TASKS[d.d];
  if (HOLIDAY[d.d]) d.hol = HOLIDAY[d.d];
  if (d.dow === "Mon") { d.rep = prev && prev.w === d.w && prev.k === d.k ? 1 : 0; prev = d; }
}
y.body = { gainFrom: GAIN_FROM, holdFrom: HOLD_FROM, rate: RATE, cap: CAP, classLimit: 198.4, meet: "2027-06-18" };
fs.writeFileSync(OUT, JSON.stringify(y));
const mon = y.days.filter((d) => d.dow === "Mon");
console.log("bytes", fs.statSync(OUT).size, "| measure days", [...MEASURE].length, "| barber days", [...BARBER].filter((x) => x >= y.from).length, "| repeated weeks", mon.filter((d) => d.rep).map((d) => d.d).join(", "));
console.log("weight marks: Jan 4 +" + mon.find((d) => d.d === "2027-01-04").wd, "| Jun 14 +" + mon.find((d) => d.d === "2027-06-14").wd, "| Sep 13 +" + mon.find((d) => d.d === "2027-09-13").wd, "| Dec 27 +" + mon.find((d) => d.d === "2027-12-27").wd);
