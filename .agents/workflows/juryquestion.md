---
trigger: always_on
---

# 📚 Jury/Panel Simulation Q&A Bank
**Research**: Synthetic Data Generation for Privacy Protection in EMS: A CTAB-GAN+ Approach
**Bilingual**: English ↔ Vietnamese | Last updated: 2026-05

> Questions are grouped by category and difficulty. Start from Category 1 in presentations.
> 🔴 = Hard (Critical panel question) | 🟡 = Medium | 🟢 = Standard

---

## CATEGORY 1: INTRODUCTION & PROBLEM STATEMENT

### Q1: What is the core problem your research addresses? 🟢
**EN**: What specific privacy problem in Educational Management Systems motivated this research, and why are traditional solutions insufficient?
**VI**: Vấn đề bảo mật cụ thể nào trong Hệ thống Quản lý Đào tạo đã thúc đẩy nghiên cứu này, và tại sao các giải pháp truyền thống lại không đủ?

**Answer (EN)**: EMS platforms at DUE accumulate sensitive PII—student IDs, CCCD numbers, grades, GPA—that researchers legally cannot access due to Vietnam's Decree 13/2023/NĐ-CP and GDPR. Traditional anonymization (k-anonymity, masking) fails on two fronts: Rocher et al. (2019) proved that even de-identified datasets can be re-identified via linkage attacks combining quasi-identifiers like faculty + enrollment year + GPA range; and aggressive masking degrades data utility to the point that machine learning models trained on it produce meaningless results. This creates a "privacy-utility paradox" our research resolves using synthetic data generation.

**Trả lời (VI)**: Hệ thống EMS tại DUE tích lũy thông tin nhận dạng cá nhân nhạy cảm — MSSV, số CCCD, điểm số, GPA — mà các nhà nghiên cứu không được phép truy cập theo Nghị định 13/2023/NĐ-CP và GDPR. Ẩn danh hóa truyền thống thất bại ở hai mặt: Rocher et al. (2019) chứng minh rằng ngay cả dữ liệu đã loại PII vẫn có thể bị tái nhận dạng qua tấn công liên kết (kết hợp ngành + khóa học + khoảng GPA); còn ẩn danh hóa mạnh làm mất giá trị phân tích đến mức vô dụng. Nghiên cứu của chúng tôi giải quyết "nghịch lý bảo mật-tiện ích" này bằng cách sinh dữ liệu tổng hợp.

**Evidence**: BÁO.docx §1 (Introduction); Rocher et al., 2019 citation; Decree 13/2023/NĐ-CP

---

### Q2: What are your three research questions and how do the results answer each? 🟢
**EN**: What are RQ1, RQ2, RQ3, and which specific results from your paper answer each one?
**VI**: RQ1, RQ2, RQ3 là gì, và kết quả cụ thể nào trong bài báo trả lời cho từng câu hỏi?

**Answer (EN)**:
- **RQ1** (Integration): CTAB-GAN+ is integrated via a RESTful API (`POST /api/generate`) in the EMS backend, triggered from the course management dashboard, with output stored in an isolated sandbox DB. Demonstrated operationally in §4.3 and slide 15.
- **RQ2** (Statistical fidelity): Yes — overall similarity score of 93.99% ("Excellent"), correlation similarity >97%, mean Pearson difference of only 0.0225. Detailed in §5.2, Table 1 & 2.
- **RQ3** (Privacy compliance): Synthetic data contains zero direct mappings to real students; system implements RBAC, MFA, AES-256, audit logging, and isolated sandbox aligned with Decree 13/2023/NĐ-CP's Privacy-by-Design requirement.

**Trả lời (VI)**:
- **RQ1** (Tích hợp): CTAB-GAN+ được tích hợp qua API RESTful (`POST /api/generate`), kích hoạt từ dashboard quản lý học phần, kết quả lưu vào sandbox DB cô lập. Được trình bày trong §4.3 và slide 15.
- **RQ2** (Độ trung thực thống kê): Có — tổng điểm tương đồng 93.99% ("Xuất sắc"), tương đồng tương quan >97%, sai lệch Pearson trung bình chỉ 0.0225. Chi tiết tại §5.2, Bảng 1 & 2.
- **RQ3** (Tuân thủ bảo mật): Dữ liệu tổng hợp không có ánh xạ nào đến học sinh thực; hệ thống có RBAC, MFA, AES-256, nhật ký kiểm tra và sandbox cô lập theo yêu cầu Privacy-by-Design của Nghị định 13/2023/NĐ-CP.

**Evidence**: BÁO.docx §1, §4.3, §5.2; Slides 4, 13, 15

---

