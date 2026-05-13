// ============================================================
// DASHBOARD LOGIC — Quản lý Dashboard Giảng viên
// ============================================================

const API_BASE = 'http://localhost:8000';
let currentClassId = null;
let currentClassName = '';
let currentMaLopHp = '';
let lastGeneratedData = null; // Lưu trữ dữ liệu AI sinh ra để xuất file khớp với preview

// ── Auth Guard ──
function checkAuth() {
    const token = localStorage.getItem('token');
    const hoTen = localStorage.getItem('ho_ten');
    if (!token || !hoTen) {
        window.location.href = 'index.html';
        return false;
    }
    renderHeaderAuth(hoTen);
    return true;
}

function renderHeaderAuth(hoTen) {
    const container = document.getElementById('header-auth-section');
    if (container) {
        container.innerHTML = `
            <div class="user-auth-wrapper">
                <span class="user-name-link">${hoTen}</span>
                <div class="user-avatar-trigger" id="avatar-trigger">
                    <img src="images/img_043.gif" alt="Avatar">
                </div>
                <div class="auth-dropdown" id="auth-dropdown">
                    <a href="#" id="logout-link">Đăng xuất</a>
                </div>
            </div>
        `;

        const trigger = document.getElementById('avatar-trigger');
        const dropdown = document.getElementById('auth-dropdown');

        trigger.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
        };

        // Also allow clicking the name to toggle for better UX
        document.querySelector('.user-name-link').onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
        };

        document.getElementById('logout-link').onclick = (e) => {
            e.preventDefault();
            logout();
        };

        // Close dropdown when clicking outside
        window.addEventListener('click', () => {
            if (dropdown) dropdown.style.display = 'none';
        });
    }
}


function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('ho_ten');
    window.location.href = 'index.html';
}


// ── Helper API ──
function apiFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    
    return fetch(API_BASE + url, { ...options, headers }).then(res => {
        if (res.status === 401) {
            logout();
            throw new Error('Phiên đăng nhập hết hạn');
        }
        return res;
    });
}

let currentClassPage = 1;
let classSearchTerm = '';
const classPageLimit = 20;

// ── Load Classes ──
async function loadClasses(page = 1, search = '') {
    currentClassPage = page;
    classSearchTerm = search;
    const contentArea = document.getElementById('main-dashboard-content');
    try {
        const res = await apiFetch(`/api/classes?page=${page}&limit=${classPageLimit}&search=${encodeURIComponent(search)}`);
        if (!res.ok) throw new Error('Không thể tải danh sách lớp');
        const data = await res.json();
        renderClassTable(data);
    } catch (e) {
        contentArea.innerHTML = `<p style="color:red;">Lỗi: ${e.message}</p>`;
    }
}

function renderClassTable(data) {
    const { items: classes, total, page, pages } = data;
    const contentArea = document.getElementById('main-dashboard-content');
    
    let rows = classes.map((cls, i) => `
        <tr>
            <td style="text-align:center;">${(page - 1) * classPageLimit + i + 1}</td>
            <td class="text-center">${cls.ma_lop_hp}</td>
            <td>${cls.ten_mon_hoc}</td>
            <td style="text-align:center;">${cls.nhom || '—'}</td>
            <td style="text-align:center;">${cls.so_sv}</td>
            <td style="text-align:center;">
                <button type="button" class="btn-action" onclick="loadGrades(${cls.id}, '${cls.ma_lop_hp}', '${cls.ten_mon_hoc.replace(/'/g, "\\'")}')">
                    Nhập điểm
                </button>
            </td>
        </tr>
    `).join('');

    contentArea.innerHTML = `
        <div class="dashboard-card">
            <div class="dashboard-card-title">DANH SÁCH LỚP HỌC PHẦN</div>

            <table class="bang-danh-sach">
                <thead>
                    <tr>
                        <th>STT</th>
                        <th>Mã lớp HP</th>
                        <th>Tên môn học</th>
                        <th>Nhóm</th>
                        <th>Số SV</th>
                        <th>Thao tác</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows || '<tr><td colspan="6" style="text-align:center;">Không có lớp học nào</td></tr>'}
                </tbody>
            </table>

            <!-- Pagination Controls -->
            <div class="pagination-wrapper" style="margin-bottom: 0; margin-top: 20px;">
                <button type="button" id="prev-page" class="btn-action" ${page <= 1 ? 'disabled style="background:#ccc; cursor: default;"' : ''}>Trang trước</button>
                <span style="font-size: 14px;">Trang ${page} / ${pages || 1}</span>
                <button type="button" id="next-page" class="btn-action" ${page >= pages ? 'disabled style="background:#ccc; cursor: default;"' : ''}>Trang sau</button>
            </div>
        </div>
    `;

    // Sửa lỗi bắt sự kiện click
    const btnPrev = document.getElementById('prev-page');
    const btnNext = document.getElementById('next-page');

    if (btnPrev && page > 1) {
        btnPrev.addEventListener('click', (e) => {
            e.preventDefault();
            loadClasses(page - 1, classSearchTerm);
        });
    }
    if (btnNext && page < pages) {
        btnNext.addEventListener('click', (e) => {
            e.preventDefault();
            loadClasses(page + 1, classSearchTerm);
        });
    }
}


