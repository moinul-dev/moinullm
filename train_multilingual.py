#!/usr/bin/env python3
"""Multilingual continued-pretraining stage for MoinulLM.

Starts from the Bangla pretrained checkpoint and trains on a mix of
Bangla (replay, to protect quality) + English/Hindi/Urdu/Arabic Wikipedia
slices (CC BY-SA 4.0, see data/multi_stats.json), tokenized with the
existing byte-BPE tokenizer. Writes checkpoints/multi.pt (+ multi_best.pt)
and data/multi_train.json with per-language val loss and real samples.
The pure Bangla checkpoint is never overwritten.

Usage: python train_multilingual.py [--init checkpoints/best.pt] [--steps 700]
"""
import argparse
import json
import math
import os
import time

import numpy as np
import torch
from tokenizers import Tokenizer

from model import CONFIG, MoinulLM

ROOT = os.path.dirname(os.path.abspath(__file__))
# batch composition per step (16 total): Bangla replay is the largest share
MIX = {"bn": 10, "en": 6}  # pivot: HI/UR/AR frozen, Bangla+English only
PROMPTS = {"bn": "বাংলা", "en": "Bangladesh is"}
VAL_TOKENS = 20000


def load_lang(lang):
    if lang == "bn":
        return (np.fromfile(os.path.join(ROOT, "data", "train.bin"), dtype=np.uint16),
                np.fromfile(os.path.join(ROOT, "data", "val.bin"), dtype=np.uint16))
    data = np.fromfile(os.path.join(ROOT, "data", "multi", f"{lang}.bin"),
                       dtype=np.uint16)
    return data[:-VAL_TOKENS], data[-VAL_TOKENS:]


def get_batch(data, batch, ctx, gen):
    ix = torch.randint(0, len(data) - ctx - 1, (batch,), generator=gen)
    x = torch.stack([torch.from_numpy(data[i:i + ctx].astype(np.int64)) for i in ix])
    y = torch.stack([torch.from_numpy(data[i + 1:i + ctx + 1].astype(np.int64)) for i in ix])
    return x, y


@torch.no_grad()
def val_loss(model, data, ctx, batches=8):
    gen = torch.Generator().manual_seed(555)
    model.eval()
    losses = []
    for _ in range(batches):
        x, y = get_batch(data, 8, ctx, gen)
        _, loss = model(x, y)
        losses.append(loss.item())
    model.train()
    return round(sum(losses) / len(losses), 4)


@torch.no_grad()
def samples(model, tok, step):
    out = []
    for lang, prompt in PROMPTS.items():
        torch.manual_seed(4321 + step)
        ids = torch.tensor([tok.encode(prompt).ids], dtype=torch.long)
        gen = model.generate(ids, max_new=60, temperature=0.8, top_k=40)
        out.append({"lang": lang, "step": step, "prompt": prompt,
                    "text": tok.decode(gen[0].tolist(),
                                       skip_special_tokens=True).strip()})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--init", default="checkpoints/best.pt")
    ap.add_argument("--steps", type=int, default=700)
    ap.add_argument("--lr", type=float, default=4e-4)
    ap.add_argument("--threads", type=int, default=4)
    args = ap.parse_args()
    torch.set_num_threads(args.threads)
    ctx = CONFIG["context"]
    tok = Tokenizer.from_file(os.path.join(ROOT, "data", "tokenizer.json"))
    data = {lang: load_lang(lang) for lang in MIX}

    model = MoinulLM(**CONFIG)
    ck = torch.load(os.path.join(ROOT, args.init),
                    map_location="cpu", weights_only=False)
    model.load_state_dict(ck["model"])
    print(f"init {args.init} pretrain step {ck.get('step')} "
          f"val {ck.get('val_loss')}", flush=True)

    val_start = {lang: val_loss(model, data[lang][1], ctx) for lang in MIX}
    print("val start", val_start, flush=True)
    all_samples = samples(model, tok, 0)

    opt = torch.optim.AdamW(model.parameters(), lr=args.lr,
                            weight_decay=0.01, betas=(0.9, 0.95))
    gen = torch.Generator().manual_seed(123)
    warmup = 30

    def lr_at(step):
        if step < warmup:
            return args.lr * (step + 1) / warmup
        prog = min(1.0, (step - warmup) / max(1, args.steps - warmup))
        return args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))

    def save(name, step, val):
        torch.save({"model": model.state_dict(), "multi_step": step,
                    "multi_val": val, "init": args.init,
                    "pretrain_step": ck.get("step")},
                   os.path.join(ROOT, "checkpoints", name))

    model.train()
    best_avg, best_step = float("inf"), 0
    start, recent = time.time(), []
    for step in range(1, args.steps + 1):
        for g in opt.param_groups:
            g["lr"] = lr_at(step - 1)
        xs, ys = [], []
        for lang, n in MIX.items():
            x, y = get_batch(data[lang][0], n, ctx, gen)
            xs.append(x)
            ys.append(y)
        x, y = torch.cat(xs), torch.cat(ys)
        with torch.autocast("cpu", dtype=torch.bfloat16):
            _, loss = model(x, y)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
        recent.append(loss.item())
        if step % 100 == 0 or step == args.steps:
            val = {lang: val_loss(model, data[lang][1], ctx) for lang in MIX}
            avg = sum(val.values()) / len(val)
            print(f"multi step {step}/{args.steps} loss "
                  f"{sum(recent[-100:]) / len(recent[-100:]):.4f} val {val} "
                  f"avg {avg:.4f} elapsed {time.time() - start:.0f}s", flush=True)
            if avg < best_avg:
                best_avg, best_step = avg, step
                save("multi_best.pt", step, val)
            if step in (350, args.steps):
                all_samples.extend(samples(model, tok, step))
    val_end = {lang: val_loss(model, data[lang][1], ctx) for lang in MIX}
    save("multi.pt", args.steps, val_end)
    meta = {"init": args.init, "pretrain_step": ck.get("step"),
            "multi_steps": args.steps, "mix_per_batch16": MIX,
            "val_start": val_start, "val_end": val_end,
            "best_step": best_step, "best_avg_val": round(best_avg, 4),
            "elapsed_sec": round(time.time() - start, 1),
            "samples": all_samples}
    with open(os.path.join(ROOT, "data", "multi_train.json"), "w",
              encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    print("DONE", json.dumps({k: v for k, v in meta.items() if k != "samples"},
                             ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
