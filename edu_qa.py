#!/usr/bin/env python3
"""Authored Class 1-11 Math/English/Science QA pairs for MoinulLM.

All questions/answers are original, written for this project in our own
words (standard definitions/formulas, simple one-step problems). No textbook
text is copied. Representative simple questions only — not the full syllabus.

Bands: c1-5, c6-8, c9-10, c11. Subjects: math, english, science
(c11 science splits into physics/chemistry/biology in the category name).
"""
import random

rng = random.Random(11011)
BN = "০১২৩৪৫৬৭৮৯"


def bn(n):
    return "".join(BN[int(c)] if c.isdigit() else c for c in str(n))


# (question, answer, subject, band, lang)
EDU = [
    # ---- Class 1-5: math
    ("জোড় সংখ্যা কাকে বলে?", "যে সংখ্যাকে ২ দিয়ে ভাগ করলে ভাগশেষ থাকে না, তাকে জোড় সংখ্যা বলে।", "math", "c1-5", "bn"),
    ("বিজোড় সংখ্যা কাকে বলে?", "যে সংখ্যাকে ২ দিয়ে ভাগ করলে ভাগশেষ ১ থাকে, তাকে বিজোড় সংখ্যা বলে।", "math", "c1-5", "bn"),
    ("ত্রিভুজের কয়টি বাহু থাকে?", "ত্রিভুজের ৩টি বাহু থাকে।", "math", "c1-5", "bn"),
    ("চতুর্ভুজের কয়টি বাহু থাকে?", "চতুর্ভুজের ৪টি বাহু থাকে।", "math", "c1-5", "bn"),
    ("এক ঘণ্টায় কত মিনিট?", "এক ঘণ্টায় ৬০ মিনিট।", "math", "c1-5", "bn"),
    ("এক মিনিটে কত সেকেন্ড?", "এক মিনিটে ৬০ সেকেন্ড।", "math", "c1-5", "bn"),
    ("১০-এর অর্ধেক কত?", "১০-এর অর্ধেক ৫।", "math", "c1-5", "bn"),
    ("এক ডজনে কয়টি থাকে?", "এক ডজনে ১২টি থাকে।", "math", "c1-5", "bn"),
    ("এক মিটারে কত সেন্টিমিটার?", "এক মিটারে ১০০ সেন্টিমিটার।", "math", "c1-5", "bn"),
    ("এক কিলোগ্রামে কত গ্রাম?", "এক কিলোগ্রামে ১০০০ গ্রাম।", "math", "c1-5", "bn"),
    # ---- Class 1-5: English
    ("What is the plural of 'book'?", "The plural of 'book' is 'books'.", "english", "c1-5", "en"),
    ("What is the plural of 'child'?", "The plural of 'child' is 'children'.", "english", "c1-5", "en"),
    ("What is the opposite of 'hot'?", "The opposite of 'hot' is 'cold'.", "english", "c1-5", "en"),
    ("What is a noun?", "A noun is a naming word, like Dhaka, book or Rahim.", "english", "c1-5", "en"),
    ("What is a verb?", "A verb is an action word, like run, eat or read.", "english", "c1-5", "en"),
    ("'আমি স্কুলে যাই' — ইংরেজিতে কী হবে?", "I go to school.", "english", "c1-5", "bn"),
    ("'বই' শব্দের ইংরেজি কী?", "'বই' শব্দের ইংরেজি book।", "english", "c1-5", "bn"),
    ("'পানি' শব্দের ইংরেজি কী?", "'পানি' শব্দের ইংরেজি water।", "english", "c1-5", "bn"),
    # ---- Class 1-5: science
    ("গাছের খাবার তৈরিতে কী লাগে?", "গাছের খাবার তৈরিতে সূর্যের আলো, পানি ও বাতাস লাগে।", "science", "c1-5", "bn"),
    ("আমাদের কয়টি ইন্দ্রিয় আছে?", "আমাদের পাঁচটি ইন্দ্রিয় আছে: চোখ, কান, নাক, জিহ্বা ও ত্বক।", "science", "c1-5", "bn"),
    ("পানি কোথা থেকে আসে?", "বৃষ্টি, নদী, পুকুর ও ভূগর্ভ থেকে পানি আসে।", "science", "c1-5", "bn"),
    ("সূর্য কোন দিকে ওঠে?", "সূর্য পূর্ব দিকে ওঠে।", "science", "c1-5", "bn"),
    ("বরফ কী?", "বরফ হলো জমে যাওয়া পানি।", "science", "c1-5", "bn"),
    ("পাখি কী দিয়ে ওড়ে?", "পাখি ডানা দিয়ে ওড়ে।", "science", "c1-5", "bn"),
    ("মাছ কোথায় থাকে?", "মাছ পানিতে থাকে।", "science", "c1-5", "bn"),
    # ---- Class 6-8: math
    ("শতকরা মানে কী?", "শতকরা মানে প্রতি ১০০-তে কত। যেমন ৫০% মানে ১০০-এর মধ্যে ৫০।", "math", "c6-8", "bn"),
    ("মৌলিক সংখ্যা কাকে বলে?", "যে সংখ্যার ১ ও নিজে ছাড়া অন্য কোনো উৎপাদক নেই, তাকে মৌলিক সংখ্যা বলে।", "math", "c6-8", "bn"),
    ("আয়তক্ষেত্রের ক্ষেত্রফলের সূত্র কী?", "আয়তক্ষেত্রের ক্ষেত্রফল = দৈর্ঘ্য × প্রস্থ।", "math", "c6-8", "bn"),
    ("ত্রিভুজের ক্ষেত্রফলের সূত্র কী?", "ত্রিভুজের ক্ষেত্রফল = ½ × ভূমি × উচ্চতা।", "math", "c6-8", "bn"),
    ("বৃত্তের পরিধির সূত্র কী?", "বৃত্তের পরিধি = 2πr, যেখানে r ব্যাসার্ধ।", "math", "c6-8", "bn"),
    ("ঋণাত্মক সংখ্যা কী?", "শূন্যের চেয়ে ছোট সংখ্যাকে ঋণাত্মক সংখ্যা বলে, যেমন −৫।", "math", "c6-8", "bn"),
    ("অনুপাত কাকে বলে?", "দুটি রাশির তুলনাকে অনুপাত বলে, যেমন ২:৩।", "math", "c6-8", "bn"),
    # ---- Class 6-8: English
    ("What is the past tense of 'go'?", "The past tense of 'go' is 'went'.", "english", "c6-8", "en"),
    ("What is the comparative of 'big'?", "The comparative of 'big' is 'bigger'.", "english", "c6-8", "en"),
    ("Fill in the blank: He ___ to school every day. (go/goes)", "He goes to school every day.", "english", "c6-8", "en"),
    ("What is an adjective?", "An adjective describes a noun, like 'big house' or 'red ball'.", "english", "c6-8", "en"),
    ("What is the synonym of 'happy'?", "A synonym of 'happy' is 'glad'.", "english", "c6-8", "en"),
    ("Make a sentence with 'because'.", "I stayed home because it was raining.", "english", "c6-8", "en"),
    # ---- Class 6-8: science
    ("বল কাকে বলে?", "যা বস্তুর অবস্থা বা গতির পরিবর্তন ঘটায়, তাকে বল বলে।", "science", "c6-8", "bn"),
    ("শক্তি কাকে বলে?", "কাজ করার সামর্থ্যকে শক্তি বলে।", "science", "c6-8", "bn"),
    ("পদার্থের অবস্থা কয়টি?", "পদার্থের তিনটি অবস্থা: কঠিন, তরল ও গ্যাসীয়।", "science", "c6-8", "bn"),
    ("কোষ কাকে বলে?", "কোষ হলো জীবদেহের গঠন ও কাজের একক।", "science", "c6-8", "bn"),
    ("অম্ল কাকে বলে?", "যে পদার্থের স্বাদ টক ও pH ৭-এর কম, তাকে অম্ল বলে।", "science", "c6-8", "bn"),
    ("ক্ষার কাকে বলে?", "যে পদার্থের pH ৭-এর বেশি, তাকে ক্ষার বলে।", "science", "c6-8", "bn"),
    ("বিদ্যুৎ প্রবাহের একক কী?", "বিদ্যুৎ প্রবাহের একক অ্যাম্পিয়ার।", "science", "c6-8", "bn"),
    # ---- Class 9-10: math
    ("পিথাগোরাসের উপপাদ্য কী?", "সমকোণী ত্রিভুজে অতিভুজ² = লম্ব² + ভূমি²।", "math", "c9-10", "bn"),
    ("দ্বিঘাত সমীকরণের মূলের সূত্র কী?", "ax²+bx+c=0 হলে x = (−b ± √(b²−4ac)) / 2a।", "math", "c9-10", "bn"),
    ("sin²θ + cos²θ = কত?", "sin²θ + cos²θ = 1।", "math", "c9-10", "bn"),
    ("log₁₀(100) = কত?", "log₁₀(100) = 2, কারণ 10² = 100।", "math", "c9-10", "bn"),
    ("সম্ভাবনা কাকে বলে?", "সম্ভাবনা = অনুকূল ফলাফলের সংখ্যা ÷ মোট ফলাফলের সংখ্যা।", "math", "c9-10", "bn"),
    ("সেট কাকে বলে?", "সুনির্দিষ্ট বস্তুর সংগ্রহকে সেট বলে।", "math", "c9-10", "bn"),
    # ---- Class 9-10: English
    ("Change to passive: 'He wrote a letter.'", "A letter was written by him.", "english", "c9-10", "en"),
    ("What is a conditional sentence?", "A conditional sentence has an 'if' clause, like 'If it rains, I will stay home.'", "english", "c9-10", "en"),
    ("What are the parts of speech?", "Noun, pronoun, verb, adjective, adverb, preposition, conjunction and interjection.", "english", "c9-10", "en"),
    ("Correct the sentence: 'He do not like tea.'", "He does not like tea.", "english", "c9-10", "en"),
    # ---- Class 9-10: science
    ("নিউটনের প্রথম সূত্র কী?", "বাহ্যিক বল না দিলে স্থির বস্তু স্থির থাকে এবং গতিশীল বস্তু সমবেগে চলতে থাকে।", "science", "c9-10", "bn"),
    ("নিউটনের দ্বিতীয় সূত্র কী?", "বল = ভর × ত্বরণ, অর্থাৎ F = ma।", "science", "c9-10", "bn"),
    ("ওহমের সূত্র কী?", "V = IR, যেখানে V বিভব, I প্রবাহ ও R রোধ।", "science", "c9-10", "bn"),
    ("মোল কাকে বলে?", "মোল হলো পদার্থের পরিমাণের একক; ১ মোলে 6.022×10²³টি কণা থাকে।", "science", "c9-10", "bn"),
    ("pH স্কেল কী মাপে?", "pH স্কেল দ্রবণের অম্লতা বা ক্ষারতা মাপে; ৭ নিরপেক্ষ।", "science", "c9-10", "bn"),
    ("DNA-এর কাজ কী?", "DNA জীবের বংশগত তথ্য ধারণ করে।", "science", "c9-10", "bn"),
    ("সালোকসংশ্লেষণের সমীকরণ কী?", "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (সূর্যের আলোর উপস্থিতিতে)।", "science", "c9-10", "bn"),
    # ---- Class 11: physics
    ("ভেক্টর রাশি কাকে বলে?", "যে রাশির মান ও দিক দুটোই আছে, তাকে ভেক্টর রাশি বলে।", "physics", "c11", "bn"),
    ("প্রাসের সর্বোচ্চ উচ্চতার সূত্র কী?", "সর্বোচ্চ উচ্চতা H = (u² sin²θ) / (2g)।", "physics", "c11", "bn"),
    ("কাজ-শক্তি উপপাদ্য কী?", "কৃতকাজ = গতিশক্তির পরিবর্তন।", "physics", "c11", "bn"),
    ("মহাকর্ষ বলের সূত্র কী?", "F = G m₁m₂ / r², যেখানে G মহাকর্ষ ধ্রুবক।", "physics", "c11", "bn"),
    ("সরল ছন্দিত গতির পর্যায়কালের সূত্র কী?", "T = 2π√(m/k), যেখানে m ভর ও k স্প্রিং ধ্রুবক।", "physics", "c11", "bn"),
    ("তাপগতিবিদ্যার প্রথম সূত্র কী?", "ΔU = Q − W: অভ্যন্তরীণ শক্তির পরিবর্তন = গৃহীত তাপ − কৃতকাজ।", "physics", "c11", "bn"),
    ("ত্বরণ কাকে বলে?", "বেগের পরিবর্তনের হারকে ত্বরণ বলে।", "physics", "c11", "bn"),
    # ---- Class 11: chemistry
    ("মোলার ভর কাকে বলে?", "এক মোল পদার্থের ভরকে মোলার ভর বলে, একক g/mol।", "chemistry", "c11", "bn"),
    ("জারণ কাকে বলে?", "ইলেকট্রন ত্যাগ করাকে জারণ বলে।", "chemistry", "c11", "bn"),
    ("বিজারণ কাকে বলে?", "ইলেকট্রন গ্রহণ করাকে বিজারণ বলে।", "chemistry", "c11", "bn"),
    ("pH = 3 হলে দ্রবণটি অম্লীয় না ক্ষারীয়?", "pH ৭-এর কম, তাই দ্রবণটি অম্লীয়।", "chemistry", "c11", "bn"),
    ("কার্যকরী মূলক কাকে বলে?", "জৈব যৌগের যে অংশ তার রাসায়নিক ধর্ম নির্ধারণ করে, তাকে কার্যকরী মূলক বলে।", "chemistry", "c11", "bn"),
    ("পর্যায় সারণিতে মৌল কী অনুযায়ী সাজানো?", "পর্যায় সারণিতে মৌল পারমাণবিক সংখ্যা অনুযায়ী সাজানো।", "chemistry", "c11", "bn"),
    # ---- Class 11: math
    ("d/dx (x²) = কত?", "d/dx (x²) = 2x।", "math", "c11", "bn"),
    ("∫ x dx = কত?", "∫ x dx = x²/2 + C।", "math", "c11", "bn"),
    ("i² = কত, যেখানে i কাল্পনিক একক?", "i² = −1।", "math", "c11", "bn"),
    ("2×2 ম্যাট্রিক্সের নির্ণায়কের সূত্র কী?", "[[a,b],[c,d]]-এর নির্ণায়ক = ad − bc।", "math", "c11", "bn"),
    ("lim (x→0) sin x / x = কত?", "lim (x→0) sin x / x = 1।", "math", "c11", "bn"),
    ("tan θ = কী?", "tan θ = sin θ / cos θ।", "math", "c11", "bn"),
    # ---- Class 11: biology
    ("মাইটোকন্ড্রিয়ার কাজ কী?", "মাইটোকন্ড্রিয়া কোষে শক্তি (ATP) উৎপন্ন করে।", "biology", "c11", "bn"),
    ("এনজাইম কাকে বলে?", "এনজাইম হলো জৈব অনুঘটক যা বিক্রিয়ার গতি বাড়ায়।", "biology", "c11", "bn"),
    ("শ্বসনে কোন গ্যাস নির্গত হয়?", "শ্বসনে কার্বন ডাই-অক্সাইড নির্গত হয়।", "biology", "c11", "bn"),
    ("ক্লোরোপ্লাস্টের কাজ কী?", "ক্লোরোপ্লাস্টে সালোকসংশ্লেষণ ঘটে।", "biology", "c11", "bn"),
    ("রাইবোসোমের কাজ কী?", "রাইবোসোমে প্রোটিন সংশ্লেষণ হয়।", "biology", "c11", "bn"),
]