// ── Load Grades ──
async function loadGrades(classId, maLopHp, className) {
    currentClassId = classId;
    currentMaLopHp = maLopHp;
    currentClassName = className;
    const contentArea = document.getElementById('main-dashboard-content');
    contentArea.innerHTML = '<p>Đang tải danh sách sinh viên...</p>';

    try {
        const res = await apiFetch(`/api/classes/${classId}/students`);
        if (!res.ok) throw new Error('Không thể tải danh sách sinh viên');
        const students = await res.json();
        renderGradeTable(students);
    } catch (e) {
        alert('Lỗi: ' + e.message);
        loadClasses();
    }
}

function renderGradeTable(students) {
    const contentArea = document.getElementById('main-dashboard-content');
    
    let rows = students.map((sv, i) => `
        <tr data-student-id="${sv.id}" style="background:${i % 2 === 0 ? '#f9f9f9' : '#fff'};">
            <td class="text-center">${i + 1}</td>
            <td class="text-center">${sv.ma_sv}</td>
            <td>${sv.ho_ten}</td>
            <td class="text-center"><input type="number" class="grade-input grade-tp1" min="0" max="10" step="0.1" value="${sv.diem_tp1 !== null ? sv.diem_tp1 : ''}" oninput="updateCalculatedGrades(this)"></td>
            <td class="text-center"><input type="number" class="grade-input grade-tp2" min="0" max="10" step="0.1" value="${sv.diem_tp2 !== null ? sv.diem_tp2 : ''}" oninput="updateCalculatedGrades(this)"></td>
            <td class="text-center"><input type="number" class="grade-input grade-tp3" min="0" max="10" step="0.1" value="${sv.diem_tp3 !== null ? sv.diem_tp3 : ''}" oninput="updateCalculatedGrades(this)"></td>
            <td class="text-center"><input type="number" class="grade-input grade-tb" value="${sv.diem_tb !== null ? sv.diem_tb : ''}" readonly></td>
            <td class="text-center"><input type="number" class="grade-input grade-thang4" value="${sv.thang_diem_4 !== null ? sv.thang_diem_4 : ''}" readonly></td>
        </tr>
    `).join('');

    contentArea.innerHTML = `
        <div class="dashboard-card">
            <div class="dashboard-card-title">Nhập điểm: <span style="font-weight: bold;font-style:italic;">${currentClassName}</span></div>
            <div style="margin-bottom:15px; display:flex; gap:10px; align-items: center;">
                <button type="button" class="btn-action" onclick="loadClasses()">← Quay lại</button>
                <button type="button" class="btn-action" style="margin-left: auto; display: flex; align-items: center; gap: 5px; background: transparent; border: none; padding: 0; box-shadow: none;"
                    onclick="openExcelModal(currentClassId, currentMaLopHp, currentClassName)">
                    <img src="images/download.png" alt="Download" style="width: 18px; height: 18px; filter: invert(24%) sepia(85%) saturate(2344%) hue-rotate(188deg) brightness(91%) contrast(101%);">
                </button>
                <button type="button" class="btn-action btn-save" onclick="saveGrades()">Lưu điểm</button>
            </div>
            <div id="grade-message" style="display:none;font-size:14px;font-style:italic;text-decoration:underline;"></div>
            <table class="bang-danh-sach" id="grade-table">
            <thead>
                <tr>
                    <th>STT</th>
                    <th>Mã SV</th>
                    <th>Họ tên</th>
                    <th>TP1</th>
                    <th>TP2</th>
                    <th>TP3</th>
                    <th>Điểm TB</th>
                    <th>Thang điểm 4</th>
                </tr>
            </thead>
            <tbody>
                ${rows || '<tr><td colspan="8" style="text-align:center;">Trống</td></tr>'}
            </tbody>
        </table>
    </div>
    `;
}

