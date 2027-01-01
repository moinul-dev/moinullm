/* Vorniq app shell — assistant-style UX, original Vorniq identity.
   Modes: Bhuler Lab / Ghorer Lab / Ask (verified+rule) / Model Lab (experimental ONNX).
   Sessions in localStorage. Tutor answers never come from the tiny model. */
(function () {
  "use strict";
  var T = window.VorniqTutor;
  var banks = { bhuler: [], ghorer: [], concepts: [] };
  var MODE_ALIAS = { home: "ghorer", ghorer: "ghorer", mistake: "bhuler", bhuler: "bhuler",
                     ask: "ask", model: "model" };
  var MODE_HASH = { bhuler: "mistake", ghorer: "home", ask: "ask", model: "model" };
  function modeFromUrl() {
    var h = (location.hash || "").replace(/^#/, "").replace(/^mode=/, "").toLowerCase();
    if (MODE_ALIAS[h]) return MODE_ALIAS[h];
    try {
      var q = new URLSearchParams(location.search).get("mode");
      if (q && MODE_ALIAS[q.toLowerCase()]) return MODE_ALIAS[q.toLowerCase()];
    } catch (e) {}
    return null;
  }
  var isModelPage = /model-lab/.test(location.pathname) ||
    document.body.dataset.defaultMode === "model";
  var mode = modeFromUrl() || document.body.dataset.defaultMode || "bhuler";
  var current = null, quizAnswer = -1, quizMistake = null, topic = "all";
  var quizDone = false, quizWrongPicked = {}, quizPos = -1, quizForId = "";
  var hintShownFor = "", solutionShownFor = "";
  var lastProgress = null, ghorerRecorded = {}, preserveQuiz = false;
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
      builtBy: "Built by", homepage: "← Homepage", menuOpen: "Open menu", menuClose: "Close menu",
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
      ghorerSearchPh: "Search: boat / nouka / fan…", ghorerSearchAria: "Search Home Lab",
      ghorerEmpty: "Nothing found for that search. Try another word.",
      modelNotice: "🧪 <strong>Model Lab — experimental:</strong> this is Moinul's own tiny Bangla model built from scratch, <strong>13.58M parameters</strong>, scoring <strong>70/168</strong> on held-out questions — a proof-of-concept only. Its answers are not verified and can be wrong. The first question downloads <strong>~30MB first download</strong> (Wi-Fi is best; internet is needed the first time), then it runs on your phone from the browser cache — that cache is not guaranteed, so it may need to download again. The real tutor is Mistake Lab + Home Lab.",
      composerAria: "Write to Vorniq", sendAria: "Send",
      honestTitle: "Honest note", honestNote: "Tutor answers come from a verified bank and rule-based math; outside that bank Vorniq will not invent an answer. Model Lab is experimental (13.58M, 70/168). Sessions stay in this browser only.",
      dotLoading: "Loading", dotReady: "Offline-ready — verified content loaded",
      dotContentFail: "Content did not load", offlineStatus: "● offline — Vorniq still works ✓",
      noRecents: "No sessions yet. Ask something and it will be saved here, in this browser only.",
      deleteSession: "Delete session", copy: "📋 Copy", copied: "✓ Copied",
      topBhulerSub: "finds your first wrong step", topGhorerSub: "science from everyday life",
      topAskSub: "verified answers · rule-based math", topModelSub: "13.58M · experimental · 70/168",
      phBhuler: "Type your steps, one per line…",
      phGhorer: "Search Home Lab…",
      phAsk: "Ask a question…",
      phModel: "Message the model…",
      topicAll: "All", topicFractions: "Fractions", topicPercentage: "Percentage",
      topicAlgebra: "Algebra", topicGeometry: "Geometry", topicRatio: "Ratio",
      topicIntegers: "Integers", topicArithmetic: "Arithmetic",
      tagBhuler: "🔍 Mistake Lab · Verified", tagHint: "💡 Hint · Mistake Lab",
      tagSolution: "🔍 Full solution · Verified", tagQuiz: "🎯 Quiz", tagQuizRight: "🎯 Quiz · You found it",
      tagGhorer: "🏠 Home Lab · Verified", tagGhorerPlain: "🏠 Home Lab",
      tagAskBank: "💬 Vorniq · Verified bank", tagMath: "🧮 Rule-based math · exact", tagMathApprox: "🧮 Rule-based math · approximate (≈)",
      tagVerified: "✓ From the verified bank", tagHonest: "🤔 Honest answer",
      tagModel: "🧪 Model Lab · Experimental (13.58M) — answers can be wrong",
      experiment: "Try at home:", stepWord: "Step",
      navAria: "Vorniq navigation", infoModel: "Model", infoModelVal: "13.58M parameters",
      infoHeldOut: "Held-out score", infoProof: "proof-of-concept",
      contentRetry: "↻ Retry loading content",
      contentFailMsg: "Content could not load. Check your internet, then tap Retry — after one successful load Vorniq works offline.",
      lessonsBnNote: "Lessons are written in Bangla — tap বাংলা for full text.",
      emptySend: "Write something first…", suggestionsAria: "Suggestions",
      resultCount: "topics found", resultAll: "topics — tap a card",
      modelBusy: "The model is still answering — your text is kept, send it when it finishes.",
      modelFail: "Sorry, the model did not start or the download timed out. Check your internet and send again to retry (~30MB first download, then browser cache).",
      downloading: "Downloading", engineDl: "Downloading engine… (first time only, ~30MB first download)",
      titleDemo: "Vorniq Tutor — Mistake Lab, Home Lab (Ghorer Lab) | Offline Bangla Tutor",
      titleModel: "Vorniq Model Lab — experimental 13.58M Bangla model (unverified)",
      refusal: "That is not in my verified bank yet. I will not invent an answer — not knowing is better than learning something wrong. Check your textbook chapter, or ask your teacher.",
      divZero: "You cannot divide by zero."
    },
    bn: {
      brandTag: "অফলাইন বাংলা শিক্ষক · ক্লাস ৬–১০", newSession: "নতুন সেশন",
      learnModes: "শেখার ধরন",
      modeBhuler: "ভুলের ল্যাব", modeBhulerSub: "অঙ্কের প্রথম ভুল ধাপ ধরিয়ে দেয়",
      modeGhorer: "ঘরের ল্যাব", modeGhorerSub: "প্রতিদিনের জীবন দিয়ে বিজ্ঞান",
      modeAsk: "জিজ্ঞেস করো", modeAskSub: "যাচাই করা উত্তর · নিয়মে হিসাব",
      modeModel: "মডেল ল্যাব", modeModelSub: "আসল ছোট মডেল · পরীক্ষামূলক",
      recentSessions: "আগের সেশন", infoStatus: "অবস্থা", infoRuns: "চলে",
      infoRunsVal: "অফলাইন · সস্তা ফোনে",
      infoNote: "শিক্ষকের উত্তর আসে <b>যাচাই করা তালিকা</b> আর নিয়ম-ভিত্তিক গণিত থেকে — মডেল মনগড়া উত্তর বানায় না। কোনো ব্যবহারকারী বা আয়ের দাবি নেই।",
      builtBy: "তৈরি করেছেন", homepage: "← হোমপেজ", menuOpen: "মেনু খোলো", menuClose: "মেনু বন্ধ করো",
      mainSite: "মূল সাইট", themeSwitch: "হালকা / গাঢ় বদলাও",
      themeLight: "হালকা", themeDark: "গাঢ়", animOn: "অ্যানিমেশন: চালু", animOff: "অ্যানিমেশন: বন্ধ",
      greeting: "আসসালামু আলাইকুম! আমি <span class=\"grad\">Vorniq</span>",
      greetingSub: "উত্তর মুখস্থ নয় — <strong>ভুলটা কোথায়, সেটাই শেখো।</strong> ভুলের ল্যাব অঙ্কের প্রথম ভুল ধাপ ধরিয়ে দেয়, ঘরের ল্যাব প্রতিদিনের জীবন দিয়ে বিজ্ঞান বোঝায়। সব উত্তর যাচাই করা তালিকা থেকে, একবার খুললেই ইন্টারনেট ছাড়া চলবে।",
      badgeVerified: "✓ যাচাই করা উত্তর", badgeOffline: "✓ অফলাইনে চলে",
      badgeHint: "✓ আগে ইঙ্গিত, পরে সমাধান",
      countLoading: "বিষয় লোড হচ্ছে…", contentFail: "বিষয় লোড হয়নি — ইন্টারনেট দিয়ে একবার খোলো",
      bhulerTitle: "🔍 ভুলের ল্যাব — Bhuler Lab",
      bhulerIntro: "একটা অঙ্ক বেছে নাও, তারপর নিচের বাক্সে নিজের ধাপগুলো এক লাইনে একটা করে লিখে ↑ চাপো। Vorniq বলবে কোন ধাপে প্রথম ভুল হলো আর কেন।",
      pickProblem: "অঙ্ক বেছে নাও", solveBtn: "✍️ নিজে করে ধাপ মেলাও",
      quizBtn: "🎯 ভুল ধাপ খুঁজো (কুইজ)", hintBtn: "💡 ইঙ্গিত দাও",
      solutionBtn: "পুরো সমাধান দেখাও",
      quizQ: "নিচের ধাপগুলোর একটায় ভুল আছে। কোনটা?",
      ghorerTitle: "🏠 ঘরের ল্যাব — Ghorer Lab",
      ghorerIntro: "রিকশা, নৌকা, বর্ষা, লোডশেডিং — প্রতিদিনের জীবন দিয়েই বিজ্ঞান। কার্ডে চাপ দিলে ব্যাখ্যা আর ঘরে করার পরীক্ষা দেখবে। নিচের বাক্সে লিখেও খুঁজতে পারো।",
      ghorerSearchPh: "খুঁজো: নৌকা / nouka / বৃষ্টি / ফ্যান…", ghorerSearchAria: "ঘরের ল্যাব খুঁজো",
      ghorerEmpty: "এই খোঁজে কিছু পেলাম না। অন্য শব্দে খুঁজে দেখো।",
      modelNotice: "🧪 <strong>মডেল ল্যাব — পরীক্ষামূলক:</strong> এটা Moinul-এর নিজের হাতে শূন্য থেকে বানানো <strong>13.58M প্যারামিটার</strong> ছোট বাংলা মডেল, আলাদা যাচাই-পরীক্ষায় <strong>70/168</strong> — ধারণা-প্রমাণ মাত্র, এর উত্তর যাচাই করা নয়, ভুল হতে পারে। প্রথম প্রশ্নে <strong>~30MB first download</strong> হবে (Wi-Fi ভালো; প্রথমবার ইন্টারনেট লাগবে), তারপর ব্রাউজারের ক্যাশ থেকে ফোনেই চলবে — ক্যাশ থাকবেই এমন নিশ্চয়তা নেই, আবার ডাউনলোড হতে পারে। আসল শিক্ষক হলো ভুলের ল্যাব + ঘরের ল্যাব।",
      composerAria: "Vorniq-কে লেখো", sendAria: "পাঠাও",
      honestTitle: "সৎ নোট", honestNote: "শিক্ষকের উত্তর যাচাই করা তালিকা ও নিয়ম-ভিত্তিক গণিত থেকে আসে; তালিকার বাইরে Vorniq উত্তর বানাবে না। মডেল ল্যাব পরীক্ষামূলক (13.58M, 70/168)। সেশন শুধু এই ব্রাউজারেই থাকে।",
      dotLoading: "লোড হচ্ছে", dotReady: "অফলাইনে চলার জন্য তৈরি — যাচাই করা বিষয় লোড হয়েছে",
      dotContentFail: "বিষয় লোড হয়নি", offlineStatus: "● অফলাইন — তবু Vorniq চলছে ✓",
      noRecents: "এখনো কোনো সেশন নেই। প্রশ্ন করলেই এখানে জমা হবে, এই ব্রাউজারেই।",
      deleteSession: "সেশন মুছো", copy: "📋 কপি", copied: "✓ কপি হয়েছে",
      topBhulerSub: "প্রথম ভুল ধাপ ধরিয়ে দেয়", topGhorerSub: "প্রতিদিনের জীবন দিয়ে বিজ্ঞান",
      topAskSub: "যাচাই করা উত্তর · নিয়মে হিসাব", topModelSub: "13.58M · পরীক্ষামূলক · 70/168",
      phBhuler: "ধাপ লেখো — এক লাইনে একটা…",
      phGhorer: "ঘরের ল্যাব খুঁজো…",
      phAsk: "প্রশ্ন লেখো…",
      phModel: "মডেলকে লেখো…",
      topicAll: "সব", topicFractions: "ভগ্নাংশ", topicPercentage: "শতকরা",
      topicAlgebra: "বীজগণিত", topicGeometry: "জ্যামিতি", topicRatio: "অনুপাত",
      topicIntegers: "পূর্ণসংখ্যা", topicArithmetic: "পাটিগণিত",
      tagBhuler: "🔍 ভুলের ল্যাব · যাচাই করা", tagHint: "💡 ইঙ্গিত · ভুলের ল্যাব",
      tagSolution: "🔍 পুরো সমাধান · যাচাই করা", tagQuiz: "🎯 কুইজ", tagQuizRight: "🎯 কুইজ · ঠিক ধরেছ",
      tagGhorer: "🏠 ঘরের ল্যাব · যাচাই করা", tagGhorerPlain: "🏠 ঘরের ল্যাব",
      tagAskBank: "💬 Vorniq · যাচাই করা তালিকা", tagMath: "🧮 নিয়ম দিয়ে হিসাব · নির্ভুল", tagMathApprox: "🧮 নিয়ম দিয়ে হিসাব · আনুমানিক (≈)",
      tagVerified: "✓ যাচাই করা তালিকা থেকে", tagHonest: "🤔 সৎ উত্তর",
      tagModel: "🧪 মডেল ল্যাব · পরীক্ষামূলক (13.58M) — উত্তর ভুল হতে পারে",
      experiment: "ঘরে পরীক্ষা:", stepWord: "ধাপ",
      navAria: "Vorniq নেভিগেশন", infoModel: "মডেল", infoModelVal: "13.58M প্যারামিটার",
      infoHeldOut: "যাচাই-পরীক্ষার ফল", infoProof: "ধারণা-প্রমাণ",
      contentRetry: "↻ আবার লোড করো",
      contentFailMsg: "বিষয় লোড হয়নি। ইন্টারনেট দেখে ‘আবার লোড করো’ চাপো — একবার ঠিকমতো লোড হলে Vorniq অফলাইনেও চলবে।",
      lessonsBnNote: "পাঠগুলো বাংলায় লেখা — পুরোটা দেখতে বাংলা চাপো।",
      emptySend: "আগে কিছু লেখো…", suggestionsAria: "পরামর্শ",
      resultCount: "টি বিষয় পাওয়া গেছে", resultAll: "টি বিষয় — কার্ডে চাপ দাও",
      modelBusy: "মডেল এখনো উত্তর দিচ্ছে — তোমার লেখা রাখা আছে, শেষ হলে পাঠাও।",
      modelFail: "দুঃখিত, মডেল চালু হয়নি বা ডাউনলোডে সময় শেষ হয়ে গেছে। ইন্টারনেট দেখে আবার পাঠাও (~30MB first download, তারপর ব্রাউজার ক্যাশ)।",
      downloading: "ডাউনলোড হচ্ছে", engineDl: "ইঞ্জিন ডাউনলোড হচ্ছে… (প্রথমবারই, ~30MB first download)",
      titleDemo: "Vorniq শিক্ষক — ভুলের ল্যাব, ঘরের ল্যাব | অফলাইন বাংলা শিক্ষক",
      titleModel: "Vorniq মডেল ল্যাব — পরীক্ষামূলক 13.58M বাংলা মডেল (যাচাই করা নয়)",
      refusal: "এটা এখনো আমার যাচাই করা তালিকায় নেই। আমি মনগড়া উত্তর দেব না — ভুল শেখার চেয়ে না জানা ভালো। বইয়ের অধ্যায়টা দেখো, বা শিক্ষককে জিজ্ঞেস করো।",
      divZero: "শূন্য দিয়ে ভাগ করা যায় না।"
    }
  };
  var lang = "en";
  try { if (localStorage.getItem("vorniq-lang") === "bn") lang = "bn"; } catch (e) {}
  function t(k) { return (STRINGS[lang] && STRINGS[lang][k]) || STRINGS.en[k] || k; }
  var banksLoaded = false, contentFailed = false;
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
    document.querySelectorAll("[data-tag-key]").forEach(function (el) {
      el.textContent = t(el.dataset.tagKey);
    });
    document.title = t(isModelPage ? "titleModel" : "titleDemo");
    $("suggestionsBar").setAttribute("aria-label", t("suggestionsAria"));
    applyTheme(); applyAnim();
    setMode(mode, true);
    renderRecents();
    if (banksLoaded) {
      updateCountBadge();
      preserveQuiz = true; initBhuler(); preserveQuiz = false;
      renderGhorer($("ghorerSearch").value.trim());
    } else if (contentFailed) showContentFail();
    else $("countBadge").textContent = t("countLoading");
    syncDrawer();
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
  try {
    var storedAnim = localStorage.getItem("vorniq-anim");
    if (storedAnim === "on" || storedAnim === "off") anim = storedAnim === "on";
    else if (matchMedia("(prefers-reduced-motion: reduce)").matches) anim = false;
  } catch (e) {}
  function applyAnim(persist) {
    document.body.classList.toggle("anim-on", anim);
    document.body.classList.toggle("anim-off", !anim);
    [$("animBtn"), $("animBtnSide")].forEach(function (b) {
      if (!b) return;
      b.textContent = anim ? t("animOn") : t("animOff");
      b.setAttribute("aria-pressed", anim ? "true" : "false");
    });
    if (persist) { try { localStorage.setItem("vorniq-anim", anim ? "on" : "off"); } catch (e) {} }
  }
  function toggleAnim() { anim = !anim; applyAnim(true); }
  $("animBtn").onclick = toggleAnim;
  $("animBtnSide").onclick = toggleAnim;
  applyAnim(false);

  /* ---------- sidebar drawer ---------- */
  function drawerOpen() { return document.body.classList.contains("side-open"); }
  function syncDrawer() {
    var mobile = matchMedia("(max-width: 860px)").matches;
    var open = drawerOpen();
    var side = $("sidebar");
    if (mobile && !open) { side.setAttribute("inert", ""); side.setAttribute("aria-hidden", "true"); }
    else { side.removeAttribute("inert"); side.removeAttribute("aria-hidden"); }
    $("menu-btn").setAttribute("aria-expanded", open ? "true" : "false");
    $("menu-btn").setAttribute("aria-label", t(open ? "menuClose" : "menuOpen"));
  }
  function openDrawer() {
    document.body.classList.add("side-open"); syncDrawer();
    var first = $("new-session"); if (first) first.focus();
  }
  function closeDrawer(returnFocus) {
    var was = drawerOpen();
    document.body.classList.remove("side-open"); syncDrawer();
    if (was && returnFocus) $("menu-btn").focus();
  }
  $("menu-btn").onclick = function () { drawerOpen() ? closeDrawer(true) : openDrawer(); };
  $("overlay").onclick = function () { closeDrawer(true); };
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawerOpen()) closeDrawer(true);
  });
  addEventListener("resize", syncDrawer);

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
  function record(role, text, tag, tagKey, sessionId) {
    var s = sessionId ? sessions.filter(function (x) { return x.id === sessionId; })[0]
                      : activeSession();
    if (!s) return;
    s.msgs.push({ role: role, text: text, tag: tag || null, tagKey: tagKey || null });
    s.updated = Date.now();
    if (!sessionId) s.mode = mode;
    sessions.sort(function (a, b) { return b.updated - a.updated; });
    saveSessions(); renderRecents();
  }
  function resetQuiz() {
    quizDone = false; quizWrongPicked = {}; quizAnswer = -1; quizMistake = null;
    hintShownFor = ""; solutionShownFor = ""; lastProgress = null;
    $("quizBox").style.display = "none"; $("quizSteps").innerHTML = "";
  }
  function updateSuggestionsBar() {
    $("suggestionsBar").hidden = !chatEl.children.length;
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
      if (s.id === activeId) tBtn.setAttribute("aria-current", "true");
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
    resetQuiz();
    setMode(s.mode || "ask", true);
    chatEl.innerHTML = "";
    $("empty").style.display = s.msgs.length ? "none" : "";
    s.msgs.forEach(function (m) {
      if (m.role === "user") addUser(m.text, true);
      else { var b = addBot(m.tagKey ? t(m.tagKey) : m.tag, true, false, m.tagKey);
             b.textContent = m.text; addCopy(b); }
    });
    updateSuggestionsBar();
    closeDrawer(true); renderRecents(); scrollDown();
  }
  function deleteSession(id) {
    sessions = sessions.filter(function (s) { return s.id !== id; });
    saveSessions();
    if (activeId === id) { activeId = null; chatEl.innerHTML = ""; $("empty").style.display = "";
      resetQuiz(); updateSuggestionsBar(); }
    renderRecents();
  }
  $("new-session").onclick = function () {
    activeId = null; chatEl.innerHTML = ""; $("empty").style.display = "";
    resetQuiz(); updateSuggestionsBar();
    setStatus(""); closeDrawer(true); renderRecents(); input.focus();
    scrollEl.scrollTop = 0;
  };

  /* ---------- conversation rendering ---------- */
  function scrollDown() { scrollEl.scrollTop = scrollEl.scrollHeight; }
  function setStatus(s) { $("status").textContent = s || ""; }
  function setDot(cls, title) { var d = $("dot"); d.className = cls; d.title = title; }
  function addUser(text, replay) {
    $("empty").style.display = "none"; updateSuggestionsBarSoon();
    var row = document.createElement("div"); row.className = "row-user";
    var b = document.createElement("div"); b.className = "bubble"; b.textContent = text;
    row.appendChild(b); chatEl.appendChild(row);
    if (!replay) scrollDown();
  }
  function updateSuggestionsBarSoon() { setTimeout(updateSuggestionsBar, 0); }
  function resolveTag(tag) {
    if (tag && STRINGS.en[tag]) return { text: t(tag), key: tag };
    return { text: tag, key: null };
  }
  function addBot(tag, replay, warn, tagKey) {
    $("empty").style.display = "none"; updateSuggestionsBarSoon();
    var row = document.createElement("div"); row.className = "row-bot";
    var av = document.createElement("div"); av.className = "avatar";
    var img = document.createElement("img"); img.src = "logo.svg"; img.alt = "Vorniq";
    av.appendChild(img);
    var body = document.createElement("div"); body.className = "bot-body";
    if (tag) {
      var tagEl2 = document.createElement("div");
      tagEl2.className = "bot-tag" + (warn ? " warn" : ""); tagEl2.textContent = tag;
      if (tagKey) tagEl2.dataset.tagKey = tagKey;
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
    ensureSession(text);
    var r = resolveTag(tag);
    var el = addBot(r.text, false, warn, r.key);
    el.textContent = text; addCopy(el); scrollDown();
    record("bot", text, r.text, r.key);
    return el;
  }
  function botSayHtml(tag, html, plainText, warn) {
    ensureSession(plainText);
    var r = resolveTag(tag);
    var el = addBot(r.text, false, warn, r.key);
    el.innerHTML = html; addCopy(el); scrollDown();
    record("bot", plainText, r.text, r.key);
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
      { k: { en: "Quiz", bn: "কুইজ" }, q: { en: "🎯 Play the find-the-wrong-step quiz", bn: "🎯 ভুল ধাপ খুঁজো কুইজ খেলি" }, act: function () { showQuiz(); } },
      { k: { en: "Home Lab", bn: "ঘরের ল্যাব" }, q: { en: "🏠 Learn science in Home Lab", bn: "🏠 ঘরের ল্যাবে বিজ্ঞান শিখি" }, act: function () { setMode("ghorer"); } }
    ],
    ghorer: [
      { k: { en: "Boat", bn: "নৌকা" }, q: { en: "Why does a boat float on water?", bn: "নৌকা পানিতে ভাসে কেন?" }, act: function () { ghorerAsk("নৌকা ভাসে কেন", this.q[lang]); } },
      { k: { en: "Monsoon", bn: "বর্ষা" }, q: { en: "Why does it rain?", bn: "বৃষ্টি কেন হয়?" }, act: function () { ghorerAsk("বৃষ্টি কেন হয়", this.q[lang]); } },
      { k: { en: "Load-shedding", bn: "লোডশেডিং" }, q: { en: "Why does a fan slow down and stop?", bn: "ফ্যান ঘুরতে ঘুরতে থামে কেন?" }, act: function () { ghorerAsk("fan", this.q[lang]); } },
      { k: { en: "Mistake Lab", bn: "ভুলের ল্যাব" }, q: { en: "🔍 I want to find my maths mistake", bn: "🔍 অঙ্কের ভুল ধাপ ধরতে চাই" }, act: function () { setMode("bhuler"); } }
    ],
    ask: [
      { k: { en: "Math", bn: "হিসাব" }, q: { en: "What is 15% of 200?", bn: "200 এর 15% কত?" }, act: function () { askVerified(this.q[lang]); } },
      { k: { en: "Equation", bn: "সমীকরণ" }, q: { en: "2x+6=20", bn: "2x+6=20" }, act: function () { askVerified("2x+6=20"); } },
      { k: { en: "Science", bn: "বিজ্ঞান" }, q: { en: "Why does a boat float?", bn: "নৌকা ভাসে কেন?" }, act: function () { askVerified("নৌকা ভাসে কেন?", this.q[lang]); } },
      { k: { en: "Concept", bn: "ধারণা" }, q: { en: "What does percent mean?", bn: "শতকরা মানে কী?" }, act: function () { askVerified(lang === "en" ? "percentage" : "শতকরা মানে কী?", this.q[lang]); } }
    ],
    model: [
      { k: { en: "Bangla · Science", bn: "বাংলা · বিজ্ঞান" }, q: { en: "Kosh er shoktighor konti? (in Bangla)", bn: "কোষের শক্তিঘর কোনটি?" }, act: function () { askModel("কোষের শক্তিঘর কোনটি?"); } },
      { k: { en: "English", bn: "ইংরেজি" }, q: { en: "What is the national flower of Bangladesh?", bn: "What is the national flower of Bangladesh?" }, act: function () { askModel("What is the national flower of Bangladesh?"); } },
      { k: { en: "Banglish", bn: "বাংলিশ" }, q: { en: "bangladesher jatiyo pakhi ki?", bn: "bangladesher jatiyo pakhi ki?" }, act: function () { askModel("bangladesher jatiyo pakhi ki?"); } },
      { k: { en: "Math", bn: "হিসাব" }, q: { en: "47 + 38 = ?", bn: "47 + 38 = ?" }, act: function () { askModel("47 + 38 = ?"); } }
    ]
  };
  function flashEl(el) {
    if (!el) return;
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    setTimeout(function () { el.classList.remove("flash"); }, 1900);
  }
  function scrollPanelIntoView() {
    var panel = $("panel-" + mode);
    if (panel && panel.classList.contains("active")) {
      panel.scrollIntoView({ behavior: anim ? "smooth" : "auto", block: "start" });
      flashEl(panel.querySelector(".card") || panel);
    } else { scrollDown(); flashEl(chatEl.lastElementChild); }
  }
  function renderSuggestions() {
    [$("suggestions"), $("suggestionsBar")].forEach(function (box) {
      box.innerHTML = "";
      (SUGGESTIONS[mode] || []).forEach(function (sg) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "scard";
        b.innerHTML = '<span class="k">' + esc(sg.k[lang]) + "</span>" + esc(sg.q[lang]);
        b.onclick = function () {
          var before = chatEl.children.length;
          sg.act();
          setTimeout(function () {
            if (chatEl.children.length > before) { scrollDown(); flashEl(chatEl.lastElementChild); }
            else scrollPanelIntoView();
          }, 60);
        };
        box.appendChild(b);
      });
    });
    updateSuggestionsBar();
  }
  function setMode(next, keepChat) {
    mode = modeInfo(next) ? next : "ask";
    try { history.replaceState(null, "", "#" + MODE_HASH[mode]); } catch (e) {}
    document.querySelectorAll(".mode-btn").forEach(function (b) {
      var on = b.dataset.mode === mode;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    ["bhuler", "ghorer", "model"].forEach(function (m) {
      $("panel-" + m).classList.toggle("active", m === mode);
    });
    $("modeName").textContent = modeInfo(mode).name;
    $("modeSub").textContent = "· " + modeInfo(mode).sub;
    input.placeholder = modeInfo(mode).placeholder;
    renderSuggestions();
    closeDrawer(drawerOpen() && matchMedia("(max-width: 860px)").matches);
    if (!keepChat) scrollEl.scrollTop = 0;
  }
  addEventListener("hashchange", function () {
    var m = modeFromUrl();
    if (m && m !== mode) setMode(m);
  });
  document.querySelectorAll(".mode-btn").forEach(function (b) {
    b.onclick = function () { setMode(b.dataset.mode); };
  });

  /* ---------- content load ---------- */
  function loadJson(p) {
    return fetch(p).then(function (r) { if (!r.ok) throw new Error(p); return r.json(); });
  }
  function showContentFail() {
    contentFailed = true;
    $("countBadge").textContent = t("contentFail");
    $("contentRetry").hidden = false;
    setDot("", t("dotContentFail"));
    setStatus(t("contentFailMsg"));
  }
  function loadContent() {
    $("contentRetry").hidden = true;
    $("contentRetry").disabled = true;
    $("countBadge").textContent = t("countLoading");
    return Promise.all([loadJson("content/bhuler-lab.json"), loadJson("content/ghorer-lab.json"),
                 loadJson("content/concepts.json")])
      .then(function (r) {
        banks.bhuler = r[0]; banks.ghorer = r[1]; banks.concepts = r[2];
        banksLoaded = true; contentFailed = false; updateCountBadge();
        setDot("ready", t("dotReady")); setStatus("");
        initBhuler(); renderGhorer($("ghorerSearch").value.trim());
      })
      .catch(showContentFail)
      .then(function () { $("contentRetry").disabled = false; });
  }
  $("contentRetry").onclick = loadContent;
  loadContent();
  function net() {
    if (!navigator.onLine) setStatus(t("offlineStatus"));
    else if ($("status").textContent === STRINGS.en.offlineStatus ||
             $("status").textContent === STRINGS.bn.offlineStatus) setStatus("");
  }
  addEventListener("online", net); addEventListener("offline", net);

  /* ---------- language-aware content ---------- */
  function conceptLabel(g) {
    var c = String(g.concept || "");
    var parts = c.split(" / ");
    if (parts.length < 2) return c;
    return lang === "bn" ? parts.slice(1).join(" / ") : parts[0];
  }
  function problemOf(s) { return lang === "en" && s.problem_banglish ? s.problem_banglish : s.problem_bn; }
  function questionOf(g) { return lang === "en" && g.question_banglish ? g.question_banglish : g.question_bn; }
  function answerOf(g) { return lang === "en" && g.answer_banglish ? g.answer_banglish : g.answer_bn; }
  function lessonsNote() { return lang === "en" ? "\n\n" + t("lessonsBnNote") : ""; }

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
      var label = lang === "en" && s.problem_banglish ? s.problem_banglish : s.title_bn;
      return '<option value="' + esc(s.id) + '">[' + esc(s.classBand) + "] " + esc(label) + "</option>";
    }).join("");
    if (list.length) {
      var keep = current && list.some(function (x) { return x.id === current.id; }) ? current.id : list[0].id;
      $("scenarioSel").value = keep; setScenario(keep);
    }
  }
  function syncBhulerButtons() {
    $("hintBtn").disabled = !!hintShownFor && hintShownFor.indexOf((current || {}).id + "|") === 0;
    $("solutionBtn").disabled = !!current && solutionShownFor === current.id;
  }
  function setScenario(id) {
    var prevId = current && current.id;
    current = banks.bhuler.filter(function (s) { return s.id === id; })[0] || null;
    if (!current) return;
    $("problemText").textContent = problemOf(current) +
      (lang === "en" ? "  (" + t("lessonsBnNote") + ")" : "");
    if (prevId !== current.id && !preserveQuiz) {
      resetQuiz(); hintShownFor = ""; solutionShownFor = ""; lastProgress = null;
    } else if (preserveQuiz && $("quizBox").style.display !== "none" && quizMistake) {
      buildQuiz(true);
    }
    syncBhulerButtons();
  }
  $("scenarioSel").onchange = function () { setScenario(this.value); };
  function checkStepsFrom(text) {
    if (!current) return;
    userSay((lang === "bn" ? "অঙ্ক: " : "Problem: ") + problemOf(current) + (lang === "bn" ? "\nআমার ধাপ:\n" : "\nMy steps:\n") + text);
    var r = T.checkSteps(current, text.split("\n"));
    lastProgress = { id: current.id, status: r.status, stepIndex: r.stepIndex,
                     doneSteps: r.doneSteps, mistake: r.mistake || null };
    hintShownFor = ""; syncBhulerButtons();
    var tag = "tagBhuler";
    if (r.status === "empty") botSay(tag, lang === "bn" ? "আগে তোমার ধাপগুলো লেখো — এক লাইনে এক ধাপ।" : "First type your steps — one step per line.");
    else if (r.status === "correct-shortened")
      botSay(tag, (lang === "bn" ? r.message_bn : r.message_en) || (lang === "bn" ? "🎉 উত্তর ঠিক! পরীক্ষায় পুরো ধাপ লিখলে পুরো নম্বর পাবে।" : "🎉 Correct answer! Write every step in the exam for full marks."));
    else if (r.status === "correct")
      botSay(tag, lang === "bn" ? "🎉 সব ধাপ ঠিক! উত্তর: " + current.finalAnswer + "। নিজে পেরেছ — এটাই আসল শেখা।" : "🎉 Every step is right! Answer: " + current.finalAnswer + ". You did it yourself — that is real learning.");
    else if (r.status === "incomplete")
      botSay(tag, lang === "bn"
        ? "এখন পর্যন্ত " + r.doneSteps + "টি ধাপ ঠিক (" + r.totalSteps + "টির মধ্যে)। পরের ধাপটা নিজে চেষ্টা করো, আটকালে ইঙ্গিত নাও।"
        : r.doneSteps + " of " + r.totalSteps + " steps are right so far. Try the next step yourself; take a hint if you get stuck.");
    else if (r.status === "mistake")
      botSay(tag, lang === "bn"
        ? "❌ " + (r.stepIndex + 1) + " নম্বর ধাপে ভুল: " + r.studentStep +
          "\n\nকেন ভুল: " + r.mistake.why_bn + "\n💡 Hint: " + r.mistake.hint_bn +
          "\n\nধাপটা ঠিক করে আবার পাঠাও।"
        : "❌ Step " + (r.stepIndex + 1) + " is wrong: " + r.studentStep +
          "\n\nWhy (in Bangla): " + r.mistake.why_bn + "\n💡 Hint: " + r.mistake.hint_bn +
          "\n\nFix that step and send it again." + lessonsNote());
    else if (r.status === "skipped")
      botSay(tag, lang === "bn"
        ? "তুমি একটা ধাপ বাদ দিয়ে এগিয়ে গেছ (" + (r.stepIndex + 1) + " নম্বর ধাপে)। পরীক্ষায় ধাপ বাদ দিলে নম্বর কাটে — মাঝের ধাপটা লেখো।"
        : "You skipped a step (at step " + (r.stepIndex + 1) + "). In exams, skipped steps lose marks — write the middle step.");
    else if (r.status === "extra")
      botSay(tag, lang === "bn" ? "সমাধান শেষ হওয়ার পরেও একটা ধাপ লিখেছ: " + r.studentStep + "। ওটা দরকার নেই।" : "You wrote an extra step after the solution ended: " + r.studentStep + ". That one is not needed.");
    else
      botSay(tag, lang === "bn"
        ? "❌ " + (r.stepIndex + 1) + " নম্বর ধাপটা মিলছে না: " + r.studentStep +
          "\nএই ভুলটা আমার চেনা তালিকায় নেই, তাই কারণ বানিয়ে বলব না। ইঙ্গিত নিয়ে আবার চেষ্টা করো, বা পুরো সমাধান দেখে মিলিয়ে নাও।"
        : "❌ Step " + (r.stepIndex + 1) + " does not match: " + r.studentStep +
          "\nThis mistake is not in my known list, so I will not invent a reason. Take a hint and try again, or check the full solution.");
  }
  $("hintBtn").onclick = function () {
    if (!current) return;
    var prog = null;
    var typed = input.value.split("\n").filter(function (x) { return x.trim(); });
    if (typed.length) {
      var r0 = T.checkSteps(current, typed);
      prog = { id: current.id, status: r0.status, stepIndex: r0.stepIndex,
               doneSteps: r0.doneSteps, mistake: r0.mistake || null };
    } else if (lastProgress && lastProgress.id === current.id) prog = lastProgress;
    var nextIdx = 0;
    if (prog) {
      if (prog.status === "incomplete") nextIdx = prog.doneSteps || 0;
      else if (typeof prog.stepIndex === "number") nextIdx = prog.stepIndex;
      else if (prog.status === "correct") nextIdx = current.correctSteps.length;
    }
    var key = current.id + "|" + (prog ? prog.status + "|" + nextIdx : "start");
    if (hintShownFor === key) { flashEl(chatEl.lastElementChild); scrollDown(); return; }
    if (nextIdx >= current.correctSteps.length) {
      hintShownFor = key; syncBhulerButtons();
      botSay("tagHint", lang === "bn" ? "তুমি তো পুরোটাই পেরেছ — আর ইঙ্গিত লাগবে না! 🎉"
                                      : "You already finished it — no hint needed! 🎉");
      return;
    }
    var known = prog && prog.mistake ? prog.mistake
      : (nextIdx === 0 && current.mistakes ? current.mistakes[0] : null);
    var step = String(current.correctSteps[nextIdx] || "");
    var half = step.slice(0, Math.max(1, Math.ceil(step.length / 2)));
    hintShownFor = key; syncBhulerButtons();
    botSay("tagHint",
      (known ? known.hint_bn + "\n" : "") +
      (lang === "bn"
        ? (nextIdx + 1) + " নম্বর ধাপের শুরুটা এমন হতে পারে: " + half + "… বাকিটা নিজে ভাবো।"
        : "Step " + (nextIdx + 1) + " could start like this: " + half + "… work out the rest yourself.") +
      lessonsNote());
  };
  $("solutionBtn").onclick = function () {
    if (!current) return;
    if (solutionShownFor === current.id) { flashEl(chatEl.lastElementChild); scrollDown(); return; }
    solutionShownFor = current.id; syncBhulerButtons();
    var steps = current.correctSteps.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n");
    botSay("tagSolution",
      problemOf(current) + "\n" + steps +
      (lang === "bn" ? "\nউত্তর: " : "\nAnswer: ") + current.finalAnswer +
      (lang === "bn" ? "\nএবার না দেখে নিজে আবার করো — তাহলেই শেখা হবে।"
                     : "\nNow do it again without looking — that is how it sticks.") + lessonsNote());
  };
  function buildQuiz(keepExisting) {
    if (!current || !current.mistakes || !current.mistakes.length) { $("quizSteps").innerHTML = ""; return; }
    if (!keepExisting || !quizMistake || quizForId !== current.id) {
      quizMistake = current.mistakes[Math.floor(Math.random() * current.mistakes.length)];
      quizPos = Math.floor(Math.random() * current.correctSteps.length);
      quizAnswer = quizPos; quizForId = current.id;
      quizDone = false; quizWrongPicked = {};
    }
    var steps = current.correctSteps.slice();
    steps[quizPos] = quizMistake.wrongStep;
    $("quizSteps").innerHTML = steps.map(function (st, i) {
      var cls = "btn quizstep" + (quizWrongPicked[i] ? " picked-wrong" : "") +
        (quizDone && i === quizAnswer ? " picked-right" : "");
      var dis = quizDone || quizWrongPicked[i] ? " disabled" : "";
      return '<button type="button" class="' + cls + '" data-i="' + i + '"' + dis + ">" +
        t("stepWord") + " " + (i + 1) + ": " + esc(st) + "</button>";
    }).join("");
    $("quizSteps").querySelectorAll(".quizstep").forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i;
        if (quizDone || quizWrongPicked[i]) return;
        if (i === quizAnswer) {
          quizDone = true; buildQuiz(true);
          botSay("tagQuizRight", (lang === "bn" ? "ঠিক ধরেছ! এই ধাপটাই ভুল।\nকেন: " : "You found it! This step is wrong.\nWhy (in Bangla): ") +
            quizMistake.why_bn + "\n💡 " + quizMistake.hint_bn + lessonsNote());
        } else {
          quizWrongPicked[i] = true; buildQuiz(true);
          botSay("tagQuiz", lang === "bn" ? "না, এই ধাপটা ঠিক আছে। আবার ভাবো — কোন ধাপে নিয়ম ভাঙল?" : "No, that step is correct. Think again — which step breaks the rule?");
        }
      };
    });
  }
  function showQuiz() {
    $("quizBox").style.display = ""; buildQuiz(false);
    $("quizBox").scrollIntoView({ behavior: anim ? "smooth" : "auto", block: "nearest" });
    flashEl($("quizBox"));
  }
  $("modeQuiz").onclick = showQuiz;
  $("modeSolve").onclick = function () {
    $("quizBox").style.display = "none"; input.focus(); scrollPanelIntoView();
  };

  /* ---------- Ghorer Lab ---------- */
  function ghorerText(g) {
    return questionOf(g) + "\n" + answerOf(g) +
      (g.experiment_bn ? "\n🧪 " + t("experiment") + " " + g.experiment_bn : "") + lessonsNote();
  }
  function renderGhorer(q, scrollResults) {
    var items = q ? T.searchBank(banks.ghorer, q, 60).map(function (r) { return r.item; }) : banks.ghorer;
    $("ghorerEmpty").style.display = items.length ? "none" : "";
    $("ghorerCount").textContent = banks.ghorer.length
      ? items.length + " " + t(q ? "resultCount" : "resultAll") : "";
    $("ghorerGrid").innerHTML = items.map(function (g, i) {
      return '<button type="button" class="gcard" data-i="' + i + '" aria-expanded="false"><span class="badge">' +
        esc(g.classBand) + '</span> <span class="badge">' + esc(conceptLabel(g)) +
        '</span><div class="q">' + esc(questionOf(g)) + '</div><div class="a">' + esc(answerOf(g)) +
        (g.experiment_bn ? '<div class="exp">🧪 <strong>' + t("experiment") + '</strong> ' + esc(g.experiment_bn) + "</div>" : "") +
        (lang === "en" ? '<div class="exp">' + esc(t("lessonsBnNote")) + "</div>" : "") +
        "</div></button>";
    }).join("");
    $("ghorerGrid").querySelectorAll(".gcard").forEach(function (c) {
      c.onclick = function () {
        var open = c.classList.toggle("open");
        c.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
          /* answer stays in the card; save it to a session without
             appending a duplicate chat message far below */
          var g = items[+c.dataset.i];
          var sess = ensureSession(questionOf(g));
          var key = sess.id + "|" + g.id;
          if (!ghorerRecorded[key]) {
            ghorerRecorded[key] = true;
            record("bot", ghorerText(g), t("tagGhorer"), "tagGhorer", sess.id);
          }
          c.scrollIntoView({ behavior: anim ? "smooth" : "auto", block: "nearest" });
        }
      };
    });
    if (scrollResults && q) {
      $("ghorerCount").scrollIntoView({ behavior: anim ? "smooth" : "auto", block: "start" });
      flashEl($("ghorerGrid"));
    }
    return items;
  }
  $("ghorerSearch").addEventListener("input", function () { renderGhorer(this.value.trim()); });
  $("ghorerSearch").addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); renderGhorer(this.value.trim(), true); }
  });
  function ghorerAsk(q, display) {
    setMode("ghorer", true);
    userSay(display || q);
    $("ghorerSearch").value = q;
    var found = renderGhorer(q);
    setStatus(found.length + " " + t("resultCount"));
    var hits = T.searchBank(banks.ghorer, q, 1, { strict: true });
    if (hits.length) botSay("tagGhorer", ghorerText(hits[0].item));
    else botSay("tagGhorerPlain", lang === "bn" ? "এই খোঁজে ঘরের ল্যাবে কিছু পেলাম না। অন্য শব্দে খুঁজে দেখো — যেমন নৌকা, বৃষ্টি, ফ্যান।" : "Nothing in Home Lab for that search. Try another word — like boat, rain, fan.");
    scrollDown();
  }

  /* ---------- Ask (verified + rule math) ---------- */
  function askVerified(q, display) {
    userSay(display || q);
    var askedIn = activeId;
    var el = addBot(t("tagAskBank"), false, false, "tagAskBank");
    setTimeout(function () {
      var r = T.ask(q, banks), text, tagKey;
      if (r.source === "math") {
        tagKey = r.math.approx ? "tagMathApprox" : "tagMath";
        text = mathText(r.math.steps_bn);
      } else if (r.source === "verified") {
        var it = r.hits[0].item;
        tagKey = "tagVerified";
        var title = lang === "en"
          ? (it.question_banglish || it.problem_banglish || it.question_bn || it.title_bn || "")
          : (it.question_bn || it.title_bn || "");
        var ans = lang === "en" && it.answer_banglish ? it.answer_banglish : (it.answer_bn || "");
        if (!ans && it.correctSteps)
          ans = (lang === "bn" ? "এটা ভুলের ল্যাবের অঙ্ক: " : "This is a Mistake Lab problem: ") + problemOf(it) +
            (lang === "bn" ? " — ভুলের ল্যাবে গিয়ে ধাপ মেলাও। উত্তর: " : " — open Mistake Lab and check your steps. Answer: ") + it.finalAnswer;
        text = title + "\n" + ans +
          (it.experiment_bn ? "\n🧪 " + t("experiment") + " " + it.experiment_bn : "") + lessonsNote();
      } else {
        tagKey = "tagHonest";
        text = lang === "bn" ? r.message_bn : t("refusal");
      }
      /* answer belongs to the session it was asked in, even if the
         user switched sessions during the 320ms wait */
      record("bot", text, t(tagKey), tagKey, askedIn);
      if (activeId !== askedIn) {
        var row = el.closest(".row-bot"); if (row) row.remove();
        updateSuggestionsBar();
        return;
      }
      var tagEl = el.parentNode.querySelector(".bot-tag");
      if (tagEl) { tagEl.textContent = t(tagKey); tagEl.dataset.tagKey = tagKey; }
      el.textContent = text;
      addCopy(el); scrollDown();
    }, 320);
  }

  /* ---------- Model Lab (experimental ONNX, lazy) ---------- */
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (_, rej) {
      setTimeout(function () { rej(new Error("timeout")); }, ms);
    })]);
  }
  function loadScript(src) {
    return withTimeout(new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.onload = res;
      s.onerror = function () { rej(new Error("script load failed")); };
      document.head.appendChild(s);
    }), 60000);
  }
  function fetchWithProgress(url, label) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 120000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined).then(function (resp) {
      if (!resp.ok) throw new Error("download failed: " + resp.status);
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
          if (total) setStatus(t("downloading") + " " + label + "… " +
            Math.min(100, Math.round(got / total * 100)) +
            "% (" + (Math.min(got, total) / 1048576).toFixed(1) + " / " +
            (total / 1048576).toFixed(1) + " MB)");
          return pump();
        });
      }
      return pump();
    }).then(function (buf) { if (timer) clearTimeout(timer); return buf; },
            function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  var CDN = "https://cdn.jsdelivr.net/gh/moinul-dev/moinullm@39b9571745fcba3f8e3f0565c4274200b0f7d8d1/demo/";
  function ensureModel() {
    if (session) return Promise.resolve();
    if (loading) return loading;
    var local = ["localhost", "127.0.0.1"].indexOf(location.hostname) !== -1;
    setDot("busy", lang === "bn" ? "মডেল লোড হচ্ছে…" : "Loading model…");
    setStatus(t("engineDl"));
    loading = loadScript(CDN + "tokenizer.js")
      .then(function () {
        return loadScript(local ? "demo/ort/ort.wasm.min.js"
          : "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.js");
      })
      .then(function () {
        ort.env.wasm.wasmPaths = local ? new URL("demo/ort/", location.href).href
          : "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
        ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 1);
        return fetchWithProgress(CDN + "tokenizer.json", lang === "bn" ? "টোকেনাইজার" : "tokenizer");
      })
      .then(function (tokBuf) {
        tok = new VorniqTokenizer(JSON.parse(new TextDecoder().decode(tokBuf)));
        return fetchWithProgress(CDN + "vorniq.onnx", lang === "bn" ? "Vorniq মডেল" : "Vorniq model");
      })
      .then(function (modelBuf) {
        setStatus(lang === "bn" ? "মডেল চালু হচ্ছে…" : "Starting model…");
        return ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] })
          .catch(function () {
            ort.env.wasm.numThreads = 1;
            return ort.InferenceSession.create(modelBuf, { executionProviders: ["wasm"] });
          });
      })
      .then(function (s) {
        session = s;
        setDot("ready", lang === "bn" ? "মডেল তৈরি — ফোনেই চলছে" : "Model ready — running on your phone");
        setStatus(lang === "bn" ? "মডেল তৈরি ✓ উত্তর এখন তোমার ফোনেই তৈরি হচ্ছে।" : "Model ready ✓ Answers are now generated on your phone.");
      })
      .catch(function (e) { loading = null; throw e; });
    loading = withTimeout(loading, 180000).catch(function (e) { loading = null; throw e; });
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
    if (busy) { setStatus(t("modelBusy")); return false; }
    userSay(q);
    var askedIn = activeId;
    var math = T.solveMath(q.replace(/\s*=\s*\??\s*$/, ""));
    if (math) { /* includes div-by-zero errors: honest math answer, never the model */
      botSay(math.approx ? "tagMathApprox" : "tagMath", mathText(math.steps_bn));
      return true;
    }
    if (/^[0-9+\-*/^().%\s×÷=]+$/.test(q.trim()) && /[+\-*/^%]/.test(q)) {
      botSay("tagMath", lang === "bn"
        ? "এই হিসাবটা ঠিকমতো লেখা হয়নি — বন্ধনী আর চিহ্নগুলো দেখে আবার লেখো।"
        : "That calculation is not written correctly — check the brackets and signs and try again.");
      return true;
    }
    busy = true; sendBtn.disabled = true;
    var body = addBot(t("tagModel"), false, true, "tagModel");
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
        record("bot", body.textContent, t("tagModel"), "tagModel", askedIn);
        if (activeId !== askedIn) { var row = body.closest(".row-bot"); if (row) row.remove(); }
        setDot("ready", lang === "bn" ? "মডেল তৈরি — ফোনেই চলছে" : "Model ready — running on your phone");
        setStatus(lang === "bn"
          ? "উত্তর তৈরি হলো " + ((performance.now() - t0) / 1000).toFixed(1) + " সেকেন্ডে, পুরোপুরি তোমার ফোনে।"
          : "Answer generated in " + ((performance.now() - t0) / 1000).toFixed(1) + "s, entirely on your phone.");
      })
      .catch(function () {
        /* localized retry message only — never raw English errors in BN mode */
        body.textContent = t("modelFail");
        addCopy(body);
        record("bot", body.textContent, t("tagModel"), "tagModel", askedIn);
        if (activeId !== askedIn) { var row2 = body.closest(".row-bot"); if (row2) row2.remove(); }
        setDot("", lang === "bn" ? "মডেল লোড হয়নি" : "Model did not load");
        setStatus(t("modelFail"));
      })
      .then(function () { busy = false; sendBtn.disabled = false; scrollDown(); });
    return true;
  }

  /* ---------- composer ---------- */
  function autoGrow() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 150) + "px";
  }
  input.addEventListener("input", function () {
    autoGrow();
    if (mode === "bhuler") $("hintBtn").disabled = false;
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && mode !== "bhuler") {
      e.preventDefault();
      $("composer").requestSubmit();
    }
  });
  $("composer").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) {
      var form = $("composer");
      form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
      var oldPh = input.placeholder;
      input.placeholder = t("emptySend");
      setStatus(t("emptySend"));
      setTimeout(function () { input.placeholder = modeInfo(mode).placeholder; }, 1600);
      input.focus();
      return;
    }
    if (mode === "model" && busy) { setStatus(t("modelBusy")); flashEl($("composer")); return; }
    input.value = ""; autoGrow();
    if (mode === "bhuler") checkStepsFrom(text);
    else if (mode === "ghorer") ghorerAsk(text);
    else if (mode === "model") askModel(text);
    else askVerified(text);
  });

  /* ---------- init ---------- */
  setDot("", t("dotLoading"));
  $("honestNote").open = matchMedia("(min-width: 561px)").matches;
  applyLang(lang);
  syncDrawer(); updateSuggestionsBar();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
