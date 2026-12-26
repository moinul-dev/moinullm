#!/usr/bin/env python3
"""Held-out QA evaluation: greedy answers, verbatim, keyword-scored.

Usage: python eval_qa.py [--checkpoint checkpoints/qa_best.pt]
Writes data/qa_eval.json with every question, the model's exact answer,
and whether an expected keyword appeared. No cherry-picking.
"""
import argparse
import json
import os

import torch
from tokenizers import Tokenizer

from model import CONFIG, MoinulLM
from qa_data import FORMATS

ROOT = os.path.dirname(os.path.abspath(__file__))
EOS = 2


@torch.no_grad()
def answer(model, tok, question, max_new=48, lang="bn"):
    model.eval()
    qw, aw = FORMATS.get(lang, FORMATS["bn"])
    ids = tok.encode(f"{qw}: {question}\n{aw}:").ids
    out = list(ids)
    for _ in range(max_new):
        x = torch.tensor([out[-CONFIG["context"]:]], dtype=torch.long)
        logits, _ = model(x)
        nxt = int(torch.argmax(logits[0, -1]))
        if nxt == EOS:
            break
        out.append(nxt)
    text = tok.decode(out[len(ids):], skip_special_tokens=True).strip()
    # Cut anything after a new question the model may have started.
    return text.split(qw + ":")[0].strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--checkpoint", default="checkpoints/qa_best.pt")
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--test", default="data/qa_test.jsonl")
    ap.add_argument("--out", default="data/qa_eval.json")
    args = ap.parse_args()
    torch.set_num_threads(args.threads)

    tok = Tokenizer.from_file(os.path.join(ROOT, "data", "tokenizer.json"))
    model = MoinulLM(**CONFIG)
    ck = torch.load(os.path.join(ROOT, args.checkpoint),
                    map_location="cpu", weights_only=False)
    model.load_state_dict(ck["model"])
    print(f"checkpoint {args.checkpoint} qa_step={ck.get('qa_step')} "
          f"qa_val={ck.get('qa_val_loss')}")

    tests = [json.loads(l) for l in open(
        os.path.join(ROOT, args.test), encoding="utf-8")]
    results, by_cat = [], {}
    for t in tests:
        ans = answer(model, tok, t["q"], lang=t.get("lang", "bn"))
        ok = bool(t["expect"]) and any(k in ans for k in t["expect"])
        results.append({"q": t["q"], "answer": ans, "expect": t["expect"],
                        "cat": t["cat"], "band": t.get("band"), "lang": t.get("lang", "bn"),
                        "expect_text": t.get("correct", ""), "keyword_hit": ok})
        c = by_cat.setdefault(t["cat"], {"hit": 0, "total": 0})
        c["total"] += 1
        c["hit"] += int(ok)
        print(f"[{t['cat']}] {'OK ' if ok else 'MISS'} Q: {t['q']}\n"
              f"      A: {ans}")
    scored = [r for r in results if r["expect"]]
    summary = {"checkpoint": args.checkpoint,
               "keyword_hits": sum(r["keyword_hit"] for r in scored),
               "scored_questions": len(scored),
               "by_category": by_cat, "results": results}
    with open(os.path.join(ROOT, args.out), "w",
              encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print(f"SUMMARY keyword hits {summary['keyword_hits']}/"
          f"{summary['scored_questions']} by_cat={by_cat}")


if __name__ == "__main__":
    main()
