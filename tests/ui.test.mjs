/* Static UI-shell tests for the Vorniq assistant-style redesign. */
import { readFileSync } from "node:fs";
import assert from "node:assert";

const site = new URL("../site/", import.meta.url);
const read = (f) => readFileSync(new URL(f, site), "utf8");
const demo = read("demo.html"), lab = read("model-lab.html");
const css = read("app.css"), js = read("app.js"), sw = read("sw.js");
let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

for (const [name, html] of [["demo", demo], ["model-lab", lab]]) {
  ok(html.includes('id="sidebar"'), name + " sidebar");
  ok(html.includes('id="new-session"'), name + " new session");
  for (const m of ["bhuler", "ghorer", "ask", "model"])
    ok(html.includes(`data-mode="${m}"`), name + " mode " + m);
  ok(html.includes("ঘরের ল্যাব"), name + " Ghorer Lab visible");
  ok(html.includes("ভুলের ল্যাব"), name + " Bhuler Lab visible");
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
ok(sw.includes("vorniq-app-v2"), "sw cache version bumped");

console.log(`UI tests: ${n}/${n} pass`);
