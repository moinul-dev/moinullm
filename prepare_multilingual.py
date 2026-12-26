#!/usr/bin/env python3
"""Fetch bounded Wikipedia slices in English/Hindi/Urdu/Arabic (CC BY-SA 4.0)
and tokenize them with the existing Bangla byte-BPE tokenizer.

The current tokenizer represents every script losslessly (byte-level), but
Hindi/Urdu/Arabic tokenize at ~1 char/token vs ~1.5 for Bangla and ~2.3 for
English — usable for a bounded multilingual stage, not ideal. A fresh
multilingual tokenizer + model would discard the Bangla training, so this
stage continues from the Bangla checkpoint instead and says so honestly.

Outputs data/multi/{en,hi,ur,ar}.bin and data/multi_stats.json.
"""
import hashlib
import json
import os
import re
import subprocess
import unicodedata

import numpy as np
from tokenizers import Tokenizer

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "data", "multi")
os.makedirs(OUT, exist_ok=True)

LANGS = {
    "en": {"name": "English", "range": (0x0041, 0x007A), "min_ratio": 0.55,
           "windows": [0, 500000, 1500000, 3000000], "per_window": 150},
    "hi": {"name": "Hindi", "range": (0x0900, 0x097F), "min_ratio": 0.45,
           "windows": [0, 30000, 60000, 90000], "per_window": 200},
    "ur": {"name": "Urdu", "range": (0x0600, 0x06FF), "min_ratio": 0.45,
           "windows": [0, 30000, 60000, 90000], "per_window": 200},
    "ar": {"name": "Arabic", "range": (0x0600, 0x06FF), "min_ratio": 0.45,
           "windows": [0, 300000, 600000, 900000], "per_window": 150},
}
TARGET_TOKENS = 700_000
MAX_ARTICLE_CHARS = 6000


def fetch(lang, offset, length):
    url = ("https://datasets-server.huggingface.co/rows"
           f"?dataset=wikimedia%2Fwikipedia&config=20231101.{lang}&split=train"
           f"&offset={offset}&length={length}")
    out = subprocess.run(["curl", "-sf", "--max-time", "120",
                          "-A", "MoinulLM-data-prep/1.0", url],
                         capture_output=True, timeout=180)
    if out.returncode != 0 or not out.stdout:
        raise RuntimeError(f"curl failed {lang} offset={offset}")
    return json.loads(out.stdout.decode("utf-8"))


def clean(title, text, cfg):
    text = unicodedata.normalize("NFC", text or "")
    lo, hi = cfg["range"]
    paras, seen = [], set()
    for raw in text.split("\n"):
        p = re.sub(r"\s+", " ", raw).strip()
        if len(p) < 60:
            continue
        in_script = sum(1 for c in p if lo <= ord(c) <= hi or c.isspace())
        if in_script / max(len(p), 1) < cfg["min_ratio"]:
            continue
        h = hashlib.md5(p.encode("utf-8")).hexdigest()
        if h in seen:
            continue
        seen.add(h)
        paras.append(p)
    if not paras:
        return None
    return (title.strip() + "\n" + "\n".join(paras))[:MAX_ARTICLE_CHARS].strip()


def main():
    tok = Tokenizer.from_file(os.path.join(ROOT, "data", "tokenizer.json"))
    bos, eos = tok.token_to_id("<bos>"), tok.token_to_id("<eos>")
    stats = {}
    for lang, cfg in LANGS.items():
        articles, raw_bytes = [], 0
        for start in cfg["windows"]:
            got = 0
            while got < cfg["per_window"]:
                length = min(100, cfg["per_window"] - got)
                try:
                    payload = fetch(lang, start + got, length)
                except Exception as e:
                    print(f"{lang} fetch failed offset={start+got}: {e}", flush=True)
                    break
                rows = payload.get("rows", [])
                if not rows:
                    break
                for item in rows:
                    row = item["row"]
                    raw_bytes += len((row.get("text") or "").encode("utf-8"))
                    cleaned = clean(row.get("title", ""), row.get("text", ""), cfg)
                    if cleaned:
                        articles.append(cleaned)
                got += len(rows)
            print(f"{lang} window {start}: kept articles={len(articles)}", flush=True)
        seen, unique = set(), []
        for a in articles:
            h = hashlib.md5(a.encode("utf-8")).hexdigest()
            if h not in seen:
                seen.add(h)
                unique.append(a)
        ids = []
        used = 0
        for a in unique:
            if len(ids) >= TARGET_TOKENS:
                break
            ids.extend([bos] + tok.encode(a).ids + [eos])
            used += 1
        ids = ids[:TARGET_TOKENS]
        np.array(ids, dtype=np.uint16).tofile(os.path.join(OUT, f"{lang}.bin"))
        clean_mb = sum(len(a.encode("utf-8")) for a in unique[:used]) / 1e6
        stats[lang] = {
            "language": cfg["name"],
            "source": f"{cfg['name']} Wikipedia (wikimedia/wikipedia 20231101.{lang})",
            "license": "CC BY-SA 4.0",
            "attribution": f"{cfg['name']} Wikipedia contributors ({lang}.wikipedia.org)",
            "articles_used": used, "tokens": len(ids),
            "clean_mb": round(clean_mb, 2),
        }
        print(lang, json.dumps(stats[lang], ensure_ascii=False), flush=True)
    with open(os.path.join(ROOT, "data", "multi_stats.json"), "w",
              encoding="utf-8") as f:
        json.dump(stats, f, ensure_ascii=False, indent=2)
    print("DONE", json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