def generated():
    """One-step numeric problems with worked answers."""
    out = []
    for _ in range(60):  # percent (c6-8)
        base = rng.choice([100, 200, 400, 500, 1000])
        pct = rng.choice([10, 20, 25, 40, 50, 75])
        out.append((f"{bn(base)}-এর {bn(pct)}% কত?",
                    f"{bn(base)}-এর {bn(pct)}% = {bn(base * pct // 100)}।",
                    "math", "c6-8", "bn"))
    for _ in range(50):  # rectangle area (c6-8)
        a, b = rng.randint(3, 30), rng.randint(2, 20)
        out.append((f"দৈর্ঘ্য {bn(a)} মি ও প্রস্থ {bn(b)} মি হলে আয়তক্ষেত্রের ক্ষেত্রফল কত?",
                    f"ক্ষেত্রফল = {bn(a)} × {bn(b)} = {bn(a * b)} বর্গমিটার।",
                    "math", "c6-8", "bn"))
    for _ in range(50):  # speed (c9-10 physics-ish science)
        v, t = rng.randint(2, 30), rng.randint(2, 10)
        out.append((f"বেগ {bn(v)} m/s ও সময় {bn(t)} s হলে অতিক্রান্ত দূরত্ব কত?",
                    f"দূরত্ব = বেগ × সময় = {bn(v)} × {bn(t)} = {bn(v * t)} m।",
                    "science", "c9-10", "bn"))
    for _ in range(50):  # F = ma (c11 physics)
        m, a = rng.randint(2, 20), rng.randint(2, 15)
        out.append((f"ভর {bn(m)} kg ও ত্বরণ {bn(a)} m/s² হলে বল কত?",
                    f"F = ma = {bn(m)} × {bn(a)} = {bn(m * a)} N।",
                    "physics", "c11", "bn"))
    for _ in range(40):  # Ohm (c9-10)
        i, r = rng.randint(1, 10), rng.randint(2, 20)
        out.append((f"প্রবাহ {bn(i)} A ও রোধ {bn(r)} Ω হলে বিভব কত?",
                    f"V = IR = {bn(i)} × {bn(r)} = {bn(i * r)} V।",
                    "science", "c9-10", "bn"))
    for _ in range(40):  # derivative (c11 math)
        n = rng.randint(2, 9)
        out.append((f"d/dx (x^{bn(n)}) = কত?",
                    f"d/dx (x^{bn(n)}) = {bn(n)}x^{bn(n - 1)}।",
                    "math", "c11", "bn"))
    for _ in range(40):  # algebra (c6-8)
        x, a = rng.randint(2, 30), rng.randint(2, 40)
        out.append((f"x + {bn(a)} = {bn(x + a)} হলে x = কত?",
                    f"x = {bn(x + a)} − {bn(a)} = {bn(x)}।",
                    "math", "c6-8", "bn"))
    for _ in range(30):  # kinetic energy (c11 physics), even mass
        m, v = rng.choice([2, 4, 6, 8, 10]), rng.randint(2, 10)
        out.append((f"ভর {bn(m)} kg ও বেগ {bn(v)} m/s হলে গতিশক্তি কত?",
                    f"গতিশক্তি = ½mv² = ½ × {bn(m)} × {bn(v)}² = {bn(m * v * v // 2)} J।",
                    "physics", "c11", "bn"))
    return out


