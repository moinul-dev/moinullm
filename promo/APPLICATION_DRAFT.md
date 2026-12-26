# Application Draft — Vorniq (for Moinul's review, not submitted)

Fill placeholders in [brackets]. Metrics marked __LIKE_THIS__ are filled
from real training logs by finalize.py before submission.

## Project name
Vorniq — a tiny Bangla-first multilingual language model trained for $0

## Team
- Moinul Islam — founder, ML & product
- [Teammate 2 name] — [role]
- [Teammate 3 name, optional] — [role]

## Problem
Bangla is spoken by about 270 million people, yet it remains low-resource
in AI. Frontier models are expensive, cloud-only and English-first, so
students and small organisations in Bangladesh and the diaspora cannot run
or adapt a Bangla model offline, on cheap devices, or in classrooms with
no internet.

## Solution
Vorniq is a 13.6M-parameter transformer trained from scratch by one
person on a free CPU: Bangla pretraining on openly licensed Wikipedia
(CC BY-SA 4.0), an English stage, and
QA fine-tuning for simple Class 1–11 Math/English/Science questions.
Everything is open and reproducible: live dashboard with the real loss
curve, raw samples, held-out QA results including failures, and full code.

- Live demo: https://moinullm.pages.dev
- Code: https://github.com/moinul-dev/moinullm
- Portfolio: https://moinul-studio.pages.dev

## Traction / proof so far (honest)
- Working model + live demo + open code, built at $0 training cost.
- Pretraining loss 9.478 → 1.070 over 10,000 steps.
- Held-out QA test (84 scored questions never seen in training, greedy decoding): **6/84** answers contained the expected answer (bn 5/54, en 0/10, banglish 1/20). Error loop: 4/84 → 5/84 → 6/84 across two correction rounds, then plateau. QA fine-tune base was the CPU checkpoint; GPU checkpoint is secured for re-basing. Failures published in eval/failures.md.
- No paying users yet. This is a proof stage, stated plainly.

## Market
Students and teachers (Class 1–11), Bangla learning
products, NGOs and schools needing offline language tools, and small
businesses wanting on-device Bangla assistants without cloud API bills.

## Business / revenue model (planned, not yet earned)
1. Custom fine-tuning and tiny-model integration services via Moinul Studio.
2. Education licensing: offline classroom/demo packages for schools & NGOs.
3. Sponsored open-source development / grants for low-resource languages.
No revenue is claimed today; these are the intended routes.

## Roadmap
1. Proper multilingual tokenizer + longer GPU training run.
2. More openly licensed Bangla instruction data; stronger QA.
3. On-device demo app for classrooms with no internet.
4. User testing with students/teachers; publish results honestly.

## The ask
Mentorship, GPU credits and visibility to take a $0 proof into a usable
offline learning tool for Bangla-first multilingual education.

## Honest limits
13.6M parameters (~74× smaller than 1B). Answers simple familiar
questions only and can be wrong. Not ChatGPT, not a knowledge source.
Hindi/Urdu/Arabic were dropped in the pivot to protect Bangla quality. Full model card and failures
log are public in the repository.
