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
  // Tài khoản quản lý (m.ql, 4.19.0): giao diện như ADMIN, không có việc hằng ngày; máy chủ vẫn giữ tên riêng
  const meOf = m => ({ role: m.ql ? 'admin' : m.role, ql: !!m.ql, name: m.name, show: m.show || m.name, avatar: m.avatar || '', level: m.level, media: !!m.media, pg: !!m.pg, an: m.an || null, defaultPw: m.defaultPw });
  const anDoi = an => { if (!window.ME || JSON.stringify(window.ME.an || null) === JSON.stringify(an || null)) return; window.ME.an = an || null; LS.set('me58', JSON.stringify(window.ME)); if (window.APP3) APP3.renderCv(); };   // 4.73: quản lý bật / tắt ô menu
  let me = null;
  try { me = JSON.parse(LS.get('me58') || 'null'); } catch (e) {}
  window.ME = TOKEN ? me : null;
  // Nhân viên: trang cũ đọc tên từ dd_me → gắn cứng theo tài khoản
  if (TOKEN && me && me.role === 'staff') LS.set('dd_me', me.name);

  function logout() { LS.del('tok'); LS.del('me58'); LS.del('dd_me'); LS.del('chB'); location.replace('/'); }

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
  window.__setBadge58 = n => badge(n);
  // Cố định màn hình: không cho phóng to bằng 2 ngón (iPhone bỏ qua user-scalable=no)
  ['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  if (TOKEN) {
    fetch('/api/me', { headers: { Authorization: 'Bearer ' + TOKEN } }).then(r => {
      if (r.status === 401) return logout();
      return r.json().then(m => {
        const old = me;
        me = meOf(m);
        LS.set('me58', JSON.stringify(me)); window.ME = me;
        if (!old || old.name !== me.name || old.level !== me.level || old.role !== me.role || !!old.media !== me.media || !!old.pg !== me.pg) location.reload();
        badge(m.unread);
        if (old && JSON.stringify(old.an || null) !== JSON.stringify(me.an) && window.APP3) APP3.renderCv();
        if (window.__meChanged) window.__meChanged(me);
        if (m.defaultPw && !LS.get('chung58') && !sessionStorage.getItem('pwLater')) firstPw();   // chung58: ADMIN vào thử bằng mật khẩu chung · pwLater: chỉ máy thử (tools/) đặt
      });
    }).catch(() => {});
    document.addEventListener('DOMContentLoaded', () => {
      const bar = document.querySelector('.top-r');
      if (!bar || document.getElementById('bell58n')) { badge(window.__unread || 0); return; }   // trang chính: chuông nằm ở thanh dưới
      const b = document.createElement('a');
      b.href = '/thongbao.html'; b.className = 'th-btn bell58'; b.setAttribute('aria-label', 'Thông báo');
      b.innerHTML = '🔔<b id="bell58n" hidden></b>';
      bar.insertBefore(b, bar.firstChild);
      const st = document.createElement('style');
      st.textContent = '.bell58{position:relative;text-decoration:none}.bell58 b{position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#FACC15;color:#3a2c00;font:700 10px/17px system-ui;text-align:center}';
      document.head.appendChild(st);
      badge(window.__unread || 0);
    });
    let luc = Date.now();   // app mở nền rồi mở lại: hỏi lại menu nào đang tắt (5 phút / lần)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || Date.now() - luc < 3e5 || (window.HD5 && HD5._t.M.on)) return; luc = Date.now();
      fetch('/api/me', { headers: { Authorization: 'Bearer ' + TOKEN } }).then(r => r.ok ? r.json().then(m => anDoi(m.an)) : 0).catch(() => {});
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
      w.innerHTML = `<style data-keep>
body:has(>.urg) #pw58{display:none}
#pw58{position:fixed;inset:0;z-index:9998;background:rgba(10,26,58,.6);display:flex;align-items:center;justify-content:center;padding:20px;font-family:"Be Vietnam Pro",system-ui,sans-serif}
#pw58 .bx{width:100%;max-width:360px;background:#fff;border-radius:20px;padding:22px 18px;color:#0f172a;box-shadow:0 20px 50px rgba(0,0,0,.35)}
#pw58 h3{margin:0 0 4px;font-size:19px}#pw58 p{margin:0 0 12px;color:#64748b;font-size:14px;line-height:1.45}
#pw58 input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:12px;font:inherit;font-size:16px;margin-top:8px}
#pw58 .row{display:flex;gap:8px;margin-top:14px}#pw58 button{flex:1;border:0;border-radius:12px;padding:12px;font:inherit;font-size:15px;font-weight:700}
#pw58 .ok{background:#0A1A3A;color:#fff}#pw58 .later{background:#eef2f7;color:#334155}#pw58 .err{color:#dc2626;font-size:13.5px;margin-top:8px;min-height:1em}
html[data-theme=dark] #pw58 .bx{background:#15171C;color:#F5F6FA;box-shadow:0 0 0 1px #262A33}html[data-theme=dark] #pw58 p{color:#A3A9B5}html[data-theme=dark] #pw58 input{background:#000;border-color:#262A33;color:#F5F6FA}html[data-theme=dark] #pw58 .ok{background:#F5C330;color:#111}html[data-theme=dark] #pw58 .later{background:#262A33;color:#D6D9E0}
</style><div class="bx"><h3>🔑 Đặt mật khẩu mới</h3><p>Bạn đang dùng mật khẩu mặc định. Đặt mật khẩu riêng để người khác không vào được tài khoản của bạn.</p>
<input type="password" id="pw58a" placeholder="Mật khẩu mới (ít nhất 6 ký tự)" autocomplete="new-password">
<input type="password" id="pw58b" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password">
<div class="err" id="pw58e"></div><div class="row"><button class="later" id="pw58l">Đăng xuất</button><button class="ok" id="pw58s">Lưu</button></div></div>`;
      document.body.appendChild(w);
      const $ = id => w.querySelector('#' + id);
      $('pw58l').onclick = logout;
      $('pw58s').onclick = async () => {
        const a = $('pw58a').value, b = $('pw58b').value;
        if (a.length < 6) { $('pw58e').textContent = '⚠️ Mật khẩu ít nhất 6 ký tự.'; return; }
        if (a !== b) { $('pw58e').textContent = '⚠️ 2 lần nhập không giống nhau.'; return; }
        $('pw58e').textContent = '';
        const go = async () => {
          const r = await fetch('/api/password', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ pw: a }) });
          const j = await r.json();
          if (!r.ok) throw new Error(j.error || 'Lỗi ' + r.status);
        };
        try {
          await (window.ux438 ? window.ux438($('pw58s'), go) : go());   // nút co → xoay → ✓ (ux-btn.js)
          me.defaultPw = false; LS.set('me58', JSON.stringify(me)); w.remove();
          if (window.toast) window.toast('✅ Đã đổi mật khẩu');
        } catch (ex) { $('pw58e').textContent = '⚠️ ' + ex.message; }
      };
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  }
  function badge(n) {
    window.__unread = n;
    if (window.APP3) return window.__setBadge58 && window.__setBadge58();
    const el = document.getElementById('bell58n');
    if (el) { el.hidden = !n; el.textContent = n > 99 ? '99+' : n; }
    if ('setAppBadge' in navigator) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }

  /* ---------- chưa đăng nhập: màn hình đăng nhập (hộp kính mờ, nền xanh Điện Máy Xanh) ----------
     Lucian UX/UI Prompt #062 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#062 */
  document.addEventListener('DOMContentLoaded', () => {
    const w = document.createElement('div');
    w.className = 'u062l';
    w.innerHTML = `<style>
.u062l,.u062l *,.u062l *::before,.u062l *::after{box-sizing:border-box}
.u062l{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:max(20px,env(safe-area-inset-top)) 18px max(20px,env(safe-area-inset-bottom));min-height:100vh;min-height:100dvh;overflow:auto;
  font-family:"Be Vietnam Pro",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#fff;-webkit-font-smoothing:antialiased;letter-spacing:-.01em;-webkit-tap-highlight-color:transparent;
  --ux-glass:rgba(255,255,255,.14);--ux-glass-line:rgba(255,255,255,.38);--ux-field:rgba(255,255,255,.14);--ux-field-on:rgba(255,255,255,.22);
  --ux-ink:#fff;--ux-ink-2:rgba(255,255,255,.82);--ux-ink-3:rgba(255,255,255,.6);--ux-accent:#FFD400;--ux-accent-soft:rgba(255,212,0,.25);
  --ux-mint:#2FD27F;--ux-warn:#FFD400;--ux-danger:#FF8A93;--ux-btn:#FFD400;--ux-btn-ink:#0A2E6E;
  --ux-ease:cubic-bezier(.2,.8,.2,1);--ux-spring:cubic-bezier(.34,1.45,.64,1);
  background:radial-gradient(120% 70% at 85% 0%,#2E8BFF 0%,rgba(46,139,255,0) 60%),radial-gradient(90% 60% at 0% 100%,#0A3F9C 0%,rgba(10,63,156,0) 65%),linear-gradient(160deg,#0B66D8,#0848A8 55%,#062F78)}
.u062l::before,.u062l::after{content:"";position:fixed;border-radius:50%;pointer-events:none;filter:blur(2px)}
.u062l::before{width:200px;height:200px;right:-70px;top:-60px;background:radial-gradient(circle,rgba(255,212,0,.55),rgba(255,212,0,0) 70%);filter:blur(10px)}
.u062l::after{width:280px;height:280px;left:-110px;bottom:-90px;background:radial-gradient(circle,rgba(255,255,255,.16),rgba(255,255,255,0) 70%)}
.u062-bg{position:fixed;inset:0;pointer-events:none;overflow:hidden}
.u062-bg::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.13) 1px,transparent 1.3px);background-size:22px 22px;-webkit-mask-image:linear-gradient(180deg,#000,transparent 75%);mask-image:linear-gradient(180deg,#000,transparent 75%)}
.u062-bg svg{position:absolute;left:0;right:0;bottom:0;width:100%;height:170px}
.u062-store{position:fixed;left:0;right:0;bottom:max(14px,env(safe-area-inset-bottom));text-align:center;font-size:11.5px;font-weight:700;letter-spacing:.06em;color:#0A2E6E;opacity:.85;pointer-events:none}
.u062l :is(button,input){font:inherit;color:inherit}
.u062l button{cursor:pointer}
.u062l :focus-visible{outline:2px solid var(--ux-accent);outline-offset:3px}
.u062{position:relative;z-index:1;width:100%;max-width:360px;border-radius:30px;background:var(--ux-glass);border:1px solid var(--ux-glass-line);
  -webkit-backdrop-filter:blur(22px) saturate(140%);backdrop-filter:blur(22px) saturate(140%);box-shadow:0 30px 60px -30px rgba(0,20,70,.65);overflow:hidden}
.u062.shake{animation:u062-no .5s cubic-bezier(.36,.07,.19,.97)}
@keyframes u062-no{15%{transform:translateX(-9px) rotate(-.6deg)}30%{transform:translateX(8px) rotate(.5deg)}45%{transform:translateX(-6px)}60%{transform:translateX(4px)}75%{transform:translateX(-2px)}}
.u062-pane{position:absolute;inset:0;padding:28px 24px 24px;display:flex;flex-direction:column;transition:transform .6s var(--ux-ease),opacity .4s}
.u062-login{position:relative;inset:auto}
.u062-logo{align-self:center;width:76px;height:76px;border-radius:22px;box-shadow:0 10px 20px -10px rgba(0,0,0,.5);background:#fff center/cover}
.u062-login h3{text-align:center}
.u062-pane h3{margin:14px 0 6px;font-size:25px;font-weight:800;letter-spacing:-.04em}
.u062-pane>p{margin:0 0 20px;font-size:13.5px;color:var(--ux-ink-3)}
.u062-login>p.u062-wish{margin:0 4px 20px;text-align:center;font-size:13.5px;line-height:1.5;font-weight:600;color:var(--ux-ink-2);font-style:italic}
.u062-f{position:relative;margin-bottom:12px}
.u062-f label{display:block;margin-bottom:6px;font-size:12.5px;font-weight:700;color:var(--ux-ink-2)}
.u062-box{position:relative;display:flex;align-items:center;height:52px;border-radius:15px;background:var(--ux-field);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28);transition:box-shadow .25s,background-color .25s}
.u062-box:focus-within{background:var(--ux-field-on);box-shadow:inset 0 0 0 1.5px var(--ux-accent),0 0 0 4px var(--ux-accent-soft)}
.u062-f.bad .u062-box{box-shadow:inset 0 0 0 1.5px var(--ux-danger);background:rgba(255,138,147,.14)}
.u062-box input{flex:1;min-width:0;height:100%;border:0;padding:0 16px;background:none;font-size:16px;font-weight:600;color:var(--ux-ink);outline:none}
.u062-box input:focus-visible{outline:none}
.u062-box input::placeholder{color:rgba(255,255,255,.74);font-weight:500}
.u062-eye{width:44px;height:44px;margin-right:4px;border:0;padding:0;border-radius:12px;display:grid;place-items:center;background:none;color:var(--ux-ink-3);transition:color .2s}
.u062-eye:hover{color:var(--ux-ink)}
.u062-eye:focus-visible{outline:2px solid var(--ux-accent);outline-offset:-4px}
.u062-eye svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.u062-lid{transform-origin:12px 12px;transition:transform .35s var(--ux-spring)}
.u062-eye[aria-pressed="false"] .u062-lid{transform:scaleY(.5)}
.u062-slash{stroke-dasharray:24;stroke-dashoffset:0;transition:stroke-dashoffset .35s var(--ux-ease)}
.u062-eye[aria-pressed="true"] .u062-slash{stroke-dashoffset:24}
.u062-caps{position:absolute;right:0;top:0;font-size:11.5px;font-weight:800;color:var(--ux-warn);opacity:0;transition:opacity .2s}
.u062-caps.on{opacity:1}
.u062-err{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s var(--ux-ease)}
.u062-err>span{overflow:hidden;min-height:0;font-size:12.5px;font-weight:650;color:var(--ux-danger)}
.u062-err>span::before{content:"";display:block;height:7px}
.u062-f.bad .u062-err{grid-template-rows:1fr}
.u062-row{margin:-2px 0 0;text-align:center;font-size:12px;line-height:1.5;color:var(--ux-ink-3)}
.u062-row b{color:var(--ux-ink-2)}
.u062-go{position:relative;align-self:center;width:100%;height:54px;margin-top:18px;border:0;border-radius:17px;background:var(--ux-btn);color:var(--ux-btn-ink);font-size:16px;font-weight:800;overflow:hidden;transition:width .45s var(--ux-spring),border-radius .45s var(--ux-spring),background-color .4s,transform .3s var(--ux-spring)}
.u062-go:active{transform:scale(.97)}
.u062-go:focus-visible{outline:2px solid #fff;outline-offset:3px}
.u062-go span{transition:opacity .2s}
.u062-go i{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;opacity:0;animation:u062-spin .7s linear infinite}
.u062-go svg{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.u062-go svg path{stroke-dasharray:26;stroke-dashoffset:26;transition:stroke-dashoffset .4s var(--ux-ease) .1s}
.u062-go.busy,.u062-go.ok{width:54px;border-radius:27px}
.u062-go.busy span,.u062-go.ok span{opacity:0}
.u062-go.busy i{opacity:1}
.u062-go.ok{background:var(--ux-mint);color:#fff}
.u062-go.ok svg path{stroke-dashoffset:0}
@keyframes u062-spin{to{transform:rotate(360deg)}}
.u062l .u062-go{color:var(--ux-btn-ink);font-weight:800;font-size:16.5px}.u062l .u062-go.ok{color:#fff}.u062l .u062-eye{color:var(--ux-ink-3)}.u062l .u062-eye:hover{color:var(--ux-ink)}
.u062-hi{transform:translateX(100%);opacity:0;align-items:center;justify-content:center;text-align:center}
.u062.is-in .u062-login{transform:translateX(-30%);opacity:0;pointer-events:none}
.u062.is-in .u062-hi{transform:none;opacity:1}
.u062-av{width:88px;height:88px;border-radius:50%;display:grid;place-items:center;font-size:36px;font-weight:800;color:#0A2E6E;background:radial-gradient(circle at 38% 32%,#FFF3A6,#FFD400 55%,#E8B000);box-shadow:0 0 0 6px rgba(255,255,255,.18),0 0 0 8px var(--ux-mint)}
.u062-hi h3{margin-top:22px}
/* ---- Bản 3.0: nền trắng tối giản + 2 vệt sáng xanh/vàng trôi chậm ---- */
.u062l{color:#0F172A;background:#F7F9FC;--ux-glass:rgba(255,255,255,.78);--ux-glass-line:rgba(15,23,42,.08);--ux-field:#F1F5F9;--ux-field-on:#fff;--ux-ink:#0F172A;--ux-ink-2:#334155;--ux-ink-3:#475569;--ux-accent:#1F6FEB;--ux-accent-soft:rgba(31,111,235,.18);--ux-btn:#1F6FEB;--ux-btn-ink:#fff;--ux-danger:#DC2626;--ux-warn:#B45309;--ux-mint:#16A34A}
.u062l::before{width:340px;height:340px;right:-120px;top:-110px;background:radial-gradient(circle,rgba(31,111,235,.42),rgba(31,111,235,0) 68%);filter:blur(30px);animation:u062-drift 16s ease-in-out infinite alternate}
.u062l::after{width:360px;height:360px;left:-140px;bottom:-130px;background:radial-gradient(circle,rgba(255,212,0,.5),rgba(255,212,0,0) 68%);filter:blur(34px);animation:u062-drift 19s ease-in-out infinite alternate-reverse}
@keyframes u062-drift{0%{transform:translate(0,0) scale(1)}50%{transform:translate(-40px,50px) scale(1.12)}100%{transform:translate(30px,-30px) scale(.95)}}
.u062-bg::before{background-image:radial-gradient(rgba(15,23,42,.07) 1px,transparent 1.3px)}
.u062-bg svg{display:none}
.u062-store{color:#475569}
.u062{box-shadow:0 30px 60px -30px rgba(15,23,42,.28),0 2px 8px rgba(15,23,42,.05)}
.u062-box{box-shadow:inset 0 0 0 1.5px rgba(15,23,42,.08)}
.u062-logo{width:92px;height:92px;border-radius:0;box-shadow:none;background:center/contain no-repeat;filter:drop-shadow(0 10px 14px rgba(31,111,235,.25));animation:u062-float 4.5s ease-in-out infinite}
@keyframes u062-float{50%{transform:translateY(-7px)}}
.u062-go{box-shadow:0 10px 22px -10px rgba(31,111,235,.7)}
.u062-av{box-shadow:0 0 0 6px rgba(31,111,235,.12),0 0 0 8px var(--ux-mint);animation:u062-pop .6s var(--ux-spring)}
@keyframes u062-pop{0%{transform:scale(.3);opacity:0}100%{transform:none;opacity:1}}
.u062-hi .u062-wish2{margin:6px 6px 0;font-size:13.5px;font-style:italic;color:var(--ux-ink-3)}
.u062-hi .u062-n{margin:2px 0 0;font-size:15px;font-weight:700;color:var(--ux-accent)}
html[data-theme=dark] .u062l{color:#F2F2F7;background:#000;--ux-glass:rgba(28,28,30,.78);--ux-glass-line:rgba(255,255,255,.1);--ux-field:#2C2C2E;--ux-field-on:#3A3A3C;--ux-ink:#F2F2F7;--ux-ink-2:#D1D1D6;--ux-ink-3:#AEAEB2;--ux-btn:#2F7BFF;--ux-accent:#4C8DFF;--ux-danger:#FF6B6B}
html[data-theme=dark] .u062-store{color:#AEAEB2}
html[data-theme=dark] .u062-bg::before{background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.3px)}
/* ---- Bản 3.1: toàn màn navy + vàng kim, không khung ---- */
.u062l,html[data-theme=dark] .u062l{color:#fff;padding:0;align-items:stretch;overflow:auto;
  background:radial-gradient(80% 50% at 100% 0%,rgba(245,184,0,.22),rgba(245,184,0,0) 70%),radial-gradient(90% 60% at 0% 100%,rgba(37,99,235,.35),rgba(37,99,235,0) 70%),linear-gradient(165deg,#0B1B3F 0%,#0E2452 55%,#081430 100%);
  --ux-glass:transparent;--ux-glass-line:transparent;--ux-field:rgba(255,255,255,.08);--ux-field-on:rgba(255,255,255,.13);--ux-ink:#fff;--ux-ink-2:rgba(255,255,255,.8);--ux-ink-3:rgba(255,255,255,.58);
  --ux-accent:#F5C330;--ux-accent-soft:rgba(245,195,48,.22);--ux-btn:#F5C330;--ux-btn-ink:#0B1B3F;--ux-danger:#FF9AA2;--ux-warn:#F5C330;--ux-mint:#22C55E}
.u062l::before{width:380px;height:380px;right:-160px;top:-150px;background:radial-gradient(circle,rgba(245,195,48,.35),rgba(245,195,48,0) 68%);filter:blur(30px)}
.u062l::after{width:380px;height:380px;left:-160px;bottom:-160px;background:radial-gradient(circle,rgba(76,141,255,.35),rgba(76,141,255,0) 68%);filter:blur(34px)}
.u062-bg::before,html[data-theme=dark] .u062-bg::before{background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 1.3px)}
.u062,html[data-theme=dark] .u062{width:100%;max-width:420px;margin:0 auto;min-height:100%;border:0;border-radius:0;background:none;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;display:flex}
.u062-pane{padding:calc(env(safe-area-inset-top) + 44px) 24px calc(env(safe-area-inset-bottom) + 64px)}
.u062-login{flex:1;justify-content:flex-start}
.u062-logo{width:132px;height:132px;margin-top:4vh;filter:drop-shadow(0 18px 30px rgba(245,184,0,.28))}
.u062-pane h3{font-size:40px;margin:18px 0 4px;color:#fff;letter-spacing:.01em!important}
.u062-login>p.u062-wish{margin:0 8px auto;padding-bottom:28px;color:rgba(255,255,255,.72)}
.u062-f label{color:rgba(255,255,255,.75)}
.u062-box,html[data-theme=dark] .u062-box{height:56px;border-radius:16px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.u062-box input{font-size:17px}
.u062-go{height:56px;border-radius:16px;box-shadow:0 14px 28px -12px rgba(245,184,0,.65);font-size:17px}
.u062-fg{align-self:center;margin:4px 0 0;min-height:44px;padding:0 16px;border:0;border-radius:22px;background:rgba(255,255,255,.08);color:#F5C330;font-size:14px;font-weight:700}
.u062-fg:active{transform:scale(.97)}
.u062-login>*{flex-shrink:0}
.u062-pane>p.u062-msg{margin:0 0 10px;padding:11px 14px;border-radius:14px;background:rgba(245,195,48,.14);color:#FFE08A;font-size:13.5px;font-weight:600;line-height:1.45;text-align:center}
.u062-msg[hidden]{display:none}
.u062-store,html[data-theme=dark] .u062-store{color:rgba(255,255,255,.45);letter-spacing:.12em}
.u062-hi{justify-content:center}
.u062-av,html[data-theme=dark] .u062-av{position:relative;width:132px;height:132px;border-radius:50%;background-color:transparent!important;box-shadow:none;filter:drop-shadow(0 18px 30px rgba(245,184,0,.28));animation:u062-pop .55s var(--ux-spring)}
.u062-av.has{box-shadow:0 0 0 4px rgba(255,255,255,.12)}
.u062-ck{position:absolute;right:2px;bottom:6px;width:40px;height:40px;border-radius:50%;background:#22C55E;display:grid;place-items:center;box-shadow:0 0 0 4px #0E2452;transform:scale(0);animation:u062-pop .5s var(--ux-spring) .35s forwards}
.u062-ck svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.u062-hi h3{margin-top:26px;font-size:38px}
.u062-hi .u062-n{color:#F5C330;font-size:16px}
.u062-hi .u062-wish2{color:rgba(255,255,255,.65)}
@keyframes u062-pop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
@media (max-height:640px){.u062-logo{width:96px;height:96px;margin-top:0}.u062-pane h3{font-size:32px}}
/* hộp kính mờ giữa màn hình (mọi máy) */
@media all{
  .u062l,html[data-theme=dark] .u062l{align-items:center;min-height:0;padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));
    background:linear-gradient(180deg,#0B1B3F 0,rgba(11,27,63,0) 170px),radial-gradient(80% 50% at 100% 0%,rgba(245,184,0,.22),rgba(245,184,0,0) 70%),radial-gradient(90% 60% at 0% 100%,rgba(37,99,235,.35),rgba(37,99,235,0) 70%),linear-gradient(165deg,#0B1B3F 0%,#0E2452 55%,#081430 100%)}
  .u062-bg{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 170px);mask-image:linear-gradient(180deg,transparent 0,#000 170px)}
  .u062l::before{width:520px;height:520px;right:auto;left:calc(50% - 560px);top:calc(50% - 380px);background:radial-gradient(circle,rgba(245,195,48,.55),rgba(245,195,48,0) 68%);filter:blur(40px)}
  .u062l::after{width:560px;height:560px;left:calc(50% + 60px);bottom:auto;top:calc(50% - 60px);background:radial-gradient(circle,rgba(76,141,255,.6),rgba(76,141,255,0) 68%);filter:blur(44px)}
  .u062-bg{opacity:.35}
  .u062,html[data-theme=dark] .u062{position:relative;width:420px;max-width:100%;height:min(560px,calc(100vh - 48px));min-height:0;margin:auto;border-radius:28px;overflow:hidden;
    background:linear-gradient(155deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.22);
    -webkit-backdrop-filter:blur(26px) saturate(150%);backdrop-filter:blur(26px) saturate(150%);box-shadow:0 40px 90px -30px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.25)}
  .u062-pane{padding:34px 34px 30px}
  .u062-logo{width:92px;height:92px;margin-top:0}
  .u062-av,html[data-theme=dark] .u062-av{width:110px;height:110px}
  .u062-pane h3{font-size:34px;margin-top:12px}
  .u062-login>p.u062-wish{margin-bottom:18px;padding-bottom:0}
  .u062-box,html[data-theme=dark] .u062-box{background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
  .u062-go{cursor:pointer;transition:transform .2s,filter .2s}.u062-go:hover{filter:brightness(1.06);transform:translateY(-1px)}
}
@media (max-width:699px){
  .u062l::before{width:320px;height:320px;left:-90px;top:6%}
  .u062l::after{width:340px;height:340px;left:auto;right:-110px;top:auto;bottom:6%}
  .u062-pane{padding:28px 22px 24px}
  .u062,html[data-theme=dark] .u062{height:min(600px,calc(100dvh - 32px))}
  .u062-pane{overflow-y:auto}
}
@media (max-width:699px) and (max-height:700px){
  .u062-logo{width:72px;height:72px}
  .u062-pane h3{font-size:28px;margin-top:8px}
  .u062-login>p.u062-wish{margin-bottom:12px}
  .u062-box,html[data-theme=dark] .u062-box,.u062-go{height:50px}
}
@media (prefers-reduced-motion:reduce){
  .u062l,.u062l *,.u062l *::before,.u062l *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important}
}
</style>
<div class="u062-bg" aria-hidden="true"><svg viewBox="0 0 400 170" preserveAspectRatio="none"><path d="M0 70 C110 20 220 120 400 50 L400 170 L0 170Z" fill="rgba(255,255,255,.07)"/><path d="M0 115 C120 70 250 150 400 95 L400 170 L0 170Z" fill="#FFD400"/></svg></div>
<div class="u062-store">58250 - AI</div>
<div class="u062">
  <form class="u062-pane u062-login" novalidate>
    <span class="u062-logo" aria-hidden="true" style="background-image:url(/logo-t.png?v=4161)"></span>
    <h3>Xin chào</h3>
    <p class="u062-wish"></p>
    <div class="u062-f u062-nm"><label for="lgName">Mã NV <small style="font-weight:600;opacity:.75">(PG nhập tên)</small></label><div class="u062-box"><input id="lgName" type="text" autocomplete="username" autocapitalize="words" autocorrect="off" placeholder="VD: 113118" spellcheck="false" aria-describedby="lgNameE"></div><div class="u062-err"><span role="alert" id="lgNameE"></span></div></div>
    <div class="u062-f u062-pw"><label for="lgPw">Mật khẩu</label><span class="u062-caps" aria-live="polite">Đang bật Caps Lock</span><div class="u062-box"><input id="lgPw" type="password" autocomplete="current-password" aria-describedby="lgPwE"><button class="u062-eye" type="button" aria-pressed="false" aria-label="Hiện mật khẩu"><svg viewBox="0 0 24 24"><g class="u062-lid"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></g><path class="u062-slash" d="M4 4l16 16"/></svg></button></div><div class="u062-err"><span role="alert" id="lgPwE"></span></div></div>
    <p class="u062-msg" hidden></p>
    <button class="u062-go" type="submit" id="lgBtn"><span>Đăng nhập</span><i aria-hidden="true"></i><svg viewBox="0 0 26 26" aria-hidden="true"><path d="M6 13.5l4.5 4.5L20 8.5"/></svg></button>
    <button class="u062-fg" type="button">Quên mật khẩu? Báo Quản lý</button>
  </form>
  <div class="u062-pane u062-hi" aria-hidden="true">
    <span class="u062-av" aria-hidden="true"><i class="u062-ck"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i></span>
    <h3></h3>
    <p class="u062-n"></p>
    <p class="u062-wish2"></p>
  </div>
</div>`;
    document.body.appendChild(w);
    // thanh giờ/pin cùng màu navy với màn đăng nhập
    document.querySelectorAll('meta[name=theme-color]').forEach(m => m.setAttribute('content', '#0B1B3F'));
    document.documentElement.classList.add('lg-on'); document.documentElement.style.background = '#0B1B3F';
    const root = w.querySelector('.u062'), form = w.querySelector('.u062-login'), hi = w.querySelector('.u062-hi');
    const nmF = w.querySelector('.u062-nm'), nm = w.querySelector('#lgName'), nmErr = w.querySelector('#lgNameE');
    const pwF = w.querySelector('.u062-pw'), pw = w.querySelector('#lgPw'), err = w.querySelector('#lgPwE');
    const eye = w.querySelector('.u062-eye'), caps = w.querySelector('.u062-caps'), go = w.querySelector('.u062-go');
    nm.value = LS.get('lastName58') || '';
    // Câu chúc mỗi ngày (đổi theo ngày, giờ VN)
    const WISH = ['Chúc cả nhà một ngày đắt hàng, khách vào tấp nập!', 'Hôm nay chốt đơn liên tục, doanh số vượt chỉ tiêu nhé!', 'Nụ cười của mình là món quà đầu tiên cho khách.', 'Mỗi khách hàng hài lòng là một khách quay lại.', 'Chúc ca hôm nay thuận buồm xuôi gió, đơn nào cũng chốt!',
      'Tư vấn tận tâm, đơn hàng tự đến.', 'Một ngày mới, thêm nhiều khách quen mới!', 'Chúc 1896 hôm nay bán đâu trúng đó!', 'Khách vui lòng đến, vừa lòng đi.', 'Cùng nhau cố gắng, cùng nhau nhận thưởng!',
      'Chúc cả nhà đầu tuần đắt hàng, cuối tuần vượt số!', 'Hiểu nhu cầu khách là đã bán được nửa đơn hàng.', 'Chúc hôm nay trả góp duyệt nhanh, giao hàng đúng hẹn!', 'Chăm chút từng khách nhỏ, sẽ có đơn hàng lớn.', 'Chúc siêu thị mình hôm nay rộn ràng tiếng chốt đơn!',
      'Làm việc vui vẻ, doanh số tự lên.', 'Mỗi cuộc gọi chăm sóc là một cơ hội bán hàng.', 'Chúc cả nhà bội thu đơn máy lạnh, tủ lạnh, tivi!', 'Bán bằng cái tâm, giữ khách bằng cái tình.', 'Chúc ca làm nhẹ nhàng mà doanh số nặng ký!',
      'Tinh thần đồng đội: một người chốt, cả nhóm vui.', 'Chúc hôm nay khách đông, hàng đủ, giao nhanh!', 'Thêm một lời chào, thêm một cơ hội.', 'Chúc cả nhà cán đích chỉ tiêu tháng thật sớm!', 'Kiên nhẫn với khách khó tính, thành công sẽ đến.',
      'Hôm nay cũng là một ngày tuyệt vời để bán hàng!', 'Chúc đơn online nổ liên tục, đơn tại siêu thị không ngớt!', 'Giới thiệu thêm một món phụ kiện, khách vui thêm một phần.', 'Chúc 07 Lê Văn Hiến luôn là điểm đến tin cậy của khách!', 'Cảm ơn cả nhà đã luôn nỗ lực, chúc một ngày thật suôn sẻ!', 'Chúc cả nhà sức khoẻ dồi dào, bán hàng thuận lợi!'];
    const vn = new Date(Date.now() + 7 * 3600e3), day = Math.floor((vn - Date.UTC(vn.getUTCFullYear(), 0, 0)) / 864e5);
    w.querySelector('.u062-wish').textContent = WISH[(day + vn.getUTCFullYear()) % WISH.length];
    // Quên mật khẩu: báo Quản lý duyệt → mật khẩu về mặc định
    const msg = w.querySelector('.u062-msg'), fg = w.querySelector('.u062-fg');
    const say = t => { msg.textContent = t; msg.hidden = !t; };
    const chkReq = () => { const t = LS.get('pwreq58'); if (!t) return;
      fetch('/api/pwreq?tok=' + encodeURIComponent(t)).then(r => r.json()).then(j => {
        if (j.st === 0) say('Đã báo Quản lý, đang chờ duyệt…');
        else if (j.st === 1) { say('Quản lý đã duyệt. Nhập mật khẩu mặc định rồi đổi mật khẩu mới nhé.'); if (j.name) nm.value = j.name; }
        else if (j.st === 2) { say('Quản lý đã từ chối yêu cầu. Liên hệ trực tiếp Quản lý nhé.'); LS.del('pwreq58'); }
        else LS.del('pwreq58');
      }).catch(() => {}); };
    chkReq();
    fg.addEventListener('click', async () => {
      if (!nm.value.trim()) return bad(nmF, nm, nmErr, 'Nhập mã NV (PG nhập tên) trước, rồi bấm lại');
      fg.disabled = true;
      try {
        const r = await fetch('/api/pwreq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nm.value }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { if (r.status === 429) say(j.error); else bad(nmF, nm, nmErr, j.error || 'Lỗi ' + r.status); }
        else { LS.set('pwreq58', j.tok); say('Đã báo Quản lý. Khi được duyệt, mở lại app sẽ thấy hướng dẫn.'); }
      } catch (e2) { say('Không có mạng, thử lại sau.'); }
      fg.disabled = false;
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) chkReq(); });
    let busy = false;
    eye.addEventListener('click', () => {
      const on = eye.getAttribute('aria-pressed') !== 'true';
      eye.setAttribute('aria-pressed', String(on));
      eye.setAttribute('aria-label', on ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      pw.type = on ? 'text' : 'password';
    });
    pw.addEventListener('keyup', e => { if (e.getModifierState) caps.classList.toggle('on', e.getModifierState('CapsLock')); });
    [[nm, nmF], [pw, pwF]].forEach(([i, f]) => i.addEventListener('input', () => { f.classList.remove('bad'); i.removeAttribute('aria-invalid'); }));
    const bad = (f, i, el, msg) => {
      el.textContent = msg; f.classList.add('bad'); i.setAttribute('aria-invalid', 'true');
      root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake');
      i.focus({ preventScroll: true }); if (i.select) i.select();
    };
    root.addEventListener('animationend', e => { if (e.target === root) root.classList.remove('shake'); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy) return;
      if (!nm.value.trim()) return bad(nmF, nm, nmErr, 'Nhập mã NV của bạn (PG nhập tên)');
      if (!pw.value) return bad(pwF, pw, err, 'Nhập mật khẩu');
      busy = true;
      go.classList.add('busy'); go.setAttribute('aria-label', 'Đang kiểm tra');
      const t0 = Date.now(), wait = () => new Promise(r => setTimeout(r, Math.max(0, 700 - (Date.now() - t0))));
      try {
        const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nm.value, pw: pw.value }) });
        const j = await r.json().catch(() => ({}));
        await wait();
        if (!r.ok) {
          busy = false; go.classList.remove('busy'); go.removeAttribute('aria-label');
          const msg = j.error || 'Lỗi ' + r.status;
          return r.status === 400 && !/mật khẩu/i.test(msg) ? bad(nmF, nm, nmErr, msg) : bad(pwF, pw, err, msg);
        }
        LS.set('tok', j.token); LS.set('lastName58', j.name); LS.del('pwreq58'); if (j.chung) LS.set('chung58', '1'); else LS.del('chung58');
        const m = await (await fetch('/api/me', { headers: { Authorization: 'Bearer ' + j.token } })).json();
        LS.set('me58', JSON.stringify(meOf(m)));
        if (m.role === 'staff' && !m.ql) LS.set('dd_me', m.name); else LS.del('dd_me');
        go.classList.remove('busy'); go.classList.add('ok'); go.setAttribute('aria-label', 'Đã đăng nhập');
        hi.querySelector('h3').textContent = 'Xin chào, ' + (m.show || m.name);
        hi.querySelector('.u062-wish2').textContent = w.querySelector('.u062-wish').textContent;
        if (m.role === 'staff' && !m.ql) {   // "Hôm nay N việc"
          try {
            const st = (await (await fetch('/api/rpc', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j.token }, body: JSON.stringify({ fn: 'getState', args: [] }) })).json()).r;
            const rec = (st && st.records[m.name]) || {};
            const left = rec.nghi ? 0 : ['sang', 'chieu', 'vesinh', 'tiktok'].filter(k => !rec[k] && (rec.mien || []).indexOf(k) < 0).length;
            hi.querySelector('.u062-n').textContent = rec.nghi ? 'Hôm nay bạn nghỉ' : left ? 'Hôm nay còn ' + left + ' việc' : 'Hôm nay đã xong hết việc 🎉';
          } catch (e2) {}
        } else hi.querySelector('.u062-n').textContent = m.ql ? 'Chúc bạn một ngày tốt lành' : 'Chúc anh một ngày tốt lành';
        const av = hi.querySelector('.u062-av');   // ảnh đại diện (mặc định logo)
        if (m.avatar) av.classList.add('has');
        av.style.cssText += ';background:center/' + (m.avatar ? 'cover' : 'contain') + ' no-repeat url("' + (m.avatar || '/logo-t.png?v=4161') + '")';
        setTimeout(() => {
          root.classList.add('is-in'); form.inert = true; hi.setAttribute('aria-hidden', 'false');
          setTimeout(() => location.replace('/'), 1100);
        }, 650);
      } catch (ex) {
        await wait();
        busy = false; go.classList.remove('busy'); go.removeAttribute('aria-label');
        bad(pwF, pw, err, '⚠️ Không kết nối được, thử lại');
      }
    });
    if (!nm.value) nm.focus({ preventScroll: true });
  });
})();
