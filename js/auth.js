/* SPORT.COURT - Đăng nhập & phân quyền (bản demo, chạy hoàn toàn trên trình duyệt) */
(function () {
  const SESSION_KEY = 'sc_user', USERS_KEY = 'sc_users';
  const HOME = {
    admin: 'admin.html',
    owner: 'chusan.html',
    customer: 'SPORT_COURT_hoan_chinh_bo_ve_trang_chu.html'
  };
  const DEMO = [
    { role: 'admin',    name: 'Admin demo',   id: 'admin@sportcourt.vn',  pw: 'admin123' },
    { role: 'owner',    name: 'Chủ sân demo', id: 'chusan@sportcourt.vn', pw: 'chusan123' },
    { role: 'customer', name: 'Khách demo',   id: 'demo@sportcourt.vn',   pw: '123456' }
  ];
  const norm = v => String(v).trim().toLowerCase().replace(/\s+/g, '');
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  function session() {
    const s = read(SESSION_KEY);
    if (!s || !s.id) return null;
    const demo = DEMO.find(a => a.id === s.id);
    return { name: s.name, id: s.id, role: demo ? demo.role : 'customer' };
  }

  function login(id, pw) {
    id = norm(id);
    const demo = DEMO.find(a => a.id === id);
    const list = read(USERS_KEY);
    const acc = demo
      ? (demo.pw === pw ? demo : null)
      : (Array.isArray(list) ? list : []).find(u => u.id === id && u.pw === pw);
    if (!acc) return null;
    const s = { name: acc.name, id: acc.id, role: demo ? demo.role : 'customer' };
    return write(SESSION_KEY, s) ? s : null;
  }

  function logout() {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    location.replace('index.html');
  }

  /* role: 'admin' | 'owner' | 'customer'. Trang khách cho phép xem khi chưa đăng nhập. */
  function guard(role) {
    const check = () => {
      const s = session();
      if (!s) { if (role !== 'customer') location.replace('index.html'); }
      else if (s.role !== role) location.replace(HOME[s.role]);
    };
    check();
    window.addEventListener('pageshow', check);               // nút Quay lại
    window.addEventListener('storage', e => {                 // đăng xuất/đổi tài khoản ở tab khác
      if (e.key === SESSION_KEY || e.key === null) location.reload();
    });
  }

  window.SC = { DEMO, HOME, norm, session, login, logout, guard,
    isDemo: id => DEMO.some(a => a.id === norm(id)) };
})();

/* Trang khai báo data-guard trên thẻ script sẽ được kiểm tra quyền ngay khi tải */
if (document.currentScript.dataset.guard) SC.guard(document.currentScript.dataset.guard);
