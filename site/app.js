/* Vorniq app shell — assistant-style UX, original Vorniq identity.
   Modes: Bhuler Lab / Ghorer Lab / Ask (verified+rule) / Model Lab (experimental ONNX).
   Sessions in localStorage. Tutor answers never come from the tiny model. */
(function () {
  "use strict";
  var T = window.VorniqTutor;
  var banks = { bhuler: [], ghorer: [], concepts: [] };
  var mode = document.body.dataset.defaultMode || "bhuler";
  var current = null, quizAnswer = -1, quizMistake = null, topic = "all";
  var session = null, tok = null, loading = null, busy = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var scrollEl = $("scroll"), chatEl = $("chat"), input = $("q"), sendBtn = $("send-btn");

  /* ---------- theme + animations ---------- */
  var theme = document.documentElement.dataset.theme || "light";
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    $("themeBtn").textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
    $("themeBtn").setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    try { localStorage.setItem("vorniq-theme", theme); } catch (e) {}
  }
  $("themeBtn").onclick = function () { theme = theme === "dark" ? "light" : "dark"; applyTheme(); };
  applyTheme();
  var anim = true;
  try { anim = localStorage.getItem("vorniq-anim") !== "off"; } catch (e) {}
  function applyAnim() {
    document.body.classList.toggle("anim-on", anim);
    document.body.classList.toggle("anim-off", !anim);
    $("animBtn").textContent = "Animations: " + (anim ? "On" : "Off");
    try { localStorage.setItem("vorniq-anim", anim ? "on" : "off"); } catch (e) {}
  }
  $("animBtn").onclick = function () { anim = !anim; applyAnim(); };
  applyAnim();

  /* ---------- sidebar drawer ---------- */
  $("menu-btn").onclick = function () { document.body.classList.toggle("side-open"); };
  $("overlay").onclick = function () { document.body.classList.remove("side-open"); };
  function closeDrawer() { document.body.classList.remove("side-open"); }

  /* ---------- sessions (localStorage) ---------- */
  var LS_KEY = "vorniq-sessions-v2";
  var sessions = [], activeId = null;
  try { sessions = JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch (e) { sessions = []; }
  if (!sessions.length) { /* migrate old Model Lab chats */
    try {
      var old = JSON.parse(localStorage.getItem("vorniq-chats-v1") || "[]");
      sessions = old.map(function (c) {
        return { id: c.id, title: c.title, mode: "model", msgs: c.msgs || [], updated: c.updated || Date.now() };
      });
    } catch (e) {}
  }
  function saveSessions() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(sessions.slice(0, 50))); } catch (e) {}
  }
  function activeSession() { return sessions.filter(function (s) { return s.id === activeId; })[0] || null; }
  function ensureSession(firstText) {
    var s = activeSession();
    if (!s) {
      s = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            title: String(firstText || "নতুন session").slice(0, 60), mode: mode, msgs: [], updated: Date.now() };
      sessions.unshift(s); activeId = s.id;
    }
    s.mode = mode;
    return s;
  }
  function record(role, text, tag) {
    var s = activeSession(); if (!s) return;
    s.msgs.push({ role: role, text: text, tag: tag || null });
    s.updated = Date.now(); s.mode = mode;
    sessions.sort(function (a, b) { return b.updated - a.updated; });
    saveSessions(); renderRecents();
  }
  function renderRecents() {
    var box = $("recents"); box.innerHTML = "";
    if (!sessions.length) {
      var d = document.createElement("div"); d.id = "no-recents";
      d.textContent = "এখনো কোনো session নেই। প্রশ্ন করলেই এখানে জমা হবে, এই browser-এই।";
      box.appendChild(d); return;
    }
    sessions.forEach(function (s) {
      var row = document.createElement("div");
      row.className = "recent" + (s.id === activeId ? " active" : "");
      var t = document.createElement("button");
      t.className = "t"; t.type = "button"; t.textContent = s.title || "Session"; t.title = s.title || "";
      t.onclick = function () { openSession(s.id); };
      var del = document.createElement("button");
      del.className = "del"; del.type = "button"; del.textContent = "🗑";
      del.title = "Session মুছো"; del.setAttribute("aria-label", "Session মুছো");
      del.onclick = function () { deleteSession(s.id); };
      row.appendChild(t); row.appendChild(del); box.appendChild(row);
    });
  }
  function openSession(id) {
    var s = sessions.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    activeId = id;
    setMode(s.mode || "ask", true);
    chatEl.innerHTML = "";
    $("empty").style.display = s.msgs.length ? "none" : "";
    s.msgs.forEach(function (m) {
      if (m.role === "user") addUser(m.text, true);
      else { var b = addBot(m.tag, true); b.textContent = m.text; addCopy(b); }
    });
    closeDrawer(); renderRecents(); scrollDown();
  }
  function deleteSession(id) {
    sessions = sessions.filter(function (s) { return s.id !== id; });
    saveSessions();
    if (activeId === id) { activeId = null; chatEl.innerHTML = ""; $("empty").style.display = ""; }
    renderRecents();
  }
  $("new-session").onclick = function () {
    activeId = null; chatEl.innerHTML = ""; $("empty").style.display = "";
    setStatus(""); closeDrawer(); renderRecents(); input.focus();
    scrollEl.scrollTop = 0;
  };

  /* ---------- conversation rendering ---------- */
  function scrollDown() { scrollEl.scrollTop = scrollEl.scrollHeight; }
  function setStatus(s) { $("status").textContent = s || ""; }
  function setDot(cls, title) { var d = $("dot"); d.className = cls; d.title = title; }
  function addUser(text, replay) {
    $("empty").style.display = "none";
    var row = document.createElement("div"); row.className = "row-user";
    var b = document.createElement("div"); b.className = "bubble"; b.textContent = text;
    row.appendChild(b); chatEl.appendChild(row);
    if (!replay) scrollDown();
  }
  function addBot(tag, replay, warn) {
    $("empty").style.display = "none";
    var row = document.createElement("div"); row.className = "row-bot";
    var av = document.createElement("div"); av.className = "avatar";
    var img = document.createElement("img"); img.src = "logo.svg"; img.alt = "Vorniq";
    av.appendChild(img);
    var body = document.createElement("div"); body.className = "bot-body";
    if (tag) {
      var t = document.createElement("div");
      t.className = "bot-tag" + (warn ? " warn" : ""); t.textContent = tag;
      body.appendChild(t);
    }
    var text = document.createElement("div"); text.className = "bot-text";
    if (!replay) text.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    body.appendChild(text);
    row.appendChild(av); row.appendChild(body);
    chatEl.appendChild(row);
    if (!replay) scrollDown();
    return text;
  }
  function addCopy(textEl) {
    var body = textEl.parentNode;
    if (!body || body.querySelector(".bot-actions")) return;
    var actions = document.createElement("div"); actions.className = "bot-actions";
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "copy-btn"; btn.textContent = "📋 Copy";
    btn.onclick = function () {
      var txt = textEl.textContent;
      function done() { btn.textContent = "✓ Copied"; setTimeout(function () { btn.textContent = "📋 Copy"; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done).catch(function () { fallback(); });
      } else fallback();
      function fallback() {
        var ta = document.createElement("textarea"); ta.value = txt;
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) {}
        ta.remove();
      }
    };
    actions.appendChild(btn); body.appendChild(actions);
  }
  function botSay(tag, text, warn) {
    var el = addBot(tag, false, warn);
    el.textContent = text; addCopy(el); scrollDown();
    record("bot", text, tag);
    return el;
  }
  function botSayHtml(tag, html, plainText, warn) {
    var el = addBot(tag, false, warn);
    el.innerHTML = html; addCopy(el); scrollDown();
    record("bot", plainText, tag);
    return el;
  }
  function userSay(text) {
    ensureSession(text);
    addUser(text);
    record("user", text);
  }

  /* ---------- modes ---------- */
  var MODES = {
    bhuler: { name: "🔍 ভুলের ল্যাব", sub: "প্রথম ভুল ধাপ ধরিয়ে দেয়",
      placeholder: "তোমার ধাপগুলো লেখো — এক লাইনে এক ধাপ, তারপর ↑ চাপো" },
    ghorer: { name: "🏠 ঘরের ল্যাব", sub: "প্রতিদিনের জীবন দিয়ে বিজ্ঞান",
      placeholder: "খুঁজো: নৌকা / nouka / বৃষ্টি / fan…" },
    ask: { name: "💬 জিজ্ঞেস করো", sub: "যাচাই করা উত্তর · নিয়মে হিসাব",
      placeholder: "প্রশ্ন লেখো (বাংলা / Banglish / English)…" },
    model: { name: "🧪 Model Lab", sub: "13.58M · পরীক্ষামূলক · 70/168",
      placeholder: "Message Vorniq model…" }
  };
  var SUGGESTIONS = {
    bhuler: [
      { k: "ভগ্নাংশ", q: "ভগ্নাংশের অঙ্ক দিয়ে শুরু করি", act: function () { topic = "fractions"; initBhuler(); } },
      { k: "শতকরা", q: "শতকরার অঙ্ক দেখাও", act: function () { topic = "percentage"; initBhuler(); } },
      { k: "Quiz", q: "🎯 ভুল ধাপ খুঁজো quiz খেলি", act: function () { showQuiz(); } },
      { k: "ঘরের ল্যাব", q: "🏠 ঘরের ল্যাবে বিজ্ঞান শিখি", act: function () { setMode("ghorer"); } }
    ],
    ghorer: [
      { k: "নৌকা", q: "নৌকা পানিতে ভাসে কেন?", act: function () { ghorerAsk("নৌকা ভাসে কেন"); } },
      { k: "বর্ষা", q: "বৃষ্টি কেন হয়?", act: function () { ghorerAsk("বৃষ্টি কেন হয়"); } },
      { k: "Load-shedding", q: "Fan ঘুরতে ঘুরতে থামে কেন?", act: function () { ghorerAsk("fan"); } },
      { k: "ভুলের ল্যাব", q: "🔍 অঙ্কের ভুল ধাপ ধরতে চাই", act: function () { setMode("bhuler"); } }
    ],
    ask: [
      { k: "হিসাব", q: "200 এর 15% কত?", act: function () { askVerified("200 এর 15% কত?"); } },
      { k: "সমীকরণ", q: "2x+6=20", act: function () { askVerified("2x+6=20"); } },
      { k: "বিজ্ঞান", q: "নৌকা ভাসে কেন?", act: function () { askVerified("নৌকা ভাসে কেন?"); } },
      { k: "ধারণা", q: "শতকরা মানে কী?", act: function () { askVerified("শতকরা মানে কী?"); } }
    ],
    model: [
      { k: "Bangla · Science", q: "কোষের শক্তিঘর কোনটি?", act: function () { askModel("কোষের শক্তিঘর কোনটি?"); } },
      { k: "English", q: "What is the national flower of Bangladesh?", act: function () { askModel("What is the national flower of Bangladesh?"); } },
      { k: "Banglish", q: "bangladesher jatiyo pakhi ki?", act: function () { askModel("bangladesher jatiyo pakhi ki?"); } },
      { k: "Math · code", q: "47 + 38 = ?", act: function () { askModel("47 + 38 = ?"); } }
    ]
  };
  function renderSuggestions() {
    var box = $("suggestions"); box.innerHTML = "";
    (SUGGESTIONS[mode] || []).forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "scard";
      b.innerHTML = '<span class="k">' + esc(s.k) + "</span>" + esc(s.q);
      b.onclick = function () { s.act(); };
      box.appendChild(b);
    });
  }
  function setMode(next, keepChat) {
    mode = MODES[next] ? next : "ask";
    document.querySelectorAll(".mode-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.mode === mode);
    });
    ["bhuler", "ghorer", "model"].forEach(function (m) {
      $("panel-" + m).classList.toggle("active", m === mode);
    });
    $("modeName").textContent = MODES[mode].name;
    $("modeSub").textContent = "· " + MODES[mode].sub;
    input.placeholder = MODES[mode].placeholder;
    renderSuggestions();
    closeDrawer();
    if (!keepChat) scrollEl.scrollTop = 0;
  }
  document.querySelectorAll(".mode-btn").forEach(function (b) {
    b.onclick = function () { setMode(b.dataset.mode); };
  });

  /* ---------- content load ---------- */
  function loadJson(p) {
    return fetch(p).then(function (r) { if (!r.ok) throw new Error(p); return r.json(); });
  }
  Promise.all([loadJson("content/bhuler-lab.json"), loadJson("content/ghorer-lab.json"),
               loadJson("content/concepts.json")])
    .then(function (r) {
      banks.bhuler = r[0]; banks.ghorer = r[1]; banks.concepts = r[2];
      $("countBadge").textContent = "✓ " + banks.bhuler.length + "টি ভুলের অঙ্ক · " +
        banks.ghorer.length + "টি ঘরের ল্যাব · " + banks.concepts.length + "টি ধারণা";
      setDot("ready", "Offline-ready — যাচাই করা content লোড হয়েছে");
      initBhuler(); renderGhorer("");
    })
    .catch(function () {
      $("countBadge").textContent = "content লোড হয়নি — internet দিয়ে একবার খোলো";
      setDot("", "Content লোড হয়নি");
    });
  function net() {
    if (navigator.onLine) setStatus("");
    else setStatus("● offline — তবু Vorniq চলছে ✓");
  }
  addEventListener("online", net); addEventListener("offline", net);

  /* ---------- Bhuler Lab ---------- */
  var TOPICS = { all: "সব", fractions: "ভগ্নাংশ", percentage: "শতকরা", algebra: "বীজগণিত",
                 geometry: "জ্যামিতি", ratio: "অনুপাত", integers: "পূর্ণসংখ্যা", arithmetic: "পাটিগণিত" };
  function initBhuler() {
    $("topicChips").innerHTML = Object.keys(TOPICS).map(function (k) {
      return '<button type="button" class="chip' + (k === topic ? " active" : "") +
        '" data-topic="' + k + '">' + TOPICS[k] + "</button>";
    }).join("");
    $("topicChips").querySelectorAll(".chip").forEach(function (c) {
      c.onclick = function () { topic = c.dataset.topic; initBhuler(); };
    });
    var list = banks.bhuler.filter(function (s) { return topic === "all" || s.topic === topic; });
    $("scenarioSel").innerHTML = list.map(function (s) {
      return '<option value="' + esc(s.id) + '">[' + esc(s.classBand) + "] " + esc(s.title_bn) + "</option>";
    }).join("");
    if (list.length) { $("scenarioSel").value = list[0].id; setScenario(list[0].id); }
  }
  function setScenario(id) {
    current = banks.bhuler.filter(function (s) { return s.id === id; })[0] || null;
    if (!current) return;
    $("problemText").textContent = current.problem_bn;
    buildQuiz();
  }
  $("scenarioSel").onchange = function () { setScenario(this.value); };
  function checkStepsFrom(text) {
    if (!current) return;
    userSay("অঙ্ক: " + current.problem_bn + "\nআমার ধাপ:\n" + text);
    var r = T.checkSteps(current, text.split("\n"));
    var tag = "🔍 ভুলের ল্যাব · যাচাই করা";
    if (r.status === "empty") botSay(tag, "আগে তোমার ধাপগুলো লেখো — এক লাইনে এক ধাপ।");
    else if (r.status === "correct")
      botSay(tag, "🎉 সব ধাপ ঠিক! উত্তর: " + current.finalAnswer + "। নিজে পেরেছ — এটাই আসল শেখা।");
    else if (r.status === "incomplete")
      botSay(tag, "এখন পর্যন্ত " + r.doneSteps + "টি ধাপ ঠিক (" + r.totalSteps +
        "টির মধ্যে)। পরের ধাপটা নিজে চেষ্টা করো, আটকালে Hint নাও।");
    else if (r.status === "mistake")
      botSay(tag, "❌ " + (r.stepIndex + 1) + " নম্বর ধাপে ভুল: " + r.studentStep +
        "\n\nকেন ভুল: " + r.mistake.why_bn + "\n💡 Hint: " + r.mistake.hint_bn +
        "\n\nধাপটা ঠিক করে আবার পাঠাও।");
    else if (r.status === "skipped")
      botSay(tag, "তুমি একটা ধাপ বাদ দিয়ে এগিয়ে গেছ (" + (r.stepIndex + 1) +
        " নম্বর ধাপে)। পরীক্ষায় ধাপ বাদ দিলে নম্বর কাটে — মাঝের ধাপটা লেখো।");
    else if (r.status === "extra")
      botSay(tag, "সমাধান শেষ হওয়ার পরেও একটা ধাপ লিখেছ: " + r.studentStep + "। ওটা দরকার নেই।");
    else
      botSay(tag, "❌ " + (r.stepIndex + 1) + " নম্বর ধাপটা মিলছে না: " + r.studentStep +
        "\nএই ভুলটা আমার চেনা তালিকায় নেই, তাই কারণ বানিয়ে বলব না। Hint নিয়ে আবার চেষ্টা করো, বা পুরো সমাধান দেখে মিলিয়ে নাও।");
  }
  $("hintBtn").onclick = function () {
    if (!current) return;
    var m = current.mistakes && current.mistakes[0];
    botSay("💡 Hint · ভুলের ল্যাব", (m ? m.hint_bn : "ধাপে ধাপে এগোও।") +
      "\nপরের ধাপের শুরুটা এমন হবে: " + String(current.correctSteps[0]).slice(0, 18) + "…");
  };
  $("solutionBtn").onclick = function () {
    if (!current) return;
    var steps = current.correctSteps.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n");
    botSay("🔍 পুরো সমাধান · যাচাই করা",
      current.problem_bn + "\n" + steps + "\nউত্তর: " + current.finalAnswer +
      "\nএবার না দেখে নিজে আবার করো — তাহলেই শেখা হবে।");
  };
  function buildQuiz() {
    if (!current || !current.mistakes || !current.mistakes.length) { $("quizSteps").innerHTML = ""; return; }
    quizMistake = current.mistakes[0];
    var steps = current.correctSteps.slice();
    var pos = Math.max(0, steps.length - 1);
    steps.splice(pos, 0, quizMistake.wrongStep);
    quizAnswer = pos;
    $("quizSteps").innerHTML = steps.map(function (s, i) {
      return '<button type="button" class="btn quizstep" data-i="' + i + '">ধাপ ' + (i + 1) + ": " + esc(s) + "</button>";
    }).join("");
    $("quizSteps").querySelectorAll(".quizstep").forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i;
        if (i === quizAnswer)
          botSay("🎯 Quiz · ঠিক ধরেছ", "ঠিক ধরেছ! এই ধাপটাই ভুল।\nকেন: " +
            quizMistake.why_bn + "\n💡 Hint: " + quizMistake.hint_bn);
        else
          botSay("🎯 Quiz", "না, এই ধাপটা ঠিক আছে। আবার ভাবো — কোন ধাপে নিয়ম ভাঙল?");
      };
    });
  }
  function showQuiz() { $("quizBox").style.display = ""; buildQuiz(); scrollDown(); }
  $("modeQuiz").onclick = showQuiz;
  $("modeSolve").onclick = function () {
    $("quizBox").style.display = "none"; input.focus(); scrollDown();
  };

  /* ---------- Ghorer Lab ---------- */
  function renderGhorer(q) {
    var items = q ? T.searchBank(banks.ghorer, q, 60).map(function (r) { return r.item; }) : banks.ghorer;
    $("ghorerEmpty").style.display = items.length ? "none" : "";
    $("ghorerGrid").innerHTML = items.map(function (g, i) {
      return '<button type="button" class="gcard" data-i="' + i + '"><span class="badge">' +
        esc(g.classBand) + '</span> <span class="badge">' + esc(g.concept) +
        '</span><div class="q">' + esc(g.question_bn) + '</div><div class="a">' + esc(g.answer_bn) +
        (g.experiment_bn ? '<div class="exp">🧪 <strong>ঘরে পরীক্ষা:</strong> ' + esc(g.experiment_bn) + "</div>" : "") +
        "</div></button>";
    }).join("");
    $("ghorerGrid").querySelectorAll(".gcard").forEach(function (c) {
      c.onclick = function () {
        c.classList.toggle("open");
        if (c.classList.contains("open")) {
          var g = items[+c.dataset.i];
          botSay("🏠 ঘরের ল্যাব · যাচাই করা",
            g.question_bn + "\n" + g.answer_bn +
            (g.experiment_bn ? "\n🧪 ঘরে পরীক্ষা: " + g.experiment_bn : ""));
        }
      };
    });
  }
  $("ghorerSearch").addEventListener("input", function () { renderGhorer(this.value.trim()); });
  function ghorerAsk(q) {
    setMode("ghorer", true);
    userSay(q);
    $("ghorerSearch").value = q;
    renderGhorer(q);
    var hits = T.searchBank(banks.ghorer, q, 1);
    if (hits.length) {
      var g = hits[0].item;
      botSay("🏠 ঘরের ল্যাব · যাচাই করা",
        g.question_bn + "\n" + g.answer_bn +
        (g.experiment_bn ? "\n🧪 ঘরে পরীক্ষা: " + g.experiment_bn : ""));
    } else {
      botSay("🏠 ঘরের ল্যাব", "এই খোঁজে ঘরের ল্যাবে কিছু পেলাম না। অন্য শব্দে খুঁজে দেখো — যেমন নৌকা, বৃষ্টি, fan।");
    }
    scrollDown();
  }

  /* ---------- Ask (verified + rule math) ---------- */
  function askVerified(q) {
    userSay(q);
    var el = addBot("💬 Vorniq · যাচাই করা তালিকা");
    setTimeout(function () {
      var r = T.ask(q, banks), text, tag;
      if (r.source === "math") {
        tag = "🧮 নিয়ম দিয়ে হিসাব · exact";
        text = r.math.steps_bn.join("\n");
      } else if (r.source === "verified") {
        var it = r.hits[0].item;
        tag = "✓ যাচাই করা তালিকা থেকে";
        var title = it.question_bn || it.title_bn || "", ans = it.answer_bn || "";
        if (!ans && it.correctSteps)
          ans = "এটা ভুলের ল্যাবের অঙ্ক: " + it.problem_bn +
            " — ভুলের ল্যাবে গিয়ে ধাপ মেলাও। উত্তর: " + it.finalAnswer;
        text = title + "\n" + ans + (it.experiment_bn ? "\n🧪 " + it.experiment_bn : "");
      } else {
        tag = "🤔 সৎ উত্তর";
        text = r.message_bn;
      }
      var tagEl = el.parentNode.querySelector(".bot-tag");
      if (tagEl) tagEl.textContent = tag;
      el.textContent = text;
      addCopy(el); scrollDown();
      record("bot", text, tag);
    }, 320);
  }

  /* ---------- Model Lab (experimental ONNX, lazy) ---------- */
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error("script load failed")); };
      document.head.appendChild(s);
    });
  }
  function fetchWithProgress(url, label) {
    return fetch(url).then(function (resp) {
      if (!resp.ok) throw new Error(label + " download failed: " + resp.status);
      var total = Number(resp.headers.get("content-length")) || 0;
      var reader = resp.body.getReader(), chunks = [], got = 0;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            var buf = new Uint8Array(got), off = 0;
            chunks.forEach(function (c) { buf.set(c, off); off += c.length; });
            return buf;
          }
          chunks.push(r.value); got += r.value.length;
          if (total) setStatus("Downloading " + label + "… " + Math.round(got / total * 100) +
            "% (" + (got / 1048576).toFixed(1) + " / " + (total / 1048576).toFixed(1) + " MB)");
          return pump();
        });
      }
      return pump();
    });
  }
  var CDN = "https://cdn.jsdelivr.net/gh/moinul-dev/moinullm@39b9571745fcba3f8e3f0565c4274200b0f7d8d1/demo/";
  function ensureModel() {
    if (session) return Promise.resolve();
    if (loading) return loading;
    var local = ["localhost", "127.0.0.1"].indexOf(location.hostname) !== -1;
    setDot("busy", "Model লোড হচ্ছে…");
    setStatus("Engine download হচ্ছে… (প্রথমবারই, ~26MB)");
    loading = loadScript(CDN + "tokenizer.js")
      .then(function () {
        return loadScript(local ? "demo/ort/ort.wasm.min.js"
          : "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.js");
      })
      .then(function () {
        ort.env.wasm.wasmPaths = local ? new URL("demo/ort/", location.href).href
          : "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
        ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 1);
        return fetchWithProgress(CDN + "tokenizer.json", "tokenizer");
      })
      .then(function (tokBuf) {
        tok = new VorniqTokenizer(JSON.parse(new TextDecoder().decode(tokBuf)));
        return fetchWithProgress(CDN + "vorniq.onnx", "Vorniq model");
      })
      .then(function (modelBuf) {
        setStatus("Model চালু হচ্ছে…");
        return ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] })
          .catch(function () {
            ort.env.wasm.numThreads = 1;
            return ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] });
          });
      })
      .then(function (s) {
        session = s;
        setDot("ready", "Model ready — ফোনেই চলছে");
        setStatus("Model ready ✓ উত্তর এখন তোমার ফোনেই তৈরি হচ্ছে।");
      })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }
  function promptFor(q) {
    if (/[ঀ-৿]/.test(q)) return "প্রশ্ন: " + q + "\nউত্তর:";
    if (/\b(ki|keno|kothay|kobe|kivabe|kemon|jatiyo|bangladesh er|boloto|bolo|ache|hobe|korbo|amar|tomar|tumi|ami)\b/i.test(q))
      return "Proshno: " + q + "\nUttor:";
    return "Question: " + q + "\nAnswer:";
  }
  function greedyNext(logits) {
    var best = 0;
    for (var i = 1; i < logits.length; i++) if (logits[i] > logits[best]) best = i;
    return best;
  }
  function generate(q, bodyEl) {
    var promptIds = tok.encode(promptFor(q));
    var out = promptIds.slice(), maxNew = 48, step = 0;
    function next() {
      if (step >= maxNew) return Promise.resolve();
      step++;
      var ctx = out.slice(-256);
      var tensor = new ort.Tensor("int64", BigInt64Array.from(ctx.map(BigInt)), [1, ctx.length]);
      return session.run({ idx: tensor }).then(function (res) {
        var logits = res.logits.data;
        var last = logits.subarray((ctx.length - 1) * 12000, ctx.length * 12000);
        var nxt = greedyNext(last);
        if (nxt === 2) return;
        out.push(nxt);
        var text = tok.decode(out.slice(promptIds.length));
        var cut = text.search(/\n(প্রশ্ন|Proshno|Question):/);
        if (cut >= 0) { bodyEl.textContent = text.slice(0, cut).trim(); scrollDown(); return; }
        bodyEl.textContent = text.trim() || "…";
        scrollDown();
        return next();
      });
    }
    return next();
  }
  function askModel(q) {
    if (busy) return;
    userSay(q);
    var math = T.solveMath(q.replace(/\s*=\s*\??\s*$/, ""));
    if (math && math.kind !== "error") {
      botSay("🧮 নিয়ম দিয়ে হিসাব · exact", math.steps_bn.join("\n"));
      return;
    }
    busy = true; sendBtn.disabled = true;
    var tag = "🧪 Model Lab · পরীক্ষামূলক (13.58M) — উত্তর ভুল হতে পারে";
    var body = addBot(tag, false, true);
    var t0 = performance.now();
    ensureModel()
      .then(function () {
        setDot("busy", "উত্তর তৈরি হচ্ছে…");
        return generate(q, body);
      })
      .then(function () {
        if (!body.textContent.trim() || body.textContent.trim() === "…")
          body.textContent = "…";
        addCopy(body);
        record("bot", body.textContent, tag);
        setDot("ready", "Model ready — ফোনেই চলছে");
        setStatus("উত্তর তৈরি হলো " + ((performance.now() - t0) / 1000).toFixed(1) +
          " সেকেন্ডে, পুরোপুরি তোমার ফোনে।");
      })
      .catch(function (e) {
        body.textContent = "দুঃখিত, model চালু হলো না: " + (e && e.message || e) +
          " — internet দেখে আবার চেষ্টা করো।";
        addCopy(body);
        setDot("", "Model লোড হয়নি");
        setStatus("");
      })
      .then(function () { busy = false; sendBtn.disabled = false; scrollDown(); });
  }

  /* ---------- composer ---------- */
  function autoGrow() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 150) + "px";
  }
  input.addEventListener("input", autoGrow);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && mode !== "bhuler") {
      e.preventDefault();
      $("composer").requestSubmit();
    }
  });
  $("composer").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = ""; autoGrow();
    if (mode === "bhuler") checkStepsFrom(text);
    else if (mode === "ghorer") ghorerAsk(text);
    else if (mode === "model") askModel(text);
    else askVerified(text);
  });

  /* ---------- init ---------- */
  setMode(mode, true);
  renderRecents();
  net();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
