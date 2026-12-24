/* Cam kết doanh thu, thi đua (4.53.0): window.CKT = { open(id), row(d) }. Máy chủ app/src/camket.js (/api/ck*).
   NV: gửi cam kết, xem còn thiếu bao nhiêu, chốt số cuối ca, làm việc xử lý (roadshow tìm khách, tăng ca quan sát). Quản lý: gặp, giao, đặt số, xác nhận.
   Dùng lại ô ảnh, nút bận của quyst.js (window.QST). Lớp CSS ck-. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, ''), vn = ms => new Date(ms + 7 * 3600e3).toISOString(), gio = ms => vn(ms).slice(11, 16), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const thu = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + dm(d), nua = (a, b) => thu(a) + ' đến ' + thu(b);
  const kyT = K => new Date(K.ky + 'T00:00:00Z').getUTCDay() === 1 ? 'T2 đến T5' : 'T6 đến CN';
  const them = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const soT = v => String(Math.round((+v || 0) * 10) / 10).replace('.', ','), dvT = (v, sl) => soT(v) + (sl ? ' cái' : ' tr'), nhap = v => { const s = String(v || '').replace(/\s/g, '').replace(',', '.'); return s === '' || isNaN(+s) ? null : +s; };
  const MUC = { 1: 'Gặp quản lý', 2: 'Roadshow tìm khách', 3: 'Tăng ca quan sát' }, YEU = { dt: 'yếu doanh thu', td: 'yếu thi đua', ca: 'yếu cả hai' }, LY = ['Ít khách', 'Chưa chủ động mời', 'Chưa rành sản phẩm'];
  const TRU = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
  const CSS = `<style data-keep id="ckcss">
:root{--ckn:#0B1B3F;--cko:#fff}html[data-theme=dark]{--ckn:#F5C330;--cko:#0B1B3F}
.ck-n{border-radius:22px;padding:16px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172);box-shadow:0 14px 28px -18px rgba(11,27,63,.6)}
.ck-n .h{display:flex;align-items:center;gap:10px;font-size:13.5px;font-weight:600;color:#C9D2E8}.ck-n .h span:first-child{flex:1}
.ck-n .big{display:block;font:800 40px/1.08 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330;margin:5px 0 3px}.ck-n p{margin:0;font-size:14px;line-height:1.5;color:#E4E9F5}
.ck-3{display:grid;grid-template-columns:repeat(3,1fr);margin-top:8px}.ck-3 b{display:block;font:800 32px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif}.ck-3 span{font-size:13px;font-weight:600;color:#C9D2E8}.ck-3 .g{color:#6EE7A0}.ck-3 .r{color:#FF9DAE}
.ck-p{flex:none;padding:4px 10px;border-radius:10px;font-size:12.5px;font-weight:800;white-space:nowrap;background:var(--a-bsoft);color:var(--a-ink)}.ck-p.g,.ck-u.g{background:#DCFCE7;color:#15803D}.ck-p.r,.ck-u{background:#FFE4E8;color:#C81E3C}.ck-p.y,.ck-u.y,.ck-l .nx i{background:#FEF3C7;color:#92400E}
html[data-theme=dark] :is(.ck-p.g,.ck-u.g){background:#14532D;color:#BBF7D0}html[data-theme=dark] :is(.ck-p.r,.ck-u:not(.g):not(.y)){background:#5F1624;color:#FFC9D2}html[data-theme=dark] :is(.ck-p.y,.ck-u.y,.ck-l .nx i){background:#5B3A0A;color:#FDE68A}
.ck-c{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);margin-bottom:12px;padding:14px 16px;color:var(--a-ink)}.ck-c.l{padding:3px 16px}
.ck-h{display:flex;align-items:baseline;gap:8px;margin:18px 4px 8px}.ck-h h3{flex:1;margin:0;font-size:16.5px;font-weight:800;color:var(--a-ink)}.ck-h small{font-size:13px;font-weight:600;color:var(--a-mut)}
.ck-m{padding:9px 0}.ck-m+.ck-m,.ck-r+.ck-m{border-top:1px solid var(--a-line)}.ck-m .a{display:flex;align-items:baseline;gap:10px;font-size:15px;font-weight:700}.ck-m .a span{flex:1;min-width:0}.ck-m .a small{font-size:13px;font-weight:600;color:var(--a-mut)}.ck-m .a b{font:800 20px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-red);white-space:nowrap}.ck-m .a b i{font-style:normal;color:var(--a-mut);font-weight:700}.ck-m.g .a b{color:var(--a-green)}
.ck-b{height:8px;border-radius:5px;background:var(--a-line);overflow:hidden;margin-top:8px}.ck-b i{display:block;height:100%;border-radius:5px;background:var(--a-red)}.ck-m.g .ck-b i{background:var(--a-green)}.ck-m.n .ck-b i{background:var(--ckn)}.ck-m.n .a b{color:var(--a-ink)}
.ck-s{display:flex;align-items:center;gap:10px}.ck-s button,.ck-q button{flex:none;background:var(--a-bsoft);color:var(--a-ink);display:grid;place-items:center;touch-action:manipulation}.ck-s button{width:52px;height:52px;border-radius:16px}.ck-s button .ic{width:22px;height:22px}.ck-s div{flex:1;text-align:center;font:800 40px/1 "Big Shoulders","Be Vietnam Pro",sans-serif}.ck-s div small{font:700 16px/1 "Be Vietnam Pro",sans-serif;color:var(--a-mut);margin-left:5px}.ck-s button:disabled,.ck-q button:disabled{opacity:.35}
.ck-t{margin:10px 0 0;font-size:13.5px;line-height:1.5;color:var(--a-mut)}.ck-t b{color:var(--a-ink)}
.ck-o{display:flex;align-items:center;gap:8px;min-height:62px}.ck-o+.ck-o{border-top:1px solid var(--a-line)}.ck-o>button:first-child{flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:62px;padding:8px 0;text-align:left;color:var(--a-ink)}.ck-o .k{width:26px;height:26px;flex:none;border-radius:9px;box-shadow:inset 0 0 0 2px #B8C0CF;display:grid;place-items:center;color:transparent}.ck-o.on .k{background:var(--ckn);color:var(--cko);box-shadow:none}.ck-o .k .ic{width:16px;height:16px;stroke-width:3}.ck-o .t{flex:1;min-width:0}.ck-o .t b{display:block;font-size:15px;font-weight:700;line-height:1.3}.ck-o .t small{display:block;font-size:13px;color:var(--a-mut);margin-top:2px}
.ck-q{display:flex;align-items:center;gap:2px;flex:none}.ck-q button{width:44px;height:44px;border-radius:14px}.ck-q button .ic{width:18px;height:18px}.ck-q b{min-width:52px;text-align:center;font:800 19px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;white-space:nowrap}
.ck-l{display:grid;grid-template-columns:repeat(3,1fr)}.ck-l div{position:relative;text-align:center;font-size:13px;font-weight:700;line-height:1.35;color:var(--a-mut);padding:0 4px}.ck-l div:not(:last-child)::after{content:"";position:absolute;top:16px;left:calc(50% + 22px);right:calc(-50% + 22px);height:2px;background:var(--a-line)}
.ck-l i{display:grid;place-items:center;width:34px;height:34px;margin:0 auto 7px;border-radius:50%;background:var(--a-bsoft);font:800 17px/1 "Big Shoulders",sans-serif;font-style:normal;color:var(--a-mut)}.ck-l .on,.ck-l .nx{color:var(--a-ink)}.ck-l .on i{background:var(--a-red);color:#fff}
.ck-r{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:11px 0;text-align:left;color:var(--a-ink)}.ck-r+.ck-r{border-top:1px solid var(--a-line)}.ck-r .t{flex:1;min-width:0}.ck-r .t b{display:block;font-size:15.5px;font-weight:800;line-height:1.3;overflow-wrap:anywhere}.ck-r .t small{display:block;margin-top:2px;font-size:13px;line-height:1.45;color:var(--a-mut);white-space:pre-line;overflow-wrap:anywhere}.ck-r .a3-btn,.ck-r>.ic{flex:none}.ck-r>.ic{width:18px;height:18px;color:var(--a-mut)}
.ck-u{width:42px;height:42px;flex:none;border-radius:14px;display:grid;place-items:center;font:800 20px/1 "Big Shoulders",sans-serif}.ck-u .ic{width:20px;height:20px}
.ck-f{margin:10px 4px 2px;font-size:13px;line-height:1.5;color:var(--a-mut);text-align:center}
.ck-x{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;line-height:1.45;padding:5px 0;overflow-wrap:anywhere}.ck-x .ic{width:18px;height:18px;flex:none;margin-top:2px;color:var(--ckn)}
.ck-c .a3-chip{background:var(--a-bsoft);box-shadow:none;color:var(--a-ink);min-height:44px}.ck-c .a3-chip.on{background:var(--ckn);color:var(--cko)}.ck-c .a3-lb{margin:14px 2px 8px}.ck-c .a3-lb:first-child{margin-top:0}
.ck-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ck-2>div{min-width:0}.ck-2 .a3-in{width:100%;min-width:0;box-sizing:border-box}.ck-g{display:flex;gap:10px;margin-top:4px}.ck-g .a3-btn{flex:1}.ck-lk{display:block;width:100%;min-height:44px;font-size:14px;font-weight:700;color:var(--a-mut);text-decoration:underline;text-underline-offset:3px}
</style>`;
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('ckcss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html) => { css(); return A().sheet({ title, html: html || '<div class="sk" style="height:220px"></div>', full: false }); };
  const loi = (b, e) => { b.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load(), run = (b, f) => Q().run(b, f), hoi = o => window.ask ? window.ask(o) : Promise.resolve(confirm(o.t));
  const H = (t, s) => '<div class="ck-h"><h3>' + t + '</h3>' + (s ? '<small>' + s + '</small>' : '') + '</div>', X = (i, t) => '<div class="ck-x">' + ic(i) + '<span>' + t + '</span></div>';
  const chip = (a, v, t, on) => '<button type="button" class="a3-chip' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '" data-ck="' + a + '" data-v="' + esc(v) + '">' + esc(t) + '</button>';
  const btn = (a, t, c, d) => '<button type="button" class="a3-btn ' + (c || '') + '" data-ck="' + a + '"' + (d || '') + '>' + t + '</button>';
  const val = (r, s) => ((r.querySelector(s) || {}).value || '').trim();

  /* ---------- mảnh dùng chung ---------- */
  const thanh = (t, a, b, dv, c, s) => '<div class="ck-m ' + (c || '') + '"><div class="a"><span>' + esc(t) + '</span>' + (s ? '<small>' + s + '</small>' : '') + '<b>' + soT(a) + '<i>/' + soT(b) + dv + '</i></b></div><div class="ck-b"><i style="width:' + Math.max(0, Math.min(100, Math.round(b ? a / b * 100 : 0))) + '%"></i></div></div>';
  const datDt = (r, kq) => r.dt == null || kq.dt + 0.5 >= r.dt, datM = (m, v) => v == null || v + (m.sl ? 0 : 0.05) >= m.so;
  /** Thanh tiến độ của 1 cam kết. dang = kỳ đang chạy (chưa đạt thì màu navy, chưa phải đỏ) */
  const tien = (r, kq, dang) => (r.dt == null ? '' : thanh('Doanh thu', kq.dt, r.dt, ' tr', datDt(r, kq) ? 'g' : dang ? 'n' : '')) + r.mon.map((m, i) => { const v = (kq.mon || [])[i]; return thanh(m.n, v || 0, m.so, m.sl ? ' cái' : ' tr', v != null && datM(m, v) ? 'g' : dang ? 'n' : '', v == null ? 'chưa có số' : ''); }).join('');
  const tomKq = r => [r.dt == null ? '' : 'Doanh thu ' + soT(r.kq.dt) + '/' + soT(r.dt) + ' tr', r.mon.length ? 'môn ' + (r.kq.ok || []).filter(Boolean).length + '/' + r.mon.length : ''].filter(Boolean).join(', ').replace(/^m/, 'M') + (r.kq.sua ? '. Quản lý tính lại' : '');
  const camT = r => [r.dt == null ? '' : soT(r.dt) + ' tr'].concat(r.mon.map(m => m.n + ' ' + dvT(m.so, m.sl))).filter(Boolean).join(', ');
  const nhan = r => r.st === 'dat' ? '<span class="ck-p g">Đạt</span>' : r.st === 'truot' ? '<span class="ck-p r">Chưa đạt</span>' : r.st === 'mien' ? '<span class="ck-p">Miễn</span>' : '<span class="ck-p y">Chờ chấm</span>';
  const kyR = r => '<div class="ck-r"><div class="t"><b>' + nua(r.ky, r.den) + '</b><small>' + esc(r.st === 'dat' || r.st === 'truot' ? tomKq(r) : r.dt != null || r.mon.length ? 'Cam kết ' + camT(r) : 'Không phải chấm') + '</small></div>' + nhan(r) + '</div>';
  const buoc3 = (lan, chu) => '<div class="ck-c"><div class="ck-l">' + [1, 2, 3].map(i => '<div class="' + (i <= lan ? 'on' : i === lan + 1 ? 'nx' : '') + '"><i>' + i + '</i>' + MUC[i] + '</div>').join('') + '</div><p class="ck-t" style="text-align:center;margin-top:14px">' + chu + '</p></div>';
  const goiViec = (g, mon) => mon.map(m => /bảo hiểm/i.test(m.n) ? 'Mời bảo hiểm mọi đơn' : /trả chậm|home/i.test(m.n) ? 'Hỏi trả chậm trước khi báo giá' : /vay/i.test(m.n) ? 'Hỏi vay, mở thẻ mọi khách' : 'Mời ' + m.n + ' cho 5 khách').concat(['Gọi 5 khách cũ', 'Đứng khu đông khách'], g.gioi ? ['Nhờ ' + short(g.gioi) + ' kèm'] : []).filter((x, i, a) => a.indexOf(x) === i);

  /* ---------- form cam kết (NV tự chọn; quản lý đặt số thì ql = true, không bị chặn mức thấp nhất) ---------- */
  const F = {};
  function formOf(r, ql) {
    const k = (ql ? 'q' : '') + r.ky + r.nv, g = r.goi; if (F[k]) return F[k];
    const f = F[k] = { dt: r.yeu === 'td' ? null : g.dt.min, mon: {}, chon: [], viec: [], tu: '', ly: '', lyk: '' };
    if (r.yeu !== 'dt') { g.mon.forEach(m => { f.mon[m.t] = m.min; }); f.chon = g.mon.slice(0, 2).map(m => m.t); }
    return f;
  }
  function formHtml(r, f, o) {
    const g = r.goi, can = Math.min(2, g.mon.length); let n = 0, h = '';
    const so = !o.ql && (g.dt || {}).min;
    if (r.yeu !== 'td') h += H(++n + '. Doanh thu ' + (g.nl || '') + ' ngày làm') + '<div class="ck-c"><div class="ck-s"><button type="button" data-ck="dt-" aria-label="Bớt 5 triệu"' + (f.dt <= (so || 5) ? ' disabled' : '') + '>' + TRU + '</button><div>' + soT(f.dt) + '<small>triệu</small></div><button type="button" data-ck="dt+" aria-label="Thêm 5 triệu">' + ic('plus') + '</button></div><p class="ck-t">' + (o.ql ? 'App gợi ý từ <b>' : 'Thấp nhất <b>') + soT(g.dt.min) + ' tr</b>.' + (g.dt.cu != null ? ' Cùng kỳ tuần trước bán ' + soT(g.dt.cu) + ' tr.' : g.dt.tb ? ' Gần đây mỗi ngày bán khoảng ' + soT(g.dt.tb) + ' tr.' : '') + '</p></div>';
    if (r.yeu !== 'dt') h += H(++n + '. Môn sẽ kéo lên', 'đã chọn ' + f.chon.length + '/' + can) + '<div class="ck-c l">' + g.mon.map(m => { const on = f.chon.indexOf(m.t) >= 0, v = f.mon[m.t]; return '<div class="ck-o' + (on ? ' on' : '') + '"><button type="button" role="checkbox" aria-checked="' + on + '" data-ck="mon" data-v="' + esc(m.t) + '"><span class="k">' + ic('check') + '</span><span class="t"><b>' + esc(m.n) + '</b><small>Dự kiến ' + m.dk + '%, từ ' + dvT(m.min, m.sl) + '</small></span></button>' + (on ? '<div class="ck-q"><button type="button" data-ck="m-" data-v="' + esc(m.t) + '" aria-label="Bớt ' + esc(m.n) + '"' + (v <= (o.ql ? m.b : m.min) + 0.001 ? ' disabled' : '') + '>' + TRU + '</button><b>' + dvT(v, m.sl) + '</b><button type="button" data-ck="m+" data-v="' + esc(m.t) + '" aria-label="Thêm ' + esc(m.n) + '">' + ic('plus') + '</button></div>' : '') + '</div>'; }).join('') + '</div>';
    if (!o.ql) { const V = goiViec(g, g.mon.filter(m => f.chon.indexOf(m.t) >= 0)); h += H(++n + '. Việc sẽ làm mỗi ngày') + '<div class="ck-c"><div class="a3-chips">' + V.map(v => chip('viec', v, v, f.viec.indexOf(v) >= 0)).join('') + chip('tughi', '', 'Tự ghi', f.tuMo) + '</div>' + (f.tuMo ? '<input class="a3-in" data-f="tu" maxlength="90" autocomplete="off" placeholder="VD: Xin số mọi khách chưa mua" value="' + esc(f.tu) + '" style="margin-top:10px">' : '') + '</div>'; }
    return h;
  }
  /** Bấm trong form: trả true nếu cần vẽ lại */
  function formBam(a, v, r, f, ql) {
    const g = r.goi, m = g.mon.find(x => x.t === v), can = Math.min(2, g.mon.length), b1 = x => Math.round(x * 10) / 10;
    if (a === 'dt+') f.dt += 5; else if (a === 'dt-') f.dt = Math.max(ql ? 5 : g.dt.min, f.dt - 5);
    else if (a === 'm+') f.mon[v] = b1(f.mon[v] + m.b); else if (a === 'm-') f.mon[v] = Math.max(ql ? m.b : m.min, b1(f.mon[v] - m.b));
    else if (a === 'mon') { const i = f.chon.indexOf(v); if (i >= 0) f.chon.splice(i, 1); else { if (f.chon.length >= can) f.chon.shift(); f.chon.push(v); } }
    else if (a === 'viec') { const i = f.viec.indexOf(v); i >= 0 ? f.viec.splice(i, 1) : f.viec.push(v); }
    else if (a === 'tughi') f.tuMo = !f.tuMo; else if (a === 'ly') { f.ly = f.ly === v ? '' : v; } else return false;
    return true;
  }
  const formGui = (r, f) => ({ dt: f.dt, mon: f.chon.map(t => ({ t, so: f.mon[t] })), viec: f.viec.filter(v => goiViec(r.goi, r.goi.mon.filter(m => f.chon.indexOf(m.t) >= 0)).indexOf(v) >= 0).concat(f.tuMo && f.tu.trim() ? [f.tu.trim()] : []), ly: f.ly === 'khac' ? f.lyk.trim() : f.ly });

  /* ================= Nhân viên ================= */
  const xlR = x => { const d = x.dong; return '<button type="button" class="ck-r" data-ck="xl" data-v="' + x.id + '"><span class="ck-u' + (x.muc === 1 ? ' y' : '') + '">' + x.muc + '</span><span class="t"><b>' + esc(d ? d.t : MUC[x.muc]) + '</b><small>' + esc(d ? (x.st === 'goi' ? 'Trước ' + gio(d.ms) + ' ' + thu(vn(d.ms).slice(0, 10)) : thu(x.ngay) + ' ' + x.d.tu + ' đến ' + x.d.den) + ', ' + (x.st === 'goi' ? d.s.charAt(0).toLowerCase() + d.s.slice(1) : d.s) : x.st === 'nop' ? 'Đã nộp, chờ quản lý xác nhận' : x.st === 'lai' ? 'Gặp lại ' + thu(x.ngay) : x.muc === 1 ? 'Quản lý sẽ gặp bạn' : 'Chờ quản lý giao ngày giờ') + '</small></span>' + ic('chev') + '</button>'; };
  function nvDien(D) {
    const r = D.r, f = formOf(r), t = D.truoc && D.truoc.st === 'truot' ? D.truoc : null, muc = Math.min(3, (D.lan || 0) + 1);
    let h = '<div class="ck-n"><div class="h"><span>' + nua(r.ky, r.den) + '</span><span class="ck-p y">Hạn ' + gio(r.han) + (vn(r.han).slice(0, 10) === D.nay ? '' : ' ' + thu(vn(r.han).slice(0, 10))) + '</span></div><b class="big">Gửi cam kết</b><p>Tháng này bạn ' + [r.yeu !== 'td' && r.goi.p != null ? 'dự kiến ' + r.goi.p + '% doanh thu' : '', r.yeu !== 'dt' ? 'đạt ' + r.goi.dat + '/' + r.goi.n + ' môn' : ''].filter(Boolean).join(', ') + '.</p></div>';
    if (+D.K.ky.slice(8) <= 7) h = h.replace('Tháng này bạn', 'Tháng trước bạn');
    if (t) h += '<div class="ck-c"><div class="ck-r" style="padding:0 0 6px;min-height:0"><div class="t"><b>Kỳ vừa rồi, ' + kyT(t) + '</b></div>' + nhan(t) + '</div>' + tien(t, t.kq) + '<label class="a3-lb">Vì sao chưa đạt?</label><div class="a3-chips">' + LY.map(x => chip('ly', x, x, f.ly === x)).join('') + chip('ly', 'khac', 'Lý do khác', f.ly === 'khac') + '</div>' + (f.ly === 'khac' ? '<input class="a3-in" data-f="lyk" maxlength="200" autocomplete="off" placeholder="Ghi ngắn lý do" value="' + esc(f.lyk) + '" style="margin-top:10px">' : '') + '</div>';
    return h + formHtml(r, f, {}) + H('Nếu chưa đạt') + buoc3(D.lan || 0, 'Lần chưa đạt kế tiếp: <b>' + MUC[muc].toLowerCase() + '</b>.' + (muc === 2 ? ' Khoá đăng ký OFF T6, T7, CN.' : muc === 3 ? ' Kỳ sau quản lý đặt số.' : '')) + btn('gui', 'Gửi cam kết') + '<p class="ck-f">Gửi rồi thì không sửa được. Chấm sáng ' + thu(them(r.den, 1)) + '.<br>Gửi là đồng ý 3 mức xử lý ở trên.</p>';
  }
  function chotNgay(D) {
    const n = D.ngay, c = D.tam && D.tam.can; if (n && !D.suaNgay) return '<div class="ck-c l"><div class="ck-r"><span class="ck-u g">' + ic('check') + '</span><div class="t"><b>Đã chốt số lúc ' + gio(n.at) + '</b><small>' + esc('Bán ' + soT(n.dt) + ' tr, mời ' + n.moi + ' khách' + (n.ly ? '\n' + n.ly : '')) + '</small></div>' + btn('suan', 'Sửa', 'sec sm') + '</div></div>';
    return '<div class="ck-c"><div class="ck-2"><div><label class="a3-lb" for="ckN1">Bán hôm nay (triệu)</label><input class="a3-in" id="ckN1" inputmode="decimal" autocomplete="off" placeholder="VD: 32" value="' + (n ? soT(n.dt) : '') + '"></div><div><label class="a3-lb" for="ckN2">Số khách đã mời</label><input class="a3-in" id="ckN2" inputmode="numeric" autocomplete="off" placeholder="VD: 15" value="' + (n ? n.moi : '') + '"></div></div><label class="a3-lb" for="ckN3">Vì sao thiếu' + (c && c.dt ? ' (nếu dưới ' + soT(c.dt) + ' tr)' : ' (nếu có)') + '</label><textarea class="a3-ta" id="ckN3" rows="2" maxlength="200" style="min-height:64px" placeholder="VD: 2 khách tivi hẹn mai quay lại">' + esc(n ? n.ly : '') + '</textarea><div style="height:12px"></div>' + btn('ngay', 'Chốt số hôm nay') + '</div>';
  }
  function nvTheo(D) {
    const r = D.r, t = D.tam || { kq: { dt: 0, mon: [], ngay: {} }, can: { dt: null, mon: [], con: 1 } }, kq = t.kq, c = t.can, ngs = Object.keys(kq.ngay).sort(), het = D.nay === r.den, L = [];
    if (r.dt != null && !datDt(r, kq)) L.push(soT(Math.max(0, r.dt - kq.dt)) + ' tr doanh thu'); const mt = r.mon.map((m, i) => datM(m, (kq.mon || [])[i] || 0) ? '' : dvT(m.so - ((kq.mon || [])[i] || 0), m.sl) + ' ' + m.n).filter(Boolean);
    const can = [c.dt ? soT(c.dt) + ' tr' : ''].concat(r.mon.map((m, i) => c.mon[i] ? m.n + ' ' + dvT(c.mon[i], m.sl) : '')).filter(Boolean);
    let h = '<div class="ck-n"><div class="h"><span>' + nua(r.ky, r.den) + '</span>' + (het ? '<span class="ck-p y">Ngày cuối</span>' : '') + '</div><b class="big">' + (t.dat ? 'Đã đạt cam kết' : L.length ? 'Còn thiếu ' + L[0].replace(' doanh thu', '') : 'Còn ' + mt.length + ' môn') + '</b><p>' + esc(t.dat ? 'Giữ nhịp tới hết kỳ.' : (mt.length ? 'Còn thiếu ' + mt.join(', ') + '. ' : '') + (can.length && !het ? 'Mỗi ngày làm cần ' + can.join(', ') + '.' : '')) + (D.tong > 1 ? '<br>' + D.dat + '/' + D.tong + ' bạn đã đạt' + (t.dat ? '.' : ', bạn chưa.') : '') + '</p></div>';
    h += '<div class="ck-c">' + tien(r, kq, true) + '<p class="ck-t">' + (ngs.length ? (r.mon.length && kq.den && kq.den !== ngs[ngs.length - 1] ? 'Doanh thu' : 'Số') + ' tính tới hết ' + thu(ngs[ngs.length - 1]) + '.' : 'Chưa có số ngày nào trong kỳ.') + (r.mon.length && kq.den && kq.den !== ngs[ngs.length - 1] ? ' Môn tính tới hết ' + thu(kq.den) + '.' : '') + (r.auto === 1 ? ' Số do app chốt vì quá hạn gửi.' : r.auto === 2 ? ' Số do quản lý đặt.' : '') + '</p></div>';
    h += H('Chốt số hôm nay', 'trước khi về') + chotNgay(D);
    if (r.viec.length) h += H('Bạn đã hứa làm mỗi ngày') + '<div class="ck-c" style="padding:10px 16px">' + r.viec.map(v => X('check', esc(v))).join('') + '</div>';
    return h + H('Nếu chưa đạt', 'tính trong tháng ' + +D.nay.slice(5, 7)) + buoc3(D.lan, D.lan ? 'Bạn đang ở lần ' + D.lan + '. Đạt kỳ này thì bớt 1 lần.' + (D.khoa ? '<br>Đang khoá đăng ký OFF T6, T7, CN.' : '') : 'Lần chưa đạt đầu tiên: gặp quản lý.');
  }
  function nvMain(D) {
    const r = D.r, x = D.xl || []; let h = '', cu = D.cu.filter(k => !(r && r.st === 'cho' && D.truoc && D.truoc.st === 'truot' && k.ky === D.truoc.ky));
    if (x.length) h += H('Việc phải làm') + '<div class="ck-c l">' + x.map(xlR).join('') + '</div>';
    if (!D.chay) h += '<div class="a3-empty">Cam kết chạy từ ' + dm(D.tu) + '/' + D.tu.slice(0, 4) + '.</div>';
    else if (!r || r.st === 'mien') h += '<div class="ck-n"><div class="h"><span>' + nua(D.K.ky, D.K.den) + '</span></div><b class="big">' + (r ? 'Được miễn' : 'Không phải cam kết') + '</b><p>' + (r ? 'Kỳ này bạn không bị chấm.' : 'Doanh thu và thi đua của bạn đang đủ mức.') + '</p></div>';
    else if (r.st === 'ql') h += '<div class="ck-n"><div class="h"><span>' + nua(r.ky, r.den) + '</span></div><b class="big">Chờ quản lý đặt số</b><p>Bạn đã chưa đạt 3 lần trong tháng nên kỳ này quản lý đặt số.</p></div>' + buoc3(D.lan, 'Đạt kỳ này thì bớt 1 lần.');
    else h += r.st === 'cho' ? nvDien(D) : nvTheo(D);
    const g = (D.gap || [])[0]; if (g && g.gap && (!r || r.st !== 'cho')) h += H('Đã thống nhất với quản lý') + '<div class="ck-c" style="padding:10px 16px">' + X('msg', esc(g.gap.nd)) + (g.gap2 ? X('msg', esc(g.gap2.nd)) : '') + '</div>';
    if (cu.length) h += H('Các kỳ trước') + '<div class="ck-c l">' + cu.map(kyR).join('') + '</div>';
    return h;
  }

  /* ================= Quản lý ================= */
  const pv = r => { const t = r.tam; return t ? t.dat ? '<span class="ck-p g">Đã đạt</span>' : '' : r.st === 'cho' ? '<span class="ck-p y">Chưa gửi</span>' : r.st === 'ql' ? '<span class="ck-p r">Chờ đặt số</span>' : '<span class="ck-p">Miễn</span>'; };
  function qlMain(D) {
    const V = D.truoc.filter(r => r.st === 'dat' || r.st === 'truot'), R = D.ds.filter(r => r.st !== 'mien'), G = R.filter(r => r.st === 'gui'), cho = R.filter(r => r.st === 'cho'), dat = G.filter(r => r.tam && r.tam.dat).length; let h = '';
    if (!D.on) h += '<div class="a3-empty">Cam kết đang tắt. Bật lại ở Cài đặt.</div>';
    if (R.length) h += '<div class="ck-n"><div class="h"><span>' + nua(D.K.ky, D.K.den) + '</span></div><div class="ck-3"><div><b>' + R.length + '</b><span>Phải cam kết</span></div><div><b class="g">' + dat + '</b><span>Đã đạt</span></div><div><b class="r">' + (R.length - dat) + '</b><span>Chưa đạt</span></div></div></div>';
    else if (D.on) h += '<div class="ck-n"><div class="h"><span>' + (D.chay ? nua(D.K.ky, D.K.den) : 'Kỳ đầu ' + nua(D.tu, them(D.tu, 2))) + '</span></div><b class="big">' + (D.chay ? D.du && D.du.ds.length ? 'Đang chờ số' : 'Chưa có ai' : 'Chạy từ ' + dm(D.tu)) + '</b><p>' + (D.chay ? 'App mở kỳ khi có ảnh cá nhân hết hôm qua, chậm nhất 09:30.' : 'Sáng ' + dm(D.tu) + ' cần up đủ ảnh cá nhân tháng trước.') + '</p></div>';
    if (D.cho) h += '<div class="ck-c"><div class="ck-r" style="padding:0"><span class="ck-u y">' + ic('alert') + '</span><div class="t"><b>Chưa chấm được kỳ trước</b><small>' + esc(D.cho) + '</small></div></div><div style="height:10px"></div>' + btn('cham', 'Chấm bằng số đang có', 'sec') + '</div>';
    if (D.viec.length) h += H('Quản lý cần làm', D.viec.length + ' việc') + '<div class="ck-c l">' + D.viec.map((v, i) => '<div class="ck-r"><span class="ck-u' + (v.lan === 1 ? ' y' : '') + '">' + v.lan + '</span><div class="t"><b>' + esc(short(v.nv)) + ': ' + v.t + '</b><small>' + v.s + '</small></div>' + btn('viec', v.l, 'sm', ' data-v="' + i + '"') + '</div>').join('') + '</div>';
    if (D.dang.length) h += H('Đang làm') + '<div class="ck-c l">' + D.dang.map(x => '<button type="button" class="ck-r" data-ck="' + (x.k === 'lai' ? 'nv' : 'xl') + '" data-v="' + esc(x.k === 'lai' ? x.nv : x.id) + '"><span class="t"><b>' + esc(short(x.nv)) + ': ' + esc(x.t.charAt(0).toLowerCase() + x.t.slice(1)) + '</b><small>' + (x.k === 'goi' ? 'Trước ' + gio(x.ms) + ' ' : x.k === 'lai' ? '' : gio(x.ms) + ' ') + thu(vn(x.ms).slice(0, 10)) + (x.s ? ', ' + esc(x.k === 'goi' ? x.s.charAt(0).toLowerCase() + x.s.slice(1) : x.s) : '') + '</small></span>' + (x.tre ? '<span class="ck-p r">Trễ</span>' : '') + ic('chev') + '</button>').join('') + '</div>';
    if (R.length) {
      h += H('Kỳ này', 'đã bán/cam kết') + '<div class="ck-c l">';
      if (cho.length) h += '<div class="ck-r"><div class="t"><b>Đã gửi ' + G.length + '/' + R.length + '</b><small>Còn ' + esc(cho.map(r => short(r.nv)).join(', ')) + '</small></div>' + btn('nhac', 'Nhắc', 'sec sm') + '</div>';
      h += D.ds.map(r => { const t = r.tam, mo = ' data-ck="nv" data-v="' + esc(r.nv) + '"', dm2 = t ? r.mon.filter((m, i) => t.kq.mon[i] != null && datM(m, t.kq.mon[i])).length : 0; return !t ? '<button type="button" class="ck-r"' + mo + '><span class="t"><b>' + esc(r.nv) + '</b><small>' + YEU[r.yeu] + '</small></span>' + pv(r) + ic('chev') + '</button>' : '<button type="button" class="ck-m ' + (t.dat ? 'g' : 'n') + '" style="display:block;width:100%;min-height:56px;text-align:left;color:var(--a-ink)"' + mo + '><span class="a"><span>' + esc(r.nv) + '</span><small>' + (r.dt == null ? 'chỉ yếu môn' : r.mon.length ? 'môn ' + dm2 + '/' + r.mon.length : '') + '</small><b>' + (r.dt == null ? dm2 + '<i>/' + r.mon.length + ' môn</i>' : soT(t.kq.dt) + '<i>/' + soT(r.dt) + ' tr</i>') + '</b></span><span class="ck-b" style="display:block"><i style="width:' + Math.min(100, Math.round(r.dt == null ? dm2 / (r.mon.length || 1) * 100 : t.kq.dt / r.dt * 100)) + '%"></i></span></button>'; }).join('') + '</div>';
    }
    if (V.length) h += H('Kỳ vừa rồi, ' + kyT(V[0]), V.filter(r => r.st === 'dat').length + '/' + V.length + ' đạt') + '<div class="ck-c l">' + V.map(r => '<button type="button" class="ck-r" data-ck="nv" data-v="' + esc(r.nv) + '"><span class="t"><b>' + esc(r.nv) + '</b><small>' + tomKq(r) + '</small></span>' + nhan(r) + ic('chev') + '</button>').join('') + '</div>';
    if (D.du && D.du.ds.length) h += H(D.chay ? 'Số hiện tại' : 'Nếu tính theo số hôm nay', D.du.day ? 'hết ' + thu(D.du.day) : '') + '<div class="ck-c l">' + D.du.ds.map(x => '<div class="ck-r"><div class="t"><b>' + esc(x.nv) + '</b><small>Dự kiến ' + (x.p == null ? '–' : x.p + '%') + ', đạt ' + x.dat + '/' + x.n + ' môn</small></div><span class="ck-p">' + YEU[x.yeu] + '</span></div>').join('') + '</div>';
    return h + '<button type="button" class="ck-lk" data-ck="cfg">Cài đặt Cam kết</button>';
  }

  /* ---------- màn chính ---------- */
  let MAIN = null;
  const veLai = () => { fresh(); if (MAIN) MAIN(); };
  function open(id) {
    css(); if (id) { xlSheet(id); return; }
    const s = sheet('Cam kết'); let D = null, lan = 0;
    const ve = () => { const y = s.body.scrollTop; s.body.innerHTML = D.ql ? qlMain(D) : nvMain(D); s.body.scrollTop = y; };
    const tai = MAIN = () => { const n = ++lan; return J('/api/ck').then(r => { if (n !== lan) return; D = r; s.title(r.ql ? 'Cam kết' : r.r && r.r.st === 'cho' ? 'Cam kết ' + kyT(r.K) : 'Cam kết của tôi'); ve(); }).catch(e => { if (D) toast(e.message, 'err'); else loi(s.body, e); }); };
    s.o.onClose = () => { if (MAIN === tai) MAIN = null; };
    s.body.addEventListener('input', e => { const k = e.target.dataset.f; if (k && D && D.r) formOf(D.r)[k] = e.target.value; });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ck]'); if (!b || !D) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'xl') return xlSheet(v); if (a === 'nv') return nvSheet(v); if (a === 'cfg') return cfgSheet(D.cfg);
      if (a === 'viec') { if (D.ql) { const x = D.viec[+v]; return x.k === 'dat' ? datSheet(D.ds.find(r => r.nv === x.nv)) : x.k === 'giao' ? giaoSheet(x.id, x.nv, x.lan) : x.k === 'xem' ? xlSheet(x.id) : nvSheet(x.nv); } }
      if (a === 'nhac') return run(b, async () => { const r = await J('/api/ck/nhac', {}); toast('Đã nhắc ' + r.n + ' bạn'); });
      if (a === 'cham') { if (await hoi({ t: 'Chấm bằng số đang có?', d: 'Ngày hoặc môn chưa có ảnh sẽ tính là 0. Nên up đủ ảnh trước.', ok: 'Chấm luôn', danger: true })) run(b, async () => { await J('/api/ck/cham', {}); toast('Đã chấm xong'); veLai(); }); return; }
      if (a === 'suan') { D.suaNgay = true; return ve(); }
      if (a === 'ngay') return run(b, async () => { await J('/api/ck/ngay', { dt: nhap(val(s.body, '#ckN1')), moi: nhap(val(s.body, '#ckN2')), ly: val(s.body, '#ckN3') }); toast('Đã chốt số hôm nay'); veLai(); });
      if (a === 'gui') { const g = formGui(D.r, formOf(D.r)); if (!g.viec.length) return toast('Chọn ít nhất 1 việc sẽ làm mỗi ngày', 'err'); if (!await hoi({ t: 'Gửi cam kết ' + kyT(D.K) + '?', d: camT({ dt: D.r.yeu === 'td' ? null : g.dt, mon: g.mon.map(m => Object.assign({}, D.r.goi.mon.find(x => x.t === m.t), m)) }) + '. Gửi rồi thì không sửa được.', ok: 'Gửi' })) return; return run(b, async () => { await J('/api/ck/gui', g); toast('Đã gửi cam kết'); s.body.scrollTop = 0; veLai(); }); }
      if (D.r && formBam(a, v, D.r, formOf(D.r))) ve();
    });
    tai();
  }

  /* ---------- quản lý: hồ sơ 1 bạn, gặp riêng ---------- */
  function nvSheet(n) {
    const s = sheet(short(n)); let D = null, chon = '';
    const tai = () => J('/api/ck/nv?n=' + encodeURIComponent(n)).then(r => { D = r; ve(); }).catch(e => loi(s.body, e));
    const ve = () => {
      const g = D.xl.find(x => x.st === 'mo' && x.muc === 1), l = D.xl.find(x => x.st === 'lai'), r = D.rows.find(x => x.st === 'truot'), dang = D.rows[0] && D.rows[0].den >= D.nay ? D.rows[0] : null, t = dang && D.tam[n], g5 = (dang || r || {}).goi || {}; let h = '';
      if (dang && dang.st !== 'mien') h += '<div class="ck-c"><div class="ck-r" style="padding:0 0 6px;min-height:0"><div class="t"><b>Kỳ này, ' + nua(dang.ky, dang.den) + '</b><small>' + YEU[dang.yeu].charAt(0).toUpperCase() + YEU[dang.yeu].slice(1) + (dang.auto === 1 ? ', app chốt vì quá hạn' : dang.auto === 2 ? ', quản lý đặt số' : '') + '</small></div>' + (dang.st === 'gui' ? t && t.dat ? '<span class="ck-p g">Đã đạt</span>' : '<span class="ck-p">Đang chạy</span>' : pv(dang)) + '</div>' + (dang.st === 'gui' ? tien(dang, t ? t.kq : { dt: 0, mon: [] }, true) : '') + (dang.viec.length ? '<p class="ck-t"><b>Hứa làm:</b> ' + esc(dang.viec.join(', ')) + '</p>' : '') + (dang.ly ? '<p class="ck-t"><b>Lý do kỳ trước:</b> ' + esc(dang.ly) + '</p>' : '') + '</div>';
      if (r) h += '<div class="ck-c"><div class="ck-r" style="padding:0 0 6px;min-height:0"><div class="t"><b>Kỳ ' + nua(r.ky, r.den) + '</b><small>Lần ' + r.lan + ' trong tháng' + '</small></div>' + nhan(r) + '</div>' + tien(r, r.kq) + (r === D.rows.find(x => x.st === 'dat' || x.st === 'truot') ? '<button type="button" class="ck-lk" data-ck="sua" data-v="' + r.ky + '">Số sai? Tính lại là đạt</button>' : '') + '</div>';
      if ((g || l) && D.hoi.length) h += H('Nên hỏi khi gặp') + '<div class="ck-c" style="padding:10px 16px">' + D.hoi.map(x => X('msg', esc(x))).join('') + '</div>';
      if (g) h += H('Sau khi gặp') + '<div class="ck-c"><div class="a3-chips">' + ['Tự làm tiếp'].concat(g5.gioi ? ['Nhờ ' + short(g5.gioi) + ' kèm'] : [], ['Đổi khu đứng']).map(x => chip('chon', x, x, chon === x)).join('') + '</div><label class="a3-lb" for="ckG">Đã thống nhất gì?</label><textarea class="a3-ta" id="ckG" rows="3" maxlength="500" style="min-height:84px" placeholder="VD: Mời bảo hiểm ngay lúc khách chọn xong máy">' + esc(val(s.body, '#ckG')) + '</textarea></div>' + btn('gap', 'Đã gặp ' + esc(short(n)), '', ' data-v="' + g.id + '"') + '<p class="ck-f">' + esc(short(n)) + ' cũng thấy nội dung này. App nhắc gặp lại giữa kỳ.</p>';
      else if (l) h += H('Gặp lại giữa kỳ', thu(l.ngay)) + '<div class="ck-c">' + (l.d.gap ? X('msg', esc(l.d.gap.nd)) : '') + '<label class="a3-lb" for="ckG">Tiến độ ra sao?</label><textarea class="a3-ta" id="ckG" rows="2" maxlength="500" style="min-height:70px" placeholder="VD: Đã mời đều, còn yếu chốt bảo hiểm">' + esc(val(s.body, '#ckG')) + '</textarea></div>' + btn('gapl', 'Đã gặp lại', '', ' data-v="' + l.id + '"');
      if (dang && dang.st === 'ql') h += btn('dat', 'Đặt số kỳ này');
      if (D.ngay.length) h += H('Tự chốt số cuối ca') + '<div class="ck-c l">' + D.ngay.map(x => '<div class="ck-r"><div class="t"><b>' + thu(x.day) + ': ' + soT(x.dt) + ' tr</b><small>Mời ' + x.moi + ' khách' + (x.ly ? '. ' + esc(x.ly) : '') + '</small></div></div>').join('') + '</div>';
      const xk = D.xl.filter(x => x !== g && x !== l); if (xk.length) h += H('Đã xử lý') + '<div class="ck-c l">' + xk.map(x => '<button type="button" class="ck-r" data-ck="xl" data-v="' + x.id + '"><span class="ck-u' + (x.st === 'xong' ? ' g' : x.muc === 1 ? ' y' : '') + '">' + x.muc + '</span><span class="t"><b>' + x.t + '</b><small>' + ({ mo: 'Chờ giao', giao: 'Đang làm', goi: 'Đang gọi lại khách', nop: 'Chờ xác nhận', xong: 'Đã xong', lai: 'Chờ gặp lại' }[x.st] || '') + ', ' + thu(x.ngay) + '</small></span>' + ic('chev') + '</button>').join('') + '</div>';
      const cu = D.rows.filter(x => x !== dang && x !== r); if (cu.length) h += H('Các kỳ trước') + '<div class="ck-c l">' + cu.map(kyR).join('') + '</div>';
      if (dang && ['cho', 'ql', 'gui'].indexOf(dang.st) >= 0) h += '<button type="button" class="ck-lk" data-ck="mien">Miễn cam kết kỳ này</button>';
      s.body.innerHTML = h || '<div class="a3-empty">Bạn này chưa có cam kết nào.</div>';
    };
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (!b || !D) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'xl') return xlSheet(v, tai); if (a === 'chon') { chon = chon === v ? '' : v; const o = s.body.querySelector('#ckG'); if (chon && o && !o.value.trim()) o.value = chon + '. '; return ve(); }
      if (a === 'gap' || a === 'gapl') return run(b, async () => { await J('/api/ck/xl', { id: v, a, nd: val(s.body, '#ckG'), chon }); toast('Đã lưu'); s.body.querySelector('#ckG').value = ''; await tai(); veLai(); });
      if (a === 'dat') return datSheet(D.rows[0], tai); if (a === 'sua') return lyDo('Tính lại là đạt', 'Vì sao?', 'Tính là đạt', async ly => { await J('/api/ck/sua', { nv: n, ky: v, ly }); toast('Đã tính là đạt'); tai(); veLai(); }, 'VD: Ảnh Cuối ngày 05/01 đọc thiếu 1 đơn'); if (a === 'mien') return lyDo('Miễn cam kết kỳ này', 'Vì sao miễn?', 'Miễn kỳ này', async ly => { await J('/api/ck/mien', { nv: n, ly }); toast('Đã miễn kỳ này'); tai(); veLai(); });
    });
    tai();
  }
  /** Bảng nhỏ hỏi 1 câu bắt buộc ghi */
  function lyDo(t, hoiT, nut, fn, ph) {
    const s = sheet(t, '<div class="ck-c"><label class="a3-lb" for="ckL">' + hoiT + '</label><textarea class="a3-ta" id="ckL" rows="3" maxlength="300" style="min-height:84px" placeholder="' + esc(ph || '') + '"></textarea></div>' + btn('ok', nut));
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck=ok]'); if (b) run(b, async () => { await fn(val(s.body, '#ckL')); s.close(); }); });
  }
  function datSheet(r, sau) {
    const s = sheet(short(r.nv) + ': đặt số ' + kyT(r)), f = formOf(r, true), ve = () => { const y = s.body.scrollTop; s.body.innerHTML = '<div class="ck-c"><div class="ck-r" style="padding:0;min-height:0"><span class="ck-u">3</span><div class="t"><b>Quản lý đặt số</b><small>' + YEU[r.yeu].charAt(0).toUpperCase() + YEU[r.yeu].slice(1) + ', đặt trước ' + gio(r.han) + ' ' + thu(vn(r.han).slice(0, 10)) + '</small></div></div></div>' + formHtml(r, f, { ql: true }) + btn('luu', 'Đặt số cho ' + esc(short(r.nv))) + '<p class="ck-f">Quá giờ mà chưa đặt thì app lấy mức gợi ý.</p>'; s.body.scrollTop = y; };
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck]'); if (!b) return; if (b.dataset.ck === 'luu') return run(b, async () => { const g = formGui(r, f); await J('/api/ck/dat', { nv: r.nv, dt: g.dt, mon: g.mon }); toast('Đã đặt số cho ' + short(r.nv)); s.close(); if (sau) sau(); veLai(); }); if (formBam(b.dataset.ck, b.dataset.v, r, f, true)) ve(); });
    ve();
  }

  /* ---------- quản lý giao roadshow / tăng ca quan sát ---------- */
  const GIO = { 2: [['09:00', '11:00'], ['15:00', '17:00']], 3: [['08:00', '12:00'], ['14:00', '17:00'], ['18:00', '21:00']] };
  function giaoSheet(id, n, muc, cu, sau) {
    const s = sheet(short(n) + ': ' + MUC[muc].toLowerCase()), f = { ngay: '', tu: '', den: '', khu: '', so: 10, noi: 'minh', stn: '', theo: '', kieu: 'tang' }; let D = null, tay = false;
    const caOf = d => D.lich.find(x => x.d === d) || {}, caT = c => c.c === 'OFF' ? 'nghỉ' : c.c === 'ST' ? 'làm ST khác' : c.r && c.r.length ? c.r.reduce((l, x) => { const z = l[l.length - 1]; if (z && z[1] >= x[0]) z[1] = Math.max(z[1], x[1]); else l.push([x[0], x[1]]); return l; }, []).map(x => gioP(x[0]) + ' đến ' + gioP(x[1])).join(', ') : '', gioP = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0'), ph = t => +t.slice(0, 2) * 60 + +t.slice(3);
    /** Giờ hợp: roadshow nằm trong ca, tăng ca quan sát nằm ngoài ca */
    const hopGio = d => { const c = caOf(d), L = GIO[muc], r = c.r || []; if (!r.length) return L[muc === 2 ? 1 : 0]; return (muc === 2 ? L.find(g => r.some(x => ph(g[0]) >= x[0] && ph(g[1]) <= x[1])) : L.find(g => r.every(x => ph(g[1]) <= x[0] || ph(g[0]) >= x[1]))) || L[0]; };
    const chonNgay = d => { f.ngay = d; if (!tay) { const g = f.kieu === 'doi' && muc === 3 ? GIO[2].find(q => (caOf(d).r || []).some(x => ph(q[0]) >= x[0] && ph(q[1]) <= x[1])) || hopGio(d) : hopGio(d); f.tu = g[0]; f.den = g[1]; } };
    const ve = () => {
      const y = s.body.scrollTop, r = D.rows.find(x => x.st === 'truot') || D.rows[0], x = D.xl.find(z => z.id === id) || {}, c = caT(caOf(f.ngay)), gi = [r.goi.gioi].concat(r.goi.mon.map(m => m.gioi)).filter((v, i, l) => v && v !== n && l.indexOf(v) === i).slice(0, 3), nl = (window.APP3.staff() || []).filter(v => v !== n && gi.indexOf(v) < 0);
      let h = '<div class="ck-c"><div class="ck-r" style="padding:0;min-height:0"><span class="ck-u">' + muc + '</span><div class="t"><b>Chưa đạt lần ' + (x.lan || muc) + ' trong tháng</b><small>' + (r.st === 'truot' ? tomKq(r) : '') + (x.d && x.d.nx && x.d.nx.lai ? '\nLàm lại: ' + esc(x.d.nx.nd) : '') + '</small></div></div></div>';
      if (muc === 3) h += H('Quan sát ở đâu') + '<div class="ck-c"><div class="a3-chips">' + chip('noi', 'minh', 'ST mình', f.noi === 'minh') + chip('noi', 'khac', 'ST khác', f.noi === 'khac') + '</div>' + (f.noi === 'khac' ? '<label class="a3-lb" for="ckST">Siêu thị nào?</label><input class="a3-in" id="ckST" data-f="stn" maxlength="60" autocomplete="off" placeholder="VD: 5 Lê Văn Hiến" value="' + esc(f.stn) + '"><label class="a3-lb" for="ckT">Theo ai (không bắt buộc)</label><input class="a3-in" id="ckT" data-f="theo" maxlength="60" autocomplete="off" value="' + esc(f.theo) + '">' : '<label class="a3-lb">Theo bạn nào?</label><div class="a3-chips">' + gi.map(v => chip('theo', v, short(v), f.theo === v)).join('') + '</div><select class="a3-in" data-f="theo" aria-label="Chọn bạn khác" style="margin-top:10px"><option value="">Chọn bạn khác</option>' + nl.map(v => '<option' + (f.theo === v ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>') + '</div>' + H('Tính giờ') + '<div class="ck-c"><div class="a3-chips">' + chip('kieu', 'tang', 'Tăng ca', f.kieu === 'tang') + chip('kieu', 'doi', 'Đổi 1 ca trong lịch', f.kieu === 'doi') + '</div></div>';
      h += H('Ngày giờ') + '<div class="ck-c"><div class="a3-chips">' + D.lich.slice(0, 7).map(z => chip('ngayg', z.d, z.d === D.nay ? 'Hôm nay' : thu(z.d), f.ngay === z.d)).join('') + '</div><div class="ck-2" style="margin-top:12px"><div><label class="a3-lb" for="ckTu">Từ</label><input class="a3-in" type="time" id="ckTu" data-f="tu" value="' + f.tu + '"></div><div><label class="a3-lb" for="ckDen">Đến</label><input class="a3-in" type="time" id="ckDen" data-f="den" value="' + f.den + '"></div></div><p class="ck-t">' + (c ? 'Lịch của ' + esc(short(n)) + ' ' + thu(f.ngay) + ': <b>' + c + '</b>.' : 'Chưa có lịch của ' + esc(short(n)) + ' ngày này.') + '</p></div>';
      if (muc === 2) h += H('Khu đi') + '<div class="ck-c"><div class="a3-chips">' + D.khu.map(k => chip('khu', k, k, f.khu === k)).join('') + '</div><input class="a3-in" data-f="khu" maxlength="60" autocomplete="off" aria-label="Khu khác" placeholder="Hoặc ghi khu khác" value="' + esc(D.khu.indexOf(f.khu) < 0 ? f.khu : '') + '" style="margin-top:10px"></div>' + H('Số khách phải tìm') + '<div class="ck-c"><div class="ck-s"><button type="button" data-ck="so-" aria-label="Bớt 1 khách">' + TRU + '</button><div>' + f.so + '<small>khách</small></div><button type="button" data-ck="so+" aria-label="Thêm 1 khách">' + ic('plus') + '</button></div><p class="ck-t">Có tên, số điện thoại và món cần. Khách tự vào danh sách Khách hàng của Tờ rơi.</p></div>';
      h += H(esc(short(n)) + (muc === 2 ? ' báo xong khi có' : ' phải làm trong ca')) + '<div class="ck-c" style="padding:10px 16px">' + (muc === 2 ? X('users', 'Đủ số khách đã lưu') + X('cam', '3 ảnh tại khu đi') + X('tel', 'Gọi lại hết khách trong 24 giờ') : X('eye', 'Theo 1 khách từ lúc vào tới lúc ra') + X('clip', 'Ghi 3 câu mời khách học được') + X('msg', 'Tự tư vấn 2 khách, về tư vấn thử cho quản lý')) + '</div>';
      s.body.innerHTML = h + btn('luu', (cu ? 'Đổi lịch cho ' : 'Giao cho ') + esc(short(n))) + '<button type="button" class="ck-lk" data-ck="huy">Bỏ việc này</button>'; s.body.scrollTop = y;
    };
    s.body.addEventListener('input', e => { const k = e.target.dataset.f; if (!k) return; f[k] = e.target.value; if (k === 'tu' || k === 'den') tay = true; if (k === 'khu') s.body.querySelectorAll('[data-ck=khu]').forEach(b => b.classList.toggle('on', b.dataset.v === f.khu)); });
    s.body.addEventListener('change', e => { if (e.target.tagName === 'SELECT') ve(); });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (!b || !D) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'luu') return run(b, async () => { await J('/api/ck/xl', Object.assign({ id, a: 'giao' }, f)); toast('Đã giao cho ' + short(n)); s.close(); if (sau) sau(); veLai(); });
      if (a === 'huy') return lyDo('Bỏ việc này', 'Vì sao bỏ?', 'Bỏ việc này', async nd => { await J('/api/ck/xl', { id, a: 'huy', nd }); toast('Đã bỏ'); setTimeout(() => s.close(), 200); if (sau) sau(); veLai(); });
      if (a === 'ngayg') chonNgay(v); else if (a === 'so+') f.so = Math.min(50, f.so + 1); else if (a === 'so-') f.so = Math.max(1, f.so - 1); else if (a === 'noi') { f.noi = v; f.theo = v === 'minh' ? f.goc : ''; } else if (a === 'kieu') { f.kieu = v; tay = false; chonNgay(f.ngay); } else f[a] = v;
      ve();
    });
    J('/api/ck/nv?n=' + encodeURIComponent(n)).then(r => {
      D = r; if (!D.rows.length) throw new Error('Không có cam kết của bạn này.'); const g = (D.rows.find(x => x.st === 'truot') || D.rows[0]).goi; f.so = D.khach; f.khu = muc === 2 ? D.khu[0] || '' : ''; f.goc = f.theo = muc === 3 ? g.gioi || '' : '';
      if (cu) { Object.assign(f, cu.d); f.goc = f.theo; tay = true; f.ngay = cu.ngay < D.nay ? D.nay : cu.ngay; } else { const h = +vn(Date.now()).slice(11, 13), l = D.lich.filter(x => x.d > D.nay || h < 13 && muc === 2); chonNgay((l.find(x => x.c === 'W') || l[0] || D.lich[0]).d); }
      ve();
    }).catch(e => loi(s.body, e));
  }

  /* ---------- 1 việc xử lý: NV làm, quản lý xem ---------- */
  function xlSheet(id, sau) {
    const s = sheet('Cam kết'); let D = null, anh = null, f = { mon: [], goi: '' };
    const nhanX = { mo: ['Chờ giao', 'y'], lai: ['Chờ gặp lại', 'y'], giao: ['Đang làm', 'y'], goi: ['Đang gọi khách', 'y'], nop: ['Chờ xác nhận', 'y'], xong: ['Đã xong', 'g'], huy: ['Đã bỏ', ''] };
    const khR = (k, me) => { const mo = f.goi === k.id; return '<div class="ck-r" style="flex-wrap:wrap"><div class="t"><b>' + esc(k.ten) + '</b><small>' + esc(k.sdt + ', cần ' + k.mon) + (k.goi ? '\nĐã gọi ' + gio(k.goi) + ': ' + esc(k.kq || '') : '') + '</small></div>' + (D.st === 'goi' && me ? k.goi ? '<span class="ck-p g">Đã gọi</span>' : '<a class="a3-btn sm" style="text-decoration:none" href="tel:' + esc(k.sdt) + '" data-ck="tel" data-v="' + k.id + '">' + ic('tel') + 'Gọi</a>' : D.st === 'giao' && me ? '<button type="button" class="a3-btn sec sm" data-ck="khx" data-v="' + k.id + '" aria-label="Bỏ ' + esc(k.ten) + '">Bỏ</button>' : '') + (mo && !k.goi ? '<div class="a3-chips" style="width:100%">' + D.kqG.map(g => chip('kq', g, g)).join('') + '</div>' : '') + '</div>'; };
    const ve = () => {
      const y = s.body.scrollTop, d = D.d, rs = D.muc === 2, me = !D.ql, kh = D.kh, n = nhanX[D.st], xong = kh.filter(k => k.goi).length, giuKh = {}; s.body.querySelectorAll('[data-giu]').forEach(e => { giuKh[e.id] = e.value; });
      const o = (i, t, ph, r) => '<label class="a3-lb" for="' + i + '">' + t + '</label>' + (r ? '<textarea class="a3-ta" data-giu id="' + i + '" rows="' + r + '" maxlength="600" style="min-height:' + (r * 28 + 14) + 'px" placeholder="' + esc(ph) + '">' + esc(giuKh[i] || '') + '</textarea>' : '<input class="a3-in" data-giu id="' + i + '" maxlength="200" autocomplete="off" placeholder="' + esc(ph) + '" value="' + esc(giuKh[i] || '') + '">');
      let h = '<div class="ck-n"><div class="h"><span>' + (d.tu ? thu(D.ngay) + ', ' + d.tu + ' đến ' + d.den : thu(D.ngay)) + '</span><span class="ck-p ' + n[1] + '">' + n[0] + '</span></div><b class="big">' + (rs && d.so ? D.st === 'goi' ? 'Đã gọi ' + xong + '/' + kh.length : kh.length + '/' + d.so + ' khách' : MUC[D.muc]) + '</b><p>' + esc(D.st === 'mo' ? D.muc === 1 ? me ? 'Quản lý sẽ gặp bạn. Chuẩn bị: vì sao chưa đạt, kỳ này sẽ làm gì khác.' : 'Mở hồ sơ để ghi kết quả gặp.' : 'Chờ quản lý chọn ngày giờ.' : rs && d.khu ? (D.st === 'goi' ? 'Gọi hết trước ' + gio(d.hanGoi) + ' ' + thu(vn(d.hanGoi).slice(0, 10)) + '.' : 'Khu ' + d.khu + (D.st === 'giao' ? '. Mỗi khách cần tên, số điện thoại, món cần.' : '.')) : D.muc === 3 && d.noi ? (d.noi === 'khac' ? 'ST ' + d.stn : 'ST mình') + (d.theo ? ', theo ' + short(d.theo) : '') + (d.kieu === 'doi' ? '. Đổi 1 ca trong lịch.' : '. Tăng ca.') : '') + '</p></div>';
      if (d.nx) h += '<div class="ck-c" style="padding:10px 16px">' + X(d.nx.lai ? 'alert' : 'check', '<b>' + esc(d.nx.by) + (d.nx.lai ? ' yêu cầu làm lại: ' : ' xác nhận: ') + '</b>' + esc(d.nx.nd || 'đạt')) + '</div>';
      if (d.gap) h += H('Đã thống nhất') + '<div class="ck-c" style="padding:10px 16px">' + X('msg', esc(d.gap.nd)) + (d.gap2 ? X('msg', esc(d.gap2.nd)) : '') + '</div>';
      if (rs && kh.length) h += H('Khách tìm được', kh.length + '/' + d.so) + '<div class="ck-c l">' + kh.map(k => khR(k, me)).join('') + '</div>';
      if (rs && me && D.st === 'giao') {
        if (kh.length < d.so) h += H('Thêm khách') + '<div class="ck-c"><div class="ck-2"><div>' + o('ckK1', 'Tên khách', 'VD: Anh Tuấn').replace('class="a3-lb"', 'class="a3-lb" style="margin-top:0"') + '</div><div>' + o('ckK2', 'Số điện thoại', '10 số').replace('class="a3-lb"', 'class="a3-lb" style="margin-top:0"').replace('data-giu', 'data-giu inputmode="tel"') + '</div></div><label class="a3-lb">Cần món gì?</label><div class="a3-chips">' + D.can.map(m => chip('kmon', m, m, f.mon.indexOf(m) >= 0)).join('') + '</div>' + o('ckK3', 'Ghi chú', 'VD: Cuối tuần ghé xem') + '<div style="height:12px"></div>' + btn('kh', 'Lưu khách') + '</div>';
        h += H('Ảnh tại khu đi', 'ít nhất 3 ảnh') + '<div class="ck-c"><div id="ckA"></div></div>' + btn('xong', kh.length < d.so ? 'Còn ' + (d.so - kh.length) + ' khách nữa mới báo xong' : 'Báo xong roadshow', '', kh.length < d.so ? ' disabled' : '');
      }
      if (D.muc === 3 && me && D.st === 'giao') h += H('Ghi chép ca quan sát') + '<div class="ck-c">' + [1, 2, 3].map(i => o('ckQ' + i, 'Câu mời khách học được ' + i, i === 1 ? 'VD: Máy này anh dùng thêm bảo hiểm rơi vỡ nhé' : '')).join('') + o('ckQ4', 'Kể 1 khách đã theo từ đầu tới cuối', 'Khách cần gì, bạn bán đã nói gì, kết quả', 3) + o('ckQ5', '2 khách bạn tự tư vấn', 'Kết quả ra sao, được góp ý gì', 3) + '<label class="a3-lb">Ảnh tờ ghi chép hoặc tại quầy</label><div id="ckA"></div></div>' + btn('nop', 'Nộp ghi chép');
      if (d.ghi) h += H('Ghi chép') + '<div class="ck-c" style="padding:10px 16px">' + d.ghi.cau.map(c => X('msg', esc(c))).join('') + X('eye', esc(d.ghi.khach)) + X('user', esc(d.ghi.tv)) + '</div>';
      if (d.anh && d.anh.length && D.st !== 'giao' && D.st !== 'mo') h += H('Ảnh') + '<div class="ck-c" id="ckX">' + Q().anhHtml(d.anh) + '</div>';
      if (D.ql && D.st === 'nop') h += H('Quản lý xác nhận') + '<div class="ck-c">' + (D.muc === 3 ? '<p class="ck-t" style="margin:0 0 10px">Cho ' + esc(short(D.nv)) + ' tư vấn thử 1 khách trước khi xác nhận.</p>' : '') + o('ckO', 'Nhận xét (làm lại thì bắt buộc)', 'VD: Mời tự nhiên hơn, còn thiếu chốt đơn', 2) + '</div><div class="ck-g">' + btn('lamlai', 'Làm lại', 'sec') + btn('ok', 'Đạt') + '</div>';
      if (D.ql && D.muc > 1 && (D.st === 'mo' || D.st === 'giao')) h += btn('giao', D.st === 'mo' ? 'Giao ngày giờ' : 'Đổi lịch', D.st === 'mo' ? '' : 'sec');
      if (D.ql) h += '<button type="button" class="ck-lk" data-ck="nv">Hồ sơ cam kết của ' + esc(short(D.nv)) + '</button>';
      h += H('Lịch sử') + '<div class="ck-c" style="padding:10px 16px">' + D.ls.slice(0, 12).map(l => '<div class="ck-x"><span>' + esc(l) + '</span></div>').join('') + '</div>';
      const cuA = anh && anh.host; s.body.innerHTML = h; s.body.scrollTop = y;
      const A1 = s.body.querySelector('#ckA'); if (A1) { if (cuA) A1.replaceWith(cuA); else { anh = Q().anhBox(A1, 8, '/api/ck/up'); anh.host = A1; } }
      const A2 = s.body.querySelector('#ckX'); if (A2) Q().anhLoad(A2, D.id, '/api/ck/anh');
    };
    const nhan2 = r => { D = r; s.title((D.ql ? short(D.nv) + ': ' + MUC[D.muc].toLowerCase() : MUC[D.muc])); ve(); };
    const gui = (b, o, t, xoa) => run(b, async () => { const r = await J('/api/ck/xl', Object.assign({ id }, typeof o === 'function' ? await o() : o)); if (xoa) s.body.querySelectorAll('[data-giu]').forEach(e => { e.value = ''; }); if (t) toast(t); nhan2(r); if (sau) sau(); veLai(); });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ck]'), xem = e.target.closest('[data-xem]'); if (xem && D) { const im = [...s.body.querySelectorAll('#ckX img')][+xem.dataset.xem]; if (im && im.src) window.open(im.src, '_blank'); return; } if (!b || !D) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'tel') { f.goi = v; setTimeout(ve, 400); return; }
      if (a === 'kmon') { const i = f.mon.indexOf(v); i >= 0 ? f.mon.splice(i, 1) : f.mon.push(v); return ve(); }
      if (a === 'nv') return nvSheet(D.nv); if (a === 'giao') return giaoSheet(D.id, D.nv, D.muc, D.st === 'giao' ? D : null, () => J('/api/ck/xl?id=' + id).then(nhan2).catch(() => {}));
      if (a === 'kh') { const m = f.mon.slice(); return gui(b, { a, ten: val(s.body, '#ckK1'), sdt: val(s.body, '#ckK2'), mon: m, ghi: val(s.body, '#ckK3') }, 'Đã lưu khách', true).then(ok => { if (ok) { f.mon = []; ve(); } }); }
      if (a === 'khx') { if (await hoi({ t: 'Bỏ khách này?', ok: 'Bỏ', danger: true })) gui(b, { a, i: v }); return; }
      if (a === 'kq') { const i = f.goi; f.goi = ''; return gui(b, { a: 'goi', i, kq: v }, 'Đã ghi'); }
      if (a === 'xong' || a === 'nop') { return gui(b, async () => { const ids = await anh.ids(); return a === 'xong' ? { a, anh: ids } : { a, cau: [1, 2, 3].map(i => val(s.body, '#ckQ' + i)), khach: val(s.body, '#ckQ4'), tv: val(s.body, '#ckQ5'), anh: ids }; }, a === 'xong' ? 'Đã báo xong, giờ gọi lại từng khách' : 'Đã nộp ghi chép'); }
      if (a === 'ok' || a === 'lamlai') return gui(b, { a, nd: val(s.body, '#ckO') }, a === 'ok' ? 'Đã xác nhận' : 'Đã yêu cầu làm lại');
    });
    J('/api/ck/xl?id=' + encodeURIComponent(id)).then(nhan2).catch(e => loi(s.body, e));
  }

  /* ---------- cài đặt (quản lý) ---------- */
  function cfgSheet(c) {
    const o = (k, t, g) => '<label class="a3-lb" for="ckc' + k + '">' + t + '</label><input class="a3-in" id="ckc' + k + '" inputmode="numeric" value="' + c[k] + '"><p class="ck-t" style="margin-top:6px">' + g + '</p>';
    const s = sheet('Cài đặt Cam kết', '<div class="ck-c"><div class="a3-chips">' + chip('on', '1', 'Bật', c.on) + chip('on', '0', 'Tắt', !c.on) + '</div>' + o('dt', 'Yếu doanh thu khi dự kiến dưới (%)', 'So với target tháng của từng bạn.') + o('mon', 'Yếu thi đua khi đạt dưới (% số môn)', '33% của 21 môn là dưới 7 môn.') + o('them', 'Mức thấp nhất = sức bán của bạn đó cộng thêm (%)', 'Tính theo trung bình 4 tuần gần nhất, không dưới nửa nhịp target.') + o('khach', 'Số khách phải tìm khi roadshow', 'Quản lý vẫn đổi được lúc giao.') + '</div>' + btn('luu', 'Lưu'));
    let on = c.on ? 1 : 0; s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck]'); if (!b) return; if (b.dataset.ck === 'on') { on = +b.dataset.v; s.body.querySelectorAll('[data-ck=on]').forEach(x => x.classList.toggle('on', +x.dataset.v === on)); return; } run(b, async () => { const d = { on }; ['dt', 'mon', 'them', 'khach'].forEach(k => { d[k] = nhap(val(s.body, '#ckc' + k)); }); await J('/api/ck/cfg', d); toast('Đã lưu'); s.close(); veLai(); }); });
  }

  /** Dòng ở trang Hôm nay của quản lý */
  function row(d) {
    if (!d || !d.ql) return ''; css();
    return '<div class="ck-c l"><button type="button" class="ck-r" data-ck-open=""><span class="ck-u' + (d.viec ? '' : ' g') + '">' + ic('trophy') + '</span><span class="t"><b>Cam kết ' + d.t + '</b><small>' + esc((d.gui < d.n ? 'Đã gửi ' + d.gui + '/' + d.n : d.dat + '/' + d.n + ' bạn đã đạt') + (d.viec ? ', còn việc chờ bạn' : '')) + '</small></span>' + (d.viec ? '<span class="ck-p r">' + d.viec + ' việc</span>' : '') + ic('chev') + '</button></div>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ck-open]'); if (b) open(b.dataset.ckOpen); });
  window.CKT = { open, row };
})();