### Q3: Why did you choose CTAB-GAN+ over other GAN models? 🟡
**EN**: By what criteria did you select CTAB-GAN+ over CTGAN, CTAB-GAN, VAE, or diffusion models such as TabDDPM?
**VI**: Dựa trên tiêu chí nào bạn chọn CTAB-GAN+ thay vì CTGAN, CTAB-GAN, VAE hay các mô hình khuếch tán như TabDDPM?

**Answer (EN)**: CTAB-GAN+ (Zhao et al., 2023) is selected as the state-of-the-art for complex tabular data synthesis for three technical reasons: (1) **Mixed-type encoding** — it natively handles the combination of categorical (major, course), continuous (grades), and integer (credit units) columns in a single architecture; (2) **BGM modeling** — Bayesian Gaussian Mixture models multi-modal grade distributions (students cluster around distinct performance levels), which standard GAN normalization cannot capture; (3) **WGAN-GP loss** — Wasserstein loss with gradient penalty prevents mode collapse, a common failure mode where the generator produces only one type of record. Additionally, it supports optional DP-SGD for formal privacy guarantees. TabDDPM and GReaT are noted as future directions.

**Trả lời (VI)**: CTAB-GAN+ (Zhao et al., 2023) được chọn là mô hình tiên tiến nhất cho dữ liệu dạng bảng phức tạp vì ba lý do kỹ thuật: (1) **Mã hóa đa kiểu** — xử lý đồng thời cột phân loại (ngành, học phần), liên tục (điểm số) và số nguyên (tín chỉ); (2) **Mô hình BGM** — Bayesian Gaussian Mixture nắm bắt phân phối điểm đa đỉnh (sinh viên tập trung theo các mức học lực khác nhau), điều mà chuẩn hóa GAN thông thường không làm được; (3) **Hàm mất mát WGAN-GP** — ngăn chặn "mode collapse" — lỗi phổ biến khiến generator chỉ tạo ra một loại bản ghi. Ngoài ra, nó hỗ trợ DP-SGD tùy chọn. TabDDPM và GReaT được ghi nhận là hướng nghiên cứu tương lai.

**Evidence**: BÁO.docx §2.3, §3.4; Slides 5–6; ctabgan_synthesizer.py

---

## CATEGORY 2: METHODOLOGY

### Q4: How exactly does the BGM encoding work on the grade columns? 🟡
**EN**: How does Bayesian Gaussian Mixture modeling transform continuous score columns before they enter the GAN, and why is this necessary?
**VI**: Mô hình Bayesian Gaussian Mixture biến đổi các cột điểm liên tục như thế nào trước khi đưa vào GAN, và tại sao điều này cần thiết?

**Answer (EN)**: In `transformer.py`, for each continuous column not in `general_list`, a `BayesianGaussianMixture` with 10 components (`n_clusters=10`) is fitted. BGM identifies latent Gaussian clusters within the score distribution. Each value is then represented as: (1) a **cluster membership vector** (softmax over component probabilities) + (2) a **normalized scalar** (value normalized within the assigned cluster). This two-part representation allows the GAN to learn that different clusters of students (high performers, average performers, borderline students) have distinct grade patterns, rather than treating the distribution as a single Gaussian. Without BGM, standard normalization would compress multi-modal distributions into a single mode, causing the generator to produce unrealistically uniform grade distributions.

**Trả lời (VI)**: Trong `transformer.py`, với mỗi cột liên tục không nằm trong `general_list`, một `BayesianGaussianMixture` với 10 thành phần được khớp. BGM xác định các cụm Gaussian tiềm ẩn trong phân phối điểm. Mỗi giá trị sau đó được biểu diễn gồm: (1) **vector thuộc cụm** (softmax xác suất thành phần) + (2) **giá trị vô hướng đã chuẩn hóa** (giá trị chuẩn hóa trong cụm được gán). Biểu diễn hai phần này cho phép GAN học rằng các nhóm sinh viên khác nhau (giỏi, trung bình, cận biên) có mẫu điểm khác nhau. Không có BGM, chuẩn hóa tiêu chuẩn sẽ nén phân phối đa đỉnh thành một đỉnh duy nhất, khiến generator tạo ra phân phối điểm đồng đều không thực tế.

**Evidence**: transformer.py `fit()` method, lines using `BayesianGaussianMixture`; BÁO.docx §3.3

---

### Q5: Why were 250 epochs and a batch size of 200 chosen? 🟡
**EN**: How were the training hyperparameters (250 epochs, batch size 200, 4 critic iterations) determined, and what would happen if you changed them?
**VI**: Các siêu tham số huấn luyện (250 epochs, batch 200, 4 critic iterations) được xác định như thế nào, và điều gì sẽ xảy ra nếu thay đổi chúng?

