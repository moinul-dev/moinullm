# Vorniq

**Offline Bangla tutor for Class 6–10 Math + Science: Bhuler Lab finds your first wrong step and hints before revealing the solution; Ghorer Lab teaches science through everyday Bangladesh life. Works offline on cheap phones after first load. Live: https://vorniq.moinulstudio.xyz/demo**

Tutor answers come from a verified content bank (`site/content/`: 70 Bhuler Lab mistake scenarios, 65 Ghorer Lab science items, 20 concept cards) plus rule-based math (`site/tutor.js`) — never from the tiny model. Unknown questions get an honest refusal, not an invented answer. Tests: `node tests/tutor.test.mjs`.

Underneath sits a tiny Bangla language model trained **from scratch** by Moinul Islam — with honest numbers (13.58M parameters, held-out QA 70/168, proof-of-concept; kept as an experimental "Model Lab", not the tutor's answer source).

- **~13.6M parameters** decoder-only transformer (5 layers, d_model 384, 6 heads, context 256, tied embeddings), written from scratch in PyTorch (`model.py`).
- **Data:** a bounded slice of Bangla Wikipedia (`wikimedia/wikipedia`, config `20231101.bn`), cleaned and deduplicated (`prepare_data.py`). Bangla Wikipedia content is licensed **CC BY-SA 4.0**; attribution to the Bangla Wikipedia contributors (bn.wikipedia.org). Exact article/token counts are in `data/stats.json` and on the demo site.
- **Tokenizer:** byte-level BPE, 12,000 vocab, trained on the cleaned text.
- **Training:** free CPU training with resumable checkpoints (`train.py`). Every number on the demo dashboard comes from the training run's own `site/status.json` log — nothing is invented.

## Training result so far

- **Bangla pretraining: 10,000 steps** on free Kaggle Tesla T4 GPU ($0 cost), 40,960,000 tokens trained.
- **Loss: 9.478 → 1.070** (validation loss 1.980 (best 1.801 at step 4,000)). Full curve and per-step samples are in `site/status.json` and on the demo site.
- **Multilingual stage:** English Wikipedia slice (CC BY-SA 4.0) mixed with Bangla replay, 400 steps. Per-language validation loss: bn 2.729 → 2.698, en 8.076 → 5.548 (CPU English stage).
- **QA fine-tuning:** 1,675 authored question–answer pairs (Bangla + English + Banglish (Hindi/Urdu/Arabic dropped in pivot), incl. representative simple Class 1–11 Math/English/Science — not the full syllabus, numeric answers may be wrong), 1,850 steps. Held-out QA test (84 scored questions never seen in training, greedy decoding): **23/84** with the chosen v2 checkpoint (combined best across five test sets: expand/user 16/20, phrasing 12/22, world 4/12, fresh-v2 13/30; combined 68/168 vs 51/168 for the previous live checkpoint; held-out 84 alone peaked at 24/84 in another round). v2 added 5,529 authored pairs (Banglish/mixed/typo/fragment 2,011, world GK en/bn 1,600, arithmetic drill 1,918), merged train 8,300, alternating v2/augment-replay rounds. See eval/rounds.md. Failures published in eval/failures.md. Still a tiny 13.6M proof model — answers are often wrong, especially arithmetic (use the code math helper) and unseen facts.
- Exact parameter count: **13,579,392**.
- Full details: [MODEL_CARD.md](MODEL_CARD.md) · [PITCH.md](PITCH.md)

## Honest expectations

This is a learning/proof project, not a product and not something for sale. At ~13.6M parameters it is roughly **74× smaller than a 1B-parameter model**. It learns to produce Bangla-like text, but the output is still broken, half-formed Bangla; it is **not ChatGPT**, cannot reliably answer questions, and its "facts" are unreliable. Sample outputs at different training steps are shown verbatim on the demo site — nothing is cherry-picked or cleaned up.

## Run it

```bash
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install tokenizers numpy

python prepare_data.py          # download + clean Bangla data, train tokenizer
python train.py --steps 3000    # Bangla pretraining (CPU, resumable)
python prepare_multilingual.py  # EN/HI/UR/AR Wikipedia slices
python train_multilingual.py    # multilingual stage
python qa_data.py               # build QA dataset
python finetune_qa.py           # QA fine-tuning
python eval_qa.py               # held-out QA evaluation
python generate.py "বাংলা"       # raw continuation
python generate.py --qa "বাংলাদেশের রাজধানী কী?"   # ask a question
```

Checkpoints (`checkpoints/*.pt`, ~160 MB with optimizer state) and raw data are not committed to git; run `prepare_data.py` + `train.py` to reproduce. The demo website lives in `site/` and reads `site/status.json`.

Demo: https://vorniq.moinulstudio.xyz · Portfolio: https://moinulstudio.xyz

Built by Moinul Islam.
## Versioning & roadmap

- **v1.0 (built):** 13.6M-parameter model trained from scratch (CPU origin, final run free Kaggle GPU)
  for $0 — proof of engineering and honest offline-capable Edge AI for
  low-end phones.
- **v2.0 (roadmap after funding, not built):** GPU fine-tuning of an
  open-weight 7B/8B model (e.g. Llama/Qwen/Gemma class) on the Ghorer Lab
  dataset. Open-weight licence terms must be checked per model before any
  commercial use; nothing here claims v2.0 exists or is licensed yet.

**Founder:** Md. Moinul Islam (Noakhali, Bangladesh).
