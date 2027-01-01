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

console.log(`\n${pass} passed, ${fail} failed | bhuler=${bhuler.length} ghorer=${ghorer.length} concepts=${concepts.length} topics=${JSON.stringify(topics)}`);
process.exit(fail ? 1 : 0);
