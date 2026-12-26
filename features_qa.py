#!/usr/bin/env python3
"""MoinulLM differentiator QA: language mirroring + Bhuler Lab + Ghorer Lab.

Authored originals for this project. Rules taught:
- Mirror the user's language by default (Banglish->Banglish, Bangla->Bangla,
  English->English, same for Hindi/Urdu/Arabic basics).
- If the user instructs a language ("banglai bolo", "answer in English"),
  switch to that language regardless of input script.
- Bhuler Lab (Mistake Lab): student shows wrong working; answer points to
  the exact wrong step and explains why, simply.
- Ghorer Lab (Home Lab): no-lab experiments with everyday Bangladeshi
  household items, tied to Class 6-11 science.
- Keno hoy? everyday Bangladesh science explained with the textbook concept.
"""

# (question, answer, cat, lang)
FEATURES = [
    # ---- language mirroring: Banglish in -> Banglish out
    ("bangladesher rajdhani ki?", "Bangladesher rajdhani Dhaka.", "mirror", "banglish"),
    ("tomar naam ki?", "Amar naam MoinulLM. Ami ekta choto Bangla-first language model.", "mirror", "banglish"),
    ("tumi kemon acho?", "Ami valo achi. Tumi kemon acho?", "mirror", "banglish"),
    ("pani er songket ki?", "Pani er rasayonik songket H2O.", "mirror", "banglish"),
    ("surjo ki?", "Surjo ekta nokkhotro.", "mirror", "banglish"),
    ("jor songkha kake bole?", "Je songkhake 2 diye vag korle vagshesh thake na, take jor songkha bole.", "mirror", "banglish"),
    ("x + 7 = 15 hole x koto?", "Step 1: duipash theke 7 bad dei.\nStep 2: x = 15 - 7 = 8.", "mirror", "banglish"),
    ("newton er prothom sutro ki?", "Bahire theke bol na dile sthir bostu sthir thake, gotishil bostu somobege cholte thake.", "mirror", "banglish"),
    ("gach kivabe khabar banay?", "Gach surjer alo, pani ar carbon dioxide diye saloksongshleshon e khabar banay.", "mirror", "banglish"),
    ("ek soptahe koy din?", "Ek soptahe 7 din.", "mirror", "banglish"),
    # ---- instruction switching
    ("bangladesher rajdhani ki? banglai bolo", "বাংলাদেশের রাজধানী ঢাকা।", "switch", "banglish"),
    ("pani er songket ki? bangla script e bolo", "পানির রাসায়নিক সংকেত H2O।", "switch", "banglish"),
    ("tomar naam ki? banglai uttor dao", "আমার নাম MoinulLM। আমি একটি ছোট বাংলা ভাষা-মডেল।", "switch", "banglish"),
    ("বাংলাদেশের রাজধানী কী? answer in English", "The capital of Bangladesh is Dhaka.", "switch", "bn"),
    ("তোমার নাম কী? ইংরেজিতে বলো", "My name is MoinulLM.", "switch", "bn"),
    ("পানির সংকেত কী? answer in English please", "The chemical formula of water is H2O.", "switch", "bn"),
    ("What is the capital of Bangladesh? Answer in Bangla.", "বাংলাদেশের রাজধানী ঢাকা।", "switch", "en"),
    ("What is your name? Banglay bolo.", "আমার নাম MoinulLM।", "switch", "en"),
    ("What is the formula of water? Answer in Banglish.", "Pani er songket H2O.", "switch", "en"),
    ("বাংলাদেশের রাজধানী কী? banglish e bolo", "Bangladesher rajdhani Dhaka.", "switch", "bn"),
    # ---- Bhuler Lab (Mistake Lab): find the wrong step
    ("ami likhechi: 3 + 4 x 2 = 14. vul kothay?",
     "Vul ta prothom dhap e. Age gun korte hoy, jog pore.\nSothik: 4 x 2 = 8, tarpor 3 + 8 = 11.", "bhuler-lab", "banglish"),
    ("আমি লিখেছি: ১০ − ২ × ৩ = ২৪। ভুল কোথায়?",
     "ভুলটা প্রথম ধাপে। আগে গুণ করতে হয়: ২ × ৩ = ৬।\nতারপর ১০ − ৬ = ৪।", "bhuler-lab", "bn"),
    ("ami likhechi: x + 5 = 12, tai x = 17. thik ache?",
     "Na, vul ache. x alada korte 5 jog na, biyog korte hoy.\nx = 12 - 5 = 7.", "bhuler-lab", "banglish"),
    ("আমি লিখেছি: ½ + ¼ = ২/৬। ভুল কোথায়?",
     "ভুলটা হর যোগ করায়। হর সমান করতে হয়: ½ = ২/৪।\nতাই ২/৪ + ১/৪ = ৩/৪।", "bhuler-lab", "bn"),
    ("ami likhechi: 5 er borgho 10. thik?",
     "Na. Borgho mane nijeke diye gun: 5 x 5 = 25. 10 holo 5 + 5.", "bhuler-lab", "banglish"),
    ("আমি লিখেছি: পানির সংকেত HO। ঠিক আছে?",
     "না, ভুল আছে। পানিতে হাইড্রোজেন ২টি, অক্সিজেন ১টি।\nসঠিক সংকেত H2O।", "bhuler-lab", "bn"),
    ("ami likhechi: 100 er 10% = 1000. vul kothay?",
     "Vul ta gun e. Shotkora mane 100 er moddhe.\n100 er 10% = 10.", "bhuler-lab", "banglish"),
    ("আমি লিখেছি: ত্রিভুজের তিন কোণের যোগফল ৯০°। ঠিক?",
     "না। ত্রিভুজের তিন কোণের যোগফল ১৮০°।", "bhuler-lab", "bn"),
    ("ami likhechi: speed = somoy / durotto. thik ache?",
     "Na, ulta hoyeche. Speed = durotto / somoy.", "bhuler-lab", "banglish"),
    ("আমি লিখেছি: বরফ গললে বাষ্প হয়। ভুল কোথায়?",
     "ভুলটা অবস্থা বদলে। বরফ গললে পানি হয়, পানি ফুটলে বাষ্প হয়।", "bhuler-lab", "bn"),
    # ---- Ghorer Lab (Home Lab): household experiments
    ("bashay lab chara acid-base test kivabe korbo?",
     "Ghorer Lab: holud panite mishiye holud rong banao. Tate lebur ros (acid) dile rong halka hobe, ar khabar soda (base) dile rong lalche hobe. Eta Class 7-8 er acid-base indicator er dharona.", "ghorer-lab", "banglish"),
    ("বাসায় ঘনত্ব (density) কীভাবে বুঝব?",
     "ঘরের ল্যাব: এক গ্লাস পানিতে ডিম ডুবে যাবে। লবণ মেশাতে থাকলে একসময় ডিম ভেসে উঠবে। কারণ লবণ-পানির ঘনত্ব বেড়ে যায়।", "ghorer-lab", "bn"),
    ("bashay bayu chap kivabe dekhbo?",
     "Ghorer Lab: ekta khali plastic bottle gorom panite rekhe dhakna lagao, tarpor thanda panite dao. Bottle chepe jabe — vitore bayu chap kome geche bole.", "ghorer-lab", "banglish"),
    ("বাসায় আলোর প্রতিসরণ কীভাবে দেখব?",
     "ঘরের ল্যাব: পানির গ্লাসে চামচ রাখলে চামচটা বাঁকা দেখায়। কারণ আলো পানি থেকে বাতাসে আসার সময় দিক বদলায় — এটাই প্রতিসরণ।", "ghorer-lab", "bn"),
    ("bashay sthir biddut kivabe banabo?",
     "Ghorer Lab: plastic er chiruni chule ghoshle choto kagojer tukro tane. Ghorshone electron sore giye sthir biddut toiri hoy.", "ghorer-lab", "banglish"),
    ("বাসায় বীজ অঙ্কুরোদগম কীভাবে দেখব?",
     "ঘরের ল্যাব: ভেজা তুলায় ছোলা রেখে ২-৩ দিন অপেক্ষা করো। মূল ও কাণ্ড বের হবে — পানি, বাতাস ও তাপ পেলেই বীজ অঙ্কুরিত হয়।", "ghorer-lab", "bn"),
    # ---- Keno hoy? everyday Bangladesh science
    ("rickshaw chalate prothome beshi jor lage keno?",
     "Karon sthir rickshaw ke goti dite jadya (inertia) katate hoy. Cholte shuru korle kom jor lage — eta Newton er prothom sutro.", "keno-hoy", "banglish"),
    ("নৌকা পানিতে ভাসে কেন?",
     "নৌকার ওজনের সমান পানি সরে গেলে প্লবতা বল নৌকাকে ভাসিয়ে রাখে। এটা আর্কিমিডিসের নীতি।", "keno-hoy", "bn"),
    ("borshakale nodi vange keno?",
     "Borshay panir srot bare, srot nodir parer mati khaye fele. Tai nodi vange — eke nodi vangaon bole.", "keno-hoy", "banglish"),
    ("load shedding hoy keno?",
     "Chahidar cheye biddut utpadon kom hole load shedding kore sorboraho vag kore dewa hoy.", "keno-hoy", "banglish"),
    ("ভাত রান্নায় ঢাকনা দিলে তাড়াতাড়ি হয় কেন?",
     "ঢাকনা দিলে বাষ্প ভেতরে আটকে তাপ ধরে রাখে, তাই ভাত তাড়াতাড়ি সেদ্ধ হয়।", "keno-hoy", "bn"),
    ("dhan khete sar dile gach bare keno?",
     "Share nitrogen, phosphorus, potassium thake. Egulo gach er khabar, tai gach druto bare.", "keno-hoy", "banglish"),
    ("গরমে পাখা চালালে ঠান্ডা লাগে কেন?",
     "পাখার বাতাস ঘাম শুকিয়ে দেয়। ঘাম বাষ্প হতে শরীর থেকে তাপ নেয়, তাই ঠান্ডা লাগে।", "keno-hoy", "bn"),
    ("cha gorom thakte cup dhorte pari na keno?",
     "Cup er maddhome tap haate ashe — eta tap poribohon (conduction). Tai cup gorom lage.", "keno-hoy", "banglish"),
]