/**
 * Tự động tính điểm TB và Thang 4 khi nhập điểm thành phần
 * Công thức: TB = TP1*0.1 + TP2*0.3 + TP3*0.6
 */
function updateCalculatedGrades(inputEl) {
    let val = parseFloat(inputEl.value);
    
    // Ràng buộc giá trị trong khoảng 0 - 10
    if (val > 10) {
        inputEl.value = 10;
        val = 10;
    } else if (val < 0) {
        inputEl.value = 0;
        val = 0;
    }

    const row = inputEl.closest('tr');
    const tp1 = parseFloat(row.querySelector('.grade-tp1').value) || 0;
    const tp2 = parseFloat(row.querySelector('.grade-tp2').value) || 0;
    const tp3 = parseFloat(row.querySelector('.grade-tp3').value) || 0;

    // 1. Tính điểm trung bình (làm tròn 1 chữ số thập phân)
    const tb = Math.round((tp1 * 0.1 + tp2 * 0.3 + tp3 * 0.6) * 10) / 10;
    row.querySelector('.grade-tb').value = tb;

    // 2. Quy đổi sang thang điểm 4
    let thang4 = 0;
    if (tb >= 8.5) thang4 = 4.0;
    else if (tb >= 8.0) thang4 = 3.5;
    else if (tb >= 7.0) thang4 = 3.0;
    else if (tb >= 6.5) thang4 = 2.5;
    else if (tb >= 5.5) thang4 = 2.0;
    else if (tb >= 5.0) thang4 = 1.5;
    else if (tb >= 4.0) thang4 = 1.0;
    else thang4 = 0;

    row.querySelector('.grade-thang4').value = thang4.toFixed(1);
}

