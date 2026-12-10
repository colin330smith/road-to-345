// The fixed calendar of the 2027 line: the food road's dates, the measure, barber and Costco days, the dated
// tasks and the holiday notes. Shared by the Road Book (annotate.js) and the Apple Notes plan (note.js), so the
// book and the note can never disagree.
const day = (s) => Date.parse(s), dk = (t) => new Date(t).toISOString().slice(0, 10);
const every = (from, to, n) => { const out = []; for (let t = day(from); t <= day(to); t += n * 86400000) out.push(dk(t)); return out; };
// The food road (v71): hold to Jan 3, gain 0.25 lb a week from Jan 4 to the class weight, hold through the meets.
const ROAD = { gainFrom: "2027-01-04", mid: "2027-06-18", test: "2027-12-31", cls: 90 };
const FROM = "2026-12-08", TO = "2027-12-31", MEET = "2028-01-01";
// the line's test on Jan 1, 2027: the made lifts that pin Wave 7 at 96%
const JAN = { sq: 315, bn: 270, dl: 410 };
const measureDays = (to = TO) => ["2026-12-14", ...every("2027-01-04", to, 28)];      // baseline, then every four weeks
const barberDays = (to = TO) => every("2026-12-09", to, 14);                           // every second Wednesday
const shopDays = (to = TO) => every("2026-12-12", to, 14);                             // every second Saturday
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
module.exports = { ROAD, FROM, TO, MEET, JAN, every, measureDays, barberDays, shopDays, TASKS, HOLIDAY };
