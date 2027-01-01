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
ok(lab.includes("26MB"), "model-lab download warning");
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
ok(sw.includes("vorniq-app-v3"), "sw cache version bumped");


/* --- language toggle: English default, Bangla switch, persisted --- */
ok(css.includes(".lang-toggle"), "lang toggle css");
ok(!/position:\s*fixed[^}]*lang-toggle|lang-toggle[^}]*position:\s*fixed/.test(css), "lang toggle not floating");
for (const s2 of ["vorniq-lang", "applyLang", "Mistake Lab", "Home Lab",
                  "ভুলের ল্যাব", "ঘরের ল্যাব", "জিজ্ঞেস করো", "নতুন session",
                  "Recent sessions", "আগের session", "Show the full solution",
                  "পুরো সমাধান দেখাও", "Verified", "যাচাই করা", "26MB"])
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

console.log(`UI tests: ${n}/${n} pass`);
