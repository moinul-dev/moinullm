#!/usr/bin/env python3
"""Merge real training/QA/multilingual logs into site/status.json and fill
README.md / MODEL_CARD.md / PITCH.md placeholders from those logs only."""
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))


def load(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return json.load(f)


def main():
    status = load("site/status.json")
    qa_stats = load("data/qa_stats.json")
    qa_ft = load("data/qa_finetune.json")
    qa_eval = load("data/qa_eval.json")
    multi = load("data/multi_train.json") if os.path.exists(
        os.path.join(ROOT, "data", "multi_train.json")) else None
    multi_stats = load("data/multi_stats.json") if multi else {}

    # Pick dashboard QA examples: mix of correct and wrong, across languages.
    results = qa_eval["results"]
    examples = []
    for lang, quota in (("bn", 3), ("en", 2), ("hi", 1), ("ur", 1), ("ar", 1)):
        pool = [r for r in results if r.get("lang") == lang]
        hits = [r for r in pool if r["keyword_hit"]]
        misses = [r for r in pool if not r["keyword_hit"]]
        picked = []
        if hits:
            picked.append(hits[0])
        if misses and len(picked) < quota:
            picked.append(misses[0])
        for r in hits[1:] + misses[1:]:
            if len(picked) >= quota:
                break
            picked.append(r)
        examples.extend(picked[:quota])

    by_lang = {}
    for r in results:
        if not r["expect"]:
            continue
        c = by_lang.setdefault(r.get("lang", "bn"), {"hit": 0, "total": 0})
        c["total"] += 1
        c["hit"] += int(r["keyword_hit"])

    # Final published state: training finished, not the stale 800-step pause.
    status["training"]["status"] = "done"
    status["qa"] = {
        "train_pairs": qa_stats["train_pairs"],
        "languages": qa_stats["languages"],
        "source": qa_stats["source"],
        "finetune_steps": qa_ft["qa_steps"],
        "best_val_loss": qa_ft["qa_best_val_loss"],
        "keyword_hits": qa_eval["keyword_hits"],
        "scored_questions": qa_eval["scored_questions"],
        "by_language": by_lang,
        "examples": examples,
    }
    if multi:
        status["multilingual"] = {
            "steps": multi["multi_steps"],
            "mix_per_batch16": multi["mix_per_batch16"],
            "val_start": multi["val_start"],
            "val_end": multi["val_end"],
            "data": multi_stats,
            "samples": multi["samples"],
        }
    with open(os.path.join(ROOT, "site", "status.json"), "w",
              encoding="utf-8") as f:
        json.dump(status, f, ensure_ascii=False, indent=2)

    tr = status["training"]
    eval_summary = (
        f"Held-out QA test ({qa_eval['scored_questions']} scored questions "
        f"never seen in training, greedy decoding): "
        f"**{qa_eval['keyword_hits']}/{qa_eval['scored_questions']}** answers "
        f"contained the expected answer. By language: " +
        ", ".join(f"{k} {v['hit']}/{v['total']}" for k, v in
                  sorted(by_lang.items())) + ".")
    multi_val = (", ".join(
        f"{k} {multi['val_start'][k]:.2f} → {multi['val_end'][k]:.2f}"
        for k in ("bn", "en") if k in multi["val_end"])
        if multi else "English stage not run yet")
    repl = {
        "__PRETRAIN_STEPS__": f"{tr['step']:,}",
        "__PRETRAIN_TOKENS__": f"{tr['tokens_trained']:,}",
        "__PRETRAIN_LOSS__": f"{tr['loss_now']:.3f}",
        "__PRETRAIN_VAL__": f"{tr['val_loss']:.3f}",
        "__MULTI_STEPS__": f"{multi['multi_steps']:,}" if multi else "0",
        "__MULTI_VAL__": multi_val,
        "__QA_PAIRS__": f"{qa_stats['train_pairs']:,}",
        "__QA_STEPS__": f"{qa_ft['qa_steps']:,}",
        "__QA_EVAL_SUMMARY__": eval_summary,
    }
    for name in ("README.md", "MODEL_CARD.md", "PITCH.md",
                 "promo/APPLICATION_DRAFT.md"):
        path = os.path.join(ROOT, name)
        text = open(path, encoding="utf-8").read()
        for k, v in repl.items():
            text = text.replace(k, v)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    print(json.dumps({"training": tr, "qa_hits": qa_eval["keyword_hits"],
                      "qa_scored": qa_eval["scored_questions"],
                      "by_language": by_lang, "multi_val_end": multi["val_end"] if multi else None},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
