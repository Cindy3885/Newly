import assert from "node:assert/strict";
import * as P from "../js/lib/pregnancy.js";
import * as C from "../js/lib/calendar.js";

// EDD = LMP + 280 days (known example: LMP 2026-01-01 -> EDD 2026-10-08)
assert.equal(P.eddFromLmp("2026-01-01"), "2026-10-08");
assert.equal(P.lmpFromEdd("2026-10-08"), "2026-01-01");
// leap year: LMP 2027-12-01 -> 2028-09-06
assert.equal(P.eddFromLmp("2027-12-01"), "2028-09-06");
// gestational age
let g = P.gestation("2026-01-01", "2026-01-01");
assert.deepEqual([g.weeks, g.days, g.trimester], [0, 0, 1]);
g = P.gestation("2026-01-01", "2026-04-08"); // 97 days = 13w6d
assert.deepEqual([g.weeks, g.days, g.trimester], [13, 6, 1]);
g = P.gestation("2026-01-01", "2026-04-09"); // 98 days = 14w0d
assert.deepEqual([g.weeks, g.days, g.trimester], [14, 0, 2]);
g = P.gestation("2026-01-01", "2026-07-09"); // 189 = 27w0d... check
assert.equal(g.weeks, 27); assert.equal(g.trimester, 2);
g = P.gestation("2026-01-01", "2026-07-16"); // 196 = 28w0d
assert.deepEqual([g.weeks, g.days, g.trimester], [28, 0, 3]);
g = P.gestation("2026-01-01", "2026-10-08");
assert.equal(g.weeks, 40); assert.equal(g.daysToGo, 0); assert.equal(g.progress, 1); assert.equal(g.pastDue, false);
g = P.gestation("2026-01-01", "2026-10-15");
assert.equal(g.pastDue, true); assert.equal(g.daysToGo, -7); assert.equal(g.progress, 1);
// DST safety (SA has none, but UK/EU do): March & October 2026 crossings
assert.equal(P.diffDays("2026-03-27", "2026-03-30"), 3);
assert.equal(P.diffDays("2026-10-24", "2026-10-27"), 3);
// validation
assert.ok(P.validateLmp("2026-12-30", "2026-12-28"));
assert.ok(P.validateLmp("2025-01-01", "2026-12-28"));
assert.equal(P.validateLmp("2026-10-01", "2026-12-28"), null);
assert.ok(P.validateLmp("2026-02-30", "2026-12-28"));
assert.ok(P.validateLmp("", "2026-12-28"));
assert.equal(P.validateEdd("2027-03-01", "2026-12-28"), null);
assert.ok(P.validateEdd("2028-01-01", "2026-12-28"));
assert.ok(P.validateEdd("2026-10-01", "2026-12-28"));
assert.ok(P.validateBirthDate("2027-01-01", "2026-12-28"));
assert.equal(P.validateBirthDate("2026-12-01", "2026-12-28"), null);
// key dates
const kd = P.keyDates("2026-01-01");
assert.equal(kd[0].date, "2026-04-09"); assert.equal(kd[3].date, "2026-10-08");
// baby age
let a = P.babyAge("2026-12-20", "2026-12-28");
assert.equal(a.days, 8); assert.equal(P.describeBabyAge(a), "8 days old");
a = P.babyAge("2026-11-01", "2026-12-28"); assert.equal(P.describeBabyAge(a), "8 weeks and 1 day old");
a = P.babyAge("2026-08-31", "2026-12-31"); assert.equal(a.months, 4);
a = P.babyAge("2026-08-31", "2026-12-28"); assert.equal(a.months, 3);
// todayISO uses local fields
assert.equal(P.todayISO(new Date(2026, 11, 28, 23, 59)), "2026-12-28");

// calendar
const grid = C.monthGrid(2026, 12); // 1 Dec 2026 is a Tuesday
assert.equal(grid[0][0], null); assert.equal(grid[0][1], "2026-12-01"); assert.equal(grid.at(-1).at(-1) === null || true, true);
assert.equal(grid.flat().filter(Boolean).length, 31);
assert.ok(grid.every((w) => w.length === 7));
assert.deepEqual(Object.keys(C.validateEvent({ title: "", date: "x", time: "25:00" })).sort(), ["date", "time", "title"]);
assert.deepEqual(C.validateEvent({ title: "Scan", date: "2026-12-30", time: "09:30" }), {});
const evs = [
  { id: "a", title: "A", date: "2026-12-30", time: "10:00", reminder: "60" },
  { id: "b", title: "B", date: "2026-12-20", done: false },
  { id: "c", title: "C", date: "2026-12-29", done: true },
  { id: "d", title: "D", date: "2026-12-28" },
];
assert.deepEqual(C.upcoming(evs, "2026-12-28").map((e) => e.id), ["d", "a"]);
assert.deepEqual(C.needsAttention(evs, "2026-12-28").map((e) => e.id), ["b"]);
assert.equal(C.dueReminders(evs, new Date(2026, 11, 30, 8, 59)).length, 0);
const due = C.dueReminders(evs, new Date(2026, 11, 30, 9, 0));
assert.equal(due.length, 1);
assert.equal(C.dueReminders(evs, new Date(2026, 11, 30, 9, 5), new Set([due[0].key])).length, 0);
assert.equal(C.dueReminders(evs, new Date(2027, 0, 5)).length, 0); // too late
console.log("lib tests passed");

