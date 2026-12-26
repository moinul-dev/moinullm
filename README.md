# MoinulLM

A tiny Bangla language model trained **from scratch** by Moinul Islam — with honest numbers.

- **~13.6M parameters** decoder-only transformer (5 layers, d_model 384, 6 heads, context 256, tied embeddings), written from scratch in PyTorch (`model.py`).
- **Data:** a bounded slice of Bangla Wikipedia (`wikimedia/wikipedia`, config `20231101.bn`), cleaned and deduplicated (`prepare_data.py`). Bangla Wikipedia content is licensed **CC BY-SA 4.0**; attribution to the Bangla Wikipedia contributors (bn.wikipedia.org). Exact article/token counts are in `data/stats.json` and on the demo site.
- **Tokenizer:** byte-level BPE, 12,000 vocab, trained on the cleaned text.
- **Training:** free CPU training with resumable checkpoints (`train.py`). Every number on the demo dashboard comes from the training run's own `site/status.json` log — nothing is invented.

## Training result so far

- **800 steps** on a free CPU (~54 minutes, ~1,023 tokens/sec, $0 cost), 3,276,800 tokens trained.
- **Loss: 9.478 → 3.352** (validation loss 3.380). Full curve and per-step samples are in `site/status.json` and on the demo site.
- Exact parameter count: **13,579,392**.

## Honest expectations

This is a learning/proof project, not a product and not something for sale. At ~13.6M parameters it is roughly **74× smaller than a 1B-parameter model**. It learns to produce Bangla-like text, but the output is still broken, half-formed Bangla; it is **not ChatGPT**, cannot reliably answer questions, and its "facts" are unreliable. Sample outputs at different training steps are shown verbatim on the demo site — nothing is cherry-picked or cleaned up.

## Run it

```bash
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install tokenizers numpy

python prepare_data.py          # download + clean data, train tokenizer
python train.py --steps 800     # fresh bounded training run (CPU)
python train.py --steps 3000 --resume   # continue from checkpoints/latest.pt
python generate.py "বাংলা"       # generate from the latest checkpoint
```

Checkpoints (`checkpoints/*.pt`, ~160 MB with optimizer state) and raw data are not committed to git; run `prepare_data.py` + `train.py` to reproduce. The demo website lives in `site/` and reads `site/status.json`.

Demo: https://moinullm.pages.dev · Portfolio: https://moinul-studio.pages.dev

Built by Moinul Islam.
