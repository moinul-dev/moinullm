#!/usr/bin/env python3
"""Neuro-symbolic math helper for MoinulLM.

The tiny model explains concepts; exact arithmetic is computed by this
rule-based code so numbers are never guessed. Every result is labelled
code-computed. Supports: + - x / , percent, rectangle area, F=ma,
V=IR, speed=distance/time, simple derivative x^n, algebra x+a=b.
Bangla digits are accepted and answered in Bangla digits.
"""
import re

BN = "০১২৩৪৫৬৭৮৯"
TO_EN = {c: str(i) for i, c in enumerate(BN)}


def to_en(s):
    return "".join(TO_EN.get(c, c) for c in s)


def to_bn(s):
    return "".join(BN[int(c)] if c.isdigit() else c for c in str(s))


def fmt(x):
    if abs(x - round(x)) < 1e-9:
        return to_bn(int(round(x)))
    return to_bn(round(x, 4))


def solve(text):
    """Return (answer_bangla, explanation) or None if not recognised."""
    t = to_en(text).replace("×", "x").replace("÷", "/").replace(",", "")
    nums = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", t)]
    low = text.lower()

    m = re.search(r"(-?\d+(?:\.\d+)?)\s*([+\-x*/])\s*(-?\d+(?:\.\d+)?)", t)
    if m and ("koto" in low or "কত" in text or "=" in t):
        a, op, b = float(m.group(1)), m.group(2), float(m.group(3))
        if op == "/" and b == 0:
            return "শূন্য দিয়ে ভাগ করা যায় না।", "code-computed"
        r = {"+" : a + b, "-": a - b, "x": a * b, "*": a * b, "/": a / b}[op]
        sym = {"x": "×", "*": "×", "/": "÷"}.get(op, op)
        return f"{fmt(a)} {sym} {fmt(b)} = {fmt(r)}।", "code-computed: exact arithmetic"

    if "%" in t and len(nums) >= 2:
        base, pct = nums[0], nums[1]
        return (f"{fmt(base)}-এর {fmt(pct)}% = {fmt(base * pct / 100)}।",
                "code-computed: percent")
    if ("ক্ষেত্রফল" in text or "khetrofol" in low) and len(nums) >= 2:
        return (f"ক্ষেত্রফল = দৈর্ঘ্য × প্রস্থ = {fmt(nums[0])} × {fmt(nums[1])} "
                f"= {fmt(nums[0] * nums[1])} বর্গএকক।", "code-computed: area")
    if ("বল" in text or "bol" in low) and len(nums) >= 2 and "kg" in low:
        return (f"F = ma = {fmt(nums[0])} × {fmt(nums[1])} = "
                f"{fmt(nums[0] * nums[1])} N।", "code-computed: F=ma")
    if ("বিভব" in text or "bibhob" in low) and len(nums) >= 2:
        return (f"V = IR = {fmt(nums[0])} × {fmt(nums[1])} = "
                f"{fmt(nums[0] * nums[1])} V।", "code-computed: Ohm's law")
    if ("দূরত্ব" in text or "durotto" in low) and len(nums) >= 2:
        return (f"দূরত্ব = বেগ × সময় = {fmt(nums[0])} × {fmt(nums[1])} = "
                f"{fmt(nums[0] * nums[1])} m।", "code-computed: distance")
    m = re.search(r"x\^(\d+)", t)
    if m and ("d/dx" in low or "অন্তর" in text):
        n = int(m.group(1))
        return f"d/dx (x^{fmt(n)}) = {fmt(n)}x^{fmt(n - 1)}।", "code-computed: derivative"
    m = re.search(r"x\s*\+\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)", t)
    if m:
        a, b = float(m.group(1)), float(m.group(2))
        return f"x = {fmt(b)} − {fmt(a)} = {fmt(b - a)}।", "code-computed: algebra"
    return None


if __name__ == "__main__":
    import sys
    q = " ".join(sys.argv[1:]) or "৪৭ + ৩৮ = কত?"
    print(solve(q) or "চিনতে পারিনি — মডেলের ব্যাখ্যা দরকার।")
