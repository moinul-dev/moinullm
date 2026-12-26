#!/usr/bin/env python3
"""Train MoinulLM on CPU with resumable checkpoints and an honest status.json.

Examples:
  python train.py --steps 800                 # fresh bounded run
  python train.py --steps 3000 --resume       # continue from latest checkpoint
Every number written to site/status.json comes from this run's real logs.
"""
import argparse
import json
import math
import os
import time
from datetime import datetime, timezone

import numpy as np
import torch
from tokenizers import Tokenizer

from model import CONFIG, MoinulLM, count_params

ROOT = os.path.dirname(os.path.abspath(__file__))
PROMPTS = ["বাংলা", "ঢাকা"]


def load_bin(name):
    return np.fromfile(os.path.join(ROOT, "data", name), dtype=np.uint16)


def get_batch(data, batch, ctx, gen):
    ix = torch.randint(0, len(data) - ctx - 1, (batch,), generator=gen)
    x = torch.stack([torch.from_numpy(data[i:i + ctx].astype(np.int64)) for i in ix])
    y = torch.stack([torch.from_numpy(data[i + 1:i + ctx + 1].astype(np.int64)) for i in ix])
    return x, y


@torch.no_grad()
def val_loss(model, data, ctx, batches=10):
    gen = torch.Generator().manual_seed(999)
    model.eval()
    losses = []
    for _ in range(batches):
        x, y = get_batch(data, 8, ctx, gen)
        _, loss = model(x, y)
        losses.append(loss.item())
    model.train()
    return sum(losses) / len(losses)


def make_samples(model, tok, step):
    out = []
    for prompt in PROMPTS:
        torch.manual_seed(1234 + step)
        ids = torch.tensor([tok.encode(prompt).ids], dtype=torch.long)
        gen = model.generate(ids, max_new=70, temperature=0.8, top_k=40)
        text = tok.decode(gen[0].tolist(), skip_special_tokens=True)
        out.append({"step": step, "prompt": prompt, "text": text.strip()})
    return out


