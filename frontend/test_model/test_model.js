// ============================================================
// CTAB-GAN+ MODEL TESTBED SCRIPT
// ============================================================

const API_BASE = 'http://localhost:8000';
let activeToken = localStorage.getItem('token');
let currentUser = localStorage.getItem('ho_ten');
let courseMap = {}; // Registry of academic courses
let lastGeneratedData = null; // Store last generated data for exports

// Deterministic Name Generator for Vietnamese Student names
const VN_FIRST_NAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"];
const VN_MIDDLE_NAMES = ["Văn", "Thị", "Minh", "Đức", "Anh", "Hoàng", "Khánh", "Ngọc", "Thu", "Xuân", "Hữu", "Thành", "Gia", "Tú"];
const VN_LAST_NAMES = ["Anh", "Bình", "Chương", "Duy", "Đông", "Hải", "Hương", "Hà", "Khoa", "Linh", "Nam", "Phong", "Phúc", "Quang", "Sơn", "Thảo", "Trang", "Tuấn", "Vy", "Yến", "Triết", "Thư", "Tâm", "Hùng", "Cường", "Dương"];

function generateStudentName() {
    const fIdx = Math.floor(Math.random() * VN_FIRST_NAMES.length);
    const mIdx = Math.floor(Math.random() * VN_MIDDLE_NAMES.length);
    const lIdx = Math.floor(Math.random() * VN_LAST_NAMES.length);
    return `${VN_FIRST_NAMES[fIdx]} ${VN_MIDDLE_NAMES[mIdx]} ${VN_LAST_NAMES[lIdx]}`;
}

// Major and Course Code derived from course section ma_lop_hp
function getMajorAndCourseId(ma_lop_hp) {
    const cleanStr = ma_lop_hp.replace(/^[0-9_]+/, '').toUpperCase();
    const codeMatch = cleanStr.match(/^([A-Z]+[0-9]+)/) || cleanStr.match(/^([A-Z]+)/);
    const code = codeMatch ? codeMatch[1] : "DUE-101";
    
    let major = "General Business";
    const prefix = code.replace(/[0-9]+/, '');
    if (prefix.includes("MIS") || prefix.includes("THTN")) {
        major = "Management Information Systems";
    } else if (prefix.includes("FIN") || prefix.includes("NH")) {
        major = "Finance and Banking";
    } else if (prefix.includes("ACC") || prefix.includes("KT")) {
        major = "Accounting and Auditing";
    } else if (prefix.includes("MGT") || prefix.includes("QT")) {
        major = "Business Administration";
    } else if (prefix.includes("MKT") || prefix.includes("MK")) {
        major = "Marketing";
    } else if (prefix.includes("LAW") || prefix.includes("PL")) {
        major = "Economic Law";
    } else if (prefix.includes("HRM")) {
        major = "Human Resource Management";
    } else if (prefix.includes("IBS") || prefix.includes("KDQT")) {
        major = "International Business";
    } else if (prefix.includes("HTTT") || prefix.includes("IT")) {
        major = "Information Technology";
    }
    
    return {
        courseId: code,
        major: major
    };
}

// Elements
const elModelIndicator = document.getElementById('model-indicator');
const elModelText = document.getElementById('model-status-text');
const elMainContainer = document.getElementById('main-container');

const elAuthGuestView = document.getElementById('auth-guest-view');
const elAuthUserView = document.getElementById('auth-user-view');
const elUsernameInput = document.getElementById('username');
const elPasswordInput = document.getElementById('password');
const elBtnLogin = document.getElementById('btn-login');
const elBtnLogout = document.getElementById('btn-logout');
const elUserDisplayName = document.getElementById('user-display-name');
const elAvatarInitials = document.getElementById('avatar-initials');
const elQuickFillTrigger = document.getElementById('quick-fill-trigger');

const elControllerCard = document.getElementById('controller-card');
const elCourseSelect = document.getElementById('course-select');
const elNSamplesInput = document.getElementById('n-samples');
const elBtnGenerate = document.getElementById('btn-generate');
const elOutputCard = document.getElementById('output-card');

