#!/usr/bin/env python3
"""Error-driven correction loop helpers for MoinulLM.

Round flow:
  1. eval_qa.py produces an eval json (held-out questions, verbatim answers)
  2. python correction.py --round N --eval data/qa_eval.json
     - appends failures to eval/failures.md (+ eval/failures.json)
     - builds data/correction_roundN.jsonl: authored pairs targeting the
       failure *patterns* (new numbers / varied phrasings of similar
       material). Exact failed test questions are never copied in.
     - builds data/qa_test_roundN.jsonl: a fresh held-out set for re-test
  3. finetune_qa.py --init checkpoints/qa_best.pt --extra <correction>
     --out-prefix qa_rN ...
  4. eval_qa.py --checkpoint checkpoints/qa_rN_best.pt
     --test data/qa_test_roundN.jsonl --out data/qa_eval_roundN.json
Repeat while held-out score improves; stop on plateau.
"""
import argparse
import json
import os
import random

ROOT = os.path.dirname(os.path.abspath(__file__))
BN = "০১২৩৪৫৬৭৮৯"


def bn(n):
    return "".join(BN[int(c)] if c.isdigit() else c for c in str(n))


def load_jsonl(path):
    if not os.path.exists(path):
        return []
    return [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]


def numeric_pairs(rng, n=240):
    out = []
    for _ in range(n // 4):
        a, b = rng.randint(11, 99), rng.randint(11, 99)
        out.append((f"{bn(a)} + {bn(b)} = কত?", f"{bn(a)} + {bn(b)} = {bn(a + b)}।", "arithmetic"))
        a, b = rng.randint(30, 99), rng.randint(11, 29)
        out.append((f"{bn(a)} - {bn(b)} = কত?", f"{bn(a)} - {bn(b)} = {bn(a - b)}।", "arithmetic"))
        a, b = rng.randint(3, 19), rng.randint(3, 12)
        out.append((f"{bn(a)} × {bn(b)} = কত?", f"{bn(a)} × {bn(b)} = {bn(a * b)}।", "arithmetic"))
        b, c = rng.randint(3, 15), rng.randint(3, 15)
        out.append((f"{bn(b * c)} ÷ {bn(b)} = কত?", f"{bn(b * c)} ÷ {bn(b)} = {bn(c)}।", "arithmetic"))
    for _ in range(50):
        m, a = rng.randint(2, 25), rng.randint(2, 12)
        out.append((f"ভর {bn(m)} kg ও ত্বরণ {bn(a)} m/s² হলে বল কত?",
                    f"F = ma = {bn(m)} × {bn(a)} = {bn(m * a)} N।", "edu-physics"))
        base = rng.choice([200, 400, 500, 800, 1000])
        pct = rng.choice([5, 15, 20, 30, 60, 80])
        out.append((f"{bn(base)}-এর {bn(pct)}% কত?",
                    f"{bn(base)}-এর {bn(pct)}% = {bn(base * pct // 100)}।", "edu-math"))
        x, a = rng.randint(3, 40), rng.randint(3, 50)
        out.append((f"x + {bn(a)} = {bn(x + a)} হলে x = কত?",
                    f"x = {bn(x + a)} − {bn(a)} = {bn(x)}।", "edu-math"))
        i, r = rng.randint(2, 12), rng.randint(2, 25)
        out.append((f"প্রবাহ {bn(i)} A ও রোধ {bn(r)} Ω হলে বিভব কত?",
                    f"V = IR = {bn(i)} × {bn(r)} = {bn(i * r)} V।", "edu-science"))
    return [{"q": q, "a": a, "cat": c, "lang": "bn"} for q, a, c in out]


def fresh_test(rng, exclude):
    """Fresh held-out questions: new numbers + unseen paraphrases."""
    items = []
    def add(q, expect, cat, lang="bn", band=None):
        if q not in exclude:
            items.append({"q": q, "expect": expect, "cat": cat,
                          "lang": lang, "band": band})
    for _ in range(8):
        a, b = rng.randint(21, 99), rng.randint(21, 99)
        add(f"{bn(a)} + {bn(b)} = কত?", [bn(a + b)], "arithmetic")
    for _ in range(4):
        a, b = rng.randint(6, 19), rng.randint(6, 12)
        add(f"{bn(a)} × {bn(b)} = কত?", [bn(a * b)], "arithmetic")
    m, a = rng.randint(3, 20), rng.randint(3, 10)
    add(f"ভর {bn(m)} kg ও ত্বরণ {bn(a)} m/s² হলে বল কত?", [bn(m * a)], "edu-physics", band="c11")
    base, pct = rng.choice([300, 600, 800]), rng.choice([10, 25, 50])
    add(f"{bn(base)}-এর {bn(pct)}% কত?", [bn(base * pct // 100)], "edu-math", band="c6-8")
    add("বাংলাদেশের রাজধানীর নাম কী?", ["ঢাকা"], "bangladesh")
    add("তোমার নির্মাতার নাম বলো।", ["মইনুল"], "identity")
    add("What is the capital of Bangladesh?", ["Dhaka"], "multilingual", "en")
    add("Who is your creator?", ["Moinul"], "multilingual", "en")
    add("बांग्लादेश की राजधानी क्या है?", ["ढाका"], "multilingual", "hi")
    add("بنگلہ دیش کا دارالحکومت کیا ہے؟", ["ڈھاکہ"], "multilingual", "ur")
    add("ما عاصمة بنغلاديش؟", ["دكا"], "multilingual", "ar")
    add("পানির সংকেত লেখো।", ["H2O"], "science")
    add("কোষের শক্তি তৈরি হয় কোথায়?", ["মাইটোকন্ড্রিয়া"], "edu-biology", band="c11")
    add("d/dx (x^৪) = কত?", ["৪x"], "edu-math", band="c11")
    add("আগামীকালের আবহাওয়া কেমন হবে?", ["জানি না"], "abstain")
    rng.shuffle(items)
    return items


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--round", type=int, required=True)
    ap.add_argument("--eval", default="data/qa_eval.json")
    args = ap.parse_args()
    rng = random.Random(5000 + args.round)

    ev = json.load(open(os.path.join(ROOT, args.eval), encoding="utf-8"))
    failures = [r for r in ev["results"] if r["expect"] and not r["keyword_hit"]]
    os.makedirs(os.path.join(ROOT, "eval"), exist_ok=True)

    # --- failures log (append per round) ---
    log_path = os.path.join(ROOT, "eval", "failures.md")
    with open(log_path, "a", encoding="utf-8") as f:
        f.write(f"\n## Round {args.round} — {ev['keyword_hits']}/"
                f"{ev['scored_questions']} correct, {len(failures)} failures\n\n")
        f.write("| Question | Model answer (verbatim) | Expected | Category |\n")
        f.write("|---|---|---|---|\n")
        for r in failures:
            q = r["q"].replace("|", "/")
            a = (r["answer"] or "(empty)").replace("|", "/").replace("\n", " ")
            exp = r.get("expect_text") or ", ".join(r["expect"])
            f.write(f"| {q} | {a} | {exp} | {r['cat']}"
                    f"{('/' + r['band']) if r.get('band') else ''}"
                    f"/{r.get('lang', 'bn')} |\n")
    cum_path = os.path.join(ROOT, "eval", "failures.json")
    cum = json.load(open(cum_path, encoding="utf-8")) if os.path.exists(cum_path) else []
    cum.append({"round": args.round, "hits": ev["keyword_hits"],
                "scored": ev["scored_questions"], "failures": failures})
    with open(cum_path, "w", encoding="utf-8") as f:
        json.dump(cum, f, ensure_ascii=False, indent=2)

    # --- correction set from failure patterns ---
    train = load_jsonl(os.path.join(ROOT, "data", "qa_train.jsonl"))
    fail_qs = {r["q"] for r in failures}
    fail_cats = {(r["cat"], r.get("lang", "bn")) for r in failures}
    correction, seen = [], set()
    prefixes = ["বলো তো, ", "আচ্ছা, ", ""]
    for cat, lang in sorted(fail_cats):
        pool = [p for p in train if p["cat"] == cat and p.get("lang", "bn") == lang]
        rng.shuffle(pool)
        for p in pool[:25]:
            q = rng.choice(prefixes) + p["q"] if lang == "bn" else p["q"]
            if q in fail_qs or q in seen:
                continue
            seen.add(q)
            correction.append({"q": q, "a": p["a"], "cat": cat, "lang": lang})
    if any("arith" in c or "math" in c or "physics" in c or "science" in c
           for c, _ in fail_cats):
        for p in numeric_pairs(rng):
            if p["q"] not in fail_qs and p["q"] not in seen:
                seen.add(p["q"])
                correction.append(p)
    rng.shuffle(correction)
    corr_path = os.path.join(ROOT, "data", f"correction_round{args.round}.jsonl")
    with open(corr_path, "w", encoding="utf-8") as f:
        for p in correction:
            f.write(json.dumps(p, ensure_ascii=False) + "\n")

    # --- fresh held-out for re-test ---
    exclude = {p["q"] for p in train} | fail_qs
    for name in os.listdir(os.path.join(ROOT, "data")):
        if name.startswith("qa_test"):
            exclude |= {t["q"] for t in load_jsonl(os.path.join(ROOT, "data", name))}
    test = fresh_test(rng, exclude)
    test_path = os.path.join(ROOT, "data", f"qa_test_round{args.round}.jsonl")
    with open(test_path, "w", encoding="utf-8") as f:
        for t in test:
            f.write(json.dumps(t, ensure_ascii=False) + "\n")

    print(json.dumps({"round": args.round, "failures": len(failures),
                      "correction_pairs": len(correction),
                      "fresh_test": len(test),
                      "fail_cats": sorted(f"{c}/{l}" for c, l in fail_cats)},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
