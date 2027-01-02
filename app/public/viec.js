/* Trang Hôm nay của nhân viên: 1 danh sách việc xếp theo giờ hạn (4.51.0) — window.VIEC.
   Gom mọi nguồn việc của đúng người đang đăng nhập: việc hằng ngày, việc định kỳ, khắc phục, việc được giao, công nợ, sổ nhắc việc,
   quỹ, kiểm kê, báo giá, bảo hành, cuối ca (cả Leader), tờ rơi, roadshow, đơn PG. Quá hạn trên cùng → hôm nay theo giờ → sắp tới → đã xong (gấp gọn).
   Nguồn mới: thêm 1 khối trong gom(). Mỗi việc mở bằng đúng thuộc tính data-* của màn cũ nên không viết lại màn nào. Lớp CSS vi5-. */
(function () {
  'use strict';
  if (window.VIEC) return;
  const A = () => window.APP3, NGAY = 864e5;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tien = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ', join = (...x) => x.filter(Boolean).join(' · ');
  const vn = ms => new Date(ms + 7 * 36e5).toISOString(), ngay = ms => vn(ms).slice(0, 10), gio = ms => vn(ms).slice(11, 16), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
  const luc = (d, h) => Date.parse(d + 'T' + (h || '22:00') + ':00+07:00');
  const SNV = { km: 'Nợ khuyến mãi', gia: 'Bao giá', hen: 'Khách hẹn mua', hang: 'Chờ hàng về', bh: 'Bảo hành, đổi trả', khac: 'Việc cần nhớ' };
  const TSUB = { sang: 'Share bài rồi nộp ảnh', chieu: 'Share bài rồi nộp ảnh', tiktok: 'Gửi link video', vesinh: 'Chụp khu vực của bạn' };

  function css() {
    if (document.getElementById('vi5css')) return;
    const s = document.createElement('style'); s.id = 'vi5css'; s.setAttribute('data-keep', '');
    s.textContent = `
.vi5{background:var(--a-card);border-radius:22px;box-shadow:var(--a-sh);overflow:hidden;margin:0 0 18px}
.vi5-g{display:flex;align-items:center;gap:8px;padding:13px 16px 5px;font-size:13px;font-weight:800;color:var(--a-mut)}.vi5-g.tre{color:var(--a-red)}
.vi5-g+.vi5-r{border-top:0}
.vi5-r{position:relative;display:grid;grid-template-columns:1fr auto;align-items:center;border-top:1px solid var(--a-line);margin:0 14px;background:var(--a-card)}
.vi5-m{min-width:0;display:flex;align-items:center;gap:12px;padding:10px 0;min-height:64px;text-align:left;color:var(--a-ink)}
.vi5-c{flex:none;width:76px;padding:7px 0 6px;border-radius:13px;text-align:center;background:var(--a-bg);color:var(--a-ink)}
.vi5-c b{display:block;font-family:"Big Shoulders",sans-serif;font-size:20px;line-height:1.05;font-weight:800;letter-spacing:.01em}.vi5-c small{display:block;margin-top:2px;font-size:12px;line-height:1.2;font-weight:700;color:var(--a-mut);white-space:nowrap}
.vi5-c.n b{font-size:16.5px;line-height:1.27}
.vi5-c.r{background:var(--a-rsoft);color:var(--a-red)}.vi5-c.r small{color:var(--a-red)}.vi5-c.o{background:var(--a-osoft);color:#9A3412}.vi5-c.o small{color:#9A3412}
html[data-theme=dark] .vi5-c.o,html[data-theme=dark] .vi5-c.o small{color:#FDBA74}
.vi5-x{flex:1;min-width:0}.vi5-x b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:15px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}.vi5-x small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:2px;font-size:13px;line-height:1.35;color:var(--a-mut)}
.vi5-m>.ic{width:18px;height:18px;flex:none;color:var(--a-mut);opacity:.65}
.vi5-b{width:44px;height:44px;margin-left:10px;border-radius:14px;display:grid;place-items:center;background:var(--a-bg);color:var(--a-ink)}.vi5-b .ic{width:21px;height:21px}.vi5-b.dg{animation:vi5p 1s infinite alternate}@keyframes vi5p{to{opacity:.35}}.vi5-b:active,.vi5-cta:active{transform:scale(.95)}
.vi5-cta{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;margin:2px 0 14px;border-radius:15px;background:#0B1B3F;color:#fff;font-size:15.5px;font-weight:800;transition:transform .2s var(--a-spring)}.vi5-cta .ic{width:21px;height:21px;color:#F5C330}
html[data-theme=dark] .vi5-cta{background:#F5C330;color:#0B1B3F}html[data-theme=dark] .vi5-cta .ic{color:#0B1B3F}
.vi5-d{display:flex;align-items:center;gap:12px;width:100%;min-height:54px;padding:9px 16px;border-top:1px solid var(--a-line);text-align:left;color:var(--a-ink)}.vi5-d i{width:26px;height:26px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--a-gsoft);color:var(--a-green)}.vi5-d i .ic{width:16px;height:16px}
.vi5-d span{flex:1;min-width:0;font-size:14px;color:var(--a-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vi5-d span b{color:var(--a-green);font-weight:800;margin-right:6px}.vi5-d>.ic{width:18px;height:18px;flex:none;color:var(--a-mut);transition:transform .2s}.vi5-d[aria-expanded=true]>.ic{transform:rotate(90deg)}
.vi5-r.xg .vi5-m{min-height:52px;padding:7px 0}.vi5-r.xg b{color:var(--a-mut);font-weight:600}.vi5-r.xg .vi5-c{background:none;color:var(--a-green)}.vi5-r.xg .vi5-c b{font-size:16px;color:var(--a-green)}
.vi5-0{display:flex;align-items:center;gap:12px;padding:18px 16px;font-size:14.5px;color:var(--a-mut);line-height:1.45}.vi5-0 i{width:40px;height:40px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--a-gsoft);color:var(--a-green)}.vi5-0 b{display:block;color:var(--a-ink);font-size:15.5px}
.hx.fx-sk+.fx-sk:has(+.vi5){display:none!important}   /* khung chờ cũ có thêm 3 ô vuông */
.vi5-w{padding:8px 14px}.vi5-w span{display:flex;align-items:center;gap:12px;min-height:66px}.vi5-w .sk{display:block;margin:0;border-radius:13px}.vi5-w i{width:76px;height:46px;flex:none}.vi5-w b{flex:1;height:18px;max-width:200px;border-radius:9px}
.vi5-mai{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;margin:-6px 0 20px;padding:11px 16px;border-radius:18px;background:var(--a-card);box-shadow:var(--a-sh);text-align:left;color:var(--a-ink)}.vi5-mai>.ic{width:20px;height:20px;flex:none;color:var(--a-mut)}.vi5-mai .ic.chev{width:18px;height:18px;opacity:.65}.vi5-mai span{flex:1;min-width:0;font-size:14px;line-height:1.4;color:var(--a-ink2)}.vi5-mai b{color:var(--a-ink)}`;
    document.head.appendChild(s);
  }

  /** Chữ trong ô giờ: giờ (hôm nay) hoặc ngày; dòng dưới = trễ / còn bao lâu */
  function oGio(x, now) {
    const nay = ngay(now), d = ngay(x.ms), p = Math.round((x.ms - now) / 6e4), k = Math.round((Date.parse(d) - Date.parse(nay)) / NGAY), lau = m => m < 60 ? m + ' phút' : Math.floor(m / 60) + ' giờ';
    if (k !== 0) return [dm(d), k < 0 ? 'trễ ' + -k + ' ngày' : k === 1 ? 'ngày mai' : 'còn ' + k + ' ngày', k < 0 ? 'r' : ''];
    if (x.ca) return ['Cả ngày', 'hôm nay', 'n'];   // việc tính theo ngày, không có giờ
    return [gio(x.ms), x.cho ? 'mở ' + x.cho : x.bd ? 'bắt đầu' : p < 0 ? 'trễ ' + lau(Math.max(1, -p)) : 'còn ' + lau(Math.max(1, p)), p < 0 && !x.bd ? 'r' : p <= 60 && !x.cho ? 'o' : ''];
  }

  /** Mọi việc của tôi: {k khoá, t tên, s dòng phụ, ms hạn, tre, cho (chưa mở), ca (tính theo ngày), xong giờ xong, a thuộc tính mở, b thuộc tính nút nhanh, i icon nút, l chữ nút lớn} */
  function gom() {
    const L = [], now = Date.now(), nay = ngay(now), S5 = typeof S !== 'undefined' && S.state, d = (window.B4 && B4.data && B4.data()) || {}, off = !!(S5 && S.me && (S5.records[S.me] || {}).nghi), add = x => L.push(x);
    if (!(S5 && S5.mo)) ['sang', 'chieu', 'tiktok', 'vesinh'].forEach(k => {
      const x = A().my(k); if (!x || x.cls === 'off') return; const tk = k === 'tiktok';
      add({ k, t: A().tname(k), s: TSUB[k], ms: luc(nay, x.deadline), tre: x.cls === 'late', cho: x.cls === 'wait' ? x.open : '', xong: x.cls === 'done' ? (x.rec && (x.rec.upd || x.rec.time)) || 'xong' : '', a: 'data-a3="cta" data-go="task:' + k + '"', b: x.cls === 'wait' ? '' : 'data-a3="cta" data-go="' + (tk ? 'task:' : 'cam:') + k + '"', i: tk ? 'ttb' : 'cam', l: tk ? 'Gửi link TikTok' : 'Nộp ảnh ' + A().tname(k).toLowerCase() });
    });
    if (d.pgd) add({ k: 'pgd', t: 'Nhập đơn bán hàng', s: d.pgd.don ? 'Hôm nay đã có đơn' : 'Hôm nay chưa có đơn nào', ms: luc(nay, '22:00'), xong: d.pgd.don ? 'xong' : '', a: 'data-b4="bh"', b: 'data-b4="bh"', i: 'plus', l: 'Nhập đơn' });
    (d.gn || []).forEach(g => { const ms = luc(g.due.slice(0, 10), g.due.slice(11, 16)); add({ k: 'gn' + g.id, t: 'Khắc phục: ' + g.loi, s: g.note, ms, tre: g.st === 'qua' || ms < now, a: 'data-b4="gn"', b: 'data-b4="gn"', i: 'cam', l: 'Báo đã khắc phục' }); });
    (d.bb || []).forEach(x => { const ms = luc(x.due.slice(0, 10), x.due.slice(11, 16)), a = 'data-a3t="vp"'; add({ k: 'bb' + x.id, t: 'Viết biên bản: ' + x.t, s: x.nd, ms, tre: ms < now, xong: x.done ? x.donet.slice(11, 16) : '', a, i: 'cam', l: 'Nộp biên bản' }); });
    (d.dk || []).forEach(x => { const a = 'data-b4="dk1" data-tid="' + x.tid + '"', o = x.me && x.me.done, ms = luc(nay, x.dl); add({ k: 'dk' + x.tid, t: x.name, s: (x.me && x.me.part) || (x.who === 'mot' ? (o ? (o.by || '') + ' đã báo cáo' : '1 bạn báo cáo là đủ' + ((x.anh || []).length ? ', chụp ' + x.anh.join(', ').toLowerCase() : x.so > 1 ? ', ' + x.so + ' ảnh' : '')) : 'Việc định kỳ'), ms, tre: ms < now, xong: o ? gio(o.at) : '', a, b: a, i: x.img ? 'cam' : 'check', l: x.img ? 'Chụp ảnh, hoàn tất' : 'Báo xong' }); });
    A().inbox().forEach(x => {
      if (!x.due || x.closed || x.mineOnly || x.kind === 'cn' || /#share=/.test(x.url || '')) return; const ms = luc(ngay(x.at), x.due); if (x.done ? ngay(x.done) !== nay : now - x.at > 14 * NGAY) return;
      add({ k: 'nt' + x.id, t: x.title, s: join('Việc được giao', x.sender && x.sender !== '@admin' ? x.sender : ''), ms, tre: ms < now, xong: x.done ? gio(x.done) : '', a: 'data-vi-nt="' + x.id + '"', b: 'data-a3="ndone" data-id="' + x.id + '"', i: x.need_img ? 'cam' : 'check', l: x.need_img ? 'Chụp ảnh, hoàn tất' : 'Hoàn tất' });
    });
    ((d.cn || {}).ds || []).forEach(x => { const a = 'data-cn-open="' + esc(x.mdh) + '"'; add({ k: 'cn' + x.mdh, t: x.het ? 'Nộp ảnh bill' : 'Công nợ ' + tien(x.no), s: join(x.khach, 'đơn ' + x.mdh.slice(-6)), ms: x.het ? luc(nay) : x.han, ca: !!x.het, tre: !x.het && x.han < now, a, b: a, i: 'cam', l: 'Nộp bill' }); });
    if ((d.jc || {}).m && !off) { const J = d.jc, m = J.m === 1 && J.ds[0]; add({ k: 'jc', t: 'Jobcard cần xử lý: ' + J.m + ' máy', s: J.ds.map(x => x.sp).join(', '), ms: luc(nay), ca: true, a: 'data-jc-open="' + (m ? esc(m.id) : '1') + '"', l: 'Mở Jobcard' }); }
    if (d.nm && d.nm.pg && d.nm.rs && d.nm.ct) { const m = d.nm; add({ k: 'nmp', t: 'Chụp ' + m.ct + ' nhà đang xây', s: join('Đã chụp ' + m.chup + '/' + m.ct, 'Lúc chạy roadshow' + (m.rs.w ? ' ' + m.rs.w : '')), ms: luc(nay, m.rs.g), ca: !m.rs.g, bd: !!m.rs.g, xong: m.chup >= m.ct ? 'xong' : '', a: 'data-nm-open="thay"', i: 'cam', l: 'Chụp nhà đang xây' }); }
    if (d.nm && !d.nm.ql && !d.nm.pg) {   // nhà mới, gói combo: phần hôm nay, nhà bị trả lại, tới hẹn chốt
      const m = d.nm, a = id => 'data-nm-open="' + esc(id || '1') + '"';
      m.tra.forEach(x => add({ k: 'nms' + x[0], t: 'Sửa lại nhà mới', s: x[1], ms: luc(nay), ca: true, a: a(x[0]), l: 'Mở nhà này' }));
      if ((m.thay || []).length) { const L = m.thay, cu = L.filter(x => x[2] < nay); add({ k: 'nmq', t: 'Quay lại ' + L.length + ' nhà đang xây', s: L.length === 1 ? join(L[0][1], L[0][3] && 'nên đi ' + L[0][3]) : 'Phát thư ngỏ, xin số chủ nhà', ms: luc(nay), ca: true, tre: cu.some(x => Date.parse(nay) - Date.parse(x[2]) >= 1728e5), a: a(L.length === 1 ? L[0][0] : ''), i: 'map', l: 'Mở nhà cần quay lại' }); }
      m.hen.forEach(x => add({ k: 'nmh' + x[0], t: 'Chốt combo: ' + x[1], s: x[2] < nay ? 'Đã hẹn ngày ' + dm(x[2]) : 'Khách hẹn hôm nay', ms: luc(x[2]), ca: true, tre: x[2] < nay, a: a(x[0]), i: 'tel', l: 'Mở nhà này' }));
      if (m.tim && !off) add({ k: 'nm', t: m.thieu ? 'Tìm ' + m.thieu + ' nhà đang xây' : 'Tìm nhà đang xây', s: join('Đã báo ' + m.c + '/' + m.ct, m.khu), ms: luc(nay), xong: m.thieu ? '' : 'xong', a: a(), i: 'cam', l: 'Báo nhà mới' });
      else if (m.mo > m.hen.length) add({ k: 'nmm', t: 'Chốt combo: còn ' + m.mo + ' nhà', s: 'Gọi lại, ghi ngày hẹn chốt', ms: luc(nay), ca: true, a: a(), i: 'tel', l: 'Mở danh sách' });
    }
    if ((d.qt || {}).ds && d.qt.n) { const q = d.qt, m = q.n === 1 && q.ds[0]; add({ k: 'qt', t: m ? 'Đọc quy trình: ' + m.ten : 'Đọc ' + q.n + ' quy trình', s: 'Đọc xong bấm Đã nắm', ms: luc(nay), ca: true, a: 'data-qt-open="' + (m ? esc(m.id) : '1') + '"', i: 'sach', l: 'Mở đọc' }); }
    ((d.cca || {}).bang || []).forEach(b => {
      const c = d.cca, ok = b.gui && !b.lai, khac = (b.ng || []).filter(n => n !== S.me); if (ok && c.d !== nay) return;
      add({ k: 'cca' + b.bp, t: 'Cuối ca ' + b.t, s: b.lai ? b.lai + ' việc phải chụp lại ảnh' : (b.bp === 'ld' ? 'Mail BCNB, khách FB Zalo, MXH' : b.bp === 'ha' ? khac.length ? 'Làm chung với ' + khac.join(', ') : 'Chụp 5 khu, xem ảnh team' : 'Cả tổ tick chung') + ', xong ' + b.x + '/' + b.n, ms: luc(c.d, b.han || c.han), tre: !!(b.tre || b.lai && b.gui), xong: ok ? gio(b.gui) : '', a: 'data-cca-open="' + b.bp + '"', i: 'lock', l: b.lai ? 'Chụp lại ảnh' : 'Mở bảng Cuối ca' });
    });
    if (d.ck && d.ck.kem) {   // cam kết doanh thu, thi đua: gửi cam kết, chốt số trước khi về; kèm cặp: hôm nay có buổi
      const c = d.ck, a = id => 'data-ck-open="' + esc(id || '') + '"';
      if (c.st === 'cho') add({ k: 'ck', t: 'Cam kết ' + c.t, s: c.truot ? 'Kỳ vừa rồi chưa đạt' : 'Quá giờ thì app chốt mức thấp nhất', ms: c.han, tre: c.han < now, a: a(), i: 'trophy', l: 'Gửi cam kết' });
      c.kem.filter(x => x.nay).forEach(x => add({ k: 'kem' + x.id + x.t, t: x.t, s: x.s, ms: luc(nay), ca: true, a: a(x.id), i: 'users', l: x.hoc ? 'Xem cần luyện gì' : 'Xem phiếu kèm' }));
      if (c.ngay) add({ k: 'ckn', t: 'Chốt số cam kết', s: c.minh ? 'Bạn đã đạt, ' + c.dat + '/' + c.tong + ' bạn đạt' : c.can ? 'Hôm nay cần ' + c.can : 'Bán bao nhiêu, mời bao nhiêu khách', ms: c.ngay.han, tre: !c.ngay.xong && c.ngay.han < now, xong: c.ngay.xong ? gio(c.ngay.xong) : '', a: a(), l: 'Chốt số hôm nay' });
    }
    ((d.snv || {}).ds || []).forEach(x => add({ k: 'sn' + x.id, t: (SNV[x.loai] || SNV.khac) + ': ' + x.ten, s: x.nd, ms: luc(x.ngay), ca: true, tre: x.ngay < nay, a: 'data-sn-open="' + esc(x.id) + '"', l: 'Mở việc này' }));
    ((d.qst || {}).ds || []).forEach(x => { const a = 'data-qs-open="' + esc(x.id) + '"'; add({ k: 'qs' + x.id, t: x.viec + ' ' + tien(x.tien), s: join(x.muc, 'Quỹ ST'), ms: x.han ? x.han - 1 : luc(nay), ca: true, tre: x.tre, a, l: 'Mở khoản này' }); });
    (d.kk || []).forEach(x => { const c = x.mt - x.mx; if (!c && ngay(x.han) < nay) return; add({ k: 'kk' + x.id, t: c ? 'Kiểm kê, còn ' + c + ' nhóm' : 'Kiểm kê', s: 'Đã xong ' + x.mx + '/' + x.mt + ' nhóm', ms: x.han, tre: x.han < now, xong: c ? '' : 'xong', a: 'data-kk-open="1"', l: 'Mở kiểm kê' }); });
    (d.tg || []).forEach(x => { if (!x.mo || !x.mt || x.mt === x.mx && ngay(x.mat) !== nay) return; add({ k: 'tg' + x.id, t: 'Thay giá' + (x.mk ? ', còn ' + x.mk + ' khu' : ''), s: x.ngay > nay ? 'Làm ngày ' + dm(x.ngay) : 'Thay xong khu nào, chụp ảnh báo khu đó', ms: x.han, tre: x.han < now, xong: x.mk ? '' : gio(x.mat), a: 'data-tg-open="1"', i: 'print', l: 'Xem phần của bạn' }); });
    if (!(S.me && (window.ME || {}).level >= 2)) (d.lv || []).forEach(r => { const live = r.han - 36e5, toi = live > now; add({ k: 'lv' + r.day + '.' + r.s, t: toi ? 'Livestream ' + r.ten.toLowerCase() : 'Báo cáo livestream ' + r.gio, s: toi ? 'Tải khung, xem kịch bản' : 'Hình đang live, hình tổng kết', ms: toi ? live : r.han, bd: toi, tre: r.han < now, xong: r.at ? gio(r.at) : '', a: 'data-lv-open="1"', i: toi ? 'live' : 'cam', l: toi ? 'Mở kịch bản' : 'Nộp kết quả' }); });
    ((d.bg || {}).ds || []).forEach(x => add({ k: 'bg' + x.id, t: 'Gọi lại ' + x.ten, s: 'Báo giá ' + tien(x.tong) + ', khách chưa chốt', ms: luc(nay), ca: true, a: 'data-bg-open="' + esc(x.id) + '"', l: 'Mở báo giá' }));
    if (d.pbh && d.pbh.n) { const p = d.pbh, m = p.n === 1 && p.g; add({ k: 'pbh', t: m ? 'Hỏi thăm ' + m.ten : 'Hỏi thăm ' + p.n + ' khách đã mua', s: m ? m.mon : 'sắp hết 30 ngày đổi mới', ms: luc(nay), ca: true, a: 'data-pbh-open="' + (m ? esc(m.id) : '1') + '"', l: 'Mở bảo hành' }); }
    if (d.phep && d.phep.con !== 0 && !d.phep.ko) { const x = d.phep; add({ k: 'phep', t: 'Đăng ký phép', s: x.don.length ? 'Ngày ' + x.don.join(', ') : x.con ? 'Bạn còn ' + x.con + ' ngày phép' : 'Khoá 08:00 ngày ' + dm(ngay(x.han)), ms: x.han, xong: x.don.length ? (ngay(x.at) === nay ? gio(x.at) : 'xong') : '', a: 'data-a3t="q_ph"', i: 'ca', l: 'Chọn ngày phép' }); }
    if (d.tr) {
      const t = d.tr, a = 'data-a3t="tr"', n = x => 'Phát tờ rơi ' + x + ' tuyến';
      if (t.goi) add({ k: 'trg', t: 'Gọi lại ' + t.goi.n + ' khách', s: t.goi.tre ? t.goi.tre + ' khách quá 24 giờ chưa gọi' : 'Khách xin được lúc phát tờ rơi', ms: t.goi.han, tre: t.goi.han < now, a: 'data-a3t="kh"', i: 'tel', l: 'Gọi khách' });
      if (t.tre) add({ k: 'tr0', t: n(t.tre), s: 'Đã quá hạn ' + t.cu.slice(8, 10) + '/' + t.cu.slice(5, 7), ms: luc(t.cu), ca: true, tre: true, a, l: 'Mở tờ rơi' });
      if (t.nay) add({ k: 'tr1', t: n(t.nay), s: t.hanNay && t.hanNay > nay ? 'Nên phát hôm nay, hạn ' + t.hanNay.slice(8, 10) + '/' + t.hanNay.slice(5, 7) : 'Hôm nay là hạn', ms: luc(nay), ca: true, a, l: 'Mở tờ rơi' });
      Object.keys(t.sap).forEach(x => add({ k: 'tr' + x, t: n(t.sap[x]), s: 'Tuyến của bạn', ms: luc(x), ca: true, a, l: 'Mở tờ rơi' }));
      t.diem.forEach((x, i) => add({ k: 'td' + i, t: 'Phát tờ tại ' + x.n, s: 'Điểm phát tờ rơi', ms: luc(x.d, x.t), ca: !x.t, bd: !!x.t, a, l: 'Mở tờ rơi' }));
    }
    (d.rs || []).forEach((x, i) => add({ k: 'rs' + i + x.date, t: 'Roadshow', s: x.dl ? 'Ảnh trước khi chạy, ảnh Strava' : 'Xem vùng chạy, gửi ảnh', ms: luc(x.date, x.time), ca: !x.time, bd: !!x.time, xong: x.done ? 'xong' : '', a: 'data-b4="' + (x.dl ? 'rsd' : 'rs') + '"', l: 'Mở roadshow' }));
    const N = x => ngay(x.ms) <= nay || x.tre, D = L.filter(x => !x.xong), f = (a, b) => sx(a) - sx(b), sx = x => x.ca && ngay(x.ms) === nay ? luc(nay, '20:00') : x.ms;   // việc với khách, tờ rơi (cả ngày) xếp trước việc cuối ca
    const o = { tre: D.filter(x => x.tre).sort(f), nay: D.filter(x => !x.tre && N(x)).sort(f), sap: D.filter(x => !N(x) && x.ms < now + 7 * NGAY).sort(f), xong: L.filter(x => x.xong).sort((a, b) => String(b.xong).localeCompare(String(a.xong))), off, mo: !!(S5 && S5.mo), tai: !(window.B4 && B4.data && B4.data()) };
    o.d = o.xong.length; o.n = o.d + o.tre.length + o.nay.length; o.dau = o.tre[0] || o.nay.find(x => !x.cho) || o.nay[0] || null; return o;
  }

  let mo = false, O = null;
  function dong(x, now, lon) {
    if (x.xong) return '<div class="vi5-r xg" data-vi="' + esc(x.k) + '"><button type="button" class="vi5-m" ' + x.a + '><span class="vi5-c"><b>' + (/^\d/.test(x.xong) ? esc(x.xong) : A().ic('check')) + '</b></span><span class="vi5-x"><b>' + esc(x.t) + '</b></span>' + A().ic('chev') + '</button></div>';
    const g = oGio(x, now), nut = !lon && x.b;
    return '<div class="vi5-r" data-vi="' + esc(x.k) + '"><button type="button" class="vi5-m" ' + x.a + '><span class="vi5-c ' + g[2] + '"><b>' + g[0] + '</b><small>' + g[1] + '</small></span><span class="vi5-x"><b>' + esc(x.t) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span>' + (nut || lon ? '' : A().ic('chev')) + '</button>' +
      (nut ? '<button type="button" class="vi5-b" ' + x.b + ' aria-label="' + esc(x.l + ': ' + x.t) + '">' + A().ic(x.i) + '</button>' : '') + (lon ? '<button type="button" class="vi5-cta" ' + (x.b || x.a) + '>' + A().ic(x.i || 'chev') + esc(x.l) + '</button>' : '') + '</div>';
  }
  const nhom = (t, L, c, now) => L.length ? '<div class="vi5-g ' + c + '">' + t + ' · ' + L.length + '</div>' + L.map(x => dong(x, now, x === O.dau && !x.cho)).join('') : '';
  /** Danh sách (gọi sau gom()) */
  function html(o) {
    css(); O = o; const now = Date.now(); let h = nhom('Quá hạn', o.tre, 'tre', now) + nhom('Hôm nay', o.nay, '', now);
    if (!h) h = o.tai ? '' : '<div class="vi5-0"><i>' + A().ic('check') + '</i><span><b>' + (o.d ? 'Xong hết việc hôm nay' : o.mo ? 'Thứ 2, 28/12 bắt đầu làm' : o.off ? 'Hôm nay bạn nghỉ' : 'Hôm nay chưa có việc') + '</b>' + (o.mo && !o.d ? 'Mấy hôm nay bạn xem trước cho quen. Bấm dấu ? ở đầu trang để app chỉ từng bước.' : o.off && !o.d ? 'Không có việc nào đang chờ bạn.' : 'Có việc mới app sẽ báo.') + '</span></div>';
    h += nhom('Sắp tới', o.sap, '', now);
    if (o.tai) h += '<div class="sk" style="height:58px;margin:12px 14px"></div>';
    if (o.d) h += '<button type="button" class="vi5-d" data-vi-mo aria-expanded="' + mo + '"><i>' + A().ic('check') + '</i><span><b>Đã xong ' + o.d + '</b>' + o.xong.map(x => esc(x.t)).join(', ') + '</span>' + A().ic('chev') + '</button>' + (mo ? o.xong.map(x => dong(x, now)).join('') : '');
    return '<div class="vi5" id="vi5">' + h + '</div>';
  }
  /** Khung chờ lúc mới mở app, chưa có dữ liệu */
  const cho = () => { css(); return '<div class="vi5" id="vi5" aria-busy="true"><div class="vi5-w">' + [1, 2, 3, 4].map(() => '<span><i class="sk"></i><b class="sk"></b></span>').join('') + '</div></div>'; };
  function mai(m) {
    if (!m) return ''; css(); const L = [m.ca, m.mxh && 'Leader ngày', m.img && 'Leader hình ảnh'].concat(m.dk || []).filter(Boolean); if (!L.length) return '';
    return '<button type="button" class="vi5-mai" data-b4="mai">' + A().ic('ca') + '<span><b>Ngày mai ' + dm(m.d) + '</b><br>' + L.map(esc).join(' · ') + '</span>' + A().ic('chev', 'ic chev') + '</button>';
  }
  /* việc đổi chỗ thì trượt tới chỗ mới (gọi quanh lúc vẽ lại) */
  const chup = () => { const o = {}; document.querySelectorAll('#vi5 [data-vi]').forEach(e => { o[e.dataset.vi] = e.getBoundingClientRect().top; }); return o; };
  function truot(cu) {
    if (!Object.keys(cu).length || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    document.querySelectorAll('#vi5 [data-vi]').forEach(e => { const y = cu[e.dataset.vi]; if (y == null || !e.animate) return; const k = y - e.getBoundingClientRect().top; if (Math.abs(k) > 2) e.animate([{ transform: 'translateY(' + k + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); });
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-vi-mo]')) { mo = !mo; return A().renderCv(); }
    const b = e.target.closest('[data-vi-nt]'); if (b) { const x = A().inbox().find(y => y.id === +b.dataset.viNt); if (x) A().openNt(x); }
  });
  window.VIEC = { gom, html, mai, cho, chup, truot };
})();