const elOutputTitle = document.getElementById('output-title');
const elMetaBadges = document.getElementById('meta-badges');
const elBtnExportCsv = document.getElementById('btn-export-csv');
const elBtnExportWord = document.getElementById('btn-export-word');

const elTableHead = document.getElementById('table-head');
const elTableBody = document.getElementById('table-body');

const elJsonAccordion = document.getElementById('json-accordion');
const elAccordionToggle = document.getElementById('accordion-toggle');
const elAccordionBody = document.getElementById('accordion-body');
const elJsonRawOutput = document.getElementById('json-raw-output');

const elToast = document.getElementById('toast-notify');

// ── Toast Notification Helper ──
function showToast(message, type = 'success') {
    elToast.textContent = message;
    elToast.className = `toast show ${type}`;
    setTimeout(() => {
        elToast.classList.remove('show');
    }, 4000);
}

// ── Check Model Status ──
async function checkModelStatus() {
    try {
        const res = await fetch(`${API_BASE}/api/model/status`);
        if (!res.ok) throw new Error('Status service offline');
        const data = await res.json();
        
        if (data.loaded) {
            elModelIndicator.className = 'status-indicator loaded';
            elModelText.textContent = 'CTAB-GAN+ Model: Active';
            elModelText.style.color = '#10b981';
        } else {
            elModelIndicator.className = 'status-indicator not-loaded';
            elModelText.textContent = 'CTAB-GAN+ Model: Training Needed';
            elModelText.style.color = '#f59e0b';
        }
    } catch (e) {
        elModelIndicator.className = 'status-indicator not-loaded';
        elModelText.textContent = 'Backend Connection Offline';
        elModelText.style.color = '#ef4444';
    }
}

// ── Check Local Session Auth ──
function checkSession() {
    activeToken = localStorage.getItem('token');
    currentUser = localStorage.getItem('ho_ten');

    if (activeToken && currentUser) {
        // Logged In
        elAuthGuestView.style.display = 'none';
        elAuthUserView.style.display = 'block';
        elUserDisplayName.textContent = currentUser;
        elAvatarInitials.textContent = currentUser.charAt(0).toUpperCase();
        
        // Show controls & output card
        elControllerCard.style.display = 'block';
        elOutputCard.style.display = 'block';
        elMainContainer.classList.remove('centered-layout');
        
        // Fetch courses
        loadCourses();
    } else {
        // Guest
        elAuthGuestView.style.display = 'block';
        elAuthUserView.style.display = 'none';
        
        // Hide controls & output card
        elControllerCard.style.display = 'none';
        elOutputCard.style.display = 'none';
        elBtnGenerate.disabled = true;
        elMainContainer.classList.add('centered-layout');
    }
}

// ── Login ──
async function handleLogin() {
    const username = elUsernameInput.value.trim();
    const password = elPasswordInput.value.trim();

    if (!username || !password) {
        showToast('Please enter both username and password', 'error');
        return;
    }

    elBtnLogin.disabled = true;
    elBtnLogin.textContent = 'Signing in...';

    try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({ detail: 'Authentication failed' }));
            throw new Error(err.detail || 'Wrong credentials');
        }

        const data = await res.json();
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('ho_ten', data.ho_ten);
        
        showToast('Login successful!');
        checkSession();
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        elBtnLogin.disabled = false;
        elBtnLogin.textContent = 'Sign In';
    }
}

// ── Logout ──
function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('ho_ten');
    showToast('Logged out successfully');
    checkSession();
}

// ── Load Classes/Courses ──
async function loadCourses() {
    elCourseSelect.innerHTML = '<option value="">-- Loading Courses... --</option>';
    try {
        const res = await fetch(`${API_BASE}/api/classes?limit=100`, {
            headers: { 'Authorization': `Bearer ${activeToken}` }
        });
        if (!res.ok) throw new Error('Could not load academic classes');
        
        const data = await res.json();
        const classes = data.items || [];
        
        if (classes.length === 0) {
            elCourseSelect.innerHTML = '<option value="">No classes found</option>';
            elBtnGenerate.disabled = true;
            return;
        }

        elCourseSelect.innerHTML = '<option value="">Choose target course profile</option>';
        courseMap = {}; // Reset map
        classes.forEach(c => {
            courseMap[c.id] = c; // Save course metadata
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = `${c.ma_lop_hp} - ${c.ten_mon_hoc} (${c.so_sv} SV)`;
            elCourseSelect.appendChild(option);
        });

    } catch (e) {
        showToast(e.message, 'error');
        elCourseSelect.innerHTML = '<option value="">Failed to fetch courses</option>';
    }
}