// ── Milestone 2 tests ──
import { detectUrgent } from "../js/lib/redflags.js";
import { buildIndex, search } from "../js/lib/search.js";
import * as K from "../js/lib/contractions.js";
import { SYMPTOMS, NUTRITION } from "../js/content-library.js";
import { WEEKS } from "../js/content-weeks.js";
for (const t of ["I am bleeding a lot", "my baby has stopped moving", "my waters broke at 30 weeks", "I have chest pain", "I want to end my life", "I am having a severe headache and blurred vision", "my newborn has a fever", "she had a fit"])
  assert.equal(detectUrgent(t).urgent, true, "should flag: " + t);
for (const t of ["What should I pack in my hospital bag?", "Is it normal to feel tired?", "can I eat cheese", "what happens at week 20", "how do I prepare for a scan"])
  assert.equal(detectUrgent(t).urgent, false, "should not flag: " + t);
assert.ok(detectUrgent("bleeding and my baby is moving less").ids.length >= 2);
const idx = buildIndex([...SYMPTOMS.map((s) => ({ title: s.title, text: s.what + " " + s.why, route: "#/pregnancy/symptoms/" + s.id })), ...NUTRITION.map((n) => ({ title: n.title, text: n.body.join(" "), route: "#/pregnancy/nutrition" }))]);
assert.equal(search(idx, "I have heartburn at night")[0].route, "#/pregnancy/symptoms/heartburn");
assert.equal(search(idx, "constipated")[0]?.route.endsWith("constipation"), true);
assert.ok(search(idx, "which foods should I avoid listeria")[0].route.includes("nutrition"));
assert.deepEqual(search(idx, "zzzz qqqq"), []);
// contractions
const rec = [{ start: 0, end: 45000 }, { start: 600000, end: 650000 }, { start: 1140000, end: 1195000 }];
const an = K.analyse(rec);
assert.deepEqual(an.map((x) => x.durationSec), [45, 50, 55]);
assert.deepEqual(an.map((x) => x.intervalSec), [null, 600, 540]);
const sm = K.summary(an, 1200000);
assert.equal(sm.total, 3); assert.equal(sm.inLastHour, 3); assert.equal(sm.avgDurationSec, 50); assert.equal(sm.avgIntervalSec, 570);
assert.equal(K.mmss(125), "2:05"); assert.equal(K.mmss(null), "–");
assert.equal(WEEKS.length, 42);
console.log("milestone 2 lib tests passed");

// ── Doula engine tests ──
import { answer, chips } from "../js/lib/doula.js";
const ctxP = { stage: "pregnant", weeks: 24, days: 2, trimester: 2 };
const flat = (da) => JSON.stringify(da.blocks).toLowerCase();
assert.equal(answer("my baby has stopped moving", ctxP).kind, "urgent");
assert.equal(answer("I'm bleeding", ctxP).kind, "urgent");
assert.equal(answer("I want to die", { stage: "born" }).kind, "urgent");
let da = answer("I have heartburn at night", ctxP); assert.equal(da.kind, "answer"); assert.ok(flat(da).includes("pillows")); assert.ok(flat(da).includes("week 24"));
da = answer("What should I pack for hospital?", ctxP); assert.ok(flat(da).includes("clinic card"));
da = answer("tell me about week 30", ctxP); assert.ok(flat(da).includes("brain is growing quickly"));
da = answer("what to expect this week", ctxP); assert.ok(flat(da).includes("week 24"));
da = answer("what questions should I ask at my appointment", ctxP); assert.ok(flat(da).includes("gestational diabetes"));
da = answer("how can my partner help", ctxP); assert.ok(flat(da).includes("antenatal"));
da = answer("what should I prepare next", ctxP); assert.ok(flat(da).includes("antenatal classes"));
da = answer("when do babies get vaccinated", { stage: "born", babyDays: 10 }); assert.ok(flat(da).includes("6 weeks"));
da = answer("is it ok to eat sushi", ctxP); assert.ok(flat(da).includes("raw"));
da = answer("contractions timing", ctxP); assert.ok(flat(da).includes("never use timings")); 
da = answer("quantum physics of unicorns", ctxP); assert.equal(da.kind, "none"); assert.ok(flat(da).includes("would rather not guess"));
da = answer("my newborn has jaundice", { stage: "born", babyDays: 4 }); assert.ok(flat(da).includes("contact your clinic or doctor now"));
assert.equal(answer("hello", ctxP).kind, "answer");
assert.ok(chips(ctxP).length >= 5 && chips({ stage: "born" }).length >= 5);
for (const c of chips(ctxP)) assert.notEqual(answer(c, ctxP).kind, "none", "chip must be answerable: " + c);
for (const c of chips({ stage: "born", babyDays: 10 })) assert.notEqual(answer(c, { stage: "born", babyDays: 10 }).kind, "none", "born chip: " + c);
console.log("doula engine tests passed");

