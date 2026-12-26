# Model Card — Vorniq

**The Bangla-first study model: ask in Banglish, get answers in your language — with Bhuler Lab (find my mistake) and Ghorer Lab (home experiments). Built for Bangladesh's curriculum, usable worldwide.**

**Author:** Moinul Islam · **Studio:** [Moinul Studio](https://moinul-studio.pages.dev)
**Demo:** https://moinullm.pages.dev · **Code:** https://github.com/moinul-dev/moinullm

## What it is

Vorniq is a tiny Bangla-first multilingual language model trained **from
scratch** by one person on a free CPU — no GPU cluster, no pretrained
weights, no borrowed API. It exists as a learning project and an honest
proof that the full pipeline (data → tokenizer → pretraining →
multilingual stage → QA fine-tuning → evaluation) can be built end to end
at $0 training cost.

## Architecture

| | |
|---|---|
| Parameters | 13,579,392 (~13.6M) |
| Type | Decoder-only transformer, written from scratch in PyTorch |
| Layers / width / heads | 5 / d_model 384 / 6 |
| Context | 256 tokens |
| Tokenizer | Own byte-level BPE, 12,000 vocab (trained on Bangla; represents EN/HI/UR/AR losslessly at ~1 char/token) |
| Embeddings | Tied input/output |

## Training stages

1. **Bangla pretraining** — Bangla Wikipedia slice (CC BY-SA 4.0),
   10,000 steps, 40,960,000 tokens, loss
   9.478 → 1.070 (validation 1.980 (best 1.801 at step 4,000)).
2. **Multilingual stage** — English, Hindi, Urdu and Arabic Wikipedia
   slices (CC BY-SA 4.0) mixed with Bangla replay, 400 steps.
   Per-language validation loss: bn 2.729 → 2.698, en 8.076 → 5.548 (CPU English stage).
3. **QA fine-tuning** — 1,675 authored question–answer pairs
   (Bangla + English + Banglish (Hindi/Urdu/Arabic dropped in pivot), including representative simple
   Class 1–11 Math/English/Science questions — not the full syllabus;
   general-knowledge facts in our own words plus generated problems —
   no copyrighted or scraped QA text), 1,850 steps.

All training ran on free CPU. Total training cost: **$0**.

## Evaluation (held-out, verbatim)

Held-out QA test (84 scored questions never seen in training, greedy decoding): **6/84** answers contained the expected answer (bn 5/54, en 0/10, banglish 1/20). Error loop: 4/84 → 5/84 → 6/84 across two correction rounds, then plateau. QA fine-tune base was the CPU checkpoint; GPU checkpoint is secured for re-basing. Failures published in eval/failures.md.

Full per-question results, right and wrong, are in `data/qa_eval.json` and
shown on the demo site. Nothing is cherry-picked.

## Intended use

- Education and demonstration: how language models are trained, at a size
  one person can afford.
- On-device / offline experiments with tiny Bangla-first models.
- A starting point for further fine-tuning on narrow, simple tasks.

## Limits — read this before believing any output

- At 13.6M parameters it is ~74× smaller than a 1B-parameter model.
- It answers only simple, familiar questions, and **answers can be wrong**.
- It is **not ChatGPT**, not a knowledge source, and must not be used for
  medical, legal, financial or safety-critical advice.
- Hindi/Urdu/Arabic were dropped in the EATL pivot: on a 12k vocab / 13.6M
  model they dilute Bangla quality (curse of multilinguality). Focus is
  Bangla + English with clean Banglish mirroring.
- Facts, dates and arithmetic beyond simple patterns are unreliable.

## Data & licenses

- Wikipedia text (bn/en/hi/ur/ar): **CC BY-SA 4.0**, attribution to the
  respective Wikipedia contributors. Redistribution of that text must
  keep the same license and credit. Vorniq is not affiliated with or
  endorsed by the Wikimedia Foundation.
- QA pairs: authored for this project (see `qa_data.py`).
- Code: MIT (see `LICENSE`). Model checkpoints are not in git
  (~160 MB each); reproduce with the scripts below.

## Run it

```bash
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install tokenizers numpy

python prepare_data.py            # Bangla data + tokenizer
python train.py --steps 3000      # Bangla pretraining (CPU, resumable)
python prepare_multilingual.py    # EN/HI/UR/AR Wikipedia slices
python train_multilingual.py      # multilingual stage
python qa_data.py                 # build QA dataset
python finetune_qa.py             # QA fine-tuning
python eval_qa.py                 # held-out QA evaluation
python generate.py "বাংলা"         # raw continuation
python generate.py --qa "বাংলাদেশের রাজধানী কী?"   # ask a question
```

Built by **Moinul Islam** — [Moinul Studio](https://moinul-studio.pages.dev).

## Differentiator

Ask in Banglish (Roman Bangla, how students actually type), learn in
proper Bangla script, with step-by-step working for math/science. QA data
is tagged by NCTB-style class/subject/chapter topics (authored originals
in board-exam short-question style; no copied board/textbook text), with
Bangla-medium and English-version terms side by side.

## Size / offline goal

13,579,392 parameters ≈ 54 MB in fp32, ≈ 14 MB if quantized to int8 —
small enough in principle for cheap phones without internet. This is a
design goal with real size numbers; no offline app has shipped yet.
## Versioning & roadmap

- **v1.0 (built):** 13.6M-parameter model trained from scratch (CPU origin, final run free Kaggle GPU)
  for $0 — proof of engineering and honest offline-capable Edge AI for
  low-end phones.
- **v2.0 (roadmap after funding, not built):** GPU fine-tuning of an
  open-weight 7B/8B model (e.g. Llama/Qwen/Gemma class) on the Ghorer Lab
  dataset. Open-weight licence terms must be checked per model before any
  commercial use; nothing here claims v2.0 exists or is licensed yet.

**Founder:** Md. Moinul Islam (Noakhali, Bangladesh).
