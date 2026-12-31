/* Tab 🔔 Thông báo nằm ngay trong trang chính (thay trang thongbao.html riêng).
   window.TB.open(sub) — sub: 'feed' | 'send' | 'set'. Dùng ux435 (toast), ux438 (nút Lưu/Gửi), ask() của trang chính. */
(function () {
  'use strict';
  const CSS = `
.tb{max-width:640px;margin:0 auto}
.tb-seg{display:flex;gap:4px;padding:2px 0 8px;position:sticky;top:0;z-index:3}
.tb-seg button{flex:1;border:0;border-radius:12px;padding:6px 4px;background:var(--card);color:var(--muted);font:inherit;font-size:12px;font-weight:700;box-shadow:var(--shadow)}
.tb-seg button.on{background:var(--blue);color:#fff}
.tb .tb-c{background:var(--card);border-radius:16px;padding:9.5px 10.5px;margin-bottom:6.5px;box-shadow:var(--shadow);color:var(--ink)}
.tb h2{font-size:14.5px;margin:0 0 5.5px}
.tb .mu{color:var(--muted);font-size:12px}
.tb .hide{display:none!important}
.tb .n{position:relative}
.tb .n.new{box-shadow:inset 4px 0 0 var(--blue),var(--shadow)}
.tb .n h3{margin:0 0 2.5px;font-size:14px;font-weight:700}
.tb .n p{margin:0;color:var(--ink2);white-space:pre-wrap;word-break:break-word;font-size:12.5px}
.tb .n p.cut{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tb .n .t{margin-top:4px;font-size:12px;color:var(--muted);display:flex;gap:5.5px;align-items:center}
.tb .n .t a{color:var(--blue);font-weight:600;text-decoration:none}
.tb .chips{display:flex;flex-wrap:nowrap;gap:4px;overflow-x:auto;padding:2px 0 6.5px;scrollbar-width:none}
.tb .chips::-webkit-scrollbar{display:none}
.tb .chip{flex:none;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:20px;padding:4px 8px;font:inherit;font-size:12px}
.tb .chip.on{background:var(--blue);border-color:var(--blue);color:#fff}
.tb .b{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:7.5px 10.5px;background:var(--blue);color:#fff;font:inherit;font-weight:700;width:100%;cursor:pointer}
.tb .b.sec{background:var(--blue-soft);color:var(--blue)}
.tb .b.red{background:var(--red-soft);color:var(--red)}
.tb .b:disabled{opacity:.45}
.tb .row{display:flex;gap:5.5px;align-items:center}
.tb .row>*{flex:1}
.tb label.f{display:block;font-size:12px;color:var(--muted);margin:6.5px 0 2.5px}
.tb input[type=text],.tb input[type=password],.tb textarea,.tb select{width:100%;border:1px solid var(--line);border-radius:12px;padding:7.5px 8px;background:var(--card);color:var(--ink);font:inherit;font-size:14.5px}
.tb textarea{min-height:110px;resize:vertical}
.tb .banner{background:var(--amber-soft);border:1px solid #f3dc8a}
.tb .banner ol{margin:4px 0 0;padding-left:13.5px}
.tb .grid{display:grid;grid-template-columns:1fr 1fr;gap:5.5px}
.tb .tbl{width:100%;border-collapse:collapse;font-size:12.5px}
.tb .tbl td,.tb .tbl th{padding:5.5px 2.5px;border-bottom:1px solid var(--line);text-align:left}
.tb .tbl th{font-size:11px;color:var(--muted);font-weight:600}
.tb .tbl td.c,.tb .tbl th.c{text-align:center;width:52px}
.tb.only-acc #tbSet,.tb.only-acc #tbAdm{display:block!important}
.tb.only-acc #tbSend,.tb.only-acc #tbFeed,.tb.only-acc .tb-seg,.tb.only-acc #tbAdm>.tb-c:not(.acc-c),.tb.only-acc #tbSet>:not(#tbAdm){display:none!important}
.tb .ac{display:flex;gap:8px;align-items:center;min-height:36px;border-bottom:1px solid var(--line);font-size:13.5px}
.tb .ac:last-child{border-bottom:0}
.tb .ac>b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb .ac>b small{font-weight:600;font-size:12px;color:var(--muted);margin-left:6px}
.tb .ac .ql{font-style:normal;font-size:12px;font-weight:700;margin-left:6px;padding:2px 7px;border-radius:8px;background:#FEF1D6;color:#92600A}
.tb .ac>span{font-size:12.5px;color:var(--muted);white-space:nowrap}
.tb .ac .x{min-width:32px;min-height:32px}
.tb details.ms{border-top:1px solid var(--line);margin-top:6px;padding-top:8px}
.tb details.ms summary{cursor:pointer;font-size:13px;font-weight:700}
.tb .sw{appearance:none;-webkit-appearance:none;width:42px;height:25px;border-radius:13px;background:#cbd5e1;position:relative;transition:.2s;vertical-align:middle;margin:0;flex:none}
.tb .sw:checked{background:var(--blue)}
.tb .sw::after{content:"";position:absolute;top:3px;left:3px;width:19px;height:19px;border-radius:50%;background:#fff;transition:.2s}
.tb .sw:checked::after{left:20px}
.tb .sw:disabled{opacity:.35}
.tb .st{display:flex;gap:5.5px;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)}
.tb .st>div{min-width:0;white-space:normal}
.tb .st .mu,.tb .st b{white-space:normal;overflow-wrap:anywhere}
.tb .x{border:0;background:none;font-size:16px;color:var(--muted);padding:2.5px 4px;cursor:pointer}
.tb .empty{text-align:center;color:var(--muted);padding:27px 6.5px}
.tb .pill{display:inline-block;padding:2px 5.5px;border-radius:10px;font-size:12px;background:var(--green-soft);color:var(--green)}
.tb .pill.off{background:var(--line);color:var(--muted)}
.tb .center{text-align:center}
@media (prefers-reduced-motion:reduce){.tb .sw,.tb .sw::after{transition:none}}`;

  const HTML = `
<div class="tb-seg" id="tbSeg"><button data-s="send" class="on">📣 Gửi tin</button><button data-s="set">⚙️ Cài đặt</button><button data-s="feed">📜 Lịch sử</button></div>
<section id="tbFeed" class="hide">
  <div class="chips" id="tbChips"></div>
  <div id="tbList"></div>
  <button class="b sec hide" id="tbMore">Xem thêm</button>
</section>
<section id="tbSend">
  <div class="tb-c">
    <div class="row" style="margin-bottom:4px"><h2 style="margin:0">📣 Gửi thông báo</h2><select id="tbTpl" style="max-width:48%"><option value="">Mẫu tin…</option></select></div>
    <label class="f" for="tbTitle">Tiêu đề</label>
    <input type="text" id="tbTitle" maxlength="200" placeholder="VD: Họp đầu ca 8:00">
    <label class="f" for="tbBody">Nội dung</label>
    <textarea id="tbBody" maxlength="3000" placeholder="Nội dung thông báo…"></textarea>
    <div class="row" style="margin-top:8px"><button class="b sec" id="tbImg" type="button">🖼 Kèm ảnh</button><button class="b sec" id="tbTplSave" type="button">💾 Lưu làm mẫu</button></div>
    <img id="tbImgPv" alt="" class="hide" style="width:100%;max-height:180px;object-fit:cover;border-radius:12px;margin-top:8px">
    <label class="f">Gửi tới</label>
    <div class="chips" id="tbTo" style="flex-wrap:wrap"><button class="chip on" data-to="all">Tất cả</button><button class="chip" data-to="now">Đang trong ca</button><button class="chip" data-to="nv">Nhóm NV</button><button class="chip" data-to="pg">Nhóm PG</button><button class="chip" data-to="pick">Chọn người</button></div>
    <label class="f">Hoặc theo lịch làm ngày</label>
    <div class="chips" id="tbNgay" style="flex-wrap:wrap"><button class="chip on" data-d="0">Hôm nay</button><button class="chip" data-d="1">Ngày mai</button><label class="chip" style="position:relative;overflow:hidden"><span id="tbNgayT">Chọn ngày</span><input type="date" id="tbNgayI" aria-label="Chọn ngày" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px"></label></div>
    <div class="chips" id="tbToCa" style="flex-wrap:wrap;margin-top:6px"><button class="chip" data-to="lam">Có ca</button><button class="chip" data-to="sang">Ca sáng</button><button class="chip" data-to="toi">Ca tối</button><button class="chip" data-to="ca1">Ca 1</button><button class="chip" data-to="ca2">Ca 2</button><button class="chip" data-to="ca3">Ca 3</button><button class="chip" data-to="ca4">Ca 4</button><button class="chip" data-to="ca5">Ca 5</button><button class="chip" data-to="ca6">Ca 6</button></div>
    <div class="mu" id="tbToWho" style="font-size:12.5px;margin-top:6px"></div>
    <div id="tbPick" class="hide grid" style="margin-bottom:10px"></div>
    <div class="st" style="border:0;margin-top:6px"><div style="flex:1"><b>🚨 Tin khẩn</b><div class="mu">Hiện khung đỏ giữa màn hình, nhắc lại mỗi 15 phút đến khi NV hoàn tất (gửi cả LINE/Telegram nếu bật)</div></div><input type="checkbox" class="sw" id="tbUrg"></div>
    <div class="st" style="border:0"><div style="flex:1"><b>Cần xác nhận</b><div class="mu">Dùng cho tin quan trọng. Nhân viên phải bấm Đã nắm, chưa bấm thì app nhắc lại tối đa 3 lần trong ca</div></div><input type="checkbox" class="sw" id="tbXn"></div>
    <div class="st" style="border:0"><div style="flex:1"><b>⏰ Hẹn giờ gửi</b><div class="mu">Bỏ trống = gửi ngay</div></div><input type="datetime-local" id="tbAt" style="max-width:56%;border:1px solid var(--line);border-radius:12px;padding:8px;background:var(--card);color:var(--ink);font:inherit;font-size:16px"></div>
    <button class="b" id="tbGo" style="margin-top:8px">Gửi</button>
    <div id="tbSched" style="margin-top:8px"></div>
  </div>
</section>
<section id="tbSet" class="hide">
  <div id="tbAdm" class="hide">
    <div class="tb-c">
      <h2>🔀 Loại tin ai được nhận</h2>
      <p class="mu" style="margin:0 0 6px">NV = mọi nhân viên · ADMIN = máy của anh. Tin có 🔒 chỉ ADMIN nhận.</p>
      <table class="tbl"><thead><tr><th>Loại tin</th><th class="c">NV</th><th class="c">ADMIN</th></tr></thead><tbody id="tbKinds"></tbody></table>
      <button class="b" id="tbKindSave" style="margin-top:10px">Lưu</button>
    </div>
    <div class="tb-c acc-c">
      <h2>Mật khẩu chung · <span id="tbMsOn">Tắt</span></h2>
      <div class="mu" id="tbMsState" style="margin-top:6px"></div>
      <div class="row" style="margin:6px 0 8px"><input type="password" id="tbMsPw" placeholder="Mật khẩu chung" autocomplete="off"><button class="b sec" id="tbMsSave" style="flex:0 0 auto;width:auto">Lưu</button><button class="b red hide" id="tbMsOff" style="flex:0 0 auto;width:auto">Tắt</button></div>
    </div>
    <div class="tb-c">
      <h2>⏰ Nhắc việc tự động</h2>
      <p class="mu" id="tbAuState" style="margin:0 0 8px"></p>
      <div class="st"><div style="flex:1"><b>Tự động gửi</b><div class="mu">Báo trễ share, tổng kết, lời nhắc → thông báo đẩy (ADMIN + đích danh người bị nhắc)</div></div><input type="checkbox" class="sw" id="tbAuOn" aria-label="Tự động gửi"></div>
      <div class="st"><div style="flex:1"><b>Gửi cả LINE / Telegram</b><div class="mu">Để TẮT tới ngày tắt GAS cũ (tránh nhóm nhận 2 lần)</div></div><input type="checkbox" class="sw" id="tbAuExt" aria-label="Gửi cả LINE / Telegram"></div>
      <div id="tbAuList" class="mu" style="margin:8px 0;font-size:13.5px;line-height:1.55"></div>
      <button class="b sec" id="tbAuTest">🧪 Gửi thử về máy ADMIN (dữ liệu hôm nay)</button>
      <details style="margin-top:10px"><summary class="mu" style="cursor:pointer">🔑 Token LINE / Telegram</summary>
        <p class="mu" id="tbAuTok" style="margin:8px 0"></p>
        <label class="f" for="tbAuLine">LINE Channel access token</label>
        <input type="password" id="tbAuLine" placeholder="Để trống = giữ nguyên · gõ - để xoá" autocomplete="off">
        <label class="f" for="tbAuTg">Telegram Bot token</label>
        <input type="password" id="tbAuTg" placeholder="Để trống = giữ nguyên · gõ - để xoá" autocomplete="off">
        <label class="f" for="tbAuChat">Telegram Chat ID</label>
        <input type="text" id="tbAuChat" autocomplete="off">
        <button class="b sec" id="tbAuSaveTok" style="margin-top:10px">Lưu token</button>
      </details>
    </div>
    <div class="tb-c">
      <h2>🔗 Kết nối Google (ảnh Drive, đọc Sheet)</h2>
      <p class="mu" id="tbGState" style="margin:0 0 8px"></p>
      <label class="f" for="tbGId">Client ID</label>
      <input type="text" id="tbGId" placeholder="…apps.googleusercontent.com" autocomplete="off">
      <label class="f" for="tbGSecret">Client secret</label>
      <input type="password" id="tbGSecret" placeholder="GOCSPX-…" autocomplete="off">
      <div class="row" style="margin-top:10px"><button class="b sec" id="tbGSave">Lưu mã</button><button class="b" id="tbGGo">Kết nối Google</button></div>
    </div>
    <div class="tb-c"><h2>📲 Máy đã bật thông báo</h2><div id="tbDevs"></div></div>
  </div>
  <p class="center mu" id="tbVer"></p>
</section>`;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = { token: '', boot: null, me: null, kind: '', items: [], readId: 0, adm: null, sub: 'feed', ready: null };
  const toast = (m, t) => window.ux435 ? window.ux435(m, t) : alert(m);
  const confirmAsk = t => typeof window.ask === 'function' ? window.ask(t) : Promise.resolve(window.confirm(t));
  try { T.token = localStorage.getItem('tok') || ''; } catch (e) {}

  async function api(path, data) {
    const opt = { method: data === undefined ? 'GET' : 'POST', headers: {} };
    if (T.token) opt.headers.Authorization = 'Bearer ' + T.token;
    if (data !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(data); }
    let r;
    try { r = await fetch(path, opt); } catch (e) { throw new Error('Không có mạng, thử lại sau.'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && T.token) { logoutLocal(); throw new Error(j.error || 'Hết phiên'); }
    if (!r.ok) throw new Error(j.error || ('Lỗi ' + r.status));
    return j;
  }
  /** Nút thường: khoá trong lúc chạy. */
  async function busy(btn, fn) {
    if (btn.disabled) return; btn.disabled = true;
    try { await fn(); } catch (e) { toast(e.message, 'err'); } finally { btn.disabled = false; }
  }
  /** Nút Lưu/Gửi: hiệu ứng co → xoay → ✓. */
  async function save(btn, fn) {
    try { await (window.ux438 ? window.ux438(btn, fn) : fn()); } catch (e) { toast(e.message, 'err'); }
  }
  function ago(ms) {
    const d = new Date(ms), n = new Date(), s = (n - d) / 1000;
    const hm = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
    if (s < 60) return 'vừa xong';
    if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    const dd = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
    const td = n.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
    return dd === td ? hm : hm + ' · ' + dd;
  }
  function logoutLocal() { T.token = ''; ['tok', 'me58', 'dd_me', 'chB'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); location.replace('/'); }

  /* ---------- dựng tab ---------- */
  function mount() {
    const host = $('tab-bell');
    if (!host || host.dataset.ok) return !!host;
    host.dataset.ok = '1';
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    host.className = 'tb'; host.innerHTML = HTML;
    bind();
    return true;
  }
  async function ensureMe() {
    if (T.ready) return T.ready;
    T.ready = (async () => {
      if (!T.boot) T.boot = await api('/api/boot');
      T.me = await api('/api/me');
      await initPush();
    })();
    try { await T.ready; } catch (e) { T.ready = null; throw e; }
  }
  async function start() {
    await ensureMe();
    const adm = T.me.level >= 2;
    $('tbAdm').classList.toggle('hide', !adm);
    $('tbVer').textContent = '1896 Công việc · v' + T.boot.version;
    renderChips();
  }
  async function open(sub) {
    if (!mount()) return;
    try { await start(); } catch (e) { toast(e.message, 'err'); return; }
    show(sub || T.sub || 'send');
  }
  function show(id) {
    if (!['feed', 'send', 'set'].includes(id)) id = 'send';
    T.sub = id;
    ['feed', 'send', 'set'].forEach(k => $('tb' + k[0].toUpperCase() + k.slice(1)).classList.toggle('hide', k !== id));
    $('tbSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === id));
    if (id === 'set' && T.me.level >= 2) loadAdmin();
    if (id === 'send') renderPick();
    if (id === 'feed') loadFeed(true);
  }

  /* ---------- danh sách ---------- */
  function renderChips() {
    const K = T.me.kinds, keys = ['', ...Object.keys(K).filter(k => k !== 'test')];
    $('tbChips').innerHTML = keys.map(k => `<button class="chip${k === T.kind ? ' on' : ''}" data-k="${k}">${k ? K[k].icon + ' ' + esc(K[k].name) : 'Tất cả'}</button>`).join('');
  }
  async function loadFeed(reset) {
    const before = reset ? '' : (T.items.length ? T.items[T.items.length - 1].id : '');
    let r;
    try { r = await api('/api/notifs?before=' + before + (T.kind ? '&kind=' + T.kind : '')); } catch (e) { toast(e.message, 'err'); return; }
    T.items = reset ? r.items : T.items.concat(r.items);
    if (reset) T.readId = r.readId;
    if (!$('tbList')) return;   // đang xem từ chuông đầu trang (tab chưa dựng)
    renderFeed();
    $('tbMore').classList.toggle('hide', r.items.length < 30);
  }
  function renderFeed() {
    const K = T.me.kinds;
    $('tbList').innerHTML = T.items.length ? T.items.map(n => {
      const long = (n.body || '').length > 160 || (n.body || '').split('\n').length > 3;
      return `<div class="tb-c n${n.id > T.readId ? ' new' : ''}" data-id="${n.id}">
        <h3>${(K[n.kind] || {}).icon || '🔔'} ${esc(n.title)}</h3>
        ${n.body ? `<p class="${long ? 'cut' : ''}">${esc(n.body)}</p>` : ''}
        <div class="t"><span>${ago(n.at)}</span>${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">Mở ›</a>` : ''}
        ${T.me.level >= 2 ? '<button class="x" data-del="1" style="margin-left:auto;font-size:14px" aria-label="Xoá">🗑</button>' : ''}</div></div>`;
    }).join('') : '<div class="empty">Chưa có thông báo nào.</div>';
  }

  /* ---------- thông báo đẩy ---------- */
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let SUB = null;
  async function initPush() {
    if (!('serviceWorker' in navigator)) return;
    const ready = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 3000))]);
    if (ready && ready.pushManager) SUB = await ready.pushManager.getSubscription().catch(() => null);
  }
  function pushState() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return isIOS && !standalone ? 'install' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    if (SUB && T.me && T.me.endpoints.includes(SUB.endpoint)) return 'on';
    return 'default';
  }
  function pushBanner() {
    const st = pushState();
    return {
      install: `<div class="tb-c banner"><b>📲 Để nhận thông báo trên iPhone</b><ol>
        <li>Mở trang này bằng <b>Safari</b></li><li>Bấm nút <b>Chia sẻ</b> ⬆️ ở dưới</li>
        <li>Chọn <b>Thêm vào MH chính</b> → Thêm</li><li>Mở app <b>58250 • ĐMX</b> từ màn hình chính, bấm <b>Bật thông báo</b></li></ol></div>`,
      unsupported: `<div class="tb-c banner">Máy/trình duyệt này không hỗ trợ thông báo đẩy. iPhone cần iOS 16.4 trở lên.</div>`,
      denied: `<div class="tb-c banner">🔕 Thông báo đang bị chặn. Vào <b>Cài đặt › Thông báo › 58250 • ĐMX</b> bật <b>Cho phép</b>, rồi mở lại app.</div>`,
      default: `<div class="tb-c banner"><b>🔔 Chưa bật thông báo trên máy này</b><p class="mu" style="margin:4px 0 10px">Bật để nhận tin ngay cả khi đã tắt app.</p><button class="b" id="tbPushGo">Bật thông báo</button></div>`,
      on: ''
    }[st];
  }
  function renderPush() { if (P.kind === 'menu') drawMenu(); else if (P.kind === 'bell') drawBell(); }
  function u8(b64) { const s = b64.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
  /** Đăng ký máy này nhận tin (đã được cho phép). */
  async function dangKy() {
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('App chưa tải xong, thử lại sau vài giây.')), 15000))]);
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      const k = sub.options && sub.options.applicationServerKey;
      const same = k && btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === T.boot.vapid;
      if (!same) { await sub.unsubscribe(); sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(T.boot.vapid) });
    await api('/api/subscribe', sub.toJSON());
    SUB = sub; if (!T.me.endpoints.includes(sub.endpoint)) T.me.endpoints.push(sub.endpoint);
    try { localStorage.removeItem('tbTat'); } catch (e) {}
  }
  async function enablePush(btn) {
    await busy(btn, async () => {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { renderPush(); throw new Error('Chưa cho phép thông báo.'); }
      await dangKy();
      renderPush(); toast('Đã bật thông báo');
    });
  }

  /* ---------- 4.70.0: app đã cài mà chưa bật thông báo → hộp yêu cầu bật, hiện lại mỗi lần mở app ----------
     iPhone chỉ cho hỏi quyền khi người dùng tự bấm nút, nên phải có hộp này trước hộp "Cho phép" của máy. */
  const YC = { el: null, hoan: 0, ban: false, st: '' };
  const HOAN = 30 * 60000;   // "Để sau": quay lại app sau 30 phút thì hỏi lại (mở app mới thì hỏi ngay)
  const dtDaCai = () => standalone && (isIOS || /Android/.test(navigator.userAgent));
  const xemMau = () => !!(window.HD5 && HD5._t && HD5._t.M.on);
  async function yeuCau() {
    if (!T.token || !dtDaCai() || YC.ban || xemMau()) return;
    YC.ban = true;
    try {
      await ensureMe();
      if (pushState() === 'default' && Notification.permission === 'granted') {   // máy đã cho phép nhưng mất đăng ký: tự nối lại, trừ khi vừa tự tắt trong app
        let tat = null; try { tat = localStorage.getItem('tbTat'); } catch (e) {}
        if (!tat) await dangKy().catch(() => {});
      }
      const st = pushState();
      if (st === 'on' || st === 'unsupported') { if (YC.el) { ycDong(); if (st === 'on') toast('Đã bật thông báo'); } return; }
      if (YC.el ? YC.st !== st : Date.now() > YC.hoan) ycVe(st);
    } catch (e) {} finally { YC.ban = false; }   // mất mạng: thôi, lần sau hỏi
  }
  function ycDong() { if (YC.el) YC.el.remove(); YC.el = null; }
  function ycVe(st, loi) {
    ycDong(); YC.st = st;
    const chan = st === 'denied', w = YC.el = document.createElement('div'); w.id = 'yc58';
    w.innerHTML = `<style data-keep>
body:has(>.urg) #yc58,body:has(#pw58) #yc58{display:none}
#yc58{position:fixed;inset:0;z-index:9997;background:rgba(10,26,58,.62);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;font-family:"Be Vietnam Pro",system-ui,sans-serif}
#yc58 .yb{width:100%;max-width:360px;margin:auto;background:#fff;border-radius:22px;padding:24px 20px 18px;color:#0B1324;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35)}
#yc58 .yi{width:68px;height:68px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:#0B1B3F;color:#F5C330}
#yc58 .yi svg{width:36px;height:36px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#yc58 h3{margin:0 0 6px;font-size:20px;line-height:1.3;font-weight:800}
#yc58 p{margin:0;color:#52607A;font-size:15px;line-height:1.5}
#yc58 ol{margin:12px 0 0;padding:12px 14px 12px 34px;text-align:left;background:#F1F4F9;border-radius:14px;font-size:15px;line-height:1.5}
#yc58 li+li{margin-top:6px}
#yc58 .ye{color:#C81E2B;font-size:14px;margin-top:10px}
#yc58 button{display:block;width:100%;min-height:50px;border:0;border-radius:14px;font:inherit;font-size:16px;font-weight:700;margin-top:18px;background:#0B1B3F;color:#fff}
#yc58 button:disabled{opacity:.55}
#yc58 button.sau{min-height:44px;margin-top:6px;background:none;color:#52607A;font-size:15px}
html[data-theme=dark] #yc58 .yb{background:#15171C;color:#F5F6FA;box-shadow:0 0 0 1px #262A33}html[data-theme=dark] #yc58 p,html[data-theme=dark] #yc58 button.sau{color:#A9B0BD}html[data-theme=dark] #yc58 ol{background:#0B0C10}html[data-theme=dark] #yc58 .ye{color:#FF8A93}html[data-theme=dark] #yc58 button.ok{background:#F5C330;color:#111}
</style><div class="yb" role="dialog" aria-modal="true" aria-labelledby="ycT"><div class="yi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/></svg></div>
<h3 id="ycT">${chan ? 'Thông báo đang bị tắt' : 'Bật thông báo để nhận việc'}</h3>
${chan ? `<p>Bật lại trong cài đặt của điện thoại:</p><ol>${isIOS ? '<li>Mở <b>Cài đặt</b> của iPhone, chọn <b>Thông báo</b></li><li>Chọn <b>58250 • ĐMX</b></li><li>Bật <b>Cho phép thông báo</b>, rồi quay lại app</li>' : '<li>Nhấn giữ biểu tượng app, chọn <b>Thông tin ứng dụng</b></li><li>Chọn <b>Thông báo</b> rồi bật lên</li><li>Quay lại app</li>'}</ol>`
    : '<p>App báo việc được giao, việc sắp tới hạn và lịch làm, kể cả khi đã tắt màn hình. Bấm nút dưới rồi chọn <b>Cho phép</b>.</p>'}
${loi ? '<p class="ye" role="alert"></p>' : ''}<button type="button" class="ok">${chan ? 'Đã bật, kiểm tra lại' : loi ? 'Thử lại' : 'Bật thông báo'}</button>${chan || loi ? '<button type="button" class="sau">Để sau</button>' : ''}</div>`;
    if (loi) w.querySelector('.ye').textContent = loi;
    w.querySelector('.ok').onclick = async e => {
      const b = e.currentTarget;
      if (chan) { if (Notification.permission === 'denied') return ycVe('denied', 'Máy vẫn đang tắt thông báo của app. Nếu vừa bật xong, vuốt tắt hẳn app rồi mở lại.'); }
      b.disabled = true; YC.ban = true;
      try {
        const q = await Notification.requestPermission();   // phải gọi ngay trong lần bấm
        if (q === 'denied') return ycVe('denied');
        if (q !== 'granted') return ycVe('default', 'Bạn chưa chọn Cho phép.');
        await dangKy(); ycDong(); renderPush(); toast('Đã bật thông báo');
      } catch (x) { ycVe('default', 'Chưa bật được: ' + (x.message || 'lỗi máy')); } finally { YC.ban = false; }
    };
    const sau = w.querySelector('.sau'); if (sau) sau.onclick = () => { YC.hoan = Date.now() + HOAN; ycDong(); };
    document.body.appendChild(w); w.querySelector('.ok').focus({ preventScroll: true });
  }

  /* ---------- ADMIN ---------- */
  let SEND_TO = 'all';
  async function renderPick() {
    if (SEND_TO !== 'pick') return;
    if (!T.adm) await loadAdmin(true);
    if (!T.adm) return;
    $('tbPick').innerHTML = T.adm.accounts.map(s => `<label class="tb-c" style="margin:0;padding:10px;display:flex;gap:8px;align-items:center"><input type="checkbox" value="${esc(s.name)}"> ${esc(s.name)}</label>`).join('');
  }
  async function loadAdmin(quiet) {
    try { T.adm = await api('/api/admin'); } catch (e) { if (!quiet) toast(e.message, 'err'); return; }
    const { kinds: K, cfg } = T.adm;
    $('tbKinds').innerHTML = Object.keys(K).filter(k => k !== 'test').map(k => `<tr><td>${K[k].icon} ${esc(K[k].name)}${K[k].admin ? ' 🔒' : ''}</td>
      <td class="c"><input type="checkbox" class="sw" data-r="staff" data-k="${k}" aria-label="NV nhận ${esc(K[k].name)}" ${cfg.staff[k] ? 'checked' : ''} ${K[k].admin ? 'disabled' : ''}></td>
      <td class="c"><input type="checkbox" class="sw" data-r="admin" data-k="${k}" aria-label="ADMIN nhận ${esc(K[k].name)}" ${cfg.admin[k] ? 'checked' : ''}></td></tr>`).join('');
    renderGoogle(); loadAuto();
    $('tbMsOff').classList.toggle('hide', !T.adm.master);
    $('tbMsOn').textContent = T.adm.master ? 'Đang bật' : 'Tắt';
    $('tbMsState').innerHTML = T.adm.master ? '🟢 <b>Đang bật</b> · vào được mọi tài khoản NV. Tắt khi test xong.' : 'Đang tắt. Nhập để bật: vào được MỌI tài khoản NV (kể cả đã đổi mật khẩu).';
    const devs = T.adm.devices;
    $('tbDevs').innerHTML = devs.length ? devs.map(d => `<div class="st"><div style="flex:1"><b>${d.role === 'admin' ? '🔐 ADMIN' : esc(d.name || '?')}</b>
      <div class="mu">${esc(devName(d.ua))} · bật ${ago(d.created)}${d.last_ok ? ' · nhận gần nhất ' + ago(d.last_ok) : ''}${d.fails ? ' · ⚠️ lỗi ' + d.fails : ''}</div></div>
      <button class="x" data-dev="${d.id}" aria-label="Gỡ máy">✕</button></div>`).join('') : '<p class="mu">Chưa có máy nào.</p>';
  }
  function devName(ua) { ua = ua || ''; return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Máy khác'; }
  async function loadAuto() {
    try { renderAuto((await api('/api/admin/auto')).auto); } catch (e) { $('tbAuState').textContent = '⚠️ ' + e.message; }
  }
  function renderAuto(a) {
    const DAYS = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    $('tbAuOn').checked = a.on; $('tbAuExt').checked = a.ext;
    $('tbAuState').innerHTML = (a.lastRun ? 'Kiểm tra gần nhất: ' + esc(a.lastRun) : 'Chưa chạy lần nào') +
      (a.sentToday.length ? ' · Hôm nay đã gửi: ' + a.sentToday.length + ' tin' : '') +
      (a.extErr ? '<br>⚠️ ' + esc(a.extErr) : a.extOk ? '<br>✅ LINE/Telegram gần nhất: ' + esc(a.extOk) : '');
    $('tbAuList').innerHTML = '<b>Hạn chót:</b> ' + a.times.map(t => esc(t.label) + ' ' + esc(t.deadline)).join(' · ') +
      '<br><b>Lời nhắc (' + a.reminders.length + '):</b>' + (a.reminders.length ? a.reminders.map(r => '<br>' + (r.on ? '🟢' : '⚪') + ' ' + esc(r.time) + ' ' +
        r.days.map(d => DAYS[d]).join(',') + ' — ' + esc(r.text)).join('') : ' chưa có') +
      '<br><span style="font-size:12.5px">Mẫu tin, giờ hạn, lời nhắc lấy từ cài đặt GAS cũ (sửa ở ADMIN 2 khi chuyển xong).</span>';
    $('tbAuTok').innerHTML = 'LINE: ' + (a.line.hasToken ? '✅ ' + esc(a.line.hint) : '⚠️ chưa có token') + (a.line.toA || a.line.toB ? ' · đã chọn room' : ' · chưa chọn room') +
      '<br>Telegram: ' + (a.tg.hasToken ? '✅ ' + esc(a.tg.hint) : '⚠️ chưa có token') + (a.tg.chat ? ' · chat ' + esc(a.tg.chat) : '');
    $('tbAuChat').value = a.tg.chat || '';
  }
  function renderGoogle() {
    const g = T.adm.google;
    $('tbGState').innerHTML = g.connected ? '✅ Đã kết nối' + (g.email ? ' (' + esc(g.email) + ')' : '') : g.hasClient ? '⚠️ Đã lưu mã (' + esc(g.clientHint) + '), chưa kết nối.' : '⚠️ Chưa nhập mã Google.';
    $('tbGGo').textContent = g.connected ? 'Kết nối lại' : 'Kết nối Google';
  }

  /* ---------- sự kiện ---------- */
  function bind() {
    $('tbSeg').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.s); };
    $('tbChips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; T.kind = b.dataset.k; renderChips(); loadFeed(true); };
    $('tbList').onclick = async e => {
      const c = e.target.closest('.n'); if (!c) return;
      if (e.target.dataset.del) {
        if (!(await confirmAsk('Xoá thông báo này khỏi lịch sử của mọi người?'))) return;
        try { await api('/api/admin/notif/del', { id: +c.dataset.id }); T.items = T.items.filter(n => n.id !== +c.dataset.id); renderFeed(); } catch (er) { toast(er.message, 'err'); }
        return;
      }
      const p = c.querySelector('p'); if (p) p.classList.toggle('cut');
    };
    $('tbMore').onclick = () => busy($('tbMore'), () => loadFeed(false));
    $('tbMsSave').onclick = () => save($('tbMsSave'), async () => { await api('/api/admin/master', { pw: $('tbMsPw').value }); $('tbMsPw').value = ''; toast('Đã bật mật khẩu chung'); loadAdmin(true); });
    $('tbMsOff').onclick = async () => { if (!(await confirmAsk('Tắt mật khẩu chung?'))) return; try { await api('/api/admin/master', { off: true }); toast('Đã tắt mật khẩu chung'); loadAdmin(true); } catch (e) { toast(e.message, 'err'); } };
    let NG = null, NGAY = '';   // NGAY: ngày lấy lịch cho nhóm theo ca, trống = hôm nay
    const theoCa = g => typeof g === 'string' && /^(lam|sang|toi|ca\d)$/.test(g);
    const vnNay = n => new Date(Date.now() + (7 + n * 24) * 3600000).toISOString().slice(0, 10);
    const tenNgay = () => { const d = NGAY || vnNay(0); return d === vnNay(0) ? 'hôm nay' : d === vnNay(1) ? 'ngày mai' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00Z').getUTCDay()] + ' ' + d.slice(8) + '/' + d.slice(5, 7); };
    const chonNhom = g => { SEND_TO = g; document.querySelectorAll('#tbTo .chip, #tbToCa .chip').forEach(c => c.classList.toggle('on', c.dataset.to === g)); $('tbPick').classList.toggle('hide', g !== 'pick'); };
    const chonNgay = d => {
      NGAY = d === vnNay(0) ? '' : d; const k = !NGAY ? '0' : NGAY === vnNay(1) ? '1' : '';
      $('tbNgay').querySelectorAll('.chip').forEach(c => c.classList.toggle('on', (c.dataset.d || '') === k));
      $('tbNgayT').textContent = k ? 'Chọn ngày' : tenNgay();
      if (!theoCa(SEND_TO)) chonNhom('lam');
      NG = null; whoLine(); loadNG();
    };
    const whoLine = () => {
      const g = NG && NG.groups[SEND_TO];
      $('tbToWho').textContent = SEND_TO === 'pick' ? '' : !g ? '' : g.length ? g.length + ' người' + (theoCa(SEND_TO) ? ' ' + tenNgay() : '') + ': ' + g.join(', ') : theoCa(SEND_TO) && !NG.hasLich ? 'Chưa có lịch làm ' + tenNgay() + ', chưa biết ai có ca.' : 'Không có ai trong nhóm này (chỉ ADMIN nhận).';
    };
    const loadNG = async () => {
      const d = NGAY; let r; try { r = await api('/api/ngroups' + (d ? '?d=' + d : '')); } catch (e) { return; }
      if (d !== NGAY) return;   // vừa đổi sang ngày khác
      NG = r;
      document.querySelectorAll('#tbTo .chip, #tbToCa .chip').forEach(c => { const g = NG.groups[c.dataset.to]; if (g) c.dataset.n = g.length; c.textContent = c.textContent.replace(/ · \d+$/, '') + (g ? ' · ' + g.length : ''); });
      whoLine();
    };
    loadNG();
    const pickTo = e => {
      const b = e.target.closest('.chip'); if (!b) return; chonNhom(b.dataset.to); renderPick(); whoLine(); loadNG();
    };
    $('tbTo').onclick = pickTo; $('tbToCa').onclick = pickTo;
    $('tbNgay').onclick = e => { const b = e.target.closest('[data-d]'); if (b) chonNgay(vnNay(+b.dataset.d)); };
    $('tbNgayI').onclick = e => { e.target.min = vnNay(0); try { e.target.showPicker(); } catch (x) {} };
    $('tbNgayI').onchange = e => { if (e.target.value) chonNgay(e.target.value); };
    let TB_IMG = '', TPL = [];
    const loadTpl = async () => { try { TPL = (await api('/api/tpl')).items; $('tbTpl').innerHTML = '<option value="">Mẫu tin…</option>' + TPL.map((t, i) => `<option value="${i}">${esc(t.title || t.body.slice(0, 30))}</option>`).join(''); } catch (e) {} };
    const loadSched = async () => {
      try {
        const r = await api('/api/sched');
        $('tbSched').innerHTML = r.items.length ? '<div class="mu" style="margin:6px 0 4px">⏰ Tin đã hẹn giờ</div>' + r.items.map(x => `<div class="st"><div style="flex:1"><b>${esc(x.title || 'Thông báo')}</b><div class="mu">${new Date(x.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}${x.urgent ? ' · 🚨 khẩn' : ''}</div></div><button class="x" data-sch="${x.id}" aria-label="Huỷ hẹn">✕</button></div>`).join('') : '';
      } catch (e) {}
    };
    loadTpl(); loadSched();
    $('tbTpl').onchange = e => { const t = TPL[+e.target.value]; if (!t) return; $('tbTitle').value = t.title; $('tbBody').value = t.body; e.target.value = ''; };
    $('tbTplSave').onclick = () => save($('tbTplSave'), async () => {
      const t = { title: $('tbTitle').value.trim(), body: $('tbBody').value.trim() };
      if (!t.title && !t.body) throw new Error('Nhập tiêu đề hoặc nội dung trước.');
      TPL = (await api('/api/tpl', { items: TPL.concat([t]) })).items; await loadTpl(); toast('Đã lưu mẫu tin');
    });
    $('tbImg').onclick = () => {
      if (TB_IMG) { TB_IMG = ''; $('tbImgPv').classList.add('hide'); $('tbImg').textContent = '🖼 Kèm ảnh'; return; }
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
      i.onchange = async () => { if (!i.files[0]) return; TB_IMG = await window.compress(i.files[0], 1400, 0.8); $('tbImgPv').src = TB_IMG; $('tbImgPv').classList.remove('hide'); $('tbImg').textContent = '✕ Bỏ ảnh'; };
      i.click();
    };
    $('tbSched').onclick = async e => { const id = e.target.dataset.sch; if (!id) return; try { await api('/api/sched/del', { id: +id }); loadSched(); } catch (er) { toast(er.message, 'err'); } };
    $('tbXn').onchange = e => { if (e.target.checked && $('tbUrg').checked) { $('tbUrg').checked = false; $('tbUrg').onchange({ target: $('tbUrg') }); } };
    $('tbUrg').onchange = e => { if (e.target.checked) $('tbXn').checked = false; $('tbGo').style.background = e.target.checked ? 'var(--red)' : ''; $('tbGo').textContent = e.target.checked ? '🚨 Gửi tin khẩn' : 'Gửi'; };
    $('tbGo').onclick = async () => {
      const title = $('tbTitle').value.trim(), body = $('tbBody').value.trim(), urgent = $('tbUrg').checked;
      let to = SEND_TO;
      if (to === 'pick') { to = [...$('tbPick').querySelectorAll('input:checked')].map(i => i.value); if (!to.length) return toast('Chọn ít nhất 1 nhân viên.', 'err'); }
      const day = theoCa(to) ? NGAY || vnNay(0) : '';
      if (day && NG && !NG.hasLich) return toast('Chưa có lịch làm ' + tenNgay() + '.', 'err');
      const at = $('tbAt').value ? new Date($('tbAt').value).getTime() : 0;
      const WHO = { all: 'tất cả', now: 'người đang trong ca', lam: 'người có ca ' + tenNgay(), sang: 'ca sáng ' + tenNgay(), toi: 'ca tối ' + tenNgay(), nv: 'nhóm NV', pg: 'nhóm PG' };
      const who = Array.isArray(to) ? to.length + ' người' : WHO[to] || ('Ca ' + to.slice(2) + ' ' + tenNgay());
      if (!(await confirmAsk((urgent ? '🚨 Gửi TIN KHẨN' : 'Gửi thông báo') + ' tới ' + who + (at ? ' lúc ' + $('tbAt').value.replace('T', ' ') : '') + '?'))) return;
      save($('tbGo'), async () => {
        const r = await api('/api/nsend', { title, body, to, day, urgent, xn: $('tbXn').checked ? 1 : 0, img: TB_IMG, at });
        $('tbTitle').value = $('tbBody').value = ''; $('tbAt').value = ''; TB_IMG = ''; $('tbImgPv').classList.add('hide'); $('tbImg').textContent = '🖼 Kèm ảnh';
        $('tbXn').checked = false; if ($('tbUrg').checked) { $('tbUrg').checked = false; $('tbUrg').onchange({ target: $('tbUrg') }); }
        if (r.scheduled) { toast('Đã hẹn giờ gửi'); loadSched(); } else toast('Đã gửi tới ' + r.sent + ' máy' + (r.failed ? ' · ' + r.failed + ' máy lỗi' : ''));
      });
    };
    $('tbDevs').onclick = async e => {
      const id = e.target.dataset.dev; if (!id) return;
      if (!(await confirmAsk('Gỡ máy này? Máy sẽ không nhận thông báo nữa.'))) return;
      try { await api('/api/admin/device/del', { id: +id }); loadAdmin(); } catch (er) { toast(er.message, 'err'); }
    };
    $('tbKindSave').onclick = () => save($('tbKindSave'), async () => {
      const o = { staff: {}, admin: {} };
      $('tbKinds').querySelectorAll('input').forEach(i => { o[i.dataset.r][i.dataset.k] = i.checked; });
      await api('/api/admin/kinds', o); toast('Đã lưu');
    });
    $('tbAuOn').onchange = async () => { try { renderAuto((await api('/api/admin/auto', { on: $('tbAuOn').checked })).auto); toast('Đã lưu'); } catch (e) { toast(e.message, 'err'); loadAuto(); } };
    $('tbAuExt').onchange = async () => {
      if ($('tbAuExt').checked && !(await confirmAsk('Bật gửi LINE / Telegram?\nChỉ bật khi đã tắt GAS 58250 cũ, nếu không nhóm sẽ nhận 2 lần.'))) { $('tbAuExt').checked = false; return; }
      try { renderAuto((await api('/api/admin/auto', { ext: $('tbAuExt').checked })).auto); toast('Đã lưu'); } catch (e) { toast(e.message, 'err'); loadAuto(); }
    };
    $('tbAuSaveTok').onclick = () => save($('tbAuSaveTok'), async () => {
      const r = await api('/api/admin/auto', { lineToken: $('tbAuLine').value, tgToken: $('tbAuTg').value, tgChat: $('tbAuChat').value });
      $('tbAuLine').value = $('tbAuTg').value = ''; renderAuto(r.auto); toast('Đã lưu token');
    });
    $('tbAuTest').onclick = () => save($('tbAuTest'), async () => {
      const r = await api('/api/admin/auto/test', {});
      toast(r.sent ? 'Đã gửi thử ' + r.sent + ' tin về máy ADMIN' : 'Hôm nay chưa tới mốc nào (hạn chót / lời nhắc) để gửi');
      loadFeed(true);
    });
    $('tbGSave').onclick = () => save($('tbGSave'), async () => {
      const r = await api('/api/admin/google', { clientId: $('tbGId').value, clientSecret: $('tbGSecret').value });
      $('tbGId').value = $('tbGSecret').value = ''; T.adm.google = r.google; renderGoogle(); toast('Đã lưu, bấm Kết nối Google');
    });
    $('tbGGo').onclick = () => busy($('tbGGo'), async () => { const r = await api('/api/admin/google/start', {}); location.href = r.url; });
  }

  /* ================= chuông + menu tài khoản trên đầu trang ================= */
  const PCSS = `
.tbp-bg{position:fixed;inset:0;z-index:60;background:rgba(10,20,40,.18)}
.tbp{position:fixed;z-index:61;left:8px;right:8px;max-width:380px;max-height:72vh;overflow:auto;background:var(--card);color:var(--ink);border-radius:18px;
  box-shadow:0 18px 44px -12px rgba(0,0,0,.45),0 0 0 1px var(--line);padding:6px;font-size:13px;transform-origin:top;animation:tbpIn .22s cubic-bezier(.2,.8,.2,1)}
.tbp.r{left:auto;transform-origin:top right}.tbp.l{right:auto;transform-origin:top left}
@keyframes tbpIn{from{opacity:0;transform:translateY(-6px) scale(.97)}}
.tbp .hd{display:flex;align-items:center;gap:8px;padding:6px 8px 8px}
.tbp .hd b{flex:1;font-size:14.5px}
.tbp .lk{border:0;background:none;color:var(--blue);font:inherit;font-weight:700;font-size:12px;cursor:pointer;padding:4px}
.tbp .bi{display:block;width:100%;text-align:left;border:0;background:var(--bg,rgba(0,0,0,.03));color:inherit;font:inherit;border-radius:12px;padding:8px 10px;margin:0 0 4px;cursor:pointer;transition:opacity .25s,transform .25s}
.tbp .bi.go{opacity:0;transform:translateX(30px)}
.tbp .bi h4{margin:0 0 2px;font-size:13.5px}
.tbp .bi p{margin:0;color:var(--ink2);font-size:12.5px;white-space:pre-wrap;word-break:break-word;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.tbp .bi small{display:flex;gap:8px;margin-top:3px;color:var(--muted);font-size:12px}
.tbp .bi small a{color:var(--blue);font-weight:700;text-decoration:none}
.tbp .bi.old{cursor:default;opacity:.75}
.tbp .em{text-align:center;color:var(--muted);padding:20px 8px}
.tbp .ban{background:var(--amber-soft);border-radius:12px;padding:8px 10px;margin:0 0 6px}
.tbp .ban ol{margin:4px 0 0;padding-left:16px}.tbp .ban .b{margin-top:6px}
.tbp .b{display:flex;align-items:center;justify-content:center;width:100%;border:0;border-radius:12px;padding:8px;background:var(--blue);color:#fff;font:inherit;font-weight:700;cursor:pointer}
.tbp .mi{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;color:inherit;font:inherit;font-weight:600;text-align:left;padding:10px;border-radius:12px;cursor:pointer}
.tbp .mi:active,.tbp .mi:hover{background:rgba(127,127,127,.1)}
.tbp .mi i{font-style:normal;width:22px;text-align:center}
.tbp .mi span{flex:1}
.tbp .mi em{font-style:normal;font-size:12px;font-weight:700;padding:2px 7px;border-radius:10px;background:var(--line);color:var(--muted)}
.tbp .mi em.on{background:var(--green-soft);color:var(--green)}
.tbp .mi.red{color:var(--red)}
.tbp .sep{height:1px;background:var(--line);margin:4px 6px}
.tbp .me{display:flex;align-items:center;gap:10px;padding:8px 10px 10px}
.tbp .me img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.tbp .me b{display:block;font-size:15px}.tbp .me small{color:var(--muted)}
.tbp .pw{padding:2px 10px 8px}
.tbp .pw input{width:100%;border:1px solid var(--line);border-radius:12px;padding:8px;background:var(--card);color:var(--ink);font:inherit;font-size:15px;margin-bottom:6px}
.tbp .ver{text-align:center;color:var(--muted);font-size:12px;padding:4px 0 2px}`;
  const P = { kind: '', el: null, bg: null, items: [], hist: false, pw: false };
  function popOpen(kind, anchor) {
    if (P.kind === kind) return popClose();
    popClose();
    if (kind === 'menu' && window.APP3) {   // bản 3.1: menu tài khoản là bảng trượt
      P.kind = kind; P.hist = false; P.pw = false; P.bg = null;
      const sh = APP3.sheet({ title: 'Tài khoản', full: false, html: '', onClose: () => { if (P.sh === sh) { P.sh = null; P.kind = ''; P.el = null; } } });
      P.sh = sh; P.el = sh.body; return;
    }
    if (!document.getElementById('tbpCss')) { const st = document.createElement('style'); st.id = 'tbpCss'; st.textContent = PCSS; document.head.appendChild(st); }
    P.kind = kind; P.hist = false; P.pw = false;
    P.bg = document.createElement('div'); P.bg.className = 'tbp-bg'; P.bg.onclick = popClose;
    P.el = document.createElement('div'); P.el.className = 'tbp ' + (kind === 'bell' ? 'r' : 'l'); P.el.setAttribute('role', 'dialog');
    const hd = document.querySelector('header.top'), y = hd ? hd.getBoundingClientRect().bottom : 60;
    P.el.style.top = (y + 6) + 'px';
    document.body.append(P.bg, P.el);
    if (anchor) anchor.setAttribute('aria-expanded', 'true');
  }
  function popClose() {
    if (P.sh) { const sh = P.sh; P.sh = null; sh.close(); }
    else if (P.el) { P.el.remove(); if (P.bg) P.bg.remove(); }
    document.querySelectorAll('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    P.kind = ''; P.el = P.bg = null;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && P.kind) popClose(); });

  /* ----- chuông: tin chưa xem, bấm vào tin → tin mất ----- */
  async function bell(btn) {
    popOpen('bell', btn); if (!P.el) return;
    P.el.innerHTML = '<div class="em">Đang tải…</div>';
    try { await ensureMe(); P.items = (await api('/api/unread')).items; } catch (e) { P.el.innerHTML = '<div class="em">⚠️ ' + esc(e.message) + '</div>'; return; }
    drawBell();
  }
  function itemHtml(n, old) {
    const K = T.me.kinds;
    return `<div class="bi${old ? ' old' : ''}" data-id="${n.id}" ${old ? '' : 'role="button" tabindex="0"'}><h4>${(K[n.kind] || {}).icon || '🔔'} ${esc(n.title)}</h4>
      ${n.body ? `<p>${esc(n.body)}</p>` : ''}<small><span>${ago(n.at)}</span>${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">Mở ›</a>` : ''}</small></div>`;
  }
  function drawBell() {
    if (!P.el || P.kind !== 'bell') return;
    if (P.hist) {
      P.el.innerHTML = `<div class="hd"><b>📜 Thông báo gần đây</b><button class="lk" data-b="back">‹ Chưa xem</button></div>` +
        (T.items.length ? T.items.map(n => itemHtml(n, true)).join('') : '<div class="em">Chưa có thông báo nào.</div>');
      return;
    }
    P.el.innerHTML = pushBanner().replace(/tb-c banner/, 'ban').replace(/class="b" id="tbPushGo"/, 'class="b" data-b="push"') +
      `<div class="hd"><b>Thông báo${P.items.length ? ' (' + P.items.length + ')' : ''}</b>${P.items.length ? '<button class="lk" data-b="all">Đã xem hết</button>' : ''}</div>` +
      (P.items.length ? P.items.map(n => itemHtml(n)).join('') : '<div class="em">Không có thông báo mới 🎉</div>') +
      '<button class="lk" data-b="hist" style="display:block;margin:4px auto">Xem thông báo cũ</button>';
    P.el.onclick = bellClick;
  }
  async function bellClick(e) {
    const b = e.target.closest('[data-b]');
    if (b) {
      if (b.dataset.b === 'push') return enablePush(b);
      if (b.dataset.b === 'back') { P.hist = false; return drawBell(); }
      if (b.dataset.b === 'hist') { P.hist = true; T.kind = ''; P.el.innerHTML = '<div class="em">Đang tải…</div>'; await loadFeed(true).catch(() => {}); return drawBell(); }
      if (b.dataset.b === 'all') { try { const r = await api('/api/seen', { all: true }); badgeSet(r.unread); P.items = []; drawBell(); } catch (er) { toast(er.message, 'err'); } }
      return;
    }
    if (e.target.closest('a')) return;
    const it = e.target.closest('.bi:not(.old)'); if (!it) return;
    const id = +it.dataset.id;
    it.classList.add('go');
    P.items = P.items.filter(n => n.id !== id);
    setTimeout(() => { if (P.kind === 'bell' && !P.hist) drawBell(); }, 260);
    try { badgeSet((await api('/api/seen', { id })).unread); } catch (er) { toast(er.message, 'err'); }
  }
  const badgeSet = n => { if (window.__setBadge58) window.__setBadge58(n); };
  async function refreshBadge() {
    if (!T.token) return;
    try { const r = await api('/api/unread'); badgeSet(r.items.length); if (P.kind === 'bell' && !P.hist) { P.items = r.items; drawBell(); } } catch (e) {}
  }

  /* ----- menu tài khoản (bấm logo/ảnh đại diện) ----- */
  async function menu(btn) {
    popOpen('menu', btn); if (!P.el) return;
    P.el.innerHTML = '<div class="em">Đang tải…</div>';
    try { await ensureMe(); } catch (e) { P.el.innerHTML = '<div class="em">⚠️ ' + esc(e.message) + '</div>'; return; }
    drawMenu();
  }
  function drawMenu() {
    if (!P.el || P.kind !== 'menu') return;
    const M = window.ME || {}, st = pushState(), on = st === 'on';
    const lv = T.me.level >= 2 ? 'ADMIN' : T.me.level === 1 ? 'Leader' : 'Nhân viên';
    const can = st === 'on' || st === 'default';
    const I = {
      img: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
      undo: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="m8 5-4 4 4 4"/>',
      key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/>',
      bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
      send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
      vol: '<path d="M3 10v4a1 1 0 0 0 1 1h3l5 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
      moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
      shield: '<path d="M12 3 5 6v5.5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
      out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
      chev: '<path d="m9 6 6 6-6 6"/>'
    };
    const ico = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';
    const row = (m, k, c, bg, t, right, dis) => `<button type="button" class="mr${m === 'out' ? ' red' : ''}" data-m="${m}" style="--tc:${c};--tc-bg:${bg}"${dis ? ' disabled' : ''}><span class="w">${ico(k)}</span><b>${t}</b>${right == null ? '<svg class="ic chev" viewBox="0 0 24 24">' + I.chev + '</svg>' : right}</button>`;
    const sw = on => `<span class="sw${on ? ' on' : ''}" aria-hidden="true"></span>`;
    const pushTxt = { install: 'Cần thêm vào MH chính', denied: 'Bị chặn', unsupported: 'Không hỗ trợ' }[st];
    const dark = document.documentElement.dataset.theme === 'dark', sndOn = localStorage.getItem('snd58') !== 'off';
    P.el.innerHTML = `<div class="acc-me"><img src="${esc(M.avatar || '/icon-192.png?v=4161')}" alt=""><div><b>${esc(M.show || T.me.show || T.me.name)}</b><span class="acc-role">${lv.toUpperCase()}</span></div></div>
      <div class="sx"><h2>Cá nhân</h2></div><div class="ml">
      ${row('av', 'img', '#2563EB', '#E8EFFD', 'Đổi ảnh đại diện')}
      ${M.avatar ? row('avdel', 'undo', '#475569', '#E8ECF1', 'Dùng logo 1896') : ''}
      ${row('pw', 'key', '#D97706', '#FEF1D6', 'Đổi mật khẩu')}
      ${P.pw ? `<div class="acc-pw"><input class="a3-in" type="password" id="tbPwOld" placeholder="Mật khẩu cũ${T.me.defaultPw ? ' (bỏ trống nếu chưa đổi)' : ''}" autocomplete="current-password"><input class="a3-in" type="password" id="tbPwNew" placeholder="Mật khẩu mới (ít nhất 6 ký tự)" autocomplete="new-password"><button class="a3-btn" id="tbPwSave">Lưu mật khẩu</button></div>` : ''}
      </div>
      <div class="sx"><h2>Máy này</h2></div><div class="ml">
      ${row('push', 'bell', '#E11D48', '#FFE4E8', 'Thông báo đẩy', pushTxt ? '<small>' + pushTxt + '</small>' : sw(on), !can)}
      ${on ? row('test', 'send', '#4F46E5', '#E5E7FD', 'Gửi thử thông báo') : ''}
      ${row('snd', 'vol', '#0E9F8E', '#DDF7F2', 'Âm thanh', sw(sndOn))}
      </div>
      <div class="ml">${row('out', 'out', '#E11D48', '#FFE4E8', 'Đăng xuất', '')}</div>
      <div class="acc-ver">1896 Công việc · v${esc(T.boot.version)}</div>`;
    P.el.onclick = menuClick;
    if (P.pw) $('tbPwOld').focus();
  }
  async function menuClick(e) {
    if (e.target.id === 'tbPwSave') return save(e.target, async () => {
      await api('/api/password', { old: $('tbPwOld').value, pw: $('tbPwNew').value });
      T.me.defaultPw = false; toast('Đã đổi mật khẩu'); setTimeout(() => { P.pw = false; drawMenu(); }, 900);
    });
    const b = e.target.closest('[data-m]'); if (!b) return;
    const m = b.dataset.m;
    if (m === 'av') { popClose(); const f = document.getElementById('avPick'); if (f) f.click(); }
    else if (m === 'avdel') { try { await window.saveAvatar(''); toast('Đã dùng logo 1896'); drawMenu(); } catch (er) { toast(er.message, 'err'); } }
    else if (m === 'pw') { P.pw = !P.pw; drawMenu(); }
    else if (m === 'th') { if (window.toggleTheme) toggleTheme(); drawMenu(); }
    else if (m === 'snd') { const off = localStorage.getItem('snd58') !== 'off'; localStorage.setItem('snd58', off ? 'off' : 'on'); drawMenu(); if (!off && window.APP3) APP3.ting(); }
    else if (m === 'qt') { popClose(); if (window.setTab) setTimeout(() => setTab('admin'), 350); }
    else if (m === 'set') { popClose(); if (window.APP3) setTimeout(() => APP3.sysSet(), 350); }
    else if (m === 'test') busy(b, async () => { const r = await api('/api/test', {}); if (!r.sent) throw new Error('Gửi không được, thử tắt rồi bật lại thông báo'); toast('Đã gửi, chờ vài giây'); });
    else if (m === 'push') {
      if (pushState() !== 'on') return enablePush(b);
      if (!(await confirmAsk('Tắt thông báo trên máy này?'))) return;
      await busy(b, async () => {
        await api('/api/unsubscribe', { endpoint: SUB.endpoint });
        T.me.endpoints = T.me.endpoints.filter(x => x !== SUB.endpoint);
        await SUB.unsubscribe().catch(() => {}); SUB = null; try { localStorage.setItem('tbTat', '1'); } catch (er) {} drawMenu();
      });
      if (pushState() !== 'on') { YC.hoan = 0; popClose(); setTimeout(yeuCau, 400); }   // vừa tắt: yêu cầu bật lại
    } else if (m === 'out') {
      if (!(await confirmAsk('Đăng xuất khỏi máy này? Máy sẽ không nhận thông báo nữa.'))) return;
      try { await api('/api/logout', {}); } catch (er) {}
      if (SUB) await SUB.unsubscribe().catch(() => {});
      logoutLocal();
    }
  }

  /* tin mới đến → cập nhật số trên chuông, lịch sử nếu đang mở */
  const isOpen = () => { const h = $('tab-bell'); return h && !h.hidden; };
  function onNew() { refreshBadge(); if (T.me && T.sub === 'feed' && isOpen()) loadFeed(true); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.t === 'push') onNew(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { onNew(); yeuCau(); } });
  setInterval(() => { if (!document.hidden) onNew(); }, 60000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', yeuCau); else yeuCau();

  window.TB = { open, bell, menu, close: popClose };
})();