def write_status(path, state, status):
    payload = {
        "model": {"name": "MoinulLM", "params": state["params"],
                  "vocab": CONFIG["vocab"], "layers": CONFIG["layers"],
                  "d_model": CONFIG["d_model"], "context": CONFIG["context"]},
        "data": state["data_stats"],
        "training": {
            "status": status,
            "step": state["step"],
            "target_steps": state["target_steps"],
            "loss_start": state["loss_start"],
            "loss_now": state["loss_now"],
            "val_loss": state.get("val_loss"),
            "tokens_per_sec": round(state["tokens_per_sec"], 1),
            "tokens_trained": state["tokens_trained"],
            "elapsed_sec": round(state["elapsed"], 1),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        },
        "history": state["history"],
        "samples": state["samples"],
    }
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--steps", type=int, default=800, help="total target steps (including resumed)")
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--lr", type=float, default=2e-3)
    ap.add_argument("--resume-lr", type=float, default=5e-4,
                    help="peak LR when resuming (gentle cosine decay to 10%%); "
                         "the first 800-step run ended at lr=2e-4, so resuming "
                         "at the fresh-run schedule would jump LR ~8.6x")
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--sample-every", type=int, default=200)
    ap.add_argument("--save-every", type=int, default=100)
    ap.add_argument("--threads", type=int, default=4)
    args = ap.parse_args()

    torch.set_num_threads(args.threads)
    ctx = CONFIG["context"]
    train_data, val_data = load_bin("train.bin"), load_bin("val.bin")
    tok = Tokenizer.from_file(os.path.join(ROOT, "data", "tokenizer.json"))
    with open(os.path.join(ROOT, "data", "stats.json"), encoding="utf-8") as f:
        data_stats = json.load(f)

    model = MoinulLM(**CONFIG)
    params = count_params(model)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=0.01,
                            betas=(0.9, 0.95))
    ckpt_path = os.path.join(ROOT, "checkpoints", "latest.pt")
    os.makedirs(os.path.dirname(ckpt_path), exist_ok=True)
    status_path = os.path.join(ROOT, "site", "status.json")

    state = {"params": params, "data_stats": data_stats, "step": 0,
             "target_steps": args.steps, "loss_start": None, "loss_now": None,
             "val_loss": None, "tokens_per_sec": 0.0, "tokens_trained": 0,
             "elapsed": 0.0, "history": [], "samples": []}

    if args.resume and os.path.exists(ckpt_path):
        ck = torch.load(ckpt_path, map_location="cpu", weights_only=False)
        model.load_state_dict(ck["model"])
        opt.load_state_dict(ck["optimizer"])
        for k in ("step", "loss_start", "loss_now", "val_loss",
                  "tokens_trained", "elapsed", "history", "samples"):
            state[k] = ck[k]
        print(f"resumed at step {state['step']}", flush=True)
    else:
        # Honest "before" samples from the untrained model.
        state["samples"] = make_samples(model, tok, 0)
        state["val_loss"] = round(val_loss(model, val_data, ctx), 4)
        print(f"untrained val_loss={state['val_loss']}", flush=True)

    gen = torch.Generator().manual_seed(42 + state["step"])
    warmup = 50
    resume_from = state["step"] if args.resume else 0
    elapsed_base = state["elapsed"]
    run_start = time.time()
    tokens_this_run = 0
    recent = []
    best_val = state["val_loss"] if state["val_loss"] is not None else float("inf")
    best_step = state["step"]

    def lr_at(step):
        if resume_from:
            # Gentle restart: cosine from --resume-lr down to 10% of it over
            # the remaining steps. No warmup, no big LR jump.
            prog = min(1.0, (step - resume_from) / max(1, args.steps - resume_from))
            return args.resume_lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))
        if step < warmup:
            return args.lr * (step + 1) / warmup
        prog = min(1.0, (step - warmup) / max(1, args.steps - warmup))
        return args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * prog)))

    def save(path=None):
        torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(),
                    **{k: state[k] for k in ("step", "loss_start", "loss_now",
                       "val_loss", "tokens_trained", "elapsed", "history", "samples")}},
                   path or ckpt_path)

    model.train()
    while state["step"] < args.steps:
        step = state["step"]
        for g in opt.param_groups:
            g["lr"] = lr_at(step)
        x, y = get_batch(train_data, args.batch, ctx, gen)
        with torch.autocast("cpu", dtype=torch.bfloat16):
            _, loss = model(x, y)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()

        state["step"] += 1
        tokens_this_run += args.batch * ctx
        state["tokens_trained"] += args.batch * ctx
        recent.append(loss.item())
        if state["loss_start"] is None:
            state["loss_start"] = round(loss.item(), 4)

        if state["step"] % 10 == 0 or state["step"] == args.steps:
            avg = sum(recent[-10:]) / len(recent[-10:])
            state["loss_now"] = round(avg, 4)
            state["history"].append({"step": state["step"], "loss": round(avg, 4)})
            elapsed_run = time.time() - run_start
            state["tokens_per_sec"] = tokens_this_run / max(elapsed_run, 1e-9)
            state["elapsed"] = elapsed_base + elapsed_run
            print(f"step {state['step']}/{args.steps} loss {avg:.4f} "
                  f"tok/s {state['tokens_per_sec']:.0f} elapsed {elapsed_run:.0f}s", flush=True)
            write_status(status_path, state, "training")

        if state["step"] % args.sample_every == 0 or state["step"] == args.steps:
            state["samples"].extend(make_samples(model, tok, state["step"]))
            state["val_loss"] = round(val_loss(model, val_data, ctx), 4)
            print(f"  samples+val at {state['step']}: val_loss={state['val_loss']} "
                  f"lr={lr_at(state['step']):.2e}", flush=True)
            if state["val_loss"] < best_val:
                best_val, best_step = state["val_loss"], state["step"]
                save(os.path.join(ROOT, "checkpoints", "best.pt"))
                print(f"  new best val {best_val} at step {best_step} -> best.pt", flush=True)
            write_status(status_path, state, "training")
        if state["step"] % args.save_every == 0 or state["step"] == args.steps:
            save()

    state["elapsed"] = elapsed_base + (time.time() - run_start)
    save()
    write_status(status_path, state, "paused")
    print(f"DONE step={state['step']} loss {state['loss_start']} -> {state['loss_now']} "
          f"val={state['val_loss']} best_val={best_val}@{best_step} "
          f"tok/s={state['tokens_per_sec']:.0f} params={params:,}", flush=True)


if __name__ == "__main__":
    main()
