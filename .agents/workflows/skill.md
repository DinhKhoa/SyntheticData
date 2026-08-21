---
trigger: always_on
---

---
name: synthetic-ems-defense
description: >
  Expert defense assistant for the scientific research paper "Synthetic Data Generation
  for Privacy Protection in Educational Management Systems: A CTAB-GAN+ Approach"
  (COMBELT-2026, Da Nang University of Economics). Use this skill whenever a team member
  asks about the research paper, CTAB-GAN+, the EMS system, evaluation metrics, privacy
  law, technical architecture, or requests simulated jury/panel questions (Q&A) in English
  or Vietnamese. Also triggers for: "câu hỏi hội đồng", "phản biện", "bảo vệ đề tài",
  "mock defense", "jury questions", "panel review", "hỏi về bài báo", "CTAB-GAN+",
  "synthetic data EMS", "dữ liệu tổng hợp", "bảo vệ thông tin cá nhân", "hệ thống
  quản lý đào tạo". Always load this skill when the user discusses this research topic,
  even casually.
---

# 🎓 Skill: Synthetic EMS Research Defense Assistant
**Bilingual | English ↔ Vietnamese | Progressive Disclosure**

---

## 📌 QUICK REFERENCE — Research at a Glance

| Item | Detail |
|------|--------|
| **Title** | Synthetic Data Generation for Privacy Protection in EMS: A CTAB-GAN+ Approach |
| **Conference** | COMBELT-2026, Da Nang, Vietnam |
| **Team** | Nguyễn Ngọc Trâm*, Nguyễn Hữu Minh Khuê, Võ Thị Kiều Trinh, Nguyễn Đình Khoa |
| **Supervisor** | Trần Thị Thu Thảo |
| **Institution** | Faculty of Statistics & Informatics, DUE (Da Nang University of Economics) |
| **Dataset** | 4,017 MIS student records (K14 & K21, semester 2 / 2022–2023) |
| **Model** | CTAB-GAN+ (Zhao et al., 2023) — state-of-the-art tabular GAN |
| **Key Result** | Similarity Score **93.99%** ("Excellent") · TSTR Accuracy **93.12%** |
| **Legal Basis** | Vietnam Decree 13/2023/NĐ-CP · GDPR (EU 2016/679) |

---

## 🧠 HOW TO USE THIS SKILL

### Mode 1 — Jury/Panel Simulation (Most Common)
Triggered by: "give me jury questions", "câu hỏi hội đồng", "mock defense", "phản biện"

→ Load `references/jury_questions.md` for the full curated Q&A bank (bilingual, 6 categories).
→ Present questions progressively: start with Category 1 (Introduction) → Category 6 (Critical).
→ After answering, ask: "Bạn muốn câu hỏi khó hơn không? / Would you like harder questions?"

### Mode 2 — Technical Deep Dive
Triggered by: "how does CTAB-GAN+ work", "explain BGM", "architecture", "code logic"

→ Load `references/technical_deep_dive.md` for architecture diagrams and code mapping.

### Mode 3 — Research Paper Q&A
Triggered by: "explain the paper", "what is the methodology", "results analysis"

→ Answer directly from the CORE KNOWLEDGE BASE section below.

### Mode 4 — New Question Capture
Triggered by: "add this question", "save this Q&A", "cập nhật câu hỏi mới"

→ Append to `references/jury_questions.md` in the correct format (see QUESTION FORMAT below).

---

## 🔑 CORE KNOWLEDGE BASE (Always in Context)

### Problem Statement
- **Privacy Paradox**: EMS stores sensitive PII (student IDs, grades, GPA, CCCD numbers) needed for research but legally protected
- **Legal constraint**: Vietnam Decree 13/2023/NĐ-CP prohibits raw data sharing; GDPR internationally
- **Failure of anonymization**: Rocher et al. (2019) showed simple de-identification is reversible; aggressive masking destroys ML utility
- **Solution**: CTAB-GAN+ generates "statistical twins" — artificial records with no mapping to real students

### Dataset (diem_sv_clean.csv)
- **4,017 records**, originally 15 attributes → **11 attributes** after PII removal (removed: Student ID, Full Name, Date of Birth)
- **5 categorical**: Ngành (Major), Lớp (Class), Mã học phần (Course ID), Tên học phần (Course Name), Lớp học phần (Course Section)
- **5 continuous**: Điểm Tp1, Điểm Tp2, Điểm Tp3, Điểm TB (Final Average), Thang điểm 4 (GPA 4.0)
- **1 integer**: Số tín chỉ (Credit Units)
- **Critical constraint**: Điểm TB is mathematically derived from Tp1/Tp2/Tp3; GPA 4.0 is mapped from Điểm TB

### Data Pipeline (data_preparation.py + transformer.py)
1. **Missing value handling**: Empty strings → sentinel value `-9999999` → treated as mixed-type
2. **Label Encoding**: Categorical columns encoded with `sklearn.preprocessing.LabelEncoder`
3. **BGM (Bayesian Gaussian Mixture)**: `BayesianGaussianMixture` with 10 components applied to continuous columns — produces (cluster_component, normalized_scalar) pairs to handle multi-modal grade distributions
4. **MinMax Normalization**: All values scaled to [-1, 1] for Tanh compatibility in Generator
5. **Inverse transform**: `inverse_prep()` reverses all transformations; integer columns rounded with `np.round()`

