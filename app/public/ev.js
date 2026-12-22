/* Event (4.16.0; 4.18.0 thêm Hôm nay · Realtime): tab Số liệu › Event — thẻ navy dự kiến, cần mỗi ngày (thường / cuối tuần), biểu đồ theo ngày, bảng NV, Event cũ.
   Máy chủ app/src/event.js (GET /api/ev, POST /api/ev/cfg, /api/ev/day). Dùng CSS b4kd/b4td/b4c/b4rk/b4f của b4.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), toast = (m, t) => window.toast && window.toast(m, t);
  const vn = n => n == null ? '–' : (+n).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const dm = d => d ? d.slice(8) + '/' + d.slice(5, 7) : '';
  const TH = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const thu = d => { const p = d.split('-').map(Number); return TH[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()]; };
  const CSS = '<style data-keep id="evcss">' +
    '.evk .b4td span{flex-direction:column;gap:2px;font-size:11px;opacity:.95}.evk .b4td span b{font-size:18px}.evk .r1{position:relative}.evk .gear{position:absolute;right:-4px;top:-4px;width:36px;height:36px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12);color:#fff}.evk .gear svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.evk .r1 b.g{color:#34D399}.evk .r1 b.y{color:#F5C330}.evk .r1 b.r{color:#FB7185}.evk .b4bar i.g{background:#34D399}.evk .b4bar i.r{background:#FB7185}.evk .b4bar u.mt{background:#F5C330}' +
    '.evt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.evt div{background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:11px 10px;color:var(--a-ink)}.evt small{display:block;font-size:11.5px;font-weight:700;color:var(--a-mut)}.evt b{display:block;font:800 24px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;margin-top:3px}.evt i{font-style:normal;font-size:12px;font-weight:700;color:var(--a-mut)}' +
    '.evt .we{box-shadow:var(--a-sh),inset 0 0 0 1.5px #F5C330}.evmt{margin:-4px 2px 14px;font-size:13px;color:var(--a-mut);font-weight:600}.evmt b{color:var(--a-ink)}' +
    '.evch{display:flex;align-items:flex-end;gap:6px;overflow-x:auto;padding:12px 12px 8px;-webkit-overflow-scrolling:touch}.evch::-webkit-scrollbar{display:none}' +
    '.evch button{flex:0 0 34px;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--a-ink)}.evch .bx{position:relative;width:24px;height:110px;display:flex;align-items:flex-end}' +
    '.evch .bx i{display:block;width:100%;border-radius:7px 7px 3px 3px;background:var(--a-line)}.evch .g i{background:#16A34A}.evch .y i{background:#F5B70A}.evch .r i{background:#E11D48}.evch .fu i{background:transparent;box-shadow:inset 0 0 0 1.5px var(--a-line);border-style:dashed}' +
    '.evch .bx u{position:absolute;left:-3px;right:-3px;height:2px;background:var(--a-ink);opacity:.55;border-radius:1px}.evch small{font-size:10.5px;font-weight:700;color:var(--a-mut);line-height:1.1;text-align:center}.evch .we small{color:#B7791F}.evch .td small{color:var(--a-ink);font-weight:800}.evch em{font-style:normal;font-size:10px;font-weight:800;color:var(--a-ink)}' +
    '.evlg{display:flex;gap:12px;flex-wrap:wrap;padding:0 14px 10px;font-size:11.5px;color:var(--a-mut);font-weight:600}.evlg span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px;background:var(--c)}' +
    '.evp{display:inline-block;min-width:48px;text-align:center;padding:3px 8px;border-radius:10px;font:800 15px "Big Shoulders",sans-serif}.evp.g{background:#DCFCE7;color:#166534}.evp.y{background:#FEF3C7;color:#92400E}.evp.r{background:#FFE4E6;color:#BE123C}' +
    'html[data-theme=dark] .evp.g{background:rgba(22,163,74,.25);color:#86EFAC}html[data-theme=dark] .evp.y{background:rgba(245,183,10,.22);color:#FCD34D}html[data-theme=dark] .evp.r{background:rgba(225,29,72,.25);color:#FDA4AF}' +
    '.evrow{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:12px 14px;margin:0 0 14px;color:var(--a-ink)}.evrow .w{flex:0 0 38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#FEF1D6;color:#B7791F;font:800 13px "Big Shoulders",sans-serif}' +
    '.evrow .t{flex:1;min-width:0}.evrow .t b{display:block;font-size:14.5px}.evrow .t small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:1px}' +
    '@keyframes evbl{50%{opacity:.45}}.evk .r1 b.r{animation:evbl 1.6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.evk .r1 b.r{animation:none}}' +
    '</style>';
  const css = () => { if (!document.getElementById('evcss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const GEAR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

  function card(x) {
    const c = x.cfg, sc = Math.max(c.tg, c.mt || 0), fill = Math.min(100, x.done / sc * 100);
    return '<div class="b4kd evk"><div class="r1"><small>Event · ' + esc(c.name) + ' · ' + dm(c.from) + '–' + dm(c.to) + '</small>' +
      '<b class="' + x.c + '">' + (x.pDk != null ? x.pDk + '%' : '–') + '</b><i>dự kiến' + (x.last ? ' · số đến ' + dm(x.last) : ' · chưa có số') + '</i>' +
      (x.admin ? '<button type="button" class="gear" data-ev="cfg" aria-label="Cài đặt Event">' + GEAR + '</button>' : '') + '</div>' +
      '<div class="b4bar"><i class="' + x.c + '" style="width:' + fill + '%"></i>' + (c.mt && c.mt > c.tg ? '<u style="left:' + (c.tg / sc * 100) + '%"></u>' : '') + '</div>' +
      '<div class="row"><span>DT <b>' + vn(x.done) + '</b> / ' + vn(c.tg) + ' tr (' + x.p + '%)</span><span>' + (x.het ? 'Đã kết thúc' : x.sap ? 'Bắt đầu ' + dm(x.sap) : 'Còn <b>' + x.conNgay + '</b> ngày') + '</span></div>' +
      '<div class="b4td"><span>Dự kiến<b>' + vn(x.dk) + ' tr</b></span>' + (c.mt ? '<span>Mục tiêu ' + vn(c.mt) + '<b>' + (x.pdkMt != null ? x.pdkMt + '%' : '–') + '</b></span>' : '') +
      '<span>Thời gian đã qua<b>' + x.tienDo + '%</b></span></div></div>';
  }
  /** Hôm nay (Realtime): số từ ảnh Realtime ở Doanh số, so với số Event cần hôm nay */
  function rtCard(x) {
    const r = x.rt; if (!r) return '';
    const hd = s => '<div class="b4h"><h2>Hôm nay · Realtime</h2><span>' + s + '</span></div>';
    if (r.none) return hd('Chưa có số') + '<div class="b4c"><div class="b4e">Hôm nay Event cần <b>' + vn(r.can) + ' tr</b>.<br>Tải ảnh Realtime ở Doanh số là số tự hiện ở đây.</div></div>';
    const h = Math.floor(r.con / 60), m = r.con % 60;
    return hd(r.cuoi ? 'Cả ngày' : 'Đến ' + esc(r.gio.replace(':', 'h'))) +
      '<div class="b4kd evk"><div class="r1"><small>DT hôm nay / Event cần ' + vn(r.can) + ' tr</small><b class="' + r.c + '">' + vn(r.st) + ' tr</b><i>đạt ' + r.p + '%' + (r.cuoi || r.pDk == null ? '' : ' · dự kiến cuối ngày ' + r.pDk + '%') + '</i></div>' +
      '<div class="b4bar"><i class="' + r.c + '" style="width:' + Math.min(100, r.p) + '%"></i></div>' +
      '<div class="row"><span>' + (r.thieu > 0 ? 'Còn thiếu <b>' + vn(r.thieu) + '</b> tr' : 'Đã đủ số hôm nay') + '</span><span>' + (r.cuoi || r.con == null ? '' : 'Còn <b>' + h + 'h' + (m ? String(m).padStart(2, '0') : '') + '</b>') + '</span></div>' +
      '<div class="b4td">' + (r.gioCan != null ? '<span>Cần mỗi giờ<b>' + vn(r.gioCan) + ' tr</b></span>' : '') + (r.canMt != null ? '<span>Để đạt mục tiêu<b>' + vn(r.canMt) + ' tr</b></span>' : '') +
      '<span>Event gồm hôm nay<b>' + vn(r.tong) + ' tr · ' + r.pTong + '%</b></span></div></div>' +
      (r.nv.length ? '<div class="b4h"><h2>Nhân viên hôm nay</h2><span>Mỗi người cần ' + vn(r.canNV) + ' tr</span></div><div class="b4c">' + r.nv.map((v, i) =>
        '<div class="b4rk' + (v.me ? ' me' : '') + '"><span class="n' + (i < 3 && v.dt > 0 ? ' g' + (i + 1) : '') + '">' + (i + 1) + '</span><span class="nm">' + esc(v.ten) + (v.me ? ' (bạn)' : '') +
        '<small>DT ' + vn(v.dt) + ' tr' + (r.cuoi || v.pd == null ? '' : ' · dự kiến ' + v.pd + '%') + '</small></span><span class="evp ' + (v.c || 'r') + '">' + v.p + '%</span></div>').join('') + '</div>' : '');
  }
  function tiles(x) {
    const n = x.tg; if (!n) return '';
    const wk = x.cfg.wk || 100;
    return '<div class="evt"><div><small>Cần / ngày thường</small><b>' + vn(n.wd) + '</b><i>triệu</i></div><div class="we"><small>Cần / T6–T7–CN</small><b>' + vn(n.we) + '</b><i>triệu · ' + wk + '%</i></div>' +
      '<div><small>Còn thiếu</small><b>' + vn(n.thieu) + '</b><i>triệu</i></div></div>' +
      (x.mt ? '<div class="evmt">Để đạt mục tiêu ' + vn(x.cfg.mt) + ' tr: ngày thường <b>' + vn(x.mt.wd) + '</b> · cuối tuần <b>' + vn(x.mt.we) + '</b> · còn thiếu <b>' + vn(x.mt.thieu) + '</b> tr</div>' : '');
  }
  function chart(x) {
    const mx = Math.max(1, ...x.days.map(d => Math.max(d.st || 0, d.need || 0)));
    return '<div class="b4h"><h2>Theo ngày</h2>' + (x.admin ? '<span>Chạm cột để sửa số</span>' : '') + '</div><div class="b4c"><div class="evch">' + x.days.map(d => {
      const v = d.st != null ? d.st : d.need, h = Math.max(4, v / mx * 100);
      return '<button type="button" class="' + (d.st != null ? d.c : 'fu') + (d.we ? ' we' : '') + (d.today ? ' td' : '') + '" data-ev="day" data-d="' + d.d + '" aria-label="' + dm(d.d) + ': ' + (d.st != null ? vn(d.st) + ' tr, ' + d.p + '%' : 'cần ' + vn(d.need) + ' tr') + '">' +
        '<em>' + (d.st != null ? d.p + '%' : '') + '</em><span class="bx"><i style="height:' + h + '%"></i>' + (d.st != null ? '<u style="bottom:' + (d.need / mx * 100) + '%"></u>' : '') + '</span><small>' + thu(d.d) + '<br>' + d.d.slice(8) + '</small></button>';
    }).join('') + '</div><div class="evlg"><span style="--c:#16A34A">≥ 100%</span><span style="--c:#F5B70A">80–100%</span><span style="--c:#E11D48">&lt; 80%</span><span style="--c:var(--a-ink)">vạch = số cần ngày đó</span></div></div>';
  }
  function nvList(x) {
    if (!x.nv.length) return '';
    return '<div class="b4h"><h2>Nhân viên cả Event</h2><span>Target mỗi người ' + vn(x.tgNV) + ' tr</span></div><div class="b4c">' + x.nv.map(v =>
      '<div class="b4rk' + (v.me ? ' me' : '') + '"><span class="n' + (v.rank <= 3 && v.dt > 0 ? ' g' + v.rank : '') + '">' + v.rank + '</span><span class="nm">' + esc(v.ten) + (v.me ? ' (bạn)' : '') +
      '<small>DT ' + vn(v.dt) + ' tr · ' + (v.p != null ? v.p : 0) + '% target' + (v.dk != null ? ' · dự kiến ' + vn(v.dk) + ' tr' : '') + '</small></span><span class="evp ' + (v.c || 'r') + '">' + (v.pd != null ? v.pd + '%' : '–') + '</span></div>').join('') + '</div>';
  }
  function oldList(o) {
    if (!o || !o.length) return '';
    return '<div class="b4h"><h2>Event đã qua</h2></div><div class="b4c">' + o.map(e => {
      const c = e.p >= 100 ? 'g' : e.p >= 80 ? 'y' : 'r';
      return '<div class="b4rk"><span class="nm">' + esc(e.name) + '<small>' + dm(e.from) + '–' + dm(e.to) + ' · ' + vn(e.done) + ' / ' + vn(e.tg) + ' tr' + (e.mt ? ' · mục tiêu ' + (e.pMt || 0) + '%' : '') +
        (e.top && e.top[0] ? ' · nhất: ' + esc(e.top[0].ten) : '') + '</small></span><span class="evp ' + c + '">' + e.p + '%</span></div>';
    }).join('') + '</div>';
  }

  function cfgSheet(cur, done) {
    css();
    const c = cur || { name: '', from: '', to: '', tg: '', mt: '', wk: 150, see: false };
    const s = A().sheet({ title: cur ? 'Cài đặt Event' : 'Tạo Event' });
    s.body.innerHTML = '<div class="b4f"><label class="lb">Tên Event</label><input class="a3-in" id="evN" value="' + esc(c.name) + '" placeholder="VD: Sale 12.12">' +
      '<div class="a3-row" style="gap:8px"><div style="flex:1"><label class="lb">Từ ngày</label><input class="a3-in" type="date" id="evF" value="' + esc(c.from) + '"></div><div style="flex:1"><label class="lb">Đến ngày</label><input class="a3-in" type="date" id="evT" value="' + esc(c.to) + '"></div></div>' +
      '<div class="a3-row" style="gap:8px"><div style="flex:1"><label class="lb">Target (triệu)</label><input class="a3-in" id="evTg" inputmode="decimal" value="' + esc(c.tg) + '"></div><div style="flex:1"><label class="lb">Mục tiêu (triệu)</label><input class="a3-in" id="evMt" inputmode="decimal" value="' + esc(c.mt || '') + '" placeholder="Không bắt buộc"></div></div>' +
      '<label class="lb">Cuối tuần T6–T7–CN so với ngày thường (%)</label><input class="a3-in" id="evWk" inputmode="numeric" value="' + esc(c.wk || 100) + '">' +
      '<div class="b4mu" style="margin:-4px 0 8px">VD 150 = mỗi ngày cuối tuần cần gấp 1,5 lần ngày thường. Target NV = target chia đều cho NV.</div>' +
      '<div class="b4sw"><span><b>Cho nhân viên xem</b><small>Tắt thì chỉ Quản lý thấy Event</small></span><input type="checkbox" id="evSee"' + (c.see ? ' checked' : '') + '></div>' +
      '<button type="button" class="a3-btn" id="evSave" style="width:100%;margin-top:12px">Lưu</button>' +
      (cur ? '<button type="button" class="a3-btn sec" id="evEnd" style="width:100%;margin-top:10px">Kết thúc Event, lưu vào Event đã qua</button>' : '') +
      '<div class="b4mu" style="margin-top:12px">Số mỗi ngày tự lấy từ ảnh Realtime cuối ngày (sau 20:00) ở Doanh số. Đổi tên hoặc ngày bắt đầu = Event mới, Event cũ tự lưu lại.</div></div>';
    const v = id => s.body.querySelector('#' + id).value.trim().replace(',', '.');
    s.body.querySelector('#evSave').onclick = async e => {
      const b = e.currentTarget; b.disabled = true;
      try {
        await J('/api/ev/cfg', { name: v('evN'), from: v('evF'), to: v('evT'), tg: v('evTg'), mt: v('evMt'), wk: v('evWk'), see: s.body.querySelector('#evSee').checked });
        toast('Đã lưu Event', 'ok'); s.close(); done();
      } catch (er) { toast(er.message, 'err'); b.disabled = false; }
    };
    const end = s.body.querySelector('#evEnd');
    if (end) end.onclick = async () => {
      if (!(await window.ask({ t: 'Kết thúc Event "' + c.name + '"?', d: 'Số liệu được lưu vào Event đã qua.', ok: 'Kết thúc', danger: true }))) return;
      try { await J('/api/ev/cfg', { end: true }); s.close(); done(); } catch (er) { toast(er.message, 'err'); }
    };
  }
  function daySheet(x, d, done) {
    const r = x.days.find(y => y.d === d); if (!r) return;
    const s = A().sheet({ title: thu(d) + ' ' + dm(d) });
    s.body.innerHTML = '<div class="b4f"><div class="b4mu" style="margin-bottom:8px">Cần ' + vn(r.need) + ' tr' + (r.st != null ? ' · đang ghi ' + vn(r.st) + ' tr (' + r.p + '%)' + (r.tay ? ' · sửa tay' : ' · từ ảnh cuối ngày') : ' · chưa có số') + '</div>' +
      '<label class="lb">DT siêu thị ngày này (triệu)</label><input class="a3-in" id="evDs" inputmode="decimal" value="' + (r.st != null ? r.st : '') + '">' +
      '<button type="button" class="a3-btn" id="evDok" style="width:100%;margin-top:6px">Lưu</button>' +
      (r.tay ? '<button type="button" class="a3-btn sec" id="evDx" style="width:100%;margin-top:10px">Bỏ sửa tay (lấy lại từ ảnh)</button>' : '') +
      '<div class="b4mu" style="margin-top:10px">Sửa tay chỉ đổi số siêu thị; số NV vẫn theo ảnh cuối ngày.</div></div>';
    const go = async st => { try { await J('/api/ev/day', { d, st }); s.close(); done(); } catch (er) { toast(er.message, 'err'); } };
    s.body.querySelector('#evDok').onclick = () => { const t = s.body.querySelector('#evDs').value.trim().replace(',', '.'); if (t === '' || !isFinite(+t)) return toast('Nhập số triệu', 'err'); go(+t); };
    const xb = s.body.querySelector('#evDx'); if (xb) xb.onclick = () => go(null);
  }

  /** Vẽ cả màn Event vào el */
  function block(el) {
    css();
    let X = null;
    const draw = async () => {
      if (!el.innerHTML) el.innerHTML = '<div class="sk" style="height:180px;border-radius:20px"></div>';
      try { X = await J('/api/ev'); } catch (e) { el.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; return; }
      if (X.none) {
        el.innerHTML = '<div class="b4c"><div class="b4e">Chưa có Event nào đang chạy.' + (X.admin ? '<br><button type="button" class="a3-btn" data-ev="new" style="margin-top:12px">Tạo Event</button>' : '') + '</div></div>' + oldList(X.old);
        return;
      }
      el.innerHTML = card(X) + rtCard(X) + tiles(X) + chart(X) + nvList(X) + oldList(X.old);
      const ch = el.querySelector('.evch .td') || el.querySelector('.evch .fu');
      if (ch) ch.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    el.onclick = e => {
      const b = e.target.closest('[data-ev]'); if (!b) return;
      const k = b.dataset.ev;
      if (k === 'cfg') return cfgSheet(X && X.cfg, draw);
      if (k === 'new') return cfgSheet(null, draw);
      if (k === 'day' && X && X.admin) return daySheet(X, b.dataset.d, draw);
    };
    draw();
    return draw;
  }
  /** Dòng nhắc ở trang Hôm nay (d = /api/b4/home › ev) */
  function row(d) {
    if (!d) return '';
    css();
    const sub = d.sap ? 'Bắt đầu ' + dm(d.sap) : (d.can != null ? 'Hôm nay ST cần ' + vn(d.can) + ' tr' + (d.canNV != null ? ' · bạn cần ' + vn(d.canNV) + ' tr' : '') : 'Dự kiến ' + (d.pDk != null ? d.pDk + '%' : '–'));
    return '<button type="button" class="evrow" data-b4="ev"><span class="w">' + (d.sap ? 'SẮP' : esc(d.conNgay)) + '</span><span class="t"><b>Event ' + esc(d.name) + (d.sap ? '' : ' · còn ' + esc(d.conNgay) + ' ngày') + '</b><small>' + esc(sub) + '</small></span>' +
      (d.pDk != null && !d.sap ? '<span class="evp ' + d.c + '">' + d.pDk + '%</span>' : '') + '</button>';
  }
  window.EV = { block, row, cfgSheet };
})();
