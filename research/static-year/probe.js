// Probe: how the app renders a day with every gate from Wave 6 on rated clean.
const pw = require("playwright"), path = require("path");
const gates = {}; for (let w = 6; w <= 20; w++) gates[w] = { bn: "clean", sq: "clean", dl: "clean" };
const STATE = { logs: {}, gates, bw: {}, testMax: {}, settings: { offsetWeeks: 0 }, v32: 1, lastBackup: "2026-12-07", seen: { m2: 1 } };
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York" });
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e))); page.on("dialog", (d) => d.accept());
  await page.clock.install({ time: new Date("2026-12-08T07:05:00") });
  await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("r345.v1", JSON.stringify(s)); sessionStorage.setItem("seeded", "1"); } }, STATE);
  await page.goto("file://" + path.join(__dirname, "..", "..", "road-to-345.html"));
  for (const d of process.argv.slice(2)) {
    await page.clock.setSystemTime(new Date(d + "T07:05:00"));
    const out = await page.evaluate(() => { viewDate = todayUTC(); render(); const loc = E.whereIs(viewDate, SHIFT());
      return { loc, cards: [...document.querySelectorAll("#view > .card")].map((c) => ({ cls: c.className, eb: ((c.querySelector(".eyebrow") || {}).textContent || "").trim(), rx: ((c.querySelector(".rx") || {}).innerText || "").replace(/\s+/g, " ").trim(), chips: c.querySelectorAll(".setrow .chip").length, note: (c.innerText || "").replace(/\s+/g, " ").trim().slice(0, 420) })) }; });
    console.log(d, JSON.stringify(out.loc), "errors", errs.length);
    for (const c of out.cards) console.log("  -", [c.cls.replace("card", "").trim() || "-", c.eb.slice(0, 60), c.rx.slice(0, 70), "x" + c.chips, (c.rx ? "" : c.note.slice(0, 420))].join(" | "));
  }
  await b.close();
})();
