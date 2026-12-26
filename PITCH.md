# Vorniq — One-Pager

**The Bangla-first study model: ask in Banglish, get answers in your language — with Bhuler Lab (find my mistake) and Ghorer Lab (home experiments). Built for Bangladesh's curriculum, usable worldwide.**

**A Bangla-first multilingual language model, trained from scratch by one
person, for $0.**

- **Demo:** https://moinullm.pages.dev
- **Code & model card:** https://github.com/moinul-dev/moinullm
- **Creator:** Moinul Islam · [Moinul Studio](https://moinul-studio.pages.dev)

## The story

Big language models cost millions. Vorniq asks the opposite question:
*how far can one person in Bangladesh get with a free CPU, open data and
honest engineering?* The answer is a complete, working pipeline — data
cleaning, a custom Bangla BPE tokenizer, a from-scratch transformer,
multilingual training and QA fine-tuning — with every number published,
including the failures.

## What was built

- **13.6M-parameter transformer**, written from scratch in PyTorch
  (5 layers, d_model 384, context 256, tied embeddings).
- **Bangla pretraining** on openly licensed Bangla Wikipedia
  (CC BY-SA 4.0): loss 9.478 → 1.070 over 10,000
  steps, free CPU, $0.
- **Multilingual stage:** English, Hindi, Urdu and Arabic Wikipedia
  slices mixed with Bangla replay — one small model, five languages.
- **QA fine-tuning** on 1,675 authored question–answer pairs (incl. representative Class 1–11 Math/English/Science) across
  the five languages, evaluated on held-out questions it never saw:
  Held-out QA test (84 scored questions never seen in training, greedy decoding): **6/84** answers contained the expected answer (bn 5/54, en 0/10, banglish 1/20). Error loop: 4/84 → 5/84 → 6/84 across two correction rounds, then plateau. QA fine-tune base was the CPU checkpoint; GPU checkpoint is secured for re-basing. Failures published in eval/failures.md.
- **Honest dashboard:** live loss curve, raw sample outputs at each
  checkpoint, held-out QA answers right and wrong — no cherry-picking,
  no fake percentages.

## Why it matters

- **Access:** Bangla is spoken by ~270 million people but is low-resource
  in AI. Vorniq is a documented, reproducible starting point for
  Bangla-first tiny models that can run on-device and offline.
- **Education:** every stage is small enough to read, run and understand —
  a teaching artifact, not a black box.
- **Honesty as a feature:** limits are stated up front. It answers simple
  familiar questions and can be wrong; it is not ChatGPT and does not
  pretend to be.

## What support would unlock

- A proper multilingual tokenizer and a longer training run (GPU time)
  to lift Hindi/Urdu/Arabic quality to Bangla's level.
- More openly licensed Bangla instruction data for stronger QA.
- An on-device demo app for classrooms with no internet.

## The ask

Recognition, mentorship, GPU credits, or a buyer/partner who wants a
documented tiny-model package for education or on-device Bangla products.
No hype is being sold here — the receipts are on the demo site.

**Moinul Islam** · Moinul Studio · https://moinul-studio.pages.dev

## Business model (planned)
Custom fine-tuning/integration services via Moinul Studio, education
licensing of offline classroom packages, and sponsored open-source work
for low-resource languages. No revenue is claimed yet — this is the route,
not a result.

## Roadmap
Multilingual tokenizer + longer GPU run → more open Bangla instruction
data → on-device classroom app → student/teacher user testing with
published results.

## Team
Moinul Islam (founder, ML & product) + [teammate names to be added for
team competitions]. Competition checklist: promo/COMPETITION_CHECKLIST.md
## Versioning & roadmap

- **v1.0 (built):** 13.6M-parameter model trained from scratch (CPU origin, final run free Kaggle GPU)
  for $0 — proof of engineering and honest offline-capable Edge AI for
  low-end phones.
- **v2.0 (roadmap after funding, not built):** GPU fine-tuning of an
  open-weight 7B/8B model (e.g. Llama/Qwen/Gemma class) on the Ghorer Lab
  dataset. Open-weight licence terms must be checked per model before any
  commercial use; nothing here claims v2.0 exists or is licensed yet.

**Founder:** Md. Moinul Islam (Noakhali, Bangladesh).