# Held-out: exact questions never in training (unseen numbers / phrasings).
EDU_TEST = [
    ("বর্গক্ষেত্রের কয়টি বাহু থাকে?", ["৪", "চার"], "math", "c1-5", "bn"),
    ("এক লিটারে কত মিলিলিটার?", ["১০০০"], "math", "c1-5", "bn"),
    ("What is the plural of 'cat'?", ["cats"], "english", "c1-5", "en"),
    ("What is the opposite of 'big'?", ["small"], "english", "c1-5", "en"),
    ("সূর্য কোন দিকে অস্ত যায়?", ["পশ্চিম"], "science", "c1-5", "bn"),
    ("২০০-এর ২৫% কত?", ["৫০"], "math", "c6-8", "bn"),
    ("দৈর্ঘ্য ১২ মি ও প্রস্থ ৫ মি হলে আয়তক্ষেত্রের ক্ষেত্রফল কত?", ["৬০"], "math", "c6-8", "bn"),
    ("x + ১৭ = ৪২ হলে x = কত?", ["২৫"], "math", "c6-8", "bn"),
    ("What is the past tense of 'eat'?", ["ate"], "english", "c6-8", "en"),
    ("What is the comparative of 'tall'?", ["taller"], "english", "c6-8", "en"),
    ("তরল পদার্থের আকার কি নির্দিষ্ট?", ["না"], "science", "c6-8", "bn"),
    ("সমকোণী ত্রিভুজের লম্ব ৩ ও ভূমি ৪ হলে অতিভুজ কত?", ["৫"], "math", "c9-10", "bn"),
    ("log₁₀(1000) = কত?", ["3", "৩"], "math", "c9-10", "bn"),
    ("Change to passive: 'She reads a book.'", ["read"], "english", "c9-10", "en"),
    ("প্রবাহ ৩ A ও রোধ ৬ Ω হলে বিভব কত?", ["১৮"], "science", "c9-10", "bn"),
    ("বেগ ১৫ m/s ও সময় ৪ s হলে অতিক্রান্ত দূরত্ব কত?", ["৬০"], "science", "c9-10", "bn"),
    ("ভর ৫ kg ও ত্বরণ ৪ m/s² হলে বল কত?", ["২০"], "physics", "c11", "bn"),
    ("ভর ৪ kg ও বেগ ৩ m/s হলে গতিশক্তি কত?", ["১৮"], "physics", "c11", "bn"),
    ("d/dx (x^৫) = কত?", ["৫x"], "math", "c11", "bn"),
    ("∫ 2x dx = কত?", ["x²"], "math", "c11", "bn"),
    ("pH = ৯ হলে দ্রবণটি অম্লীয় না ক্ষারীয়?", ["ক্ষারীয়"], "chemistry", "c11", "bn"),
    ("কোষের শক্তিঘর কোনটি?", ["মাইটোকন্ড্রিয়া"], "biology", "c11", "bn"),
]


