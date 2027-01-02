/* Phiếu mua hàng (coupon giờ vàng, thay trang GAS phieu/): chọn sản phẩm → SĐT khách → ra mã + QR; hoàn trả, báo đã dùng; quản lý dán mail nạp mã, xem thống kê.
   Máy chủ app/src/pmh.js (/api/pmh*). Dùng lại kiểu qs- của quyst.js, QR của bgpdf.js; lớp riêng bắt đầu bằng pm5-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t), ok = m => window.UXFX ? UXFX.ok(m) : toast(m);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, ''), vn = ms => new Date(ms + 252e5).toISOString(), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), luc = ms => vn(ms).slice(11, 16) + ' ' + dm(vn(ms));
  const tien = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ', SDT = /(?:^|\D)((?:84|0)(?:[ .-]?\d){9})(?!\d)/,
    sdtOf = s => String(s || '').replace(/[\s.()-]/g, '').replace(/^\+?84(?=\d{9}$)/, '0'), sdtT = s => String(s || '').replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3'), laDon = x => !!x && /^01896SO/.test(x.don);   // laDon: mã lấy trước 4.148 còn ghi mã đơn, bỏ được sau 04/01/2027
  const CSS = '<style data-keep id="pm5css">' +
    '.pm5-c{font:800 36px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330;margin:4px 0 6px}.pm5-ma{font:800 34px/1.15 ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;overflow-wrap:anywhere;-webkit-user-select:all;user-select:all;color:var(--a-ink);text-align:center;margin:4px 0 12px}' +
    '.pm5-qr{display:block;width:min(200px,56vw);margin:0 auto 14px;padding:12px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1px var(--a-line)}.pm5-qr svg{display:block;width:100%;height:auto}' +
    '.pm5-d{position:relative}.pm5-d .a3-in{padding-right:76px}.pm5-d button{position:absolute;right:4px;top:50%;transform:translateY(-50%);min-height:44px;padding:0 14px;font-weight:800;font-size:14px;color:var(--a-ink)}' +
    '.pm5-hd{white-space:pre-line;overflow-wrap:anywhere;padding:14px 16px;font-size:15px;line-height:1.55}.pm5-h{flex:none;width:30px;text-align:center;font:800 22px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-mut)}.pm5-h.t{color:#C98A00}html[data-theme=dark] .pm5-h.t{color:#F5C330}' +
    '.pm5-g{flex:0 0 124px;width:124px!important;text-align:right}.a3-ta.pm5-t{min-height:220px;height:220px;font-size:16px}.qs-g:disabled{opacity:.5}</style>';
  const css = () => { Q().css(); if (!document.getElementById('pm5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => A().sheet(Object.assign({ title, html, full: false }, o || {})), H3 = (t, x) => '<div class="qs-h"' + (x || '') + '><h3>' + t + '</h3></div>', box = l => '<div class="qs-c">' + l.join('') + '</div>';
  const sdtO = don => don ? '<label class="a3-lb" for="pmDon">Mã đơn hàng</label><input class="a3-in" id="pmDon" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="01896SO + 11 số">' :
    '<label class="a3-lb" for="pmDon">SĐT khách</label><div class="pm5-d"><input class="a3-in" id="pmDon" type="tel" inputmode="numeric" maxlength="16" autocomplete="off" placeholder="10 số"><button type="button" data-pm="dan">Dán</button></div>';
  const sdtLay = (s, don) => { const v = sdtOf(s.body.querySelector('#pmDon').value); if (don) return v; if (!/^0\d{9}$/.test(v)) throw new Error('SĐT khách phải đủ 10 số, bắt đầu bằng 0.'); return v; };
  async function dan(s) { try { const m = SDT.exec(await navigator.clipboard.readText()); if (!m) return toast('Chưa thấy SĐT 10 số trong nội dung vừa copy', 'err'); s.body.querySelector('#pmDon').value = sdtOf(m[1]); } catch (e) { toast('Chạm giữ vào ô rồi chọn Dán'); } }
  const chep = (t, m) => navigator.clipboard.writeText(t).then(() => toast(m), () => toast('Chạm giữ vào mã để copy'));

  /** Đóng bảng s xong hẳn mới làm việc tiếp: mở bảng mới ngay lúc đang đóng thì nút Back của trình duyệt đóng luôn bảng mới */
  const dongRoi = (s, f) => { s.o.onClose = f; s.close(); };

  let QJ = null; const qrJs = () => window.BGPDF ? Promise.resolve() : QJ = QJ || new Promise((y, n) => { const s = document.createElement('script'); s.src = '/bgpdf.js?v=4.49.0'; s.onload = y; s.onerror = () => { QJ = null; s.remove(); n(new Error('Mạng yếu, chưa vẽ được QR.')); }; document.head.appendChild(s); });
  const veQr = el => qrJs().then(() => { const M = BGPDF._t.qr(el.dataset.ma), n = M.length; let d = ''; M.forEach((r, y) => r.forEach((b, x) => { if (b) d += 'M' + x + ' ' + y + 'h1v1h-1z'; })); el.innerHTML = '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Mã QR"><path d="' + d + '" fill="#000"/></svg>'; }).catch(() => el.remove());

  /* ================= Màn chính ================= */
  let MAIN = null, D = null;
  const song = () => MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on'), nhan = m => { D = m; if (song()) MAIN.draw(); };
  async function open() {
    css(); if (song()) return J('/api/pmh').then(nhan).catch(e => toast(e.message, 'err'));
    const s = MAIN = A().sheet({ title: 'Phiếu mua hàng', html: '<div class="sk" style="height:160px"></div>', onClose: () => { if (MAIN === s) MAIN = null; } });
    s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = html(D); s.body.scrollTop = y; };
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-pm]'); if (!b) return; const a = b.dataset.pm; if (a === 'lay') return laySheet(D.loai[+b.dataset.i]); if (a === 'ma') return maSheet(D.ds.find(x => x.id === +b.dataset.i)); if (a === 'hd') return hdSheet(); if (a === 'mail') return mailSheet(); if (a === 'tk') return tkSheet(); if (a === 'do') return Q().run(b, async () => { nhan((await J('/api/pmh/do', {})).man); theoDoi(); }); });
    try { D = await J('/api/pmh'); s.draw(); theoDoi(); } catch (e) { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
  }
  /** Đang dò mail thì hỏi lại app mỗi 5 giây cho tới khi xong */
  let HEN = 0; const dangDo = () => D && D.do && D.do.st === 'mo'; function theoDoi() { clearTimeout(HEN); if (!dangDo() || !song()) return; HEN = setTimeout(async () => { if (!song()) return; try { if (!document.hidden) { const m = await J('/api/pmh'); if (JSON.stringify([m.do, m.loai, m.ds]) !== JSON.stringify([D.do, D.loai, D.ds])) nhan(m); } } catch (e) { } theoDoi(); }, 5000); }
  const chuDo = () => dangDo() ? 'Đang dò mail' + (D.do.may ? ' trên ' + D.do.may : ', chờ máy tính nhận') + '…' : D.do ? 'Dò mail lúc ' + luc(D.do.at) + ': ' + D.do.chu : 'Sáng thứ 6 máy tính tự dò mail 1 lần.';
  const qlNut = () => D.ql ? '<div class="qs-2"><button type="button" class="a3-btn' + (D.loai.length ? ' sec' : '') + '" data-pm="do"' + (dangDo() ? ' disabled' : '') + '>' + ic('tim') + (dangDo() ? 'Đang dò…' : 'Dò mail') + '</button><button type="button" class="a3-btn sec" data-pm="mail">' + ic('clip') + 'Dán mail</button></div><button type="button" class="a3-btn sec" data-pm="tk">' + ic('chart') + 'Thống kê</button><p class="qs-sm" role="status" style="margin:10px 4px">' + esc(chuDo()) + '</p>' : '';
  const dong = x => '<button type="button" class="qs-g" data-pm="ma" data-i="' + x.id + '"><span class="qs-t"><b>' + esc(x.loai) + '</b><small>' + esc((x.own ? '' : short(x.nv) + ' · ') + luc(x.at) + (laDon(x) ? ' · đơn …' + x.don.slice(-3) : ' · SĐT ' + (x.xem ? sdtT(x.don) : '…' + x.don.slice(-3)))) + '</small></span><span class="qs-r"><b style="font-size:13.5px">' + esc(x.ma) + '</b>' + (x.st === 'dung' ? '<span class="qs-p r">Báo đã dùng</span>' : '') + '</span></button>';
  function html(d) {
    if (!d.loai.length) return '<div class="a3-empty">' + ic('cart') + '<b>Chưa có PMH tuần này</b><br>' + (d.ql ? 'Bấm Dò mail để máy tính đọc mail trên portal, hoặc copy mail rồi bấm Dán mail.' : 'Quản lý nạp mã xong là hiện ở đây.') + '</div>' + qlNut();
    const con = d.loai.reduce((t, x) => t + x.con, 0), tong = d.loai.reduce((t, x) => t + x.tong, 0), nay = vn(d.now).slice(0, 10), cho = d.tu > nay, toi = d.ds.filter(x => x.own), kia = d.ds.filter(x => !x.own);
    return '<div class="qs-k"><small>Coupon giờ vàng · ' + (d.tu === d.den ? dm(d.tu) : dm(d.tu) + ' đến ' + dm(d.den)) + '</small><div class="pm5-c">Còn ' + con + '/' + tong + ' mã</div><small>' + (cho ? 'Bắt đầu lấy mã từ ' + dm(d.tu) : 'Dùng chung cả đợt, hết lúc ' + luc(d.het)) + '</small></div>' + qlNut() +
      (d.hd ? '<button type="button" class="a3-btn sec" data-pm="hd" style="margin-bottom:4px">' + ic('qt') + 'Hướng dẫn và lỗi APPOS</button>' : '') +
      H3('Chọn sản phẩm') + box(d.loai.map((x, i) => '<button type="button" class="qs-g" data-pm="lay" data-i="' + i + '"' + (x.con && !cho ? '' : ' disabled') + '><span class="qs-t"><b>' + esc(x.loai) + '</b>' + (x.gia ? '<small>Giá bán ' + tien(x.gia) + '</small>' : '') + '</span><span class="qs-p ' + (!x.con ? 'r' : x.con <= 3 ? 'y' : 'g') + '">' + (x.con ? 'Còn ' + x.con : 'Hết mã') + '</span></button>')) +
      (toi.length ? H3('Mã bạn đã lấy') + box(toi.map(dong)) : '') + (kia.length ? H3('Mã người khác đã lấy') + box(kia.map(dong)) : '');
  }
  const hdSheet = () => sheet('Hướng dẫn và lỗi APPOS', '<div class="qs-c pm5-hd">' + esc(D.hd).replace(/https:\/\/[^\s<]+/g, u => '<a href="' + u + '" target="_blank" rel="noopener" style="color:var(--a-ink);text-decoration:underline">' + u + '</a>') + '</div>');

  /* ---------- lấy mã ---------- */
  function laySheet(x) {
    const s = sheet('Lấy mã', '<div class="qs-c"><div class="qs-g"><span class="qs-t"><b>' + esc(x.loai) + '</b>' + (x.gia ? '<small>Giá bán ' + tien(x.gia) + '</small>' : '') + '</span><span class="qs-p g">Còn ' + x.con + '</span></div></div>' + sdtO() + '<p class="qs-sm" style="margin:8px 4px 0">Mỗi SĐT lấy 1 mã cho mỗi loại trong đợt. Người lấy: ' + esc(short(D.me)) + '.</p><button type="button" class="a3-btn" data-pm="ok" style="margin-top:16px">Lấy mã</button>');
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-pm]'); if (!b) return; if (b.dataset.pm === 'dan') return dan(s);
      Q().run(b, async () => { const r = await J('/api/pmh/lay', { loai: x.loai, don: sdtLay(s) }); nhan(r.man); dongRoi(s, () => maSheet(r.ma)); });
    });
  }
  function maSheet(x) {
    if (!x) return; const mo = x.st === 'lay', s = sheet(mo ? 'Mã coupon' : 'Mã đã báo dùng', '<div class="pm5-ma">' + esc(x.ma) + '</div>' + (mo && x.xem ? '<div class="pm5-qr" data-ma="' + esc(x.ma) + '"></div><button type="button" class="a3-btn" data-pm="copy" style="margin-bottom:12px">' + ic('clip') + 'Copy mã</button>' : '') +
      '<div class="qs-c" style="padding:4px 14px">' + [['Sản phẩm', x.loai], x.gia && ['Giá bán', tien(x.gia)], [laDon(x) ? 'Mã đơn' : 'SĐT khách', sdtT(x.don)], ['Người lấy', short(x.nv)], ['Lúc', luc(x.at)]].filter(Boolean).map(k => '<div class="qs-kv"><span>' + k[0] + '</span><b>' + esc(k[1]) + '</b></div>').join('') + '</div>' +
      (mo ? '<div class="qs-2"><button type="button" class="a3-btn sec" data-pm="hoan">Hoàn trả</button><button type="button" class="a3-btn sec" data-pm="dung">Báo đã dùng</button></div>' : ''));
    const q = s.body.querySelector('.pm5-qr'); if (q) veQr(q);
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-pm]'); if (!b) return; const a = b.dataset.pm; if (a === 'copy') return chep(x.ma, 'Đã copy mã'); xuLy(x, a, f => dongRoi(s, f)); });
  }
  function xuLy(x, a, xong) {
    const H = a === 'hoan', s = sheet(H ? 'Hoàn trả mã' : 'Báo mã đã dùng', '<p class="qs-sm">' + (H ? 'Khách không dùng thì trả mã lại kho cho bạn khác. Nhập đúng ' + (laDon(x) ? 'mã đơn' : 'SĐT khách') + ' đã nhập khi lấy mã.' : 'Báo khi APPOS ghi mã đã sử dụng, hoặc bấm Thử lại khoảng 10 lần vẫn không thêm được. Mã cũ bị khoá, app đưa ngay mã khác cùng loại cho khách này.') + '</p>' + sdtO(laDon(x)) +
      (H ? '' : '<label class="a3-lb" for="pmGhi">APPOS báo gì (không bắt buộc)</label><input class="a3-in" id="pmGhi" maxlength="200">') + '<button type="button" class="a3-btn" data-pm="ok" style="margin-top:16px">' + (H ? 'Hoàn trả' : 'Khoá mã này, lấy mã khác') + '</button>');
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-pm]'); if (!b) return; if (b.dataset.pm === 'dan') return dan(s);
      Q().run(b, async () => { const g = s.body.querySelector('#pmGhi'), r = await J('/api/pmh/' + a, { id: x.id, don: sdtLay(s, laDon(x)), ghi: g ? g.value : '' }); nhan(r.man); dongRoi(s, () => xong(() => { if (H) return ok('Đã hoàn trả'); if (r.ma) { maSheet(r.ma); toast('Đã đổi mã khác'); } else toast('Đã khoá mã. Loại này hết mã để đổi.', 'err'); })); });
    });
  }

  /* ---------- quản lý ---------- */
  function mailSheet() {
    const s = sheet('Dán mail coupon', '', { full: true }); let text = '', R = null;
    const b1 = () => { s.body.innerHTML = '<p class="qs-sm">Mở mail "MÃ COUPON ÁP DỤNG CHO ..." trên portal, chọn hết nội dung, copy rồi dán vào đây.</p><textarea class="a3-ta pm5-t" id="pmT" placeholder="Dán cả nội dung mail"></textarea><button type="button" class="a3-btn" data-pm="doc" style="margin-top:12px">Đọc mã trong mail</button>'; s.body.querySelector('#pmT').value = text; };
    const b2 = () => {
      s.body.innerHTML = '<div class="qs-k"><small>Đọc được trong mail</small><div class="pm5-c">' + R.moi + ' mã mới</div><small>' + ([R.trung && R.trung + ' mã đã có, bỏ qua', R.cu && R.cu + ' mã quá hạn, bỏ qua'].filter(Boolean).join(' · ') || 'Chưa có mã nào bị trùng') + '</small></div>' +
        (R.nLoi ? '<div class="qs-al">' + ic('bellR') + '<span>' + R.nLoi + ' dòng không đọc được mã: ' + R.loi.map(esc).join(' · ') + '</span></div>' : '') +
        (R.ds.length ? H3('Giá bán từng sản phẩm') + box(R.ds.map((x, i) => '<div class="qs-g"><span class="qs-t"><b>' + esc(x.loai) + '</b><small>' + x.n + ' mã · ngày ' + x.ngay.map(dm).join(', ') + '</small></span><input class="a3-in pm5-g" data-gia="' + i + '" inputmode="numeric" placeholder="Chưa có" aria-label="Giá bán ' + esc(x.loai) + '" value="' + (x.gia ? tien(x.gia).slice(0, -1) : '') + '"></div>')) + '<p class="qs-sm">App chỉ điền giá khi mail ghi rõ. Kiểm lại trước khi nạp, không có thì để trống.</p>' +
          H3('Hướng dẫn và lỗi APPOS') + '<textarea class="a3-ta pm5-t" id="pmH"></textarea><p class="qs-sm" style="margin-top:8px">Chép từ mail, nhân viên xem được phần này. Xoá bớt chỗ không cần.</p><button type="button" class="a3-btn" data-pm="nap">Nạp ' + (R.moi ? R.moi + ' mã' : 'lại giá và hướng dẫn') + '</button>' : '<div class="a3-empty">' + (R.cu ? 'Các mã trong mail đều đã quá hạn.' : 'Không thấy dòng mã coupon nào.') + '</div>') +
        '<button type="button" class="a3-btn sec" data-pm="lai" style="margin-top:8px">Dán lại</button>';
      const h = s.body.querySelector('#pmH'); if (h) h.value = R.hd; s.body.scrollTop = 0;
    };
    b1(); s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-pm]'); if (!b) return; const a = b.dataset.pm; if (a === 'lai') return b1();
      if (a === 'doc') return Q().run(b, async () => { text = s.body.querySelector('#pmT').value; if (!text.trim()) throw new Error('Dán nội dung mail vào trước.'); R = await J('/api/pmh/doc', { text }); b2(); });
      if (a === 'nap') return Q().run(b, async () => { const gia = {}; s.body.querySelectorAll('[data-gia]').forEach(i => { gia[R.ds[+i.dataset.gia].loai] = +i.value.replace(/\D/g, '') || 0; }); const r = await J('/api/pmh/nap', { text, gia, hd: s.body.querySelector('#pmH').value }); nhan(r.man); s.close(); ok(r.moi ? 'Đã nạp ' + r.moi + ' mã' : 'Đã lưu, không có mã mới'); });
    });
  }
  function tkSheet() {
    const K = [['tuan', 'Tuần này'], ['truoc', 'Tuần trước'], ['thang', 'Tháng này'], ['thangt', 'Tháng trước']], s = sheet('Thống kê giờ vàng', '<div class="sk" style="height:160px"></div>', { full: true }); let k = 'tuan', lan = 0;
    const ve = d => {
      const t = K.find(x => x[0] === k)[1], tg = d.ds.reduce((a, x) => a + x.tien, 0), ky = t + ', ' + dm(vn(d.a)) + ' đến ' + dm(vn(d.z - 864e5)); let h = 0;
      s.body.innerHTML = '<div class="a3-chips" style="margin-bottom:12px">' + K.map(x => '<button type="button" class="a3-chip' + (x[0] === k ? ' on' : '') + '" data-k="' + x[0] + '" style="min-height:44px">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="qs-k"><small>' + ky + '</small><div class="pm5-c">' + d.dung + (d.tong ? '/' + d.tong : '') + ' mã đã lấy</div><small>' + (tg ? 'Giá trị hàng ' + tien(tg) : 'Không tính mã đã hoàn trả') + '</small></div>' +
        (d.ds.length ? '<div class="qs-c" style="position:relative" data-cp="Giờ vàng giá sốc|' + ky + '"><div class="qs-sub">Ai tận dụng tốt</div>' + d.ds.map(x => '<div class="qs-g"><span class="pm5-h' + (x.n && h < 3 ? ' t' : '') + '">' + (x.n ? ++h : '') + '</span><span class="qs-t"><b>' + esc(short(x.nv)) + '</b><small>' + [x.don + ' khách', x.hoan && 'hoàn ' + x.hoan, x.bao && 'báo đã dùng ' + x.bao].filter(Boolean).join(' · ') + '</small></span><span class="qs-r"><span class="qs-v">' + x.n + ' mã</span>' + (x.tien ? '<small style="font-size:12.5px;color:var(--a-mut)">' + tien(x.tien) + '</small>' : '') + '</span></div>').join('') + '</div>' : '<div class="a3-empty">Chưa ai lấy mã trong thời gian này.</div>') +
        (d.ds.length && d.khong.length ? H3('Chưa lấy mã nào · ' + d.khong.length) + '<div class="qs-c" style="padding:12px 14px;font-size:14.5px;line-height:1.6">' + d.khong.map(n => esc(short(n))).join(', ') + '</div>' : '') +
        (d.loai.length ? H3('Theo sản phẩm') + box(d.loai.map(x => '<div class="qs-g"><span class="qs-t"><b>' + esc(x.loai) + '</b><div class="qs-b"><i style="width:' + Math.round(x.n / x.tong * 100) + '%"></i></div></span><span class="qs-v">' + x.n + '/' + x.tong + '</span></div>')) : '');
    };
    const tai = () => { const l = ++lan; return J('/api/pmh/tk?k=' + k).then(d => { if (l === lan) ve(d); }).catch(e => { if (l === lan) s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }); };
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { k = b.dataset.k; tai(); } }); tai();
  }
  window.PMH5 = { open };
})();
