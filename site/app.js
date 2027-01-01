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

  /* ---------- language: English default, বাংলা toggle (persisted) ---------- */
  var STRINGS = {
    en: {
      brandTag: "Offline Bangla tutor · Class 6–10", newSession: "New session",
      learnModes: "Ways to learn",
      modeBhuler: "Mistake Lab", modeBhulerSub: "Bhuler Lab — finds your first wrong step",
      modeGhorer: "Home Lab", modeGhorerSub: "Ghorer Lab — science from everyday life",
      modeAsk: "Ask", modeAskSub: "Verified answers · rule-based math",
      modeModel: "Model Lab", modeModelSub: "The real tiny model · experimental",
      recentSessions: "Recent sessions", infoStatus: "Status", infoRuns: "Runs",
      infoRunsVal: "offline · on cheap phones",
      infoNote: "Tutor answers come from a <b>verified bank</b> and rule-based math — the model never invents answers. No user or revenue claims.",
      builtBy: "Built by", homepage: "← Homepage", menuOpen: "Open menu",
      mainSite: "Main site", themeSwitch: "Switch light / dark",
      themeLight: "Light", themeDark: "Dark", animOn: "Animations: On", animOff: "Animations: Off",
      greeting: "Assalamu alaikum! I am <span class=\"grad\">Vorniq</span>",
      greetingSub: "Do not memorise answers — <strong>learn where the mistake is.</strong> Mistake Lab finds the first wrong step in your maths, Home Lab explains science through everyday life. Every answer comes from a verified bank, and after the first load it works without internet.",
      badgeVerified: "✓ Verified answers", badgeOffline: "✓ Works offline",
      badgeHint: "✓ Hint first, solution later",
      countLoading: "Loading content…", contentFail: "Content did not load — open once with internet",
      bhulerTitle: "🔍 Mistake Lab — Bhuler Lab",
      bhulerIntro: "Pick a problem, then type your own steps in the box below — one step per line — and press ↑. Vorniq will show which step first went wrong, and why.",
      pickProblem: "Pick a problem", solveBtn: "✍️ Solve it and check my steps",
      quizBtn: "🎯 Find the wrong step (quiz)", hintBtn: "💡 Give me a hint",
      solutionBtn: "Show the full solution",
      quizQ: "One of these steps is wrong. Which one?",
      ghorerTitle: "🏠 Home Lab — Ghorer Lab",
      ghorerIntro: "Rickshaws, boats, monsoon rain, load-shedding — science through everyday life. Tap a card for the explanation and a safe experiment to try at home. You can also search in the box below.",
      ghorerSearchPh: "Search: boat / নৌকা / nouka / fan…", ghorerSearchAria: "Search Home Lab",
      ghorerEmpty: "Nothing found for that search. Try another word.",
      modelNotice: "🧪 <strong>Model Lab — experimental:</strong> this is Moinul's own tiny Bangla model built from scratch, <strong>13.58M parameters</strong>, scoring <strong>70/168</strong> on held-out questions — a proof-of-concept only. Its answers are not verified and can be wrong. The first question downloads about <strong>26MB</strong> (Wi-Fi is best), then it runs on your phone. The real tutor is Mistake Lab + Home Lab.",
      composerAria: "Write to Vorniq", sendAria: "Send",
      honestNote: "<b>Honest note:</b> Tutor answers come from a verified bank and rule-based math; outside that bank Vorniq will not invent an answer. Model Lab is experimental (13.58M, 70/168). Sessions stay in this browser only.",
      dotLoading: "Loading", dotReady: "Offline-ready — verified content loaded",
      dotContentFail: "Content did not load", offlineStatus: "● offline — Vorniq still works ✓",
      noRecents: "No sessions yet. Ask something and it will be saved here, in this browser only.",
      deleteSession: "Delete session", copy: "📋 Copy", copied: "✓ Copied",
      topBhulerSub: "finds your first wrong step", topGhorerSub: "science from everyday life",
      topAskSub: "verified answers · rule-based math", topModelSub: "13.58M · experimental · 70/168",
      phBhuler: "Type your steps, one per line…",
      phGhorer: "Search: boat / নৌকা / nouka / fan…",
      phAsk: "Ask a question…",
      phModel: "Message the Vorniq model…",
      topicAll: "All", topicFractions: "Fractions", topicPercentage: "Percentage",
      topicAlgebra: "Algebra", topicGeometry: "Geometry", topicRatio: "Ratio",
      topicIntegers: "Integers", topicArithmetic: "Arithmetic",
      tagBhuler: "🔍 Mistake Lab · Verified", tagHint: "💡 Hint · Mistake Lab",
      tagSolution: "🔍 Full solution · Verified", tagQuiz: "🎯 Quiz", tagQuizRight: "🎯 Quiz · You found it",
      tagGhorer: "🏠 Home Lab · Verified", tagGhorerPlain: "🏠 Home Lab",
      tagAskBank: "💬 Vorniq · Verified bank", tagMath: "🧮 Rule-based math · exact",
      tagVerified: "✓ From the verified bank", tagHonest: "🤔 Honest answer",
      tagModel: "🧪 Model Lab · Experimental (13.58M) — answers can be wrong",
      experiment: "Try at home:", stepWord: "Step",
      refusal: "That is not in my verified bank yet. I will not invent an answer — not knowing is better than learning something wrong. Check your textbook chapter, or ask your teacher.",
      divZero: "You cannot divide by zero."
    },
    bn: {
      brandTag: "অফলাইন বাংলা শিক্ষক · ক্লাস ৬–১০", newSession: "নতুন session",
      learnModes: "শেখার ধরন",
      modeBhuler: "ভুলের ল্যাব", modeBhulerSub: "অঙ্কের প্রথম ভুল ধাপ ধরিয়ে দেয়",
      modeGhorer: "ঘরের ল্যাব", modeGhorerSub: "প্রতিদিনের জীবন দিয়ে বিজ্ঞান",
      modeAsk: "জিজ্ঞেস করো", modeAskSub: "যাচাই করা উত্তর · নিয়মে হিসাব",
      modeModel: "Model Lab", modeModelSub: "আসল ছোট model · পরীক্ষামূলক",
      recentSessions: "আগের session", infoStatus: "অবস্থা", infoRuns: "চলে",
      infoRunsVal: "offline · সস্তা ফোনে",
      infoNote: "Tutor-এর উত্তর আসে <b>যাচাই করা তালিকা</b> আর নিয়ম-ভিত্তিক গণিত থেকে — model মনগড়া উত্তর বানায় না। কোনো user/revenue-র দাবি নেই।",
      builtBy: "Built by", homepage: "← Homepage", menuOpen: "Menu খোলো",
      mainSite: "Main site", themeSwitch: "Light / dark বদলাও",
      themeLight: "Light", themeDark: "Dark", animOn: "Animations: On", animOff: "Animations: Off",
      greeting: "আসসালামু আলাইকুম! আমি <span class=\"grad\">Vorniq</span>",
      greetingSub: "উত্তর মুখস্থ নয় — <strong>ভুলটা কোথায়, সেটাই শেখো।</strong> ভুলের ল্যাব অঙ্কের প্রথম ভুল ধাপ ধরিয়ে দেয়, ঘরের ল্যাব প্রতিদিনের জীবন দিয়ে বিজ্ঞান বোঝায়। সব উত্তর যাচাই করা তালিকা থেকে, একবার খুললেই internet ছাড়া চলবে।",
      badgeVerified: "✓ যাচাই করা উত্তর", badgeOffline: "✓ Offline চলে",
      badgeHint: "✓ আগে hint, পরে সমাধান",
      countLoading: "content লোড হচ্ছে…", contentFail: "content লোড হয়নি — internet দিয়ে একবার খোলো",
      bhulerTitle: "🔍 ভুলের ল্যাব — Bhuler Lab",
      bhulerIntro: "একটা অঙ্ক বেছে নাও, তারপর নিচের বাক্সে নিজের ধাপগুলো এক লাইনে একটা করে লিখে ↑ চাপো। Vorniq বলবে কোন ধাপে প্রথম ভুল হলো আর কেন।",
      pickProblem: "অঙ্ক বেছে নাও", solveBtn: "✍️ নিজে করে ধাপ মেলাও",
      quizBtn: "🎯 ভুল ধাপ খুঁজো (quiz)", hintBtn: "💡 Hint দাও",
      solutionBtn: "পুরো সমাধান দেখাও",
      quizQ: "নিচের ধাপগুলোর একটায় ভুল আছে। কোনটা?",
      ghorerTitle: "🏠 ঘরের ল্যাব — Ghorer Lab",
      ghorerIntro: "রিকশা, নৌকা, বর্ষা, load-shedding — প্রতিদিনের জীবন দিয়েই বিজ্ঞান। কার্ডে চাপ দিলে ব্যাখ্যা আর ঘরে করার পরীক্ষা দেখবে। নিচের বাক্সে লিখেও খুঁজতে পারো।",
      ghorerSearchPh: "খুঁজো: নৌকা / nouka / বৃষ্টি / fan…", ghorerSearchAria: "ঘরের ল্যাব খুঁজো",
      ghorerEmpty: "এই খোঁজে কিছু পেলাম না। অন্য শব্দে খুঁজে দেখো।",
      modelNotice: "🧪 <strong>Model Lab — পরীক্ষামূলক:</strong> এটা Moinul-এর নিজের হাতে শূন্য থেকে বানানো <strong>13.58M parameter</strong> ছোট Bangla model, held-out পরীক্ষায় <strong>70/168</strong> — proof-of-concept মাত্র, এর উত্তর যাচাই করা নয়, ভুল হতে পারে। প্রথম প্রশ্নে প্রায় <strong>26MB</strong> download হবে (Wi-Fi ভালো), তারপর ফোনেই চলবে। আসল শিক্ষক হলো ভুলের ল্যাব + ঘরের ল্যাব।",
      composerAria: "Vorniq-কে লেখো", sendAria: "পাঠাও",
      honestNote: "<b>সৎ নোট:</b> Tutor-এর উত্তর যাচাই করা তালিকা ও নিয়ম-ভিত্তিক গণিত থেকে আসে; তালিকার বাইরে Vorniq উত্তর বানাবে না। Model Lab পরীক্ষামূলক (13.58M, 70/168)। Session শুধু এই browser-এই থাকে।",
      dotLoading: "লোড হচ্ছে", dotReady: "Offline-ready — যাচাই করা content লোড হয়েছে",
      dotContentFail: "Content লোড হয়নি", offlineStatus: "● offline — তবু Vorniq চলছে ✓",
      noRecents: "এখনো কোনো session নেই। প্রশ্ন করলেই এখানে জমা হবে, এই browser-এই।",
      deleteSession: "Session মুছো", copy: "📋 Copy", copied: "✓ Copied",
      topBhulerSub: "প্রথম ভুল ধাপ ধরিয়ে দেয়", topGhorerSub: "প্রতিদিনের জীবন দিয়ে বিজ্ঞান",
      topAskSub: "যাচাই করা উত্তর · নিয়মে হিসাব", topModelSub: "13.58M · পরীক্ষামূলক · 70/168",
      phBhuler: "ধাপ লেখো — এক লাইনে একটা…",
      phGhorer: "খুঁজো: নৌকা / nouka / বৃষ্টি / fan…",
      phAsk: "প্রশ্ন লেখো (বাংলা / Banglish / English)…",
      phModel: "Message Vorniq model…",
      topicAll: "সব", topicFractions: "ভগ্নাংশ", topicPercentage: "শতকরা",
      topicAlgebra: "বীজগণিত", topicGeometry: "জ্যামিতি", topicRatio: "অনুপাত",
      topicIntegers: "পূর্ণসংখ্যা", topicArithmetic: "পাটিগণিত",
      tagBhuler: "🔍 ভুলের ল্যাব · যাচাই করা", tagHint: "💡 Hint · ভুলের ল্যাব",
      tagSolution: "🔍 পুরো সমাধান · যাচাই করা", tagQuiz: "🎯 Quiz", tagQuizRight: "🎯 Quiz · ঠিক ধরেছ",
      tagGhorer: "🏠 ঘরের ল্যাব · যাচাই করা", tagGhorerPlain: "🏠 ঘরের ল্যাব",
      tagAskBank: "💬 Vorniq · যাচাই করা তালিকা", tagMath: "🧮 নিয়ম দিয়ে হিসাব · exact",
      tagVerified: "✓ যাচাই করা তালিকা থেকে", tagHonest: "🤔 সৎ উত্তর",
      tagModel: "🧪 Model Lab · পরীক্ষামূলক (13.58M) — উত্তর ভুল হতে পারে",
      experiment: "ঘরে পরীক্ষা:", stepWord: "ধাপ",
      refusal: "এটা এখনো আমার যাচাই করা তালিকায় নেই। আমি মনগড়া উত্তর দেব না — ভুল শেখার চেয়ে না জানা ভালো। বইয়ের অধ্যায়টা দেখো, বা শিক্ষককে জিজ্ঞেস করো।",
      divZero: "শূন্য দিয়ে ভাগ করা যায় না।"
    }
  };
  var lang = "en";
  try { if (localStorage.getItem("vorniq-lang") === "bn") lang = "bn"; } catch (e) {}
  function t(k) { return (STRINGS[lang] && STRINGS[lang][k]) || STRINGS.en[k] || k; }
  var banksLoaded = false;
  function applyLang(next) {
    if (next === "en" || next === "bn") lang = next;
    document.documentElement.lang = lang;
    try { localStorage.setItem("vorniq-lang", lang); } catch (e) {}
    $("langEn").classList.toggle("active", lang === "en");
    $("langBn").classList.toggle("active", lang === "bn");
    $("langEn").setAttribute("aria-pressed", lang === "en" ? "true" : "false");
    $("langBn").setAttribute("aria-pressed", lang === "bn" ? "true" : "false");
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
    document.querySelectorAll(".copy-btn").forEach(function (b) { b.textContent = t("copy"); });
    applyTheme(); applyAnim();
    setMode(mode, true);
    renderRecents();
    if (banksLoaded) { updateCountBadge(); initBhuler(); renderGhorer($("ghorerSearch").value.trim()); }
    else $("countBadge").textContent = t("countLoading");
    net();
  }
  $("langEn").onclick = function () { applyLang("en"); };
  $("langBn").onclick = function () { applyLang("bn"); };
  function updateCountBadge() {
    $("countBadge").textContent = lang === "bn"
      ? "✓ " + banks.bhuler.length + "টি ভুলের অঙ্ক · " + banks.ghorer.length +
        "টি ঘরের ল্যাব · " + banks.concepts.length + "টি ধারণা"
      : "✓ " + banks.bhuler.length + " mistake problems · " + banks.ghorer.length +
        " Home Lab topics · " + banks.concepts.length + " concepts";
  }

  /* ---------- theme + animations ---------- */
  var theme = document.documentElement.dataset.theme || "light";
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    $("themeBtn").innerHTML = theme === "dark" ? "☀️ <span class=\"lbl\">" + t("themeLight") + "</span>" : "🌙 <span class=\"lbl\">" + t("themeDark") + "</span>";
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
    $("animBtn").textContent = anim ? t("animOn") : t("animOff");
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
            title: String(firstText || t("newSession")).slice(0, 60), mode: mode, msgs: [], updated: Date.now() };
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
      d.textContent = t("noRecents");
      box.appendChild(d); return;
    }
    sessions.forEach(function (s) {
      var row = document.createElement("div");
      row.className = "recent" + (s.id === activeId ? " active" : "");
      var tBtn = document.createElement("button");
      tBtn.className = "t"; tBtn.type = "button"; tBtn.textContent = s.title || "Session"; tBtn.title = s.title || "";
      tBtn.onclick = function () { openSession(s.id); };
      var del = document.createElement("button");
      del.className = "del"; del.type = "button"; del.textContent = "🗑";
      del.title = t("deleteSession"); del.setAttribute("aria-label", t("deleteSession"));
      del.onclick = function () { deleteSession(s.id); };
      row.appendChild(tBtn); row.appendChild(del); box.appendChild(row);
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
      var tagEl2 = document.createElement("div");
      tagEl2.className = "bot-tag" + (warn ? " warn" : ""); tagEl2.textContent = tag;
      body.appendChild(tagEl2);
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
    btn.type = "button"; btn.className = "copy-btn"; btn.textContent = t("copy");
    btn.onclick = function () {
      var txt = textEl.textContent;
      function done() { btn.textContent = t("copied"); setTimeout(function () { btn.textContent = t("copy"); }, 1600); }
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
  function mathText(steps) {
    var txt = steps.join("\n").replace("শূন্য দিয়ে ভাগ করা যায় না।", t("divZero"));
    if (lang === "en")
      txt = txt.replace(/([\d.]+) এর ([\d.]+)% মানে ([\d.]+) × ([\d.]+)\/100/,
        "$2% of $1 = $3 × $4/100");
    return txt;
  }
  function userSay(text) {
    ensureSession(text);
    addUser(text);
    record("user", text);
  }

  /* ---------- modes ---------- */
  function modeInfo(m) {
    return {
      bhuler: { name: "🔍 " + t("modeBhuler"), sub: t("topBhulerSub"), placeholder: t("phBhuler") },
      ghorer: { name: "🏠 " + t("modeGhorer"), sub: t("topGhorerSub"), placeholder: t("phGhorer") },
      ask: { name: "💬 " + t("modeAsk"), sub: t("topAskSub"), placeholder: t("phAsk") },
      model: { name: "🧪 " + t("modeModel"), sub: t("topModelSub"), placeholder: t("phModel") }
    }[m];
  }
  var SUGGESTIONS = {
    bhuler: [
      { k: { en: "Fractions", bn: "ভগ্নাংশ" }, q: { en: "Start with a fractions problem", bn: "ভগ্নাংশের অঙ্ক দিয়ে শুরু করি" }, act: function () { topic = "fractions"; initBhuler(); } },
      { k: { en: "Percentage", bn: "শতকরা" }, q: { en: "Show me a percentage problem", bn: "শতকরার অঙ্ক দেখাও" }, act: function () { topic = "percentage"; initBhuler(); } },
      { k: { en: "Quiz", bn: "Quiz" }, q: { en: "🎯 Play the find-the-wrong-step quiz", bn: "🎯 ভুল ধাপ খুঁজো quiz খেলি" }, act: function () { showQuiz(); } },
      { k: { en: "Home Lab", bn: "ঘরের ল্যাব" }, q: { en: "🏠 Learn science in Home Lab", bn: "🏠 ঘরের ল্যাবে বিজ্ঞান শিখি" }, act: function () { setMode("ghorer"); } }
    ],
    ghorer: [
      { k: { en: "Boat", bn: "নৌকা" }, q: { en: "Why does a boat float on water?", bn: "নৌকা পানিতে ভাসে কেন?" }, act: function () { ghorerAsk("নৌকা ভাসে কেন", this.q[lang]); } },
      { k: { en: "Monsoon", bn: "বর্ষা" }, q: { en: "Why does it rain?", bn: "বৃষ্টি কেন হয়?" }, act: function () { ghorerAsk("বৃষ্টি কেন হয়", this.q[lang]); } },
      { k: { en: "Load-shedding", bn: "Load-shedding" }, q: { en: "Why does a fan slow down and stop?", bn: "Fan ঘুরতে ঘুরতে থামে কেন?" }, act: function () { ghorerAsk("fan", this.q[lang]); } },
      { k: { en: "Mistake Lab", bn: "ভুলের ল্যাব" }, q: { en: "🔍 I want to find my maths mistake", bn: "🔍 অঙ্কের ভুল ধাপ ধরতে চাই" }, act: function () { setMode("bhuler"); } }
    ],
    ask: [
      { k: { en: "Math", bn: "হিসাব" }, q: { en: "What is 15% of 200?", bn: "200 এর 15% কত?" }, act: function () { askVerified(this.q[lang]); } },
      { k: { en: "Equation", bn: "সমীকরণ" }, q: { en: "2x+6=20", bn: "2x+6=20" }, act: function () { askVerified("2x+6=20"); } },
      { k: { en: "Science", bn: "বিজ্ঞান" }, q: { en: "Why does a boat float?", bn: "নৌকা ভাসে কেন?" }, act: function () { askVerified("নৌকা ভাসে কেন?", this.q[lang]); } },
      { k: { en: "Concept", bn: "ধারণা" }, q: { en: "What does percent mean?", bn: "শতকরা মানে কী?" }, act: function () { askVerified(lang === "en" ? "percentage" : "শতকরা মানে কী?", this.q[lang]); } }
    ],
    model: [
      { k: { en: "Bangla · Science", bn: "Bangla · Science" }, q: { en: "কোষের শক্তিঘর কোনটি?", bn: "কোষের শক্তিঘর কোনটি?" }, act: function () { askModel("কোষের শক্তিঘর কোনটি?"); } },
      { k: { en: "English", bn: "English" }, q: { en: "What is the national flower of Bangladesh?", bn: "What is the national flower of Bangladesh?" }, act: function () { askModel("What is the national flower of Bangladesh?"); } },
      { k: { en: "Banglish", bn: "Banglish" }, q: { en: "bangladesher jatiyo pakhi ki?", bn: "bangladesher jatiyo pakhi ki?" }, act: function () { askModel("bangladesher jatiyo pakhi ki?"); } },
      { k: { en: "Math · code", bn: "Math · code" }, q: { en: "47 + 38 = ?", bn: "47 + 38 = ?" }, act: function () { askModel("47 + 38 = ?"); } }
    ]
  };
  function renderSuggestions() {
    var box = $("suggestions"); box.innerHTML = "";
    (SUGGESTIONS[mode] || []).forEach(function (sg) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "scard";
      b.innerHTML = '<span class="k">' + esc(sg.k[lang]) + "</span>" + esc(sg.q[lang]);
      b.onclick = function () { sg.act(); };
      box.appendChild(b);
    });
  }
  function setMode(next, keepChat) {
    mode = modeInfo(next) ? next : "ask";
    document.querySelectorAll(".mode-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.mode === mode);
    });
    ["bhuler", "ghorer", "model"].forEach(function (m) {
      $("panel-" + m).classList.toggle("active", m === mode);
    });
    $("modeName").textContent = modeInfo(mode).name;
    $("modeSub").textContent = "· " + modeInfo(mode).sub;
    input.placeholder = modeInfo(mode).placeholder;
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
      banksLoaded = true; updateCountBadge();
      setDot("ready", t("dotReady"));
      initBhuler(); renderGhorer("");
    })
    .catch(function () {
      $("countBadge").textContent = t("contentFail");
      setDot("", t("dotContentFail"));
    });
  function net() {
    if (navigator.onLine) setStatus("");
    else setStatus(t("offlineStatus"));
  }
  addEventListener("online", net); addEventListener("offline", net);

  /* ---------- Bhuler Lab ---------- */
  var TOPICS = { all: "topicAll", fractions: "topicFractions", percentage: "topicPercentage",
                 algebra: "topicAlgebra", geometry: "topicGeometry", ratio: "topicRatio",
                 integers: "topicIntegers", arithmetic: "topicArithmetic" };
  function initBhuler() {
    $("topicChips").innerHTML = Object.keys(TOPICS).map(function (k) {
      return '<button type="button" class="chip' + (k === topic ? " active" : "") +
        '" data-topic="' + k + '">' + t(TOPICS[k]) + "</button>";
    }).join("");
    $("topicChips").querySelectorAll(".chip").forEach(function (c) {
      c.onclick = function () { topic = c.dataset.topic; initBhuler(); };
    });
    var list = banks.bhuler.filter(function (s) { return topic === "all" || s.topic === topic; });
    $("scenarioSel").innerHTML = list.map(function (s) {
      return '<option value="' + esc(s.id) + '">[' + esc(s.classBand) + "] " + esc(s.title_bn) + "</option>";
    }).join("");
    if (list.length) {
      var keep = current && list.some(function (x) { return x.id === current.id; }) ? current.id : list[0].id;
      $("scenarioSel").value = keep; setScenario(keep);
    }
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
    userSay((lang === "bn" ? "অঙ্ক: " : "Problem: ") + current.problem_bn + (lang === "bn" ? "\nআমার ধাপ:\n" : "\nMy steps:\n") + text);
    var r = T.checkSteps(current, text.split("\n"));
    var tag = t("tagBhuler");
    if (r.status === "empty") botSay(tag, lang === "bn" ? "আগে তোমার ধাপগুলো লেখো — এক লাইনে এক ধাপ।" : "First type your steps — one step per line.");
    else if (r.status === "correct")
      botSay(tag, lang === "bn" ? "🎉 সব ধাপ ঠিক! উত্তর: " + current.finalAnswer + "। নিজে পেরেছ — এটাই আসল শেখা।" : "🎉 Every step is right! Answer: " + current.finalAnswer + ". You did it yourself — that is real learning.");
    else if (r.status === "incomplete")
      botSay(tag, lang === "bn"
        ? "এখন পর্যন্ত " + r.doneSteps + "টি ধাপ ঠিক (" + r.totalSteps + "টির মধ্যে)। পরের ধাপটা নিজে চেষ্টা করো, আটকালে Hint নাও।"
        : r.doneSteps + " of " + r.totalSteps + " steps are right so far. Try the next step yourself; take a hint if you get stuck.");
    else if (r.status === "mistake")
      botSay(tag, lang === "bn"
        ? "❌ " + (r.stepIndex + 1) + " নম্বর ধাপে ভুল: " + r.studentStep +
          "\n\nকেন ভুল: " + r.mistake.why_bn + "\n💡 Hint: " + r.mistake.hint_bn +
          "\n\nধাপটা ঠিক করে আবার পাঠাও।"
        : "❌ Step " + (r.stepIndex + 1) + " is wrong: " + r.studentStep +
          "\n\nWhy (in Bangla): " + r.mistake.why_bn + "\n💡 Hint: " + r.mistake.hint_bn +
          "\n\nFix that step and send it again.");
    else if (r.status === "skipped")
      botSay(tag, lang === "bn"
        ? "তুমি একটা ধাপ বাদ দিয়ে এগিয়ে গেছ (" + (r.stepIndex + 1) + " নম্বর ধাপে)। পরীক্ষায় ধাপ বাদ দিলে নম্বর কাটে — মাঝের ধাপটা লেখো।"
        : "You skipped a step (at step " + (r.stepIndex + 1) + "). In exams, skipped steps lose marks — write the middle step.");
    else if (r.status === "extra")
      botSay(tag, lang === "bn" ? "সমাধান শেষ হওয়ার পরেও একটা ধাপ লিখেছ: " + r.studentStep + "। ওটা দরকার নেই।" : "You wrote an extra step after the solution ended: " + r.studentStep + ". That one is not needed.");
    else
      botSay(tag, lang === "bn"
        ? "❌ " + (r.stepIndex + 1) + " নম্বর ধাপটা মিলছে না: " + r.studentStep +
          "\nএই ভুলটা আমার চেনা তালিকায় নেই, তাই কারণ বানিয়ে বলব না। Hint নিয়ে আবার চেষ্টা করো, বা পুরো সমাধান দেখে মিলিয়ে নাও।"
        : "❌ Step " + (r.stepIndex + 1) + " does not match: " + r.studentStep +
          "\nThis mistake is not in my known list, so I will not invent a reason. Take a hint and try again, or check the full solution.");
  }
  $("hintBtn").onclick = function () {
    if (!current) return;
    var m = current.mistakes && current.mistakes[0];
    botSay(t("tagHint"), (m ? m.hint_bn : (lang === "bn" ? "ধাপে ধাপে এগোও।" : "Go step by step.")) +
      (lang === "bn" ? "\nপরের ধাপের শুরুটা এমন হবে: " : "\nThe next step starts like this: ") +
      String(current.correctSteps[0]).slice(0, 18) + "…");
  };
  $("solutionBtn").onclick = function () {
    if (!current) return;
    var steps = current.correctSteps.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n");
    botSay(t("tagSolution"),
      current.problem_bn + "\n" + steps +
      (lang === "bn" ? "\nউত্তর: " : "\nAnswer: ") + current.finalAnswer +
      (lang === "bn" ? "\nএবার না দেখে নিজে আবার করো — তাহলেই শেখা হবে।"
                     : "\nNow do it again without looking — that is how it sticks."));
  };
  function buildQuiz() {
    if (!current || !current.mistakes || !current.mistakes.length) { $("quizSteps").innerHTML = ""; return; }
    quizMistake = current.mistakes[0];
    var steps = current.correctSteps.slice();
    var pos = Math.max(0, steps.length - 1);
    steps.splice(pos, 0, quizMistake.wrongStep);
    quizAnswer = pos;
    $("quizSteps").innerHTML = steps.map(function (s, i) {
      return '<button type="button" class="btn quizstep" data-i="' + i + '">' + t("stepWord") + " " + (i + 1) + ": " + esc(s) + "</button>";
    }).join("");
    $("quizSteps").querySelectorAll(".quizstep").forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i;
        if (i === quizAnswer)
          botSay(t("tagQuizRight"), (lang === "bn" ? "ঠিক ধরেছ! এই ধাপটাই ভুল।\nকেন: " : "You found it! This step is wrong.\nWhy (in Bangla): ") +
            quizMistake.why_bn + "\n💡 Hint: " + quizMistake.hint_bn);
        else
          botSay(t("tagQuiz"), lang === "bn" ? "না, এই ধাপটা ঠিক আছে। আবার ভাবো — কোন ধাপে নিয়ম ভাঙল?" : "No, that step is correct. Think again — which step breaks the rule?");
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
        (g.experiment_bn ? '<div class="exp">🧪 <strong>' + t("experiment") + '</strong> ' + esc(g.experiment_bn) + "</div>" : "") +
        "</div></button>";
    }).join("");
    $("ghorerGrid").querySelectorAll(".gcard").forEach(function (c) {
      c.onclick = function () {
        c.classList.toggle("open");
        if (c.classList.contains("open")) {
          var g = items[+c.dataset.i];
          botSay(t("tagGhorer"),
            g.question_bn + "\n" + g.answer_bn +
            (g.experiment_bn ? "\n🧪 " + t("experiment") + " " + g.experiment_bn : ""));
        }
      };
    });
  }
  $("ghorerSearch").addEventListener("input", function () { renderGhorer(this.value.trim()); });
  function ghorerAsk(q, display) {
    setMode("ghorer", true);
    userSay(display || q);
    $("ghorerSearch").value = q;
    renderGhorer(q);
    var hits = T.searchBank(banks.ghorer, q, 1);
    if (hits.length) {
      var g = hits[0].item;
      botSay(t("tagGhorer"),
        g.question_bn + "\n" + g.answer_bn +
        (g.experiment_bn ? "\n🧪 " + t("experiment") + " " + g.experiment_bn : ""));
    } else {
      botSay(t("tagGhorerPlain"), lang === "bn" ? "এই খোঁজে ঘরের ল্যাবে কিছু পেলাম না। অন্য শব্দে খুঁজে দেখো — যেমন নৌকা, বৃষ্টি, fan।" : "Nothing in Home Lab for that search. Try another word — like boat, rain, fan.");
    }
    scrollDown();
  }

  /* ---------- Ask (verified + rule math) ---------- */
  function askVerified(q, display) {
    userSay(display || q);
    var el = addBot(t("tagAskBank"));
    setTimeout(function () {
      var r = T.ask(q, banks), text, tag;
      if (r.source === "math") {
        tag = t("tagMath");
        text = mathText(r.math.steps_bn);
      } else if (r.source === "verified") {
        var it = r.hits[0].item;
        tag = t("tagVerified");
        var title = it.question_bn || it.title_bn || "", ans = it.answer_bn || "";
        if (!ans && it.correctSteps)
          ans = (lang === "bn" ? "এটা ভুলের ল্যাবের অঙ্ক: " : "This is a Mistake Lab problem: ") + it.problem_bn +
            (lang === "bn" ? " — ভুলের ল্যাবে গিয়ে ধাপ মেলাও। উত্তর: " : " — open Mistake Lab and check your steps. Answer: ") + it.finalAnswer;
        text = title + "\n" + ans + (it.experiment_bn ? "\n🧪 " + it.experiment_bn : "");
      } else {
        tag = t("tagHonest");
        text = lang === "bn" ? r.message_bn : t("refusal");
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
    setDot("busy", lang === "bn" ? "Model লোড হচ্ছে…" : "Loading model…");
    setStatus(lang === "bn" ? "Engine download হচ্ছে… (প্রথমবারই, ~26MB)" : "Downloading engine… (first time only, ~26MB)");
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
        setStatus(lang === "bn" ? "Model চালু হচ্ছে…" : "Starting model…");
        return ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] })
          .catch(function () {
            ort.env.wasm.numThreads = 1;
            return ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] });
          });
      })
      .then(function (s) {
        session = s;
        setDot("ready", lang === "bn" ? "Model ready — ফোনেই চলছে" : "Model ready — running on your phone");
        setStatus(lang === "bn" ? "Model ready ✓ উত্তর এখন তোমার ফোনেই তৈরি হচ্ছে।" : "Model ready ✓ Answers are now generated on your phone.");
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
      botSay(t("tagMath"), mathText(math.steps_bn));
      return;
    }
    busy = true; sendBtn.disabled = true;
    var tag = t("tagModel");
    var body = addBot(tag, false, true);
    var t0 = performance.now();
    ensureModel()
      .then(function () {
        setDot("busy", lang === "bn" ? "উত্তর তৈরি হচ্ছে…" : "Generating answer…");
        return generate(q, body);
      })
      .then(function () {
        if (!body.textContent.trim() || body.textContent.trim() === "…")
          body.textContent = "…";
        addCopy(body);
        record("bot", body.textContent, tag);
        setDot("ready", lang === "bn" ? "Model ready — ফোনেই চলছে" : "Model ready — running on your phone");
        setStatus(lang === "bn"
          ? "উত্তর তৈরি হলো " + ((performance.now() - t0) / 1000).toFixed(1) + " সেকেন্ডে, পুরোপুরি তোমার ফোনে।"
          : "Answer generated in " + ((performance.now() - t0) / 1000).toFixed(1) + "s, entirely on your phone.");
      })
      .catch(function (e) {
        body.textContent = (lang === "bn" ? "দুঃখিত, model চালু হলো না: " : "Sorry, the model did not start: ") +
          (e && e.message || e) +
          (lang === "bn" ? " — internet দেখে আবার চেষ্টা করো।" : " — check your internet and try again.");
        addCopy(body);
        setDot("", lang === "bn" ? "Model লোড হয়নি" : "Model did not load");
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
  setDot("", t("dotLoading"));
  applyLang(lang);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