// ── Trigger GAN Generation ──
async function triggerGeneration() {
    const courseId = parseInt(elCourseSelect.value);
    const nSamples = parseInt(elNSamplesInput.value) || 0;

    if (!courseId) {
        showToast('Please select a target class first', 'error');
        return;
    }

    if (nSamples <= 0) {
        showToast('Number of samples must be positive', 'error');
        return;
    }

    elBtnGenerate.disabled = true;
    elBtnGenerate.textContent = 'Generating Synthetic Data...';
    
    // Set table in loading state
    elTableBody.innerHTML = `
        <tr>
            <td colspan="12" class="empty-placeholder">
                <div style="font-size: 24px; animation: spin 2s linear infinite; display: inline-block; margin-bottom: 10px;">⏳</div>
                <div class="empty-text">Model CTAB-GAN+ is generating samples...</div>
                <div style="font-size: 12px; margin-top: 4px; color: var(--primary);">Doing forward inference across neural network</div>
            </td>
        </tr>
    `;

    try {
        const res = await fetch(`${API_BASE}/api/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${activeToken}`
            },
            body: JSON.stringify({
                course_id: courseId,
                n_samples: nSamples,
                preview_only: true
            })
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({ detail: 'GAN Generation failed' }));
            throw new Error(err.detail || 'Generation failed');
        }

        const result = await res.json();
        const rawData = result.data || [];

        // Pre-populate each row with a unique random name & sequential ID so it's locked & consistent
        rawData.forEach((row, idx) => {
            row['Họ tên'] = generateStudentName();
            row['Mã SV'] = `22112150${String(idx + 1).padStart(4, '0')}`;
        });

        showToast(`Successfully generated ${rawData.length} synthetic records!`);
        
        // Render Output Panel details
        elOutputTitle.textContent = "Synthetic Student Grades Output";
        elMetaBadges.style.display = 'flex';
        lastGeneratedData = rawData;

        // Render Table dynamically
        renderResultsTable(rawData);

        // Render JSON RAW block
        elJsonAccordion.style.display = 'block';
        elJsonRawOutput.textContent = JSON.stringify(result, null, 4);

    } catch (e) {
        showToast(e.message, 'error');
        elTableBody.innerHTML = `
            <tr>
                <td colspan="12" class="empty-placeholder" style="color: #ef4444;">
                    <div class="empty-icon" style="color: #ef4444;">❌</div>
                    <div class="empty-text">Synthetic Generation Failed</div>
                    <div style="font-size:12px; margin-top:4px;">${e.message}</div>
                </td>
            </tr>
        `;
    } finally {
        elBtnGenerate.disabled = false;
        elBtnGenerate.textContent = 'Run Generator';
    }
}

