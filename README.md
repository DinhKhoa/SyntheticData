---
trigger: always_on
---

# Hướng dẫn vận hành dự án CTAB-GAN+ & Grading Portal

Dự án bao gồm một hệ thống quản lý điểm giảng viên (Grading Portal) tích hợp với mô hình sinh dữ liệu tổng hợp (CTAB-GAN+).

---

## 1. Yêu cầu hệ thống
- **Python:** Phiên bản 3.9 trở lên.
- **Trình duyệt:** Chrome, Edge hoặc Firefox (khuyên dùng).

---

## 2. Khởi chạy Backend (FastAPI)
Backend chịu trách nhiệm xử lý logic đăng nhập, truy xuất dữ liệu lớp học và gọi Model thực thi.

1.  Mở Terminal (CMD hoặc PowerShell).
2.  Di chuyển vào thư mục dự án:
    ```powershell
    cd "d:\Đại học\NCKH\TKTH"
    ```
3.  Cài đặt các thư viện cần thiết (chỉ chạy lần đầu):
    ```powershell
    pip install -r backend/requirements.txt
    ```
4.  Chạy server:
    ```powershell
    cd backend
    uvicorn main:app --reload --port 8000
    ```
    *Cửa sổ này phải được giữ mở trong suốt quá trình sử dụng.*

---

## 3. Khởi chạy Frontend (Giao diện)
Bạn có 2 cách để mở giao diện người dùng:

### Cách 1: Sử dụng Server Web (Khuyên dùng)
Để tránh lỗi bảo mật file cục bộ (CORS), bạn nên chạy qua một server web nhỏ:
1.  Mở một Terminal **mới**.
2.  Di chuyển vào thư mục frontend:
    ```powershell
    cd "d:\Đại học\NCKH\TKTH\frontend"
    python -m http.server 3000
    ```
3.  Truy cập qua trình duyệt:
    - **Cổng thông tin chính:** [http://localhost:3000/index.html](http://localhost:3000/index.html)
    - **Trang kiểm thử Model:** [http://localhost:3000/test_model.html](http://localhost:3000/test_model.html)

### Cách 2: Mở trực tiếp file HTML
Bạn có thể nhấp đúp vào file `index.html` hoặc `test_model.html` trong thư mục `frontend` để mở bằng trình duyệt.

---

## 4. Hướng dẫn sử dụng & Test

### Thông tin đăng nhập mẫu (Seed Data)
- **Tài khoản:** `thuthaotran@due.udn.vn`
- **Mật khẩu:** `123456`

### Các phân hệ chính:
1.  **Hệ thống Quản lý Điểm (Portal):** 
    - Truy cập `index.html`. 
    - Nhấn **Đăng nhập** ở góc trên phải.
    - Sau khi vào, bạn sẽ thấy danh sách các lớp học phần. Nhấn **Nhập điểm** để xem và chỉnh sửa điểm sinh viên.
2.  **Trang Kiểm thử Model (Test Page):**
    - Truy cập `test_model.html`.
    - Đây là nơi kiểm tra trực tiếp sức mạnh của model CTAB-GAN+. 
    - Nhập số lượng mẫu cần sinh và xem kết quả dữ liệu tổng hợp (Synthetic Data) trả về.

---

## 5. Lưu ý kỹ thuật
- **Model File:** Model thực tế nằm tại `storage/models/ctabgan_model.pkl`. Nếu file này bị mất, tính năng sinh dữ liệu sẽ báo lỗi.
- **API Base:** Mọi kết nối từ Frontend đều hướng về `http://localhost:8000`. Hãy đảm bảo Backend đang chạy ổn định.
- **Trình duyệt Cache:** Nếu bạn sửa code JS nhưng không thấy thay đổi, hãy nhấn **Ctrl + F5** để tải lại trang hoàn toàn.

---
*Dự án được phát triển cho mục đích Nghiên cứu khoa học - Hệ thống quản lý và mô phỏng điểm số sinh viên.*