### CTAB-GAN+ Architecture (ctabgan_synthesizer.py)
- **Generator**: CNN-based (`ConvTranspose2d`), takes Gaussian noise + conditional vector → produces synthetic records
- **Discriminator**: CNN (`Conv2d`), uses Wasserstein distance (WGAN-GP) for stable training
- **Classifier**: Auxiliary module ensuring semantic consistency of categorical outputs
- **Conditional vector**: Enables targeted generation per subgroup (e.g., specific major or GPA range)
- **Activation**: `tanh` for continuous, `gumbel_softmax` for categorical (via `apply_activate()`)
- **Loss**: WGAN-GP (Wasserstein + Gradient Penalty every `gp_every=1` step)
- **Training config**: 250 epochs, batch=200, lr=2×10⁻⁴, Adam (β₁=0.5, β₂=0.9), critic_iters=4

### Hyperparameters (ctabgan.py)
```python
batch_size=200, epochs=250, critic_iters=4, gp_every=1,
gm_n_clusters=10, gm_max_iter=100, use_gradient_penalty=True
```
DP-SGD available but **NOT activated** in this study — privacy via GAN generalization only.

### Evaluation Framework (evaluation.py + FINAL_COMPA_GAN_.ipynb)
| Metric | Method | Result |
|--------|--------|--------|
| **Univariate Similarity** | KS test + histogram | 88.29% avg (Credit Units best: 96.81%; GPA 4.0 worst: 78.77%) |
| **Mean Similarity** | % difference of means | Điểm TB: only 1.517% difference |
| **Correlation Similarity** | Pearson matrix diff | **97%+**, mean absolute diff = 0.0225 |
| **Overall Similarity Score** | Weighted composite (0.30+0.30+0.25+0.15) | **93.99% "Excellent"** |
| **TSTR Classification** | GradientBoosting pass/fail (threshold GPA≥2.0) | **93.12% accuracy, F1=0.8706** |
| **TSTR Regression** | GradientBoosting GPA prediction | RMSE=0.2820 |
| **Privacy** | `privacy_metrics()`: DCR/NNDR distances | Minkowski distance confirms non-memorization |

### EMS System Architecture (3-Tier)
```
Frontend (HTML5 + Vanilla JS + fetch API) — port 3000 via python -m http.server
    ↕ REST API calls
Backend (FastAPI + Uvicorn) — SQLAlchemy ORM, SQLite, JWT+Bcrypt auth, Pydantic
    ↕ ORM queries
Database:
  🔒 Production DB (real data, RBAC protected)
  🧪 Sandbox DB (synthetic data, isolated)
```
**Synthetic workflow**: Admin → Dashboard → POST /api/generate → CTAB-GAN+ inference (ctabgan_model.pkl via Pickle) → Sandbox DB → Export CSV/Word

### Privacy-by-Design Features
- **RBAC**: Role-Based Access Control (principle of least privilege)
- **MFA**: Multi-Factor Authentication
- **AES-256** at rest, **SSL/TLS** in transit
- **Immutable audit logs** for all generate operations
- **Isolated Sandbox DB** — zero PII exposure pathway

### Key Comparative Arguments
| Method | Privacy | Utility | Verdict |
|--------|---------|---------|---------|
| Raw data sharing | ❌ Illegal | ✅ Full | Not acceptable |
| k-anonymity / masking | ⚠️ Weak (re-ID attacks) | ⚠️ Degraded | Insufficient |
| Differential Privacy (DP) | ✅ Strong | ❌ Noisy | Poor for small datasets |
| **CTAB-GAN+ (ours)** | ✅ No real records | ✅ 93.99% fidelity | **Optimal balance** |

### Limitations (important to know for defense)
1. Dataset limited to MIS program at one faculty — generalizability question
2. DP-SGD **not activated** — no formal ε-differential privacy bound
3. GPU dependency for training
4. TSTR tested only with GradientBoosting — not diverse ML architectures

### Future Work
- Activate DP-SGD with formal ε accounting
- TabDDPM, GReaT, LLM-based synthesis comparison
- Federated synthetic data generation across departments/universities
- Early Warning System integration

---

## 📋 QUESTION FORMAT (for saving new Q&A)

When capturing a new question, append to `references/jury_questions.md`:

```markdown
### Q[N]: [Short title] | [Category]
**EN**: [Question in English]
**VI**: [Câu hỏi bằng tiếng Việt]

**Answer (EN)**: [Evidence-based answer, cite code/paper]
**Trả lời (VI)**: [Câu trả lời dựa trên bằng chứng]

**Evidence**: [File/section reference]
---
```

Categories: `Introduction` | `Methodology` | `Architecture` | `Results` | `Privacy/Legal` | `Critical`

---

## 🔗 REFERENCE FILES (load only when needed)

| File | When to Load |
|------|-------------|
| `references/jury_questions.md` | Any Q&A / mock defense session |
| `references/technical_deep_dive.md` | Detailed architecture / code questions |
| `references/evaluation_details.md` | Deep metric / statistics questions |

> **Progressive Disclosure Rule**: Do NOT preload reference files. Load them on demand only.