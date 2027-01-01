/* Vorniq Tutor core — verified content + rule-based math. No model-generated answers.
   Works in browser (window.VorniqTutor) and Node (module.exports) for tests.
   Truth rules: never present Infinity/NaN/rounded values as exact; unsupported
   or malformed math gets an honest error, never a guessed bank answer. */
(function (global) {
  "use strict";
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnToAscii(s) {
    return String(s == null ? "" : s).replace(/[০-৯]/g, function (d) { return String(BN.indexOf(d)); });
  }
  function normalizeText(s) {
    return bnToAscii(s).toLowerCase()
      .replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-").replace(/√/g, " sqrt ")
      .replace(/[?!।,;:()"']/g, " ").replace(/\s+/g, " ").trim();
  }
  /* Word tokens (letters+marks+numbers). Substring matching is NOT used for
     search: বীজগণিত must not match বীজ, চাঁদ must not match চা. */
  function tokens(s) {
    var m = normalizeText(s).match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    return m.filter(function (t) { return t.length > 1; });
  }
  var STOP = {};
  ("why does do did how what is are was were the a an it its in of to when where which who can could " +
   "please tell me explain meaning define definition work works happen happens made make get gets " +
   "কেন কী কি কীভাবে কিভাবে কখন কোথায় কোন হয় হলে হবে মানে কাকে বলে এর ও আর না তে টা টি দাও বলো " +
   "keno ki kivabe kokhon kothay kon hoy hole hobe mane kake bole er ar na te").split(" ")
    .forEach(function (w) { STOP[w] = 1; });
  function meaningfulTokens(s) {
    return tokens(s).filter(function (t) { return !STOP[t]; });
  }
  var SYNONYMS = {
    boat: ["নৌকা", "nouka"], float: ["ভাসা", "ভাসে", "bhashe", "buoyancy", "প্লবতা"],
    floats: ["ভাসা", "ভাসে", "bhashe"], floating: ["ভাসা", "ভাসে", "bhashe"],
    rain: ["বৃষ্টি", "brishti"], rains: ["বৃষ্টি", "brishti"], raining: ["বৃষ্টি", "brishti"],
    water: ["পানি", "pani"], tree: ["গাছ", "gach"], leaf: ["পাতা", "pata"],
    sun: ["সূর্য", "surjo"], moon: ["চাঁদ", "chad"], tea: ["চা", "cha"], seed: ["বীজ", "bij"],
    algebra: ["বীজগণিত"], fraction: ["ভগ্নাংশ"], fractions: ["ভগ্নাংশ"], ratio: ["অনুপাত"],
    equation: ["সমীকরণ"], percent: ["শতকরা"], percentage: ["শতকরা"],
    triangle: ["ত্রিভুজ"], circle: ["বৃত্ত"], angle: ["কোণ"], fish: ["মাছ", "mach"],
    magnet: ["চুম্বক", "chumbok"], shadow: ["ছায়া", "chhaya"], rainbow: ["রংধনু", "rongdhonu"],
    mirror: ["আয়না", "ayna"], salt: ["লবণ", "lobon"], ice: ["বরফ", "borof"],
    heat: ["তাপ"], light: ["আলো"], sound: ["শব্দ", "shobdo"], electricity: ["বিদ্যুৎ", "biddut"]
  };
  var BN_SUFFIX = ["গুলোর", "গুলো", "গুলি", "দেরকে", "দের", "খানা", "থেকে", "দিয়ে",
    "তে", "এর", "কে", "য়ে", "য়", "র", "এ", "ও", "ই", "রা", "টা", "টি", "সে", "ে", "া"];
  var EN_SUFFIX = ["ing", "es", "ed", "s", "d"];
  function tokenEq(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    var long = a.length > b.length ? a : b, short = a.length > b.length ? b : a;
    if (long.indexOf(short) !== 0 || short.length < 2) return false;
    var rest = long.slice(short.length);
    return BN_SUFFIX.indexOf(rest) !== -1 || EN_SUFFIX.indexOf(rest) !== -1;
  }
  function tokenInList(t, list) {
    for (var i = 0; i < list.length; i++) if (tokenEq(t, list[i])) return list[i] === t ? 2 : 1;
    return 0;
  }

  /* ---------- verified-bank search (word-boundary, coverage-aware) ---------- */
  function itemFields(item) {
    return {
      keywords: (item.keywords || []).map(function (k) { return meaningfulTokens(k); }),
      keywordRaw: (item.keywords || []).map(function (k) { return normalizeText(k); }),
      title: meaningfulTokens([item.question_bn, item.question_banglish, item.title_bn, item.concept].join(" ")),
      body: meaningfulTokens([item.problem_bn, item.problem_banglish, item.topic].join(" "))
    };
  }
  function scoreItem(item, qTokens, qNorm) {
    var f = itemFields(item), score = 0, matched = 0, strong = 0;
    qTokens.forEach(function (t) {
      var alts = [t].concat(SYNONYMS[t] || []), best = 0;
      alts.forEach(function (alt, ai) {
        var pen = ai === 0 ? 0 : 1, v = 0;
        f.keywords.forEach(function (kw) { v = Math.max(v, tokenInList(alt, kw) ? 5 : 0); });
        if (tokenInList(alt, f.title)) v = Math.max(v, 4);
        if (tokenInList(alt, f.body)) v = Math.max(v, 3);
        best = Math.max(best, v ? v - pen : 0);
      });
      if (best > 0) { score += best; matched++; if (best >= 4) strong++; }
    });
    // multi-word keyword phrase fully present (token-wise, never substring)
    f.keywords.forEach(function (kw) {
      if (kw.length > 1 && kw.every(function (kt) {
        return qTokens.some(function (t) { return tokenEq(t, kt) || (SYNONYMS[t] || []).some(function (s) { return tokenEq(s, kt); }); });
      })) score += 4;
    });
    // symbol keywords such as % or π
    f.keywordRaw.forEach(function (k) {
      if (k && !/[\p{L}\p{N}]/u.test(k) && qNorm.indexOf(k) !== -1) { score += 5; strong++; if (!matched) matched = 1; }
    });
    var titleMatch = qTokens.some(function (t) {
      return tokenInList(t, meaningfulTokens(item.concept || "")) ||
             (SYNONYMS[t] || []).some(function (s) { return tokenInList(s, meaningfulTokens(item.concept || "")); });
    }) ? 1 : 0;
    return { score: score, matched: matched, strong: strong, titleMatch: titleMatch };
  }
  var GENERIC_SINGLE = {};
  ("পানি water গাছ tree চা tea মাছ fish লবণ salt বরফ ice সাবান soap ব্যাটারি battery " +
   "আলো light তাপ heat বল force বিদ্যুৎ electricity সূর্য sun বাতাস air মাটি soil ধান paddy " +
   "সার fertilizer শব্দের খাবার food মানুষ man").split(" ")
    .forEach(function (w) { GENERIC_SINGLE[w] = 1; });
  function isConcept(item) { return /^CN-/.test(item.id || ""); }
  /* searchBank(items, query, limit, opts)
     Default: browsing/filter search (Home Lab grid) — exact-token matches.
     opts.strict: verified-answer search used by ask() — requires real token
     coverage; a single generic word (পানি) is never a "verified" answer;
     a single distinctive topic word prefers a concept card. */
  function searchBank(items, query, limit, opts) {
    opts = opts || {};
    var qNorm = normalizeText(query), qTokens = meaningfulTokens(query);
    if (!qTokens.length && qNorm.indexOf("%") === -1) return [];
    var kwFreq = {};
    if (opts.strict) items.forEach(function (it) {
      var seen = {};
      (it.keywords || []).forEach(function (k) {
        meaningfulTokens(k).forEach(function (t) { if (!seen[t]) { seen[t] = 1; kwFreq[t] = (kwFreq[t] || 0) + 1; } });
      });
    });
    return items.map(function (it) {
        var r = scoreItem(it, qTokens, qNorm);
        return { item: it, score: r.score, matched: r.matched, strong: r.strong, titleMatch: r.titleMatch,
                 coverage: qTokens.length ? r.matched / qTokens.length : 0 };
      })
      .filter(function (r) {
        if (r.score < 3 || r.matched < 1) return false;
        if (!opts.strict) return r.matched >= 2 || qTokens.length <= 2;
        if (qTokens.length === 1) {
          var t = qTokens[0];
          if (GENERIC_SINGLE[t] && !isConcept(r.item)) return false;
          if (GENERIC_SINGLE[t] && isConcept(r.item)) {
            // generic word only via a concept whose title/concept names it (শব্দ→CN-020, not গাছ→CN-011)
            var titleToks = meaningfulTokens(r.item.concept || "");
            if (!tokenInList(t, titleToks)) return false;
          }
          if (!r.strong || r.score < 5) return false;
          if (!isConcept(r.item) && (kwFreq[t] || 0) > 3) return false; // ambiguous across bank
          return true;
        }
        return r.matched >= 2 && r.coverage >= 0.5 && r.score >= 6;
      })
      .sort(function (a, b) {
        var boost = function (r) {
          return ((opts.preferConcepts && isConcept(r.item)) ? 6 : 0) + (r.titleMatch ? 3 : 0);
        };
        return (b.score + boost(b)) - (a.score + boost(a)) || b.matched - a.matched;
      })
      .slice(0, limit || 5);
  }

  /* ---------- rule-based math (deterministic, no eval) ----------
     Integer +,-,* use BigInt (exact at any school size). Powers whose result
     would exceed ~100 digits, non-real results, 0^0, division by zero and
     malformed numbers are honest errors — never Infinity/NaN/"exact". */
  function mathError(msg) { return { kind: "error", answer: null, steps_bn: [msg] }; }
  var ERR = {
    div0: "শূন্য দিয়ে ভাগ করা যায় না।",
    tooBig: "উত্তরটা এত বড় যে এখানে নির্ভুলভাবে দেখাতে পারব না — ছোট সংখ্যা দিয়ে চেষ্টা করো।",
    domain: "বাস্তব সংখ্যায় এর মান নেই (ঋণাত্মক সংখ্যার বর্গমূল বাস্তব হয় না)।",
    undef00: "0^0 অনির্ধারিত — স্কুলের হিসাবে এর কোনো নির্দিষ্ট মান ধরা হয় না।",
    malformed: "সংখ্যাটা ঠিকভাবে লেখা হয়নি — একটা সংখ্যায় দুটো দশমিক বিন্দু থাকতে পারে না। আবার লিখে পাঠাও।",
    unsupportedEq: "এই ধরনের সমীকরণ এখনো আমার নিয়মে নেই, তাই মনগড়া উত্তর দেব না। বইয়ের উদাহরণটা দেখো, বা শিক্ষককে জিজ্ঞেস করো।"
  };
  function hasMalformedNumber(s) { return /\d+\.\d*\./.test(s) || /\d+\.\./.test(s); }
  /* Mixed fractions: "1 1/2" is 1 + 1/2, NOT 11/2. Rewrite before spaces go. */
  function expandMixed(s) {
    return String(s).replace(/(^|[^\d.])(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d/])/g,
      function (m, pre, whole, num, den) {
        if (parseInt(num, 10) >= parseInt(den, 10) || parseInt(den, 10) === 0) return m;
        return pre + "((" + whole + ")+(" + num + "/" + den + "))";
      });
  }
  function tokenizeExpr(s) {
    var out = [], i = 0;
    s = expandMixed(bnToAscii(s).replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-")
      .replace(/²/g, "^2").replace(/³/g, "^3").replace(/\*\*/g, "^")).replace(/\s+/g, "");
    while (i < s.length) {
      var c = s[i];
      if (/[0-9.]/.test(c)) {
        var n = "";
        while (i < s.length && /[0-9.]/.test(s[i])) n += s[i++];
        if ((n.match(/\./g) || []).length > 1 || n === ".") throw new Error("malformed");
        out.push({ t: "num", v: n.indexOf(".") === -1 ? BigInt(n) : parseFloat(n) });
      } else if (s.slice(i, i + 4).toLowerCase() === "sqrt") { out.push({ t: "sqrt" }); i += 4; }
      else if (c === "√") { out.push({ t: "sqrt" }); i++; }
      else if ("+-*/^()%|".indexOf(c) !== -1) { out.push({ t: c }); i++; }
      else return null;
    }
    return out;
  }
  function isBig(v) { return typeof v === "bigint"; }
  function evalTokens(toks) {
    var pos = 0, approx = false;
    function peek() { return toks[pos]; }
    function toNum(v) { if (isBig(v)) { if (v > 9007199254740991n || v < -9007199254740991n) approx = true; return Number(v); } return v; }
    function checkNum(v) {
      if (typeof v === "number") {
        if (isNaN(v)) throw new Error("domain");
        if (!isFinite(v)) throw new Error("tooBig");
      }
      return v;
    }
    function add(a, b, sign) {
      if (isBig(a) && isBig(b)) return sign > 0 ? a + b : a - b;
      return checkNum(toNum(a) + sign * toNum(b));
    }
    function mul(a, b) {
      if (isBig(a) && isBig(b)) {
        var r = a * b;
        if (String(r < 0n ? -r : r).length > 1000) throw new Error("tooBig");
        return r;
      }
      return checkNum(toNum(a) * toNum(b));
    }
    function div(a, b) {
      if (b === 0 || b === 0n) throw new Error("div0");
      if (isBig(a) && isBig(b) && a % b === 0n) return a / b;
      return checkNum(toNum(a) / toNum(b));
    }
    function pow(a, b) {
      if ((a === 0 || a === 0n) && (b === 0 || b === 0n)) throw new Error("undef00");
      if ((a === 0 || a === 0n) && toNum(b) < 0) throw new Error("div0");
      if (isBig(a) && isBig(b) && b >= 0n) {
        if (a === 0n) return 0n;
        if (a === 1n) return 1n;
        if (a === -1n) return b % 2n === 0n ? 1n : -1n;
        var digits = Number(b) * Math.log10(Math.abs(Number(a)));
        if (!isFinite(digits) || digits > 100) throw new Error("tooBig");
        return a ** b;
      }
      var r = Math.pow(toNum(a), toNum(b));
      if (isNaN(r)) throw new Error("domain");
      if (!isFinite(r)) throw new Error("tooBig");
      return r;
    }
    function parseExpr() {
      var v = parseTerm();
      while (peek() && (peek().t === "+" || peek().t === "-")) {
        var op = toks[pos++].t, r = parseTerm();
        v = add(v, r, op === "+" ? 1 : -1);
      }
      return v;
    }
    function parseTerm() {
      var v = parseUnary();
      for (;;) {
        var p = peek();
        if (p && (p.t === "*" || p.t === "/")) {
          pos++; var r = parseUnary();
          v = p.t === "*" ? mul(v, r) : div(v, r);
        } else if (p && (p.t === "(" || p.t === "sqrt")) {
          v = mul(v, parseUnary()); // implicit: 2(3+4), 3√9 (not |: closing abs)
        } else if (p && p.t === "num" && pos > 0 && toks[pos - 1].t === ")") {
          v = mul(v, parseUnary()); // (2)3
        } else break;
      }
      return v;
    }
    /* Unary minus binds looser than power: -2^2 = -(2^2) = -4, but 2^-2 works. */
    function parseUnary() {
      if (peek() && peek().t === "-") { pos++; var v = parseUnary(); return isBig(v) ? -v : checkNum(-v); }
      if (peek() && peek().t === "+") { pos++; return parseUnary(); }
      return parsePower();
    }
    function parsePower() {
      var v = parseAtom();
      if (peek() && peek().t === "^") { pos++; v = pow(v, parseUnary()); }
      if (peek() && peek().t === "%") { pos++; v = div(v, 100n); }
      return v;
    }
    function parseAtom() {
      var tk = toks[pos++];
      if (!tk) throw new Error("eof");
      if (tk.t === "num") return tk.v;
      if (tk.t === "sqrt") {
        var a = parseAtom(), n = toNum(a);
        if (n < 0) throw new Error("domain");
        var r = Math.sqrt(n);
        return Number.isInteger(r) && isBig(a) ? BigInt(r) : checkNum(r);
      }
      if (tk.t === "(") { var v = parseExpr(); if (!toks[pos] || toks[pos].t !== ")") throw new Error("paren"); pos++; return v; }
      if (tk.t === "|") { var w = parseExpr(); if (!toks[pos] || toks[pos].t !== "|") throw new Error("paren"); pos++; return isBig(w) ? (w < 0n ? -w : w) : Math.abs(w); }
      throw new Error("bad");
    }
    var v = parseExpr();
    if (pos !== toks.length) throw new Error("trailing");
    return { value: v, approx: approx };
  }
  function evalExprString(s) {
    var toks = tokenizeExpr(s);
    if (!toks || !toks.length) throw new Error("bad");
    return evalTokens(toks);
  }
  /* Format with honesty: rounded results are flagged approx (shown with ≈). */
  function fmtVal(v) {
    if (isBig(v)) return { text: String(v), approx: false };
    if (!isFinite(v)) return { text: String(v), approx: true };
    if (Number.isInteger(v) && Math.abs(v) <= 1e15) return { text: String(v), approx: false };
    var r = Math.round(v * 1000000) / 1000000;
    if (r !== 0 && Math.abs(r) >= 1e-6 && Math.abs(r) < 1e12) {
      var diff = Math.abs(r - v);
      return { text: String(r), approx: diff > 1e-12 * Math.max(1, Math.abs(v)) };
    }
    return { text: String(Number(v.toPrecision(6))), approx: true };
  }
  function fmt(n) { return fmtVal(typeof n === "bigint" ? n : Number(n)).text; }

  var NUM = "-?\\d+(?:\\.\\d+)?";
  function pctResult(whole, pct, q) {
    var part = whole * pct / 100;
    var decrease = /বাদ|কমালে|কমিয়ে|discount|off\b|less|remain/.test(q) ||
      (/ছাড়/.test(q) && /দিলে|দাম|থাকে|হয়|হবে/.test(q));
    var increase = /বাড়ালে|বাড়িয়ে|যোগ করলে|যোগ হলে|increase|ভ্যাট.*(যোগ|মোট)|মোট/.test(q);
    var pf = fmtVal(part);
    var steps = [whole + " এর " + pct + "% মানে " + whole + " × " + pct + "/100", "= " + pf.text];
    if (decrease && !increase) {
      var rest = whole - part, rf = fmtVal(rest);
      steps.push("বাদ দিলে থাকে " + whole + " - " + pf.text + " = " + rf.text);
      return { kind: "percentage", answer: rf.text, approx: pf.approx || rf.approx, steps_bn: steps };
    }
    if (increase && !decrease) {
      var total = whole + part, tf = fmtVal(total);
      steps.push("যোগ হলে মোট " + whole + " + " + pf.text + " = " + tf.text);
      return { kind: "percentage", answer: tf.text, approx: pf.approx || tf.approx, steps_bn: steps };
    }
    return { kind: "percentage", answer: pf.text, approx: pf.approx, steps_bn: steps };
  }
  function solvePercent(q) {
    if (q.indexOf("%") === -1) return null;
    var s = q.replace(/(\d)\s*-\s*(এর|টাকার)/g, "$1 $2")
             .replace(/^(what is|calculate|কত|হিসাব করো)\s*/i, "").trim();
    var m;
    // chains: 10% of 50% of 200  /  200 এর 15% এর 10%
    m = s.match(new RegExp("^(" + NUM + ")\\s*%\\s*(?:of|এর|er)\\s*(" + NUM + ")\\s*%\\s*(?:of|এর|er)\\s*(" + NUM + ")\\b"));
    if (m) {
      var inner = parseFloat(m[3]) * parseFloat(m[2]) / 100;
      var ans = inner * parseFloat(m[1]) / 100, af = fmtVal(ans);
      return { kind: "percentage", answer: af.text, approx: af.approx, steps_bn: [
        m[3] + " এর " + m[2] + "% = " + fmtVal(inner).text,
        fmtVal(inner).text + " এর " + m[1] + "% = " + af.text] };
    }
    m = s.match(new RegExp("^(" + NUM + ")\\s*(?:টাকার|এর|er)\\s*(" + NUM + ")\\s*%\\s*(?:এর|er|of)\\s*(" + NUM + ")\\s*%"));
    if (m) {
      var inner2 = parseFloat(m[1]) * parseFloat(m[2]) / 100;
      var ans2 = inner2 * parseFloat(m[3]) / 100, af2 = fmtVal(ans2);
      return { kind: "percentage", answer: af2.text, approx: af2.approx, steps_bn: [
        m[1] + " এর " + m[2] + "% = " + fmtVal(inner2).text,
        fmtVal(inner2).text + " এর " + m[3] + "% = " + af2.text] };
    }
    // single: 200 এর 15% / 1000 টাকার 10% / 15% of 200 / -200 এর 15%
    m = s.match(new RegExp("^(" + NUM + ")\\s*(?:টাকার|টাকায়|এর|er|of)\\s*(" + NUM + ")\\s*%"));
    if (m) return pctResult(parseFloat(m[1]), parseFloat(m[2]), q);
    m = s.match(new RegExp("^(" + NUM + ")\\s*%\\s*(?:of|এর|er)\\s*(" + NUM + ")\\b"));
    if (m) return pctResult(parseFloat(m[2]), parseFloat(m[1]), q);
    // generic two-number percent with an explicit change keyword:
    // 80 কে 25% বাড়ালে / 500 টাকার জিনিসে 10% ছাড় দিলে দাম কত
    var nums = s.match(new RegExp(NUM, "g")) || [];
    var pctM = s.match(new RegExp("(" + NUM + ")\\s*%"));
    if (nums.length === 2 && pctM &&
        /বাড়|কমা|ছাড়|বাদ|ভ্যাট|যোগ|discount|increase|decrease/.test(q)) {
      var pct = parseFloat(pctM[1]);
      var whole = parseFloat(nums.filter(function (n) { return parseFloat(n) !== pct || nums[0] === nums[1]; })[0]);
      if (isNaN(whole)) whole = parseFloat(nums[0]);
      return pctResult(whole, pct, q);
    }
    return null; // unrecognised percent phrasing: bank/refusal, never a guess
  }
  function gcdBig(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function solveGcdLcm(q) {
    var kw = q.match(/গসাগু|লসাগু|গ\.সা\.গু|ল\.সা\.গু|\bgcd\b|\bhcf\b|\blcm\b/i);
    if (!kw) return null;
    var isLcm = /লসাগু|ল\.সা\.গু|lcm/i.test(kw[0]);
    var listStr = null, m;
    m = q.match(/([\d][\d\s,ওএবংand]*\d)\s*(?:এর|er)?\s*(?:গসাগু|লসাগু|গ\.সা\.গু|ল\.সা\.গু|gcd|hcf|lcm)/i);
    if (m) listStr = m[1];
    if (!listStr) {
      m = q.match(/(?:গসাগু|লসাগু|গ\.সা\.গু|ল\.সা\.গু|gcd|hcf|lcm)\s*(?:of|এর)?\s*\(?\s*([\d][\d\s,ওএবংand]*\d)\s*\)?/i);
      if (m) listStr = m[1];
    }
    if (!listStr) return null; // e.g. bare "লসাগু" -> concept card
    var nums = (listStr.match(/\d+/g) || []).map(function (n) { return BigInt(n); });
    if (nums.length < 2) return null;
    var g = nums.reduce(gcdBig);
    var label = isLcm ? "লসাগু" : "গসাগু";
    if (!isLcm) {
      if (g === 0n) return mathError("0 ও 0-এর গসাগু অনির্ধারিত — দুটোকেই ভাগ যায় এমন সবচেয়ে বড় সংখ্যা নেই।");
      return { kind: "gcd", answer: String(g), steps_bn: [
        nums.some(function (n) { return n === 0n; })
          ? "0-এর সঙ্গে গসাগু হলো অন্য সংখ্যাটাই"
          : nums.join(" ও ") + " দুটোকেই ভাগ যায় এমন সবচেয়ে বড় সংখ্যা খুঁজি",
        label + " = " + g] };
    }
    if (nums.some(function (n) { return n === 0n; }))
      return mathError("0-এর সঙ্গে লসাগু হয় না — 0-এর কোনো গুণিতক (0 ছাড়া) নেই।");
    var l = nums.reduce(function (acc, n) { return acc / gcdBig(acc, n) * n; }, 1n);
    var steps = nums.length === 2
      ? ["আগে গসাগু = " + g, "লসাগু = " + nums[0] + " × " + nums[1] + " ÷ " + g + " = " + l]
      : [nums.join(", ") + "-এর সবচেয়ে ছোট সাধারণ গুণিতক খুঁজি", "লসাগু = " + l];
    return { kind: "lcm", answer: String(l), steps_bn: steps };
  }

  /* Linear expression in one variable -> {a, b} meaning a*x + b. */
  function parseLinear(s, variable) {
    var toks = [], i = 0;
    s = expandMixed(s.replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-")
      .replace(/²/g, "^2").replace(/\*\*/g, "^")).replace(/\s+/g, "");
    while (i < s.length) {
      var c = s[i];
      if (/[0-9.]/.test(c)) {
        var n = ""; while (i < s.length && /[0-9.]/.test(s[i])) n += s[i++];
        if ((n.match(/\./g) || []).length > 1) throw new Error("malformed");
        toks.push({ t: "num", v: parseFloat(n) });
      } else if (/[a-zA-Z]/.test(c)) { toks.push({ t: "var", v: c.toLowerCase() }); i++; }
      else if ("+-*/^()".indexOf(c) !== -1) { toks.push({ t: c }); i++; }
      else throw new Error("bad");
    }
    var pos = 0;
    function peek() { return toks[pos]; }
    function C(b) { return { a: 0, b: b }; }
    function add(u, v, sign) { return { a: u.a + sign * v.a, b: u.b + sign * v.b }; }
    function mul(u, v) {
      if (u.a !== 0 && v.a !== 0) throw new Error("nonlinear");
      return { a: u.a * v.b + v.a * u.b, b: u.b * v.b };
    }
    function parseExpr() {
      var v = parseTerm();
      while (peek() && (peek().t === "+" || peek().t === "-")) { var op = toks[pos++].t; v = add(v, parseTerm(), op === "+" ? 1 : -1); }
      return v;
    }
    function parseTerm() {
      var v = parseUnary();
      for (;;) {
        var p = peek();
        if (p && (p.t === "*" || p.t === "/")) {
          pos++; var r = parseUnary();
          if (p.t === "*") v = mul(v, r);
          else { if (r.a !== 0) throw new Error("nonlinear"); if (r.b === 0) throw new Error("div0"); v = { a: v.a / r.b, b: v.b / r.b }; }
        } else if (p && (p.t === "(" || p.t === "var" || (p.t === "num" && pos > 0 && (toks[pos - 1].t === ")" || toks[pos - 1].t === "var")))) {
          v = mul(v, parseUnary()); // 2x, 2(x+4), (x+1)2
        } else break;
      }
      return v;
    }
    function parseUnary() {
      if (peek() && peek().t === "-") { pos++; var v = parseUnary(); return { a: -v.a, b: -v.b }; }
      if (peek() && peek().t === "+") { pos++; return parseUnary(); }
      return parsePower();
    }
    function parsePower() {
      var v = parseAtom();
      if (peek() && peek().t === "^") {
        pos++; var e = parseUnary();
        if (e.a !== 0) throw new Error("nonlinear");
        if (v.a === 0) return C(Math.pow(v.b, e.b));
        if (e.b === 1) return v;
        if (e.b === 0) return C(1);
        throw new Error("nonlinear");
      }
      return v;
    }
    function parseAtom() {
      var tk = toks[pos++];
      if (!tk) throw new Error("eof");
      if (tk.t === "num") return C(tk.v);
      if (tk.t === "var") {
        if (tk.v !== variable) throw new Error("multivar");
        return { a: 1, b: 0 };
      }
      if (tk.t === "(") { var v = parseExpr(); if (!toks[pos] || toks[pos].t !== ")") throw new Error("paren"); pos++; return v; }
      throw new Error("bad");
    }
    var v = parseExpr();
    if (pos !== toks.length) throw new Error("trailing");
    return v;
  }
  function coeffText(a, variable) {
    if (a === 1) return variable;
    if (a === -1) return "-" + variable;
    if (Number.isInteger(a)) return a + variable;
    // small fractions read better than decimals for school steps: (1/2)x
    for (var d = 2; d <= 12; d++) if (Math.abs(a * d - Math.round(a * d)) < 1e-9 && Math.round(a * d) !== 0)
      return "(" + Math.round(a * d) + "/" + d + ")" + variable;
    return fmt(a) + variable;
  }
  function solveEquationSegment(seg) {
    var ineq = seg.match(/<=|>=|<|>/);
    var parts = ineq ? seg.split(/<=|>=|<|>/, 2) : seg.split("=");
    if (parts.length !== 2) return null;
    var vars = (seg.match(/[a-zA-Z]/g) || []).map(function (c) { return c.toLowerCase(); });
    var uniq = vars.filter(function (v, i) { return vars.indexOf(v) === i; });
    if (!uniq.length) return null; // numeric equation handled elsewhere
    if (uniq.length > 1) return mathError(ERR.unsupportedEq);
    var variable = uniq[0];
    // simple x^2 = c  ->  x = ±√c
    var sq = seg.replace(/\s+/g, "").match(new RegExp("^" + variable + "\\^2=(-?[\\d.]+)$", "i")) ||
             seg.replace(/\s+/g, "").match(new RegExp("^(-?[\\d.]+)=" + variable + "\\^2$", "i"));
    if (sq && !ineq) {
      var c = parseFloat(sq[1]);
      if (c < 0) return mathError(ERR.domain);
      var root = Math.sqrt(c), rf = fmtVal(root);
      if (root === 0) return { kind: "equation", answer: variable + " = 0", steps_bn: [variable + "^2 = 0", variable + " = 0"] };
      return { kind: "equation", answer: variable + " = ±" + rf.text, approx: rf.approx, steps_bn: [
        variable + "^2 = " + fmt(c),
        variable + " = " + rf.text + " অথবা " + variable + " = -" + rf.text + " (দুটোর বর্গই " + fmt(c) + ")"] };
    }
    var L, R;
    try { L = parseLinear(parts[0], variable); R = parseLinear(parts[1], variable); }
    catch (e) {
      if (e.message === "div0") return mathError(ERR.div0);
      if (e.message === "malformed") return mathError(ERR.malformed);
      return mathError(ERR.unsupportedEq);
    }
    var a = L.a - R.a, d = R.b - L.b; // a*x ? d
    var orig = seg.trim().replace(/\s+/g, " ");
    if (Math.abs(a) < 1e-12) {
      if (ineq) return mathError(ERR.unsupportedEq);
      return mathError(Math.abs(d) < 1e-12
        ? "এই সমীকরণে " + variable + "-এর যেকোনো মানই বসে — একটিমাত্র উত্তর নেই।"
        : "এই সমীকরণের কোনো সমাধান নেই — দুই পক্ষ কখনো সমান হয় না।");
    }
    var x = d / a, xf = fmtVal(x);
    if (ineq) {
      var op = ineq[0];
      if (a < 0) op = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" }[op];
      var isteps = [orig];
      if (Math.abs(a - 1) > 1e-12) isteps.push(coeffText(a, variable) + " " + ineq[0] + " " + fmt(d));
      isteps.push(variable + " " + op + " " + xf.text + (a < 0 ? " (ঋণাত্মক দিয়ে ভাগ করলে চিহ্ন উল্টে যায়)" : ""));
      return { kind: "inequality", answer: variable + " " + op + " " + xf.text, approx: xf.approx, steps_bn: isteps };
    }
    var steps = [orig];
    var mid = coeffText(a, variable) + " = " + fmt(d);
    if (Math.abs(a - 1) > 1e-12 && mid.replace(/\s+/g, "") !== orig.replace(/\s+/g, ""))
      steps.push(mid);
    steps.push(variable + " = " + xf.text);
    return { kind: "equation", answer: variable + " = " + xf.text, approx: xf.approx, steps_bn: steps };
  }

  function solveMath(rawQuery) {
    var q = bnToAscii(rawQuery).trim();
    if (!q) return null;
    var qMath = q.replace(/[×]/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-");
    if (hasMalformedNumber(q) && /[%+\-*/^=×÷−]|কত/.test(q)) return mathError(ERR.malformed);
    var improper = q.match(/(?:^|[^\d.])(\d+)\s+(\d+)\s*\/\s*(\d+)/);
    if (improper && parseInt(improper[2], 10) >= parseInt(improper[3], 10))
      return mathError("মিশ্র ভগ্নাংশে ভগ্নাংশের অংশটা প্রকৃত হতে হয় (লব < হর)। " +
        improper[1] + " " + improper[2] + "/" + improper[3] + " এভাবে লেখা যায় না — আবার লিখে পাঠাও।");
    var pct = solvePercent(q);
    if (pct) return pct;
    var gl = solveGcdLcm(q);
    if (gl) return gl;
    // square root in words: 144 এর বর্গমূল / square root of 144
    var sqrtWord = q.match(new RegExp("(" + NUM + ")\\s*(?:এর\\s*)?বর্গমূল")) ||
                   q.match(new RegExp("বর্গমূল\\s*(?:of\\s*)?(" + NUM + ")")) ||
                   q.match(new RegExp("square root of\\s*(" + NUM + ")", "i"));
    if (sqrtWord) {
      var n = parseFloat(sqrtWord[1]);
      if (n < 0) return mathError(ERR.domain);
      var rf = fmtVal(Math.sqrt(n));
      return { kind: "arithmetic", answer: rf.text, approx: rf.approx,
        steps_bn: ["√" + fmt(n) + " = " + rf.text] };
    }
    // "2 x 3" uses x as multiplication; "2x+6=20" uses x as the variable.
    var work = qMath.replace(/(\d)\s*[xX]\s*(\d)/g, "$1*$2");
    // equation / inequality segment anywhere in the sentence
    // (সমীকরণ: 2x+6=20 must solve, never fall through to the bank)
    var segs = work.match(/[0-9a-zA-Z+\-*/^().\s=<>]+/g) || [];
    var eqSegs = segs.filter(function (s) {
      return /[=<>]/.test(s) && /[a-zA-Z]/.test(s) && (/\d/.test(s) || /^\s*[a-zA-Z]\s*[=<>]/.test(s));
    });
    if (eqSegs.length > 1) return mathError(ERR.unsupportedEq); // simultaneous etc.
    if (eqSegs.length === 1) {
      var seg = eqSegs[0].trim().replace(/^[+*/^\s]+/, "").replace(/[+\-*/^().\s]+$/, function (t) {
        return t.indexOf(")") !== -1 ? t.replace(/[+\-*/^.\s]+$/, "") : "";
      });
      // a trailing "= কত" / "= ?" is a question, not an equation claim
      if (!/=\s*$/.test(seg)) {
        var solved = solveEquationSegment(seg);
        if (solved) return solved;
      }
    }
    // plain arithmetic: strip question filler, the rest must be pure math
    var expr = work
      .replace(/^(কত|মান|হিসাব করো|হিসাব|calculate|what is|how much is|উত্তর)\s*:?\s*/i, "")
      .replace(/\s*(কত হয়|কত হবে|কত|এর মান|মান কত|হিসাব করো|বের করো|উত্তর দাও|please)\s*[?=।]*\s*$/i, "")
      .replace(/\s*=\s*(কত)?\s*\??\s*$/, "")
      .replace(/[?।]+\s*$/, "").trim();
    var isMixedAlone = /^\d+\s+\d+\/\d+$/.test(expr) || /^-\d+\s+\d+\/\d+$/.test(expr);
    if (/^[0-9+\-*/^().%\s|√]+$/.test(expr) || /^[0-9+\-*/^().%\s|]*(sqrt|√)[0-9+\-*/^().%\s|]*$/i.test(expr)) {
      if (!/[+\-*/^%]/.test(expr.replace(/^-/, "")) && !/sqrt|√|\|/.test(expr) && !isMixedAlone)
        return null; // a bare number is not a question
      // numeric equation claim: 5+3=8 (verify, don't just echo)
      return evalArithmetic(expr);
    }
    var numEq = expr.match(/^([0-9+\-*/^().%\s|√]+)=([0-9+\-*/^().%\s|√]+)$/);
    if (numEq) {
      try {
        var lv = evalExprString(numEq[1]), rv = evalExprString(numEq[2]);
        var lf = fmtVal(lv.value), rfv = fmtVal(rv.value);
        var equal = Math.abs(Number(lv.value) - Number(rv.value)) < 1e-9;
        return { kind: "arithmetic", answer: lf.text, approx: lf.approx, steps_bn: [
          numEq[1].trim() + " = " + lf.text,
          equal ? "হ্যাঁ, ঠিক আছে।" : "না — ডান পক্ষে " + rfv.text + " নয়, " + lf.text + " হবে।"] };
      } catch (e) { return arithError(e); }
    }
    return null;
  }
  function arithError(e) {
    if (e.message === "div0") return mathError(ERR.div0);
    if (e.message === "tooBig") return mathError(ERR.tooBig);
    if (e.message === "domain") return mathError(ERR.domain);
    if (e.message === "undef00") return mathError(ERR.undef00);
    if (e.message === "malformed") return mathError(ERR.malformed);
    return null;
  }
  function evalArithmetic(expr) {
    try {
      var r = evalExprString(expr), f = fmtVal(r.value);
      var approx = r.approx || f.approx;
      return { kind: "arithmetic", answer: f.text, approx: approx,
        steps_bn: [expr + (approx ? " ≈ " : " = ") + f.text] };
    } catch (e) { return arithError(e); }
  }

  /* ---------- Bhuler Lab: step equivalence ---------- */
  function normalizeStep(s) {
    var t = bnToAscii(s).toLowerCase()
      .replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-")
      .replace(/\*\*/g, "^").replace(/²/g, "^2").replace(/³/g, "^3").replace(/√/g, "sqrt")
      .replace(/°/g, "degrees").replace(/ডিগ্রি/g, "degrees")
      .replace(/সেন্টিমিটার/g, "cm").replace(/সেমি/g, "cm").replace(/মিটার/g, "m")
      .replace(/গ্রাম/g, "g").replace(/কেজি/g, "kg").replace(/টাকা/g, "taka")
      .replace(/সবচেয়ে\s*ছোট|smallest/g, "min").replace(/সবচেয়ে\s*বড়|largest|biggest/g, "max")
      .replace(/\bঅথবা\b|\bor\b/g, "|or|")
      .replace(/(\d)\s*(?:এবং|and)\s*(?=[\d-])/g, "$1,")
      .replace(/(\d)\s*x\s*(\d)/g, "$1*$2"); // 2x3 multiplies; x alone is the variable
    t = expandMixed(t);
    return t.replace(/[।?]/g, "").replace(/;/g, ",").replace(/^=+\s*/, "").replace(/\s+/g, "");
    // NOTE: ':' and ',' are kept — 2:3 is not 23, and 120,180 is not 120180.
  }
  /* Polynomial in variables: Map monomial-key -> coefficient. "" is constant. */
  function polyConst(c) { var m = new Map(); if (c !== 0) m.set("", c); return m; }
  function polyAdd(u, v, sign) {
    var m = new Map(u);
    v.forEach(function (c, k) { var n = (m.get(k) || 0) + sign * c; if (Math.abs(n) < 1e-12) m.delete(k); else m.set(k, n); });
    return m;
  }
  function monoMul(k1, k2) {
    var parts = {};
    [k1, k2].forEach(function (k) {
      if (!k) return;
      k.split("*").forEach(function (p) {
        var mm = p.match(/^([a-z])(?:\^(-?\d+))?$/); if (!mm) throw new Error("bad");
        parts[mm[1]] = (parts[mm[1]] || 0) + (mm[2] ? parseInt(mm[2], 10) : 1);
      });
    });
    return Object.keys(parts).sort().filter(function (v) { return parts[v] !== 0; })
      .map(function (v) { return parts[v] === 1 ? v : v + "^" + parts[v]; }).join("*");
  }
  function polyMul(u, v) {
    var m = new Map();
    u.forEach(function (c1, k1) { v.forEach(function (c2, k2) {
      var k = monoMul(k1, k2), n = (m.get(k) || 0) + c1 * c2;
      if (Math.abs(n) < 1e-12) m.delete(k); else m.set(k, n);
    }); });
    if (m.size > 60) throw new Error("bad");
    return m;
  }
  function polyScale(u, f) { var m = new Map(); u.forEach(function (c, k) { if (Math.abs(c * f) > 1e-12) m.set(k, c * f); }); return m; }
  function polyDiv(u, v) {
    if (v.size === 0) throw new Error("div0");
    if (v.size === 1 && v.has("")) return polyScale(u, 1 / v.get(""));
    if (v.size === 1) { // divide by a monomial, e.g. x/4 handled above; 6x/3x
      var dk = Array.from(v.keys())[0], dc = v.get(dk), m = new Map();
      u.forEach(function (c, k) {
        var inv = dk.split("*").map(function (p) {
          var mm = p.match(/^([a-z])(?:\^(-?\d+))?$/);
          return mm[1] + "^" + (-(mm[2] ? parseInt(mm[2], 10) : 1));
        }).join("*");
        m.set(monoMul(k, inv), c / dc);
      });
      return m;
    }
    throw new Error("bad");
  }
  function parsePoly(s) {
    var toks = [], i = 0;
    while (i < s.length) {
      var c = s[i];
      if (/[0-9.]/.test(c)) {
        var n = ""; while (i < s.length && /[0-9.]/.test(s[i])) n += s[i++];
        if ((n.match(/\./g) || []).length > 1 || n === ".") throw new Error("bad");
        toks.push({ t: "num", v: parseFloat(n) });
      } else if (s.slice(i, i + 4) === "sqrt") { toks.push({ t: "sqrt" }); i += 4; }
      else if (c === "π") { toks.push({ t: "num", v: Math.PI }); i++; }
      else if (/[a-z]/.test(c)) { toks.push({ t: "var", v: c }); i++; }
      else if ("+-*/^()|".indexOf(c) !== -1) { toks.push({ t: c }); i++; }
      else throw new Error("bad");
    }
    var pos = 0;
    function peek() { return toks[pos]; }
    function parseExpr() {
      var v = parseTerm();
      while (peek() && (peek().t === "+" || peek().t === "-")) { var op = toks[pos++].t; v = polyAdd(v, parseTerm(), op === "+" ? 1 : -1); }
      return v;
    }
    function parseTerm() {
      var v = parseUnary();
      for (;;) {
        var p = peek();
        if (p && (p.t === "*" || p.t === "/")) {
          pos++; var r = parseUnary();
          v = p.t === "*" ? polyMul(v, r) : polyDiv(v, r);
        } else if (p && (p.t === "(" || p.t === "var" || p.t === "sqrt" ||
                   (p.t === "num" && pos > 0 && (toks[pos - 1].t === ")" || toks[pos - 1].t === "var")))) {
          v = polyMul(v, parseUnary());
        } else break;
      }
      return v;
    }
    function parseUnary() {
      if (peek() && peek().t === "-") { pos++; return polyScale(parseUnary(), -1); }
      if (peek() && peek().t === "+") { pos++; return parseUnary(); }
      return parsePower();
    }
    function parsePower() {
      var v = parseAtom();
      if (peek() && peek().t === "^") {
        pos++; var e = parseUnary();
        if (!(e.size <= 1 && (e.has("") || e.size === 0))) throw new Error("bad");
        var exp = e.get("") || 0;
        if (v.size <= 1 && (v.has("") || v.size === 0)) return polyConst(Math.pow(v.get("") || 0, exp));
        if (!Number.isInteger(exp) || exp < 0 || exp > 6) throw new Error("bad");
        var r = polyConst(1);
        for (var k = 0; k < exp; k++) r = polyMul(r, v);
        return r;
      }
      return v;
    }
    function parseAtom() {
      var tk = toks[pos++];
      if (!tk) throw new Error("bad");
      if (tk.t === "num") return polyConst(tk.v);
      if (tk.t === "var") { var m = new Map(); m.set(tk.v, 1); return m; }
      if (tk.t === "sqrt") {
        var a = parseAtom();
        if (!(a.size <= 1 && (a.has("") || a.size === 0))) throw new Error("bad");
        var n = a.get("") || 0;
        if (n < 0) throw new Error("bad");
        return polyConst(Math.sqrt(n));
      }
      if (tk.t === "(") { var v = parseExpr(); if (!toks[pos] || toks[pos].t !== ")") throw new Error("bad"); pos++; return v; }
      if (tk.t === "|") {
        var w = parseExpr(); if (!toks[pos] || toks[pos].t !== "|") throw new Error("bad"); pos++;
        if (!(w.size <= 1 && (w.has("") || w.size === 0))) throw new Error("bad");
        return polyConst(Math.abs(w.get("") || 0));
      }
      throw new Error("bad");
    }
    var v = parseExpr();
    if (pos !== toks.length) throw new Error("bad");
    return v;
  }
  var UNIT_FACTOR = { mm: ["len", 0.1], cm: ["len", 1], m: ["len", 100], km: ["len", 100000],
    "cm^2": ["area", 1], "m^2": ["area", 10000], "cm^3": ["vol", 1], "m^3": ["vol", 1000000],
    g: ["mass", 1], kg: ["mass", 1000] };
  function splitUnit(s) {
    var m = s.match(/(cm\^2|cm\^3|m\^2|m\^3|degrees|degree|cm|mm|km|kg|taka|%|m|g)$/);
    if (m && s.length > m[1].length && /[0-9)]/.test(s[s.length - m[1].length - 1]))
      return { expr: s.slice(0, -m[1].length), unit: m[1] === "degree" ? "degrees" : m[1] };
    return { expr: s, unit: null };
  }
  function parseSide(s) {
    var u = splitUnit(s);
    return { poly: parsePoly(u.expr), unit: u.unit };
  }
  function constVal(side) {
    if (side.poly.size === 0) return 0;
    if (side.poly.size === 1 && side.poly.has("")) return side.poly.get("");
    return null;
  }
  function baseVal(side) { // constant converted to base unit, or null
    var c = constVal(side);
    if (c === null) return null;
    var f = side.unit && UNIT_FACTOR[side.unit];
    return f ? c * f[1] : c;
  }
  function polyEq(u, v) {
    var keys = {};
    u.forEach(function (_, k) { keys[k] = 1; }); v.forEach(function (_, k) { keys[k] = 1; });
    return Object.keys(keys).every(function (k) {
      return Math.abs((u.get(k) || 0) - (v.get(k) || 0)) < 1e-9 * Math.max(1, Math.abs(u.get(k) || 0), Math.abs(v.get(k) || 0));
    });
  }
  function sideEq(a, b) {
    if (a.unit && b.unit && a.unit !== b.unit) {
      var fa = UNIT_FACTOR[a.unit], fb = UNIT_FACTOR[b.unit];
      if (!fa || !fb || fa[0] !== fb[0]) return false;
      var va = baseVal(a), vb = baseVal(b);
      return va !== null && vb !== null && Math.abs(va - vb) < 1e-9 * Math.max(1, Math.abs(va));
    }
    return polyEq(a.poly, b.poly);
  }
  /* Parse a student/expected step into a comparable structure, or null. */
  function parseStep(raw) {
    var s = normalizeStep(raw);
    if (!s) return null;
    try {
      if (s.indexOf("|or|") !== -1 || s.indexOf("±") !== -1) {
        var parts = s.indexOf("|or|") !== -1 ? s.split("|or|")
          : [s.replace("±", ""), s.replace("±", "-").replace(/=-/, "=-").replace(/^-\(/, "-(")];
        if (s.indexOf("±") !== -1 && s.indexOf("|or|") === -1) {
          // x=±7 -> x=7 , x=-7 ; ±7 -> 7 , -7
          var eqAt = s.indexOf("=");
          parts = eqAt !== -1
            ? [s.slice(0, eqAt + 1) + s.slice(eqAt + 1).replace("±", ""),
               s.slice(0, eqAt + 1) + "-" + s.slice(eqAt + 1).replace("±", "")]
            : [s.replace("±", ""), "-" + s.replace("±", "")];
        }
        return { type: "set", items: parts.map(function (p) { return parseStep(p); }) };
      }
      if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) && s.split(",").length > 2)
        return { type: "value", side: parseSide(s.replace(/,/g, "")) }; // 1,000,000
      if (s.indexOf(",") !== -1) {
        var items = s.split(",").map(function (p) { return parseStep(p); });
        if (items.some(function (x) { return !x; })) return null;
        return { type: "list", items: items };
      }
      if (/<=|>=|<|>/.test(s)) {
        var ops = s.match(/<=|>=|<|>/g), sides = s.split(/<=|>=|<|>/).map(parseSide);
        return { type: "ineq", ops: ops, sides: sides };
      }
      if (s.indexOf(":") !== -1 && s.indexOf("=") === -1) {
        return { type: "ratio", sides: s.split(":").map(parseSide) };
      }
      if (s.indexOf("=") !== -1) {
        var rawSides = s.split("=");
        // drop a word label: উত্তর=70 / answer=70 (but keep min=/max= distinct)
        if (rawSides.length === 2 && /^[a-z\u0980-\u09ff]{2,}$/.test(rawSides[0]) &&
            rawSides[0] !== "min" && rawSides[0] !== "max")
          return { type: "value", side: parseSide(rawSides[1]) };
        var eqSides = rawSides.map(function (p) {
          if (p.indexOf(":") !== -1) return { ratio: p.split(":").map(parseSide) };
          return parseSide(p);
        });
        return { type: "equation", sides: eqSides };
      }
      return { type: "value", side: parseSide(s) };
    } catch (e) { return null; }
  }
  function ratioEq(aSides, bSides) {
    if (aSides.length !== bSides.length) return false;
    var av = aSides.map(constVal), bv = bSides.map(constVal);
    if (av.some(function (v) { return v === null; }) || bv.some(function (v) { return v === null; })) return false;
    // proportional: a_i * b_0 == b_i * a_0 for all i (2:3 == 4:6, but 2:3 != 23)
    return av.every(function (v, i) { return Math.abs(v * bv[0] - bv[i] * av[0]) < 1e-9; });
  }
  function equationEq(a, b) {
    var aRatio = a.sides.some(function (s) { return s.ratio; });
    var bRatio = b.sides.some(function (s) { return s.ratio; });
    if (aRatio || bRatio) {
      return a.sides.length === b.sides.length && a.sides.every(function (s, i) {
        var o = b.sides[i];
        if (s.ratio && o.ratio) return ratioEq(s.ratio, o.ratio);
        if (!s.ratio && !o.ratio) return sideEq(s, o);
        return false;
      });
    }
    var aConst = a.sides.every(function (s) { return constVal(s) !== null; });
    var bConst = b.sides.every(function (s) { return constVal(s) !== null; });
    if (aConst && bConst) {
      // true numeric equations are NOT all equal: 1+1=2 does not match 50+60=110.
      // Every side value of each must appear among the other's side values.
      var av = a.sides.map(baseVal), bv = b.sides.map(baseVal);
      var has = function (arr, v) { return arr.some(function (x) { return Math.abs(x - v) < 1e-9 * Math.max(1, Math.abs(v)); }); };
      return av.every(function (v) { return has(bv, v); }) && bv.every(function (v) { return has(av, v); });
    }
    if (a.sides.length === 2 && b.sides.length === 2) {
      // variable equations: equivalent iff (LHS-RHS) are scalar multiples
      // (x=8 == 8=x == x=15-7 == 2x=16), with compatible units.
      var da = polyAdd(a.sides[0].poly, a.sides[1].poly, -1);
      var db = polyAdd(b.sides[0].poly, b.sides[1].poly, -1);
      var keys = {}; da.forEach(function (_, k) { keys[k] = 1; }); db.forEach(function (_, k) { keys[k] = 1; });
      var ks = Object.keys(keys);
      if (!ks.length) return false;
      var ratio = null;
      for (var i = 0; i < ks.length; i++) {
        var va = da.get(ks[i]) || 0, vb = db.get(ks[i]) || 0;
        if (Math.abs(va) < 1e-12 || Math.abs(vb) < 1e-12) { if (Math.abs(va - vb) > 1e-9) return false; continue; }
        var r = va / vb;
        if (ratio === null) ratio = r;
        else if (Math.abs(r - ratio) > 1e-9) return false;
      }
      return ratio !== null && Math.abs(ratio) > 1e-12;
    }
    // chain vs single etc.: every side must match some side of the other
    return a.sides.every(function (s) { return b.sides.some(function (o) { return sideEq(s, o); }); }) &&
           b.sides.every(function (s) { return a.sides.some(function (o) { return sideEq(s, o); }); });
  }
  function parsedEq(a, b) {
    if (!a || !b) return false;
    if (a.type === "set" || b.type === "set") {
      var as = a.type === "set" ? a.items : [a], bs = b.type === "set" ? b.items : [b];
      return as.length === bs.length && as.every(function (x) {
        return bs.some(function (y) { return parsedEq(x, y); });
      });
    }
    if (a.type === "list" || b.type === "list") {
      if (a.type !== "list" || b.type !== "list" || a.items.length !== b.items.length) return false;
      var ordered = a.items.every(function (x, i) { return parsedEq(x, b.items[i]); });
      if (ordered) return true;
      // assignment lists may be reordered: y=4,x=6 == x=6,y=4
      return a.items.every(function (x) { return x.type === "equation"; }) &&
             a.items.every(function (x) { return b.items.some(function (y) { return parsedEq(x, y); }); });
    }
    if (a.type === "ratio" || b.type === "ratio")
      return a.type === "ratio" && b.type === "ratio" && ratioEq(a.sides, b.sides);
    if (a.type === "ineq" || b.type === "ineq") {
      if (a.type !== "ineq" || b.type !== "ineq" || a.sides.length !== b.sides.length) return false;
      var flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" };
      var sameDir = a.ops.every(function (op, i) { return op === b.ops[i]; }) &&
        a.sides.every(function (s, i) { return sideEq(s, b.sides[i]); });
      var revDir = a.ops.every(function (op, i) { return flip[op] === b.ops[b.ops.length - 1 - i]; }) &&
        a.sides.every(function (s, i) { return sideEq(s, b.sides[b.sides.length - 1 - i]); });
      return sameDir || revDir;
    }
    if (a.type === "equation" && b.type === "equation") return equationEq(a, b);
    if (a.type === "value" && b.type === "value") return sideEq(a.side, b.side);
    // bare value vs equation: matches only the result side. Matching the
    // left side too would make a wrong step (1/2+1/3=2/5) "equal" the
    // final answer 5/6 just because its left side has that value.
    var val = a.type === "value" ? a : b, eq = a.type === "equation" ? a : b;
    if (val.type === "value" && eq.type === "equation") {
      var last = eq.sides[eq.sides.length - 1];
      return !last.ratio && sideEq(val.side, last);
    }
    return false;
  }
  function stepMatches(student, expected) {
    var a = normalizeStep(student), b = normalizeStep(expected);
    if (!a || !b) return false;
    if (a === b) return true;
    return parsedEq(parseStep(student), parseStep(expected));
  }
  /* Is this student step at least a true statement? (for shortened solutions) */
  function stepIsTrue(raw) {
    var p = parseStep(raw);
    if (!p) return false;
    if (p.type === "equation") {
      if (p.sides.some(function (s) { return s.ratio; })) return false;
      var first = p.sides[0];
      return p.sides.every(function (s) { return sideEq(first, s); });
    }
    if (p.type === "ineq") {
      var vals = p.sides.map(baseVal);
      if (vals.some(function (v) { return v === null; })) return false;
      return p.ops.every(function (op, i) {
        return op === "<" ? vals[i] < vals[i + 1] : op === ">" ? vals[i] > vals[i + 1] :
               op === "<=" ? vals[i] <= vals[i + 1] : vals[i] >= vals[i + 1];
      });
    }
    return false;
  }

  /* Has the student actually reached the final answer, in final form?
     An intermediate true equation whose value equals the answer
     (1/2+1/3=3/6+2/6, x=15-7, x+7=15) is progress, not the finish. */
  function matchesFinal(step, scenario) {
    var fin = parseStep(scenario.finalAnswer), st = parseStep(step);
    if (!fin || !st) return stepMatches(step, scenario.finalAnswer);
    if (fin.type === "set" || fin.type === "list" || fin.type === "ratio" || fin.type === "ineq") {
      if (parsedEq(st, fin)) return true;
      if (st.type === "equation" && fin.type === "ratio") {
        var last = st.sides[st.sides.length - 1];
        return !!last.ratio && ratioEq(last.ratio, fin.sides);
      }
      return false;
    }
    if (!stepMatches(step, scenario.finalAnswer)) return false;
    if (st.type === "value") return true;
    if (st.type !== "equation") return false;
    if (fin.type === "equation") {
      // final form is var = constant (either way round): 8=x, x=8.0
      var pureVar = function (side) {
        return !side.ratio && side.poly.size === 1 &&
          Array.from(side.poly.keys())[0].length === 1 && side.poly.get(Array.from(side.poly.keys())[0]) === 1;
      };
      var isConst = function (side) { return !side.ratio && constVal(side) !== null; };
      return st.sides.length === 2 &&
        ((pureVar(st.sides[0]) && isConst(st.sides[1])) ||
         (isConst(st.sides[0]) && pureVar(st.sides[1])));
    }
    // bare final answer: equation must end in the final form itself
    // (…=5/6, …=7x-2, …=70°) or a plain decimal/integer result (…=0.6),
    // not an unsimplified expression (…=3/6+2/6, …=18/30 for 3/5)
    var rhs = normalizeStep(step).split("=").pop();
    if (rhs === normalizeStep(scenario.finalAnswer)) return true;
    return /^-?[\d.]+(degrees|cm\^2|cm\^3|cm|mm|km|kg|taka|%|m|g)?$/.test(rhs);
  }
  function checkSteps(scenario, studentSteps) {
    var steps = (studentSteps || []).map(function (s) { return String(s).trim(); })
      .filter(function (s) { return s.length > 0; });
    if (!steps.length) return { status: "empty" };
    var correct = scenario.correctSteps || [];
    // components written on separate lines: "x=7" + "x=-7", or "120" + "180"
    if (steps.length > 1 &&
        (stepMatches(steps.join(" or "), scenario.finalAnswer) ||
         stepMatches(steps.join(", "), scenario.finalAnswer)))
      return shortenedResult(steps.length, correct.length);
    var pointer = 0, skipped = 0, finalReached = false, matchedCount = 0;
    var finParsed = parseStep(scenario.finalAnswer);
    var finParts = finParsed && (finParsed.type === "list" || finParsed.type === "set")
      ? String(scenario.finalAnswer).split(/,|\bor\b|অথবা/).map(function (x) { return x.trim(); })
      : null;
    var finSeen = finParts ? finParts.map(function () { return false; }) : null;
    for (var i = 0; i < steps.length; i++) {
      var step = steps[i];
      var matchAt = -1;
      for (var j = finalReached ? 0 : pointer; j < correct.length; j++)
        if (stepMatches(step, correct[j])) { matchAt = j; break; }
      var isFinal = matchesFinal(step, scenario);
      if (isFinal && matchAt !== -1 && matchAt < correct.length - 1) {
        // an earlier correct step whose value already equals the answer
        // (3*6=18 before the sign step, 180-110=70 before "= 70°") is
        // progress, not the finish — unless its result is in final form
        // while the earlier step's result was not.
        var rhsOf = function (x) { return normalizeStep(x).split("=").pop(); };
        if (normalizeStep(step) === normalizeStep(correct[matchAt]) ||
            (rhsOf(step) === rhsOf(correct[matchAt]) && rhsOf(step) !== rhsOf(scenario.finalAnswer)))
          isFinal = false;
      }
      if (matchAt === -1 && !isFinal) {
        // known common mistake? (checked before generic truth: x=7 alone for
        // x^2=49 is a known incomplete answer, not a correct step)
        var known = null;
        (scenario.mistakes || []).forEach(function (m) {
          if (!known && stepMatches(step, m.wrongStep)) known = m;
        });
        if (known) return { status: "mistake", stepIndex: i, studentStep: step,
                             mistake: known, expectedStep: correct[pointer] };
        if (finalReached)
          return { status: "extra", stepIndex: i, studentStep: step };
        if (stepIsTrue(step)) {
          // a true intermediate statement in their own form, e.g. 3/6+2/6=5/6
          matchedCount++;
          continue;
        }
        return { status: "unknown-step", stepIndex: i, studentStep: step, expectedStep: correct[pointer] };
      }
      if (matchAt > pointer) skipped += matchAt - pointer;
      if (matchAt !== -1) pointer = matchAt + 1;
      matchedCount++;
      if (finParts) finParts.forEach(function (part, pi) {
        if (matchesFinal(step, { finalAnswer: part })) finSeen[pi] = true;
      });
      if (isFinal || (finSeen && finSeen.every(function (x) { return x; }))) {
        finalReached = true; pointer = correct.length;
      }
    }
    if (finalReached) {
      if (skipped > 0 || steps.length < correct.length) return shortenedResult(steps.length, correct.length);
      return { status: "correct", correct: true };
    }
    return { status: "incomplete", doneSteps: Math.max(pointer, matchedCount), totalSteps: correct.length };
  }
  function shortenedResult(done, total) {
    return { status: "correct-shortened", correct: true, shortened: true,
      doneSteps: done, totalSteps: total,
      message_bn: "উত্তর ঠিক আছে! তবে মাঝের ধাপ বাদ গেছে — পরীক্ষায় পুরো ধাপ লিখলে তবেই পুরো নম্বর পাবে।",
      message_en: "Correct answer! But intermediate steps are missing — write every step to get full exam marks." };
  }

  /* ---------- Ask: math first, then verified bank, honest refusal ---------- */
  var REFUSAL_BN = "এটা এখনো আমার যাচাই করা তালিকায় নেই। আমি মনগড়া উত্তর দেব না — ভুল শেখার চেয়ে না জানা ভালো। বইয়ের অধ্যায়টা দেখো, বা শিক্ষককে জিজ্ঞেস করো।";
  function ask(query, banks) {
    var q = String(query || "");
    // no live data: forecasts/current facts are refused, not bank-matched
    if (/আগামীকাল|কালকে.*(হবে|বৃষ্টি)|tomorrow|will it rain|আজকের আবহাওয়া/.test(q))
      return { source: "refusal", message_bn: REFUSAL_BN };
    var math = solveMath(q);
    if (math) return { source: "math", math: math };
    var qt = meaningfulTokens(q);
    var definition = /মানে কী|মানে কি|কাকে বলে|কী বোঝায়|what is|define|definition|meaning of/i.test(q) ||
                     qt.length === 1 || normalizeText(q).indexOf("%") !== -1 && qt.length <= 1;
    if (definition && banks.concepts && banks.concepts.length) {
      var chits = searchBank(banks.concepts, q, 3, { strict: true, preferConcepts: true });
      if (chits.length) return { source: "verified", hits: chits };
      if (qt.length === 1) {
        // single topic word with no concept: only a distinctive bank keyword
        var all1 = [].concat(banks.ghorer || [], banks.bhuler || []);
        var hits1 = searchBank(all1, q, 3, { strict: true });
        if (hits1.length) return { source: "verified", hits: hits1 };
        return { source: "refusal", message_bn: REFUSAL_BN };
      }
    }
    var all = [].concat(banks.ghorer || [], banks.bhuler || [], banks.concepts || []);
    var hits = searchBank(all, q, 3, { strict: true, preferConcepts: definition });
    if (hits.length) return { source: "verified", hits: hits };
    return { source: "refusal", message_bn: REFUSAL_BN };
  }

  var api = { bnToAscii: bnToAscii, normalizeText: normalizeText, normalizeStep: normalizeStep,
    searchBank: searchBank, checkSteps: checkSteps, stepMatches: stepMatches,
    solveMath: solveMath, ask: ask, REFUSAL_BN: REFUSAL_BN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.VorniqTutor = api;
})(typeof window !== "undefined" ? window : globalThis);
