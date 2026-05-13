// ============================================================
// AUTHENTICATION LOGIC — Xử lý đăng nhập tại trang chủ
// ============================================================

const API_BASE = 'http://localhost:8000';

// ── Chặn chuyển trang mặc định của link Login và hiện Dropdown ──
document.addEventListener('click', function(e) {
    const target = e.target.closest('#dnn_dnnLogin_loginLink');
    if (target) {
        e.preventDefault();
        e.stopPropagation();
        createLoginDropdown();
        return false;
    }
}, true);

function restoreHeaderStyle() {
    const headContainer = document.querySelector('.wd-head-container');
    if (headContainer) {
        headContainer.style.overflow = '';
        headContainer.style.zIndex = '';
    }
}

// ── Login Dropdown UI ──
function createLoginDropdown() {
    var existing = document.getElementById('login-dropdown');
    if (existing) { 
        existing.remove(); 
        restoreHeaderStyle();
        return; 
    }

    var container = document.querySelector('.wd-container-login');
    if (!container) return;

    const headContainer = document.querySelector('.wd-head-container');
    if (headContainer) {
        headContainer.style.overflow = 'visible';
        headContainer.style.zIndex = '9999';
    }
    var dd = document.createElement('div');
    dd.id = 'login-dropdown';
    dd.style.cssText = 'position:absolute;top:calc(100% + 10px);right:-10px;background:#fff;border:1px solid #ccc;width:280px;z-index:10000;box-shadow:0 4px 15px rgba(0,0,0,0.2);border-radius:4px;';
    
    var arrow = '<div style="position:absolute;top:-10px;right:25px;width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:10px solid #ccc;"></div>' +
                '<div style="position:absolute;top:-8.5px;right:25px;width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:10px solid #fff;"></div>';

    dd.innerHTML = arrow +
        '<div style="padding:20px 20px 10px 20px;">' +
            '<div style="position:relative;margin-bottom:15px;">' +
                '<input type="text" id="login-username" placeholder="Tên đăng nhập" style="width:100%;padding:10px 35px 10px 10px;border:1px solid #ddd;border-radius:3px;box-sizing:border-box;font-size:12px;">' +
                '<span style="position:absolute;right:10px;top:50%;transform:translateY(-50%);">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="#888"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>' +
                '</span>' +
            '</div>' +
            '<div style="position:relative;margin-bottom:15px;">' +
                '<input type="password" id="login-password" placeholder="Mật khẩu" style="width:100%;padding:10px 35px 10px 10px;border:1px solid #ddd;border-radius:3px;box-sizing:border-box;font-size:12px;">' +
                '<span style="position:absolute;right:10px;top:50%;transform:translateY(-50%);">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="#888"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/></svg>' +
                '</span>' +
            '</div>' +
            '<div style="display:flex;align-items:center;margin-bottom:15px;font-size:12px;color:#333;">' +
                '<input type="checkbox" id="login-remember" style="margin-right:8px;"> <label for="login-remember">Ghi nhớ tài khoản</label>' +
            '</div>' +
            '<div id="login-error" style="color:red;font-size:11px;margin-bottom:10px;display:none;"></div>' +
            '<button id="login-submit-btn" style="width:110px;height:30px;padding:0;background:#005da7;color:#fff;border:none;cursor:pointer;font-weight:bold;border-radius:3px;text-transform:uppercase;font-size:12px;display:flex;align-items:center;justify-content:center;">LOGIN</button>' +
        '</div>' +
        '<div style="background:#f5f5f5;padding:5px 20px;border-top:1px solid #eee;border-radius:0 0 4px 4px;">' +
            '<a href="#" style="color:#005da7;text-decoration:none;font-size:12px;">Quên mật khẩu?</a>' +
        '</div>';

    container.style.position = 'relative';
    container.appendChild(dd);

    const submitBtn = document.getElementById('login-submit-btn');
    submitBtn.onclick = function() {
        var u = document.getElementById('login-username').value.trim();
        var p = document.getElementById('login-password').value.trim();
        if (!u || !p) { showLoginError('Vui lòng nhập đầy đủ thông tin'); return; }
        loginUser(u, p);
    };
    
    dd.addEventListener('keydown', function(e) { 
        if (e.key === 'Enter') document.getElementById('login-submit-btn').click(); 
    });
    
    setTimeout(() => document.getElementById('login-username').focus(), 10);
}

function showLoginError(msg) {
    var el = document.getElementById('login-error');
    if (el) { el.textContent = msg; el.style.display = 'block'; }
}

async function loginUser(username, password) {
    var btn = document.getElementById('login-submit-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Đang login...'; }

    try {
        var res = await fetch(API_BASE + '/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: username, password: password }),
        });
        if (!res.ok) {
            var err = await res.json();
            showLoginError(err.detail || 'Sai tên đăng nhập hoặc mật khẩu');
            if (btn) { btn.disabled = false; btn.textContent = 'LOGIN'; }
            return;
        }
        var data = await res.json();
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('ho_ten', data.ho_ten);

        // CHUYỂN TRANG SANG DASHBOARD
        window.location.href = 'dashboard.html';
    } catch (e) {
        showLoginError('Lỗi kết nối server');
        if (btn) { btn.disabled = false; btn.textContent = 'LOGIN'; }
    }
}

// ── Auto-redirect nếu đã đăng nhập ──
(function() {
    var token = localStorage.getItem('token');
    if (token) {
        window.location.href = 'dashboard.html';
    }
})();
