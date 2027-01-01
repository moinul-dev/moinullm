/* Vorniq Tutor core — verified content + rule-based math. No model-generated answers.
   Works in browser (window.VorniqTutor) and Node (module.exports) for tests. */
(function (global) {
  "use strict";
  var BN = "০১২৩৪৫৬৭৮৯";
  function bnToAscii(s) {
    return String(s == null ? "" : s).replace(/[০-৯]/g, function (d) { return String(BN.indexOf(d)); });
  }
  function normalizeText(s) {
    return bnToAscii(s).toLowerCase()
      .replace(/[×x]/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-")
      .replace(/[?!।,;:()"']/g, " ").replace(/\s+/g, " ").trim();
  }
  function normalizeStep(s) {
    return bnToAscii(s).toLowerCase()
      .replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–—]/g, "-")
      .replace(/(\d)\s*x\s*(\d)/g, "$1*$2") // 2x3 means multiply; x alone is the variable
      .replace(/[।,;:]/g, "").replace(/^=+\s*/, "").replace(/\s+/g, "")
      .replace(/\*\*/g, "^").replace(/²/g, "^2").replace(/³/g, "^3");
  }
  function tokens(s) {
    return normalizeText(s).split(" ").filter(function (t) { return t.length > 1; });
  }

  /* ---------- verified-bank search ---------- */
  function scoreItem(item, qTokens, qNorm) {
    var hay = normalizeText([
      item.question_bn, item.question_banglish, item.problem_bn, item.problem_banglish,
      item.title_bn, item.concept, item.topic, (item.keywords || []).join(" ")
    ].join(" "));
    var score = 0, matched = 0;
    (item.keywords || []).forEach(function (k) {
      var kn = normalizeText(k);
      if (kn && qNorm.indexOf(kn) !== -1) score += 4;
    });
    qTokens.forEach(function (t) { if (hay.indexOf(t) !== -1) { score += 1; matched++; } });
    return { score: score, matched: matched };
  }
  function searchBank(items, query, limit) {
    var qNorm = normalizeText(query), qTokens = tokens(query);
    if (!qTokens.length) return [];
    return items.map(function (it) {
        var r = scoreItem(it, qTokens, qNorm);
        return { item: it, score: r.score, matched: r.matched };
      })
      .filter(function (r) { return r.score >= 3 && (r.matched >= 2 || qTokens.length <= 2); })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, limit || 5);
  }

  /* ---------- Bhuler Lab: first wrong step ---------- */
  function stepMatches(student, expected) {
    var a = normalizeStep(student), b = normalizeStep(expected);
    if (!a || !b) return false;
    if (a === b) return true;
    // student wrote the full line, expected is the right-hand side (or vice versa)
    var aRhs = a.indexOf("=") !== -1 ? a.split("=").pop() : a;
    var bRhs = b.indexOf("=") !== -1 ? b.split("=").pop() : b;
    // bare answer (no '=') may match the other side's right-hand side;
    // two full equations must match entirely (same RHS alone is NOT a match)
    if (a.indexOf("=") === -1 && b.indexOf("=") !== -1) return a === bRhs;
    if (b.indexOf("=") === -1 && a.indexOf("=") !== -1) return b === aRhs;
    return false;
  }
  function checkSteps(scenario, studentSteps) {
    var steps = (studentSteps || []).map(function (s) { return String(s).trim(); })
      .filter(function (s) { return s.length > 0; });
    if (!steps.length) return { status: "empty" };
    for (var i = 0; i < steps.length; i++) {
      var expected = scenario.correctSteps[i];
      if (expected === undefined) {
        // extra step beyond the solution: ok only if it restates the final answer
        if (stepMatches(steps[i], scenario.finalAnswer)) continue;
        return { status: "extra", stepIndex: i, studentStep: steps[i] };
      }
      if (stepMatches(steps[i], expected)) continue;
      // known common mistake?
      var known = null;
      (scenario.mistakes || []).forEach(function (m) {
        if (!known && stepMatches(steps[i], m.wrongStep)) known = m;
      });
      if (known) return { status: "mistake", stepIndex: i, studentStep: steps[i], mistake: known, expectedStep: expected };
      // maybe they skipped ahead to a later correct step
      var skipped = scenario.correctSteps.some(function (cs, j) { return j > i && stepMatches(steps[i], cs); });
      return { status: skipped ? "skipped" : "unknown-step", stepIndex: i, studentStep: steps[i], expectedStep: expected };
    }
    if (steps.length < scenario.correctSteps.length)
      return { status: "incomplete", doneSteps: steps.length, totalSteps: scenario.correctSteps.length };
    return { status: "correct" };
  }

  /* ---------- rule-based math (deterministic, no eval) ---------- */
  function tokenizeExpr(s) {
    var out = [], i = 0;
    s = bnToAscii(s).replace(/×/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/\s+/g, "");
    while (i < s.length) {
      var c = s[i];
      if (/[0-9.]/.test(c)) {
        var n = "";
        while (i < s.length && /[0-9.]/.test(s[i])) n += s[i++];
        out.push({ t: "num", v: parseFloat(n) });
      } else if ("+-*/^()%".indexOf(c) !== -1) { out.push({ t: c }); i++; }
      else return null;
    }
    return out;
  }
  function evalTokens(toks) {
    var pos = 0;
    function peek() { return toks[pos]; }
    function parseExpr() {
      var v = parseTerm();
      while (peek() && (peek().t === "+" || peek().t === "-")) {
        var op = toks[pos++].t, r = parseTerm();
        v = op === "+" ? v + r : v - r;
      }
      return v;
    }
    function parseTerm() {
      var v = parseFactor();
      while (peek() && (peek().t === "*" || peek().t === "/")) {
        var op = toks[pos++].t, r = parseFactor();
        if (op === "/" && r === 0) throw new Error("div0");
        v = op === "*" ? v * r : v / r;
      }
      return v;
    }
    function parseFactor() {
      var v = parseUnary();
      if (peek() && peek().t === "^") { pos++; v = Math.pow(v, parseFactor()); }
      if (peek() && peek().t === "%") { pos++; v = v / 100; }
      return v;
    }
    function parseUnary() {
      if (peek() && peek().t === "-") { pos++; return -parseUnary(); }
      if (peek() && peek().t === "+") { pos++; return parseUnary(); }
      return parseAtom();
    }
    function parseAtom() {
      var tk = toks[pos++];
      if (!tk) throw new Error("eof");
      if (tk.t === "num") return tk.v;
      if (tk.t === "(") { var v = parseExpr(); if (!toks[pos] || toks[pos].t !== ")") throw new Error("paren"); pos++; return v; }
      throw new Error("bad");
    }
    var v = parseExpr();
    if (pos !== toks.length) throw new Error("trailing");
    return v;
  }
  function fmt(n) {
    if (!isFinite(n)) return String(n);
    var r = Math.round(n * 1000000) / 1000000;
    return String(r);
  }
  function solveMath(rawQuery) {
    var q = bnToAscii(rawQuery).trim();
    // percentage: "200 এর 15%" / "15% of 200" / "200 er 15%"
    var mA = q.match(/([\d.]+)\s*(?:এর|er|of)\s*([\d.]+)\s*%/);
    var mB = mA ? null : q.match(/([\d.]+)\s*%\s*(?:of|এর|er)\s*([\d.]+)/);
    var m = mA || mB;
    if (m) {
      var whole, pct;
      if (mB) { pct = parseFloat(m[1]); whole = parseFloat(m[2]); }
      else { whole = parseFloat(m[1]); pct = parseFloat(m[2]); }
      var ans = whole * pct / 100;
      return { kind: "percentage", answer: fmt(ans),
        steps_bn: [whole + " এর " + pct + "% মানে " + whole + " × " + pct + "/100", "= " + fmt(ans)] };
    }
    // linear equation ax + b = c  (x only, one side)
    var eq = q.replace(/\s+/g, "").match(/^(-?[\d.]*)(x)([+-][\d.]+)?=(-?[\d.]+)$/i);
    if (eq) {
      var a = eq[1] === "" || eq[1] === undefined ? 1 : eq[1] === "-" ? -1 : parseFloat(eq[1]);
      var b = eq[3] ? parseFloat(eq[3]) : 0, c = parseFloat(eq[4]);
      if (a === 0) return null;
      var x = (c - b) / a;
      var steps = [];
      if (b !== 0) steps.push(a + "x = " + c + (b > 0 ? " - " + b : " + " + Math.abs(b)) + " = " + fmt(c - b));
      if (a !== 1) steps.push("x = " + fmt(c - b) + " ÷ " + a);
      steps.push("x = " + fmt(x));
      return { kind: "equation", answer: "x = " + fmt(x), steps_bn: steps };
    }
    // plain arithmetic expression (must contain an operator, only math chars)
    var expr = q.replace(/^(কত|মান|হিসাব|calculate|what is)\s*/i, "").replace(/[?=।]+$/, "").trim();
    if (/^[0-9+\-*/^().%\s×÷]+$/.test(expr) && /[+\-*/^%]/.test(expr.replace(/^-/, ""))) {
      try {
        var toks = tokenizeExpr(expr);
        if (!toks) return null;
        var v = evalTokens(toks);
        return { kind: "arithmetic", answer: fmt(v), steps_bn: [expr + " = " + fmt(v)] };
      } catch (e) {
        if (e.message === "div0")
          return { kind: "error", answer: null, steps_bn: ["শূন্য দিয়ে ভাগ করা যায় না।"] };
        return null;
      }
    }
    return null;
  }

  /* ---------- Ask: verified first, honest refusal ---------- */
  var REFUSAL_BN = "এটা এখনো আমার যাচাই করা তালিকায় নেই। আমি মনগড়া উত্তর দেব না — ভুল শেখার চেয়ে না জানা ভালো। বইয়ের অধ্যায়টা দেখো, বা শিক্ষককে জিজ্ঞেস করো।";
  function ask(query, banks) {
    var math = solveMath(query);
    if (math) return { source: "math", math: math };
    var all = [].concat(banks.ghorer || [], banks.bhuler || [], banks.concepts || []);
    var hits = searchBank(all, query, 3);
    if (hits.length) return { source: "verified", hits: hits };
    return { source: "refusal", message_bn: REFUSAL_BN };
  }

  var api = { bnToAscii: bnToAscii, normalizeText: normalizeText, normalizeStep: normalizeStep,
    searchBank: searchBank, checkSteps: checkSteps, stepMatches: stepMatches,
    solveMath: solveMath, ask: ask, REFUSAL_BN: REFUSAL_BN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.VorniqTutor = api;
})(typeof window !== "undefined" ? window : globalThis);
