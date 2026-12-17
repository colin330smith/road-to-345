// The app's daily workouts as a calendar feed (iCalendar, RFC 5545), for Apple Calendar or any other.
// Input: the days build.js read off the app (out/cal-days.json). Output: workouts.ics at the repo root, which
// GitHub Pages serves, so a phone can subscribe to it once and every rebuild reaches the calendar.
//
//   node research/static-year/calendar.js [days.json] [workouts.ics]      (python3 sync.py ics does both steps)
//
// One timed event per training day in the lifter's 7:00–8:30 slot (floating local time, a 30-minute alert), the
// test as a longer block, and all-day notes for the days the app deliberately leaves empty (taper rest, opener
// week, no frame session in a peak) and for gate days. An ordinary Sunday is rest and gets no event.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const E = require(path.join(ROOT, "engine.js")), C = require("./cadence.js");
const APP = "https://colin330smith.github.io/road-to-345/";
const SLOT = { start: "070000", end: "083000", testEnd: "093000", alert: 30 }; // his standing slot; the test block is an estimate
const CRLF = "\r\n";
const fmt = (dk, o) => new Date(dk + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", ...o });
const wmd = (dk) => fmt(dk, { weekday: "short", month: "short", day: "numeric" }).replace(",", "");
const md = (dk) => fmt(dk, { month: "short", day: "numeric" });
const ymd = (dk) => dk.replace(/-/g, ""), next = (dk) => new Date(Date.parse(dk) + 86400000).toISOString().slice(0, 10);
const clean = (t) => String(t || "").replace(/ (Set the Wave \d+ gate|Open ledger)$/, "").trim();

// ── iCalendar text ──
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
// content lines are folded at 75 octets; a continuation starts with one space (RFC 5545 3.1)
function fold(line) {
  const out = []; let cur = "", bytes = 0;
  for (const ch of line) { const n = Buffer.byteLength(ch, "utf8"); if (bytes + n > 75) { out.push(cur); cur = " " + ch; bytes = 1 + n; } else { cur += ch; bytes += n; } }
  out.push(cur);
  return out.join(CRLF);
}

// ── what a day is ──
// session: the app lists lifts · touch / optional: a taper day whose lifts live in its note · test · and the
// all-day kinds: rest (taper), easy (opener week), nospec (no frame session in a peak), gate. null = no event.
function kindOf(d) {
  if (d.test) return "test";
  if (d.lifts.length) return "session";
  const has = (re) => d.notes.find((n) => re.test(n.n)), taper = has(/^TAPER — /);
  if (taper) return /full rest/i.test(taper.n) ? "rest" : /optional/i.test(taper.n) ? "optional" : "touch";
  if (has(/^⚠ Gate day/)) return "gate";
  if (has(/^Opener week/)) return "easy";
  if (has(/^Peak week — no specialization/)) return "nospec";
  if (d.n === 7) return null;
  return d.notes.some((n) => !/^(Weak-point ledger|Frame Specialization|Optional detail day)/.test(n.n)) ? "note" : null;
}
const TIMED = new Set(["session", "touch", "optional", "test"]);
const weekTag = (d) => (d.cyc === "Peak" ? (d.k === 3 ? " · opener week" : d.k === 4 ? " · test week" : " · peak") : d.k === 4 ? " · deload" : "");

function titleOf(d, kind) {
  const at = `W${d.w} wk ${d.k}`;
  if (kind === "test") return `🏆 MAX TEST · squat, bench, deadlift · ${at}`;
  if (kind === "session") return `🏋️ ${d.label} · ${at}${weekTag(d)}`;
  if (kind === "touch") return `🏋️ Taper: last heavy touch · ${at}`;
  if (kind === "optional") return `Optional: ${d.notes.find((n) => /^TAPER — /.test(n.n)).n.replace(/^TAPER — optional /i, "")} · taper`;
  if (kind === "rest") return "Rest · taper, no lifting";
  if (kind === "easy") return "Opener week: rest, or 1–2 easy accessories";
  if (kind === "nospec") return "No frame session · peak";
  if (kind === "gate") return `Gate day · set the Wave ${d.w + 1} gates`;
  return d.notes[0].n;
}

function describe(d, kind, y) {
  const L = [`Wave ${d.w} · ${d.cyc} · week ${d.k} of 4 · ${wmd(d.d)}`], hol = C.HOLIDAY[d.d];
  if (TIMED.has(kind)) L.push(`Bases, bench / squat / deadlift: ${d.cb.bn} / ${d.cb.sq} / ${d.cb.dl}`);
  if (kind === "session" && d.min) L.push(`About ${d.min} minutes of sets on the app's clock.`);
  if (hol) L.push("", "⚠ " + hol);
  L.push("");
  if (kind === "session") {
    for (const w of d.warm) L.push(`${w.n}: ${w.t}`);
    if (d.warm.length) L.push("");
    for (const l of d.lifts) { L.push(`${l.a ? "·" : "▸"} ${l.n}: ${l.rx}`); if (l.cmd) L.push(`   ${l.cmd}`); }
    for (const n of d.notes.filter((x) => !/^(Weak-point ledger|Optional detail day)/.test(x.n))) L.push("", `${n.n}: ${clean(n.t)}`);
  } else if (kind === "test") {
    const t = d.test, kg = E.attemptsKg(E.testAttempts(t.base)), row = (name, k) => `${name}: ${t[k][0]} / ${t[k][1]} / ${t.app[k]} lb (${kg[k].a1} / ${kg[k].a2} / ${kg[k].a3} kg)` + (t[k][2] > t.app[k] ? `. The line takes ${t[k][2]} if ${t[k][1]} moves well.` : "");
    L.push("Squat, then bench, then deadlift. Safeties and spotters. No misses.", "Opener / second / third:", row("Squat", "sq"), row("Bench", "bn"), row("Deadlift", "dl"),
      "Opener about 91%, second about 95.5%, third is the target. Take the third only if the second moved well.", "",
      ...[["sq", "Squat"], ["bn", "Bench"], ["dl", "Deadlift"]].map(([k, name]) => `${name} commands: ${E.COMMANDS[k].replace("Meet commands: ", "")}`), "",
      `After the test: enter the three lifts you made on the Wave ${d.w} sheet.` + (E.trainsThrough(d.w) ? " This test is trained through, so nothing restarts." : ` Wave ${d.w + 1} restarts from 96% of them.`));
  } else {
    for (const n of d.notes.filter((x) => !/^(Weak-point ledger|Optional detail day|Frame Specialization)/.test(x.n))) L.push(`${n.n}: ${clean(n.t)}`);
    if (kind === "gate") {
      const pinned = y.gates && y.gates[d.w + 1] && y.gates[d.w + 1].cb;
      L.push(pinned ? `Wave ${d.w + 1}'s bases come from the test: 96% of the lifts you made.` : "Clean when the week-3 single was at or under its RPE cap. If it was not, tap what is true.");
      if (d.notes.some((x) => /^Weak-point ledger/.test(x.n))) L.push("Also today: the weak-point ledger for the block that just ended.");
    }
  }
  if (TIMED.has(kind) && kind !== "test") {
    const wave6 = d.w === 6;
    L.push("", y.own ? "Loads come from your own logs and gates; what has not happened yet follows the plan's line (every gate clean)."
      : wave6 ? "Main-lift loads follow the plan's line. If your app's header shows different bases, go by the app."
        : `Loads follow the plan's line: every gate clean, and ${C.JAN.bn} / ${C.JAN.sq} / ${C.JAN.dl} made on the Jan 1 test. This calendar is rebuilt from the lifts you make.`);
    if (d.lifts.some((l) => l.est)) L.push("Accessory loads are the app's estimates until your own logs set them: in the gym, the number your app shows wins.");
  }
  L.push("", `The app: ${APP}`);
  return L.join("\n");
}

// one calendar event for a day, or null
function eventOf(d, y) {
  const kind = kindOf(d);
  if (!kind) return null;
  const timed = TIMED.has(kind);
  return { dk: d.d, kind, timed, uid: `r345-${ymd(d.d)}${timed ? "" : "-note"}@road-to-345`, summary: titleOf(d, kind), description: describe(d, kind, y),
    start: timed ? `${ymd(d.d)}T${SLOT.start}` : ymd(d.d), end: timed ? `${ymd(d.d)}T${kind === "test" ? SLOT.testEnd : SLOT.end}` : ymd(next(d.d)) };
}

// the feed. `stamp` (YYYYMMDDTHHMMSSZ) is when it was built: by default noon UTC of the days' build date, so a
// rebuild on the same day gives the same bytes.
function toICS(y, stamp) {
  const st = stamp || `${ymd(y.built)}T120000Z`, events = y.days.map((d) => eventOf(d, y)).filter(Boolean);
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Road to 345//Workouts//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:" + esc("Road to 3/4/5 · Workouts"),
    "X-WR-CALDESC:" + esc(`Daily workouts from the Road to 3/4/5 app (${y.engine.replace("r345-", "")}), ${md(y.from)} to ${md(y.to)}, built ${md(y.built)}. ${y.own ? "From your own logs and gates." : "On the plan's line, every mark hit."}`),
    "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"];
  for (const e of events) {
    L.push("BEGIN:VEVENT", `UID:${e.uid}`, `DTSTAMP:${st}`, `LAST-MODIFIED:${st}`,
      e.timed ? `DTSTART:${e.start}` : `DTSTART;VALUE=DATE:${e.start}`, e.timed ? `DTEND:${e.end}` : `DTEND;VALUE=DATE:${e.end}`,
      "SUMMARY:" + esc(e.summary), "DESCRIPTION:" + esc(e.description), `URL:${APP}`, "CATEGORIES:" + esc(e.timed ? "Workout" : "Training note"), e.timed ? "TRANSP:OPAQUE" : "TRANSP:TRANSPARENT");
    if (e.timed) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(e.summary), `TRIGGER:-PT${SLOT.alert}M`, "END:VALARM");
    L.push("END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return { text: L.map(fold).join(CRLF) + CRLF, events };
}

// read a feed back: unfold, split into events, unescape. Used by the checks and the tests.
function parseICS(text) {
  const lines = text.replace(/\r\n[ \t]/g, "").split("\r\n").filter(Boolean), out = { head: {}, events: [] }, un = (s) => s.replace(/\\n/g, "\n").replace(/\\([,;\\])/g, "$1");
  let ev = null, alarm = false;
  for (const ln of lines) {
    const i = ln.indexOf(":"), key = ln.slice(0, i), val = ln.slice(i + 1);
    if (ln === "BEGIN:VEVENT") { ev = { alarm: null }; continue; }
    if (ln === "END:VEVENT") { out.events.push(ev); ev = null; continue; }
    if (ln === "BEGIN:VALARM") { alarm = true; continue; }
    if (ln === "END:VALARM") { alarm = false; continue; }
    if (!ev) { out.head[key] = un(val); continue; }
    if (alarm) { if (key === "TRIGGER") ev.alarm = val; continue; }
    ev[key] = un(val);
  }
  return out;
}

if (require.main === module) {
  const IN = process.argv[2] || path.join(ROOT, "out", "cal-days.json"), OUT = process.argv[3] || path.join(ROOT, "workouts.ics");
  const y = JSON.parse(fs.readFileSync(IN, "utf8")), { text, events } = toICS(y);
  fs.writeFileSync(OUT, text, "utf8");
  const n = (k) => events.filter((e) => e.kind === k).length;
  console.log(`wrote ${OUT}: ${events.length} events, ${events[0].dk} to ${events[events.length - 1].dk} (${n("session")} sessions, ${n("touch") + n("optional")} taper sessions, ${n("test")} test, ${events.filter((e) => !e.timed).length} all-day notes), ${text.length.toLocaleString("en-US")} chars`);
}
module.exports = { toICS, parseICS, eventOf, kindOf, titleOf, describe, fold, esc, SLOT, APP };
