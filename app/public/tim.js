/* Ô tìm chung + Hồ sơ nhân viên (4.48.0) — window.TIM5: open(chữ) · nv(tên). Máy chủ: src/tim.js.
   Mở từ: Menu (quản lý) · kính lúp đầu trang (NV, PG). Chức năng + tên nhân viên lọc ngay trên máy; đơn, khách, báo giá… hỏi máy chủ sau 0,3 giây.
   Lớp CSS tm5-. Dùng APP3.fns (danh sách ô), APP3.hash (mở màn theo link), APP3.team (việc hằng ngày của cả nhóm), APP3.giao, B4.gnSheet. */
(function () {
  'use strict';
  if (window.TIM5) return;
  const A = () => window.APP3, ME = () => window.ME || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f1 = c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const fold = s => String(s == null ? '' : s).normalize('NFC').split('').map(c => { const x = f1(c); return x.length === 1 ? x : c; }).join('');   // giữ nguyên số ký tự để tô đậm đúng chỗ
  const words = q => fold(q).split(/[^a-z0-9]+/).filter(Boolean), at = (s, w) => { s = ' ' + fold(s).replace(/[^a-z0-9]/g, ' '); return s.indexOf(' ' + w); };
  const short = n => String(n || '').replace(/\s*\([^)]*\)/, '').trim();
  const tien = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ', tr = v => { v = +v || 0; return v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' tr' : tien(v); };
  const sdtT = s => String(s || '').replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3'), dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
  const vn = ms => new Date(ms + 7 * 36e5).toISOString(), hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const RK = () => 'tm5:' + (ME().name || ''), recent = () => { try { return JSON.parse(localStorage.getItem(RK()) || '[]'); } catch (e) { return []; } };
  const nho = q => { q = String(q || '').trim(); if (q.length < 2) return; try { localStorage.setItem(RK(), JSON.stringify([q].concat(recent().filter(x => x !== q)).slice(0, 6))); } catch (e) {} };

  function css() {
    if (document.getElementById('tm5css')) return;
    const s = document.createElement('style'); s.id = 'tm5css'; s.setAttribute('data-keep', '');
    s.textContent = `
.tm5-bar{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;padding:0 15px;margin:4px 0 12px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);color:var(--a-mut);font-size:15px;font-weight:600;text-align:left;transition:transform .2s var(--a-spring)}
.tm5-bar:active{transform:scale(.985)}.tm5-bar .ic{width:21px;height:21px;flex:none;color:var(--a-ink)}.tm5-bar span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm5-q{position:sticky;top:-4px;z-index:3;margin:0 -14px;padding:4px 14px 12px;background:var(--a-bg)}
.tm5-q label{display:flex;align-items:center;gap:10px;min-height:50px;padding:0 6px 0 15px;border-radius:16px;background:var(--a-card);box-shadow:0 0 0 1.5px var(--a-line)}
.tm5-q label:focus-within{box-shadow:0 0 0 2px var(--a-ink)}.tm5-q .ic{width:21px;height:21px;flex:none}
.tm5-q input{flex:1;min-width:0;height:48px;border:0;outline:0;background:none;color:var(--a-ink);font-family:inherit;font-weight:600;font-size:16px;-webkit-appearance:none;appearance:none}
.tm5-q input::-webkit-search-cancel-button{display:none}.tm5-q input::placeholder{color:var(--a-mut);opacity:1;font-weight:500;font-size:15px}
.tm5-q button{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:var(--a-mut)}.tm5-q button[hidden]{display:none}
.tm5-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:16px 4px 8px}.tm5-h h3{margin:0;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--a-mut)}.tm5-h span,.tm5-h button{font-size:13px;font-weight:700;color:var(--a-mut)}.tm5-h button{min-height:32px;padding:0 6px;text-decoration:underline}
.tm5-l{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);overflow:hidden}
.tm5-r{display:flex;align-items:center;border-top:1px solid var(--a-line)}.tm5-r:first-child{border-top:0}
.tm5-r>button{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:12px 14px;min-height:62px;text-align:left;color:var(--a-ink)}.tm5-r>button:active{background:var(--a-bg)}
.tm5-r .w{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--tc-bg);color:var(--tc)}.tm5-r .w .ic{width:20px;height:20px}
html[data-theme=dark] .tm5-r .w{background:color-mix(in srgb,var(--tc) 20%,#15171C)}
.tm5-r .x{flex:1;min-width:0}.tm5-r .x b,.tm5-r .x small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}.tm5-r .x b{font-size:15px;font-weight:700;line-height:1.3}.tm5-r .x small{margin-top:2px;font-size:13px;line-height:1.35;color:var(--a-mut)}
.tm5-r>button>.ic{width:18px;height:18px;flex:none;color:var(--a-mut);opacity:.7;margin-right:-4px}
.tm5-r .v{flex:none;text-align:right;max-width:38%}.tm5-r .v b{display:block;font-size:14px;font-weight:800;white-space:nowrap}.tm5-r .v small{display:block;font-size:12px;font-weight:700;color:var(--a-mut);margin-top:2px}
.tm5-r .rd{color:var(--a-red)!important}.tm5-r .gr{color:var(--a-green)!important}.tm5-r .or{color:var(--a-or)!important}
.tm5-r>a{flex:none;width:46px;height:46px;margin-right:8px;border-radius:50%;display:grid;place-items:center;color:var(--a-green)}.tm5-r>a .ic{width:21px;height:21px}
.tm5-r mark{background:rgba(245,195,48,.42);color:inherit;border-radius:4px}
.tm5-more{width:100%;min-height:46px;border-top:1px solid var(--a-line);font-size:14px;font-weight:700;color:var(--a-ink2)}
.tm5-k{display:flex;align-items:center;gap:12px;margin:2px 0 4px;padding:14px 16px;border-radius:20px;background:#0B1B3F;color:#fff}.tm5-k>span{flex:1;min-width:0}.tm5-k b{display:block;font-size:17px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tm5-k small{font-size:13.5px;color:#C9D2E8;font-weight:600}
html[data-theme=dark] .tm5-k,html[data-theme=dark] .tm5-hd{background:#1B2233;box-shadow:0 0 0 1px rgba(245,195,48,.25)}
.tm5-k a{flex:none;display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 15px;border-radius:14px;background:#F5C330;color:#0B1B3F;font-size:14px;font-weight:800;text-decoration:none}.tm5-k a+a{background:rgba(255,255,255,.14);color:#fff}.tm5-k .ic{width:18px;height:18px}
.tm5-ch{display:flex;flex-wrap:wrap;gap:8px}.tm5-ch button{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 15px;border-radius:22px;background:var(--a-card);box-shadow:var(--a-sh);font-size:14px;font-weight:700;color:var(--a-ink);max-width:100%}.tm5-ch button.nv{padding-left:6px}
.tm5-ch button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tm5-av{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;flex:none;background:#0B1B3F;color:#F5C330;font-size:13px;font-weight:800;object-fit:cover}.tm5-av.pg{background:#7C3AED;color:#fff}.tm5-r .tm5-av{width:38px;height:38px;font-size:15px}
.tm5-0{padding:26px 16px;text-align:center;color:var(--a-mut);font-size:14.5px;line-height:1.5}.tm5-0 b{display:block;color:var(--a-ink);font-size:16px;margin-bottom:4px}
.tm5-hd{display:flex;align-items:center;gap:14px;padding:16px;border-radius:22px;background:#0B1B3F;color:#fff}.tm5-hd .tm5-av{width:58px;height:58px;font-size:23px;background:#F5C330;color:#0B1B3F}.tm5-hd>div{flex:1;min-width:0}.tm5-hd b{display:block;font-size:19px;font-weight:800;line-height:1.25}.tm5-hd small{display:block;font-size:13px;line-height:1.45;color:#C9D2E8;font-weight:600}.tm5-hd small.w{color:#FFB4C1}
.tm5-ac{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 0}.tm5-ac button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:15px;background:var(--a-card);box-shadow:var(--a-sh);font-size:14.5px;font-weight:700;color:var(--a-ink)}.tm5-ac .ic{width:19px;height:19px}
.tm5-n{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}.tm5-n>div{min-width:0;padding:12px 4px 10px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);text-align:center}
.tm5-n b{display:block;font-family:"Big Shoulders",sans-serif;font-size:25px;line-height:1.1;font-weight:800;white-space:nowrap}.tm5-n small{display:block;margin-top:4px;font-size:12px;font-weight:700;color:var(--a-mut);line-height:1.25}.tm5-n .gr{color:var(--a-green)}.tm5-n .or{color:#B45309}.tm5-n .rd{color:var(--a-red)}html[data-theme=dark] .tm5-n .or{color:#FBBF24}
.tm5-w{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.tm5-w>div{min-width:0;padding:8px 0;border-radius:13px;background:var(--a-card);box-shadow:var(--a-sh);text-align:center;font-size:12px;font-weight:700;line-height:1.35;color:var(--a-ink)}.tm5-w i{display:block;font-style:normal;color:var(--a-mut);margin-bottom:4px}.tm5-w .off{background:none;box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-mut)}.tm5-w .on{background:#0B1B3F;color:#fff}.tm5-w .on i{color:#F5C330}
html[data-theme=dark] .tm5-w .on{background:#F5C330;color:#0B1B3F}html[data-theme=dark] .tm5-w .on i{color:#0B1B3F}
.tm5-r>.a3-btn{flex:none;width:auto;margin-right:12px}
@media (max-width:359px){.tm5-r>button{gap:9px;padding:12px 10px}.tm5-r .v b{font-size:13px}.tm5-r>a{width:44px;margin-right:0}.tm5-n b{font-size:21px}.tm5-w{gap:3px}.tm5-w>div{font-size:12px;letter-spacing:-.03em}}`;
    document.head.appendChild(s);
  }

  /* ---------- từng loại kết quả ---------- */
  const LOAI = { km: 'Nợ khuyến mãi', gia: 'Bao giá', hen: 'Khách hẹn mua', hang: 'Chờ hàng về', bh: 'Bảo hành, đổi trả', khac: 'Việc khác' };
  const QS = { cho: 'Chờ duyệt', duyet: 'Chờ chi', chi: 'Chờ nhận', ung: 'Đang tạm ứng', hd: 'Chờ quyết toán', no: 'Chưa nộp quỹ', nop: 'Chờ xác nhận', xong: 'Xong', tc: 'Từ chối', huy: 'Đã huỷ' };
  const gop = (...x) => x.filter(Boolean).join(' · ');
  const NG = {   // k: [tên nhóm, icon, màu, r => {s: dòng phụ, v: chữ phải, v2: dòng nhỏ phải, c: màu}]
    don: ['Đơn giao chưa gán', 'rs', 'orange', r => ({ s: gop(r.x.gio, r.x.addr), v: 'Chưa gán', c: 'rd' })],
    cn: ['Công nợ', 'bill', 'red', (r, ql) => { const q = r.x.st === 'mo' && !r.x.het && r.x.han <= Date.now(); return { s: gop(r.x.mdh !== r.t && r.x.mdh, ql && short(r.x.nv)), v: tien(r.tien), v2: r.x.st === 'xong' ? 'Xong' : r.x.st === 'bo' ? 'Thôi theo dõi' : r.x.st === 'bill' ? 'Đã nộp bill' : r.x.het ? 'Thiếu bill' : q ? 'Quá 24 giờ' : 'Còn nợ', c: q ? 'rd' : '' }; }],
    jc: ['Jobcard', 'jc', 'orange', r => ({ s: gop(r.x.ma, r.x.imei, r.x.nd), v: r.x.st === '' ? 'Cần xử lý' : r.x.st === 'hen' ? 'Khách chưa nhận' : 'Đã xử lý', c: r.x.st === '' ? 'rd' : r.x.st === 'xong' ? 'gr' : '' })],
    nm: ['Nhà mới', 'home', 'teal', (r, ql) => ({ s: gop(r.x.dc, ql && short(r.x.nv)), v: r.x.kq, c: r.x.kq === 'Đã chốt combo' ? 'gr' : '' })],
    pmh: ['Phiếu mua hàng', 'cart', 'pink', (r, ql) => ({ s: gop(sdtT(r.x.mdh), ql && short(r.x.nv)), v: r.x.st === 'dung' ? 'Báo đã dùng' : dm(vn(r.at)), c: r.x.st === 'dung' ? 'rd' : '' })],
    snv: ['Sổ nhắc việc', 'clock', 'violet', (r, ql, nay) => ({ s: gop(LOAI[r.x.loai], r.x.nd !== r.t && r.x.nd, ql && short(r.x.nv)), v: r.x.st === 'mo' ? (r.x.ngay < nay ? 'Quá hạn' : r.x.ngay === nay ? 'Hôm nay' : 'Hạn ' + dm(r.x.ngay)) : r.x.st === 'xong' ? 'Xong' : 'Đã huỷ', c: r.x.st === 'mo' ? (r.x.ngay < nay ? 'rd' : r.x.ngay === nay ? 'or' : '') : r.x.st === 'xong' ? 'gr' : '' })],
    bg: ['Báo giá', 'tr', 'green', (r, ql) => ({ s: gop(r.x.mon, r.x.so, ql && short(r.x.nv)), v: tien(r.tien), v2: { chot: 'Khách chốt', khong: 'Không mua' }[r.x.st] || dm(vn(r.at)), c2: r.x.st === 'chot' ? 'gr' : '' })],
    pbh: ['Bảo hành khách', 'qt', 'teal', (r, ql) => ({ s: gop(r.x.mon, ql && short(r.x.nv)), v: 'Mua ' + dm(r.x.ngay) })],
    chat: ['Tin nhắn khách', 'chat', 'blue', r => ({ s: gop(/^zl/.test(r.x.src) ? 'Zalo' : 'Facebook', r.x.nd), v: r.x.cho ? 'Chờ trả lời' : dm(vn(r.at)), c: r.x.cho ? 'rd' : '' })],
    lead: ['Khách tờ rơi', 'map', 'green', (r, ql) => ({ s: gop(r.x.needs.join(', '), r.x.rname, ql && short(r.x.nv)), v: dm(vn(r.at || Date.now())) })],
    qst: ['Quỹ ST', 'cash', 'green', (r, ql) => ({ s: gop(r.x.loai === 'thu' ? 'Khoản thu' : 'Khoản chi', r.x.nv && short(r.x.nv)), v: tien(r.tien), v2: QS[r.x.st] || '', c2: r.x.st === 'no' ? 'rd' : r.x.st === 'xong' ? 'gr' : '' })]
  };
  /** Chữ gõ → từ khác hay dùng của từng ô (không dấu) */
  const KW = { q_nm: 'nha dang xay combo thu ngo xay nha khach vung bao cao', q_qt: 'chinh sach huong dan cach lam tai lieu noi bo doi tra khui seal xuyen kho tra gop bao hanh otp cong ty', q_pmh: 'coupon gio vang gia soc ma giam gia pmh appos', q_jc: 'bao hanh sua chua tra khach thanh ly chuyen kho imei wms kho', q_ph: 'nghi phep nam xin nghi dang ky phep ho thuong nien so phep con lai duyet phep', q_kem: 'kem cap 1 1 dao tao day hoc diem manh diem yeu phan tich so ban tien bo thay doi do luong', acc: 'them xoa nhan vien pg moi nghi viec khoi phuc ma nhan vien mat khau dang nhap', q_nt: 'theo doi thong bao da doc chua doc nhan tin nhan vien', q_dn: 'da nam da trien khai thong bao line ai chua nam quy trinh kien thuc',  q_kh: 'ke hoach thang co hoi ban hang quy hoach tai nguyen phan cung mtk truyen thong lich su kien', q_vtb: 'dau moi lien he vung trung bo dm ho tro bcnb bao cao noi bo mau nghi phep tang ca thoi viec thuyen chuyen chi phi 0.1 hop dong chuyen kho gio cong bo sung ca duyet chung tu led apple khai bao kiem ke rsm room line nganh hang', q_xc: 'xep ca tu dong chia ca lich lam viec nhan vien cung 123 456 full', q_ck: 'cam ket doanh thu thi dua nhan vien yeu bottom roadshow doc lap tang ca quan sat gap quan ly dat so', q_cca: 'chot ca cuoi ngay leader ngay leader hinh anh bcnb mxh 8nttt kho thu ngan ket ca ban giao tong ket pos ket sat niem phong don kho', q_pbh: 'phieu bao hanh doi tra chup phieu', q_bg: 'pdf vat tu gui khach', q_pop: 'in bang gia event may in tram in', q_pmh: 'pmh voucher ma phieu', q_snv: 'no khuyen mai bao gia hen khach cho hang ve bao hanh doi tra', bh: 'pg don hang nhap don', tt: 'share tiktok facebook zalo online', bshare: 'fanpage duyet bai dang bai', tr: 'phat to roi roadshow khao sat khach hang tuyen ban do', q_gh: 'don chua gan giao cvql', q_cn: 'no tien thu tien bill', q_quy: 'kiem quy nop tien', q_qst: 'thu chi thuong tam ung hoa don thue', q_kk: 'kiem ke nhom hang', q_vpp: 'van phong pham muc giay but', vs: 've sinh so do khu', dkq: 'dinh ky tong ve sinh', ca: 'off nghi dang ky xep ca lich cua toi', q_pc: 'mxh bcnb 8nttt hinh anh leader', pct: 'mxh bcnb 8nttt hinh anh leader', gv: 'viec', tbx: 'gui tin khan hen gio', nh: 'nhac chua lam', gnq: 'loi khen khac phuc', vp: 'loi phat khieu nai', qnv: 'mat khau dang nhap nhan vien', q_bot: 'line tin nhan day may tra loi tu dong', mnan: 'bat tat an hien chuc nang menu nhan vien pg', qtb: 'thong bao loai tin', b4cf: 'nhac viec bao cao tu dong', lichcf: 'pg gio ca', qkn: 'ket noi drive', qfz: 'fanpage zalo oa ket noi', qgm: 'ai doc anh', cvqlcf: 'script dieu phoi', qlk: 'gas', db: 'dashboard doanh thu realtime luy ke cuoi ngay thi dua', ev: 'su kien khuyen mai', cc: 'diem', tw: 'so sanh', gopy: 'y kien', acc: 'doi mat khau anh dai dien dang xuat', t_vp: 'loi khieu nai' };
  const hl = (s, W) => {   // tô đậm đoạn khớp đầu từ / đoạn số
    s = String(s || '').normalize('NFC'); const F = fold(s).replace(/[^a-z0-9]/g, ' '), m = [];
    W.forEach(w => { if (/^\d{3,}$/.test(w)) { const i = F.indexOf(w); if (i >= 0) m.push([i, i + w.length]); return; } let i = -1; while ((i = (' ' + F).indexOf(' ' + w, i + 1)) >= 0) m.push([i, i + w.length]); });
    if (!m.length) return esc(s); m.sort((a, b) => a[0] - b[0]); let o = '', p = 0;
    m.forEach(([a, b]) => { if (a < p) return; o += esc(s.slice(p, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; p = b; }); return o + esc(s.slice(p));
  };
  let AV = {}, NVL = null;   // NVL = [{n, pg}] (chỉ quản lý đọc được)
  const isPg = n => !!(NVL && NVL.find(x => x.n === n && x.pg)), nvList = () => (NVL || A().staff().map(n => ({ n }))).map(x => x.n);
  const ava = (n, pg, src) => { const u = src || AV[n]; return u ? '<img class="tm5-av" alt="" src="' + esc(u) + '">' : '<span class="tm5-av' + (pg ? ' pg' : '') + '" aria-hidden="true">' + esc(short(n).slice(0, 1).toUpperCase()) + '</span>'; };
  const H3 = (t, r) => '<div class="tm5-h"><h3>' + esc(t) + '</h3>' + (r || '') + '</div>';
  const goi = s => /^0\d{9,10}$/.test(s || '') ? '<a href="tel:' + s + '" aria-label="Gọi ' + sdtT(s) + '">' + A().ic('tel') + '</a>' : '';

  /* ---------- màn tìm ---------- */
  function open(q0) {
    css();
    const ql = A().lvl() >= 2, pgMe = !!ME().pg, FN = A().fns(), ds = {}; let NV = ql ? nvList() : [];
    const s = A().sheet({ title: 'Tìm trong app', html: '<div class="tm5-q"><label>' + A().ic('tim') + '<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="60" aria-label="Tìm trong app" placeholder="' +
      (ql ? 'Mã đơn, SĐT, nhân viên, chức năng' : pgMe ? 'Tên chức năng' : 'Mã đơn, SĐT, tên khách, chức năng') + '"><button type="button" data-tm="x" aria-label="Xoá chữ" hidden>' + A().ic('x') + '</button></label></div><div class="tm5-kq" aria-live="polite"></div>' });
    const inp = s.body.querySelector('input'), kq = s.body.querySelector('.tm5-kq'), xx = s.body.querySelector('[data-tm=x]');
    let D = null, seq = 0, tm = 0, dang = false, loi = '', mo = {}, lastH = '';
    const set = h => { if (h !== lastH) { lastH = h; kq.innerHTML = h; } };
    const lookFn = W => FN.map(t => { const a = W.map(w => { const i = at(t.t, w); return i === 0 ? 4 : i > 0 ? 3 : w.length > 2 && at(KW[t.k] || '', w) >= 0 ? 1 : 0; }); return { t, d: a.every(Boolean) ? a.reduce((x, y) => x + y, 0) / a.length : 0 }; }).filter(x => x.d).sort((a, b) => b.d - a.d).slice(0, 6).map(x => x.t);
    const nvRow = (n, W) => { const pg = isPg(n); return '<div class="tm5-r"><button type="button" data-nv="' + esc(n) + '">' + ava(n, pg) + '<span class="x"><b>' + hl(n, W) + '</b><small>' + (pg ? 'PG' : 'Nhân viên') + ' · xem hồ sơ</small></span>' + A().ic('chev', 'ic') + '</button></div>'; };
    const row = (k, r, W, i, one) => { const g = NG[k], c = A().T('', '', '', g[2]), o = g[3](r, ql, D.nay); return '<div class="tm5-r"><button type="button" data-kq="' + k + '|' + i + '" style="--tc:' + c.c + ';--tc-bg:' + c.bg + '"><span class="w">' + A().ic(g[1]) + '</span><span class="x"><b>' + hl(r.t, W) + '</b><small>' + (o.s ? hl(o.s, W) : '') + (r.sdt && !one ? (o.s ? ' · ' : '') + hl(sdtT(r.sdt), W) : '') + '</small></span><span class="v"><b class="' + (o.c || '') + '">' + esc(o.v || '') + '</b>' + (o.v2 ? '<small class="' + (o.c2 || o.c || '') + '">' + esc(o.v2) + '</small>' : '') + '</span></button>' + (one ? '' : goi(r.sdt)) + '</div>'; };
    function draw() {
      const q = inp.value.trim(), W = words(q); xx.hidden = !inp.value;
      if (!W.length) {
        const r = recent();
        set((r.length ? H3('Vừa tìm', '<button type="button" data-tm="quen">Xoá</button>') + '<div class="tm5-ch">' + r.map(x => '<button type="button" data-q="' + esc(x) + '"><span>' + esc(x) + '</span></button>').join('') + '</div>' : '') +
          (ql ? H3('Hồ sơ nhân viên', '<span>' + NV.length + ' người</span>') + '<div class="tm5-ch">' + NV.map(n => '<button type="button" class="nv" data-nv="' + esc(n) + '">' + ava(n, isPg(n)) + '<span>' + esc(n) + '</span></button>').join('') + '</div>'
            : '<div class="tm5-0">' + (pgMe ? 'Gõ tên chức năng cần mở, ví dụ "popup" hay "lịch".' : 'Gõ 5 số cuối mã đơn, SĐT hoặc tên khách để xem báo giá, công nợ và việc cần nhớ của bạn.') + '</div>'));
        return;
      }
      let h = ''; const so = W.join(''), laSo = /^\d+$/.test(so), nv = ql ? NV.filter(n => !laSo && W.every(w => at(n, w) >= 0)).concat((D && D.nv) || []).filter((n, i, a) => a.indexOf(n) === i) : [], fn = laSo ? [] : lookFn(W);
      // tìm theo số mà mọi kết quả cùng 1 SĐT: gom thành thẻ khách
      const sds = D ? [].concat.apply([], D.nh.map(g => g.ds)).filter(r => r.sdt) : [], one = laSo && sds.length && sds.every(r => r.sdt === sds[0].sdt) ? sds : null;
      if (one) { const ten = one.map(r => r.t).sort((a, b) => b.length - a.length)[0], p = one[0].sdt; h += '<div class="tm5-k"><span><b>' + esc(ten) + '</b><small>' + sdtT(p) + '</small></span><a href="tel:' + p + '">' + A().ic('tel') + 'Gọi</a><a href="https://zalo.me/' + p + '" target="_blank" rel="noopener">Zalo</a></div>'; }
      if (nv.length) h += H3('Nhân viên') + '<div class="tm5-l">' + nv.slice(0, 8).map(n => nvRow(n, W)).join('') + '</div>';
      if (fn.length) h += H3('Chức năng') + '<div class="tm5-l">' + fn.map(t => '<div class="tm5-r"><button type="button" data-fn="' + t.k + '" style="--tc:' + t.c + ';--tc-bg:' + t.bg + '"><span class="w">' + A().ic(t.i) + '</span><span class="x"><b>' + hl(t.t, W) + '</b></span>' + A().ic('chev', 'ic') + '</button></div>').join('') + '</div>';
      if (D) D.nh.forEach(g => { if (!NG[g.k]) return; const l = mo[g.k] ? g.ds : g.ds.slice(0, 4), du = g.ds.length - l.length; ds[g.k] = g.ds;
        h += H3(NG[g.k][0], '<span>' + g.ds.length + (g.them ? '+' : '') + '</span>') + '<div class="tm5-l">' + l.map((r, i) => row(g.k, r, W, i, one)).join('') + (du ? '<button type="button" class="tm5-more" data-mo="' + g.k + '">Xem thêm ' + du + '</button>' : '') + '</div>'; });
      if (dang) h += '<div class="sk" style="height:62px;margin-top:14px"></div><div class="sk" style="height:62px"></div>';
      else if (loi) h += '<div class="tm5-0"><b>Chưa tìm được</b>' + esc(loi) + '</div>';
      else if (D && D.loi && D.loi.length) h += '<div class="tm5-0">Chưa đọc được: ' + D.loi.map(k => NG[k] ? NG[k][0] : k).join(', ') + '. Thử lại sau ít phút.</div>';
      if (!h) h = so.length < 3 ? '<div class="tm5-0">Gõ thêm ít nhất 3 ký tự.</div>' : '<div class="tm5-0"><b>Không thấy "' + esc(q) + '"</b>' + (pgMe ? 'Thử tên khác của chức năng.' : 'Thử 5 số cuối của mã đơn, SĐT hoặc tên khách' + (ql ? '.' : '. Bạn chỉ thấy dữ liệu của mình.')) + '</div>';
      if (!pgMe && !laSo && window.QT5) h += '<div class="tm5-l" style="margin-top:14px"><div class="tm5-r"><button type="button" data-qt="1"><span class="w">' + A().ic('sach') + '</span><span class="x"><b>Tìm trong Quy trình</b><small>' + esc(q) + '</small></span>' + A().ic('chev', 'ic') + '</button></div></div>';
      set(h);
    }
    async function hoi() {
      const q = inp.value.trim(), n = ++seq; loi = '';
      if (words(q).join('').length < 3) { D = null; dang = false; return draw(); }
      try { const r = await A().J('/api/tim?q=' + encodeURIComponent(q)); if (n !== seq) return; D = r; D.nay = vn(Date.now()).slice(0, 10); } catch (e) { if (n !== seq) return; D = null; loi = e.message; }
      dang = false; draw();
    }
    inp.addEventListener('input', () => { D = null; mo = {}; dang = words(inp.value).join('').length >= 3; seq++; draw(); clearTimeout(tm); tm = setTimeout(hoi, 300); });
    inp.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); if (matchMedia('(hover:hover)').matches) { const b = kq.querySelector('.tm5-r>button'); if (b) return b.click(); } inp.blur(); });
    const go = v => { inp.value = v; inp.dispatchEvent(new Event('input')); };
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button,a'); if (!b || !s.body.contains(b)) return; const d = b.dataset;
      if (b.tagName === 'A') return nho(inp.value);
      if (d.qt) { inp.blur(); nho(inp.value); return A().mod('QT5', 'tim:' + inp.value.trim()); }
      if (d.tm || d.q || d.nv || d.fn || d.kq || d.mo) e.stopPropagation();
      if (d.tm === 'x') { go(''); return inp.focus({ preventScroll: true }); }
      if (d.tm === 'quen') { try { localStorage.removeItem(RK()); } catch (er) {} return draw(); }
      if (d.q) return go(d.q);
      if (d.mo) { mo[d.mo] = 1; return draw(); }
      if (!d.nv && !d.fn && !d.kq) return;
      inp.blur(); nho(inp.value);
      if (d.nv) return nv(d.nv);
      if (d.fn) { const t = FN.find(x => x.k === d.fn); if (!t) return; if (t.dong) { s.close(); return setTimeout(t.go, 450); } A().hit(t.k); return t.go(); }
      const k = d.kq.split('|'), r = ds[k[0]][+k[1]]; if (!r) return;
      if (r.u === 'lead') return A().leads();
      if (k[0] === 'chat') { s.close(); return setTimeout(() => A().hash(r.u), 450); }   // khung chat nằm dưới bảng trượt nên đóng ô tìm trước
      A().hash(r.u);
    });
    if (ql) A().J('/api/hs/ds').then(r => { NVL = r.ds; NVL.forEach(x => { if (x.av) AV[x.n] = x.av; }); NV = nvList(); draw(); }).catch(() => {});
    draw(); if (q0) go(q0);
    try { inp.focus({ preventScroll: true }); } catch (e) {}
    return s;
  }

  /* ---------- hồ sơ 1 nhân viên ---------- */
  function nv(n) {
    css();
    const s = A().sheet({ title: 'Hồ sơ nhân viên', html: '<div class="sk" style="height:92px;border-radius:22px"></div><div class="sk" style="height:80px"></div><div class="sk" style="height:160px"></div>' });
    let P = null, Q = null;
    const box = (v, t, c) => '<div><b class="' + (c || '') + '">' + v + '</b><small>' + t + '</small></div>';
    const dong = (ic, mau, t, sub, v, c, u) => { const x = A().T('', '', '', mau); return '<div class="tm5-r"><button type="button" data-u="' + u + '" style="--tc:' + x.c + ';--tc-bg:' + x.bg + '"><span class="w">' + A().ic(ic) + '</span><span class="x"><b>' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="v"><b class="' + (c || '') + '">' + esc(v) + '</b></span>' + A().ic('chev', 'ic') + '</button></div>'; };
    const viec = (t, st, c, nhac) => '<div class="tm5-r"><button type="button" tabindex="-1" style="pointer-events:none;min-height:50px"><span class="x"><b>' + esc(t) + '</b></span><span class="v"><b class="' + c + '">' + esc(st) + '</b></span></button>' + (nhac ? '<button type="button" class="a3-btn sec sm" data-a3="nhac1" data-n="' + esc(n) + '" data-k="' + nhac + '" style="flex:none;width:auto;min-width:0;min-height:44px;padding:0 14px;margin-right:12px">Nhắc</button>' : '') + '</div>';
    function draw() {
      const nay = P.lich.find(x => x.d === P.nay) || {}, c = nay.c, noiR = r => r.reduce((a, x) => { const p = a[a.length - 1]; if (p && p[1] === x[0]) p[1] = x[1]; else a.push(x.slice()); return a; }, []), gio = r => noiR(r).map(x => hm(x[0]) + '–' + hm(x[1])).join(', ');
      const trong = c === 'W' && nay.r.some(r => P.min >= r[0] && P.min < r[1]), caT = !c ? 'Chưa có lịch hôm nay' : c === 'OFF' ? 'Hôm nay OFF' : c === 'ST' ? 'Hôm nay ở siêu thị khác' : (trong ? 'Đang trong ca ' : 'Ca hôm nay ') + gio(nay.r);
      const l = P.lan ? Math.round((Date.parse(P.nay) - Date.parse(vn(P.lan).slice(0, 10))) / 864e5) : -1, lanT = l < 0 ? 'Chưa đăng nhập app lần nào' : 'Mở app ' + (l === 0 ? 'hôm nay' : l === 1 ? 'hôm qua' : l + ' ngày trước');
      let h = '<div class="tm5-hd">' + ava(n, P.pg, P.av) + '<div><b>' + esc(n) + '</b><small>' + esc(gop(P.ql ? 'Trưởng ca' : P.pg ? 'PG' + (P.hang ? ' ' + P.hang : '') : 'Nhân viên', P.ma && 'Mã ' + P.ma)) + '</small><small>' + esc(P.nghi ? 'Đã nghỉ từ ' + P.nghi.slice(8, 10) + '/' + P.nghi.slice(5, 7) + '/' + P.nghi.slice(0, 4) : caT) + '</small><small class="' + (l < 0 || l > 2 || !P.may ? 'w' : '') + '">' + esc(gop(lanT, P.may ? 'đã bật thông báo' : 'chưa bật thông báo')) + '</small></div></div>' +
        '<div class="tm5-ac"><button type="button" data-v="gv">' + A().ic('send') + 'Giao việc</button><button type="button" data-v="gn">' + A().ic('eye') + 'Ghi nhận</button><button type="button" data-v="nt" style="grid-column:1/-1">' + A().ic('msg') + 'Tin đã gửi, đã đọc chưa</button></div>';
      const vpn = P.vp.filter(v => v.type !== 'nhac').length, vpB = box(vpn, 'Vi phạm tháng', vpn ? 'rd' : 'gr');
      if (!Q) h += '<div class="sk" style="height:72px;margin-top:12px"></div>';
      else {
        const D = Q.ds, dk = D && D.tg && D.dk != null ? Math.floor(D.dk / D.tg * 100) : null, cc = Q.cc;
        h += '<div class="tm5-n">' + (P.pg ? box(Q.don ? Q.don.n : 0, 'Đơn tháng') + box(Q.don ? tr(Q.don.g).replace(' tr', '') : 0, Q.don && Q.don.g >= 1e6 ? 'Triệu đồng' : 'Doanh số')
          : box(dk == null ? '–' : dk + '%', 'DT dự kiến', dk == null ? '' : dk >= 100 ? 'gr' : dk >= 80 ? 'or' : 'rd') + box(D ? D.hang + '/' + D.n : '–', 'Hạng doanh thu')) +
          box(cc ? cc.score : '–', 'Chuyên cần', cc ? cc.score >= 90 ? 'gr' : cc.score >= 75 ? 'or' : 'rd' : '') + vpB + '</div>';
      }
      h += H3('Ca tuần này') + '<div class="tm5-w">' + P.lich.map((x, i) => '<div class="' + (x.d === P.nay ? 'on' : x.c === 'W' ? '' : 'off') + '"><i>' + ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i] + '</i>' + (x.c === 'W' ? (x.kind ? { S: 'Ca<br>sáng', C: 'Ca<br>chiều', G: 'Ca<br>gãy' }[x.kind] : noiR(x.r).length > 1 ? 'Ca<br>gãy' : hm(x.r[0][0]) + '<br>' + hm(x.r[x.r.length - 1][1])) : x.c === 'OFF' ? 'OFF<br>&nbsp;' : x.c === 'ST' ? 'ST<br>khác' : '–<br>&nbsp;') + '</div>').join('') + '</div>';
      // việc hôm nay
      const V = P.ql ? [] : ['sang', 'chieu', 'tiktok', 'vesinh'].map(k => { const x = A().team(k).list.find(y => y.n === n); return x && x.s.cls !== 'off' ? viec(A().tname(k), x.s.cls === 'done' ? 'Xong' + (x.rec && (x.rec.upd || x.rec.time) ? ' ' + (x.rec.upd || x.rec.time) : '') : x.s.cls === 'late' ? 'Quá hạn' : x.s.cls === 'wait' ? 'Chưa tới giờ' : 'Chưa làm', x.s.cls === 'done' ? 'gr' : x.s.cls === 'late' ? 'rd' : '', x.s.cls === 'late' || x.s.cls === 'open' ? k : '') : ''; });
      if (Q) Q.pc.concat(Q.dk).forEach(x => V.push(viec(x.label, x.done ? 'Xong' : x.late ? 'Quá hạn' : 'Hạn ' + x.dl, x.done ? 'gr' : x.late ? 'rd' : '')));
      const vh = V.join(''); h += H3('Việc hôm nay') + '<div class="tm5-l">' + (vh || '<div class="tm5-0" style="padding:16px">' + (c === 'OFF' ? 'Hôm nay nghỉ, không có việc.' : 'Hôm nay không có việc phải làm.') + '</div>') + '</div>';
      // còn tồn
      const R = [];
      if (P.tien && P.tien.tien > 0) R.push(dong('user', 'amber', 'Tiền đang giữ', 'Kiểm quỹ lúc ' + vn(P.tien.at).slice(11, 16), tien(P.tien.tien), 'rd', '/#quy'));
      if (P.cn && (P.cn.n || P.cn.b)) R.push(dong('bill', 'red', 'Công nợ', gop(P.cn.n && P.cn.n + ' đơn còn nợ', P.cn.q && P.cn.q + ' đơn quá 24 giờ', P.cn.b && P.cn.b + ' đơn thiếu bill'), P.cn.n ? tien(P.cn.g) : '', P.cn.q ? 'rd' : '', '/#cn'));
      if (P.qst && (P.qst.no || P.qst.ung)) R.push(dong('cash', 'green', 'Quỹ ST', gop(P.qst.no && (P.qst.tre ? 'Trễ hạn nộp quỹ' : 'Chưa nộp quỹ'), P.qst.ung && 'Đang tạm ứng ' + tien(P.qst.ung)), P.qst.no ? tien(P.qst.no) : '', P.qst.tre ? 'rd' : '', '/#qst'));
      if (P.snv && P.snv.n) R.push(dong('clock', 'violet', 'Sổ nhắc việc', gop(P.snv.q && P.snv.q + ' quá hạn', P.snv.h && P.snv.h + ' tới hạn hôm nay') || 'Chưa việc nào tới hạn', P.snv.n + ' việc', P.snv.q ? 'rd' : '', '/#snv'));
      if (P.kk && P.kk.t && P.kk.x < P.kk.t) R.push(dong('clip', 'teal', 'Kiểm kê', 'Hạn ' + vn(P.kk.han).slice(11, 16) + ' ' + dm(vn(P.kk.han)), P.kk.x + '/' + P.kk.t + ' nhóm', P.kk.han < Date.now() ? 'rd' : '', '/#kk'));
      if (!P.pg || R.length) h += H3('Còn tồn') + '<div class="tm5-l">' + (R.join('') || '<div class="tm5-0" style="padding:16px">Không còn tiền, đơn hay việc nào treo.</div>') + '</div>';
      if (P.bg && P.bg.n) h += H3('Báo giá tháng này') + '<div class="tm5-l">' + dong('tr', 'green', P.bg.n + ' báo giá', P.bg.c + ' khách chốt', P.bg.g ? tien(P.bg.g) : '', 'gr', '/#bg') + '</div>';
      if (P.dn && P.dn.o + P.dn.l + P.dn.n + P.dn.p) { const x = P.dn, m = x.o + x.l + x.n, p = m ? Math.floor(x.o * 100 / m) : null; h += H3('Thông báo LINE tháng này') + '<div class="tm5-l">' + dong('mega', 'blue', 'Đã nắm ' + (x.o + x.l) + '/' + (m + x.p), gop(x.l && x.l + ' trễ', x.n && x.n + ' không nắm', x.p && x.p + ' chưa bấm, còn hạn') || 'Đúng hạn hết', p == null ? '' : p + '% đúng hạn', p == null ? '' : p >= 90 ? 'gr' : p < 70 ? 'rd' : '', '/#trienkhai').replace('<button', '<button data-dnv') + '</div>'; }
      h += H3('Vi phạm · nhắc nhở tháng ' + +P.nay.slice(5, 7), P.vp.length > 3 ? '<button type="button" data-u="/#vp">Xem hết ' + P.vp.length + '</button>' : '') + '<div class="tm5-l">' + (P.vp.slice(0, 3).map(v => '<div class="tm5-r"><button type="button" data-u="/#vp"><span class="x"><b>' + esc(v.label) + '</b><small style="white-space:normal">' + esc(v.nd) + '</small></span><span class="v"><small>' + dm(v.date) + '</small></span></button></div>').join('') || '<div class="tm5-0" style="padding:16px">Tháng này chưa có.</div>') + '</div>';
      const top = s.body.scrollTop; s.body.innerHTML = h; s.body.scrollTop = top;
    }
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-u],[data-v]'); if (!b) return; e.stopPropagation();
      if (b.dataset.v === 'gv') return A().giao(n);
      if (b.dataset.v === 'nt') return window.NTH && NTH.open(n);
      if (b.dataset.v === 'gn') return window.B4 && B4.gnSheet(n);
      if ('dnv' in b.dataset) return A().mod('DNM', 'nv:' + n);
      A().hash(b.dataset.u);
    });
    const u = '/api/hs?n=' + encodeURIComponent(n);
    A().J(u).then(r => { P = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="tm5-0"><b>Chưa mở được</b>' + esc(e.message) + '</div>'; });
    A().J(u + '&p=2').then(r => { Q = r; const w = () => P ? draw() : s.el.isConnected && setTimeout(w, 80); w(); }).catch(() => { Q = { ds: null, cc: null, pc: [], dk: [], don: null }; if (P) draw(); });
    return s;
  }
  window.TIM5 = { open, nv, css, _t: { hl, words, fold } };
  if (document.readyState !== 'loading') css(); else document.addEventListener('DOMContentLoaded', css);
})();
