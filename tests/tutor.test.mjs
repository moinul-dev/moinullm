// Vorniq tutor tests — node tests/tutor.test.mjs
import { readFileSync, existsSync } from "fs";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const T = require("../site/tutor.js");
const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const bhuler = load("../site/content/bhuler-lab.json");
const ghorer = load("../site/content/ghorer-lab.json");
const concepts = load("../site/content/concepts.json");
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : (fail++, console.log("FAIL:", name)); };

// content counts + schema
ok("bhuler >=60", bhuler.length >= 60);
ok("ghorer >=40", ghorer.length >= 40);
ok("concepts >=15", concepts.length >= 15);
const topics = {};
for (const s of bhuler) {
  topics[s.topic] = (topics[s.topic] || 0) + 1;
  ok(`schema ${s.id}`, s.problem_bn && s.correctSteps.length >= 2 && s.mistakes.length >= 1 &&
    s.mistakes.every(m => m.why_bn && m.hint_bn) && s.finalAnswer && s.keywords.length >= 2);
  ok(`wrong differs ${s.id}`, s.mistakes.every(m =>
    !s.correctSteps.some(cs => T.stepMatches(m.wrongStep, cs))));
}
for (const [t, min] of Object.entries({ fractions: 12, percentage: 10, algebra: 14, geometry: 10, ratio: 8, integers: 8 }))
  ok(`topic ${t}>=${min}`, (topics[t] || 0) >= min);
for (const g of ghorer)
  ok(`ghorer schema ${g.id}`, g.question_bn && g.answer_bn && g.keywords.length >= 2 && "experiment_bn" in g);
ok("unique bhuler ids", new Set(bhuler.map(s => s.id)).size === bhuler.length);
ok("unique ghorer ids", new Set(ghorer.map(s => s.id)).size === ghorer.length);

// mistake detection: every scenario's known mistake is caught at step 1
for (const s of bhuler) {
  const r = T.checkSteps(s, [s.mistakes[0].wrongStep]);
  ok(`mistake caught ${s.id}`, r.status === "mistake" && r.stepIndex === 0);
  const good = T.checkSteps(s, s.correctSteps);
  ok(`correct accepted ${s.id}`, good.status === "correct");
  const part = T.checkSteps(s, s.correctSteps.slice(0, 1));
  ok(`incomplete ${s.id}`, part.status === (s.correctSteps.length > 1 ? "incomplete" : "correct"));
}
ok("empty steps", T.checkSteps(bhuler[0], []).status === "empty");
ok("unknown step not invented", T.checkSteps(bhuler[0], ["999=888"]).status === "unknown-step");

// math helper
ok("pct bn", T.solveMath("200 এর 15%").answer === "30");
ok("pct en", T.solveMath("15% of 200").answer === "30");
ok("pct en prefixed", T.solveMath("What is 15% of 200?").steps_bn[0].startsWith("200"));
ok("equation", T.solveMath("2x+6=20").answer === "x = 7");
ok("equation x-3=5", T.solveMath("x-3=5").answer === "x = 8");
ok("arith parens", T.solveMath("(3+5)*2").answer === "16");
ok("arith bn digits", T.solveMath("১২+৮").answer === "20");
ok("arith fraction", T.solveMath("1/2+1/3").answer === "0.833333");
ok("div zero honest", T.solveMath("5/0").kind === "error");
ok("no eval injection", T.solveMath("process.exit()") === null);

// ask: verified retrieval + refusal
const banks = { bhuler, ghorer, concepts };
ok("ask boat", T.ask("নৌকা ভাসে কেন?", banks).source === "verified");
ok("ask banglish", T.ask("nouka bhashe keno", banks).source === "verified");
ok("ask percent concept", T.ask("শতকরা মানে কী?", banks).source === "verified");
ok("ask math first", T.ask("200 এর 15% কত?", banks).source === "math");
const refusal = T.ask("আগামীকাল ঢাকায় বৃষ্টি হবে কি না বলো তো জ্যোতিষী", banks);
ok("unknown refused", refusal.source === "refusal" && refusal.message_bn.includes("যাচাই করা তালিকায় নেই"));
ok("gibberish refused", T.ask("asdf qwer zxcv", banks).source === "refusal");

// offline assets exist + listed in sw.js
const sw = readFileSync(new URL("../site/sw.js", import.meta.url), "utf8");
for (const a of ["/demo.html", "/tutor.js", "/content/bhuler-lab.json", "/content/ghorer-lab.json", "/content/concepts.json", "/manifest.webmanifest"])
  ok(`sw caches ${a}`, sw.includes(a));
for (const f of ["../site/index.html", "../site/demo.html", "../site/model-lab.html", "../site/manifest.webmanifest", "../site/sw.js"])
  ok(`exists ${f}`, existsSync(new URL(f, import.meta.url)));