def edu_pairs():
    pairs, seen = [], set()
    test_qs = {t[0] for t in EDU_TEST}
    for q, a, subj, band, chapter in BANGLISH + banglish_numeric():
        if q not in seen and q not in test_qs:
            seen.add(q)
            pairs.append({"q": q + " banglai bolo", "a": a, "cat": "switch",
                          "band": band, "chapter": chapter, "lang": "banglish"})
    for q, a, subj, band, lang in EDU + generated():
        if q in seen or q in test_qs:
            continue
        seen.add(q)
        pairs.append({"q": q, "a": a, "cat": f"edu-{subj}",
                      "band": band, "lang": lang})
    return pairs


def edu_test():
    items = [{"q": q, "expect": e, "cat": f"edu-{subj}", "band": band,
              "lang": lang} for q, e, subj, band, lang in EDU_TEST]
    items += [{"q": q, "expect": e, "cat": "banglish", "band": band,
               "lang": "banglish"} for q, e, subj, band in BANGLISH_TEST]
    return items

# ---- Differentiator: Banglish-in, Bangla-out ------------------------------
# Students in Bangladesh usually type Roman Bangla ("Banglish"). These pairs
# teach: question in Banglish -> answer in proper Bangla script, with
# step-by-step working for math/science. Authored originals, NCTB-style
# topics (class/subject/chapter tags), no copied board/textbook text.
# (banglish question, bangla answer, subject, band, chapter)
BANGLISH = [
    ("bangladesher rajdhani ki?", "বাংলাদেশের রাজধানী ঢাকা।", "general", "c1-5", "বাংলাদেশ পরিচিতি"),
    ("tomar naam ki?", "আমার নাম MoinulLM। আমি একটি ছোট বাংলা ভাষা-মডেল।", "general", "c1-5", "পরিচিতি"),
    ("tumi kemon acho?", "আমি ভালো আছি। তুমি কেমন আছো?", "general", "c1-5", "পরিচিতি"),
    ("pani er songket ki?", "ধাপ ১: পানিতে হাইড্রোজেন ও অক্সিজেন থাকে।\nধাপ ২: তাই পানির রাসায়নিক সংকেত H2O।", "science", "c6-8", "পদার্থের গঠন"),
    ("surjo ki ekta nokkhotro?", "হ্যাঁ। সূর্য একটি নক্ষত্র, কারণ এটি নিজের আলো তৈরি করে।", "science", "c6-8", "মহাবিশ্ব"),
    ("gach kivabe khabar toiri kore?", "ধাপ ১: গাছ সূর্যের আলো নেয়।\nধাপ ২: পানি ও কার্বন ডাই-অক্সাইড দিয়ে সালোকসংশ্লেষণে খাবার তৈরি করে।", "science", "c6-8", "উদ্ভিদ"),
    ("jor songkha kake bole?", "যে সংখ্যাকে ২ দিয়ে ভাগ করলে ভাগশেষ থাকে না, তাকে জোড় সংখ্যা বলে। যেমন ৪, ৬, ৮।", "math", "c1-5", "সংখ্যা"),
    ("tribhujer koyta bahu thake?", "ত্রিভুজের ৩টি বাহু থাকে।", "math", "c1-5", "জ্যামিতি"),
    ("ek ghontay koto minute?", "এক ঘণ্টায় ৬০ মিনিট।", "math", "c1-5", "সময়"),
    ("shotkora mane ki?", "শতকরা মানে প্রতি ১০০-তে কত। যেমন ৫০% মানে ১০০-এর মধ্যে ৫০।", "math", "c6-8", "শতকরা"),
    ("moulik songkha kake bole?", "যে সংখ্যার ১ ও নিজে ছাড়া অন্য উৎপাদক নেই, তাকে মৌলিক সংখ্যা বলে। যেমন ২, ৩, ৫, ৭।", "math", "c6-8", "সংখ্যা"),
    ("aytokhetrer khetrofoler sutro ki?", "ধাপ ১: ক্ষেত্রফল মানে ভেতরের জায়গার পরিমাণ।\nধাপ ২: আয়তক্ষেত্রের ক্ষেত্রফল = দৈর্ঘ্য × প্রস্থ।", "math", "c6-8", "পরিমিতি"),
    ("x + 5 = 12 hole x koto?", "ধাপ ১: দুই পাশ থেকে ৫ বাদ দিই।\nধাপ ২: x = ১২ − ৫ = ৭।", "math", "c6-8", "বীজগণিত"),
    ("newton er ditiyo sutro ki?", "নিউটনের দ্বিতীয় সূত্র: বল = ভর × ত্বরণ, অর্থাৎ F = ma।", "science", "c9-10", "গতি"),
    ("ohmer sutro ki?", "ধাপ ১: বিভব, প্রবাহ ও রোধের সম্পর্কই ওহমের সূত্র।\nধাপ ২: V = IR।", "science", "c9-10", "তড়িৎ"),
    ("ph scale ki mape?", "pH স্কেল দ্রবণের অম্লতা বা ক্ষারতা মাপে। ৭ নিরপেক্ষ, ৭-এর কম অম্লীয়, বেশি ক্ষারীয়।", "science", "c9-10", "অম্ল-ক্ষার"),
    ("pythagoras er upopaddo ki?", "সমকোণী ত্রিভুজে অতিভুজ² = লম্ব² + ভূমি²।", "math", "c9-10", "জ্যামিতি"),
    ("sin2 theta + cos2 theta = koto?", "sin²θ + cos²θ = 1।", "math", "c9-10", "ত্রিকোণমিতি"),
    ("dna er kaj ki?", "DNA জীবের বংশগত তথ্য ধারণ করে।", "science", "c9-10", "জীববিজ্ঞান"),
    ("vector rashi kake bole?", "যে রাশির মান ও দিক দুটোই আছে, তাকে ভেক্টর রাশি বলে। যেমন বেগ, বল।", "physics", "c11", "ভেক্টর"),
    ("mohakorsho boler sutro ki?", "ধাপ ১: দুটি ভরের মধ্যে আকর্ষণ বল থাকে।\nধাপ ২: F = G m₁m₂ / r²।", "physics", "c11", "মহাকর্ষ"),
    ("jaron kake bole?", "ইলেকট্রন ত্যাগ করাকে জারণ বলে।", "chemistry", "c11", "জারণ-বিজারণ"),
    ("molar bhor kake bole?", "এক মোল পদার্থের ভরকে মোলার ভর বলে। এর একক g/mol।", "chemistry", "c11", "মোল"),
    ("mitochondria er kaj ki?", "মাইটোকন্ড্রিয়া কোষে শক্তি (ATP) তৈরি করে, তাই একে কোষের শক্তিঘর বলে।", "biology", "c11", "কোষ"),
    ("enzyme kake bole?", "এনজাইম হলো জৈব অনুঘটক, যা বিক্রিয়ার গতি বাড়ায়।", "biology", "c11", "এনজাইম"),
    ("d/dx x square koto?", "ধাপ ১: ঘাত সামনে আসে।\nধাপ ২: d/dx (x²) = 2x।", "math", "c11", "অন্তরীকরণ"),
    ("i square koto?", "i কাল্পনিক একক, আর i² = −1।", "math", "c11", "জটিল সংখ্যা"),
    ("english e boi ke ki bole?", "'বই' শব্দের ইংরেজি হলো book।", "english", "c1-5", "শব্দভাণ্ডার"),
    ("ami school e jai english ki hobe?", "ইংরেজিতে হবে: I go to school.", "english", "c1-5", "বাক্য"),
    ("go er past tense ki?", "'go' শব্দের past tense হলো 'went'।", "english", "c6-8", "Tense"),
]

