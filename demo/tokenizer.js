// Byte-level BPE tokenizer (GPT-2 style) for Vorniq — encode/decode in pure JS.
// Loads slim tokenizer.json {vocab, merges} exported from the HF tokenizer.
"use strict";
function bytesToUnicode() {
  const bs = [];
  for (let i = 33; i <= 126; i++) bs.push(i);
  for (let i = 161; i <= 172; i++) bs.push(i);
  for (let i = 174; i <= 255; i++) bs.push(i);
  const cs = bs.slice();
  let n = 0;
  for (let b = 0; b < 256; b++) if (!bs.includes(b)) { bs.push(b); cs.push(256 + n++); }
  const map = {};
  bs.forEach((b, i) => { map[b] = String.fromCodePoint(cs[i]); });
  return map;
}
const BYTE_ENC = bytesToUnicode();
const BYTE_DEC = {};
for (const [b, c] of Object.entries(BYTE_ENC)) BYTE_DEC[c] = Number(b);
const PRE_RE = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;

class VorniqTokenizer {
  constructor(data) {
    this.vocab = data.vocab;
    this.idToToken = [];
    for (const [tok, id] of Object.entries(data.vocab)) this.idToToken[id] = tok;
    this.ranks = new Map();
    data.merges.forEach((pair, i) => this.ranks.set(pair[0] + "\u0001" + pair[1], i));
    this.cache = new Map();
  }
  bpe(word) {
    if (this.cache.has(word)) return this.cache.get(word);
    let parts = Array.from(word);
    while (parts.length > 1) {
      let bestRank = Infinity, bestPair = null;
      for (let i = 0; i < parts.length - 1; i++) {
        const r = this.ranks.get(parts[i] + "\u0001" + parts[i + 1]);
        if (r !== undefined && r < bestRank) { bestRank = r; bestPair = [parts[i], parts[i + 1]]; }
      }
      if (!bestPair) break;
      const merged = [];
      for (let i = 0; i < parts.length;) {
        if (i < parts.length - 1 && parts[i] === bestPair[0] && parts[i + 1] === bestPair[1]) {
          merged.push(bestPair[0] + bestPair[1]); i += 2;
        } else { merged.push(parts[i]); i++; }
      }
      parts = merged;
    }
    this.cache.set(word, parts);
    return parts;
  }
  encode(text) {
    const ids = [];
    const enc = new TextEncoder();
    for (const m of text.matchAll(PRE_RE)) {
      const bytes = enc.encode(m[0]);
      let word = "";
      for (const b of bytes) word += BYTE_ENC[b];
      for (const piece of this.bpe(word)) {
        const id = this.vocab[piece];
        if (id === undefined) throw new Error("unknown piece: " + JSON.stringify(piece));
        ids.push(id);
      }
    }
    return ids;
  }
  decode(ids) {
    let s = "";
    for (const id of ids) { if (id > 2) s += this.idToToken[id] || ""; }
    const bytes = [];
    for (const ch of s) if (BYTE_DEC[ch] !== undefined) bytes.push(BYTE_DEC[ch]);
    return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
  }
}
if (typeof module !== "undefined") module.exports = { VorniqTokenizer };