// ── Dynamic Table Render ──
function renderResultsTable(data) {
    if (!data || data.length === 0) {
        elTableBody.innerHTML = `
            <tr>
                <td colspan="12" class="empty-placeholder">
                    <div class="empty-icon">📂</div>
                    <div class="empty-text">Empty result set returned</div>
                </td>
            </tr>
        `;
        return;
    }

    // Fetch active selected course from map
    const selectedCourseId = parseInt(elCourseSelect.value);
    const course = courseMap[selectedCourseId] || {};
    
    const ma_lop_hp = course.ma_lop_hp || "MIS3022.01";
    const so_tin_chi = course.so_tin_chi || 3;
    
    const meta = getMajorAndCourseId(ma_lop_hp);

    // Build static table head (Removed redundant fields Course Name & Course Section)
    elTableHead.innerHTML = `
        <tr>
            <th style="width: 50px; text-align: center;">No.</th>
            <th>Major</th>
            <th>Class</th>
            <th>Student ID</th>
            <th>Full Name</th>
            <th>Course ID</th>
            <th style="text-align: center;">Credit Units</th>
            <th style="text-align: center;">Component Score 1</th>
            <th style="text-align: center;">Component Score 2</th>
            <th style="text-align: center;">Component Score 3</th>
            <th style="text-align: center;">Final Average Score</th>
            <th style="text-align: center;">GPA on 4.0 Scale</th>
        </tr>
    `;

    let bodyHtml = '';
    data.forEach((row, idx) => {
        const stt = idx + 1;
        // Retrieve actual Ngành generated by the CTAB-GAN model, fallback to derived major
        const major = row['Ngành'] || meta.major;
        const studentClass = row['Lớp'] || course.nhom || '48K14';
        const studentId = row['Mã SV'];
        const fullName = row['Họ tên'];
        // Retrieve actual Mã học phần and Số tín chỉ from model generation, with fallbacks
        const courseId = row['Mã học phần'] || meta.courseId;
        const creditUnits = row['Số tín chỉ'] !== undefined ? parseInt(row['Số tín chỉ']) : so_tin_chi;

        // Component values
        const tp1 = parseFloat(row['Điểm Tp1'] || 0.0);
        const tp2 = parseFloat(row['Điểm Tp2'] || 0.0);
        const tp3 = parseFloat(row['Điểm Tp3'] || 0.0);
        const tb = parseFloat(row['Điểm TB'] || 0.0);
        const thang4 = parseFloat(row['Thang điểm 4'] || 0.0);

        bodyHtml += `
            <tr>
                <td style="text-align: center; font-weight: 600; color: var(--text-muted);">${stt}</td>
                <td>${major}</td>
                <td>${studentClass}</td>
                <td style="font-family: 'JetBrains Mono', monospace; font-weight: 500;">${studentId}</td>
                <td style="font-weight: 500;">${fullName}</td>
                <td style="font-family: 'JetBrains Mono', monospace; font-weight: 500;">${courseId}</td>
                <td style="text-align: center; font-weight: 600;">${creditUnits}</td>
                <td style="text-align: center; font-weight: 600; color: var(--primary);">${tp1.toFixed(1)}</td>
                <td style="text-align: center; font-weight: 600; color: var(--primary);">${tp2.toFixed(1)}</td>
                <td style="text-align: center; font-weight: 600; color: var(--primary);">${tp3.toFixed(1)}</td>
                <td style="text-align: center; font-weight: 700; color: var(--accent);">${tb.toFixed(1)}</td>
                <td style="text-align: center; font-weight: 700; color: #b45309; background-color: #fffbeb;">${thang4.toFixed(1)}</td>
            </tr>
        `;
    });
    elTableBody.innerHTML = bodyHtml;
}