BANGLISH_TEST = [
    ("bangladesher jatiyo pakhi ki?", ["দোয়েল"], "general", "c1-5"),
    ("pani futte koto tapmatra lage?", ["১০০"], "science", "c6-8"),
    ("choturvujer koyta bahu thake?", ["৪", "চার"], "math", "c1-5"),
    ("x + 9 = 20 hole x koto?", ["১১"], "math", "c6-8"),
    ("bol kake bole?", ["বল"], "science", "c6-8"),
    ("tumi ki chatgpt?", ["না"], "general", "c1-5"),
    ("probaho 2 A r rodh 5 ohm hole bibhob koto?", ["১০"], "science", "c9-10"),
    ("kosher shoktighor konটি?", ["মাইটোকন্ড্রিয়া"], "biology", "c11"),
    ("bijaron kake bole?", ["ইলেকট্রন"], "chemistry", "c11"),
    ("d/dx x cube koto?", ["3x", "৩x"], "math", "c11"),
]

def banglish_numeric(n=80):
    out = []
    for _ in range(n // 2):
        a, b = rng.randint(6, 99), rng.randint(6, 99)
        out.append((f"{a} + {b} koto?",
                    f"Step 1: {a} ar {b} jog kori.\nStep 2: uttor {a + b}.",
                    "math", "c1-5", "যোগ"))
        a, b = rng.randint(3, 15), rng.randint(3, 12)
        out.append((f"{a} gun {b} koto?",
                    f"Step 1: {a} x {b} hisab kori.\nStep 2: uttor {a * b}.",
                    "math", "c1-5", "গুণ"))
    return out
