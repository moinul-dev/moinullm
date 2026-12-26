#!/usr/bin/env python3
"""QA fine-tuning stage for MoinulLM.

Teaches the pretrained model the format:
    প্রশ্ন: ...\\nউত্তর: ...<eos>
Loss is computed only on the answer tokens. A small replay of Bangla
Wikipedia batches is mixed in so general Bangla does not collapse.
The pure pretrained checkpoint is kept untouched; this writes qa_*.pt.

Usage: python finetune_qa.py [--init checkpoints/best.pt] [--steps 700]
"""
import argparse
import json
import math
import os
import random
import time

import numpy as np
import torch
import torch.nn.functional as F
from tokenizers import Tokenizer

from model import CONFIG, MoinulLM
from qa_data import FORMATS

ROOT = os.path.dirname(os.path.abspath(__file__))
EOS, PAD = 2, 0


def encode_pair(tok, q, a, lang="bn"):
    qw, aw = FORMATS.get(lang, FORMATS["bn"])
    prompt = tok.encode(f"{qw}: {q}\n{aw}:").ids
    answer = tok.encode(f" {a}").ids + [EOS]
    return prompt + answer, len(prompt)


def make_batch(items, tok):
    enc = [encode_pair(tok, p["q"], p["a"], p.get("lang", "bn")) for p in items]
    maxlen = max(len(ids) for ids, _ in enc)
    x = torch.full((len(enc), maxlen), PAD, dtype=torch.long)
    y = torch.full((len(enc), maxlen), -100, dtype=torch.long)
    for i, (ids, plen) in enumerate(enc):
        x[i, :len(ids)] = torch.tensor(ids)
        # predict answer tokens (positions plen..end) from previous token
        y[i, plen - 1:len(ids) - 1] = torch.tensor(ids[plen:])
    return x, y


@torch.no_grad()
def qa_val_loss(model, items, tok):
    model.eval()
    losses = []
    for i in range(0, len(items), 16):
        x, y = make_batch(items[i:i + 16], tok)
        logits, _ = model(x)
        losses.append(F.cross_entropy(
            logits.view(-1, logits.size(-1)), y.view(-1),
            ignore_index=-100).item())
    model.train()
    return sum(losses) / len(losses)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--init", default="checkpoints/best.pt")
    ap.add_argument("--steps", type=int, default=700)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--lr", type=float, default=3e-4)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--extra", default=None, help="extra correction jsonl")
    ap.add_argument("--out-prefix", default="qa")
    ap.add_argument("--meta-out", default="data/qa_finetune.json")
    args = ap.parse_args()
    torch.set_num_threads(args.threads)
    rng = random.Random(7)

    tok = Tokenizer.from_file(os.path.join(ROOT, "data", "tokenizer.json"))
    pairs = [json.loads(l) for l in open(
        os.path.join(ROOT, "data", "qa_train.jsonl"), encoding="utf-8")]
    rng.shuffle(pairs)
    val_items, train_items = pairs[:100], pairs[100:]
    if args.extra:
        extra = [json.loads(l) for l in open(
            os.path.join(ROOT, args.extra), encoding="utf-8")]
        train_items = train_items + extra * 3  # emphasise corrections
        print(f"correction pairs added: {len(extra)} (x3)", flush=True)
    # Up-weight non-arithmetic pairs so facts/chat are not drowned out.
    weights = [10.0 if p["cat"] in ("mirror", "switch", "bhuler-lab",
                                    "ghorer-lab", "keno-hoy") else
               8.0 if p.get("lang") == "banglish" else
               12.0 if p.get("lang", "bn") != "bn" else
               (1.0 if p["cat"] == "arithmetic" else 4.0) for p in train_items]
    wiki = np.fromfile(os.path.join(ROOT, "data", "train.bin"), dtype=np.uint16)
    gen = torch.Generator().manual_seed(99)

    model = MoinulLM(**CONFIG)
    init_path = os.path.join(ROOT, args.init)
    ck = torch.load(init_path, map_location="cpu", weights_only=False)
    model.load_state_dict(ck["model"])
    print(f"init from {args.init} (pretrain step {ck.get('step')}, "
          f"loss {ck.get('loss_now')}, val {ck.get('val_loss')})", flush=True)
    print(f"qa train {len(train_items)} val {len(val_items)}", flush=True)

    opt = torch.optim.AdamW(model.parameters(), lr=args.lr,
                            weight_decay=0.01, betas=(0.9, 0.95))
    warmup = 30

    def lr_at(step):
        if step < warmup:
            return args.lr * (step + 1) / warmup
        prog = min(1.0, (step - warmup) / max(1, args.steps - warmup))
        return args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))

    def save(name, step, val):
        torch.save({"model": model.state_dict(), "qa_step": step,
                    "qa_val_loss": val, "init": args.init,
                    "pretrain_step": ck.get("step")},
                   os.path.join(ROOT, "checkpoints", name))

    model.train()
    best_val, best_step = float("inf"), 0
    start = time.time()
    recent = []
    for step in range(1, args.steps + 1):
        for g in opt.param_groups:
            g["lr"] = lr_at(step - 1)
        items = rng.choices(train_items, weights=weights, k=args.batch)
        x, y = make_batch(items, tok)
        with torch.autocast("cpu", dtype=torch.bfloat16):
            logits, _ = model(x)
            loss = F.cross_entropy(logits.view(-1, logits.size(-1)),
                                   y.view(-1), ignore_index=-100)
        if step % 5 == 0:  # wiki replay, small weight
            ctx = CONFIG["context"]
            ix = torch.randint(0, len(wiki) - ctx - 1, (8,), generator=gen)
            wx = torch.stack([torch.from_numpy(
                wiki[i:i + ctx].astype(np.int64)) for i in ix])
            wy = torch.stack([torch.from_numpy(
                wiki[i + 1:i + ctx + 1].astype(np.int64)) for i in ix])
            with torch.autocast("cpu", dtype=torch.bfloat16):
                _, wiki_loss = model(wx, wy)
            loss = loss + 0.3 * wiki_loss
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        recent.append(loss.item())
        if step % 50 == 0 or step == args.steps:
            val = qa_val_loss(model, val_items, tok)
            print(f"qa step {step}/{args.steps} loss "
                  f"{sum(recent[-50:]) / len(recent[-50:]):.4f} "
                  f"val {val:.4f} lr {lr_at(step):.2e} "
                  f"elapsed {time.time() - start:.0f}s", flush=True)
            if val < best_val:
                best_val, best_step = val, step
                save(f"{args.out_prefix}_best.pt", step, round(val, 4))
    save(f"{args.out_prefix}_latest.pt", args.steps, round(best_val, 4))
    meta = {"init": args.init, "pretrain_step": ck.get("step"),
            "qa_steps": args.steps, "qa_best_step": best_step,
            "qa_best_val_loss": round(best_val, 4),
            "qa_train_pairs": len(train_items), "qa_val_pairs": len(val_items),
            "elapsed_sec": round(time.time() - start, 1)}
    with open(os.path.join(ROOT, args.meta_out), "w",
              encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print("DONE", json.dumps(meta, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
