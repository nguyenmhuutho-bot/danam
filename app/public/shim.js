/* Cầu nối: giao diện cũ của GAS chạy trên app mới.
   - google.script.run.xxx(...) → POST /api/rpc {fn, args}
   - Đăng nhập Tên NV + mật khẩu (chưa đăng nhập thì hiện màn hình đăng nhập, trang cũ chờ)
   - Nút 🔔 Thông báo trên thanh tiêu đề */
(function () {
  'use strict';
  const LS = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const TOKEN = LS.get('tok');
  let me = null;
  try { me = JSON.parse(LS.get('me58') || 'null'); } catch (e) {}
  window.ME = TOKEN ? me : null;
  // Nhân viên: trang cũ đọc tên từ dd_me → gắn cứng theo tài khoản
  if (TOKEN && me && me.role === 'staff') LS.set('dd_me', me.name);

  function logout() { LS.del('tok'); LS.del('me58'); LS.del('dd_me'); location.replace('/'); }

  async function call(fn, args) {
    if (!TOKEN) return new Promise(() => {}); // chưa đăng nhập: chờ mãi (màn đăng nhập đang hiện)
    let r;
    try {
      r = await fetch('/api/rpc', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ fn, args }) });
    } catch (e) { throw new Error('Không có mạng, thử lại sau.'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { logout(); throw new Error(j.error || 'Hết phiên'); }
    if (!r.ok) throw new Error(j.error || ('Lỗi ' + r.status));
    return j.r;
  }
  function runner(ok, bad) {
    return new Proxy({}, {
      get(_, k) {
        if (k === 'withSuccessHandler') return h => runner(h, bad);
        if (k === 'withFailureHandler') return h => runner(ok, h);
        if (k === 'withUserObject') return () => runner(ok, bad);
        return (...args) => { call(String(k), args).then(r => ok && ok(r), e => bad && bad(e)); };
      }
    });
  }
  window.google = {
    script: {
      get run() { return runner(null, null); },
      url: { getLocation(cb) { const p = {}; new URLSearchParams(location.search).forEach((v, k) => { p[k] = v; }); cb({ parameter: p, hash: location.hash.slice(1) }); } },
      host: { close() {}, setHeight() {} }
    }
  };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').then(r => r.update()).catch(() => {});

  /* ---------- đã đăng nhập: làm mới thông tin + nút chuông ---------- */
  if (TOKEN) {
    fetch('/api/me', { headers: { Authorization: 'Bearer ' + TOKEN } }).then(r => {
      if (r.status === 401) return logout();
      return r.json().then(m => {
        const old = me;
        me = { role: m.role, name: m.name, level: m.level, defaultPw: m.defaultPw };
        LS.set('me58', JSON.stringify(me)); window.ME = me;
        if (!old || old.name !== me.name || old.level !== me.level || old.role !== me.role) location.reload();
        badge(m.unread);
        if (m.defaultPw && !sessionStorage.getItem('pwLater')) firstPw();
      });
    }).catch(() => {});
    document.addEventListener('DOMContentLoaded', () => {
      const bar = document.querySelector('.top-r');
      if (!bar) return;
      const b = document.createElement('a');
      b.href = '/thongbao.html'; b.className = 'th-btn bell58'; b.setAttribute('aria-label', 'Thông báo');
      b.innerHTML = '🔔<b id="bell58n" hidden></b>';
      bar.insertBefore(b, bar.firstChild);
      const st = document.createElement('style');
      st.textContent = '.bell58{position:relative;text-decoration:none}.bell58 b{position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#FACC15;color:#3a2c00;font:700 10px/17px system-ui;text-align:center}';
      document.head.appendChild(st);
      badge(window.__unread || 0);
    });
    navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.t === 'push') fetch('/api/me', { headers: { Authorization: 'Bearer ' + TOKEN } }).then(r => r.json()).then(m => badge(m.unread)).catch(() => {});
    });
    return;
  }
  /* ---------- lần đầu đăng nhập (mật khẩu mặc định): mời đặt mật khẩu mới ---------- */
  function firstPw() {
    const show = () => {
      if (document.getElementById('pw58')) return;
      const w = document.createElement('div');
      w.id = 'pw58';
      w.innerHTML = `<style>
#pw58{position:fixed;inset:0;z-index:9998;background:rgba(10,26,58,.6);display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Be Vietnam Pro",system-ui,sans-serif}
#pw58 .bx{width:100%;max-width:360px;background:#fff;border-radius:20px;padding:22px 18px;color:#0f172a;box-shadow:0 20px 50px rgba(0,0,0,.35)}
#pw58 h3{margin:0 0 4px;font-size:19px}#pw58 p{margin:0 0 12px;color:#64748b;font-size:14px;line-height:1.45}
#pw58 input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:12px;font:inherit;font-size:16px;margin-top:8px}
#pw58 .row{display:flex;gap:8px;margin-top:14px}#pw58 button{flex:1;border:0;border-radius:12px;padding:12px;font:inherit;font-size:15px;font-weight:700}
#pw58 .ok{background:#0A1A3A;color:#fff}#pw58 .later{background:#eef2f7;color:#334155}#pw58 .err{color:#dc2626;font-size:13.5px;margin-top:8px;min-height:1em}
</style><div class="bx"><h3>🔑 Đặt mật khẩu mới</h3><p>Bạn đang dùng mật khẩu mặc định. Đặt mật khẩu riêng để người khác không vào được tài khoản của bạn.</p>
<input type="password" id="pw58a" placeholder="Mật khẩu mới (ít nhất 6 ký tự)" autocomplete="new-password">
<input type="password" id="pw58b" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password">
<div class="err" id="pw58e"></div><div class="row"><button class="later" id="pw58l">Để sau</button><button class="ok" id="pw58s">Lưu</button></div></div>`;
      document.body.appendChild(w);
      const $ = id => w.querySelector('#' + id);
      $('pw58l').onclick = () => { sessionStorage.setItem('pwLater', '1'); w.remove(); };
      $('pw58s').onclick = async () => {
        const a = $('pw58a').value, b = $('pw58b').value;
        if (a.length < 6) { $('pw58e').textContent = '⚠️ Mật khẩu ít nhất 6 ký tự.'; return; }
        if (a !== b) { $('pw58e').textContent = '⚠️ 2 lần nhập không giống nhau.'; return; }
        $('pw58s').disabled = true; $('pw58s').textContent = 'Đang lưu…';
        try {
          const r = await fetch('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ pw: a }) });
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || 'Lỗi ' + r.status);
          me.defaultPw = false; LS.set('me58', JSON.stringify(me)); w.remove();
          if (window.toast) window.toast('✅ Đã đổi mật khẩu');
        } catch (ex) { $('pw58e').textContent = '⚠️ ' + ex.message; $('pw58s').disabled = false; $('pw58s').textContent = 'Lưu'; }
      };
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  }
  function badge(n) {
    window.__unread = n;
    const el = document.getElementById('bell58n');
    if (el) { el.hidden = !n; el.textContent = n > 99 ? '99+' : n; }
    if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }

  /* ---------- chưa đăng nhập: màn hình đăng nhập ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    const w = document.createElement('div');
    w.id = 'login58';
    w.innerHTML = `<style>
#login58{position:fixed;inset:0;z-index:9999;background:linear-gradient(160deg,#0A1A3A,#13306b);display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Be Vietnam Pro",system-ui,sans-serif;overflow:auto}
#login58 .bx{width:100%;max-width:380px;background:#fff;border-radius:20px;padding:24px 20px;box-shadow:0 20px 50px rgba(0,0,0,.35);color:#0f172a}
#login58 h2{margin:0 0 2px;font-size:22px;text-align:center}
#login58 .sub{margin:0 0 18px;text-align:center;color:#64748b;font-size:14px}
#login58 label{display:block;font-size:13px;color:#475569;margin:12px 0 5px;font-weight:600}
#login58 select,#login58 input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:12px;font:inherit;font-size:16px;background:#fff;color:inherit}
#login58 button{margin-top:18px;width:100%;border:0;border-radius:12px;padding:13px;background:#0A1A3A;color:#fff;font:inherit;font-size:16px;font-weight:700}
#login58 .hint{font-size:12.5px;color:#64748b;margin-top:12px;line-height:1.5}
#login58 .err{color:#dc2626;font-size:14px;margin-top:10px;min-height:1em}
#login58 img{display:block;width:68px;height:68px;border-radius:18px;margin:0 auto 10px}
</style><div class="bx"><img src="/icon-192.png" alt=""><h2>58250 - AI</h2><p class="sub">Đăng nhập để tiếp tục</p>
<form id="lg58"><label>Tên nhân viên</label><select id="lgName" required><option value="">⏳ Đang tải…</option></select>
<label>Mật khẩu</label><input type="password" id="lgPw" autocomplete="current-password" required>
<button type="submit" id="lgBtn">Đăng nhập</button><div class="err" id="lgErr"></div>
<div class="hint">🔑 Mật khẩu ban đầu: <b>tên không dấu + 1896</b>, viết liền, chữ thường.<br>VD: Thọ → <b>tho1896</b> · Huy (118) → <b>huy1181896</b>.<br>Quên mật khẩu: nhờ ADMIN đặt lại.</div></form></div>`;
    document.body.appendChild(w);
    const sel = w.querySelector('#lgName');
    try {
      const b = await (await fetch('/api/boot')).json();
      const last = LS.get('lastName58') || '';
      sel.innerHTML = '<option value="">— Chọn tên —</option>' + b.staff.map(n => '<option' + (n === last ? ' selected' : '') + '>' + n.replace(/[<&]/g, '') + '</option>').join('') +
        '<option value="ADMIN"' + (last === 'ADMIN' ? ' selected' : '') + '>🔐 ADMIN</option>';
    } catch (e) { sel.innerHTML = '<option value="">⚠️ Không tải được, mở lại app</option>'; }
    w.querySelector('#lg58').onsubmit = async e => {
      e.preventDefault();
      const btn = w.querySelector('#lgBtn'), err = w.querySelector('#lgErr');
      err.textContent = ''; btn.disabled = true; btn.textContent = 'Đang kiểm tra…';
      try {
        const name = sel.value, pw = w.querySelector('#lgPw').value;
        const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, pw }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || 'Lỗi ' + r.status);
        LS.set('tok', j.token); LS.set('lastName58', name);
        const m = await (await fetch('/api/me', { headers: { Authorization: 'Bearer ' + j.token } })).json();
        LS.set('me58', JSON.stringify({ role: m.role, name: m.name, level: m.level, defaultPw: m.defaultPw }));
        if (m.role === 'staff') LS.set('dd_me', m.name); else LS.del('dd_me');
        location.replace('/');
      } catch (ex) { err.textContent = '⚠️ ' + ex.message; btn.disabled = false; btn.textContent = 'Đăng nhập'; }
    };
  });
})();