const demo = readFileSync(new URL("../site/demo.html", import.meta.url), "utf8");
ok("demo honest facts", demo.includes("13.58M") && demo.includes("70/168"));
const appJs = readFileSync(new URL("../site/app.js", import.meta.url), "utf8");
ok("demo ghorer visible", demo.includes("Home Lab") && demo.includes("Ghorer Lab") && appJs.includes("ঘরের ল্যাব"));
const home = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
ok("home no class 1-11 claim", !home.includes("১–১১") && !home.includes("1-11") && !home.includes("1–11"));
ok("home whatsapp+email", home.includes("wa.me/") && home.includes("hello@moinulstudio.xyz"));
ok("home founder line", home.includes("Md. Moinul Islam, Noakhali"));


/* ---- FIX phase A regression tests (logic truth) ---- */
const byId = (id) => bhuler.find(s => s.id === id);
const conceptById = (id) => concepts.find(s => s.id === id);
const ans = (q) => { const m = T.solveMath(q); return m && m.answer; };
const topId = (q) => { const r = T.ask(q, banks); return r.source === "verified" ? r.hits[0].item.id : r.source; };

// 1. mixed fractions (space removal used to turn 1 1/2 into 11/2)
ok("mixed add", ans("1 1/2+1/2") === "2");
ok("mixed alone", ans("1 1/2") === "1.5");
ok("mixed sub", ans("10 1/2-1/2") === "10");
ok("mixed improper refused", T.solveMath("1 5/4+1").kind === "error");
ok("x as multiply kept", ans("2 x 3") === "6");
ok("bare coefficient not math", T.solveMath("2 x") === null);

// 2. percent: remainder, chains, signs, malformed, taka
ok("pct remainder", ans("200 এর 15% বাদ দিলে কত থাকে?") === "170");
ok("pct chain en", ans("10% of 50% of 200") === "10");
ok("pct chain bn", ans("200 এর 15% এর 10%") === "3");
ok("pct negative whole", ans("-200 এর 15%") === "-30");
ok("pct malformed", T.solveMath("15.5.5% of 200").kind === "error");
ok("pct taka", ans("1000 টাকার 10%") === "100");
ok("pct increase", ans("80 কে 25% বাড়ালে কত হয়?") === "100");
ok("pct discount price", ans("500 টাকার জিনিসে 10% ছাড় দিলে দাম কত?") === "450");
ok("pct vat total", ans("200 টাকার ওপর 15% ভ্যাট যোগ হলে মোট কত?") === "230");
ok("pct hyphen er", ans("150-এর 20% কত?") === "30");

// 3. search truth: equation route before bank, GCD/LCM, no substring lies
ok("equation in sentence solves", T.ask("সমীকরণ: 2x+6=20", banks).math.answer === "x = 7");
ok("gcd computed", ans("12 ও 18 এর গসাগু") === "6");
ok("lcm computed", ans("12 ও 18 এর লসাগু") === "36");
ok("gcd en", ans("gcd of 12 and 18") === "6");
ok("lcm paren", ans("lcm(4,6)") === "12");
ok("algebra not seed", T.ask("বীজগণিত", banks).source === "refusal");
ok("moon not tea", T.ask("চাঁদ", banks).source === "refusal");
ok("generic water refused", T.ask("পানি", banks).source === "refusal");
ok("generic tree refused", T.ask("গাছ", banks).source === "refusal");
ok("concept percent", topId("শতকরা") === "CN-001");
ok("concept fraction", topId("fraction") === "CN-002");
ok("concept ratio", topId("ratio") === "CN-007");
ok("concept equation", topId("equation") === "CN-003");
ok("concept pythagoras", topId("পিথাগোরাস") === "CN-006");
ok("concept lcm", topId("লসাগু") === "CN-008");
ok("concept gcd", topId("গসাগু") === "CN-008");
ok("seed question still found", topId("বীজ অঙ্কুরিত হতে কী কী লাগে?") === "GL-053");
ok("tea question still found", topId("গরম চায়ে ফুঁ দিলে ঠান্ডা হয় কেন?") === "GL-038");

// 4. exactness: no Infinity/NaN as exact, precedence, BigInt, approx flag
ok("huge power honest", T.solveMath("10^400").kind === "error");
ok("zero neg power honest", T.solveMath("0^-1").kind === "error");
ok("non-real honest", T.solveMath("(-1)^0.5").kind === "error");
ok("unary minus power", ans("-2^2") === "-4");
ok("paren neg power", ans("(-2)^2") === "4");
ok("malformed decimal", T.solveMath("3.5.2+1").kind === "error");
ok("0^0 undefined", T.solveMath("0^0").steps_bn[0].includes("অনির্ধারিত"));
ok("bigint exact mul", ans("999999999*999999999") === "999999998000000001");
ok("bigint exact add", ans("100000000000000000000+1") === "100000000000000000001");
ok("rounded flagged approx", T.solveMath("1/3").approx === true &&
  T.solveMath("1/3").steps_bn[0].includes("≈"));
ok("exact not approx", T.solveMath("1/2+1/2").approx === false);

