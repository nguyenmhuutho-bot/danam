/* So sánh tuần (4.17.0, làm lại 4.147.0): Số liệu › Tuần — biểu đồ 4 tuần của siêu thị, bảng ô màu từng bạn 4 tuần, bảng đạt số từng ngày, rồi ngành hàng + thi đua tuần này vs tuần trước.
   Tuần 7 ngày từ ngày 1 của tháng, so theo trung bình mỗi ngày có số. Tuần chưa đủ 3 ngày: chỉ ghi số, chưa tính tăng giảm (t4[].du).
   Máy chủ app/src/tuan.js (GET /api/tuan?d=, GET /api/tuan/ngay?tu=|den=). Dùng CSS b4kd/b4td/b4c/b4h của b4.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = p => window.APP3.J(p);
  const vn = n => n == null ? '–' : (+n).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const dm = d => d ? +d.slice(8) + '/' + +d.slice(5, 7) : '';
  const rg = w => dm(w.from).split('/')[0] + '–' + dm(w.to);
  const CSS = '<style data-keep id="tucss">' +
    '.tuh{display:flex;align-items:center;gap:8px;margin:0 0 10px}.tuh h2{flex:1;margin:0;text-align:center;font:800 15px "Be Vietnam Pro",sans-serif;color:var(--a-ink)}.tuh h2 small{display:block;font-size:12px;font-weight:600;color:var(--a-mut);margin-top:2px}.tuh button{min-width:40px;min-height:40px}' +
    '.tuk .b4td span{flex-direction:column;gap:2px;font-size:12px}.tuk .b4td span b{font-size:18px}#b4dbSeg button{font-size:13px;white-space:nowrap;padding:0 4px}.tuk .r1 b{font:800 30px/1 "Big Shoulders",sans-serif}.tuk .r1 .ch{margin-left:auto}' +
    '.tuc{display:inline-flex;align-items:center;gap:2px;font:800 14px "Big Shoulders","Be Vietnam Pro",sans-serif;padding:2px 7px;border-radius:9px;white-space:nowrap}.tuc.up{color:#15803D;background:#DCFCE7}.tuc.dn{color:#BE123C;background:#FFE4E6}.tuc.eq{color:var(--a-mut);background:var(--a-bsoft)}' +
    '.tuk .tuc.up{background:rgba(52,211,153,.2);color:#6EE7B7}.tuk .tuc.dn{background:rgba(251,113,133,.22);color:#FDA4AF}.tuk .tuc.eq{background:rgba(255,255,255,.12);color:#fff}' +
    'html[data-theme=dark] .tuc.up{background:rgba(22,163,74,.25);color:#86EFAC}html[data-theme=dark] .tuc.dn{background:rgba(225,29,72,.25);color:#FDA4AF}' +
    '.tut{width:100%;border-collapse:collapse;font-size:13.5px;color:var(--a-ink)}.tut th{font-size:12px;font-weight:800;color:var(--a-mut);text-align:right;padding:8px 10px 6px;letter-spacing:.03em;text-transform:uppercase}.tut th:first-child{text-align:left}' +
    '.tut th.d{text-transform:none;letter-spacing:0;white-space:nowrap}.tut th.d small{display:block;font-size:12px;font-weight:600}' +
    '.tut td{padding:8px 10px;border-top:1px solid var(--a-line);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.tut td:first-child{text-align:left;white-space:normal;font-weight:700;min-width:110px}.tut td small{display:block;font-size:12px;font-weight:600;color:var(--a-mut)}' +
    '.tut tr.me td{background:var(--a-bsoft)}.tut td.b{font-weight:800}.tuw{overflow-x:auto;-webkit-overflow-scrolling:touch}' +
    '.tu4{display:flex;gap:10px;align-items:flex-end;margin-top:10px}.tu4 div{flex:1;min-width:0;text-align:center}.tu4 u{text-decoration:none;font:800 17px/1.2 "Big Shoulders",sans-serif;display:block}.tu4 span{display:block;border-radius:8px 8px 3px 3px;background:rgba(255,255,255,.26)}.tu4 .on span{background:#F5C330}.tu4 .it span{background:none;border:1.5px dashed rgba(255,255,255,.5);border-bottom:0}.tu4 .on.it span{border-color:#F5C330}.tu4 small{display:block;font-size:12px;font-weight:600;margin-top:3px;opacity:.85;white-space:nowrap}.tu4 .on small{opacity:1;font-weight:800}' +
    '.tuk .b4td{margin-top:10px}.tuk .gc{margin:8px 0 0;font-size:12px;font-weight:600;opacity:.88;text-align:center}' +
    '.tut4{padding:12px 10px}.tusm{display:flex;gap:8px;margin:0 2px 10px}.tusm span{flex:1;border-radius:12px;padding:6px 12px;font-size:13.5px;font-weight:700}.tusm b{font:800 22px/1 "Big Shoulders",sans-serif;margin-right:6px}.tusm .x,.tuo.x{background:#DCFCE7;color:#15803D}.tusm .d,.tuo.d{background:#FFE4E6;color:#BE123C}.tuo.v{background:#FEF3C7;color:#8A5A00}' +
    'html[data-theme=dark] .tusm .x,html[data-theme=dark] .tuo.x{background:rgba(22,163,74,.25);color:#86EFAC}html[data-theme=dark] .tusm .d,html[data-theme=dark] .tuo.d{background:rgba(225,29,72,.25);color:#FDA4AF}html[data-theme=dark] .tuo.v{background:rgba(245,195,48,.2);color:#F5D76E}' +
    '.tug{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:3px;color:var(--a-ink);font-variant-numeric:tabular-nums}.tug th{font-size:12px;font-weight:700;color:var(--a-mut);padding:0 0 3px;text-align:center;white-space:nowrap;line-height:1.25}.tug th.on{color:var(--a-ink);font-weight:800}.tug th:first-child,.tug td:first-child{text-align:left}.tug td{padding:0;text-align:center}.tug td:first-child{font-size:13.5px;font-weight:700;line-height:1.2;overflow-wrap:anywhere}.tug tr[data-tnv]{cursor:pointer}.tug tr.me td:first-child{text-decoration:underline;text-underline-offset:3px}' +
    '.tuo{border-radius:10px;background:var(--a-bg);min-height:42px;display:flex;flex-direction:column;justify-content:center;line-height:1.2;font-size:14px;font-weight:700}.tuo small{font-size:12px;font-weight:700}.tuo.m{color:var(--a-mut);font-weight:600}.tuo.m small{font-weight:600}' +
    '.tug.ng{border-spacing:2px 3px}.tug.ng .tuo{font-size:13px;border-radius:8px;letter-spacing:-.2px}.tug .ct td{text-align:left;font-size:12.5px;font-weight:600;color:var(--a-mut);padding:2px 2px 6px;line-height:1.5}.tut4 .ke{margin:10px 2px 0;font-size:12px;font-weight:600;color:var(--a-mut);line-height:1.5}' +
    '.tunh{display:flex;align-items:center;gap:8px;margin:0 0 10px}.tunh button{min-width:44px;min-height:44px}.tunh label{flex:1;justify-content:center;position:relative;overflow:hidden;min-height:44px;display:inline-flex;align-items:center;gap:6px}.tunh label .ic{width:18px;height:18px}.tunh input{position:absolute;inset:0;opacity:0;width:100%;height:100%}.tubd{border-radius:12px;padding:9px 12px;margin:0 2px 10px;font-size:13.5px;font-weight:600;line-height:1.45}' +
    '.tun{margin:-8px 4px 14px;font-size:12px;color:var(--a-mut);font-weight:600}' +
    '</style>';
  const css = () => { if (!document.getElementById('tucss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const pc = (p, unit) => p == null ? '<span class="tuc eq">–</span>' : '<span class="tuc ' + (p > 0 ? 'up' : p < 0 ? 'dn' : 'eq') + '">' + (p > 0 ? '▲' : p < 0 ? '▼' : '') + Math.abs(p) + (unit || '%') + '</span>';
  const pct = v => v == null ? '–' : vn(v) + '%';

  const TH = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], khoang = (a, b) => a.slice(5, 7) === b.slice(5, 7) ? dm(a).split('/')[0] + '–' + dm(b) : dm(a) + ' – ' + dm(b);
  /** Từng bạn 4 tuần: xanh là tăng, đỏ là giảm so với tuần đủ số liền trước. Chạm 1 bạn xem số lượng, thi đua */
  function bangNV(x) {
    const T4 = x.t4; let c = 3; while (c > 0 && !(T4[c].du && x.nv.some(r => r.t4[c].p != null))) c--;
    const P = x.nv.map(r => r.t4[c].p).filter(p => p != null), tr = c && T4.slice(0, c).reverse().find(w => w.du), L = x.nv.slice().sort((a, b) => { const p = a.t4[c].p, q = b.t4[c].p; return (q == null ? -1e9 : q) - (p == null ? -1e9 : p) || (b.b || 0) - (a.b || 0); });
    return '<div class="b4h" data-cps data-cp="Nhân viên theo tuần|Trung bình mỗi ngày (triệu), ' + rg(T4[0]) + ' đến ' + rg(T4[3]) + '"><h2>Nhân viên theo tuần</h2><span>tr/ngày</span></div><div class="b4c tut4">' +
      (P.length ? '<div class="tusm"><span class="x"><b>' + P.filter(p => p > 0).length + '</b>bạn tăng</span><span class="d"><b>' + P.filter(p => p < 0).length + '</b>bạn giảm</span></div>' : '') +
      '<table class="tug"><tr><th style="width:18%">Bạn</th>' + T4.map((w, i) => '<th class="' + (i === 3 ? 'on' : '') + '">' + rg(w) + '</th>').join('') + '</tr>' +
      L.map(r => '<tr data-tnv' + (r.me ? ' class="me"' : '') + '><td>' + esc(r.ten) + '</td>' + r.t4.map(o => {
        if (o.v == null) return '<td><div class="tuo m">–</div></td>';
        return '<td><div class="tuo ' + (!o.du ? 'm' : o.p > 0 ? 'x' : o.p < 0 ? 'd' : '') + '">' + vn(o.v) + (!o.du ? '<small>' + o.n + ' ngày</small>' : o.p == null ? '' : '<small>' + (o.p > 0 ? '▲' : o.p < 0 ? '▼' : '') + Math.abs(o.p) + '%</small>') + '</div></td>'; }).join('') + '</tr>' +
        '<tr class="ct" hidden><td colspan="5">Số lượng mỗi ngày: ' + vn(r.sa) + ' → ' + vn(r.sb) + (r.tb || r.ta ? '<br>Thi đua dự kiến đạt: ' + (r.ta ? r.ta.dat + '/' + r.ta.n : '–') + ' → ' + (r.tb ? r.tb.dat + '/' + r.tb.n : '–') + ' môn' : '') + '</td></tr>').join('') + '</table>' +
      '<p class="ke">' + (tr ? 'Bạn tăng, giảm: tuần ' + rg(T4[c]) + ' so với ' + rg(tr) + '. ' : '') + 'Trung bình chia theo ngày đi làm, không tính ngày OFF. Ô xám có ghi số ngày là chưa đủ để so.' + '</p></div>';
  }
  /** 7 ngày liền, mỗi ngày đạt hay không đạt mức = target tháng ÷ số ngày của tháng */
  function bangNgay(x) {
    const ky = khoang(x.tu, x.den), co = x.ng.filter(d => d.co).length, tron = x.nv.filter(r => r.lam && !r.dat), i1 = window.APP3.ic;
    let h = '<div class="b4h" data-cps data-cp="Đạt số từng ngày|' + ky + ', triệu đồng"><h2>Đạt số từng ngày</h2><span>triệu</span></div><div class="b4c tut4">' +
      '<div class="tunh" data-cpx><button type="button" class="a3-chip" data-tg="-7" aria-label="7 ngày trước"' + (x.tu <= x.dau ? ' disabled' : '') + '>‹</button><label class="a3-chip">' + i1('ca') + '<span>' + ky + '</span><input type="date" aria-label="Chọn ngày bắt đầu" value="' + x.tu + '" min="' + x.dau + '" max="' + x.cuoi + '"></label><button type="button" class="a3-chip" data-tg="7" aria-label="7 ngày sau"' + (x.den >= x.cuoi ? ' disabled' : '') + '>›</button></div>';
    if (!x.nv.length || !co) return h + '<div class="b4e">' + (co ? 'Chưa có số của bạn trong 7 ngày này.' : 'Chưa có số của 7 ngày này.') + '</div></div>';
    if (x.het) h += tron.length ? '<div class="tubd tuo d" style="display:block;min-height:0">' + tron.length + ' bạn không đạt ngày nào: ' + tron.map(r => esc(r.ten)).join(', ') + '</div>' : '<div class="tubd tuo x" style="display:block;min-height:0">Bạn nào cũng có ngày đạt số</div>';
    return h + '<table class="tug ng"><tr><th style="width:17%">Bạn</th>' + x.ng.map(d => '<th>' + TH[d.t] + '<br>' + +d.d.slice(8) + '</th>').join('') + '<th class="on" style="width:14%">Ngày<br>đạt</th></tr>' +
      x.nv.map(r => '<tr data-tnv' + (r.me ? ' class="me"' : '') + '><td>' + esc(r.ten) + '</td>' + r.o.map(o => '<td><div class="tuo ' + (o.k === 'off' || o.k === 'chua' ? 'm' : o.k) + '">' + (o.k === 'chua' ? '' : o.k === 'off' ? (o.v ? Math.round(o.v) : '') + '<small>OFF</small>' : Math.round(o.v)) + '</div></td>').join('') +
        '<td><div class="tuo ' + (!r.lam ? 'm' : !r.dat ? 'd' : '') + '">' + (r.lam ? r.dat + '/' + r.lam + '<small>' + r.p + '%</small>' : '–') + '</div></td></tr>' +
        '<tr class="ct" hidden><td colspan="9">' + (r.lam ? 'Bán ' + vn(r.ban) + ' / ' + vn(r.tg) + ' tr trong ' + r.lam + ' ngày, ' + (r.ban >= r.tg ? 'vượt ' + vn(r.ban - r.tg) : 'thiếu ' + vn(r.tg - r.ban)) + ' tr. Mức mỗi ngày ' + vn(r.tg / r.lam) + ' tr.' : 'Chưa có target để so.') + '</td></tr>').join('') + '</table>' +
      '<p class="ke">Xanh: đạt. Vàng: 80–99%. Đỏ: dưới 80%. Mức mỗi ngày = target tháng chia số ngày của tháng. Ngày OFF không tính.</p></div>';
  }

  function html(x) {
    const W = x.w, P = x.p, st = x.st;
    const nay = !x.canNext, tT = nay ? 'Tuần trước' : 'Tuần ' + P.w, tN = nay ? 'Tuần này' : 'Tuần ' + W.w, cot = '<th class="d">' + tT + '<small>' + rg(P) + '</small></th><th class="d">' + tN + '<small>' + rg(W) + '</small></th>';   // luôn ghi rõ ngày của 2 tuần
    const nTxt = w => w.n + '/' + w.len + ' ngày';
    const cpT = (t, s) => t + '|Tuần ' + W.w + ' (' + rg(W) + ') so với tuần ' + P.w + ' · ' + s;
    let h = '<div class="tuh"><button type="button" class="a3-chip" data-tu="-1" aria-label="Tuần trước">‹</button><h2>Tuần ' + W.w + ' · ' + rg(W) + '<small>so với tuần ' + P.w + ' (' + rg(P) + ')</small></h2>' +
      '<button type="button" class="a3-chip" data-tu="1" aria-label="Tuần sau"' + (x.canNext ? '' : ' disabled') + '>›</button></div>';
    const T4 = x.t4, mot = T4[3], mx = Math.max(1, ...T4.map(w => w.b || 0)), chua = !mot.du, pK = p => chua ? '<span class="tuc eq">–</span>' : pc(p);
    h += '<div class="b4kd tuk"><div class="r1"><small>Doanh số siêu thị · trung bình mỗi ngày</small><b>' + vn(st.b) + '</b><i>tr/ngày</i><span class="ch">' + (chua ? '<span class="tuc eq">mới ' + nTxt(W) + '</span>' : pc(st.p)) + '</span></div>' +
      '<div class="tu4">' + T4.map((w, i) => '<div class="' + (i === 3 ? 'on' : '') + (w.du ? '' : ' it') + '"><u>' + (w.b == null ? '–' : Math.round(w.b)) + '</u><span style="height:' + Math.round((w.b || 0) / mx * 70) + 'px"></span><small>' + rg(w) + '</small></div>').join('') + '</div>' +
      (T4.some(w => !w.du && w.n) ? '<p class="gc">Cột nét đứt: ' + T4.filter(w => !w.du && w.n).map(w => rg(w) + ' mới có ' + w.n + ' ngày').join(', ') + '</p>' : '') +
      (x.dem.b || x.dem.a ? '<div class="b4td"><span>Môn đạt<b>' + (x.dem.b ? x.dem.b.dat + '/' + x.dem.b.n : '–') + '</b>trước ' + (x.dem.a ? x.dem.a.dat + '/' + x.dem.a.n : '–') + '</span>' +
        '<span>Gần đạt<b>' + (x.dem.b ? x.dem.b.gan : '–') + '</b>trước ' + (x.dem.a ? x.dem.a.gan : '–') + '</span><span>Báo động<b>' + (x.dem.b ? x.dem.b.bd : '–') + '</b>trước ' + (x.dem.a ? x.dem.a.bd : '–') + '</span></div>' : '') + '</div>';
    if (!W.n && !P.n) return h + '<div class="b4c"><div class="b4e">Chưa có số của 2 tuần này.<br>Máy lưu số mỗi tối khi có ảnh Realtime cuối ngày (sau 20:00).</div></div>';
    if (x.nv.length) h += bangNV(x);
    h += '<div id="tuNg"></div>';
    if (x.nganh.length) h += '<div class="b4h" data-cps data-cp="' + cpT('Ngành hàng', 'tr/ngày') + '"><h2>Ngành hàng</h2><span>tr/ngày</span></div><div class="b4c tuw"><table class="tut"><tr><th>Ngành</th>' + cot + '<th>±</th></tr>' +
      x.nganh.map(r => '<tr><td>' + esc(r.t) + '</td><td>' + vn(r.a) + '</td><td class="b">' + vn(r.b) + '</td><td>' + pK(r.p) + '</td></tr>').join('') + '</table></div>';
    if (x.td.length) h += '<div class="b4h" data-cps data-cp="' + cpT('Thi đua siêu thị', '% hoàn thành tuần') + '"><h2>Thi đua siêu thị</h2><span>% hoàn thành tuần</span></div><div class="b4c tuw"><table class="tut"><tr><th>Môn</th>' + cot + '<th>±</th></tr>' +
      x.td.map(r => '<tr><td>' + esc(r.t) + '</td><td>' + pct(r.a) + '</td><td class="b">' + pct(r.b) + '</td><td>' + (chua ? pK() : pc(r.d == null ? null : Math.round(r.d), 'đ')) + '</td></tr>').join('') + '</table></div>' +
      '<div class="tun">đ = điểm phần trăm (VD 60% lên 75% = ▲15đ). Môn yếu nhất xếp trên.</div>';
    return h;
  }
  function block(el) {
    css();
    let d = '', lan = 0;
    const veNgay = async q => {
      const b = el.querySelector('#tuNg'), n = ++lan; if (!b) return;
      if (!b.innerHTML) b.innerHTML = '<div class="sk" style="height:260px;border-radius:20px;margin-bottom:18px"></div>';
      try { const y = await J('/api/tuan/ngay' + q); if (n !== lan || !b.isConnected) return; b.innerHTML = bangNgay(y); b._x = y; }
      catch (e) { if (n === lan) b.innerHTML = '<div class="b4c"><div class="b4e">' + esc(e.message) + '</div></div>'; }
    };
    const draw = async () => {
      if (!el.innerHTML) el.innerHTML = '<div class="sk" style="height:180px;border-radius:20px"></div>';
      try { const x = await J('/api/tuan' + (d ? '?d=' + d : '')); el.innerHTML = html(x); el._x = x; veNgay(d ? '?den=' + x.w.to : ''); }
      catch (e) { el.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; }
    };
    const them = (s, n) => { const q = new Date(s + 'T00:00:00Z'); q.setUTCDate(q.getUTCDate() + n); return q.toISOString().slice(0, 10); };
    el.onchange = e => { if (e.target.type === 'date' && e.target.value) veNgay('?tu=' + e.target.value); };
    el.onclick = e => {
      const g = e.target.closest('[data-tg]'), hg = e.target.closest('tr[data-tnv]');
      if (g) { if (!g.disabled) veNgay('?tu=' + them(el.querySelector('#tuNg')._x.tu, +g.dataset.tg)); return; }
      if (hg) { const c = hg.nextElementSibling; c.hidden = !c.hidden; return; }
      const b = e.target.closest('[data-tu]'); if (!b || b.disabled || !el._x) return;
      const x = el._x, back = b.dataset.tu === '-1';
      const t = back ? x.p.from : them(x.w.to, 1);
      d = t; el.innerHTML = ''; draw();
    };
    draw();
    return draw;
  }
  window.TUAN = { block };
})();