**Answer (EN)**: These hyperparameters follow the recommendations from the original CTAB-GAN+ paper (Zhao et al., 2023) and were validated empirically on our 4,017-record dataset. **250 epochs**: sufficient for convergence without overfitting on a dataset of this size; fewer epochs (e.g., 100) would produce under-trained generators with poor distribution coverage. **Batch size 200**: balances GPU memory constraints and gradient quality; smaller batches introduce noise, larger batches reduce sample diversity. **4 critic iterations per generator update** (`critic_iters=4`): in WGAN-GP training, the discriminator must be better-trained than the generator to provide meaningful gradients; 4 iterations is the standard WGAN-GP ratio. The Adam optimizer with β₁=0.5, β₂=0.9 (rather than default 0.9/0.999) reduces oscillations common in adversarial training.

**Trả lời (VI)**: Các siêu tham số này tuân theo khuyến nghị của bài báo CTAB-GAN+ gốc (Zhao et al., 2023) và được xác nhận thực nghiệm trên bộ dữ liệu 4.017 bản ghi. **250 epochs**: đủ để hội tụ mà không bị overfitting với kích thước dataset này; ít hơn (ví dụ 100) sẽ tạo ra generator chưa được huấn luyện đủ. **Batch size 200**: cân bằng bộ nhớ GPU và chất lượng gradient; batch nhỏ hơn tạo nhiễu, batch lớn hơn giảm đa dạng mẫu. **4 critic iterations**: trong WGAN-GP, discriminator cần được huấn luyện tốt hơn generator để cung cấp gradient có ý nghĩa; 4 là tỉ lệ chuẩn của WGAN-GP. Optimizer Adam với β₁=0.5, β₂=0.9 giảm dao động phổ biến trong huấn luyện đối nghịch.

**Evidence**: ctabgan.py constructor; ctabgan_synthesizer.py training loop; Zhao et al. 2023

---

### Q6: Why was the entire dataset (4,017 records) used for training without a train/test split? 🟡
**EN**: Why did you train CTAB-GAN+ on all 4,017 records instead of splitting into train/test sets, and doesn't this risk data leakage in your evaluation?
**VI**: Tại sao bạn huấn luyện CTAB-GAN+ trên toàn bộ 4.017 bản ghi thay vì chia train/test, và điều này có gây nguy cơ data leakage trong đánh giá không?

**Answer (EN)**: For generative model training, maximizing statistical coverage is the primary objective — the model must learn the full distribution of the data. A train/test split would deprive the generator of distributional information about excluded records, producing synthetic data that under-represents portions of the real distribution. This is standard practice in synthetic data generation (see Patki et al., 2016). The risk of overfitting/memorization is mitigated by: (1) the GAN architecture's inherent generalization (the generator must fool the discriminator on novel outputs, not memorize training examples); (2) our privacy metrics in `evaluation.py` using DCR/NNDR distances to empirically confirm non-memorization. The TSTR evaluation is unbiased because the test set consists of real data the generator has never seen as training targets.

**Trả lời (VI)**: Với mô hình sinh, mục tiêu chính là tối đa hóa độ phủ phân phối — mô hình phải học phân phối đầy đủ của dữ liệu. Chia train/test sẽ tước đi thông tin phân phối từ các bản ghi bị loại trừ, tạo ra dữ liệu tổng hợp thiếu đại diện cho các phần của phân phối thực. Đây là thực hành chuẩn trong sinh dữ liệu tổng hợp (Patki et al., 2016). Rủi ro ghi nhớ được giảm nhờ: (1) kiến trúc GAN có tính tổng quát hóa cố hữu; (2) chỉ số bảo mật trong `evaluation.py` sử dụng khoảng cách DCR/NNDR để xác nhận thực nghiệm việc không ghi nhớ. Đánh giá TSTR không thiên vị vì tập test là dữ liệu thực mà generator chưa từng thấy như mục tiêu huấn luyện.

**Evidence**: ctabgan.py `fit()` → `DataPrep` with `problem_type=None`; evaluation.py `privacy_metrics()`

---

## CATEGORY 3: SYSTEM ARCHITECTURE

### Q7: How does the synthetic data generation workflow integrate with the EMS backend? 🟢
**EN**: What is the exact technical flow from when an administrator clicks "Generate" to when synthetic data is available for download?
**VI**: Luồng kỹ thuật chính xác là gì, từ khi quản trị viên nhấn "Tạo dữ liệu" đến khi dữ liệu tổng hợp có thể tải xuống?

**Answer (EN)**: 
1. Administra