/* So sánh tuần (4.17.0): Số liệu › Tuần — tuần này vs tuần trước (tuần 7 ngày từ ngày 1 của tháng), theo trung bình mỗi ngày có số.
   Máy chủ app/src/tuan.js (GET /api/tuan?d=). Dùng CSS b4kd/b4td/b4c/b4h của b4.js. */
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
    '.tun{margin:-8px 4px 14px;font-size:12px;color:var(--a-mut);font-weight:600}' +
    '</style>';
  const css = () => { if (!document.getElementById('tucss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const pc = (p, unit) => p == null ? '<span class="tuc eq">–</span>' : '<span class="tuc ' + (p > 0 ? 'up' : p < 0 ? 'dn' : 'eq') + '">' + (p > 0 ? '▲' : p < 0 ? '▼' : '') + Math.abs(p) + (unit || '%') + '</span>';
  const pct = v => v == null ? '–' : vn(v) + '%';

  function html(x) {
    const W = x.w, P = x.p, st = x.st;
    const nay = !x.canNext, tT = nay ? 'Tuần trước' : 'Tuần ' + P.w, tN = nay ? 'Tuần này' : 'Tuần ' + W.w, cot = '<th class="d">' + tT + '<small>' + rg(P) + '</small></th><th class="d">' + tN + '<small>' + rg(W) + '</small></th>';   // luôn ghi rõ ngày của 2 tuần
    const nTxt = w => w.n + '/' + w.len + ' ngày';
    const cpT = (t, s) => t + '|Tuần ' + W.w + ' (' + rg(W) + ') so với tuần ' + P.w + ' · ' + s;
    let h = '<div class="tuh"><button type="button" class="a3-chip" data-tu="-1" aria-label="Tuần trước">‹</button><h2>Tuần ' + W.w + ' · ' + rg(W) + '<small>so với tuần ' + P.w + ' (' + rg(P) + ')</small></h2>' +
      '<button type="button" class="a3-chip" data-tu="1" aria-label="Tuần sau"' + (x.canNext ? '' : ' disabled') + '>›</button></div>';
    h += '<div class="b4kd tuk"><div class="r1"><small>Doanh số siêu thị · trung bình mỗi ngày</small><b>' + vn(st.b) + '</b><i>tr/ngày</i><span class="ch">' + pc(st.p) + '</span></div>' +
      '<div class="row" style="margin-top:8px"><span>' + tN + ' (' + rg(W) + ') <b>' + vn(st.tb) + '</b> tr · ' + nTxt(W) + '</span></div>' +
      '<div class="row"><span>' + tT + ' (' + rg(P) + ') <b>' + vn(st.ta) + '</b> tr · ' + vn(st.a) + ' tr/ngày · ' + nTxt(P) + '</span></div>' +
      (x.dem.b || x.dem.a ? '<div class="b4td"><span>Môn đạt<b>' + (x.dem.b ? x.dem.b.dat + '/' + x.dem.b.n : '–') + '</b>trước ' + (x.dem.a ? x.dem.a.dat + '/' + x.dem.a.n : '–') + '</span>' +
        '<span>Gần đạt<b>' + (x.dem.b ? x.dem.b.gan : '–') + '</b>trước ' + (x.dem.a ? x.dem.a.gan : '–') + '</span><span>Báo động<b>' + (x.dem.b ? x.dem.b.bd : '–') + '</b>trước ' + (x.dem.a ? x.dem.a.bd : '–') + '</span></div>' : '') + '</div>';
    if (!W.n && !P.n) return h + '<div class="b4c"><div class="b4e">Chưa có số của 2 tuần này.<br>Máy lưu số mỗi tối khi có ảnh Realtime cuối ngày (sau 20:00).</div></div>';
    if (x.nganh.length) h += '<div class="b4h" data-cps data-cp="' + cpT('Ngành hàng', 'tr/ngày') + '"><h2>Ngành hàng</h2><span>tr/ngày</span></div><div class="b4c tuw"><table class="tut"><tr><th>Ngành</th>' + cot + '<th>±</th></tr>' +
      x.nganh.map(r => '<tr><td>' + esc(r.t) + '</td><td>' + vn(r.a) + '</td><td class="b">' + vn(r.b) + '</td><td>' + pc(r.p) + '</td></tr>').join('') + '</table></div>';
    if (x.td.length) h += '<div class="b4h" data-cps data-cp="' + cpT('Thi đua siêu thị', '% hoàn thành tuần') + '"><h2>Thi đua siêu thị</h2><span>% hoàn thành tuần</span></div><div class="b4c tuw"><table class="tut"><tr><th>Môn</th>' + cot + '<th>±</th></tr>' +
      x.td.map(r => '<tr><td>' + esc(r.t) + '</td><td>' + pct(r.a) + '</td><td class="b">' + pct(r.b) + '</td><td>' + pc(r.d == null ? null : Math.round(r.d), 'đ') + '</td></tr>').join('') + '</table></div>' +
      '<div class="tun">đ = điểm phần trăm (VD 60% lên 75% = ▲15đ). Môn yếu nhất xếp trên.</div>';
    if (x.nv.length) h += '<div class="b4h" data-cps data-cp="' + cpT('Nhân viên', 'DT tr/ngày') + '"><h2>Nhân viên</h2><span>DT tr/ngày</span></div><div class="b4c tuw"><table class="tut"><tr><th>NV</th>' + cot + '<th>±</th></tr>' +
      x.nv.map(r => '<tr' + (r.me ? ' class="me"' : '') + '><td>' + esc(r.ten) + (r.me ? ' (bạn)' : '') +
        '<small>SL ' + vn(r.sa) + ' → ' + vn(r.sb) + '/ngày' + (r.tb || r.ta ? ' · thi đua ' + (r.ta ? r.ta.dat + '/' + r.ta.n : '–') + ' → ' + (r.tb ? r.tb.dat + '/' + r.tb.n : '–') + ' môn' : '') + '</small></td>' +
        '<td>' + vn(r.a) + '</td><td class="b">' + vn(r.b) + '</td><td>' + pc(r.p) + '</td></tr>').join('') + '</table></div>' +
      '<div class="tun">Thi đua NV = số môn dự kiến đạt (theo lũy kế tháng) cuối tuần trước → cuối tuần này.</div>';
    return h;
  }
  function block(el) {
    css();
    let d = '';
    const draw = async () => {
      if (!el.innerHTML) el.innerHTML = '<div class="sk" style="height:180px;border-radius:20px"></div>';
      try { const x = await J('/api/tuan' + (d ? '?d=' + d : '')); el.innerHTML = html(x); el._x = x; }
      catch (e) { el.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; }
    };
    el.onclick = e => {
      const b = e.target.closest('[data-tu]'); if (!b || b.disabled || !el._x) return;
      const x = el._x, back = b.dataset.tu === '-1';
      const t = back ? x.p.from : (() => { const q = new Date(x.w.to + 'T00:00:00Z'); q.setUTCDate(q.getUTCDate() + 1); return q.toISOString().slice(0, 10); })();
      d = t; el.innerHTML = ''; draw();
    };
    draw();
    return draw;
  }
  window.TUAN = { block };
})();