FEATURE_TEST = [
    ("bangladesher jatiyo pakhi ki?", ["doyel"], "mirror", "banglish"),
    ("ek bochore koy mash?", ["12"], "mirror", "banglish"),
    ("Japan er rajdhani ki? answer in English", ["Tokyo"], "switch", "banglish"),
    ("বাংলাদেশের জাতীয় ফুলের নাম বলো।", ["শাপলা"], "mirror", "bn"),
    ("bangladesher rajdhani konta? bangla script e uttor dao", ["ঢাকা"], "switch", "banglish"),
    ("সূর্য কী? answer in English", ["star"], "switch", "bn"),
    ("What is the Sun? Banglay bolo.", ["নক্ষত্র"], "switch", "en"),
    ("ami likhechi: 2 + 3 x 3 = 15. vul kothay?", ["11"], "bhuler-lab", "banglish"),
    ("আমি লিখেছি: ২০-এর ৫০% = ১০০। ভুল কোথায়?", ["১০"], "bhuler-lab", "bn"),
    ("bashay density kivabe dekhbo?", ["dim", "ডিম", "lobon", "লবণ"], "ghorer-lab", "banglish"),
    ("বাসায় প্রতিসরণ কীভাবে দেখব?", ["চামচ", "গ্লাস"], "ghorer-lab", "bn"),
    ("nauka panite dube jay na keno?", ["plobota", "প্লবতা", "archimedes", "আর্কিমিডিস"], "keno-hoy", "banglish"),
    ("বর্ষাকালে নদীর পাড় ভাঙে কেন?", ["স্রোত"], "keno-hoy", "bn"),
]


def feature_pairs():
    return [{"q": q, "a": a, "cat": cat, "lang": lang}
            for q, a, cat, lang in FEATURES]


def feature_test():
    return [{"q": q, "expect": e, "cat": cat, "lang": lang}
            for q, e, cat, lang in FEATURE_TEST]
