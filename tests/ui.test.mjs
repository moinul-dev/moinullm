/* Static UI-shell tests for the Vorniq assistant-style redesign. */
import { readFileSync } from "node:fs";
import assert from "node:assert";

const site = new URL("../site/", import.meta.url);
const read = (f) => readFileSync(new URL(f, site), "utf8");
const demo = read("demo.html"), lab = read("model-lab.html"), index = read("index.html");
const css = read("app.css"), js = read("app.js"), sw = read("sw.js");
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

for (const [name, html] of [["demo", demo], ["model-lab", lab]]) {
  ok(html.includes('id="sidebar"'), name + " sidebar");
  ok(html.includes('id="new-session"'), name + " new session");
  for (const m of ["bhuler", "ghorer", "ask", "model"])
    ok(html.includes(`data-mode="${m}"`), name + " mode " + m);
  ok(html.includes("Home Lab") && html.includes("Ghorer Lab"), name + " Ghorer Lab visible (EN default)");
  ok(html.includes("Mistake Lab") && html.includes("Bhuler Lab"), name + " Bhuler Lab visible (EN default)");
  ok(html.includes('<html lang="en">'), name + " default lang en");
  ok(html.includes('id="langEn"') && html.includes('id="langBn"'), name + " EN/Bangla toggle");
  ok(html.indexOf('id="langEn"') > html.indexOf('id="topbar"'), name + " toggle inside topbar");
  ok(html.includes("New session") && html.includes("Recent sessions"), name + " English chrome default");
  ok(html.includes("13.58M") && html.includes("70/168"), name + " honest facts");
  ok(html.includes("Md. Moinul Islam"), name + " founder");
  ok(html.includes('id="themeBtn"') && html.includes('id="topbar"'), name + " theme in topbar");
  ok(html.indexOf('id="themeBtn"') > html.indexOf('id="topbar"'), name + " theme inside topbar");
  ok(html.includes('id="composer"') && html.includes('id="send-btn"'), name + " composer");
  ok(html.includes('id="recents"'), name + " recents");
  ok(html.includes("app.css") && html.includes("app.js") && html.includes("tutor.js"), name + " assets");
  ok(!html.includes("Muse"), name + " no Muse branding");
}
ok(demo.includes('data-default-mode="bhuler"'), "demo default bhuler");
ok(lab.includes('data-default-mode="model"'), "model-lab default model");
ok(lab.includes("~30MB first download") && !lab.includes("26MB"), "model-lab honest download size");
ok(!demo.includes("26MB") && !js.includes("26MB") && !css.includes("26MB"), "no stale 26MB claim");
ok(demo.includes('rel="canonical" href="https://vorniq.moinulstudio.xyz/demo"'), "demo canonical");
ok(lab.includes('rel="canonical" href="https://vorniq.moinulstudio.xyz/model-lab"'), "lab canonical");

ok(!/position:\s*fixed[^}]*theme|theme[^}]*position:\s*fixed/.test(css), "no floating theme button");
ok(css.includes("@media (max-width:860px)"), "mobile drawer css");
ok(css.includes("prefers-reduced-motion"), "reduced motion");
ok(css.includes("anim-off"), "animations off");
ok(css.includes('html[data-theme="dark"]'), "dark theme");

for (const s of ["vorniq-sessions-v2", "vorniq-chats-v1", "checkSteps", "searchBank",
                 "ensureModel", "vorniq.onnx", "Copy", "typing", "serviceWorker"])
  ok(js.includes(s), "app.js has " + s);

for (const a of ["/demo", "/model-lab", "/app.css", "/app.js",
                 "/content/bhuler-lab.json", "/content/ghorer-lab.json"])
  ok(sw.includes(`"${a}"`), "sw caches " + a);
ok(/vorniq-app-v[3-9]/.test(sw), "sw cache version bumped");


/* --- language toggle: English default, Bangla switch, persisted --- */
ok(css.includes(".lang-toggle"), "lang toggle css");
ok(!/position:\s*fixed[^}]*lang-toggle|lang-toggle[^}]*position:\s*fixed/.test(css), "lang toggle not floating");
for (const s2 of ["vorniq-lang", "applyLang", "Mistake Lab", "Home Lab",
                  "ভুলের ল্যাব", "ঘরের ল্যাব", "জিজ্ঞেস করো", "নতুন সেশন",
                  "Recent sessions", "আগের সেশন", "Show the full solution",
                  "পুরো সমাধান দেখাও", "Verified", "যাচাই করা", "~30MB first download"])
  ok(js.includes(s2), "app.js i18n has " + s2);
ok(js.includes('var lang = "en"'), "default language English");
ok(js.includes('localStorage.setItem("vorniq-lang"'), "language persisted");
ok(js.includes("document.documentElement.lang = lang"), "html lang updates");
// every data-i18n key in demo/model-lab exists in both dictionaries (no raw keys)
const keys = new Set();
for (const html of [demo, lab])
  for (const m of html.matchAll(/data-i18n(?:-html|-aria|-placeholder)?="([A-Za-z0-9]+)"/g)) keys.add(m[1]);
