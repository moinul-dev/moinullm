#!/usr/bin/env python3
"""Download a bounded slice of Bangla Wikipedia and build tokenizer + token bins.

Source: wikimedia/wikipedia, config 20231101.bn (Bangla Wikipedia dump).
License: CC BY-SA 4.0 (attribution: Bangla Wikipedia contributors).
We fetch a spread of article offsets via the Hugging Face datasets-server
rows API so the slice is not biased to the oldest articles only.
"""
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.request

import numpy as np
from tokenizers import ByteLevelBPETokenizer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, "data")
os.makedirs(DATA, exist_ok=True)

API = ("https://datasets-server.huggingface.co/rows"
       "?dataset=wikimedia%2Fwikipedia&config=20231101.bn&split=train"
       "&offset={offset}&length={length}")

# Spread across the corpus: 7 windows x 600 articles = up to 4200 articles.
WINDOWS = [0, 20000, 40000, 60000, 80000, 100000, 120000]
PER_WINDOW = 600
VOCAB = 12000


def fetch(offset, length):
    url = API.format(offset=offset, length=length)
    # Prefer curl (handles proxies reliably); fall back to urllib.
    import shutil
    import subprocess
    if shutil.which("curl"):
        out = subprocess.run(
            ["curl", "-sf", "--max-time", "120", "-A", "MoinulLM-data-prep/1.0", url],
            capture_output=True, timeout=180)
        if out.returncode == 0 and out.stdout:
            return json.loads(out.stdout.decode("utf-8"))
        raise RuntimeError(f"curl failed rc={out.returncode}")
    req = urllib.request.Request(url, headers={"User-Agent": "MoinulLM-data-prep/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def clean_article(title, text):
    text = unicodedata.normalize("NFC", text or "")
    paras, seen_local = [], set()
    for raw in text.split("\n"):
        p = re.sub(r"\s+", " ", raw).strip()
        if len(p) < 60:
            continue
        # Keep paragraphs that are mostly Bangla script.
        bangla = sum(1 for c in p if "\u0980" <= c <= "\u09ff")
        if bangla / max(len(p), 1) < 0.45:
            continue
        h = hashlib.md5(p.encode("utf-8")).hexdigest()
        if h in seen_local:
            continue
        seen_local.add(h)
        paras.append(p)
    if not paras:
        return None
    return (title.strip() + "\n" + "\n".join(paras)).strip()


def main():
    articles, raw_bytes = [], 0
    for start in WINDOWS:
        got = 0
        while got < PER_WINDOW:
            length = min(100, PER_WINDOW - got)
            try:
                payload = fetch(start + got, length)
            except Exception as e:
                print(f"fetch failed offset={start+got}: {e}", flush=True)
                time.sleep(3)
                continue
            rows = payload.get("rows", [])
            if not rows:
                break
            for item in rows:
                row = item["row"]
                raw_bytes += len((row.get("text") or "").encode("utf-8"))
                cleaned = clean_article(row.get("title", ""), row.get("text", ""))
                if cleaned:
                    articles.append(cleaned)
            got += len(rows)
            print(f"window {start}: {got}/{PER_WINDOW} rows, kept articles={len(articles)}", flush=True)

    # Global dedupe by article hash.
    seen, unique = set(), []
    for a in articles:
        h = hashlib.md5(a.encode("utf-8")).hexdigest()
        if h in seen:
            continue
        seen.add(h)
        unique.append(a)
    articles = unique

    clean_text = "\n\n".join(articles)
    clean_path = os.path.join(DATA, "clean.txt")
    with open(clean_path, "w", encoding="utf-8") as f:
        f.write(clean_text)
    clean_bytes = len(clean_text.encode("utf-8"))
    print(f"articles kept={len(articles)} raw_mb={raw_bytes/1e6:.1f} clean_mb={clean_bytes/1e6:.1f}")

    # Train byte-level BPE tokenizer on the cleaned text.
    tok = ByteLevelBPETokenizer()
    tok.train(files=[clean_path], vocab_size=VOCAB, min_frequency=2,
              special_tokens=["<pad>", "<bos>", "<eos>"])
    tok_path = os.path.join(DATA, "tokenizer.json")
    tok.save(tok_path)
    print(f"tokenizer vocab={tok.get_vocab_size()} saved {tok_path}")

    bos, eos = tok.token_to_id("<bos>"), tok.token_to_id("<eos>")
    # Deterministic split by article hash: ~2% validation.
    train_ids, val_ids = [], []
    for a in articles:
        ids = [bos] + tok.encode(a).ids + [eos]
        bucket = int(hashlib.md5(a[:200].encode("utf-8")).hexdigest(), 16) % 50
        (val_ids if bucket == 0 else train_ids).extend(ids)
    np.array(train_ids, dtype=np.uint16).tofile(os.path.join(DATA, "train.bin"))
    np.array(val_ids, dtype=np.uint16).tofile(os.path.join(DATA, "val.bin"))
    print(f"train tokens={len(train_ids):,} val tokens={len(val_ids):,}")

    stats = {
        "source": "Bangla Wikipedia (wikimedia/wikipedia 20231101.bn)",
        "license": "CC BY-SA 4.0",
        "attribution": "Bangla Wikipedia contributors (bn.wikipedia.org)",
        "articles": len(articles),
        "raw_mb": round(raw_bytes / 1e6, 2),
        "clean_mb": round(clean_bytes / 1e6, 2),
        "tokens": len(train_ids) + len(val_ids),
        "train_tokens": len(train_ids),
        "val_tokens": len(val_ids),
        "vocab": tok.get_vocab_size(),
        "dedupe": "paragraph-level and article-level MD5 dedupe; paragraphs <60 chars or <45% Bangla script dropped",
    }
    with open(os.path.join(DATA, "stats.json"), "w", encoding="utf-8") as f:
        json.dump(stats, f, ensure_ascii=False, indent=2)
    print(json.dumps(stats, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
