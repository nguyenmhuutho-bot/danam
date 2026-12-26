/* Cam kết doanh thu, thi đua + Kèm cặp (4.98.0): window.CKT = { open(id), row(d) }. Máy chủ app/src/camket.js (/api/ck*), app/src/kem.js (/api/kem*).
   NV: gửi cam kết, xem còn thiếu bao nhiêu, chốt số cuối ca, xem mình đang học gì và tiến bộ tới đâu. Quản lý: 3 mục Cam kết · Kèm cặp · Thay đổi, lập phiếu kèm, chấm 3 buổi.
   open('') Cam kết · open('kem') Kèm cặp · open('do') Thay đổi · open('K…') 1 phiếu kèm. KHÔNG dùng chữ "yếu" ở màn nhân viên. Lớp CSS ck-. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, ''), vn = ms => new Date(ms + 7 * 3600e3).toISOString(), gio = ms => vn(ms).slice(11, 16), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const thu = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + dm(d), nua = (a, b) => thu(a) + ' đến ' + thu(b);
  const kyT = K => new Date(K.ky + 'T00:00:00Z').getUTCDay() === 1 ? 'T2 đến T5' : 'T6 đến CN';
  const them = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const soT = v => String(Math.round((+v || 0) * 10) / 10).replace('.', ','), dvT = (v, sl) => soT(v) + (sl ? ' cái' : ' tr'), nhap = v => { const s = String(v || '').replace(/\s/g, '').replace(',', '.'); return s === '' || isNaN(+s) ? null : +s; };
  const YEU = { dt: 'yếu doanh thu', td: 'yếu thi đua', ca: 'yếu cả hai' }, LY = ['Ít khách', 'Chưa chủ động mời', 'Chưa rành sản phẩm'];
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
.ck-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:16px;background:var(--a-bsoft);margin-bottom:12px}.ck-seg button{min-height:44px;border-radius:13px;font-size:14px;font-weight:700;color:var(--a-ink)}.ck-seg .on{background:var(--ckn);color:var(--cko)}
.ck-3.k{gap:8px}.ck-3 .y{color:#F5C330}.ck-3.k span{display:block;line-height:1.35}
.ck-v{position:relative;overflow:visible}.ck-v u{position:absolute;top:-3px;width:3px;height:14px;border-radius:2px;background:var(--a-ink);box-shadow:0 0 0 1.5px var(--a-card)}
.ck-y{padding:11px 0}.ck-y+.ck-y{border-top:1px solid var(--a-line)}.ck-y b{display:block;font-size:15px;font-weight:700;margin-bottom:8px}.ck-y>div{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.ck-y button{min-height:44px;border-radius:13px;background:var(--a-bsoft);font-size:14px;font-weight:700;color:var(--a-ink)}
.ck-d0{background:#FFE4E8!important;color:#C81E3C!important}.ck-d1{background:#FEF3C7!important;color:#92400E!important}.ck-d2{background:#DCFCE7!important;color:#15803D!important}
html[data-theme=dark] .ck-d0{background:#5F1624!important;color:#FFC9D2!important}html[data-theme=dark] .ck-d1{background:#5B3A0A!important;color:#FDE68A!important}html[data-theme=dark] .ck-d2{background:#14532D!important;color:#BBF7D0!important}
.ck-w{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;align-items:end;margin-top:6px}.ck-w div{text-align:center;font-size:12.5px;font-weight:600;line-height:1.35;color:var(--a-mut)}.ck-w b{display:block;font:800 20px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-ink)}.ck-w i{display:block;margin:5px auto 7px;border-radius:7px 7px 3px 3px;background:#94A3B8}.ck-w .s i{background:var(--ckn)}
.ck-e{display:flex;align-items:center;gap:10px;min-height:44px;font-size:14.5px;font-weight:600}.ck-e+.ck-e{border-top:1px solid var(--a-line)}.ck-e>span:first-child{flex:1;min-width:0}.ck-e em{font:700 18px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-mut);white-space:nowrap}.ck-e em b{color:var(--a-ink);font-weight:800;font-size:20px}.ck-e em b.g{color:var(--a-green)}.ck-e em b.r{color:var(--a-red)}
.ck-j{display:flex;gap:5px;flex:none}.ck-j i{min-width:46px;height:28px;border-radius:8px;display:grid;place-items:center;font-size:12.5px;font-weight:800;font-style:normal;background:var(--a-bsoft);color:var(--a-mut)}
.ck-l .ok i{background:#16A34A;color:#fff}.ck-l .ok{color:var(--a-ink)}.ck-l i .ic{width:17px;height:17px;stroke-width:3}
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
  const KHONG = '<div class="ck-c" style="padding:10px 16px">' + X('users', 'Quản lý xem số bán của bạn, chọn đúng phần còn thiếu để kèm') + X('clock', '2 tuần, 3 buổi, có người dạy trực tiếp') + X('chart', 'App đo số bán trước và sau để thấy bạn tiến bộ tới đâu') + '</div>';
  const goiViec = (g, mon) => mon.map(m => /bảo hiểm/i.test(m.n) ? 'Mời bảo hiểm mọi đơn' : /trả chậm|home/i.test(m.n) ? 'Hỏi trả chậm trước khi báo giá' : /vay/i.test(m.n) ? 'Hỏi vay, mở thẻ mọi khách' : 'Mời ' + m.n + ' cho 5 khách').concat(['Gọi 5 khách cũ', 'Đứng khu đông khách'], g.gioi ? ['Nhờ ' + short(g.gioi) + ' kèm'] : []).filter((x, i, a) => a.indexOf(x) === i);

  /* ---------- form cam kết (NV tự chọn, không dưới mức thấp nhất) ---------- */
  const F = {};
  function formOf(r) {
    const k = r.ky + r.nv, g = r.goi; if (F[k]) return F[k];
    const f = F[k] = { dt: r.yeu === 'td' ? null : g.dt.min, mon: {}, chon: [], viec: [], tu: '', ly: '', lyk: '' };
    if (r.yeu !== 'dt') { g.mon.forEach(m => { f.mon[m.t] = m.min; }); f.chon = g.mon.slice(0, 2).map(m => m.t); }
    return f;
  }
  function formHtml(r, f) {
    const g = r.goi, can = Math.min(2, g.mon.length); let n = 0, h = '';
    const so = (g.dt || {}).min;
    if (r.yeu !== 'td') h += H(++n + '. Doanh thu ' + (g.nl || '') + ' ngày làm') + '<div class="ck-c"><div class="ck-s"><button type="button" data-ck="dt-" aria-label="Bớt 5 triệu"' + (f.dt <= (so || 5) ? ' disabled' : '') + '>' + TRU + '</button><div>' + soT(f.dt) + '<small>triệu</small></div><button type="button" data-ck="dt+" aria-label="Thêm 5 triệu">' + ic('plus') + '</button></div><p class="ck-t">' + 'Thấp nhất <b>' + soT(g.dt.min) + ' tr</b>.' + (g.dt.cu != null ? ' Cùng kỳ tuần trước bán ' + soT(g.dt.cu) + ' tr.' : g.dt.tb ? ' Gần đây mỗi ngày bán khoảng ' + soT(g.dt.tb) + ' tr.' : '') + '</p></div>';
    if (r.yeu !== 'dt') h += H(++n + '. Môn sẽ kéo lên', 'đã chọn ' + f.chon.length + '/' + can) + '<div class="ck-c l">' + g.mon.map(m => { const on = f.chon.indexOf(m.t) >= 0, v = f.mon[m.t]; return '<div class="ck-o' + (on ? ' on' : '') + '"><button type="button" role="checkbox" aria-checked="' + on + '" data-ck="mon" data-v="' + esc(m.t) + '"><span class="k">' + ic('check') + '</span><span class="t"><b>' + esc(m.n) + '</b><small>Dự kiến ' + m.dk + '%, từ ' + dvT(m.min, m.sl) + '</small></span></button>' + (on ? '<div class="ck-q"><button type="button" data-ck="m-" data-v="' + esc(m.t) + '" aria-label="Bớt ' + esc(m.n) + '"' + (v <= m.min + 0.001 ? ' disabled' : '') + '>' + TRU + '</button><b>' + dvT(v, m.sl) + '</b><button type="button" data-ck="m+" data-v="' + esc(m.t) + '" aria-label="Thêm ' + esc(m.n) + '">' + ic('plus') + '</button></div>' : '') + '</div>'; }).join('') + '</div>';
    { const V = goiViec(g, g.mon.filter(m => f.chon.indexOf(m.t) >= 0)); h += H(++n + '. Việc sẽ làm mỗi ngày') + '<div class="ck-c"><div class="a3-chips">' + V.map(v => chip('viec', v, v, f.viec.indexOf(v) >= 0)).join('') + chip('tughi', '', 'Tự ghi', f.tuMo) + '</div>' + (f.tuMo ? '<input class="a3-in" data-f="tu" maxlength="90" autocomplete="off" placeholder="VD: Xin số mọi khách chưa mua" value="' + esc(f.tu) + '" style="margin-top:10px">' : '') + '</div>'; }
    return h;
  }
  /** Bấm trong form: trả true nếu cần vẽ lại */
  function formBam(a, v, r, f) {
    const g = r.goi, m = g.mon.find(x => x.t === v), can = Math.min(2, g.mon.length), b1 = x => Math.round(x * 10) / 10;
    if (a === 'dt+') f.dt += 5; else if (a === 'dt-') f.dt = Math.max(g.dt.min, f.dt - 5);
    else if (a === 'm+') f.mon[v] = b1(f.mon[v] + m.b); else if (a === 'm-') f.mon[v] = Math.max(m.min, b1(f.mon[v] - m.b));
    else if (a === 'mon') { const i = f.chon.indexOf(v); if (i >= 0) f.chon.splice(i, 1); else { if (f.chon.length >= can) f.chon.shift(); f.chon.push(v); } }
    else if (a === 'viec') { const i = f.viec.indexOf(v); i >= 0 ? f.viec.splice(i, 1) : f.viec.push(v); }
    else if (a === 'tughi') f.tuMo = !f.tuMo; else if (a === 'ly') { f.ly = f.ly === v ? '' : v; } else return false;
    return true;
  }
  const formGui = (r, f) => ({ dt: f.dt, mon: f.chon.map(t => ({ t, so: f.mon[t] })), viec: f.viec.filter(v => goiViec(r.goi, r.goi.mon.filter(m => f.chon.indexOf(m.t) >= 0)).indexOf(v) >= 0).concat(f.tuMo && f.tu.trim() ? [f.tu.trim()] : []), ly: f.ly === 'khac' ? f.lyk.trim() : f.ly });

  /* ================= Nhân viên ================= */
  const hocR = L => '<div class="ck-c l">' + L.map(k => '<button type="button" class="ck-r" data-ck="kem" data-v="' + esc(k.hoc ? k.id : 'day') + '"><span class="ck-u' + (k.hoc ? ' g' : ' y') + '">' + ic(k.hoc ? 'chart' : 'users') + '</span><span class="t"><b>' + esc(k.t.replace(/^Buổi kèm \d: /, 'Đang học: ')) + '</b><small>' + (k.nay ? 'Hôm nay có buổi kèm' : 'Xem tiến bộ tới đâu') + '</small></span>' + ic('chev') + '</button>').join('') + '</div>';
  function nvDien(D) {
    const r = D.r, f = formOf(r), t = D.truoc && D.truoc.st === 'truot' ? D.truoc : null;
    let h = '<div class="ck-n"><div class="h"><span>' + nua(r.ky, r.den) + '</span><span class="ck-p y">Hạn ' + gio(r.han) + (vn(r.han).slice(0, 10) === D.nay ? '' : ' ' + thu(vn(r.han).slice(0, 10))) + '</span></div><b class="big">Gửi cam kết</b><p>Tháng này bạn ' + [r.yeu !== 'td' && r.goi.p != null ? 'dự kiến ' + r.goi.p + '% doanh thu' : '', r.yeu !== 'dt' ? 'đạt ' + r.goi.dat + '/' + r.goi.n + ' môn' : ''].filter(Boolean).join(', ') + '.</p></div>';
    if (+D.K.ky.slice(8) <= 7) h = h.replace('Tháng này bạn', 'Tháng trước bạn');
    if (t) h += '<div class="ck-c"><div class="ck-r" style="padding:0 0 6px;min-height:0"><div class="t"><b>Kỳ vừa rồi, ' + kyT(t) + '</b></div>' + nhan(t) + '</div>' + tien(t, t.kq) + '<label class="a3-lb">Vì sao chưa đạt?</label><div class="a3-chips">' + LY.map(x => chip('ly', x, x, f.ly === x)).join('') + chip('ly', 'khac', 'Lý do khác', f.ly === 'khac') + '</div>' + (f.ly === 'khac' ? '<input class="a3-in" data-f="lyk" maxlength="200" autocomplete="off" placeholder="Ghi ngắn lý do" value="' + esc(f.lyk) + '" style="margin-top:10px">' : '') + '</div>';
    return h + formHtml(r, f) + H('Nếu chưa đạt') + KHONG + btn('gui', 'Gửi cam kết') + '<p class="ck-f">Gửi rồi thì không sửa được. Chấm sáng ' + thu(them(r.den, 1)) + '.</p>';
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
    h += '<div class="ck-c">' + tien(r, kq, true) + '<p class="ck-t">' + (ngs.length ? (r.mon.length && kq.den && kq.den !== ngs[ngs.length - 1] ? 'Doanh thu' : 'Số') + ' tính tới hết ' + thu(ngs[ngs.length - 1]) + '.' : 'Chưa có số ngày nào trong kỳ.') + (r.mon.length && kq.den && kq.den !== ngs[ngs.length - 1] ? ' Môn tính tới hết ' + thu(kq.den) + '.' : '') + (r.auto === 1 ? ' Số do app chốt vì quá hạn gửi.' : '') + '</p></div>';
    h += H('Chốt số hôm nay', 'trước khi về') + chotNgay(D);
    if (r.viec.length) h += H('Bạn đã hứa làm mỗi ngày') + '<div class="ck-c" style="padding:10px 16px">' + r.viec.map(v => X('check', esc(v))).join('') + '</div>';
    return h + (D.kem.some(k => k.hoc) ? '' : H('Nếu chưa đạt') + KHONG);
  }
  function nvMain(D) {
    const r = D.r; let h = '', cu = D.cu.filter(k => !(r && r.st === 'cho' && D.truoc && D.truoc.st === 'truot' && k.ky === D.truoc.ky));
    if (D.kem.length) h += H('Kèm cặp') + hocR(D.kem);
    if (!D.chay) h += '<div class="a3-empty">Cam kết chạy từ ' + dm(D.tu) + '/' + D.tu.slice(0, 4) + '.</div>';
    else if (!r || r.st === 'mien') h += '<div class="ck-n"><div class="h"><span>' + nua(D.K.ky, D.K.den) + '</span></div><b class="big">' + (r ? 'Được miễn' : 'Không phải cam kết') + '</b><p>' + (r ? 'Kỳ này bạn không bị chấm.' : 'Doanh thu và thi đua của bạn đang đủ mức.') + '</p></div>';
    else h += r.st === 'cho' ? nvDien(D) : nvTheo(D);
    if (cu.length) h += H('Các kỳ trước') + '<div class="ck-c l">' + cu.map(kyR).join('') + '</div>';
    return h;
  }

  /* ================= Quản lý ================= */
  const pv = r => { const t = r.tam; return t ? t.dat ? '<span class="ck-p g">Đã đạt</span>' : '' : r.st === 'cho' ? '<span class="ck-p y">Chưa gửi</span>' : '<span class="ck-p">Miễn</span>'; };
  function qlMain(D) {
    const V = D.truoc.filter(r => r.st === 'dat' || r.st === 'truot'), R = D.ds.filter(r => r.st !== 'mien'), G = R.filter(r => r.st === 'gui'), cho = R.filter(r => r.st === 'cho'), dat = G.filter(r => r.tam && r.tam.dat).length; let h = '';
    if (!D.on) h += '<div class="a3-empty">Cam kết đang tắt. Bật lại ở Cài đặt.</div>';
    if (R.length) h += '<div class="ck-n"><div class="h"><span>' + nua(D.K.ky, D.K.den) + '</span></div><div class="ck-3"><div><b>' + R.length + '</b><span>Phải cam kết</span></div><div><b class="g">' + dat + '</b><span>Đã đạt</span></div><div><b class="r">' + (R.length - dat) + '</b><span>Chưa đạt</span></div></div></div>';
    else if (D.on) h += '<div class="ck-n"><div class="h"><span>' + (D.chay ? nua(D.K.ky, D.K.den) : 'Kỳ đầu ' + nua(D.tu, them(D.tu, 2))) + '</span></div><b class="big">' + (D.chay ? D.du && D.du.ds.length ? 'Đang chờ số' : 'Chưa có ai' : 'Chạy từ ' + dm(D.tu)) + '</b><p>' + (D.chay ? 'App mở kỳ khi có ảnh cá nhân hết hôm qua, chậm nhất 09:30.' : 'Sáng ' + dm(D.tu) + ' cần up đủ ảnh cá nhân tháng trước.') + '</p></div>';
    if (D.cho) h += '<div class="ck-c"><div class="ck-r" style="padding:0"><span class="ck-u y">' + ic('alert') + '</span><div class="t"><b>Chưa chấm được kỳ trước</b><small>' + esc(D.cho) + '</small></div></div><div style="height:10px"></div>' + btn('cham', 'Chấm bằng số đang có', 'sec') + '</div>';
    if (R.length) {
      h += H('Kỳ này', 'đã bán/cam kết') + '<div class="ck-c l">';
      if (cho.length) h += '<div class="ck-r"><div class="t"><b>Đã gửi ' + G.length + '/' + R.length + '</b><small>Còn ' + esc(cho.map(r => short(r.nv)).join(', ')) + '</small></div>' + btn('nhac', 'Nhắc', 'sec sm') + '</div>';
      h += D.ds.map(r => { const t = r.tam, mo = ' data-ck="nv" data-v="' + esc(r.nv) + '"', dm2 = t ? r.mon.filter((m, i) => t.kq.mon[i] != null && datM(m, t.kq.mon[i])).length : 0; return !t ? '<button type="button" class="ck-r"' + mo + '><span class="t"><b>' + esc(r.nv) + '</b><small>' + YEU[r.yeu] + '</small></span>' + pv(r) + ic('chev') + '</button>' : '<button type="button" class="ck-m ' + (t.dat ? 'g' : 'n') + '" style="display:block;width:100%;min-height:56px;text-align:left;color:var(--a-ink)"' + mo + '><span class="a"><span>' + esc(r.nv) + '</span><small>' + (r.dt == null ? 'chỉ yếu môn' : r.mon.length ? 'môn ' + dm2 + '/' + r.mon.length : '') + '</small><b>' + (r.dt == null ? dm2 + '<i>/' + r.mon.length + ' môn</i>' : soT(t.kq.dt) + '<i>/' + soT(r.dt) + ' tr</i>') + '</b></span><span class="ck-b" style="display:block"><i style="width:' + Math.min(100, Math.round(r.dt == null ? dm2 / (r.mon.length || 1) * 100 : t.kq.dt / r.dt * 100)) + '%"></i></span></button>'; }).join('') + '</div>';
    }
    if (V.length) h += H('Kỳ vừa rồi, ' + kyT(V[0]), V.filter(r => r.st === 'dat').length + '/' + V.length + ' đạt') + '<div class="ck-c l">' + V.map(r => '<button type="button" class="ck-r" data-ck="nv" data-v="' + esc(r.nv) + '"><span class="t"><b>' + esc(r.nv) + '</b><small>' + tomKq(r) + '</small></span>' + nhan(r) + ic('chev') + '</button>').join('') + '</div>';
    if (D.du && D.du.ds.length) h += H(D.chay ? 'Số hiện tại' : 'Nếu tính theo số hôm nay', D.du.day ? 'hết ' + thu(D.du.day) : '') + '<div class="ck-c l">' + D.du.ds.map(x => '<div class="ck-r"><div class="t"><b>' + esc(x.nv) + '</b><small>Dự kiến ' + (x.p == null ? '–' : x.p + '%') + ', đạt ' + x.dat + '/' + x.n + ' môn</small></div><span class="ck-p">' + YEU[x.yeu] + '</span></div>').join('') + '</div>';
    return h + '<button type="button" class="ck-lk" data-ck="cfg">Cài đặt Cam kết</button>';
  }

  /* ================= Kèm cặp ================= */
  const DON = '@don', NHOM = { ro: ['Tăng rõ', 'g'], co: ['Có tăng', 'g'], moi: ['Đã bán được', 'g'], chua: ['Chưa đổi', 'y'], giam: ['Thấp hơn trước', 'r'], it: ['Chưa đủ số', ''] }, len = k => ['ro', 'co', 'moi'].indexOf(k.kq.muc) >= 0;
  const cua = (m, v) => soT(v) + (m === DON || m.mon === DON || m.t === DON ? ' đơn' : m.sl ? ' cái' : ' tr'), tong = b => b.diem.reduce((a, x) => a + x, 0), nhanM = k => { const x = NHOM[k.kq.muc] || NHOM.it; return '<span class="ck-p ' + x[1] + '">' + x[0] + '</span>'; };
  /** Gợi ý dạy gì cho từng nhóm món (chỉ kỹ năng mời khách, không nói giá, không nói thông số máy). Bài học + test 10 câu làm đợt sau */
  const GY = [[/bảo hiểm/i, [['Mời bảo hiểm ngay lúc khách chọn xong máy, đừng đợi tới quầy thu ngân.', 'Mời đủ mọi đơn điện thoại, laptop'], ['Hỏi khách lần gần nhất làm rơi hoặc hư máy tốn bao nhiêu, rồi mới nói bảo hiểm.', 'Kể 1 tình huống rơi máy cho 3 khách']]],
    [/trả chậm|home credit|vay/i, [['Hỏi khách muốn trả một lần hay chia tháng trước khi báo giá.', 'Hỏi câu trả góp với mọi khách'], ['Chia số tiền ra mỗi tháng rồi nói con số đó trước.', 'Tính sẵn 3 mẫu bán chạy ra tiền mỗi tháng']]],
    [/vivo|realme|oppo|tablet|android|điện thoại/i, [['Hỏi khách dùng máy để làm gì nhiều nhất rồi đưa đúng 2 mẫu để so.', 'Đưa máy tận tay cho 5 khách dùng thử'], ['Khách hỏi hãng khác thì so pin, camera, bộ nhớ, không chê hãng khách đang thích.', 'Học kỹ 1 mẫu mỗi ngày']]],
    [/lọc nước/i, [['Hỏi nhà mấy người, nguồn nước máy hay nước giếng, chỗ đặt máy ở đâu.', 'Hỏi đủ 3 câu với mọi khách xem máy'], ['Nói rõ bao lâu thay lõi, ai tới thay, tốn khoảng bao nhiêu mỗi năm.', 'Tập nói phần lõi lọc với 1 bạn trong team']]],
    [/máy lạnh/i, [['Hỏi diện tích phòng, có nắng chiều không, mấy người ngủ rồi mới chọn công suất.', 'Hỏi đủ diện tích phòng với mọi khách'], ['Nói trước phần lắp đặt và vật tư để khách không bất ngờ.', 'Đọc lại bảng vật tư mỗi sáng']]],
    [/đơn|mời khách/i, [['Khách vào 10 giây là chào và hỏi 1 câu mở, không hỏi "cần gì không".', 'Chủ động chào 10 khách'], ['Khách chưa mua thì xin số và hẹn ngày gọi lại.', 'Xin số 3 khách chưa mua']]],
    [/./, [['Hỏi 3 câu trước khi giới thiệu: ai dùng, dùng ở đâu, ngân sách khoảng nào.', 'Hỏi đủ 3 câu với 5 khách'], ['Đưa đúng 2 lựa chọn, nói khác nhau ở đâu rồi hỏi khách nghiêng về máy nào.', 'Mời món này cho 5 khách']]]];
  const gyOf = n => GY.find(x => x[0].test(n))[1];

  /* ---------- đo thay đổi: dùng chung cho quản lý và nhân viên ---------- */
  function thayDoi(k, me) {
    const q = k.kq || {}, B = k.buoi.filter(b => b.at), w = q.tuan || [], mx = Math.max(0.01, ...w.map(v => v || 0)), T = v => v == null ? '–' : soT(v); let h = '';
    if (w.some(v => v != null)) {
      h += '<div class="ck-c"><div class="ck-r" style="padding:0 0 8px;min-height:0"><div class="t"><b>' + (k.mon === DON ? 'Số đơn' : esc(k.n)) + ' mỗi tuần</b><small>' + (q.tr != null && q.sau != null ? 'Trước khi kèm ' + cua(k, q.tr) + ', giờ ' + cua(k, q.sau) + (q.tr > 0 && q.sau > q.tr ? ', gấp ' + soT(q.sau / q.tr) + ' lần' : '') : 'Chưa có số trong lúc kèm') + '</small></div>' + nhanM(k) + '</div><div class="ck-w">' +
        w.map((v, i) => '<div class="' + (i > 1 ? 's' : '') + '"><b>' + T(v) + '</b><i style="height:' + (v == null ? 2 : Math.max(3, Math.round(v / mx * 74))) + 'px"></i>' + ['Trước,<br>tuần 1', 'Trước,<br>tuần 2', 'Đang kèm,<br>tuần 1', 'Đang kèm,<br>tuần 2'][i] + '</div>').join('') + '</div><p class="ck-t">Tính theo tuần 6 ngày làm.' + (q.uoc ? ' Trước khi kèm lấy theo nhịp cả tháng.' : '') + (q.da && Math.abs(q.da - 1) >= 0.1 ? ' Cùng lúc cả team ' + (q.da > 1 ? 'tăng ' : 'giảm ') + Math.round(Math.abs(q.da - 1) * 100) + '%, app đã trừ phần này khi xếp loại.' : '') + (!me && q.hon > 0 && len(k) ? ' Bán thêm khoảng <b>' + cua(k, q.hon) + '</b> so với nhịp cũ.' : '') + (q.muc === 'it' ? ' Cần ít nhất 3 ngày làm có số mới kết luận.' : '') + '</p></div>';
    } else h += '<div class="ck-c"><p class="ck-t" style="margin:0">Chưa đủ số để so. App đo khi có ảnh cá nhân của ngày kèm đầu tiên.</p></div>';
    const E = (t, a, dv, tx) => a ? '<div class="ck-e"><span>' + t + '</span><em>' + soT(a[0]) + ' → <b class="' + (a[1] > a[0] * 1.05 ? 'g' : a[1] < a[0] * 0.95 ? 'r' : '') + '">' + soT(a[1]) + dv + '</b></em></div>' : tx || '', e = (q.diem ? '<div class="ck-e"><span>Điểm tư vấn</span><em>' + (B.length > 1 ? B.map((b, i) => i === B.length - 1 ? '<b class="' + (q.diem[1] > q.diem[0] ? 'g' : q.diem[1] < q.diem[0] ? 'r' : '') + '">' + tong(b) + '/10</b>' : tong(b)).join(' → ') : '<b>' + tong(B[0]) + '/10</b>') + '</em></div>' : '') + (k.mon === DON ? '' : E('Số đơn mỗi tuần', q.don, '')) + E('Tiền mỗi đơn', q.tien, ' tr') + E('Doanh thu mỗi tuần', q.dt, ' tr');
    if (e) h += '<div class="ck-c l">' + e + '</div>';
    if (q.giu && q.giu.v != null) { const g = { giu: ['Giữ được', 'g', 'Tự bán được rồi.'], phan: ['Giảm một phần', 'y', 'Nên xem lại 1 buổi.'], cu: ['Về mức cũ', 'r', 'Nên kèm lại.'] }[q.giu.muc]; h += '<div class="ck-c"><div class="ck-r" style="padding:0;min-height:0"><div class="t"><b>Sau khi hết kèm</b><small>Mỗi tuần ' + cua(k, q.giu.v) + ', tính tới ' + thu(q.giu.den) + (me || !g || !q.giu.xong ? '' : '. ' + g[2]) + '</small></div>' + (q.giu.xong && g ? '<span class="ck-p ' + g[1] + '">' + g[0] + '</span>' : '<span class="ck-p">Đang đo</span>') + '</div></div>'; }
    return h;
  }
  /** 5 ý tư vấn qua từng buổi: mỗi ô 1 buổi */
  const yBuoi = (Y5, B) => B.length ? '<div class="ck-c l">' + Y5.map((t, i) => '<div class="ck-e"><span>' + t + '</span><span class="ck-j">' + B.map(b => '<i class="ck-d' + b.diem[i] + '">' + ['Chưa', 'Được', 'Tốt'][b.diem[i]] + '</i>').join('') + '</span></div>').join('') + '</div>' : '';
  const buoi3 = (k, nay) => { const i0 = k.buoi.findIndex(b => !b.at); return '<div class="ck-c"><div class="ck-l">' + k.buoi.map((b, i) => '<div class="' + (b.at ? 'ok' : i === i0 && k.st === 'dang' ? 'nx' : '') + '"><i>' + (b.at ? ic('check') : i + 1) + '</i>' + thu(b.at ? b.lam || b.ngay : b.ngay) + '<br>' + (b.at ? tong(b) + '/10' : k.st !== 'dang' ? 'Không có' : b.ngay === nay ? 'Hôm nay' : b.ngay < nay ? 'Trễ' : 'Sắp tới') + '</div>').join('') + '</div></div>'; };
  const kemR = (k, me) => { const i = k.buoi.findIndex(b => !b.at), q = k.kq; return '<button type="button" class="ck-r" data-ck="kem" data-v="' + k.id + '"><span class="t"><b>' + (me === true ? '' : esc(short(k.nv)) + ': ') + esc(k.n) + '</b><small>' + (k.st === 'dang' ? 'Bán ' + soT(q.v) + '/' + cua(k, k.so) + ', ' + (i < 0 ? 'đủ 3 buổi' : 'buổi ' + (i + 1) + ' ' + thu(k.buoi[i].ngay)) : 'Đến ' + thu(k.den) + ', ' + { dat: 'đạt mục tiêu', cho: 'chưa đạt, chờ bạn quyết', tiep: 'kèm tiếp vòng sau', thoi: 'đã kết thúc' }[k.st]) + (q.tr != null && q.sau != null ? '\nMỗi tuần ' + soT(q.tr) + ' → ' + cua(k, q.sau) : '') + '</small></span>' + nhanM(k) + ic('chev') + '</button>'; };

  /* ---------- quản lý: Kèm cặp ---------- */
  const moTa = c => c.g.t === DON ? 'Mới ' + soT(c.don) + ' đơn, bằng ' + c.g.pc + '% mức giữa team. Học mời khách trước' : 'Đạt ' + c.g.pc + '% target, team ' + c.g.giua + '%';
  function kemMain(D) {
    const dang = D.ds.filter(k => k.st === 'dang' || k.st === 'cho'), G = {}; D.can.forEach(c => { (G[c.g.t] = G[c.g.t] || []).push(c); }); const chung = Object.values(G).filter(l => l.length > 1), rieng = Object.values(G).filter(l => l.length === 1).map(l => l[0]);
    let h = '<div class="ck-n"><div class="h"><span>' + (D.day ? 'Số bán tới hết ' + thu(D.day) : 'Chưa có số bán') + '</span></div><div class="ck-3 k"><div><b>' + D.can.length + '</b><span>Bạn cần kèm</span></div><div><b class="g">' + dang.length + '</b><span>Đang kèm</span></div><div><b class="y">' + (chung.length + rieng.length) + '</b><span>Buổi nên dạy</span></div></div></div>';
    if (D.viec.length) h += H('Quản lý cần làm', D.viec.length + ' việc') + '<div class="ck-c l">' + D.viec.map((v, i) => '<div class="ck-r"><div class="t"><b>' + esc(short(v.nv)) + ': ' + v.t + '</b><small>' + esc(v.s) + '</small></div>' + btn('viec', v.l, 'sm', ' data-v="' + i + '"') + '</div>').join('') + '</div>';
    const dong = (c, tx) => '<button type="button" class="ck-r" data-ck="nv" data-v="' + esc(c.nv) + '"><span class="t"><b>' + tx + '</b><small>' + moTa(c) + (c.truot ? '\nChưa đạt cam kết kỳ vừa rồi' : !c.yeu.match(/dt|ca/) ? '\nDoanh thu đang đủ, chỉ thiếu môn' : '') + '</small></span>' + ic('chev') + '</button>';
    if (chung.length) h += H('Dạy chung 1 buổi', 'cùng thiếu 1 môn') + chung.map(l => { const g = l[0].g; return '<div class="ck-c"><div class="ck-r" style="padding-top:0"><div class="t"><b>' + esc(g.n) + '</b><small>' + (g.gioi ? 'Giỏi nhất: ' + esc(g.gioi) + (g.gioiP ? ', đạt ' + g.gioiP + '% target' : '') : '') + '</small></div><span class="ck-p y">' + l.length + ' bạn</span></div>' + l.map(c => dong(c, esc(c.nv))).join('') + '<div style="height:8px"></div>' + btn('lap', 'Lập phiếu kèm cho ' + l.length + ' bạn', '', ' data-v="' + esc(g.t) + '"') + '</div>'; }).join('');
    if (rieng.length) h += H('Kèm riêng') + '<div class="ck-c l">' + rieng.map(c => dong(c, esc(c.nv) + ': ' + esc(c.g.t === DON ? 'cách mời khách' : c.g.n))).join('') + '</div>';
    if (dang.length) h += H('Đang kèm') + '<div class="ck-c l">' + dang.map(kemR).join('') + '</div>';
    if (!D.can.length && !dang.length) h += '<div class="a3-empty">' + (D.day ? 'Chưa có bạn nào cần kèm.' : 'Up ảnh cá nhân ở Số liệu để app phân tích.') + '</div>';
    if (D.khac.length) h += H('Xem bạn khác') + '<div class="a3-chips">' + D.khac.map(n => chip('nv', n, n)).join('') + '</div>';
    return h + '<p class="ck-f">Môn gợi ý là môn bạn thiếu nhiều tiền nhất so với mức giữa của team, bỏ qua môn siêu thị đang đủ số.</p>';
  }

  /* ---------- quản lý: Thay đổi (kèm có hiệu quả không) ---------- */
  function doMain(D) {
    const L = D.ds, C = L.filter(k => k.kq.muc && k.kq.muc !== 'it'), T = C.filter(len), giu = L.filter(k => k.kq.giu && k.kq.giu.xong && k.kq.giu.muc), GO = giu.filter(k => k.kq.giu.muc === 'giu'), them = T.filter(k => !k.sl && k.mon !== DON && k.kq.hon > 0).reduce((a, k) => a + k.kq.hon, 0);
    if (!L.length) return '<div class="a3-empty">Chưa kèm bạn nào. Lập phiếu ở mục Kèm cặp, app tự đo trước và sau.</div>';
    let h = '<div class="ck-n"><div class="h"><span>Từ lúc bắt đầu kèm</span></div><div class="ck-3 k"><div><b>' + L.length + '</b><span>Phiếu đã mở</span></div><div><b class="g">' + T.length + (C.length ? '/' + C.length : '') + '</b><span>Phiếu có tiến bộ</span></div><div><b class="y">' + (giu.length ? GO.length + '/' + giu.length : '–') + '</b><span>Giữ được sau 2 tuần</span></div></div>' + (them > 0 ? '<p style="margin-top:10px">Bán thêm khoảng ' + soT(them) + ' tr các môn đã kèm, so với nhịp cũ.</p>' : '') + '</div>';
    const M = {}; C.forEach(k => { const m = M[k.n] = M[k.n] || { n: k.n, t: 0, c: 0 }; m.c++; if (len(k)) m.t++; }); const mm = Object.values(M).sort((a, b) => b.t / b.c - a.t / a.c || b.c - a.c);
    h += H('Từng bạn', 'mỗi tuần, trước → giờ') + '<div class="ck-c l">' + L.map(kemR).join('') + '</div>';
    if (mm.length > 1) h += H('Môn nào kèm có hiệu quả') + '<div class="ck-c l">' + mm.map(m => '<div class="ck-e"><span>' + esc(m.n) + '</span><em><b class="' + (m.t * 2 >= m.c ? 'g' : 'r') + '">' + m.t + '/' + m.c + '</b> tiến bộ</em></div>').join('') + '</div>';
    const Y = L.map(k => k.buoi.filter(b => b.at)).filter(b => b.length > 1); if (Y.length) h += H('Kỹ năng tư vấn', 'trung bình buổi đầu → buổi cuối') + '<div class="ck-c l">' + D.y5.map((t, i) => { const a = Y.reduce((x, b) => x + b[0].diem[i], 0) / Y.length, z = Y.reduce((x, b) => x + b[b.length - 1].diem[i], 0) / Y.length; return '<div class="ck-e"><span>' + t + '</span><em>' + soT(a) + ' → <b class="' + (z > a ? 'g' : z < a ? 'r' : '') + '">' + soT(z) + '/2</b></em></div>'; }).join('') + '</div>';
    return h + '<p class="ck-f">So 2 tuần trước khi kèm với lúc đang kèm, tính theo ngày đi làm. Cả team cùng tăng hoặc giảm thì app trừ ra. Hết kèm 2 tuần, app đo lại xem có giữ được không.</p>';
  }

  /* ---------- form lập phiếu: 1 bạn (trong hồ sơ) hoặc nhiều bạn cùng môn ---------- */
  const buocT = (m, v) => m.sl || m.t === DON ? m.t === DON && v >= 20 ? 5 : 1 : v >= 30 ? 5 : v > 3 ? 1 : 0.5, t2Toi = d => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return them(d, w === 1 ? 7 : (8 - w) % 7); };
  function lapHtml(f, L, D) {   // L = [{nv, m}] · D: qls, nvs, nay
    const m = L[0].m, gi = m.gioi && !L.some(x => x.nv === m.gioi) ? m.gioi : '', ng = D.nvs.filter(n => n !== gi && !L.some(x => x.nv === n));
    return '<label class="a3-lb">Người kèm</label><div class="a3-chips">' + chip('ng', '', 'Quản lý', !f.kem) + D.qls.map(n => chip('ng', n, short(n), f.kem === n)).join('') + (gi ? chip('ng', gi, short(gi) + ', bán tốt món này', f.kem === gi) : '') + '</div><select class="a3-in" data-f="kem" aria-label="Chọn bạn khác kèm" style="margin-top:10px"><option value="">Nhờ bạn khác kèm</option>' + ng.map(n => '<option' + (f.kem === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>' +
      '<label class="a3-lb">Bắt đầu</label><div class="a3-chips">' + chip('tu', D.nay, 'Hôm nay', f.tu === D.nay) + chip('tu', t2Toi(D.nay), thu(t2Toi(D.nay)), f.tu === t2Toi(D.nay)) + '</div>' +
      L.map((x, i) => '<label class="a3-lb">Mục tiêu 2 tuần' + (L.length > 1 ? ' của ' + esc(short(x.nv)) : '') + '</label><div class="ck-s"><button type="button" data-ck="so-" data-v="' + i + '" aria-label="Bớt">' + TRU + '</button><div>' + soT(f.so[x.nv]) + '<small>' + (x.m.t === DON ? 'đơn' : x.m.sl ? 'cái' : 'triệu') + '</small></div><button type="button" data-ck="so+" data-v="' + i + '" aria-label="Thêm">' + ic('plus') + '</button></div><p class="ck-t">Nhịp hiện tại, 2 tuần bán khoảng <b>' + cua(x.m, x.m.truoc) + '</b>. Mức giữa của team là ' + cua(x.m, x.m.kyGiua) + '.' + (x.m.truoc < x.m.kyGiua ? ' App lấy nửa đường.' : '') + '</p>').join('');
  }
  function lapBam(a, v, f, L) { const x = L[+v]; if (a === 'ng') f.kem = v; else if (a === 'tu') f.tu = v; else if (a === 'so+') f.so[x.nv] = Math.round((f.so[x.nv] + buocT(x.m, f.so[x.nv])) * 10) / 10; else if (a === 'so-') { const b = buocT(x.m, f.so[x.nv] - 0.01); f.so[x.nv] = Math.max(b, Math.round((f.so[x.nv] - b) * 10) / 10); } else return false; return true; }
  const lapGui = (f, L, tiep) => J('/api/kem/lap', { nv: L.map(x => x.nv), mon: L[0].m.t, kem: f.kem, tu: f.tu, so: f.so, tiep: tiep || '' });
  function lapSheet(D, L) {
    const s = sheet('Kèm chung: ' + L[0].m.n), f = { kem: '', tu: t2Toi(D.nay), so: {} }; L.forEach(x => { f.so[x.nv] = x.m.so; });
    const ve = () => { const y = s.body.scrollTop; s.body.innerHTML = H('Phiếu kèm 2 tuần', thu(f.tu) + ' đến ' + thu(them(f.tu, 13))) + '<div class="ck-c"><label class="a3-lb">Các bạn học chung</label><div class="a3-chips">' + L.map(x => '<span class="ck-p">' + esc(x.nv) + '</span>').join('') + '</div>' + lapHtml(f, L, D) + '</div>' + btn('luu', 'Bắt đầu kèm ' + L.length + ' bạn'); s.body.scrollTop = y; };
    s.body.addEventListener('change', e => { if (e.target.dataset.f === 'kem') { f.kem = e.target.value; ve(); } });
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck]'); if (!b) return; if (b.dataset.ck === 'luu') return run(b, async () => { await lapGui(f, L); toast('Đã lập phiếu, app báo từng bạn'); s.close(); veLai(); }); if (lapBam(b.dataset.ck, b.dataset.v, f, L)) ve(); });
    ve();
  }

  /* ---------- màn chính ---------- */
  let MAIN = null;
  const veLai = () => { fresh(); if (MAIN) MAIN(); };
  function open(id) {
    css(); if (id && /^K/.test(id)) { kemSheet(id); return; }
    const ql = A().lvl() >= 2; if (!ql && id) { hocSheet(); return; }
    const s = sheet(ql ? 'Cam kết · Kèm cặp' : 'Cam kết'); let D = null, lan = 0, tab = ql ? id || '' : '';
    const seg = () => ql ? '<div class="ck-seg" role="tablist">' + [['', 'Cam kết'], ['kem', 'Kèm cặp'], ['do', 'Thay đổi']].map(x => '<button type="button" role="tab" aria-selected="' + (tab === x[0]) + '" class="' + (tab === x[0] ? 'on' : '') + '" data-ck="tab" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' : '';
    const ve = () => { const y = s.body.scrollTop; s.body.innerHTML = seg() + (!ql ? nvMain(D) : tab === 'kem' ? kemMain(D) : tab === 'do' ? doMain(D) : qlMain(D)); s.body.scrollTop = y; };
    const tai = MAIN = () => { const n = ++lan; return J(tab ? '/api/kem' : '/api/ck').then(r => { if (n !== lan) return; D = r; if (!ql) s.title(r.r && r.r.st === 'cho' ? 'Cam kết ' + kyT(r.K) : 'Cam kết của tôi'); ve(); }).catch(e => { if (n !== lan) return; if (D) toast(e.message, 'err'); else loi(s.body, e); }); };
    s.o.onClose = () => { if (MAIN === tai) MAIN = null; };
    s.body.addEventListener('input', e => { const k = e.target.dataset.f; if (k && D && D.r) formOf(D.r)[k] = e.target.value; });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ck]'); if (!b) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'tab') { if (tab === v) return; tab = v; D = null; s.body.innerHTML = seg() + '<div class="sk" style="height:220px"></div>'; s.body.scrollTop = 0; tai(); return; }
      if (!D) return; if (a === 'kem') return v === 'day' ? hocSheet() : kemSheet(v); if (a === 'nv') return nvSheet(v); if (a === 'cfg') return cfgSheet(D.cfg);
      if (ql && a === 'viec') { const x = D.viec[+v]; return x.k === 'lap' ? nvSheet(x.nv) : x.k === 'buoi' ? kemSheet(x.id, x.i) : kemSheet(x.id); }
      if (a === 'lap') return lapSheet(D, D.can.filter(c => c.g.t === v).map(c => ({ nv: c.nv, m: c.g })));
      if (a === 'nhac') return run(b, async () => { const r = await J('/api/ck/nhac', {}); toast('Đã nhắc ' + r.n + ' bạn'); });
      if (a === 'cham') { if (await hoi({ t: 'Chấm bằng số đang có?', d: 'Ngày hoặc môn chưa có ảnh sẽ tính là 0. Nên up đủ ảnh trước.', ok: 'Chấm luôn', danger: true })) run(b, async () => { await J('/api/ck/cham', {}); toast('Đã chấm xong'); veLai(); }); return; }
      if (a === 'suan') { D.suaNgay = true; return ve(); }
      if (a === 'ngay') return run(b, async () => { await J('/api/ck/ngay', { dt: nhap(val(s.body, '#ckN1')), moi: nhap(val(s.body, '#ckN2')), ly: val(s.body, '#ckN3') }); toast('Đã chốt số hôm nay'); veLai(); });
      if (a === 'gui') { const g = formGui(D.r, formOf(D.r)); if (!g.viec.length) return toast('Chọn ít nhất 1 việc sẽ làm mỗi ngày', 'err'); if (!await hoi({ t: 'Gửi cam kết ' + kyT(D.K) + '?', d: camT({ dt: D.r.yeu === 'td' ? null : g.dt, mon: g.mon.map(m => Object.assign({}, D.r.goi.mon.find(x => x.t === m.t), m)) }) + '. Gửi rồi thì không sửa được.', ok: 'Gửi' })) return; return run(b, async () => { await J('/api/ck/gui', g); toast('Đã gửi cam kết'); s.body.scrollTop = 0; veLai(); }); }
      if (D.r && formBam(a, v, D.r, formOf(D.r))) ve();
    });
    tai();
  }
  /** NV: các phiếu mình học, các bạn mình đang kèm giúp */
  function hocSheet() {
    const s = sheet('Kèm cặp');
    J('/api/kem').then(D => { s.body.innerHTML = (D.hoc.length ? H('Bạn đang học') + '<div class="ck-c l">' + D.hoc.map(k => kemR(k, true).replace('chờ bạn quyết', 'chờ quản lý xem')).join('') + '</div>' : '') + (D.day.length ? H('Bạn đang kèm') + '<div class="ck-c l">' + D.day.map(kemR).join('') + '</div>' : '') || '<div class="a3-empty">Bạn chưa có phiếu kèm nào.</div>'; }).catch(e => loi(s.body, e));
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck=kem]'); if (b) kemSheet(b.dataset.v); });
  }

  /* ---------- quản lý: hồ sơ 1 bạn: mạnh gì, cần học thêm gì, lập phiếu, các kỳ cam kết ---------- */
  function nvSheet(n, tiep) {
    const s = sheet(short(n)); let D = null, f = null, het = false;
    const M = () => D.pt.tat.find(m => m.t === f.mon), chonM = t => { f.mon = t; const m = M(); f.so[n] = m.so; if (f.kem && D.qls.indexOf(f.kem) < 0) f.kem = ''; };
    const tai = () => J('/api/ck/nv?n=' + encodeURIComponent(n)).then(r => { D = r; if (D.pt && !f) { f = { kem: '', tu: t2Toi(D.nay), so: {}, mon: '' }; const c = tiep && D.pt.tat.find(m => m.t === tiep.mon) || D.pt.yeu[0]; if (c) chonM(c.t); if (tiep) f.tu = D.nay; } ve(); }).catch(e => loi(s.body, e));
    const mR = (m, g) => '<div class="ck-m' + (g ? ' g' : '') + '"><div class="a"><span>' + esc(m.n) + '</span><small>' + cua(m, m.v) + '</small><b>' + m.pc + '%</b></div><div class="ck-b ck-v"><i style="width:' + Math.min(100, m.pc) + '%"></i>' + (g ? '' : '<u style="left:' + Math.min(99, m.giua) + '%"></u>') + '</div></div>';
    const ve = () => {
      const y = s.body.scrollTop, P = D.pt, T = D.team || {}, mo = D.kem.find(k => k.st === 'dang' || k.st === 'cho' && !(tiep && tiep.id === k.id)), r = D.rows.find(x => x.st === 'dat' || x.st === 'truot'), dang = D.rows[0] && D.rows[0].den >= D.nay ? D.rows[0] : null, t = dang && D.tam[n]; let h = '';
      const o3 = (v, tx, tm, dv, c) => '<div><b class="' + c + '">' + v + '</b><span>' + tx + '<br>team ' + tm + dv + '</span></div>', mau = (a, b) => a == null || !b ? '' : a >= b ? 'g' : a < b * 0.9 ? 'r' : 'y';
      if (P) {
        if (P.don != null) h += '<div class="ck-n"><div class="h"><span>So với mức giữa của team</span><span>hết ' + thu(P.day) + '</span></div><div class="ck-3 k">' + o3(P.don, 'đơn', T.don, '', mau(P.don, T.don)) + o3(P.tien == null ? '–' : soT(P.tien) + ' tr', 'mỗi đơn', soT(T.tien), ' tr', mau(P.tien, T.tien)) + o3(P.kem == null ? '–' : P.kem + '%', 'bán kèm', T.kem, '%', mau(P.kem, T.kem)) + '</div></div>';
        if (P.manh.length) h += H(P.manh[0].pc >= 100 ? 'Đang mạnh' : 'Bán khá nhất', '% target tháng') + '<div class="ck-c l">' + P.manh.map(m => mR(m, 1)).join('') + '</div>';
        if (P.yeu.length) h += H('Cần học thêm', 'vạch = mức giữa team') + '<div class="ck-c l">' + P.yeu.slice(0, 3).map(m => mR(m)).join('') + '</div>';
      } else h += '<div class="a3-empty">Chưa có số bán của bạn này.</div>';
      if (mo) h += H('Đang kèm') + '<div class="ck-c l">' + kemR(mo) + '</div>';
      else if (P && f && f.mon) {
        const m = M(), L = P.yeu.slice(0, 3); if (L.every(x => x.t !== m.t)) L.push(m);
        h += H(tiep ? 'Kèm tiếp 2 tuần' : 'Phiếu kèm 2 tuần', thu(f.tu) + ' đến ' + thu(them(f.tu, 13))) + '<div class="ck-c"><label class="a3-lb">Môn kèm</label><div class="a3-chips">' + (het ? P.tat : L).map(x => chip('mon', x.t, x.n, x.t === f.mon)).join('') + (het ? '' : chip('het', '', 'Môn khác')) + '</div>' + lapHtml(f, [{ nv: n, m }], D) + '</div>' + btn('luu', 'Bắt đầu kèm') + (D.truot && !tiep ? '<button type="button" class="ck-lk" data-ck="bo" data-v="' + D.truot + '">Kỳ vừa rồi chưa đạt nhưng không cần kèm</button>' : '');
      }
      if (D.hoi.length) h += H('Nên hỏi khi gặp') + '<div class="ck-c" style="padding:10px 16px">' + D.hoi.map(x => X('msg', esc(x))).join('') + '</div>';
      if (dang && dang.st !== 'mien') h += H('Cam kết') + '<div class="ck-c"><div class="ck-r" style="padding:0 0 6px;min-height:0"><div class="t"><b>Kỳ này, ' + nua(dang.ky, dang.den) + '</b><small>' + YEU[dang.yeu].charAt(0).toUpperCase() + YEU[dang.yeu].slice(1) + (dang.auto === 1 ? ', app chốt vì quá hạn' : '') + '</small></div>' + (dang.st === 'gui' ? t && t.dat ? '<span class="ck-p g">Đã đạt</span>' : '<span class="ck-p">Đang chạy</span>' : pv(dang)) + '</div>' + (dang.st === 'gui' ? tien(dang, t ? t.kq : { dt: 0, mon: [] }, true) : '') + (dang.viec.length ? '<p class="ck-t"><b>Hứa làm:</b> ' + esc(dang.viec.join(', ')) + '</p>' : '') + (dang.ly ? '<p class="ck-t"><b>Lý do kỳ trước:</b> ' + esc(dang.ly) + '</p>' : '') + '</div>';
      if (r && r.st === 'truot') h += '<div class="ck-c"><div class="ck-r" style="padding:0 0 6px;min-height:0"><div class="t"><b>Kỳ ' + nua(r.ky, r.den) + '</b><small>Lần ' + r.lan + ' trong tháng</small></div>' + nhan(r) + '</div>' + tien(r, r.kq) + '<button type="button" class="ck-lk" data-ck="sua" data-v="' + r.ky + '">Số sai? Tính lại là đạt</button></div>';
      if (D.ngay.length) h += H('Tự chốt số cuối ca') + '<div class="ck-c l">' + D.ngay.map(x => '<div class="ck-r"><div class="t"><b>' + thu(x.day) + ': ' + soT(x.dt) + ' tr</b><small>Mời ' + x.moi + ' khách' + (x.ly ? '. ' + esc(x.ly) : '') + '</small></div></div>').join('') + '</div>';
      const kc = D.kem.filter(k => k !== mo); if (kc.length) h += H('Đã kèm') + '<div class="ck-c l">' + kc.map(kemR).join('') + '</div>';
      const cu = D.rows.filter(x => x !== dang && !(x === r && r.st === 'truot')); if (cu.length) h += H('Các kỳ trước') + '<div class="ck-c l">' + cu.map(kyR).join('') + '</div>';
      if (dang && ['cho', 'gui'].indexOf(dang.st) >= 0) h += '<button type="button" class="ck-lk" data-ck="mien">Miễn cam kết kỳ này</button>';
      s.body.innerHTML = h; s.body.scrollTop = y;
    };
    s.body.addEventListener('change', e => { if (e.target.dataset.f === 'kem') { f.kem = e.target.value; ve(); } });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (!b || !D) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'kem') return kemSheet(v); if (a === 'het') { het = true; return ve(); } if (a === 'mon') { chonM(v); return ve(); }
      if (a === 'luu') return run(b, async () => { const r = await lapGui(f, [{ nv: n, m: M() }], tiep && tiep.id); toast('Đã lập phiếu kèm ' + short(n)); s.close(); veLai(); setTimeout(() => kemSheet(r.ids[0]), 220); });
      if (a === 'bo') return lyDo('Không cần kèm', 'Vì sao?', 'Bỏ qua kỳ này', async ly => { await J('/api/kem/bo', { nv: n, ky: v, ly }); toast('Đã bỏ qua'); tai(); veLai(); }, 'VD: Nghỉ ốm 2 ngày trong kỳ');
      if (a === 'sua') return lyDo('Tính lại là đạt', 'Vì sao?', 'Tính là đạt', async ly => { await J('/api/ck/sua', { nv: n, ky: v, ly }); toast('Đã tính là đạt'); tai(); veLai(); }, 'VD: Ảnh Cuối ngày 05/01 đọc thiếu 1 đơn');
      if (a === 'mien') return lyDo('Miễn cam kết kỳ này', 'Vì sao miễn?', 'Miễn kỳ này', async ly => { await J('/api/ck/mien', { nv: n, ly }); toast('Đã miễn kỳ này'); tai(); veLai(); });
      if (f && f.mon && lapBam(a, v, f, [{ nv: n, m: M() }])) ve();
    });
    tai();
  }

  /* ---------- 1 phiếu kèm ---------- */
  function kemSheet(id, mo) {
    const s = sheet('Kèm cặp'); let D = null;
    const ve = () => {
      const q = D.kq, me = !D.ql && D.nv === D.me, B = D.buoi.filter(b => b.at), i = D.buoi.findIndex(b => !b.at), c = B[B.length - 1], con = Math.round((Date.parse(D.den) - Date.parse(D.nay)) / 864e5) + 1, ten = esc(short(D.nv)); let h = '';
      s.title(me ? (D.st === 'dang' ? 'Đang học: ' : 'Đã học: ') + D.n : short(D.nv) + ': ' + D.n);
      h += '<div class="ck-n"><div class="h"><span>' + nua(D.tu, D.den) + (D.vong > 1 ? ', vòng ' + D.vong : '') + '</span><span class="ck-p ' + { dang: '', cho: 'y', dat: 'g' }[D.st] + '">' + (D.st === 'dang' ? D.tu > D.nay ? 'Từ ' + thu(D.tu) : con > 0 ? 'Còn ' + con + ' ngày' : 'Chờ số cuối' : { cho: 'Chưa đạt', dat: 'Đạt mục tiêu', tiep: 'Kèm tiếp', thoi: 'Đã kết thúc', huy: 'Đã bỏ' }[D.st]) + '</span></div><b class="big">' + (D.mon === DON ? 'Được ' : 'Đã bán ') + cua(D, q.v || 0) + '</b><p>' + (q.tr != null ? 'Trước khi kèm, 2 tuần ' + (me ? 'bạn' : ten) + ' bán khoảng ' + cua(D, q.tr * 2) + '.' : 'Đang chờ số bán.') + (q.den ? ' Số tính tới hết ' + thu(q.den) + '.' : '') + '</p><div class="ck-b" style="background:rgba(255,255,255,.2);margin:12px 0 6px"><i style="background:#F5C330;width:' + Math.min(100, Math.round((q.v || 0) / D.so * 100)) + '%"></i></div><p style="font-size:13px;font-weight:600;color:#C9D2E8">Mục tiêu ' + cua(D, D.so) + '. ' + (D.kem ? esc(short(D.kem)) + ' kèm' : 'Quản lý kèm') + '</p></div>';
      if (D.ql && D.st === 'dang' && i >= 0) h += btn('buoi', 'Chấm buổi ' + (i + 1) + (D.buoi[i].ngay === D.nay ? ' hôm nay' : ''), D.buoi[i].ngay > D.nay ? 'sec' : '', ' data-v="' + i + '"') + '<button type="button" class="ck-lk" data-ck="doi" data-v="' + i + '">Dời buổi ' + (i + 1) + ', đang hẹn ' + thu(D.buoi[i].ngay) + '</button>';
      if (D.ql && D.st === 'cho') h += '<div class="ck-c"><p class="ck-t" style="margin:0 0 10px">Hết 2 tuần, còn thiếu ' + cua(D, Math.max(0, D.so - (q.v || 0))) + '. ' + (len(D) ? 'Có tiến bộ, nên kèm thêm 1 vòng.' : 'Chưa thấy đổi, thử đổi người kèm hoặc đổi môn.') + '</p><div class="ck-g">' + btn('ket', 'Kết thúc', 'sec') + btn('tiep', 'Kèm tiếp') + '</div></div>';
      if (c && D.st === 'dang') h += H('Luyện mỗi ngày') + '<div class="ck-c" style="padding:10px 16px">' + X('check', esc(c.luyen)) + '</div>';
      if (B.length) h += H(me ? 'Quản lý đã dạy' : 'Đã dạy') + '<div class="ck-c l">' + B.map((b, j) => '<' + (D.ql ? 'button type="button" data-ck="buoi" data-v="' + j + '"' : 'div') + ' class="ck-r"><span class="t"><b>Buổi ' + (j + 1) + ', ' + thu(b.lam || b.ngay) + '</b><small>' + esc(b.day + (D.ql && b.ly.length ? '\nVướng: ' + b.ly.join(', ') : '')) + '</small></span><span class="ck-p">' + tong(b) + '/10</span>' + (D.ql ? ic('chev') + '</button>' : '</div>')).join('') + '</div>';
      h += H('Thay đổi', 'trước và sau khi kèm') + thayDoi(D, me);
      h += H('3 buổi kèm', 'điểm tư vấn') + buoi3(D, D.nay); if (B.length) h += H('Từng kỹ năng', B.length > 1 ? 'buổi 1 → buổi ' + B.length : '') + yBuoi(D.y5, B);
      if (me && D.manh.length) h += H('Bạn đang mạnh') + '<div class="ck-c"><div class="a3-chips">' + D.manh.map(x => '<span class="ck-p g">' + esc(x) + '</span>').join('') + '</div></div>';
      if (me) h += '<p class="ck-f">Chưa đạt mục tiêu thì học tiếp, không bị phạt.</p>';
      if (D.ql) h += '<button type="button" class="ck-lk" data-ck="nv">Hồ sơ của ' + ten + '</button>' + (D.st === 'dang' ? '<div class="ck-g">' + btn('ket', 'Kết thúc sớm', 'sec sm') + btn('huy', 'Lập nhầm, bỏ', 'sec sm') + '</div>' : '') + H('Lịch sử') + '<div class="ck-c" style="padding:10px 16px">' + D.ls.map(l => '<div class="ck-x"><span>' + esc(l) + '</span></div>').join('') + '</div>';
      const y = s.body.scrollTop; s.body.innerHTML = h; s.body.scrollTop = y;
    };
    const nhan2 = r => { D = r; ve(); }, tai = () => J('/api/kem/ct?id=' + encodeURIComponent(id)).then(nhan2);
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (!b || !D) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'nv') return nvSheet(D.nv); if (a === 'buoi') return buoiSheet(D, +v, r => { nhan2(Object.assign(r, { me: D.me, manh: D.manh })); veLai(); }); if (a === 'tiep') { const k = D; s.close(); return setTimeout(() => nvSheet(k.nv, k), 220); }
      if (a === 'ket' || a === 'huy') return lyDo(a === 'huy' ? 'Bỏ phiếu lập nhầm' : 'Kết thúc kèm', 'Lý do', a === 'huy' ? 'Bỏ phiếu này' : 'Kết thúc', async ly => { await J('/api/kem/ket', { id, a, ly }); toast(a === 'huy' ? 'Đã bỏ phiếu' : 'Đã kết thúc'); veLai(); if (a === 'huy') setTimeout(() => s.close(), 220); else await tai(); });
      if (a === 'doi') { const s2 = sheet('Dời buổi ' + (+v + 1), '<div class="ck-c"><label class="a3-lb" for="ckD">Ngày mới</label><input class="a3-in" type="date" id="ckD" value="' + D.buoi[+v].ngay + '" min="' + D.nay + '" max="' + them(D.den, 3) + '"></div>' + btn('ok', 'Dời buổi')); s2.body.addEventListener('click', x => { const c = x.target.closest('[data-ck=ok]'); if (c) run(c, async () => { const r = await J('/api/kem/doi', { id, i: +v, ngay: val(s2.body, '#ckD') }); nhan2(Object.assign(r, { me: D.me, manh: D.manh })); toast('Đã dời'); s2.close(); veLai(); }); }); }
    });
    tai().then(() => { if (mo != null && D.ql && D.st === 'dang') buoiSheet(D, mo, r => { nhan2(Object.assign(r, { me: D.me, manh: D.manh })); veLai(); }); }).catch(e => loi(s.body, e));
  }
  /** Chấm 1 buổi: vì sao chưa bán được, 5 ý tư vấn, đã dạy gì, luyện gì */
  function buoiSheet(D, i, sau) {
    const s = sheet(short(D.nv) + ': buổi ' + (i + 1)), x = D.buoi[i], tr = D.buoi[i - 1], f = { diem: x.diem ? x.diem.slice() : D.y5.map(() => -1), ly: (x.ly || []).slice(), day: x.day || '', luyen: x.luyen || (tr && tr.luyen) || '', khac: '' }, kh = f.ly.filter(v => D.ly5.indexOf(v) < 0); f.mo = kh.length > 0; f.khac = kh.join(', '); f.ly = f.ly.filter(v => D.ly5.indexOf(v) >= 0);
    const ve = () => {
      const y = s.body.scrollTop, du = f.diem.every(v => v >= 0), t = f.diem.reduce((a, v) => a + Math.max(0, v), 0), n = D.buoi[i + 1];
      s.body.innerHTML = '<div class="ck-n"><div class="h"><span>' + esc(D.n) + '</span><span>' + thu(x.at ? x.lam || x.ngay : D.nay) + '</span></div><b class="big">' + (du ? t + '/10 điểm' : 'Chấm tư vấn') + '</b><p>' + (tr && tr.at ? 'Buổi ' + i + ' được ' + tong(tr) + '/10.' + (du ? t > tong(tr) ? ' Tăng ' + (t - tong(tr)) + ' điểm.' : t < tong(tr) ? ' Giảm ' + (tong(tr) - t) + ' điểm.' : ' Chưa đổi.' : ' Xem ' + esc(short(D.nv)) + ' tư vấn 1 khách rồi chấm lại.') : 'Xem ' + esc(short(D.nv)) + ' tư vấn 1 khách rồi chấm. Buổi 2 và 3 chấm lại để so.') + '</p></div>' +
        H(i ? 'Còn vướng gì?' : 'Vì sao chưa bán được?') + '<div class="ck-c"><div class="a3-chips">' + D.ly5.map(v => chip('ly', v, v, f.ly.indexOf(v) >= 0)).join('') + chip('khac', '', 'Lý do khác', f.mo) + '</div>' + (f.mo ? '<input class="a3-in" data-f="khac" maxlength="60" autocomplete="off" placeholder="Ghi ngắn" value="' + esc(f.khac) + '" style="margin-top:10px">' : '') + '</div>' +
        H('Chấm tư vấn') + '<div class="ck-c l">' + D.y5.map((t2, j) => '<div class="ck-y"><b>' + t2 + '</b><div>' + ['Chưa', 'Được', 'Tốt'].map((z, v) => '<button type="button" data-ck="d" data-v="' + j + v + '" aria-pressed="' + (f.diem[j] === v) + '" class="' + (f.diem[j] === v ? 'ck-d' + v : '') + '">' + z + '</button>').join('') + '</div></div>').join('') + '</div>' +
        H('Kỹ năng đã dạy') + '<div class="ck-c"><textarea class="a3-ta" data-f="day" rows="3" maxlength="500" style="min-height:84px" aria-label="Kỹ năng đã dạy" placeholder="Bạn đã chỉ cách nói, cách hỏi nào?">' + esc(f.day) + '</textarea><label class="a3-lb">Gợi ý cho ' + esc(D.n) + '</label><div class="ck-gy">' + gyOf(D.n).map((g, j) => '<button type="button" class="ck-r" data-ck="gy" data-v="' + j + '"><span class="t"><small style="margin:0;color:var(--a-ink)">' + esc(g[0]) + '</small></span>' + ic('plus') + '</button>').join('') + '</div><label class="a3-lb" for="ckLu">Bạn tự luyện mỗi ngày</label><input class="a3-in" id="ckLu" data-f="luyen" maxlength="200" autocomplete="off" placeholder="VD: Mời đủ mọi đơn điện thoại" value="' + esc(f.luyen) + '"></div>' +
        btn('luu', x.at ? 'Lưu lại buổi ' + (i + 1) : 'Lưu buổi ' + (i + 1)) + (n ? '<p class="ck-f">Buổi ' + (i + 2) + ': ' + thu(n.ngay) + '. Trùng ngày OFF thì app dời sang ngày làm kế tiếp.</p>' : '<p class="ck-f">Buổi cuối. Hết ' + thu(D.den) + ' app chốt kết quả.</p>'); s.body.scrollTop = y;
    };
    s.body.addEventListener('input', e => { const k = e.target.dataset.f; if (k) f[k] = e.target.value; });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-ck]'); if (!b) return; const a = b.dataset.ck, v = b.dataset.v;
      if (a === 'd') f.diem[+v[0]] = +v[1]; else if (a === 'ly') { const j = f.ly.indexOf(v); j >= 0 ? f.ly.splice(j, 1) : f.ly.push(v); } else if (a === 'khac') f.mo = !f.mo;
      else if (a === 'gy') { const g = gyOf(D.n)[+v]; if (f.day.indexOf(g[0]) < 0) f.day = (f.day.trim() ? f.day.trim() + '\n' : '') + g[0]; if (!f.luyen.trim()) f.luyen = g[1]; }
      else if (a === 'luu') { if (f.diem.some(z => z < 0)) return toast('Chấm đủ 5 ý', 'err'); return run(b, async () => { const r = await J('/api/kem/buoi', { id: D.id, i, diem: f.diem, ly: f.ly.concat(f.mo && f.khac.trim() ? [f.khac.trim()] : []), day: f.day, luyen: f.luyen }); toast('Đã lưu buổi ' + (i + 1)); sau(r); s.close(); }); }
      ve();
    });
    ve();
  }
  /** Bảng nhỏ hỏi 1 câu bắt buộc ghi */
  function lyDo(t, hoiT, nut, fn, ph) {
    const s = sheet(t, '<div class="ck-c"><label class="a3-lb" for="ckL">' + hoiT + '</label><textarea class="a3-ta" id="ckL" rows="3" maxlength="300" style="min-height:84px" placeholder="' + esc(ph || '') + '"></textarea></div>' + btn('ok', nut));
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck=ok]'); if (b) run(b, async () => { await fn(val(s.body, '#ckL')); s.close(); }); });
  }
  /* ---------- cài đặt (quản lý) ---------- */
  function cfgSheet(c) {
    const o = (k, t, g) => '<label class="a3-lb" for="ckc' + k + '">' + t + '</label><input class="a3-in" id="ckc' + k + '" inputmode="numeric" value="' + c[k] + '"><p class="ck-t" style="margin-top:6px">' + g + '</p>';
    const s = sheet('Cài đặt Cam kết', '<div class="ck-c"><div class="a3-chips">' + chip('on', '1', 'Bật', c.on) + chip('on', '0', 'Tắt', !c.on) + '</div>' + o('dt', 'Yếu doanh thu khi dự kiến dưới (%)', 'So với target tháng của từng bạn.') + o('mon', 'Yếu thi đua khi đạt dưới (% số môn)', '33% của 21 môn là dưới 7 môn.') + o('them', 'Mức thấp nhất = sức bán của bạn đó cộng thêm (%)', 'Tính theo trung bình 4 tuần gần nhất, không dưới nửa nhịp target.') + '</div>' + btn('luu', 'Lưu'));
    let on = c.on ? 1 : 0; s.body.addEventListener('click', e => { const b = e.target.closest('[data-ck]'); if (!b) return; if (b.dataset.ck === 'on') { on = +b.dataset.v; s.body.querySelectorAll('[data-ck=on]').forEach(x => x.classList.toggle('on', +x.dataset.v === on)); return; } run(b, async () => { const d = { on }; ['dt', 'mon', 'them'].forEach(k => { d[k] = nhap(val(s.body, '#ckc' + k)); }); await J('/api/ck/cfg', d); toast('Đã lưu'); s.close(); veLai(); }); });
  }

  /** Dòng ở trang Hôm nay của quản lý */
  function row(d) {
    if (!d || !d.ql) return ''; css();
    const kem = d.viec || !d.n; return '<div class="ck-c l"><button type="button" class="ck-r" data-ck-open="' + (kem ? 'kem' : '') + '"><span class="ck-u' + (d.viec ? '' : ' g') + '">' + ic(kem ? 'chart' : 'trophy') + '</span><span class="t"><b>' + (kem ? 'Kèm cặp' : 'Cam kết ' + d.t) + '</b><small>' + esc([d.n ? kem ? 'Cam kết ' + d.dat + '/' + d.n + ' đạt' : d.gui < d.n ? 'Đã gửi ' + d.gui + '/' + d.n : d.dat + '/' + d.n + ' bạn đã đạt' : '', d.kem ? 'đang kèm ' + d.kem + ' bạn' : ''].filter(Boolean).join(', ').replace(/^đ/, 'Đ') || 'Có bạn chưa đạt cam kết') + '</small></span>' + (d.viec ? '<span class="ck-p r">' + d.viec + ' việc</span>' : '') + ic('chev') + '</button></div>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ck-open]'); if (b) open(b.dataset.ckOpen); });
  window.CKT = { open, row };
})();
