#!/usr/bin/env python3
"""Generate text from the latest MoinulLM checkpoint.

Usage: python generate.py "বাংলা" [--tokens 80] [--temperature 0.8]
"""
import argparse
import os

import torch
from tokenizers import Tokenizer

from model import CONFIG, MoinulLM

ROOT = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt", nargs="?", default="বাংলা")
    ap.add_argument("--tokens", type=int, default=80)
    ap.add_argument("--temperature", type=float, default=0.8)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--checkpoint", default="checkpoints/latest.pt")
    ap.add_argument("--qa", action="store_true",
                    help="ask a question using the QA fine-tuned checkpoint")
    args = ap.parse_args()
    if args.qa and args.checkpoint == "checkpoints/latest.pt":
        args.checkpoint = "checkpoints/qa_best.pt"

    tok = Tokenizer.from_file(os.path.join(ROOT, "data", "tokenizer.json"))
    model = MoinulLM(**CONFIG)
    ck = torch.load(os.path.join(ROOT, args.checkpoint),
                    map_location="cpu", weights_only=False)
    model.load_state_dict(ck["model"])
    print(f"[checkpoint {args.checkpoint} step {ck.get('step', ck.get('qa_step'))}]")
    if args.qa:
        from eval_qa import answer
        print(answer(model, tok, args.prompt))
        return
    torch.manual_seed(args.seed)
    ids = torch.tensor([tok.encode(args.prompt).ids], dtype=torch.long)
    out = model.generate(ids, max_new=args.tokens, temperature=args.temperature)
    print(tok.decode(out[0].tolist(), skip_special_tokens=True))


if __name__ == "__main__":
    main()