// Export CSV from last generated synthetic dataset
function downloadLastGeneratedCSV() {
    if (!lastGeneratedData || lastGeneratedData.length === 0) {
        showToast("No data to export!", "error");
        return;
    }
    
    // Retrieve course metadata
    const selectedCourseId = parseInt(elCourseSelect.value);
    const course = courseMap[selectedCourseId] || {};
    const ma_lop_hp = course.ma_lop_hp || "MIS3022.01";
    const meta = getMajorAndCourseId(ma_lop_hp);

    // CSV Headers
    const headers = [
        "No.", "Major", "Class", "Student ID", "Full Name", 
        "Course ID", "Credit Units", 
        "Component Score 1", "Component Score 2", "Component Score 3", 
        "Final Average Score", "GPA on 4.0 Scale"
    ];

    const csvRows = [];
    csvRows.push(headers.join(',')); // Header row

    lastGeneratedData.forEach((row, idx) => {
        const stt = idx + 1;
        const major = row['Ngành'] || meta.major;
        const studentClass = row['Lớp'] || course.nhom || '48K14';
        const studentId = row['Mã SV'];
        const fullName = row['Họ tên'];
        const courseId = meta.courseId;
        const credits = course.so_tin_chi || 3;
        
        const tp1 = row['Điểm thành phần 1'] !== undefined ? row['Điểm thành phần 1'] : 0;
        const tp2 = row['Điểm thành phần 2'] !== undefined ? row['Điểm thành phần 2'] : 0;
        const tp3 = row['Điểm thành phần 3'] !== undefined ? row['Điểm thành phần 3'] : 0;
        const finalScore = row['Điểm trung bình'] !== undefined ? row['Điểm trung bình'] : 0;
        const gpa = row['Điểm hệ 4'] !== undefined ? row['Điểm hệ 4'] : 0;

        const values = [
            stt, 
            `"${major}"`, 
            `"${studentClass}"`, 
            `"${studentId}"`, 
            `"${fullName}"`, 
            `"${courseId}"`, 
            credits, 
            tp1, tp2, tp3, 
            finalScore, gpa
        ];
        csvRows.push(values.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob(["\ufeff" + csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Diem_GAN_${ma_lop_hp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported CSV successfully!");
}

// Export Word Doc from last generated synthetic dataset
function downloadLastGeneratedWord() {
    if (!lastGeneratedData || lastGeneratedData.length === 0) {
        showToast("No data to export!", "error");
        return;
    }
    
    // Retrieve course metadata
    const selectedCourseId = parseInt(elCourseSelect.value);
    const course = courseMap[selectedCourseId] || {};
    const ma_lop_hp = course.ma_lop_hp || "MIS3022.01";
    const ten_mon_hoc = course.ten_mon_hoc || "System Analysis & Design";
    const meta = getMajorAndCourseId(ma_lop_hp);

    // Build the table rows for the Word document
    let rowsHtml = '';
    lastGeneratedData.forEach((row, idx) => {
        const stt = idx + 1;
        const major = row['Ngành'] || meta.major;
        const studentClass = row['Lớp'] || course.nhom || '48K14';
        const studentId = row['Mã SV'];
        const fullName = row['Họ tên'];
        const courseId = meta.courseId;
        const credits = course.so_tin_chi || 3;
        
        const tp1 = row['Điểm thành phần 1'] !== undefined ? row['Điểm thành phần 1'].toFixed(1) : "0.0";
        const tp2 = row['Điểm thành phần 2'] !== undefined ? row['Điểm thành phần 2'].toFixed(1) : "0.0";
        const tp3 = row['Điểm thành phần 3'] !== undefined ? row['Điểm thành phần 3'].toFixed(1) : "0.0";
        const finalScore = row['Điểm trung bình'] !== undefined ? row['Điểm trung bình'].toFixed(1) : "0.0";
        const gpa = row['Điểm hệ 4'] !== undefined ? row['Điểm hệ 4'].toFixed(1) : "0.0";

        rowsHtml += `
            <tr>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${stt}</td>
                <td style="border: 1px solid black; padding: 6px;">${major}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${studentClass}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${studentId}</td>
                <td style="border: 1px solid black; padding: 6px;">${fullName}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${courseId}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${credits}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${tp1}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${tp2}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center;">${tp3}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center; font-weight: bold;">${finalScore}</td>
                <td style="border: 1px solid black; padding: 6px; text-align: center; font-weight: bold;">${gpa}</td>
            </tr>
        `;
    });

    const date = new Date();
    const docHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
            <meta charset="utf-8">
            <title>Bảng Điểm CTAB-GAN</title>
            <style>
                body { font-family: "Times New Roman", Times, serif; }
                table { border-collapse: collapse; width: 100%; margin-top: 20px; }
                th { border: 1px solid black; padding: 8px; text-align: center; background-color: #f2f2f2; font-weight: bold; font-size: 11px; text-transform: uppercase; }
                td { border: 1px solid black; padding: 6px; font-size: 12px; }
            </style>
        </head>
        <body>
            <table style="width: 100%; border: none; margin-bottom: 20px;">
                <tr style="border: none;">
                    <td style="width: 45%; text-align: center; border: none; font-size: 12px; font-family: 'Times New Roman';">
                        BỘ GIÁO DỤC VÀ ĐÀO TẠO<br>
                        <span style="font-weight: bold; text-decoration: underline;">ĐẠI HỌC ĐÀ NẴNG</span>
                    </td>
                    <td style="width: 10%; border: none;"></td>
                    <td style="width: 45%; text-align: center; border: none; font-size: 12px; font-family: 'Times New Roman';">
                        CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM<br>
                        <span style="font-weight: bold; text-decoration: underline;">Độc lập - Tự do - Hạnh phúc</span>
                    </td>
                </tr>
            </table>

            <div style="text-align: center; font-weight: bold; margin-top: 30px; margin-bottom: 20px; font-size: 16px; font-family: 'Times New Roman';">
                DANH SÁCH ĐIỂM SINH VIÊN (GAN SYNTHETIC DATA)<br>
                <span style="font-size: 13px; font-weight: normal;">Lớp học phần: ${ma_lop_hp} - ${ten_mon_hoc}</span>
            </div>

            <table>
                <thead>
                    <tr>
                        <th style="width: 40px; border: 1px solid black; padding: 8px;">No.</th>
                        <th style="border: 1px solid black; padding: 8px;">Major</th>
                        <th style="border: 1px solid black; padding: 8px;">Class</th>
                        <th style="border: 1px solid black; padding: 8px;">Student ID</th>
                        <th style="border: 1px solid black; padding: 8px;">Full Name</th>
                        <th style="border: 1px solid black; padding: 8px;">Course ID</th>
                        <th style="border: 1px solid black; padding: 8px;">Credit Units</th>
                        <th style="border: 1px solid black; padding: 8px;">TP1</th>
                        <th style="border: 1px solid black; padding: 8px;">TP2</th>
                        <th style="border: 1px solid black; padding: 8px;">TP3</th>
                        <th style="border: 1px solid black; padding: 8px;">Điểm TB</th>
                        <th style="border: 1px solid black; padding: 8px;">Thang 4</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>

            <table style="width: 100%; border: none; margin-top: 40px;">
                <tr style="border: none;">
                    <td style="width: 50%; border: none;"></td>
                    <td style="width: 50%; text-align: center; border: none; font-size: 12px; font-family: 'Times New Roman';">
                        <i>Đà Nẵng, ngày ${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}</i><br>
                        <span style="font-weight: bold; display: block; margin-top: 5px;">Người lập bảng</span>
                        <br><br><br><br>
                        <span style="font-weight: bold;">PGS. TS. Trần Thị Thu Thảo</span>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;

    const blob = new Blob([docHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Bang_Diem_GAN_${ma_lop_hp}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported Word document successfully!");
}

// ── Bind UI Events ──
document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial actions
    checkModelStatus();
    checkSession();

    // 2. Auth Events
    elBtnLogin.addEventListener('click', handleLogin);
    elBtnLogout.addEventListener('click', handleLogout);

    // Auto-fill testbed credentials
    elQuickFillTrigger.addEventListener('click', () => {
        elUsernameInput.value = 'thuthaotran@due.udn.vn';
        elPasswordInput.value = '123456';
        showToast('Credentials loaded into inputs');
    });

    // 3. Controller Actions
    elCourseSelect.addEventListener('change', () => {
        if (elCourseSelect.value) {
            elBtnGenerate.disabled = false;
        } else {
            elBtnGenerate.disabled = true;
        }
    });

    elBtnGenerate.addEventListener('click', triggerGeneration);

    // Export Actions
    if (elBtnExportCsv) {
        elBtnExportCsv.addEventListener('click', downloadLastGeneratedCSV);
    }
    if (elBtnExportWord) {
        elBtnExportWord.addEventListener('click', downloadLastGeneratedWord);
    }

    // 4. Accordion Actions
    elAccordionToggle.addEventListener('click', () => {
        elAccordionBody.classList.toggle('show');
        const isShown = elAccordionBody.classList.contains('show');
        elAccordionToggle.querySelector('svg').style.transform = isShown ? 'rotate(180deg)' : 'rotate(0deg)';
    });
});

// Loading spin animation style dynamically appended
const styleSheet = document.createElement("style");
styleSheet.innerText = `
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
`;
document.head.appendChild(styleSheet);