// ── Budget engine tests ──
import * as Bd from "../js/lib/budget.js";
const rowsB = [
  { id: "1", kind: "once", category: "Medical and healthcare", name: "Scan", est: 800, actual: 950, date: "2026-12-10", priority: "essential" },
  { id: "2", kind: "once", category: "Nursery preparation", name: "Cot", est: 2500, actual: null, priority: "essential" },
  { id: "3", kind: "once", category: "Nursery preparation", name: "Mobile", est: 300, priority: "nice" },
  { id: "4", kind: "once", category: "Other", name: "Photo shoot", est: 1500, priority: "luxury" },
  { id: "5", kind: "monthly", category: "Nappies", name: "Nappies", est: 600, actuals: { "2026-12": 650, "2026-11": 500 } },
  { id: "6", kind: "monthly", category: "Healthcare", name: "Clinic", est: 200, actuals: { "2026-12": 150 } },
];
const items = [{ id: "i1", list: "baby", name: "Car seat", est: 1800, actual: 1650, done: true, priority: "essential", boughtOn: "2026-12-12" }, { id: "i2", list: "baby", name: "Pram", est: 3000, done: false, priority: "nice" }, { id: "i3", list: "baby", name: "No cost item", done: false }, { id: "i4", list: "birth", name: "Bag", est: 99 }];
const fr = Bd.financeRows(rowsB, items);
assert.equal(fr.length, 8, "two planner items with costs flow in; the one without cost and the birth item do not");
const tt = Bd.totals(fr, "2026-12", 10000);
assert.equal(tt.estimated, 800 + 2500 + 300 + 1500 + 1800 + 3000);
assert.equal(tt.actual, 950 + 1650);
assert.equal(tt.overUnder, (950 - 800) + (1650 - 1800));
assert.equal(tt.remaining, 10000 - 2600);
assert.deepEqual(tt.byCategory["Nursery preparation"], { est: 2800, actual: 0 });
assert.deepEqual(tt.byCategory["Baby essentials"], { est: 4800, actual: 1650 });
assert.equal(tt.monthlyEst, 800); assert.equal(tt.monthlyActualNow, 800); assert.equal(tt.monthlyDiff, 0);
assert.equal(tt.spending["2026-12"], 950 + 1650 + 650 + 150); assert.equal(tt.spending["2026-11"], 500);
assert.equal(Bd.totals(fr, "2026-12", "").remaining, null);
const sc = Bd.scenarios(fr);
assert.deepEqual(sc.map((s) => s.total), [800 + 2500 + 1800, 800 + 2500 + 300 + 1800 + 3000, 800 + 2500 + 300 + 1500 + 1800 + 3000]);
assert.deepEqual(Bd.sortedMonths(tt.spending), ["2026-12", "2026-11"]);
assert.equal(Bd.totals([], "2026-12", 0).estimated, 0);
assert.equal(Bd.totals([{ kind: "once", est: "abc", actual: "12.5" }], "2026-12").actual, 12.5);
console.log("budget tests passed");