ok(keys.size >= 30, "i18n keys present: " + keys.size);
for (const k of keys) {
  const occurrences = js.split(k + ":").length - 1;
  ok(occurrences >= 2, "key in EN+BN dictionaries: " + k);
}
// homepage toggle + default English + shared key
ok(index.includes('id="langEn"') && index.includes('id="langBn"'), "index EN/Bangla toggle");
ok(index.includes('<html lang="en">'), "index default lang en");
ok(index.includes("vorniq-lang"), "index shares language key");
ok(index.includes("Mistake Lab") && index.includes("Home Lab"), "index English default");
ok(index.includes("ভুলের ল্যাব") && index.includes("ঘরের ল্যাব"), "index Bangla dictionary");
const ikeys = new Set();
for (const m of index.matchAll(/data-i18n(?:-html)?="([A-Za-z0-9]+)"/g)) ikeys.add(m[1]);
ok(ikeys.size >= 30, "index i18n keys: " + ikeys.size);
for (const k of ikeys)
  ok(index.split(k + ":").length - 1 >= 2, "index key in EN+BN: " + k);


/* --- Phase B audit fixes --- */
// 1 deep-link modes
for (const a of ['home: "ghorer"', 'mistake: "bhuler"', "modeFromUrl", "URLSearchParams",
                 'history.replaceState(null, "", "#" + MODE_HASH[mode])', "hashchange"])
  ok(js.includes(a), "deep-link " + a);
// 2 session integrity
for (const a of ["ensureSession(text)", "askedIn", "record(\"bot\", text, t(tagKey), tagKey, askedIn)",
                 "resetQuiz()", "quizDone", "hintShownFor", "solutionShownFor",
                 "ghorerRecorded", "suggestionsBar", "updateSuggestionsBar"])
  ok(js.includes(a), "session integrity " + a);
ok(demo.includes('id="suggestionsBar"') && lab.includes('id="suggestionsBar"'), "suggestions bar in composer");
ok(!js.includes('botSay("tagGhorer",\n            g.question_bn'), "home card does not append duplicate chat");
// 3 quiz + hint
ok(js.includes("Math.floor(Math.random() * current.mistakes.length)"), "quiz uses all mistakes");
ok(js.includes("Math.floor(Math.random() * current.correctSteps.length)"), "quiz wrong position randomized");
ok(js.includes("steps[quizPos] = quizMistake.wrongStep"), "quiz replaces one correct step");
ok(!js.includes("steps.splice(pos, 0, quizMistake.wrongStep)"), "quiz no inserted extra step");
ok(js.includes("Math.ceil(step.length / 2)"), "hint reveals only first half of step");
ok(js.includes("lastProgress"), "hint contextual on progress");
// 4 accessibility + reduced motion
for (const a of ['aria-expanded="false"', 'aria-controls="sidebar"', 'id="animBtnSide"',
                 'aria-live="polite"'])
  ok(demo.includes(a) && lab.includes(a), "a11y html " + a);
for (const a of ['setAttribute("inert", "")', 'e.key === "Escape"', "aria-current",
                 'matchMedia("(prefers-reduced-motion: reduce)")', "storedAnim"])
  ok(js.includes(a), "a11y js " + a);
ok(css.includes("#sidebar{visibility:hidden"), "closed drawer hidden on mobile");
ok(css.includes(".side-anim"), "drawer animations toggle css");
// 5 mobile / contrast / tap targets
for (const a of ["@media (max-width:420px)", ".chip{min-height:40px", ".copy-btn{min-height:40px",
                 ".recent .del{width:40px;height:40px", "--faint:#47665a", "--accent-text:#076b52",
                 "honestNote", ".honest summary"])
  ok(css.includes(a) || demo.includes(a), "mobile/contrast " + a);
ok(demo.includes('<details class="honest" id="honestNote">'), "honest note collapsible");
// 6 model lab honesty
for (const a of ["~30MB first download", "browser cache", "not guaranteed",
                 "Math.min(100, Math.round(got / total * 100))", "withTimeout",
                 't("modelFail")', 't("modelBusy")'])
  ok(js.includes(a) || demo.includes(a), "model honesty " + a);
ok(js.includes("if (math) { /* includes div-by-zero"), "math errors never sent to model");
ok(!js.includes("(e && e.message || e)"), "no raw error text to user");
// 7 language completeness
for (const a of ["মূল সাইট", "← হোমপেজ", "তৈরি করেছেন", "অ্যানিমেশন: চালু", "📋 কপি",
                 "মডেলকে লেখো", "যাচাই-পরীক্ষার ফল", "ধারণা-প্রমাণ", "নতুন সেশন",
                 "Lessons are written in Bangla — tap বাংলা for full text",
                 "problem_banglish", "question_banglish", "answer_banglish",
                 "conceptLabel", "document.title = t("])
  ok(js.includes(a), "i18n completeness " + a);
ok(!js.includes('phModel: "Message Vorniq model…"'), "BN model placeholder translated");
ok(!demo.includes("নৌকা") && !lab.includes("নৌকা"), "EN static HTML has no stray Bangla search placeholder");
// 8 content failure / search / empty send
for (const a of ['id="contentRetry"', 'id="ghorerCount"'])
  ok(demo.includes(a) && lab.includes(a), "content/search html " + a);
for (const a of ["loadContent", "showContentFail", "resultCount", "scrollResults",
                 'form.classList.add("shake")', 't("emptySend")'])
  ok(js.includes(a), "content/search js " + a);
ok(css.includes("#composer.shake"), "empty-send shake css");
// 9 suggestion feedback
for (const a of ["scrollPanelIntoView", "flashEl", ".flash{animation:flashring"])
  ok(js.includes(a) || css.includes(a), "suggestion feedback " + a);
console.log(`UI tests: ${n}/${n} pass`);
