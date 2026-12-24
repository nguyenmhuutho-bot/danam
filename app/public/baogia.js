/* Báo giá gửi khách (4.45.0): nhập trên điện thoại → PDF A4 / ảnh gửi Zalo, mail; sửa lại được, nhắc gọi lại khách. Máy chủ app/src/baogia.js (/api/bg*), dựng trang bgpdf.js.
   Dùng lại CSS qs- + ô tiền của quyst.js (window.QST); CSS riêng bắt đầu bằng bg4- (bg5- là của chat.js). Giá do người lập nhập, máy không tự lấy giá. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const dot = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.'), tien = v => dot(v) + 'đ', so = s => String(s || '').replace(/\D/g, '');
  const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '', short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const sdtT = s => String(s || '').replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3'), kd = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const phone = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const gioT = ms => new Date(ms).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  const wait = ms => new Promise(r => setTimeout(r, ms)), fresh = () => window.B4 && B4.load && B4.load();
  const KM = ['Miễn phí giao hàng', 'Miễn phí công lắp đặt', 'Bảo hành 12 tháng', 'Bảo hành 24 tháng', 'Bảo hành 36 tháng', 'Lỗi 1 đổi 1 trong tháng đầu'], KM0 = [KM[0]];
  const NH = [['970422', 'MB Bank'], ['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970418', 'BIDV'], ['970405', 'Agribank'], ['970407', 'Techcombank'], ['970416', 'ACB'], ['970432', 'VPBank'], ['970423', 'TPBank'], ['970403', 'Sacombank'], ['970437', 'HDBank'], ['970441', 'VIB'], ['970443', 'SHB'], ['970448', 'OCB'], ['970426', 'MSB']];
  /** Nhóm vật tư đi kèm tên máy: chỉ hiện khi báo giá có món liên quan */
  const VT = {
    ml: s => /may lanh|dieu hoa/.test(kd(s)), mg: s => /may giat/.test(kd(s)), ln: s => /loc nuoc/.test(kd(s)), nn: s => /nuoc nong(?! lanh)/.test(kd(s)) && !/loc nuoc/.test(kd(s)),
    tv: s => /(^|\s)(tivi|ti vi|tv)(\s|$)/.test(kd(s)), qt: s => /quat tran/.test(kd(s)), ba: s => /bếp.*(^|\s)âm(\s|$)/.test(s)
  };
  const vtCua = sp => Object.keys(VT).filter(k => sp.some(s => VT[k](String(s.ten || '').normalize('NFC').toLowerCase())));
  const tongOf = sp => sp.reduce((a, s) => a + (s.giam || s.gia || 0) * (s.sl || 1), 0);

  const CSS = '<style data-keep id="bg4css">' +
    '.bg4-3{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;gap:12px}.bg4-3 b{display:block;font:800 30px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif;white-space:nowrap}.bg4-3 span{font-size:12.5px;font-weight:600;opacity:.85}.bg4-3 .y b{color:#F5C330}' +
    '.bg4-sp{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);padding:12px 14px 14px;margin-bottom:12px;color:var(--a-ink)}.bg4-sp .a3-in{box-shadow:inset 0 0 0 1px var(--a-line)}.bg4-sh{display:flex;align-items:center;min-height:32px;font-size:15px;font-weight:800}.bg4-sh span{flex:1}.bg4-sh button{width:44px;height:44px;margin:-6px -12px -6px 0;display:grid;place-items:center;color:var(--a-mut)}.bg4-sh .ic{width:18px;height:18px}.bg4-sp .a3-lb{margin-top:10px}' +
    '.bg4-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bg4-2>div{min-width:0}.bg4-2 .a3-in{min-width:0}' +
    '.bg4-sl{display:flex;align-items:center;gap:12px;margin-top:12px}.bg4-sl>span:first-child{flex:1;font-size:14px;font-weight:700}.bg4-st{display:flex;align-items:center;border-radius:14px;box-shadow:inset 0 0 0 1px var(--a-line)}.bg4-st button{width:46px;height:44px;font-size:22px;font-weight:700;color:var(--a-ink)}.bg4-st input{width:46px;height:44px;border:0;background:none;text-align:center;font:800 17px "Be Vietnam Pro",sans-serif;color:var(--a-ink);padding:0}' +
    '.bg4-km{display:flex;flex-wrap:wrap;gap:8px}.bg4-km .a3-chip{min-height:44px;margin:0}.bg4-er{color:var(--a-red);font-size:13px;font-weight:700;margin:6px 2px 0;line-height:1.4}.bg4-er:empty,.bg4-nt:empty{display:none}.bg4-nt{font-size:13px;color:var(--a-mut);margin:6px 2px 0;line-height:1.45}.bg4-nt.r{color:var(--a-red);font-weight:700}' +
    '.bg4-sw{display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 0}.bg4-sw span{flex:1;font-size:14.5px;font-weight:700;line-height:1.35}.bg4-sw small{display:block;font-size:12.5px;font-weight:500;color:var(--a-mut);margin-top:2px}' +
    '.bg4-add{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;border-radius:18px;box-shadow:inset 0 0 0 1.5px var(--a-line);background:var(--a-card);color:var(--a-ink);font-size:15px;font-weight:800;margin-bottom:12px}.bg4-add .ic{width:18px;height:18px}' +
    '.bg4-ft{position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));z-index:3;padding:16px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 20%)}.bg4-ft>div{display:flex;align-items:center;gap:12px;padding:9px 9px 9px 16px;border-radius:18px;background:#0B1B3F;color:#fff;box-shadow:0 12px 28px -10px rgba(11,27,63,.6)}html[data-theme=dark] .bg4-ft>div{background:#1B2233;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}.bg4-ft p{flex:1;min-width:0;margin:0;font-size:12.5px;font-weight:600;line-height:1.3}.bg4-ft p b{display:block;font:800 25px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330;white-space:nowrap}.bg4-ft .bg4-ok{flex:none;min-height:48px;padding:0 18px;border-radius:14px;background:#F5C330;color:#0B1B3F;font-size:15px;font-weight:800}.bg4-ft .bg4-ok:disabled{opacity:.6}' +
    '.bg4-gf{display:grid;grid-template-columns:1fr 1fr;gap:8px;position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));z-index:3;margin:0 -14px;padding:18px 14px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 26%)}@media (min-width:800px){.bg4-gf{border-radius:0 0 24px 24px}}.bg4-gf .a3-btn{padding:0 8px}.bg4-gf .a3-btn.sec{background:var(--a-card);box-shadow:inset 0 0 0 1.5px var(--a-line)}' +
    '.bg4-pv{display:flex;gap:10px;margin:0 -14px 12px;padding:2px 14px 18px;overflow-x:auto;-webkit-overflow-scrolling:touch;scroll-snap-type:x mandatory;scroll-padding:0 14px;scrollbar-width:none}.bg4-pv::-webkit-scrollbar{display:none}.bg4-pv>*{flex:0 0 100%;min-width:0}.bg4-pv.nh>*{flex-basis:92%}.bg4-pv button{display:block;scroll-snap-align:start;padding:0;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px var(--a-line),0 14px 18px -16px rgba(15,23,42,.45)}.bg4-pv canvas{display:block;width:100%;height:auto}.bg4-zo{overflow:auto;-webkit-overflow-scrolling:touch;background:#fff;border-radius:10px;margin-bottom:12px}.bg4-zo canvas{display:block;width:1100px;height:auto}' +
    '.bg4-hd{display:flex;align-items:center;gap:8px;margin:0 4px 10px;font-size:14px;font-weight:700;color:var(--a-mut)}.bg4-hd span:first-child{flex:1;min-width:0}.bg4-ck{display:inline-block;padding:9px 0;margin:-9px 0;font-weight:800;text-decoration:underline;text-underline-offset:3px;color:var(--a-ink)}' +
    '.bg4-i{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:#16A34A;background:#DCFCE7}.bg4-i .ic{width:20px;height:20px}html[data-theme=dark] .bg4-i{background:rgba(22,163,74,.25);color:#86EFAC}.bg4-lk{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 18px;margin-top:6px}.bg4-lk .qs-lk{margin:0}' +
    '.bg4-vt{padding:12px 14px}.bg4-vt+.bg4-vt{border-top:1px solid var(--a-line)}.bg4-vt>div{display:grid;grid-template-columns:1fr 84px 44px;gap:8px;margin-top:8px}.bg4-vt .a3-in{min-width:0}.bg4-vt button{display:grid;place-items:center;color:var(--a-mut)}.bg4-vt .ic{width:18px;height:18px}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('bg4css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const box = l => '<div class="qs-c">' + l.join('') + '</div>', H3 = (t, b) => '<div class="qs-h"><h3>' + t + '</h3>' + (b || '') + '</div>';
  let PJ = null;
  const pdfJs = () => window.BGPDF && BGPDF._t.IMG ? BGPDF.nap() : PJ = PJ || new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/bgpdf.js?v=4.49.0'; s.onload = ok; s.onerror = () => { PJ = null; s.remove(); no(new Error('Mạng yếu, chưa tải được mẫu báo giá. Thử lại nhé.')); }; document.head.appendChild(s); }).then(() => BGPDF.nap()).catch(e => { PJ = null; throw e; });
  /** Dữ liệu báo giá → các trang để vẽ */
  const veTrang = v => BGPDF.trang(Object.assign({}, v, { vt: (v.vt || []).map(x => ({ t: x.t, vat: x.vat, gc: x.gc, d: x.d.map(r => ({ n: r.n, gc: r.gc, g: dot(r.g) + ' đ' + (r.dv ? '/' + r.dv : '') })) })) }));

  /* ================= Màn chính ================= */
  let MAIN = null, D = null, SEG = '';
  const load = async () => { D = await J('/api/bg'); }, reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  const canGoi = (g, nay) => g.st === 'cho' && g.gui && g.goi && g.goi <= nay;
  function pill(g, nay) {
    if (g.st === 'chot') return '<span class="qs-p g">Đã chốt</span>'; if (g.st === 'khong') return '<span class="qs-p">Không mua</span>'; if (!g.gui) return '<span class="qs-p y">Chưa gửi</span>';
    return canGoi(g, nay) ? '<span class="qs-p r">Gọi lại</span>' : g.goi ? '<span class="qs-p">Gọi ' + dm(g.goi) + '</span>' : '<span class="qs-p">Đang chờ</span>';
  }
  const dong = (g, nay, nv) => '<button type="button" class="qs-g" data-bg="xem" data-id="' + esc(g.id) + '"><span class="qs-t"><b>' + esc(g.ten) + '</b><small>' + esc([nv ? short(g.nv) : '', dm(g.ngay), g.mon].filter(Boolean).join(' · ')) + (g.lan ? ' · sửa lần ' + g.lan : '') + '</small></span><span class="qs-r"><span class="qs-v">' + tien(g.tong) + '</span>' + pill(g, nay) + '</span></button>';
  const nhom = (l, nay, nv) => [['Cần gọi lại', g => canGoi(g, nay)], ['Chưa gửi khách', g => g.st === 'cho' && !g.gui], ['Đang chờ khách', g => g.st === 'cho' && g.gui && !canGoi(g, nay)], ['Đã xong', g => g.st !== 'cho']].map(([t, f]) => { const x = l.filter(f); return x.length ? H3(t + ' · ' + x.length) + box(x.map(g => dong(g, nay, nv))) : ''; }).join('');
  const nhap = id => { try { const n = JSON.parse(localStorage.getItem('bgN' + (id || ''))); return n && Date.now() - n.at < 3 * 864e5 ? n : null; } catch (e) { return null; } };
  const giuNhap = (id, V) => { try { V ? localStorage.setItem('bgN' + (id || ''), JSON.stringify(Object.assign({ at: Date.now() }, V))) : localStorage.removeItem('bgN' + (id || '')); } catch (e) {} };

  async function open(id) {
    css();
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); if (id) xemSheet(id, reload); return; }
    SEG = ''; const s = A().sheet({ title: 'Báo giá', html: '<div class="sk" style="height:150px"></div>', onClose: () => { if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = mainHtml(); s.body.scrollTop = y; };
    s.body.addEventListener('click', click); s.body.addEventListener('input', tim); if (id) xemSheet(id, reload);
    try { await load(); s.draw(); pdfJs().catch(() => {}); } catch (e) { err(s.body, e); }
  }
  function mainHtml() {
    const d = D, seg = d.ql ? SEG || 'ca' : 'toi', l = seg === 'ca' ? d.ca : d.ds, n = nhap(''), t = d.thang;
    return '<button type="button" class="a3-btn" data-bg="moi" style="margin-bottom:12px">' + ic('plus') + (n ? 'Nhập tiếp báo giá đang dở' : 'Lập báo giá') + '</button>' +
      (d.hd ? '<a class="a3-btn sec" id="bg4Hd" href="' + esc(d.hd) + '" target="_blank" rel="noopener" style="margin-bottom:12px;text-decoration:none">' + ic('bill') + 'Hợp đồng mua bán</a>' : '') +
      (d.ql && !d.cfg.stk ? '<button type="button" class="qs-al" data-bg="cfg">' + ic('alert') + '<span>Chưa có số tài khoản nhận tiền, báo giá chưa có mã QR. Bấm để nhập.</span></button>' : '') +
      (d.ql ? '<div class="a3-seg"><button type="button" class="' + (seg === 'ca' ? 'on' : '') + '" data-bg="seg" data-s="ca">Cả siêu thị</button><button type="button" class="' + (seg === 'toi' ? 'on' : '') + '" data-bg="seg" data-s="toi">Của tôi</button></div>' : '') +
      (seg === 'ca' ? '<div class="qs-k"><div class="bg4-3"><div><b>' + t.n + '</b><span>Báo giá T' + (+d.nay.slice(5, 7)) + '</span></div><div><b>' + t.c + '</b><span>Đã chốt</span></div><div class="y"><b>' + tien(t.t) + '</b><span>Tiền đã chốt</span></div></div></div>' : '') +
      (l.length ? '<input class="a3-in" type="search" id="bg4Q" autocomplete="off" placeholder="Tìm tên, SĐT, số báo giá, tên máy" aria-label="Tìm báo giá"><div id="bg4R"></div>' : '') +
      '<div id="bg4T">' + (l.length ? nhom(l, d.nay, seg === 'ca') : '<div class="a3-empty">' + ic('bill') + 'Chưa có báo giá nào.<br>Nhập khách và sản phẩm, app ra file PDF để gửi Zalo hoặc mail.</div>') + '</div>' +
      '<div class="bg4-lk"><button type="button" class="qs-lk" data-bg="vt">Bảng giá vật tư</button><button type="button" class="qs-lk" data-bg="toi">Tên, SĐT của tôi</button>' + (d.ql ? '<button type="button" class="qs-lk" data-bg="cfg">Cài đặt báo giá</button>' : '') + '</div>';
  }
  let TT = 0;
  function tim(e) {
    if (e.target.id !== 'bg4Q') return; const q = e.target.value.trim(), t = ++TT, R = MAIN.body.querySelector('#bg4R'), T = MAIN.body.querySelector('#bg4T'); if (q.length < 3) { R.innerHTML = ''; T.hidden = false; return; }
    setTimeout(async () => { if (t !== TT) return; try { const r = await J('/api/bg/tim?q=' + encodeURIComponent(q)); if (t !== TT) return; T.hidden = true; R.innerHTML = r.ds.length ? H3('Tìm thấy ' + r.ds.length) + box(r.ds.map(g => dong(g, D.nay, D.ql))) : '<div class="a3-empty">Không thấy báo giá nào khớp.</div>'; } catch (x) { toast(x.message, 'err'); } }, 350);
  }
  function click(e) {
    const b = e.target.closest('[data-bg]'); if (!b) return; const a = b.dataset.bg;
    if (a === 'moi') return lapSheet(null, g => { reload(); xemSheet(g.id, reload, g); }); if (a === 'xem') return xemSheet(b.dataset.id, reload);
    if (a === 'seg') { SEG = b.dataset.s; MAIN.body.scrollTop = 0; return MAIN.draw(); } if (a === 'toi') return toiSheet(); if (a === 'vt') return bangSheet(); if (a === 'cfg') return cfgSheet();
  }

  /* ================= Nhập báo giá ================= */
  const spMoi = () => ({ ten: '', gia: 0, giam: 0, sl: 1, km: KM0.slice() });
  /** v = báo giá đang sửa (null = lập mới) · mau = chép sản phẩm từ báo giá khác */
  function lapSheet(v, after, mau) {
    const id = v ? v.id : '', n = mau ? null : nhap(id), cu = n && (!v || n.sua === v.sua) ? n : null;
    const V = cu || (v ? { sua: v.sua, kh: Object.assign({}, v.kh), sp: v.sp.map(s => Object.assign({}, s, { km: s.km.slice() })), tat: vtCua(v.sp).filter(k => !v.vt.some(x => x.k === k)) } : { kh: { ten: '', sdt: '', cty: '', mst: '', dc: '' }, sp: mau ? mau.map(s => Object.assign({}, s, { km: s.km.slice() })) : [spMoi()], tat: [] });
    V.toi = V.toi || { ten: short(D && D.me), sdt: '' }; const ct0 = !!(V.kh.mst || V.kh.cty); V.ct = V.ct == null ? ct0 : V.ct; let xong = false;
    const can = !v && !(D && D.toi), k = V.kh, inp = (key, lb, at, val) => '<label class="a3-lb" for="bg4-' + key + '">' + lb + '</label><input class="a3-in" id="bg4-' + key + '" data-k="' + key + '" autocomplete="off" ' + at + ' value="' + esc(val) + '">';
    const s = sheet(v ? 'Sửa báo giá ' + v.so : 'Lập báo giá',
      (cu ? '<button type="button" class="qs-al" data-l="xoa">' + ic('clock') + '<span>' + (v ? 'Đang sửa dở lúc ' : 'Đang nhập dở lúc ') + new Date(cu.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + '. Bấm để bỏ và ' + (v ? 'lấy lại bản đã lưu.' : 'nhập mới.') + '</span></button>' : v && v.gui ? '<p class="qs-sm">Khách đã nhận bản trước. Lưu xong báo giá sẽ ghi "Bản sửa lần ' + (v.lan + 1) + '", số báo giá giữ nguyên.</p>' : '') +
      H3('Khách hàng') + '<div class="bg4-sp">' + inp('sdt', 'Số điện thoại', 'inputmode="tel" maxlength="15" placeholder="10 số"', k.sdt) + '<p class="bg4-nt" id="bg4-cu"></p>' + inp('ten', 'Tên khách', 'maxlength="80" placeholder="VD: Anh Minh"', k.ten) +
      '<label class="bg4-sw" style="margin-top:6px"><span>Khách công ty<small>In thêm mã số thuế, tên và địa chỉ công ty</small></span><input type="checkbox" class="a3-sw" id="bg4-ct"' + (V.ct ? ' checked' : '') + '></label><div id="bg4-ctb"' + (V.ct ? '' : ' hidden') + '>' + inp('mst', 'Mã số thuế', 'inputmode="tel" maxlength="16" placeholder="Nhập xong tự ra tên, địa chỉ"', k.mst) + '<p class="bg4-nt" id="bg4-mn"></p>' + inp('cty', 'Tên công ty', 'maxlength="200"', k.cty) + inp('dc', 'Địa chỉ', 'maxlength="240"', k.dc) + '</div></div>' +
      H3('Sản phẩm') + '<div id="bg4-sp"></div><button type="button" class="bg4-add" data-l="them">' + ic('plus') + 'Thêm sản phẩm</button><div id="bg4-vt"></div>' +
      (can ? H3('In tên bạn trên báo giá') + '<div class="bg4-sp"><p class="bg4-nt" style="margin:0">Khách gọi lại theo số này. Chỉ nhập 1 lần.</p>' + inp('tten', 'Tên của bạn', 'maxlength="60"', V.toi.ten) + inp('tsdt', 'Số điện thoại của bạn', 'inputmode="tel" maxlength="15" placeholder="10 số"', V.toi.sdt) + '</div>' : '') +
      '<div class="bg4-ft"><div><p><span id="bg4-n"></span><b id="bg4-t"></b></p><button type="button" class="bg4-ok" data-l="luu">' + (v ? 'Lưu bản sửa' : 'Xem báo giá') + '</button></div></div>', { full: true, onClose: () => { if (!xong) { giu(); if (MAIN) MAIN.draw(); } } });
    const q = x => s.body.querySelector(x), giu = () => { if (V.kh.sdt || V.kh.ten || V.sp.some(x => x.ten || x.gia)) giuNhap(id, V); };
    const spH = (x, i) => '<div class="bg4-sp" data-i="' + i + '"><div class="bg4-sh"><span>Sản phẩm ' + (i + 1) + '</span>' + (V.sp.length > 1 ? '<button type="button" data-l="bo" aria-label="Bỏ sản phẩm ' + (i + 1) + '">' + ic('x') + '</button>' : '') + '</div>' +
      '<label class="a3-lb">Tên máy</label><input class="a3-in" data-s="ten" maxlength="160" autocomplete="off" placeholder="VD: Máy lạnh Daikin Inverter 1 HP" value="' + esc(x.ten) + '"><div class="bg4-2"><div><label class="a3-lb">Giá bán lẻ</label><input class="a3-in" data-s="gia" data-tien inputmode="numeric" autocomplete="off" placeholder="0" value="' + (x.gia ? dot(x.gia) : '') + '" style="font-weight:800"></div><div><label class="a3-lb">Giá sau giảm</label><input class="a3-in" data-s="giam" data-tien inputmode="numeric" autocomplete="off" placeholder="Không giảm" value="' + (x.giam ? dot(x.giam) : '') + '" style="font-weight:800"></div></div><p class="bg4-er"></p>' +
      '<div class="bg4-sl"><span>Số lượng</span><div class="bg4-st"><button type="button" data-l="tru" aria-label="Bớt 1">−</button><input data-s="sl" inputmode="numeric" maxlength="3" aria-label="Số lượng" value="' + x.sl + '"><button type="button" data-l="cong" aria-label="Thêm 1">+</button></div></div>' +
      '<label class="a3-lb">Khuyến mãi in trên báo giá</label><div class="bg4-km">' + KM.concat(x.km.filter(m => KM.indexOf(m) < 0)).map(m => '<button type="button" class="a3-chip' + (x.km.indexOf(m) >= 0 ? ' on' : '') + '" data-km="' + esc(m) + '" aria-pressed="' + (x.km.indexOf(m) >= 0) + '">' + esc(m) + '</button>').join('') + '<button type="button" class="a3-chip" data-l="kmthem">+ Ghi thêm</button></div></div>';
    const veSp = () => { q('#bg4-sp').innerHTML = V.sp.map(spH).join(''); tinh(); };
    /** Tổng tiền, giá giảm sai, công tắc vật tư (chỉ hiện khi có món liên quan) */
    let vtCu = '';
    const tinh = () => {
      const c = V.sp.reduce((a, x) => a + (x.sl || 0), 0), g = V.sp.reduce((a, x) => a + (x.giam && x.gia > x.giam ? (x.gia - x.giam) * x.sl : 0), 0); q('#bg4-n').textContent = c + ' máy' + (g ? ' · giảm ' + dot(g) + 'đ' : ''); q('#bg4-t').textContent = tien(tongOf(V.sp));
      s.body.querySelectorAll('.bg4-sp[data-i]').forEach(el => { const x = V.sp[+el.dataset.i]; el.querySelector('.bg4-er').textContent = x.giam && x.gia && x.giam > x.gia ? 'Giá sau giảm đang cao hơn giá bán lẻ.' : ''; });
      const l = vtCua(V.sp), h = l.map(m => { const t = D.vt.ds.find(y => y.k === m); return t && t.d.length ? '<label class="bg4-sw"><span>Kèm giá vật tư lắp ' + esc(t.t.toLowerCase()) + '<small>In ở trang sau, không cộng vào tổng tiền</small></span><input type="checkbox" class="a3-sw" data-vt="' + m + '"' + (V.tat.indexOf(m) < 0 ? ' checked' : '') + '></label>' : ''; }).join(''); if (h !== vtCu) { vtCu = h; q('#bg4-vt').innerHTML = h ? '<div class="bg4-sp" style="padding:4px 14px">' + h + '</div>' : ''; }
    };
    let tM = 0, tK = 0;
    const traMst = async () => {
      const m = k.mst.replace(/[^\d-]/g, ''), nt = q('#bg4-mn'), t = ++tM; nt.className = 'bg4-nt'; nt.textContent = ''; if (!/^(\d{10}(-?\d{3})?|\d{12})$/.test(m)) return; await wait(500); if (t !== tM) return; nt.textContent = 'Đang tra mã số thuế…';
      try { const r = await J('/api/bg/mst?mst=' + encodeURIComponent(m)); if (t !== tM) return; if (!r.co) { nt.className = 'bg4-nt r'; nt.textContent = 'Không thấy mã số thuế này. Kiểm tra lại hoặc nhập tay.'; return; } k.cty = r.ten; k.dc = r.dc; q('#bg4-cty').value = r.ten; q('#bg4-dc').value = r.dc; nt.className = 'bg4-nt' + (r.ngung ? ' r' : ''); nt.textContent = r.ngung ? 'Cơ quan thuế ghi: ' + r.ngung + '. Hỏi lại khách trước khi xuất hoá đơn.' : 'Đã điền theo dữ liệu thuế, sửa lại được.'; } catch (e) { if (t === tM) { nt.className = 'bg4-nt r'; nt.textContent = e.message; } }
    };
    const khachCu = async () => {
      const m = so(k.sdt), t = ++tK, nt = q('#bg4-cu'); nt.textContent = ''; if (!/^0\d{9}$/.test(m)) return; const r = await J('/api/bg/khach?sdt=' + m).catch(() => null); if (t !== tK || !r || !r.co || k.ten.trim() && k.ten.trim() !== r.ten) return; if (k.ten.trim() && (k.cty || !r.cty)) return;
      ['ten', 'cty', 'mst', 'dc'].forEach(x => { k[x] = r[x]; q('[data-k=' + x + ']').value = r[x]; }); if (r.cty) { V.ct = true; q('#bg4-ct').checked = true; q('#bg4-ctb').hidden = false; } nt.textContent = 'Khách cũ, đã điền lại thông tin lần trước.';
    };
    s.body.addEventListener('input', e => {
      const t = e.target, c = t.closest('.bg4-sp[data-i]');
      if (t.dataset.k) { const x = t.dataset.k; if (x === 'tten') V.toi.ten = t.value; else if (x === 'tsdt') V.toi.sdt = t.value; else k[x] = t.value; if (x === 'mst') traMst(); if (x === 'sdt' && !v) khachCu(); }
      else if (t.dataset.s) { const x = V.sp[+c.dataset.i], f = t.dataset.s; x[f] = f === 'ten' ? t.value : +so(t.value) || 0; tinh(); }
      else if (t.dataset.vt) { V.tat = V.tat.filter(m => m !== t.dataset.vt).concat(t.checked ? [] : [t.dataset.vt]); vtCu = ''; tinh(); }
      else if (t.id === 'bg4-ct') { V.ct = t.checked; q('#bg4-ctb').hidden = !V.ct; }
      giu();
    });
    s.body.addEventListener('focusout', e => { if (e.target.dataset.s === 'sl') { const x = V.sp[+e.target.closest('[data-i]').dataset.i]; x.sl = Math.max(1, x.sl || 1); e.target.value = x.sl; tinh(); } });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const c = b.closest('.bg4-sp[data-i]'), x = c && V.sp[+c.dataset.i], a = b.dataset.l;
      if (b.dataset.km) { const m = b.dataset.km, i = x.km.indexOf(m); if (i >= 0) x.km.splice(i, 1); else { if (/^Bảo hành \d+ tháng$/.test(m)) x.km = x.km.filter(y => !/^Bảo hành \d+ tháng$/.test(y)); x.km.push(m); } c.querySelectorAll('[data-km]').forEach(y => { const o = x.km.indexOf(y.dataset.km) >= 0; y.classList.toggle('on', o); y.setAttribute('aria-pressed', o); }); return giu(); }
      if (a === 'cong' || a === 'tru') { x.sl = Math.min(999, Math.max(1, (x.sl || 1) + (a === 'cong' ? 1 : -1))); c.querySelector('[data-s=sl]').value = x.sl; tinh(); return giu(); }
      if (a === 'them') { V.sp.push(spMoi()); veSp(); const l = s.body.querySelectorAll('.bg4-sp[data-i]'), el = l[l.length - 1]; el.scrollIntoView({ block: 'center' }); el.querySelector('[data-s=ten]').focus({ preventScroll: true }); return giu(); }
      if (a === 'bo') { if ((x.ten || x.gia) && !(await window.ask({ t: 'Bỏ ' + (x.ten || 'sản phẩm này') + '?', d: 'Món này sẽ không còn trong báo giá.', ok: 'Bỏ' }))) return; V.sp.splice(V.sp.indexOf(x), 1); veSp(); return giu(); }
      if (a === 'kmthem') return kmSheet(t => { if (x.km.indexOf(t) < 0) x.km.push(t); veSp(); giu(); });
      if (a === 'xoa') { giuNhap(id, null); xong = true; s.close(); if (MAIN) MAIN.draw(); await wait(200); return lapSheet(v, after); }
      if (a !== 'luu') return;
      Q().run(b, async () => {
        const kh = V.ct ? k : { ten: k.ten, sdt: k.sdt }, r = await J('/api/bg/luu', { id, lan: v ? v.lan : 0, sua: v ? v.sua : 0, kh, sp: V.sp, vt: vtCua(V.sp).filter(m => V.tat.indexOf(m) < 0), toi: can ? V.toi : undefined });
        if (can) D.toi = { ten: V.toi.ten, sdt: V.toi.sdt }; xong = true; giuNhap(id, null); s.close(); await wait(200); after(r);
      });
    });
    veSp(); if (!v && k.sdt && !k.ten) khachCu();
  }
  function kmSheet(fn) {
    const s = sheet('Ghi thêm khuyến mãi', '<label class="a3-lb" style="margin-top:0" for="bg4-kt">Nội dung in trên báo giá</label><input class="a3-in" id="bg4-kt" maxlength="120" autocomplete="off" placeholder="VD: Tặng gói vệ sinh máy 1 năm"><button type="button" class="a3-btn" data-x style="margin-top:14px">Thêm</button>');
    s.body.querySelector('[data-x]').onclick = () => { const t = s.body.querySelector('#bg4-kt').value.trim(); if (t.length < 3) return toast('Ghi nội dung khuyến mãi', 'err'); fn(t); s.close(); };
  }

  /* ================= Xem, gửi báo giá ================= */
  const tenFile = v => 'Bao-gia-' + v.so + (v.lan ? '-sua-' + v.lan : '') + '-' + (kd(v.kh.ten).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'khach');
  const veHinh = (el, T) => { el.innerHTML = ''; el.classList.toggle('nh', T.length > 1); T.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.zoom = i; b.setAttribute('aria-label', 'Phóng to trang ' + (i + 1)); b.appendChild(BGPDF.hinh(t, 1000)); el.appendChild(b); }); };
  const phongTo = (T, i) => { const s = sheet('Trang ' + (i + 1) + '/' + T.length, '<div class="bg4-zo"></div>', { full: true }); s.body.firstChild.appendChild(BGPDF.hinh(T[i], 1800)); };
  function xemSheet(id, after, co) {
    let g = null, doi = false, T = null, F = null, H = null, luot = 0;
    const s = sheet('Báo giá', '<div class="sk" style="height:420px"></div>', { full: true, onClose: () => { if (doi) { fresh(); if (after) after(); } } }), q = x => s.body.querySelector(x);
    /** Dựng sẵn file ngay khi mở: iPhone chỉ cho mở bảng chia sẻ khi file đã có lúc bấm */
    const dung = async () => {
      const t = ++luot; F = H = null; nut();
      try {
        await pdfJs(); if (t !== luot) return; T = veTrang(g); veHinh(q('.bg4-pv'), T); await wait(30);
        const ten = tenFile(g), f = new File([await BGPDF.pdf(T, 'Báo giá ' + g.so + ' - ' + g.kh.ten)], ten + '.pdf', { type: 'application/pdf' }); if (t !== luot) return; F = f; nut();
        const h = []; for (let i = 0; i < T.length; i++) { const c = BGPDF.hinh(T[i], 1654), b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); c.width = c.height = 0; h.push(new File([b], ten + (T.length > 1 ? '-trang-' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' })); } if (t !== luot) return; H = h; nut();
      } catch (e) { if (t !== luot) return; q('.bg4-pv').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
    };
    const nut = () => { const a = q('[data-a=pdf]'), b = q('[data-a=anh]'); if (a) a.disabled = !F; if (b) b.disabled = !H; };
    const draw = (v, giu) => {
      const y = s.body.scrollTop; g = v; s.title(v.so); const cho = v.st === 'cho', kv = (k, x) => x ? '<div class="qs-kv"><span>' + k + '</span><b>' + x + '</b></div>' : '', pv = giu && q('.bg4-pv');
      s.body.innerHTML = '<div class="bg4-hd"><span>' + esc(short(v.chu)) + ' · ' + dm(v.ngay) + (v.lan ? ' · sửa lần ' + v.lan : '') + '</span>' + pill(v, v.nay) + '</div><div class="bg4-pv"><div class="sk" style="height:420px"></div></div>' +
        '<div class="a3-chips" style="margin-bottom:12px">' + (v.st === 'chot' ? [['bh', 'Gửi thông tin bảo hành']] : []).concat([['sua', 'Sửa báo giá'], ['chep', 'Dùng lại cho khách khác']].concat(cho ? [['chot', 'Khách chốt'], ['khong', 'Khách không mua'], v.gui ? ['hen', 'Hẹn gọi lại'] : 0] : [['mo', 'Mở lại']])).filter(Boolean).map(x => '<button type="button" class="a3-chip" data-a="' + x[0] + '" style="min-height:44px">' + x[1] + '</button>').join('') + '</div>' +
        '<div class="a3c">' + kv('Khách', esc(v.kh.ten)) + kv('Điện thoại', '<a class="bg4-ck" href="tel:' + esc(v.kh.sdt) + '">' + esc(sdtT(v.kh.sdt)) + '</a>') + kv('Zalo', '<a class="bg4-ck" href="https://zalo.me/' + esc(v.kh.sdt) + '" target="_blank" rel="noopener" data-zl="' + esc(v.kh.sdt) + '">Mở Zalo khách</a>') + '<p class="qs-sm bg4-zl" style="margin:8px 0 4px" hidden></p>' + kv('Tổng tiền', tien(v.tong)) + kv('Gọi lại', cho && v.gui && v.goi ? dm(v.goi) : '') + '</div>' +
        (v.ban.length ? H3('Các bản đã gửi trước') + box(v.ban.map(b => '<button type="button" class="qs-g" data-ban="' + b.lan + '"><span class="qs-t"><b>' + (b.lan ? 'Bản sửa lần ' + b.lan : 'Bản đầu') + '</b><small>' + dm(b.ngay) + ' · ' + b.n + ' món</small></span><span class="qs-v">' + tien(b.tong) + '</span></button>')) : '') +
        H3('Lịch sử') + '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' +
        '<div class="bg4-gf"><button type="button" class="a3-btn" data-a="pdf" disabled>' + ic('send') + (phone() ? 'Gửi PDF' : 'Tải PDF') + '</button><button type="button" class="a3-btn sec" data-a="anh" disabled>' + ic('img') + (phone() ? 'Gửi ảnh' : 'Tải ảnh') + '</button></div>';
      s.body.scrollTop = y; if (pv && T) { q('.bg4-pv').replaceWith(pv); nut(); } else dung();
    };
    const act = async (a, o) => { const r = await J('/api/bg/act', Object.assign({ id: g.id, a }, o)); doi = true; draw(r, 1); if (a === 'chot' && window.UXFX) UXFX.ok('Khách đã chốt'); else toast({ chot: 'Khách đã chốt', khong: 'Đã lưu', hen: 'Sẽ nhắc bạn gọi ngày ' + dm(r.goi), mo: 'Đã mở lại' }[a]); };
    async function gui(l) {
      if (await guiFile(l) && !g.gui) { await J('/api/bg/gui', { id: g.id, lan: g.lan }); doi = true; draw(await J('/api/bg/xem?id=' + encodeURIComponent(g.id)), 1); toast('Đã lưu, mai app nhắc bạn gọi lại khách'); }
    }
    /** Link tự mở app Zalo; chép sẵn số + ghi cách xử lý để người bán thấy khi quay lại (Zalo chỉ hiện trang lỗi, không nói lý do) */
    const moZalo = async so => {
      let chep = false; try { await navigator.clipboard.writeText(so); chep = true; } catch (e) { }
      const p = q('.bg4-zl'); if (p) { p.textContent = 'Zalo báo "không hợp lệ" thường là số này chưa có Zalo hoặc khách tắt tìm bằng số điện thoại. Gọi khách hỏi lại số Zalo' + (chep ? ', hoặc dán số vừa chép vào ô tìm trong Zalo.' : '.'); p.hidden = false; }
    };
    s.body.addEventListener('click', e => {
      const z = e.target.closest('[data-zoom]'); if (z) return phongTo(T, +z.dataset.zoom); const o = e.target.closest('[data-ban]'); if (o) return banSheet(g, +o.dataset.ban);
      const zl = e.target.closest('[data-zl]'); if (zl) return moZalo(zl.dataset.zl);
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'bh') return A().mod('PBH', 'bg-' + g.id);
      if (a === 'pdf') return Q().run(b, () => gui([F])); if (a === 'anh') return Q().run(b, () => gui(H));
      if (a === 'sua') return can(() => lapSheet(g, r => { doi = true; draw(r); if (r.lan > g.lan || !r.gui) toast(r.lan ? 'Đã ra bản sửa lần ' + r.lan + ', gửi lại cho khách nhé' : 'Đã lưu'); }));
      if (a === 'chep') return can(async () => { const sp = g.sp; s.close(); await wait(200); lapSheet(null, r => { if (after) after(); xemSheet(r.id, after, r); }, sp); });
      if (a === 'khong') return khongSheet(o => act(a, o)); if (a === 'hen') return henSheet(o => act(a, o)); Q().run(b, () => act(a));
    });
    const can = fn => D ? fn() : load().then(fn).catch(e => toast(e.message, 'err'));   // mở thẳng từ thông báo: chưa có bảng vật tư, tên người lập
    if (co) { doi = true; draw(co); } else J('/api/bg/xem?id=' + encodeURIComponent(id)).then(v => draw(v)).catch(e => err(s.body, e));
  }
  function banSheet(g, lan) {
    const s = sheet(lan ? 'Bản sửa lần ' + lan : 'Bản đầu', '<div class="bg4-pv"><div class="sk" style="height:420px"></div></div>', { full: true }); let T = null;
    s.body.addEventListener('click', e => { const z = e.target.closest('[data-zoom]'); if (z) phongTo(T, +z.dataset.zoom); });
    Promise.all([J('/api/bg/ban?id=' + encodeURIComponent(g.id) + '&lan=' + lan), pdfJs()]).then(([v]) => { T = veTrang(v); veHinh(s.body.querySelector('.bg4-pv'), T); }).catch(e => err(s.body, e));
  }
  function khongSheet(fn) {
    const s = sheet('Khách không mua', '<label class="a3-lb" style="margin-top:0">Lý do (không bắt buộc)</label><div class="bg4-km">' + ['Giá cao', 'Mua nơi khác', 'Chưa cần nữa', 'Không nghe máy'].map(x => '<button type="button" class="a3-chip" data-ly="' + x + '">' + x + '</button>').join('') + '</div><input class="a3-in" id="bg4-ly" maxlength="200" autocomplete="off" placeholder="Ghi thêm" aria-label="Ghi thêm lý do" style="margin-top:10px"><button type="button" class="a3-btn" data-x style="margin-top:14px">Lưu</button>');
    s.body.addEventListener('click', e => { const l = e.target.closest('[data-ly]'); if (l) { s.body.querySelector('#bg4-ly').value = l.dataset.ly; s.body.querySelectorAll('[data-ly]').forEach(x => x.classList.toggle('on', x === l)); return; } const b = e.target.closest('[data-x]'); if (b) Q().run(b, async () => { await fn({ ly: s.body.querySelector('#bg4-ly').value }); s.close(); }); });
  }
  function henSheet(fn) {
    const s = sheet('Gọi lại khách khi nào?', '<div class="bg4-km">' + [[1, 'Ngày mai'], [3, '3 ngày nữa'], [7, '1 tuần nữa'], [14, '2 tuần nữa']].map(x => '<button type="button" class="a3-chip" data-n="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><p class="qs-sm" style="margin-top:12px">App nhắc bạn đúng ngày, trúng ngày nghỉ thì nhắc ngày làm kế tiếp.</p>');
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) Q().run(b, async () => { await fn({ n: +b.dataset.n }); s.close(); }); });
  }

  /** Bảng giá vật tư gửi khách (thay bảng làm tay): giá theo trang ĐMX, chọn nhóm rồi gửi ảnh / PDF */
  function bangSheet() {
    const L = D.vt.ds.filter(v => v.d.length); let chon = ['ml'].filter(k => L.some(v => v.k === k)), T = null, F = null, H = null, luot = 0; if (!chon.length && L[0]) chon = [L[0].k];
    const s = sheet('Bảng giá vật tư', '<div class="bg4-km" style="margin-bottom:12px">' + L.map(v => '<button type="button" class="a3-chip" data-n="' + v.k + '">' + esc(v.t) + '</button>').join('') + '</div><div class="bg4-pv"><div class="sk" style="height:420px"></div></div><p class="qs-sm">' + (D.vt.sua ? 'Quản lý đã sửa tay ngày ' + esc(D.vt.ngay) : 'Giá theo trang dienmayxanh.com, trang ghi ngày ' + esc(D.vt.ngay) + (D.vt.web.at ? '. App kiểm lại lúc ' + gioT(D.vt.web.at) : '')) + '.</p><div class="bg4-gf"><button type="button" class="a3-btn" data-a="anh" disabled>' + ic('img') + (phone() ? 'Gửi ảnh' : 'Tải ảnh') + '</button><button type="button" class="a3-btn sec" data-a="pdf" disabled>' + ic('send') + (phone() ? 'Gửi PDF' : 'Tải PDF') + '</button></div>', { full: true }), q = x => s.body.querySelector(x);
    const nut = () => { q('[data-a=anh]').disabled = !H; q('[data-a=pdf]').disabled = !F; };
    const dung = async () => {
      const t = ++luot; F = H = null; nut(); s.body.querySelectorAll('[data-n]').forEach(b => { const o = chon.indexOf(b.dataset.n) >= 0; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); });
      try {
        await pdfJs(); if (t !== luot) return; const V = L.filter(v => chon.indexOf(v.k) >= 0); T = veTrang({ bang: 1, cfg: D.cfg, sp: [], ngay: D.vt.ngay, sua: D.vt.sua, vt: V }); veHinh(q('.bg4-pv'), T); await wait(30);
        const ten = 'Gia-vat-tu-' + V.map(v => kd(v.t).replace(/\s+/g, '-')).join('-').slice(0, 60), f = [new File([await BGPDF.pdf(T, 'Bảng giá vật tư ' + D.vt.ngay)], ten + '.pdf', { type: 'application/pdf' })]; if (t !== luot) return; F = f; nut();
        const h = []; for (let i = 0; i < T.length; i++) { const c = BGPDF.hinh(T[i], 1654), b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); c.width = c.height = 0; h.push(new File([b], ten + (T.length > 1 ? '-trang-' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' })); } if (t !== luot) return; H = h; nut();
      } catch (e) { if (t === luot) q('.bg4-pv').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }
    };
    s.body.addEventListener('click', e => {
      const n = e.target.closest('[data-n]'); if (n) { const k = n.dataset.n; if (chon.indexOf(k) >= 0) { if (chon.length === 1) return; chon = chon.filter(x => x !== k); } else chon.push(k); return dung(); }
      const z = e.target.closest('[data-zoom]'); if (z) return phongTo(T, +z.dataset.zoom); const b = e.target.closest('[data-a]'); if (b) Q().run(b, () => guiFile(b.dataset.a === 'pdf' ? F : H));
    }); dung();
  }
  /** Điện thoại: bảng chia sẻ · máy tính: tải về. Trả về true khi đã gửi / tải xong */
  async function guiFile(l) {
    if (phone() && navigator.canShare && navigator.canShare({ files: l })) { try { await navigator.share({ files: l }); return true; } catch (e) { if (e && e.name === 'NotAllowedError') { toast('File đã xong, bấm lại nút vừa rồi để gửi'); return false; } if (e && e.name === 'AbortError') return false; throw e; } }
    for (const f of l) { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60e3); await wait(250); } return true;
  }

  /* ================= Tên của tôi, cài đặt ================= */
  function toiSheet() {
    const t = D.toi || { ten: short(D.me), sdt: '' }, s = sheet('Tên, SĐT của tôi', '<p class="qs-sm">In ở phần "Người báo giá" của các báo giá lập từ bây giờ.</p><label class="a3-lb" for="bg4-t1">Tên</label><input class="a3-in" id="bg4-t1" maxlength="60" autocomplete="off" value="' + esc(t.ten) + '"><label class="a3-lb" for="bg4-t2">Số điện thoại, Zalo</label><input class="a3-in" id="bg4-t2" maxlength="15" inputmode="tel" autocomplete="off" value="' + esc(t.sdt) + '"><button type="button" class="a3-btn" data-x style="margin-top:14px">Lưu</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { D.toi = await J('/api/bg/toi', { ten: s.body.querySelector('#bg4-t1').value, sdt: s.body.querySelector('#bg4-t2').value }); toast('Đã lưu'); s.close(); });
  }
  function cfgSheet() {
    const O = [['cty', 'Tên công ty'], ['mst', 'Mã số thuế'], ['dc', 'Địa chỉ siêu thị'], ['stk', 'Số tài khoản'], ['bin', 'Ngân hàng'], ['cn', 'Chi nhánh'], ['chu', 'Chủ tài khoản (bỏ trống = tên công ty)'], ['giao', 'Câu về giao hàng ở phần ghi chú']];
    const s = sheet('Cài đặt báo giá', '', { full: true }), draw = () => {
      const c = D.cfg, v = D.vt;
      s.body.innerHTML = H3('Thông tin in trên báo giá') + '<div class="bg4-sp">' + O.map(([k, t], i) => '<label class="a3-lb" for="bg4-c' + k + '"' + (i ? '' : ' style="margin-top:0"') + '>' + t + '</label>' + (k === 'bin' ? '<select class="a3-in" id="bg4-cbin" data-c="bin"><option value="">Chọn ngân hàng</option>' + NH.map(n => '<option value="' + n[0] + '"' + (n[0] === c.bin ? ' selected' : '') + '>' + n[1] + '</option>').join('') + '</select>' : '<input class="a3-in" id="bg4-c' + k + '" data-c="' + k + '" maxlength="200" autocomplete="off" value="' + esc(c[k]) + '">')).join('') + '<button type="button" class="a3-btn" data-x style="margin-top:14px">Lưu</button></div>' +
        H3('Giá vật tư lắp đặt') + '<p class="qs-sm">' + (v.sua ? '<b>Đang dùng bảng quản lý sửa tay ngày ' + esc(v.ngay) + '.</b> Bấm "Dùng lại giá theo web" để app tự cập nhật.' : 'App tự lấy giá trên dienmayxanh.com mỗi sáng, trang ghi giá ngày ' + esc(v.ngay) + '. ' + (v.web.at ? 'Lần lấy gần nhất ' + gioT(v.web.at) + '.' : 'Chưa lấy lần nào.')) + '</p>' +
        (v.web.loi ? '<p class="bg4-er" style="margin-bottom:10px">Lần gần nhất chưa đọc được trang: ' + esc(v.web.loi) + '. App tự thử lại sau 1 giờ, bảng giá cũ vẫn giữ.</p>' : '') + '<button type="button" class="bg4-add" data-web>Lấy giá mới ngay</button>' + box(v.ds.map(x => '<button type="button" class="qs-g" data-vt="' + x.k + '"><span class="qs-t"><b>' + esc(x.t) + '</b><small>' + x.d.length + ' dòng giá</small></span>' + ic('chev', 'ic') + '</button>')) +
        (v.web.them.length ? H3('Trang có, bảng chưa có · ' + v.web.them.length) + box(v.web.them.map((x, i) => '<button type="button" class="qs-g" data-tm="' + i + '"><span class="qs-t"><b>' + esc(x.n) + '</b><small>' + esc((v.ds.find(y => y.k === x.k) || {}).t || '') + ' · bấm để thêm</small></span><span class="qs-v">' + tien(x.g) + '</span></button>')) : '') +
        (v.web.giu.length || v.web.hong.length ? H3('Giữ giá cũ, cần xem lại · ' + (v.web.giu.length + v.web.hong.length)) + box(v.web.hong.map(t => ({ n: 'Cả nhóm ' + t, vi: 'chưa đọc được bảng này trên trang' })).concat(v.web.giu).map(x => '<div class="qs-g"><span class="qs-t"><b>' + esc(x.n) + '</b><small>' + esc(x.vi) + '</small></span></div>')) : '') +
        '<div class="bg4-lk"><a class="qs-lk" style="display:inline-flex;align-items:center" href="' + esc(D.web) + '" target="_blank" rel="noopener">Mở trang giá của ĐMX</a>' + (v.sua ? '<button type="button" class="qs-lk" data-goc>Dùng lại giá theo web</button>' : '') + '</div>';
    };
    const luu = async o => { const r = await J('/api/bg/cfg', o); D.cfg = r.cfg; D.vt = r.vt; draw(); if (MAIN) MAIN.draw(); return r; };
    s.body.addEventListener('click', e => {
      const w = e.target.closest('[data-web]'); if (w) return Q().run(w, async () => { const r = await luu({ vtWeb: 1 }); if (r.dong && r.dong.loi) throw new Error('Chưa đọc được trang ĐMX: ' + r.dong.loi); toast(r.dong && r.dong.doi.length ? 'Đã đổi giá ' + r.dong.doi.length + ' dòng' : 'Giá trên web không đổi'); });
      const m = e.target.closest('[data-tm]'); if (m) return Q().run(m, async () => { const x = D.vt.web.them[+m.dataset.tm]; if (!(await window.ask({ t: 'Thêm vào bảng giá?', d: x.n + ': ' + tien(x.g), ok: 'Thêm' }))) return; await luu({ vtThem: x }); toast('Đã thêm'); });
      const v = e.target.closest('[data-vt]'); if (v) return vtSheet(v.dataset.vt, luu); const g = e.target.closest('[data-goc]'); if (g) return Q().run(g, async () => { if (await window.ask({ t: 'Dùng lại giá theo web?', d: 'Các giá vật tư đã sửa tay sẽ mất, từ nay app tự cập nhật theo dienmayxanh.com.', ok: 'Dùng giá web' })) { await luu({ vtGoc: 1 }); toast('Đã dùng giá theo web'); } });
      const b = e.target.closest('[data-x]'); if (b) Q().run(b, async () => { const c = {}; s.body.querySelectorAll('[data-c]').forEach(i => c[i.dataset.c] = i.value.trim()); const n = NH.find(x => x[0] === c.bin); c.nh = n ? n[1] : ''; await luu({ cfg: c }); toast('Đã lưu'); });
    }); draw();
  }
  function vtSheet(k, luu) {
    const G = D.vt.ds.find(x => x.k === k), L = G.d.map(r => Object.assign({}, r)), s = sheet('Vật tư ' + G.t.toLowerCase(), '<div id="bg4-vl"></div><button type="button" class="bg4-add" data-them>' + ic('plus') + 'Thêm dòng</button><button type="button" class="a3-btn" data-x>Lưu</button>', { full: true });
    const draw = () => { s.body.querySelector('#bg4-vl').innerHTML = L.length ? box(L.map((r, i) => '<div class="bg4-vt" data-i="' + i + '"><input class="a3-in" data-f="n" maxlength="120" autocomplete="off" aria-label="Tên vật tư" placeholder="Tên vật tư" value="' + esc(r.n) + '"><div><input class="a3-in" data-f="g" data-tien inputmode="numeric" autocomplete="off" aria-label="Đơn giá" placeholder="Đơn giá" value="' + (r.g ? dot(r.g) : '') + '" style="font-weight:800"><input class="a3-in" data-f="dv" maxlength="12" autocomplete="off" aria-label="Đơn vị" placeholder="Đơn vị" value="' + esc(r.dv) + '"><button type="button" data-bo aria-label="Bỏ dòng">' + ic('x') + '</button></div></div>')) : '<div class="a3-empty">Nhóm này chưa có giá, báo giá sẽ không kèm vật tư.</div>'; }; draw();
    s.body.addEventListener('input', e => { const f = e.target.dataset.f; if (f) L[+e.target.closest('[data-i]').dataset.i][f] = f === 'g' ? +so(e.target.value) || 0 : e.target.value; });
    s.body.addEventListener('click', e => { const o = e.target.closest('[data-bo]'); if (o) { L.splice(+o.closest('[data-i]').dataset.i, 1); return draw(); } if (e.target.closest('[data-them]')) { L.push({ n: '', g: 0, dv: 'cái', gc: '' }); draw(); const l = s.body.querySelectorAll('[data-f=n]'); return l[l.length - 1].focus(); } const b = e.target.closest('[data-x]'); if (b) Q().run(b, async () => { await luu({ vt: D.vt.ds.map(x => ({ k: x.k, d: x.k === k ? L : x.d })) }); toast('Đã lưu, từ giờ dùng bảng sửa tay'); s.close(); }); });
  }

  /* ---------- trang Hôm nay: chỉ hiện khi có khách cần gọi lại ---------- */
  function row(x) {
    if (!x || !x.n) return ''; css(); const g = x.g, m = x.n === 1;
    return '<button type="button" class="qs-row" data-bg-open="' + (m ? esc(g.id) : '1') + '"><span class="bg4-i">' + ic('bill') + '</span><span class="qs-t"><b>' + (m ? 'Gọi lại ' + esc(g.ten) : 'Gọi lại ' + x.n + ' khách báo giá') + '</b><small>' + (m ? 'Báo giá ' + tien(g.tong) + ', khách chưa chốt' : 'Khách chưa chốt') + '</small></span>' + ic('chev', 'ic chev') + '</button>';
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-bg-open]'); if (b) open(b.dataset.bgOpen === '1' ? '' : b.dataset.bgOpen); });
  window.BGO = { open, row, css, _t: { vtCua } };
})();