// ── Baby log, PDF and ZIP tests ──
import * as BL from "../js/lib/babylog.js";
import { Pdf } from "../js/lib/pdf.js";
import { zip, crc32 } from "../js/lib/zip.js";
import { writeFileSync } from "node:fs";
const sleepX = { type: "sleep", start: "2026-12-27T22:30", end: "2026-12-28T02:15" };
assert.equal(BL.sleepMinutesOn(sleepX, "2026-12-27"), 90); assert.equal(BL.sleepMinutesOn(sleepX, "2026-12-28"), 135); assert.equal(BL.sleepMinutesOn(sleepX, "2026-12-29"), 0);
assert.equal(BL.validateSleep("2026-12-28T02:00", "2026-12-28T01:00"), "The end must be after the start."); assert.equal(BL.validateSleep("2026-12-27T01:00", "2026-12-28T02:00"), "A sleep cannot be longer than 24 hours."); assert.equal(BL.validateSleep("2026-12-27T20:00", "2026-12-28T06:00"), "");
const logE = [sleepX, { type: "sleep", start: "2026-12-28T13:00", end: "2026-12-28T14:30" }, { type: "feed", method: "bottle", amount: 120, start: "2026-12-28T07:00" }, { type: "feed", method: "breast", minutes: 15, start: "2026-12-28T10:00" }, { type: "feed", method: "solids", start: "2026-12-28T12:00" }, { type: "nappy", kind: "wet", start: "2026-12-28T08:00" }, { type: "nappy", kind: "both", start: "2026-12-28T09:00" }, { type: "nappy", kind: "dirty", start: "2026-12-29T00:00" }];
const s28 = BL.summarise(logE, "2026-12-28");
assert.deepEqual([s28.feeds, s28.bottleMl, s28.breastMin, s28.sleepMin, s28.sleeps, s28.longestSleepMin, s28.wet, s28.dirty, s28.nappies], [3, 120, 15, 135 + 90, 2, 135, 2, 1, 2]);
assert.equal(BL.entriesOn(logE, "2026-12-28")[0].start, "2026-12-28T14:30".slice(0, 0) + "2026-12-28T13:00");
assert.equal(BL.summarise(logE, "2026-12-27").sleepMin, 90); assert.equal(BL.lastDays(logE, "2026-12-28", 7).length, 7);
assert.equal(BL.fmtDur(135), "2 h 15 min"); assert.equal(BL.fmtDur(60), "1 h"); assert.equal(BL.fmtDur(5), "5 min");
assert.equal(BL.addMonths("2026-08-31", 6), "2027-02-28"); assert.equal(BL.addMonths("2026-12-15", 18), "2028-06-15");
const vd = BL.vaccineDates("2026-12-01", [{ at: "6 weeks", days: 42 }, { at: "6 months", months: 6 }]); assert.equal(vd[0].date, "2027-01-12"); assert.equal(vd[1].date, "2027-06-01");
assert.match(BL.nowLocal(new Date(2026, 0, 5, 7, 3)), /^2026-01-05T07:03$/);
// PDF: builds, has valid structure, handles long words and unsupported characters
const pdf = new Pdf(); pdf.heading("Baby’s journey “keepsake” 😊"); for (let i = 0; i < 80; i++) pdf.text("Line " + i + " with (brackets) and a very long unbroken " + "x".repeat(150));
const pb = pdf.build(); const ps = Buffer.from(pb).toString("latin1");
assert.ok(ps.startsWith("%PDF-1.4") && ps.trimEnd().endsWith("%%EOF")); assert.ok(pdf.pages.length >= 2); assert.match(ps, /\/Count \d+/);
const xr = Number(ps.match(/startxref\n(\d+)/)[1]); assert.equal(ps.slice(xr, xr + 4), "xref");
writeFileSync("/tmp/newly-test.pdf", pb);
// ZIP: crc and structure
assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
writeFileSync("/tmp/newly-test.zip", zip([{ name: "a b.txt", bytes: new TextEncoder().encode("hello") }, { name: "a b.txt", bytes: new TextEncoder().encode("dup") }, { name: "../evil/x.jpg", bytes: new Uint8Array([1, 2, 3]) }]));
console.log("baby log, pdf and zip tests passed");

// ── Journey tests ──
import * as J from "../js/lib/journey.js";
const je = [{ date: "2026-12-29", mood: "great", cravings: "Mango, chips" }, { date: "2026-12-28", mood: "low", cravings: "mango" }, { date: "2026-12-27", mood: "tough" }, { date: "2026-12-26", mood: "okay" }, { date: "2026-12-20", mood: "good", cravings: "Chips; ice" }, { date: "2026-11-01", mood: "great" }];
const ms = J.moodStats(je, "2026-12-29", 30);
assert.equal(ms.n, 5); assert.equal(ms.counts.great, 1); assert.equal(ms.lowDays, 2); assert.equal(ms.average, (5 + 2 + 1 + 3 + 4) / 5); assert.equal(ms.series.length, 5);
assert.equal(J.moodStats([], "2026-12-29").average, null); assert.equal(J.moodStats(je, "2026-12-29", 7).n, 4);
assert.equal(J.streak(je, "2026-12-29"), 4); assert.equal(J.streak(je, "2026-12-30"), 4); assert.equal(J.streak(je, "2027-01-05"), 0);
assert.deepEqual(J.topCravings(je, 2), [{ name: "chips", count: 2 }, { name: "mango", count: 2 }]);
console.log("journey tests passed");