// 5. natural input: unicode ops, trailing কত, more equations, sqrt, English why
ok("unicode times", ans("12×8") === "96");
ok("unicode divide", ans("12÷4") === "3");
ok("bn digits times", ans("৯৯৯×৯৯৯") === "998001");
ok("unicode minus", ans("5−3") === "2");
ok("trailing koto", ans("7+8 কত?") === "15");
ok("equals koto", ans("5+3=কত?") === "8");
ok("eq x/2", ans("x/2=5") === "x = 10");
ok("eq 7+x", ans("7+x=15") === "x = 8");
ok("eq both sides", ans("2x+6=3x") === "x = 6");
ok("eq quadratic pm", ans("x^2=49") === "x = ±7");
ok("sqrt fn", ans("sqrt(144)") === "12");
ok("sqrt symbol", ans("√144") === "12");
ok("sqrt word", ans("144 এর বর্গমূল কত?") === "12");
ok("abs value", ans("|-15|+3") === "18");
ok("english boat float", topId("why does a boat float") === "GL-002");
ok("english rain", topId("why does it rain") === "GL-004");
ok("simultaneous honest", T.solveMath("x+y=10 এবং x-y=2").kind === "error");

// 6. Mistake Lab equivalence + shortened solutions; all 72 known mistakes caught
let mistakeTotal = 0;
for (const s of bhuler) for (const m of s.mistakes) {
  mistakeTotal++;
  ok(`all mistakes caught ${s.id}`, T.checkSteps(s, [m.wrongStep]).status === "mistake");
}
ok("72 known mistakes", mistakeTotal === 72);
ok("reorder addition", T.checkSteps(byId("BL-001"), ["1/2+1/3=2/6+3/6", "=5/6"]).status === "correct");
ok("reversed equation", T.checkSteps(byId("BL-025"), ["8=x"]).status === "correct-shortened");
ok("decimal final", T.checkSteps(byId("BL-025"), ["x+7=15", "x=8.0"]).status === "correct-shortened");
ok("degree symbol", T.checkSteps(byId("BL-045"), ["70°"]).status === "correct-shortened");
ok("degree word", T.checkSteps(byId("BL-045"), ["70 ডিগ্রি"]).status === "correct-shortened");
ok("cm suffix bn", T.checkSteps(byId("BL-040"), ["P=2*(8+5)", "=26 সেমি"]).status === "correct-shortened");
ok("pm final", T.checkSteps(byId("BL-032"), ["x=±7"]).status === "correct-shortened");
ok("pm split lines", T.checkSteps(byId("BL-032"), ["x=7", "x=-7"]).status === "correct-shortened");
ok("sqrt step", T.checkSteps(byId("BL-069"), ["√144=12"]).status === "correct-shortened");
ok("pair final", T.checkSteps(byId("BL-052"), ["2+3=5", "300/5=60", "120,180"]).status === "correct-shortened");
ok("colon not 23", !T.stepMatches("2:3", "23") &&
  T.checkSteps(byId("BL-051"), ["23"]).status === "unknown-step");
ok("comma not concat", !T.stepMatches("120,180", "120180"));
ok("shortened final only", (() => {
  const r = T.checkSteps(byId("BL-001"), ["1/2+1/3=5/6"]);
  return r.status === "correct-shortened" && r.correct === true &&
    r.message_bn.includes("পরীক্ষায়") && r.message_en.includes("exam marks");
})());
ok("wrong then final still mistake",
  T.checkSteps(byId("BL-001"), ["1/2+1/3=2/5", "5/6"]).status === "mistake");
ok("false step then final not correct",
  T.checkSteps(byId("BL-001"), ["1+1=3", "5/6"]).status === "unknown-step");
ok("first step alone incomplete",
  T.checkSteps(byId("BL-003"), [byId("BL-003").correctSteps[0]]).status === "incomplete");

// 7. content nuance
ok("CN-008 equal case", conceptById("CN-008").answer_bn.includes("সমান হলে গসাগু ও লসাগু দুটোই"));
ok("CN-017 0^0", conceptById("CN-017").answer_bn.includes("0^0 অনির্ধারিত"));
ok("CN-015 safety", conceptById("CN-015").answer_bn.includes("চেখে বা হাতে ছুঁয়ে পরীক্ষা করবে না"));
ok("CN-011 algae", conceptById("CN-011").answer_bn.includes("শৈবাল"));
ok("GL-011 gear clarity", ghorer.find(g => g.id === "GL-011").answer_bn.includes("চেইনরিং") &&
  ghorer.find(g => g.id === "GL-011").answer_bn.includes("স্প্রকেট"));
ok("BL-035 no tautology", !byId("BL-035").correctSteps.some(s => s.replace(/\s/g, "") === "7x-2=7x-2"));
ok("no stray english steps", !JSON.stringify(bhuler).includes("degrees") &&
  !JSON.stringify(bhuler).includes("smallest"));

console.log(`\n${pass} passed, ${fail} failed | bhuler=${bhuler.length} ghorer=${ghorer.length} concepts=${concepts.length} topics=${JSON.stringify(topics)}`);
process.exit(fail ? 1 : 0);