// ── Save Grades ──
async function saveGrades() {
    const rows = document.querySelectorAll('#grade-table tbody tr[data-student-id]');
    const grades = Array.from(rows).map(row => ({
        student_id: parseInt(row.dataset.studentId),
        diem_tp1: row.querySelector('.grade-tp1').value !== '' ? parseFloat(row.querySelector('.grade-tp1').value) : null,
        diem_tp2: row.querySelector('.grade-tp2').value !== '' ? parseFloat(row.querySelector('.grade-tp2').value) : null,
        diem_tp3: row.querySelector('.grade-tp3').value !== '' ? parseFloat(row.querySelector('.grade-tp3').value) : null,
        diem_tb: row.querySelector('.grade-tb').value !== '' ? parseFloat(row.querySelector('.grade-tb').value) : null,
        thang_diem_4: row.querySelector('.grade-thang4').value !== '' ? parseFloat(row.querySelector('.grade-thang4').value) : null,
    }));

    try {
        const res = await apiFetch('/api/grades', {
            method: 'POST',
            body: JSON.stringify({ course_id: currentClassId, grades: grades }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Lỗi lưu điểm');
        
        showGradeMessage(`Cập nhật điểm thành công!`, 'success');
    } catch (e) {
        showGradeMessage('Lỗi: ' + e.message, 'error');
    }
}

function showGradeMessage(msg, type) {
    const el = document.getElementById('grade-message');
    if (!el) return;
    el.style.display = 'block';
    el.style.color = type === 'success' ? '#155724' : '#721c24';
    el.textContent = msg;
    setTimeout(() => { el.style.display = 'none'; }, 5000);
}

// ── Excel Modal Logic ──
function openExcelModal(classId, maLopHp, className) {
    currentClassId = classId;
    currentMaLopHp = maLopHp;
    currentClassName = className;
    
    const modal = document.getElementById('grading-import-modal-unique');
    const title = document.getElementById('modal-wd-title');
    const previewArea = document.querySelector('.preview-area');

    if (modal && title) {
        title.innerText = `${className} - ${maLopHp}`;
        // Reset dữ liệu cũ khi mở modal
        lastGeneratedData = null;
        if (previewArea) {
            previewArea.innerHTML = 'Dữ liệu xem trước sẽ hiển thị ở đây sau khi nhấn xuất...';
        }
        modal.classList.add('show');
    }
}

function closeExcelModal() {
    const modal = document.getElementById('grading-import-modal-unique');
    if (modal) {
        modal.classList.remove('show');
        // Xóa dữ liệu tạm khi đóng modal
        lastGeneratedData = null;
    }
}

// ── CTAB-GAN Data Generation ──
async function handleExportCTABGAN() {
    if (!currentClassId) {
        alert('Vui lòng chọn lớp học phần trước!');
        return;
    }
    
    const btn = document.getElementById('btn-export-ctabgan');
    const previewArea = document.querySelector('.preview-area');
    const originalText = btn.innerText;
    
    btn.innerText = 'Đang khởi chạy CTAB-GAN...';
    btn.disabled = true;

    try {
        // Sinh dữ liệu từ Server (Backend đã làm tròn điểm)
        previewArea.innerHTML = '<p style="text-align:center; color:#666;">Đang sinh dữ liệu AI và chuẩn bị bản in...</p>';
        
        const res = await apiFetch('/api/generate', {
            method: 'POST',
            body: JSON.stringify({ 
                course_id: currentClassId,
                preview_only: true // Trả về JSON để preview và lưu trữ
            })
        });

        if (!res.ok) {
            const errorData = await res.json().catch(() => ({ detail: 'Lỗi không xác định' }));
            throw new Error(errorData.detail || 'Lỗi khi sinh dữ liệu');
        }

        const result = await res.json();
        lastGeneratedData = result.data; // Lưu trữ dữ liệu để các nút tải file sử dụng
        
        // Hiển thị Preview chuyên nghiệp
        renderPreviewTable(lastGeneratedData);
        
    } catch (e) {
        alert('Lỗi: ' + e.message);
        previewArea.innerHTML = `<p style="color:red;">Lỗi: ${e.message}</p>`;
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

function renderPreviewTable(data) {
    const previewArea = document.querySelector('.preview-area');
    if (!previewArea || !data || data.length === 0) return;

    const headers = Object.keys(data[0]);
    
    let html = `
        <div class="dashboard-card" style="margin-top: 20px; text-align: left; position: relative;">
            <div class="dashboard-card-title" style="font-size: 15px;">In bảng điểm sinh viên</div>
            
            <div style="margin-bottom:15px; display:flex; justify-content: flex-end; gap:10px;">
                <button type="button" class="btn-action" style="background: #217346; color: #fff; display: flex; align-items: center; gap: 5px;" 
                    onclick="downloadLastGeneratedCSV()">
                    <img src="images/excel_icon.png" alt="CSV" style="width: 18px; height: 18px;">
                    Xuất file CSV
                </button>
                <button type="button" class="btn-action" style="background: #2b579a; color: #fff; display: flex; align-items: center; gap: 5px;" 
                    onclick="downloadLastGeneratedWord()">
                    <img src="images/word_icon.png" alt="Word" style="width: 18px; height: 18px;">
                    Xuất file Word
                </button>
            </div>

            <div style="background:#fff; border:1px solid #ddd; padding:30px; box-shadow: 0 0 10px rgba(0,0,0,0.05); font-family: 'Times New Roman', serif; overflow-x: auto;">
                <!-- Header chuẩn Word (giống ảnh 2) -->
                <div style="display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 13px; color: #000;">
                    <div style="text-align: center; width: 45%;">
                        BỘ GIÁO DỤC VÀ ĐÀO TẠO<br>
                        <span style="font-weight: bold; text-decoration: underline;">ĐẠI HỌC ĐÀ NẴNG</span>
                    </div>
                    <div style="text-align: center; width: 50%;">
                        CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>
                        <span style="font-weight: bold; text-decoration: underline;">Độc lập - Tự do - Hạnh phúc</span>
                    </div>
                </div>

                <div style="text-align:center; font-weight:bold; margin-bottom:25px; text-transform:uppercase; font-size:18px; color: #000;">
                    DANH SÁCH ĐIỂM SINH VIÊN<br>
                    <span style="font-size:14px; font-weight:normal; text-transform: none;">Lớp học phần: ${currentMaLopHp} - ${currentClassName}</span>
                </div>

                <table style="width:100%; border-collapse: collapse; font-size:13px; min-width: 600px; color: #000;">
                    <thead>
                        <tr style="background:#f9f9f9;">
                            <th style="border:1px solid #000; padding:8px; text-align:center; width: 40px;">STT</th>
                            ${headers.filter(h => !['Lớp học phần', 'Tên học phần'].includes(h)).map(h => 
                                `<th style="border:1px solid #000; padding:8px; text-align:center;">${h}</th>`
                            ).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${data.map((row, index) => `
                            <tr>
                                <td style="border:1px solid #000; padding:8px; text-align:center;">${index + 1}</td>
                                ${headers.filter(h => !['Lớp học phần', 'Tên học phần'].includes(h)).map(h => 
                                    `<td style="border:1px solid #000; padding:8px; text-align:center;">${row[h]}</td>`
                                ).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                
                <div style="margin-top:20px; display: flex; justify-content: flex-end; color: #000;">
                    <div style="text-align: center; font-size: 13px;">
                        <i>Đà Nẵng, ngày ${new Date().getDate()} tháng ${new Date().getMonth() + 1} năm ${new Date().getFullYear()}</i><br>
                        <span style="font-weight: bold;">Người lập bảng</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    previewArea.innerHTML = html;
}

// Hàm tải CSV từ dữ liệu đã sinh
function downloadLastGeneratedCSV() {
    if (!lastGeneratedData || lastGeneratedData.length === 0) return;
    const headers = Object.keys(lastGeneratedData[0]);
    
    // Tạo nội dung CSV
    const csvRows = [];
    csvRows.push(headers.join(',')); // Header
    
    for (const row of lastGeneratedData) {
        const values = headers.map(header => {
            const val = row[header] === null ? '' : row[header];
            return `"${val}"`; 
        });
        csvRows.push(values.join(','));
    }
    
    const csvString = csvRows.join('\n');
    const blob = new Blob(["\ufeff" + csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Diem_SV_${currentMaLopHp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Hàm tải Word từ dữ liệu đã sinh
function downloadLastGeneratedWord() {
    // Lấy nội dung khung Preview (bao gồm cả header chuẩn)
    const previewDoc = document.querySelector('.preview-area .dashboard-card > div:last-child');
    if (!previewDoc) return;

    const html = previewDoc.innerHTML;
    
    const header = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Bảng điểm</title><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid black; padding: 8px; text-align: center; font-family: "Times New Roman"; }</style></head><body>';
    const footer = '</body></html>';
    const source = header + html + footer;

    const blob = new Blob([source], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Bang_Diem_${currentMaLopHp}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// ── Event Listeners ──
document.addEventListener('DOMContentLoaded', () => {
    const closeModal = document.getElementById('close-excel-modal');
    if (closeModal) closeModal.onclick = closeExcelModal;

    const btnExport = document.getElementById('btn-export-ctabgan');
    if (btnExport) btnExport.onclick = handleExportCTABGAN;

    // Đóng modal khi click ra ngoài
    window.onclick = (event) => {
        const modal = document.getElementById('grading-import-modal-unique');
        if (event.target == modal) closeExcelModal();
    };

    // Đảm bảo ẩn modal khi bắt đầu
    closeExcelModal();
});

// ── Init ──
if (checkAuth()) {
    loadClasses();
}
