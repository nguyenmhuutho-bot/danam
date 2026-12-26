/* Tài khoản nhân viên (4.97.0): thêm, sửa, cho nghỉ, khôi phục nhân viên và PG. Chỉ quản lý. Máy chủ app/src/nhansu.js (/api/nv*).
   Dùng CSS qs- của quyst.js; CSS riêng bắt đầu bằng ns5-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4), vnd = v => Math.round(+v || 0).toLocaleString('vi-VN') + 'đ';
  const CSS = '<style data-keep id="ns5css">.ns5-2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:4px}.ns5-a{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:15px;background:var(--a-bsoft);color:var(--a-ink)}.ns5-a.pg{background:#FEF1D6;color:#92600A}html[data-theme=dark] .ns5-a.pg{background:rgba(217,119,6,.3);color:#FCD34D}' +
    '.ns5-m{font-size:14px;line-height:1.5;color:var(--a-mut);margin:8px 4px 0}.ns5-m.r{color:var(--a-red);font-weight:700}.ns5-m.g{color:var(--a-ink);font-weight:700}.ns5-k{display:flex;justify-content:space-between;gap:12px;padding:12px 14px;font-size:14.5px;color:var(--a-ink)}.ns5-k+.ns5-k{border-top:1px solid var(--a-line)}.ns5-k span{color:var(--a-mut);flex:none}.ns5-k b{font-weight:700;text-align:right;overflow-wrap:anywhere}' +
    '.ns5-d{padding:12px 14px}.ns5-d+.ns5-d{border-top:1px solid var(--a-line)}.ns5-d b{display:block;font-size:15px;font-weight:700;color:var(--a-ink)}.ns5-d small{display:block;font-size:13px;line-height:1.45;color:var(--a-mut);margin-top:2px}.ns5-d .a3-sel{margin-top:8px}.ns5-w{border-radius:16px;padding:12px 14px;margin-bottom:12px;background:#FFE4E8;color:#9F1239;font-size:14px;line-height:1.5;font-weight:600}html[data-theme=dark] .ns5-w{background:rgba(225,29,72,.22);color:#FDA4AF}.ns5-b{display:grid;gap:10px;margin-top:14px}.ns5-h{display:grid;gap:8px}.ns5-h label{display:grid;grid-template-columns:58px minmax(0,1fr);align-items:center;font-size:14.5px;font-weight:700;color:var(--a-ink)}.ns5-h .a3-in{margin:0;width:100%;box-sizing:border-box}</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('ns5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const H3 = t => '<div class="qs-h"><h3>' + t + '</h3></div>', box = l => '<div class="qs-c">' + l.join('') + '</div>', chu = n => esc(String(n).trim().charAt(0).toUpperCase());
  const val = (s, id) => { const e = s.body.querySelector('#' + id); return e ? e.value.trim() : ''; };
  let S = null, D = null;
  const phu = x => x.pg ? [x.pg.brand ? 'PG ' + x.pg.brand : 'PG', x.ngay ? '' : 'đăng nhập bằng tên'].filter(Boolean).join(' · ') : [x.ma ? 'Mã ' + x.ma : 'Chưa có mã', x.ht].filter(Boolean).join(' · ');
  const dong = x => '<button type="button" class="qs-g" data-ns="mo" data-n="' + esc(x.n) + '"><span class="ns5-a' + (x.pg ? ' pg' : '') + '">' + chu(x.n) + '</span><span class="qs-t"><b>' + esc(x.n) + '</b><small>' + esc(phu(x)) + '</small></span>' + (x.ql ? '<span class="qs-p y">Quản lý</span>' : x.tq ? '<span class="qs-p">Thủ quỹ</span>' : '') + ic('chev') + '</button>';
  function draw() {
    const sx = (a, b) => (b.ql - a.ql) || a.n.localeCompare(b.n, 'vi'), nv = D.ds.filter(x => !x.pg).sort(sx), pg = D.ds.filter(x => x.pg).sort(sx), y = S.body.scrollTop;
    S.body.innerHTML = '<div class="ns5-2"><button type="button" class="a3-btn" data-ns="nv">' + ic('plus') + 'Nhân viên</button><button type="button" class="a3-btn" data-ns="pg">' + ic('plus') + 'PG</button></div>' +
      H3('Nhân viên · ' + nv.length) + box(nv.map(dong)) + H3('PG · ' + pg.length) + (pg.length ? box(pg.map(dong)) : '<div class="a3-empty">Chưa có PG.</div>') +
      (D.nghi.length ? H3('Đã nghỉ · ' + D.nghi.length) + box(D.nghi.map(x => '<div class="qs-g"><span class="ns5-a' + (x.pg ? ' pg' : '') + '">' + chu(x.n) + '</span><button type="button" class="qs-t" data-ns="hs" data-n="' + esc(x.n) + '" style="text-align:left;color:inherit;padding:0"><b>' + esc(x.n) + '</b><small>' + esc(phu(x)) + '<br>Nghỉ từ ' + dm(x.ngay) + '</small></button><button type="button" class="a3-btn sec sm" data-ns="lai" data-n="' + esc(x.n) + '">Khôi phục</button></div>')) : '') +
      '<div data-cpx>' + box(['<button type="button" class="qs-g" data-ns="ms"><span class="ns5-a">' + ic('key') + '</span><span class="qs-t"><b>Mật khẩu chung</b><small>' + (D.master ? 'Đang bật, vào được mọi tài khoản' : 'Đang tắt') + '</small></span>' + ic('chev') + '</button>']) + '</div>';
    S.body.scrollTop = y;
  }
  const load = async () => { D = await J('/api/nv'); if (S && S.body.isConnected) draw(); };
  const lamMoi = () => load().catch(e => toast(e.message, 'err'));

  /** Cách đăng nhập để gửi cho bạn đó */
  const tin = (n, dn, pw) => 'App 58250 cho ' + n + '\n1. Cài app: ' + location.origin + '/cai?openExternalBrowser=1\n2. Đăng nhập: ' + dn + '\n3. Mật khẩu: ' + pw + '\nVào app rồi đổi mật khẩu ngay nhé.';
  async function gui(t) { try { if (navigator.share && /iPhone|iPad|Android/.test(navigator.userAgent)) return await navigator.share({ text: t }); await navigator.clipboard.writeText(t); toast('Đã chép, dán vào Zalo hoặc LINE'); } catch (e) { if (e && e.name !== 'AbortError') toast('Chưa gửi được, thử lại', 'err'); } }
  const gioO = p => '<label class="a3-lb">Giờ ca riêng (để trống = giờ chung)</label><div class="ns5-h">' + [['hS', 'Sáng', '08:00–16:00'], ['hC', 'Chiều', '14:00–22:00'], ['hG', 'Gãy', '08:00–12:00, 17:00–22:00']].map(x => '<label>' + x[1] + '<input class="a3-in" id="ns-' + x[0] + '" maxlength="40" autocomplete="off" placeholder="' + x[2] + '" value="' + esc((p || {})[x[0]] || '') + '"></label>').join('') + '</div>';
  const gioV = s => ({ hS: val(s, 'ns-hS'), hC: val(s, 'ns-hC'), hG: val(s, 'ns-hG') });
  const toO = to => '<label class="a3-lb">Nam hay nữ</label><div class="a3-chips" role="radiogroup">' + [['kho', 'Nam, bảng Kho'], ['tn', 'Nữ, bảng Thu ngân']].map(x => '<button type="button" class="a3-chip' + (to === x[0] ? ' on' : '') + '" role="radio" aria-checked="' + (to === x[0]) + '" data-to="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  const toBam = (s, e) => { const b = e.target.closest('[data-to]'); if (b) s.body.querySelectorAll('[data-to]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); };
  const toV = s => { const b = s.body.querySelector('[data-to].on'); return b ? b.dataset.to : ''; };
  /** Bấm nút lưu: khoá nút, lỗi thì hiện ngay dưới nút */
  async function luu(s, b, fn) { const m = s.body.querySelector('#ns-loi'); m.textContent = ''; b.disabled = true; try { await fn(); } catch (e) { m.textContent = e.message; m.scrollIntoView({ block: 'nearest' }); } b.disabled = false; }

  document.addEventListener('input', e => { const m = e.target.closest && e.target.closest('.sh-b') && document.getElementById('ns-loi'); if (m) m.textContent = ''; });
  function them(pg) {
    const s = sheet(pg ? 'Thêm PG' : 'Thêm nhân viên', (pg ? '<label class="a3-lb" for="ns-ten" style="margin-top:0">Tên gọi</label><input class="a3-in" id="ns-ten" maxlength="24" autocomplete="off" autocapitalize="words" placeholder="VD: Lý"><label class="a3-lb" for="ns-br">Hãng</label><input class="a3-in" id="ns-br" maxlength="30" autocomplete="off" placeholder="VD: Toshiba">' + gioO()
      : '<label class="a3-lb" for="ns-ma" style="margin-top:0">Mã nhân viên</label><input class="a3-in" id="ns-ma" maxlength="10" inputmode="numeric" autocomplete="off" placeholder="VD: 113118"><p class="ns5-m" id="ns-tra" hidden></p><label class="a3-lb" for="ns-ht">Họ tên</label><input class="a3-in" id="ns-ht" maxlength="60" autocomplete="off" autocapitalize="words" placeholder="VD: Nguyễn Văn Huy">' + toO('')) +
      '<div class="ns5-b"><button type="button" class="a3-btn" id="ns-go">Thêm</button></div><p class="ns5-m r" id="ns-loi" role="alert"></p>');
    let h = 0, tu = '';
    if (!pg) s.body.querySelector('#ns-ma').addEventListener('input', e => {
      clearTimeout(h); const ma = e.target.value.replace(/\D/g, ''), p = s.body.querySelector('#ns-tra'); p.hidden = true; if (ma.length < 4) return;
      h = setTimeout(async () => { try { const r = await J('/api/nv/tra?ma=' + ma); if (val(s, 'ns-ma').replace(/\D/g, '') !== ma) return; const o = s.body.querySelector('#ns-ht'); p.className = 'ns5-m ' + (r.loi ? 'r' : 'g'); p.textContent = r.loi || (r.ht ? 'Có trên lịch MWG: ' + r.ht : ''); p.hidden = !p.textContent; if (r.ht && !r.loi && (!o.value || o.value === tu)) o.value = tu = r.ht; } catch (er) { /* không tra được thì tự gõ */ } }, 400);
    });
    s.body.addEventListener('click', e => { toBam(s, e); const b = e.target.closest('#ns-go'); if (b) luu(s, b, async () => {
      const r = await J('/api/nv/them', pg ? Object.assign({ loai: 'pg', ten: val(s, 'ns-ten'), brand: val(s, 'ns-br') }, gioV(s)) : { loai: 'nv', ma: val(s, 'ns-ma'), ht: val(s, 'ns-ht'), to: toV(s) });
      s.title('Đã thêm ' + r.n); s.body.innerHTML = dnHtml(r.dn, r.pw, false) + '<p class="ns5-m">Gửi cho bạn ấy để cài app và đăng nhập.' + (r.pg ? '' : ' Lịch làm hiện ra khi lịch MWG có mã này.') + '</p><div class="ns5-b"><button type="button" class="a3-btn" id="ns-gui">' + ic('share') + 'Gửi cách đăng nhập</button></div>';
      s.body.querySelector('#ns-gui').onclick = () => gui(tin(r.n, r.dn, r.pw)); lamMoi();
    }); });
  }
  const dnHtml = (dn, pw, rieng) => box(['<div class="ns5-k"><span>Đăng nhập</span><b>' + esc(dn || 'Chưa có mã, bấm Sửa để thêm') + '</b></div>', '<div class="ns5-k"><span>Mật khẩu</span><b>' + (rieng ? 'Đã tự đổi' : esc(pw)) + '</b></div>']);

  function mo(n) {
    const x = D.ds.find(y => y.n === n); if (!x) return; const dn = x.pg ? x.n : x.ma, to = { kho: 'Nam, bảng Kho', tn: 'Nữ, bảng Thu ngân' }[x.to];
    const s = sheet(x.n, dnHtml(dn, x.def, x.rieng) + box([x.ht && ['Họ tên', x.ht], x.pg && ['Hãng', x.pg.brand || 'Chưa ghi'], x.pg && (x.pg.hS || x.pg.hC || x.pg.hG) && ['Giờ riêng', [x.pg.hS && 'Sáng ' + x.pg.hS, x.pg.hC && 'Chiều ' + x.pg.hC, x.pg.hG && 'Gãy ' + x.pg.hG].filter(Boolean).join(', ')], !x.pg && !x.ql && ['Cuối ca', to || 'Chưa chọn nam, nữ'], x.ql && ['Quyền', 'Như quản lý']].filter(Boolean).map(y => '<div class="ns5-k"><span>' + y[0] + '</span><b>' + esc(y[1]) + '</b></div>')) +
      '<div class="ns5-b">' + (x.rieng ? '<button type="button" class="a3-btn" data-m="pw">' + ic('key') + 'Đặt lại mật khẩu</button>' : dn ? '<button type="button" class="a3-btn" data-m="gui">' + ic('share') + 'Gửi cách đăng nhập</button>' : '') +
      '<div class="ns5-2" style="margin:0">' + (x.khoa ? '' : '<button type="button" class="a3-btn sec" data-m="sua">Sửa</button>') + '<button type="button" class="a3-btn sec" data-m="hs"' + (x.khoa ? ' style="grid-column:1/-1"' : '') + '>Hồ sơ</button></div>' + (x.khoa || x.n === D.me ? '' : '<button type="button" class="a3-btn sec" style="color:var(--a-red)" data-m="nghi">Cho nghỉ</button>') + '</div>');
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m;
      if (m === 'gui') return gui(tin(x.n, dn, x.def));
      if (m === 'hs') return window.TIM5 ? TIM5.nv(x.n) : 0;
      if (m === 'pw') { if (!await window.ask({ t: 'Đặt lại mật khẩu của ' + x.n + '?', d: 'Mật khẩu về ' + x.def + ', máy của bạn ấy bị đăng xuất.', ok: 'Đặt lại' })) return; b.disabled = true; try { await J('/api/admin/acct', { name: x.n, resetPw: true }); toast('Đã đặt lại mật khẩu'); await load(); s.close(); setTimeout(() => mo(x.n), 500); } catch (er) { toast(er.message, 'err'); b.disabled = false; } return; }
      s.close(); setTimeout(() => m === 'sua' ? sua(x) : nghi(x), 500);
    });
  }
  function sua(x) {
    const s = sheet('Sửa ' + x.n, (x.pg ? '<label class="a3-lb" for="ns-br" style="margin-top:0">Hãng</label><input class="a3-in" id="ns-br" maxlength="30" autocomplete="off" value="' + esc(x.pg.brand) + '">' + gioO(x.pg)
      : '<label class="a3-lb" for="ns-ma" style="margin-top:0">Mã nhân viên</label><input class="a3-in" id="ns-ma" maxlength="10" inputmode="numeric" autocomplete="off" value="' + esc(x.ma) + '">' + toO(x.to)) +
      '<p class="ns5-m">Tên không đổi được vì đơn, lịch và vi phạm cũ ghi theo tên này.</p><div class="ns5-b"><button type="button" class="a3-btn" id="ns-go">Lưu</button></div><p class="ns5-m r" id="ns-loi" role="alert"></p>');
    s.body.addEventListener('click', e => { toBam(s, e); const b = e.target.closest('#ns-go'); if (b) luu(s, b, async () => { await J('/api/nv/sua', x.pg ? Object.assign({ n: x.n, brand: val(s, 'ns-br') }, gioV(s)) : { n: x.n, ma: val(s, 'ns-ma'), to: toV(s) }); toast('Đã lưu'); s.close(); lamMoi(); }); });
  }
  async function nghi(x) {
    const s = sheet('Cho ' + x.n + ' nghỉ', '<div class="sk" style="height:200px"></div>'); let V;
    try { V = await J('/api/nv/do?n=' + encodeURIComponent(x.n)); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; return; }
    if (V.chan) { s.body.innerHTML = '<div class="ns5-w">' + esc(V.chan) + '</div>'; return; }
    const chon = k => '<select class="a3-sel" data-k="' + k + '" aria-label="Người nhận"><option value="">Chọn người nhận</option>' + V.nhan.map(n => '<option>' + esc(n) + '</option>').join('') + '</select>';
    s.body.innerHTML = V.luu.map(y => '<div class="ns5-w">' + esc(y.t) + (y.tien ? ': ' + vnd(y.tien) : '') + '<br>' + esc(y.s) + '</div>').join('') +
      (V.ds.length ? H3('Việc còn dở, chuyển cho') + box(V.ds.map(y => '<div class="ns5-d"><b>' + esc(y.t) + ' · ' + y.n + ' ' + esc(y.u) + '</b>' + (y.s || y.tien ? '<small>' + esc([y.s, y.tien && vnd(y.tien)].filter(Boolean).join(' · ')) + '</small>' : '') + chon(y.k) + '</div>')) : '<p class="ns5-m g" style="margin-top:0">Không còn việc nào dở.</p>') +
      '<p class="ns5-m">Bạn ấy bị đăng xuất ngay và không vào lại được. Tên bỏ khỏi lịch, phân công, nhắc việc từ hôm nay. Đơn bán, vi phạm, quỹ và lịch cũ vẫn còn. Khôi phục được bất cứ lúc nào.</p>' +
      '<div class="ns5-b"><button type="button" class="a3-btn red" id="ns-go">Cho nghỉ</button></div><p class="ns5-m r" id="ns-loi" role="alert"></p>';
    const L = [].slice.call(s.body.querySelectorAll('select')); let dau = true;
    s.body.addEventListener('change', e => { if (dau && e.target.value) { dau = false; L.forEach(y => { if (!y.value) y.value = e.target.value; }); } });   // chọn lần đầu thì điền luôn cho các việc còn lại
    s.body.querySelector('#ns-go').onclick = async e => {
      const b = e.currentTarget, den = {}, thieu = L.find(y => !y.value); L.forEach(y => { den[y.dataset.k] = y.value; });
      if (thieu) { s.body.querySelector('#ns-loi').textContent = 'Chọn người nhận cho mọi việc còn dở.'; thieu.focus(); return; }
      if (!await window.ask({ t: 'Cho ' + x.n + ' nghỉ?', d: (V.luu.length ? 'Nhớ thu lại tiền trước. ' : '') + 'Tài khoản khoá ngay.', ok: 'Cho nghỉ', danger: true })) return;
      luu(s, b, async () => { await J('/api/nv/nghi', { n: x.n, den }); toast(x.n + ' đã nghỉ'); s.close(); lamMoi(); if (window.B4 && B4.load) B4.load(); });
    };
  }
  async function open(id) {
    css(); const s = S = A().sheet({ title: 'Tài khoản nhân viên', html: '<div class="sk" style="height:52px"></div><div class="sk" style="height:360px;margin-top:14px"></div>', onClose: () => { if (S === s) S = null; } });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ns]'); if (!b || b.disabled) return; const k = b.dataset.ns, n = b.dataset.n;
      if (k === 'nv' || k === 'pg') return them(k === 'pg'); if (k === 'mo') return mo(n); if (k === 'hs') return window.TIM5 && TIM5.nv(n); if (k === 'ms') return A().sysSet('Mật khẩu chung');
      if (k === 'lai') { if (!await window.ask({ t: 'Khôi phục ' + n + '?', d: 'Bạn ấy đăng nhập lại được bằng tài khoản cũ. Việc đã chuyển cho người khác thì giữ nguyên.', ok: 'Khôi phục' })) return; b.disabled = true; try { const r = await J('/api/nv/lai', { n }); toast('Đã khôi phục. Mật khẩu ' + (r.rieng ? 'cũ của bạn ấy' : r.pw)); await load(); } catch (er) { toast(er.message, 'err'); b.disabled = false; } }
    });
    try { await load(); if (id && D.ds.some(x => x.n === id)) mo(id); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
  }
  window.NSU = { open };
})();
