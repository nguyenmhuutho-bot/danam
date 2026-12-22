/* Event (4.16.0; 4.18.0 thêm Hôm nay · Realtime; 4.22.0 copy ảnh từng bảng, NV + Thi đua 2 cột): tab Số liệu › Event — thẻ navy dự kiến, cần mỗi ngày (thường / cuối tuần), biểu đồ theo ngày, bảng NV, Event cũ.
   Máy chủ app/src/event.js (GET /api/ev, POST /api/ev/cfg, /api/ev/day). Dùng CSS b4kd/b4td/b4c/b4rk/b4f của b4.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), toast = (m, t) => window.toast && window.toast(m, t);
  const vn = n => n == null ? '–' : (+n).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const dm = d => d ? d.slice(8) + '/' + d.slice(5, 7) : '';
  const TH = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const thu = d => { const p = d.split('-').map(Number); return TH[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()]; };
  const CSS = '<style data-keep id="evcss">' +
    '.evk .b4td span{flex-direction:column;gap:2px;font-size:12px;opacity:.95}.evk .b4td span b{font-size:18px}.evk .r1{position:relative}.evk .gear{position:absolute;right:-4px;top:-4px;width:36px;height:36px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.12);color:#fff}.evk .gear svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.evk .r1 b.g{color:#34D399}.evk .r1 b.y{color:#F5C330}.evk .r1 b.r{color:#FB7185}.evk .b4bar i.g{background:#34D399}.evk .b4bar i.r{background:#FB7185}.evk .b4bar u.mt{background:#F5C330}' +
    '.evt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.evt div{background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:11px 10px;color:var(--a-ink)}.evt small{display:block;font-size:12px;font-weight:700;color:var(--a-mut)}.evt b{display:block;font:800 24px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;margin-top:3px}.evt i{font-style:normal;font-size:12px;font-weight:700;color:var(--a-mut)}' +
    '.evt .we{box-shadow:var(--a-sh),inset 0 0 0 1.5px #F5C330}.evmt{margin:-4px 2px 14px;font-size:13px;color:var(--a-mut);font-weight:600}.evmt b{color:var(--a-ink)}' +
    '.evch{display:flex;align-items:flex-end;gap:6px;overflow-x:auto;padding:12px 12px 8px;-webkit-overflow-scrolling:touch}.evch::-webkit-scrollbar{display:none}' +
    '.evch button{flex:0 0 34px;display:flex;flex-direction:column;align-items:center;gap:3px;color:var(--a-ink)}.evch .bx{position:relative;width:24px;height:110px;display:flex;align-items:flex-end}' +
    '.evch .bx i{display:block;width:100%;border-radius:7px 7px 3px 3px;background:var(--a-line)}.evch .g i{background:#16A34A}.evch .y i{background:#F5B70A}.evch .r i{background:#E11D48}.evch .fu i{background:transparent;box-shadow:inset 0 0 0 1.5px var(--a-line);border-style:dashed}' +
    '.evch .bx u{position:absolute;left:-3px;right:-3px;height:2px;background:var(--a-ink);opacity:.55;border-radius:1px}.evch small{font-size:10.5px;font-weight:700;color:var(--a-mut);line-height:1.1;text-align:center}.evch .we small{color:#B7791F}.evch .td small{color:var(--a-ink);font-weight:800}.evch em{font-style:normal;font-size:10px;font-weight:800;color:var(--a-ink)}' +
    '.evlg{display:flex;gap:12px;flex-wrap:wrap;padding:0 14px 10px;font-size:12px;color:var(--a-mut);font-weight:600}.evlg span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px;background:var(--c)}' +
    '.evp{display:inline-block;min-width:48px;text-align:center;padding:3px 8px;border-radius:10px;font:800 15px "Big Shoulders",sans-serif}.evp.g{background:#DCFCE7;color:#166534}.evp.y{background:#FEF3C7;color:#92400E}.evp.r{background:#FFE4E6;color:#BE123C}' +
    'html[data-theme=dark] .evp.g{background:rgba(22,163,74,.25);color:#86EFAC}html[data-theme=dark] .evp.y{background:rgba(245,183,10,.22);color:#FCD34D}html[data-theme=dark] .evp.r{background:rgba(225,29,72,.25);color:#FDA4AF}' +
    '.evrow{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:12px 14px;margin:0 0 14px;color:var(--a-ink)}.evrow .w{flex:0 0 38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#FEF1D6;color:#B7791F;font:800 13px "Big Shoulders",sans-serif}' +
    '.evrow .t{flex:1;min-width:0}.evrow .t b{display:block;font-size:14.5px}.evrow .t small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:1px}' +
    '.evcp{flex:0 0 34px;width:34px;height:34px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;background:var(--a-card);color:var(--a-ink);box-shadow:var(--a-sh);position:relative}.evcp::after{content:"";position:absolute;inset:-5px}.evcp svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.evcp.bz{opacity:.45}' +
    '.b4h:has(.evcp){align-items:center;gap:10px}.b4h:has(.evcp) h2{flex:1}.evk .r1 .evcp{position:absolute;right:-4px;top:-4px;width:36px;height:36px;border-radius:12px;background:rgba(255,255,255,.12);color:#fff;box-shadow:none}.evk .r1 .evcp:has(+.gear){right:40px}.evk .r1 small{padding-right:80px}' +
    '.ev2{display:flex;flex-direction:column;gap:10px;margin-bottom:14px}.ev2>div{display:contents}.ev2 .b4c{margin:0}.ev2 .o1{order:1}.ev2 .o2{order:2}.ev2 .o3{order:3}.ev2 .o4{order:4}.evp.n{background:var(--a-line);color:var(--a-mut)}' +
    '@media (min-width:760px){.ev2{display:grid;grid-template-columns:392px minmax(0,1fr);gap:12px;align-items:start}.ev2>div{display:flex;flex-direction:column;gap:12px;min-width:0}}' +
    '.evhost{position:fixed;left:-9999px;top:0;z-index:-1}.evsh{-webkit-text-size-adjust:100%;text-size-adjust:100%;--a-bg:#F2F4F8;--a-card:#fff;--a-ink:#0B1B3F;--a-mut:#4E586E;--a-line:#E3E6EC;--a-bsoft:#E8EFFD;--a-sh:none;box-sizing:border-box;padding:16px;background:#F2F4F8;color:#0B1B3F;font-family:"Be Vietnam Pro",sans-serif}.evsh *{animation:none!important;transition:none!important}.evsh .evcp,.evsh .gear{display:none}.evsh-h{margin:0 2px 12px}.evsh-h b{display:block;font-size:20px;font-weight:800;line-height:1.3}.evsh-h span{display:block;font-size:13px;font-weight:600;color:#4E586E;line-height:1.5}' +
    '.evsh .b4kd,.evsh .b4c{margin-bottom:0;box-shadow:none}.evsh .evk .r1 small{padding-right:0}.evsh .evt div{box-shadow:none}.evsh .evt .we{box-shadow:none;border:1.5px solid #F5C330}.evsh .evch{overflow:visible;justify-content:space-between}.evsh .evch .fu i{box-shadow:none;border:1.5px dashed #C3CAD6;box-sizing:border-box}' +
    '.ev2 .evg{padding:0;border-radius:16px;overflow:hidden}.evgh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 14px}.evgh b{font-size:15px;font-weight:800;text-transform:uppercase;white-space:nowrap}.evgh small{font-size:12px;font-weight:600;text-align:right}.evgh.nv{background:#0B1B3F;color:#fff}.evgh.nv small{color:#F5C330}.evgh.ch{background:#F5B800;color:#0B1B3F}.evgh.da{background:#E1F6EA;color:#0F6A3C}.evgh.ve{background:#23853F;color:#fff}' +
    '.evg table{width:100%;border-collapse:collapse;font-size:13.5px;color:var(--a-ink);font-variant-numeric:tabular-nums}.evg th{font-size:12px;font-weight:700;color:var(--a-mut);text-align:right;padding:7px 5px;text-transform:uppercase;white-space:nowrap}.evg td{padding:8px 5px;border-top:1px solid var(--a-line);text-align:right;white-space:nowrap}.evg td:nth-child(1),.evg th:nth-child(1){width:28px;color:var(--a-mut);padding-left:12px;text-align:left}.evg td:nth-child(2),.evg th:nth-child(2){text-align:left}.evg td:nth-child(2){font-weight:700;white-space:normal;line-height:1.25}.evg td:last-child,.evg th:last-child{padding-right:12px}.evg tr.me td{background:var(--a-bsoft)}' +
    '.evg td s{text-decoration:none;color:#C0283A;font-weight:700}.evg td u{text-decoration:none;color:#0F7A45;font-weight:800}html[data-theme=dark] .evg td s{color:#FDA4AF}html[data-theme=dark] .evg td u{color:#86EFAC}.evg td .evp{font:700 12.5px "Be Vietnam Pro",sans-serif;min-width:50px;padding:3px 6px;border-radius:99px}' +
    '.evg .th2{display:none}@media (max-width:759px){.ev2.mb .tgw{display:none}.ev2.mb{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);gap:8px;align-items:start}.ev2.mb>div{display:flex;flex-direction:column;gap:8px;min-width:0}.ev2.mb .evg{border-radius:13px}.ev2.mb .evgh{padding:7px 8px}.ev2.mb .evgh b{font-size:11.5px}.ev2.mb .evgh{gap:4px}.ev2.mb .evgh small{font-size:10px;white-space:nowrap}.ev2.mb .evgh:not(.ch) small,.ev2.mb thead,.ev2.mb .evg td:nth-child(3),.ev2.mb .evg td:nth-child(4),.ev2.mb .evp.ve span{display:none}' +
    '.ev2.mb .evg table{font-size:12px}.ev2.mb .evg td{padding:5px 2px;line-height:1.2}.ev2.mb .evg tr:first-child td{border-top:0}.ev2.mb .evg td:nth-child(1){width:16px;padding-left:7px;font-size:10.5px}.ev2.mb .evg td:nth-child(2){overflow-wrap:break-word}.ev2.mb .evg td:last-child{padding-right:6px;width:40px}.ev2.mb .evg .th2{display:block;font-size:11px;font-weight:500;margin-top:1px}.ev2.mb .evg .th2 s{margin-left:5px;white-space:nowrap}.ev2.mb .evg td .evp{font-size:11px;min-width:36px;padding:2px 4px}}' +
    '.evsh .ev2{display:grid;grid-template-columns:392px minmax(0,1fr);gap:12px;align-items:start;margin:0}.evsh .ev2>div{display:flex;flex-direction:column;gap:12px;min-width:0}' +
    '.evhd{background:#0B1B3F;color:#fff;border-radius:16px;padding:16px 18px;margin-bottom:12px}.evhd>b{display:block;font-size:21px;font-weight:800;line-height:1.3;text-transform:uppercase}.evhd>span{display:block;font-size:13.5px;color:#C9D2E6}.evk4{display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr;gap:8px;margin-top:12px}.evk4 div{background:#22304F;border-radius:11px;padding:9px 12px}.evk4 b{display:block;font-size:20px;font-weight:800;white-space:nowrap}.evk4 b.g{color:#34D399}.evk4 b.y{color:#F5C330}.evk4 b.r{color:#FB7185}.evk4 small{font-size:12px;color:#C9D2E6}' +
    '@keyframes evbl{50%{opacity:.45}}.evk .r1 b.r{animation:evbl 1.6s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.evk .r1 b.r{animation:none}}' +
    '</style>';
  const css = () => { if (!document.getElementById('evcss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const GEAR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

  const n2 = n => n == null ? '–' : (+n).toLocaleString('vi-VN', { maximumFractionDigits: Math.abs(n) < 1 ? 2 : 1 });
  const cpb = k => '<button type="button" class="evcp" data-ev="copy" data-k="' + k + '" aria-label="Copy ảnh"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/></svg></button>';

  /* ---- Copy ảnh từng bảng để dán vào LINE (dựng nền sáng bằng html2canvas, như Dashboard) ---- */
  let h2c = null;
  const loadH2c = () => h2c = h2c || new Promise((ok, no) => {
    if (window.html2canvas) return ok();
    const e = document.createElement('script'); e.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    e.onload = ok; e.onerror = () => { h2c = null; e.remove(); no(new Error('Không tải được bộ dựng ảnh, kiểm tra mạng')); };
    document.head.appendChild(e);
  });
  function shotHtml(k, x) {
    const r = x.rt || {}, gio = r.none || !r.gio ? '' : (r.cuoi ? 'cả ngày ' : 'đến ' + r.gio.replace(':', 'h') + ' · ') + dm(x.today && x.today.d);
    const M = {
      card: [460, 'Dự kiến Event', x.last ? 'số đến ' + dm(x.last) : '', () => card(x)],
      rt: [460, 'Hôm nay · Realtime', gio, () => rtMain(r)],
      nv: [860, 'Nhân viên · Thi đua hôm nay', gio, () => twoCol(r, true)],
      day: [Math.max(460, x.days.length * 40 + 90), 'Theo ngày', x.last ? 'số đến ' + dm(x.last) : '', () => tiles(x) + chartBox(x)],
      all: [500, 'Nhân viên cả Event', 'target chia theo target tháng' + (x.last ? ' · số đến ' + dm(x.last) : ''), () => nvBox(x, true)]
    }[k];
    if (k === 'nv') return '<div class="evsh" style="width:' + M[0] + 'px">' + nvHead(x, r) + twoCol(r, true) + '</div>';
    return '<div class="evsh ' + k + '" style="width:' + M[0] + 'px"><div class="evsh-h"><b>' + M[1] + '</b><span>Event ' + esc(x.cfg.name) + ' · ' + dm(x.cfg.from) + '–' + dm(x.cfg.to) + (M[2] ? '<br>' + esc(M[2]) : '') + '</span></div>' + M[3]() + '</div>';
  }
  async function shot(k, x) {
    await loadH2c();
    const host = document.createElement('div'); host.className = 'evhost'; host.innerHTML = shotHtml(k, x); document.body.appendChild(host);
    try {
      try { await Promise.all(['600 14px "Be Vietnam Pro"', '700 14px "Be Vietnam Pro"', '800 14px "Be Vietnam Pro"', '800 20px "Big Shoulders"'].map(f => document.fonts.load(f, 'Đạt 0123'))); } catch (e) {}
      const el = host.firstElementChild, w = el.offsetWidth, h = el.offsetHeight;
      const cv = await Promise.race([
        window.html2canvas(el, { scale: Math.min(w < 600 ? 2.5 : 2, Math.sqrt(15e6 / (w * h))), backgroundColor: '#F2F4F8', logging: false, windowWidth: Math.max(w, 820),
          ignoreElements: n => n.parentNode === document.body && n !== host && !/^(STYLE|LINK)$/.test(n.tagName),
          onclone: d => d.documentElement.setAttribute('data-theme', 'light') }),
        new Promise((_, no) => setTimeout(() => no(new Error('Dựng ảnh quá lâu, thử lại')), 60000))]);
      const b = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!b) throw new Error('Không dựng được ảnh'); return b;
    } finally { host.remove(); }
  }
  async function copy(k, x, btn) {
    if (btn.disabled) return; btn.disabled = true; btn.classList.add('bz');
    const p = shot(k, x); p.catch(() => {});
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') throw 0;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]);   // đưa promise vào để iPhone giữ được thao tác bấm
      toast('Đã copy ảnh, mở LINE rồi Dán', 'ok');
    } catch (e) {
      try {
        const url = URL.createObjectURL(await p), s = A().sheet({ title: 'Nhấn giữ ảnh để sao chép' });
        s.body.innerHTML = '<img src="' + url + '" alt="Ảnh bảng Event" style="width:100%;border-radius:14px;display:block;-webkit-touch-callout:default">';
      } catch (er) { toast(er.message || 'Không dựng được ảnh', 'err'); }
    }
    btn.disabled = false; btn.classList.remove('bz');
  }

  function card(x) {
    const c = x.cfg, sc = Math.max(c.tg, c.mt || 0), fill = Math.min(100, x.done / sc * 100);
    return '<div class="b4kd evk"><div class="r1"><small>Event · ' + esc(c.name) + ' · ' + dm(c.from) + '–' + dm(c.to) + '</small>' +
      '<b class="' + x.c + '">' + (x.pDk != null ? x.pDk + '%' : '–') + '</b><i>dự kiến' + (x.last ? ' · số đến ' + dm(x.last) : ' · chưa có số') + '</i>' +
      cpb('card') + (x.admin ? '<button type="button" class="gear" data-ev="cfg" aria-label="Cài đặt Event">' + GEAR + '</button>' : '') + '</div>' +
      '<div class="b4bar"><i class="' + x.c + '" style="width:' + fill + '%"></i>' + (c.mt && c.mt > c.tg ? '<u style="left:' + (c.tg / sc * 100) + '%"></u>' : '') + '</div>' +
      '<div class="row"><span>DT <b>' + vn(x.done) + '</b> / ' + vn(c.tg) + ' tr (' + x.p + '%)</span><span>' + (x.het ? 'Đã kết thúc' : x.sap ? 'Bắt đầu ' + dm(x.sap) : 'Còn <b>' + x.conNgay + '</b> ngày') + '</span></div>' +
      '<div class="b4td"><span>Dự kiến<b>' + vn(x.dk) + ' tr</b></span>' + (c.mt ? '<span>Mục tiêu ' + vn(c.mt) + '<b>' + (x.pdkMt != null ? x.pdkMt + '%' : '–') + '</b></span>' : '') +
      '<span>Thời gian qua<b>' + x.tienDo + '%</b></span></div></div>';
  }
  /** Hôm nay (Realtime): số từ ảnh Realtime ở Doanh số, so với số Event cần hôm nay */
  function rtMain(r) {
    const h = Math.floor(r.con / 60), m = r.con % 60;
    return '<div class="b4kd evk"><div class="r1"><small>DT hôm nay / Event cần ' + vn(r.can) + ' tr</small><b class="' + r.c + '">' + vn(r.st) + ' tr</b><i>đạt ' + r.p + '%' + (r.cuoi || r.pDk == null ? '' : ' · dự kiến cuối ngày ' + r.pDk + '%') + '</i></div>' +
      '<div class="b4bar"><i class="' + r.c + '" style="width:' + Math.min(100, r.p) + '%"></i></div>' +
      '<div class="row"><span>' + (r.thieu > 0 ? 'Còn thiếu <b>' + vn(r.thieu) + '</b> tr' : 'Đã đủ số hôm nay') + '</span><span>' + (r.cuoi || r.con == null ? '' : 'Còn <b>' + h + 'h' + (m ? String(m).padStart(2, '0') : '') + '</b>') + '</span></div>' +
      '<div class="b4td">' + (r.gioCan != null ? '<span>Cần mỗi giờ<b>' + vn(r.gioCan) + ' tr</b></span>' : '') + (r.canMt != null ? '<span>Để đạt mục tiêu<b>' + vn(r.canMt) + ' tr</b></span>' : '') +
      '<span>Event gồm hôm nay<b>' + vn(r.tong) + ' tr · ' + r.pTong + '%</b></span></div></div>';
  }
  function rtCard(x) {
    const r = x.rt; if (!r) return '';
    const hd = (s, c) => '<div class="b4h"><h2>Hôm nay · Realtime</h2><span>' + s + '</span>' + (c ? cpb('rt') : '') + '</div>';
    if (r.none) return hd('Chưa có số') + '<div class="b4c"><div class="b4e">Hôm nay Event cần <b>' + vn(r.can) + ' tr</b>.<br>Tải ảnh Realtime ở Doanh số là số tự hiện ở đây.</div></div>';
    return hd(r.cuoi ? 'Cả ngày' : 'Đến ' + esc(r.gio.replace(':', 'h')), 1) +
      rtMain(r) +
      '<div class="b4h" data-evgo><h2>Nhân viên · Thi đua hôm nay</h2>' + cpb('nv') + '</div>' + twoCol(r);
  }
  /** 4 khối (4.25.0): trái = Nhân viên + Đã về số · phải = Chưa đạt (gần đạt trước) + Đạt hôm nay. 4.27.0: điện thoại cũng 2 cột như ảnh LINE (.mb), số đạt + còn thiếu nằm dưới tên; shot = ảnh LINE (bỏ đánh dấu bạn) */
  const nhomTd = ct => ({ chua: ct.filter(m => !m.vs && !(m.p >= 100)), dat: ct.filter(m => !m.vs && m.p >= 100), ve: ct.filter(m => m.vs) });
  function twoCol(r, shot) {
    const ct = r.ct || [], N = nhomTd(ct), pill = (p, c) => '<em class="evp ' + (c || 'n') + '">' + (p == null ? '–' : p + '%') + '</em>';
    const thieu = (v, tg, p, sl) => { if (tg == null || p == null) return null; if (p >= 100) return ''; const d = tg - v; return sl ? Math.ceil(d - 1e-9) + ' SL' : n2(Math.max(tg < 1 ? .01 : .1, d)) + ' tr'; };
    let stt = 0;
    const row = (ten, v, tg, p, c, o) => {
      const th = o.vs ? '' : thieu(v, tg, p, o.sl), pl = o.vs ? '<em class="evp g ve">✓<span> Về số</span></em>' : pill(p, c), i = ++stt;
      return '<tr' + (o.me ? ' class="me"' : '') + '><td>' + i + '</td><td>' + ten + (o.shot ? '' : '<span class="th2">' + n2(v) + '/' + n2(tg) + (th ? '<s>−' + th.replace(' tr', '') + '</s>' : '') + '</span>') + '</td><td>' + n2(v) + ' / ' + n2(tg) + '</td><td>' + (th == null ? '–' : th ? '<s>' + th + '</s>' : '<u>✓</u>') + '</td><td>' + pl + '</td></tr>';
    };
    const box = (k, h, sub, cot, rows, od) => '<div class="b4c evg o' + od + '"><div class="evgh ' + k + '"><b>' + h + '</b><small>' + sub + '</small></div>' +
      '<table><thead><tr><th>#</th><th>' + cot + '</th><th>Đạt / target</th><th>Còn thiếu</th><th>%</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    const mon = (k, h, sub, l, od) => l.length ? box(k, h + ' · ' + l.length + ' môn', sub, 'Môn', l.map(m => row(esc(m.ten), m.th, m.tg, m.p, m.c, { vs: m.vs, sl: m.sl, shot })).join(''), od) : '';
    const nv = r.nv.length ? box('nv', 'Nhân viên', 'chia theo target tháng', 'Tên', r.nv.map(v => row(esc(v.ten) + (v.me && !shot ? ' (bạn)' : ''), v.dt, v.tg, v.p, v.c, { me: v.me && !shot, shot })).join(''), 1) : '<div class="b4c o1"><div class="b4e">Chưa có số nhân viên</div></div>';
    stt = 0;
    const phai = mon('ch', 'Chưa đạt', '<span class="tgw">target </span>' + r.td + '%', N.chua, 2) + mon('da', 'Đạt hôm nay', 'từ 100%', N.dat, 3), ve = mon('ve', 'Đã về số', 'đủ target tháng', N.ve, 4);
    return '<div class="ev2' + (shot ? '' : ' mb') + '"><div>' + nv + ve + '</div><div>' + (phai || (ve ? '' : '<div class="b4c o2"><div class="b4e">Chưa có ảnh thi đua trong ngày</div></div>')) + '</div></div>';
  }
  /** Đầu ảnh copy bảng Nhân viên · Thi đua: 4 số tổng */
  function nvHead(x, r) {
    const ct = r.ct || [], o = (v, s, c) => '<div><b class="' + (c || '') + '">' + v + '</b><small>' + s + '</small></div>';
    return '<div class="evhd"><b>Event ' + esc(x.cfg.name) + ' · Hôm nay ' + dm(x.today && x.today.d) + '</b><span>' + (r.cuoi ? 'Cả ngày' : r.gio ? 'Đến ' + esc(r.gio.replace(':', 'h')) : '') + ' · Event ' + dm(x.cfg.from) + '–' + dm(x.cfg.to) + '</span><div class="evk4">' +
      o(vn(r.st) + ' / ' + vn(r.can) + ' tr', 'Doanh thu / cần hôm nay', r.p >= 100 ? 'g' : r.p >= 80 ? 'y' : 'r') + o(r.thieu > 0 ? vn(r.thieu) + ' tr' : '✓ Đủ', 'Còn thiếu') +
      o(r.nv.filter(v => v.p >= 100).length + ' / ' + r.nv.length, 'Nhân viên đạt') + o(ct.length ? ct.filter(m => m.vs || m.p >= 100).length + ' / ' + ct.length : '–', 'Môn thi đua đạt') + '</div></div>';
  }
  function tiles(x) {
    const n = x.tg; if (!n) return '';
    const wk = x.cfg.wk || 100;
    return '<div class="evt"><div><small>Cần / ngày thường</small><b>' + vn(n.wd) + '</b><i>triệu</i></div><div class="we"><small>Cần / T6–T7–CN</small><b>' + vn(n.we) + '</b><i>triệu · ' + wk + '%</i></div>' +
      '<div><small>Còn thiếu</small><b>' + vn(n.thieu) + '</b><i>triệu</i></div></div>' +
      (x.mt ? '<div class="evmt">Để đạt mục tiêu ' + vn(x.cfg.mt) + ' tr: ngày thường <b>' + vn(x.mt.wd) + '</b> · cuối tuần <b>' + vn(x.mt.we) + '</b> · còn thiếu <b>' + vn(x.mt.thieu) + '</b> tr</div>' : '');
  }
  function chart(x) {
    return '<div class="b4h"><h2>Theo ngày</h2>' + (x.admin ? '<span>Chạm cột để sửa số</span>' : '') + cpb('day') + '</div>' + chartBox(x);
  }
  function chartBox(x) {
    const mx = Math.max(1, ...x.days.map(d => Math.max(d.st || 0, d.need || 0)));
    return '<div class="b4c"><div class="evch">' + x.days.map(d => {
      const v = d.st != null ? d.st : d.need, h = Math.max(4, v / mx * 100);
      return '<button type="button" class="' + (d.st != null ? d.c : 'fu') + (d.we ? ' we' : '') + (d.today ? ' td' : '') + '" data-ev="day" data-d="' + d.d + '" aria-label="' + dm(d.d) + ': ' + (d.st != null ? vn(d.st) + ' tr, ' + d.p + '%' : 'cần ' + vn(d.need) + ' tr') + '">' +
        '<em>' + (d.st != null ? d.p + '%' : '') + '</em><span class="bx"><i style="height:' + h + '%"></i>' + (d.st != null ? '<u style="bottom:' + (d.need / mx * 100) + '%"></u>' : '') + '</span><small>' + thu(d.d) + '<br>' + d.d.slice(8) + '</small></button>';
    }).join('') + '</div><div class="evlg"><span style="--c:#16A34A">≥ 100%</span><span style="--c:#F5B70A">80–100%</span><span style="--c:#E11D48">&lt; 80%</span><span style="--c:var(--a-ink)">vạch = số cần ngày đó</span></div></div>';
  }
  function nvList(x) {
    if (!x.nv.length) return '';
    return '<div class="b4h"><h2>Nhân viên cả Event</h2><span>Target chia theo target tháng</span>' + cpb('all') + '</div>' + nvBox(x);
  }
  function nvBox(x, shot) {
    return '<div class="b4c">' + x.nv.map(v =>
      '<div class="b4rk' + (v.me && !shot ? ' me' : '') + '"><span class="n' + (v.rank <= 3 && v.dt > 0 ? ' g' + v.rank : '') + '">' + v.rank + '</span><span class="nm">' + esc(v.ten) + (v.me && !shot ? ' (bạn)' : '') +
      '<small>DT ' + vn(v.dt) + (v.tg != null ? ' / ' + vn(v.tg) : '') + ' tr · ' + (v.p != null ? v.p : 0) + '% target' + (v.dk != null ? ' · dự kiến ' + vn(v.dk) + ' tr' : '') + '</small></span><span class="evp ' + (v.c || 'n') + '">' + (v.pd != null ? v.pd + '%' : '–') + '</span></div>').join('') + '</div>';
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
    const c = cur || { name: '', from: '', to: '', tg: '', mt: '', wk: 150, td: 120, see: false };
    const s = A().sheet({ title: cur ? 'Cài đặt Event' : 'Tạo Event' });
    s.body.innerHTML = '<div class="b4f"><label class="lb">Tên Event</label><input class="a3-in" id="evN" value="' + esc(c.name) + '" placeholder="VD: Sale 12.12">' +
      '<div class="a3-row" style="gap:8px"><div style="flex:1"><label class="lb">Từ ngày</label><input class="a3-in" type="date" id="evF" value="' + esc(c.from) + '"></div><div style="flex:1"><label class="lb">Đến ngày</label><input class="a3-in" type="date" id="evT" value="' + esc(c.to) + '"></div></div>' +
      '<div class="a3-row" style="gap:8px"><div style="flex:1"><label class="lb">Target (triệu)</label><input class="a3-in" id="evTg" inputmode="decimal" value="' + esc(c.tg) + '"></div><div style="flex:1"><label class="lb">Mục tiêu (triệu)</label><input class="a3-in" id="evMt" inputmode="decimal" value="' + esc(c.mt || '') + '" placeholder="Không bắt buộc"></div></div>' +
      '<label class="lb">Cuối tuần T6–T7–CN so với ngày thường (%)</label><input class="a3-in" id="evWk" inputmode="numeric" value="' + esc(c.wk || 100) + '">' +
      '<div class="b4mu" style="margin:-4px 0 8px">VD 150 = mỗi ngày cuối tuần cần gấp 1,5 lần ngày thường. Target NV = target chia đều cho NV.</div>' +
      '<label class="lb">Target thi đua so với ngày thường (%)</label><input class="a3-in" id="evTd" inputmode="numeric" value="' + esc(c.td || 120) + '">' +
      '<div class="b4mu" style="margin:-4px 0 8px">VD 120 = mỗi môn cần bán gấp 1,2 lần target ngày thường, áp dụng mọi ngày trong Event.</div>' +
      '<div class="b4sw"><span><b>Cho nhân viên xem</b><small>Tắt thì chỉ Quản lý thấy Event</small></span><input type="checkbox" id="evSee"' + (c.see ? ' checked' : '') + '></div>' +
      '<button type="button" class="a3-btn" id="evSave" style="width:100%;margin-top:12px">Lưu</button>' +
      (cur ? '<button type="button" class="a3-btn sec" id="evEnd" style="width:100%;margin-top:10px">Kết thúc Event, lưu vào Event đã qua</button>' : '') +
      '<div class="b4mu" style="margin-top:12px">Số mỗi ngày tự lấy từ ảnh Realtime cuối ngày (sau 20:00) ở Doanh số. Đổi tên hoặc ngày bắt đầu = Event mới, Event cũ tự lưu lại.</div></div>';
    const v = id => s.body.querySelector('#' + id).value.trim().replace(',', '.');
    s.body.querySelector('#evSave').onclick = async e => {
      const b = e.currentTarget; b.disabled = true;
      try {
        await J('/api/ev/cfg', { name: v('evN'), from: v('evF'), to: v('evT'), tg: v('evTg'), mt: v('evMt'), wk: v('evWk'), td: v('evTd'), see: s.body.querySelector('#evSee').checked });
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

  /** Bấm tab Event: đưa bảng Nhân viên · Thi đua hôm nay lên ngay dưới đầu trang (đầu trang co lại khi cuộn nên chỉnh thêm 1 lần) */
  function xuong(el) {
    const go = smooth => {
      const g = el.querySelector('[data-evgo]'); if (!g || !g.offsetParent) return;
      const h = document.querySelector('header.top'), d = g.getBoundingClientRect().top - (h ? h.getBoundingClientRect().height : 0) - 8;
      if (Math.abs(d) > 3) scrollTo({ top: scrollY + d, behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' });
    };
    let cham = false; const st = () => { cham = true; };
    addEventListener('touchstart', st, { passive: true, once: true });
    requestAnimationFrame(() => go(true));
    setTimeout(() => { removeEventListener('touchstart', st); if (!cham) go(true); }, 700);
  }
  /** Vẽ cả màn Event vào el */
  function block(el) {
    css(); loadH2c().catch(() => {});
    let X = null;
    const draw = async jump => {
      const y0 = scrollY;
      if (!el.innerHTML) el.innerHTML = '<div class="sk" style="height:180px;border-radius:20px"></div>';
      try { X = await J('/api/ev'); } catch (e) { el.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; return; }
      if (X.none) {
        el.innerHTML = '<div class="b4c"><div class="b4e">Chưa có Event nào đang chạy.' + (X.admin ? '<br><button type="button" class="a3-btn" data-ev="new" style="margin-top:12px">Tạo Event</button>' : '') + '</div></div>' + oldList(X.old);
        return;
      }
      el.innerHTML = card(X) + rtCard(X) + tiles(X) + chart(X) + nvList(X) + oldList(X.old);
      const ch = el.querySelector('.evch .td') || el.querySelector('.evch .fu');
      if (ch) { const c = ch.parentElement; c.scrollLeft += ch.getBoundingClientRect().left - c.getBoundingClientRect().left - (c.clientWidth - ch.offsetWidth) / 2; }
      if (jump === true && Math.abs(scrollY - y0) < 40) xuong(el);
    };
    el.onclick = e => {
      const b = e.target.closest('[data-ev]'); if (!b) return;
      const k = b.dataset.ev;
      if (k === 'copy') { if (X) copy(b.dataset.k, X, b); return; }
      if (k === 'cfg') return cfgSheet(X && X.cfg, draw);
      if (k === 'new') return cfgSheet(null, draw);
      if (k === 'day' && X && X.admin) return daySheet(X, b.dataset.d, draw);
    };
    draw(true);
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
