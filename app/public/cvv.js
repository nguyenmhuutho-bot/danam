/* CV Vùng (4.112.0): mục đầu của VTB - CV QL, window.CVV do vtb.js gọi. Máy chủ app/src/cvvung.js (/api/vtb/cv*).
   Việc Vùng giao cho siêu thị mình: sửa ô trong app thì app ghi thẳng lên Sheet, chụp ảnh thì app đưa vào đúng thư mục. Link, tên người từ máy chủ, không ghi ở đây. Lớp cv-. */
(function () {
  'use strict';
  let H = null, D = null, ve = null, moXong = false, moKhong = false, dang = null;
  const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const CSS = `<style data-keep id="cvcss">
.cv-l{display:flex;align-items:center;gap:10px;margin:2px 4px 0;font-size:13px;color:var(--a-mut)}.cv-l span{flex:1;line-height:1.4}
.cv-nd{padding:12px 16px;font-size:14.5px;line-height:1.55;color:var(--a-ink);white-space:pre-wrap;overflow-wrap:anywhere}
.cv-o{padding:12px 14px}.cv-o+.cv-o{border-top:1px solid var(--a-line)}.cv-o>label,.cv-o>b{display:block;margin-bottom:8px;font-size:14px;font-weight:700;line-height:1.4;color:var(--a-ink);overflow-wrap:anywhere}.cv-o>label i{font-style:normal;color:var(--a-red);font-size:12.5px;margin-left:6px}.cv-o input.a3-in,.cv-o textarea.a3-ta{display:block;box-sizing:border-box;width:100%;min-width:0}
.cv-o .a3-chip{min-height:44px;background:var(--a-bg)}.cv-o .a3-chip.on{background:var(--a-navy);color:#fff}html[data-theme=dark] .cv-o .a3-chip.on{color:#0B1B3F}
.cv-ft{display:flex;gap:10px;margin-top:14px}.cv-ft .a3-btn{flex:1;padding:0 8px}.cv-ft .a3-btn .ic{width:18px;height:18px}
.cv-b{margin:0 0 10px;padding:11px 14px;border-radius:14px;background:var(--a-bsoft);color:var(--a-ink);font-size:14px;line-height:1.5}.cv-b.r{background:var(--a-rsoft);color:var(--a-red)}
.qs-t small.cv-2{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.qs-g .qs-p{flex:none}
.cv-h{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.cv-h button{padding:0;aspect-ratio:1;border-radius:12px;overflow:hidden;background:var(--a-bg)}.cv-h img{width:100%;height:100%;object-fit:cover;display:block}
.cv-ngay{padding:0;overflow:hidden}.cv-ngay+.cv-ngay{margin-top:10px}.cv-ngay>.qs-g>img,.cv-tep>img{flex:none;width:52px;height:52px;border-radius:12px;object-fit:cover;background:var(--a-bg)}.cv-ngay>.qs-g .ic{transition:transform .2s}.cv-ngay.on>.qs-g .ic{transform:rotate(90deg)}
.cv-hn{padding:2px 14px 14px}.cv-hn h4{margin:12px 0 8px;font-size:13.5px;font-weight:700;color:var(--a-ink)}.cv-hn .cv-h{grid-template-columns:repeat(3,1fr)}.cv-hn .cv-h button{aspect-ratio:auto;border-radius:0;background:none;overflow:visible;min-width:0}.cv-hn .cv-h img{aspect-ratio:1;height:auto;border-radius:12px;background:var(--a-bg)}.cv-hn .cv-h small{display:block;margin-top:4px;font-size:12px;line-height:1.3;color:var(--a-mut);text-align:center;overflow-wrap:anywhere}
.cv-seg{display:flex!important;overflow-x:auto;scrollbar-width:none}.cv-seg::-webkit-scrollbar{display:none}.cv-seg button{flex:1 0 auto!important;padding:0 11px!important;white-space:nowrap}
.cv-ng{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -2px;padding:2px 2px 4px}.cv-ng::-webkit-scrollbar{display:none}.cv-ng .a3-chip,.cv-bc .a3-chip{flex:none;min-height:44px}
.cv-r{display:flex;align-items:center;gap:12px;padding:10px 14px}.cv-r+.cv-r{border-top:1px solid var(--a-line)}.cv-r>label{flex:1;min-width:0;font-size:15px;font-weight:700;line-height:1.35;color:var(--a-ink)}.cv-r>label small{display:block;font-size:12.5px;font-weight:500;color:var(--a-mut)}.cv-r>label small.r{color:var(--a-red)}.cv-r input.a3-in{flex:none;width:96px;min-width:0;box-sizing:border-box;text-align:right;font-weight:800;font-size:17px}.cv-r input[data-tien].a3-in{width:138px}.cv-r select.a3-in{flex:none;width:160px;min-width:0;box-sizing:border-box;font-size:16px;font-weight:700}
</style>`;
  const css = () => { if (!document.getElementById('cvcss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  let hinhHet = false;
  const e_ = s => H.esc(s), vn = t => new Date(t + 7 * 36e5).toISOString(), gio = t => { const s = vn(t); return s.slice(11, 16) + ' ' + s.slice(8, 10) + '/' + s.slice(5, 7); }, dm = t => { const s = vn(t); return s.slice(8, 10) + '/' + s.slice(5, 7); };
  const hanP = v => { if (!v.han) return ['', '']; const c = v.han - Date.now(); if (v.loai === 'c') return [dm(v.han), c < 864e5 ? 'y' : '']; return c <= 0 ? ['Quá hạn', 'r'] : c < 36e5 ? ['Còn ' + Math.ceil(c / 6e4) + ' phút', 'r'] : c < 864e5 ? ['Còn ' + Math.floor(c / 36e5) + ' giờ', 'y'] : [gio(v.han), '']; };
  const hang = (a, id, t, s, p, cls) => '<button type="button" class="qs-g" data-cv="' + a + '" data-id="' + e_(id) + '"><span class="qs-t"><b>' + e_(t) + '</b>' + (s ? '<small class="cv-2">' + e_(s) + '</small>' : '') + '</span>' + (p ? '<span class="qs-p ' + (cls || '') + '">' + e_(p) + '</span>' : '') + H.ic('chev') + '</button>';
  const viecR = v => { const h = hanP(v), xong = v.st !== 'can'; return hang('viec', v.k, v.t, xong ? v.ly : [v.han && v.loai !== 'c' ? 'Hạn ' + gio(v.han) : '', v.s, v.ly].filter(Boolean).join(' · '), xong ? '' : h[0] || (v.loai === 'f' ? 'Chưa có ảnh' : ''), h[1] || (v.loai === 'f' ? 'y' : '')); };
  const box = l => '<div class="qs-c">' + l.join('') + '</div>';
  const coO = x => (x.T || []).reduce((a, t) => a + t.R.length, 0);
  function linkS(l) {
    const x = D.L[l.id]; if (!x) return 'Chưa đọc'; if (x.err) return x.err; if (x.F) return x.F.ds.length + ' thư mục' + (x.F.f.length ? ', ' + x.F.f.length + ' file' : '');
    const n = coO(x); return [x.V ? x.V.length + ' việc' : '', n ? n + ' dòng của siêu thị mình' : '', (x.R || []).length ? 'có lịch theo cụm' : ''].filter(Boolean).join(', ') || 'Không có dòng của siêu thị mình';
  }
  function html(q) {
    if (!D) return '<div class="sk" style="height:220px;margin-top:12px"></div>';
    const k = v => !q || fold(v).indexOf(q) >= 0, can = D.viec.filter(v => v.st === 'can' && k(v.t + ' ' + v.s)), xa = D.viec.filter(v => v.st === 'xa' && k(v.t)), xong = D.viec.filter(v => v.st === 'xong' && k(v.t)), khong = D.viec.filter(v => v.st === 'khong' && k(v.t)), L = D.lk.filter(l => k(l.n));
    if (q) return (can.length ? H.h3('Việc Vùng giao') + box(can.map(viecR)) : '') + (xong.length + khong.length ? H.h3('Đã xong, không áp dụng') + box(xong.concat(khong).map(viecR)) : '') + (L.length ? H.h3('Link của Vùng') + box(L.map(l => hang('link', l.id, l.n, linkS(l)))) : '');
    const g = (a, t, L_, mo) => L_.length ? '<div class="qs-c"><button type="button" class="qs-g" data-cv="' + a + '"><span class="qs-t"><b>' + t + '</b></span><span class="qs-p g">' + L_.length + '</span></button>' + (mo ? L_.map(viecR).join('') : '') + '</div>' : '';
    const cum = [...new Set(D.lk.flatMap(l => ((D.L[l.id] || {}).R || []).flatMap(t => t.ds.map(c => c.cum))))];
    return H.h3('Cần làm' + (can.length ? ' · ' + can.length : ''), '<button type="button" data-cv="doc">' + H.ic('moi') + 'Đọc lại</button>') +
      (!D.cum && cum.length ? '<div class="cv-b">Siêu thị mình chạy roadshow theo cụm nào? Chọn 1 lần, app nhắc đúng ngày chạy.<div class="a3-chips" style="margin-top:8px">' + cumChon(cum) + '</div></div>' : '') +
      (can.length ? box(can.map(viecR)) : '<div class="qs-c"><div class="a3-empty">' + (D.at ? 'Không còn việc nào' : 'Chưa đọc các bảng, bấm Đọc lại') + '</div></div>') +
      (xa.length ? H.h3('Sắp tới') + box(xa.map(viecR)) : '') + g('xong', 'Đã xong', xong, moXong) + g('khong', 'Không có 1896, không áp dụng', khong, moKhong) +
      (D.tt ? H.h3('Hình truyền thông' + ((D.tt.h || []).length ? ' · ' + (D.tt.h || []).length : ''), '<button type="button" data-cv="mo" data-u="' + e_(D.tt.u) + '">' + H.ic('ngoai') + 'Thư mục</button>') + '<div class="qs-c" style="padding:12px 14px">' +
        ((D.tt.h || []).length ? '<div class="cv-h">' + (hinhHet ? D.tt.h || [] : (D.tt.h || []).slice(0, 12)).map((id, i) => '<button type="button" data-cv="hinh" data-i="' + i + '" aria-label="Hình ' + (i + 1) + '"><img loading="lazy" alt="" src="' + e_(thumb(id, 200)) + '"></button>').join('') + '</div>' + ((D.tt.h || []).length > 12 && !hinhHet ? '<button type="button" class="a3-btn sec" style="width:100%;margin-top:10px" data-cv="hinhhet">Xem hết ' + (D.tt.h || []).length + ' hình</button>' : '') : '') +
        '<p style="margin:' + ((D.tt.h || []).length ? '10px' : '0') + ' 0 0;font-size:13px;color:var(--a-mut)">' + (D.tt.loi ? '<span style="color:var(--a-red,#DC2645)">Lượt vừa rồi lỗi, app đang thử lại.</span>' : D.tt.tong ? 'Đã gửi Vùng ' + D.tt.da + '/' + D.tt.tong + ' hình share.' : 'Tự gửi Vùng lúc 18:00.') + '</p></div>' : '') +
      H.h3('Link của Vùng', '<button type="button" data-cv="sua">' + H.ic('sua') + 'Sửa link</button>') + box(D.lk.map(l => hang('link', l.id, l.n, linkS(l)))) +
      (D.ls.length ? H.h3('App vừa ghi') + '<div class="qs-c" style="padding:4px 16px">' + D.ls.slice(0, 5).map(x => '<div class="qs-kv"><span>' + e_(x.t + ', ' + x.h) + '<br>' + e_(x.by + ' ' + gio(x.at)) + '</span><b>' + e_(x.v || 'Xoá trống') + '</b></div>').join('') + '</div>' : '') +
      (D.at ? '<p class="cv-l"><span>Đọc lúc ' + gio(D.at) + '. App tự đọc 15 phút 1 lần từ 07:00 đến 22:00.</span></p>' : '');
  }
  const cumChon = L => [...new Map(L.map(c => [fold(c), c])).values()].map(c => '<button type="button" class="a3-chip' + (fold(c) === fold(D.cum) ? ' on' : '') + '" data-cv="cum" data-id="' + e_(c) + '" style="min-height:44px">Cụm ' + e_(c) + '</button>').join('');
  const tai = async () => { D = await H.J('/api/vtb/cv'); };
  /** Đọc lại tới khi hết link chờ (mỗi lượt máy chủ chỉ đọc được vài link) */
  function doc(l) {
    if (dang) return dang;
    return dang = (async () => { for (let i = 0; i < 6; i++) { D = await H.J('/api/vtb/cv/doc', { l: i ? '' : l || '' }); ve(); if (!D.con) break; } })().finally(() => { dang = null; });
  }
  const g_ = (r, re) => { const o = r.o.find(x => re.test(fold(x.h))); return o ? o.v : ''; };
  function tenDong(t, r) { const uu = r.o.find(x => fold(x.h) === 'uu tien'); return uu ? 'Vị trí ' + uu.v + ': ' + (g_(r, /^ten duong/) || 'chưa điền') : t.uv ? g_(r, /ung vien/) : g_(r, /^ngay event/) ? 'Event ' + g_(r, /^ngay event/) : t.ten; }
  const phuDong = (t, r) => { const thieu = r.o.filter(o => o.can && !o.v).length; return thieu ? 'Còn ' + thieu + ' ô trống' : t.uv ? [g_(r, /^ngay phong van/), g_(r, /^gio phong van/), g_(r, /^ket qua cuoi/) || 'Chưa có kết quả', g_(r, /^note/)].filter(Boolean).join(' · ') : g_(r, /^loai event/) ? g_(r, /^loai event/) + (g_(r, /^xac nhan/) ? ', ' + g_(r, /^xac nhan/).toLowerCase() : '') : g_(r, /^sl phuon/) ? g_(r, /^sl phuon/) + ' phướn, ' + g_(r, /^xin phep/).toLowerCase() : ''; };
  const dongHtml = (l, T) => T.map(t => H.h3(e_(t.ten)) + box(t.R.map(r => hang('dong', l + '|' + t.gid + '|' + r.r, tenDong(t, r), phuDong(t, r))))).join('');
  const kv = (a, b, u) => String(b).length > 40 && !u ? '<div class="vt-dai"><span>' + e_(a) + '</span>' + e_(b) + '</div>' : '<div class="qs-kv"><span>' + e_(a) + '</span><b>' + (u ? '<button type="button" class="vt-lk" style="min-height:44px;margin:-11px 0;padding:0" data-cv="mo" data-u="' + e_(u) + '">' + e_(/^https?:/.test(b) ? 'Mở link' : b) + ' ' + H.ic('ngoai') + '</button>' : e_(b)) + '</b></div>';
  const urlOf = l => (D.lk.find(x => x.id === l) || {}).u || 'https://docs.google.com/spreadsheets/d/' + l + '/edit';
  const moNut = (u, t) => '<button type="button" class="a3-btn sec" data-cv="mo" data-u="' + e_(u) + '">' + H.ic('ngoai') + t + '</button>';

  /* ---------- 1 dòng của mình: sửa rồi app ghi lên Sheet ---------- */
  function dong(id, v) {
    const [l, gid, r] = id.split('|'), N = D.L[l] || D.D[l], t = N && (N.T || []).find(x => String(x.gid) === gid), d = t && t.R.find(x => String(x.r) === r); if (!d) return H.toast('Bảng vừa đổi, bấm Đọc lại', 'err');
    const S = d.o.filter(o => o.s), X = d.o.filter(o => !o.s && o.v && !/^(stt|tinh|vung|mst|ma st|ma sieu thi|kenh|boss|cum|ten st|ten sieu thi)/.test(fold(o.h))), A = d.o.filter(o => /\/folders\//.test(o.u || '')), V = {};
    const s = H.sheet(tenDong(t, d), (N.sua ? '' : '<div class="cv-b r">Vùng chưa mở quyền sửa bảng này cho tài khoản Google của app. Bấm Mở sheet để điền.</div>') +
      (S.length ? '<div class="qs-c">' + S.map(o => '<div class="cv-o" data-c="' + o.c + '"><label' + (o.l ? '' : ' for="cv_' + o.c + '"') + '>' + e_(o.h) + (o.can && !o.v ? '<i>chưa điền</i>' : '') + '</label>' + (o.l ? '<div class="a3-chips">' + o.l.map(x => '<button type="button" class="a3-chip' + (x === o.v ? ' on' : '') + '" data-cv="chon" data-v="' + e_(x) + '">' + e_(x) + '</button>').join('') + '</div>' : o.v.length > 60 ? '<textarea class="a3-ta" id="cv_' + o.c + '" rows="3">' + e_(o.v) + '</textarea>' : '<input class="a3-in" id="cv_' + o.c + '" autocomplete="off" value="' + e_(o.v) + '"' + (/^user cap nhat/.test(fold(o.h)) ? ' placeholder="Để trống thì app điền mã của bạn"' : '') + '>') + '</div>').join('') + '</div>' : '<div class="cv-b">Dòng này do Vùng điền, siêu thị chỉ xem.</div>') +
      A.map(o => H.h3('Ảnh báo cáo') + '<div data-anh="' + o.c + '"></div><div data-hinh="' + o.c + '"></div>').join('') + (X.length ? H.h3('Vùng đã ghi') + '<div class="qs-c" style="padding:4px 16px">' + X.map(o => kv(o.h, o.v, o.u || (/^https:\/\/\S+$/.test(o.v) ? o.v : ''))).join('') + '</div>' : '') +
      '<div class="cv-ft">' + moNut(urlOf(l).replace(/\/edit.*$/, '/edit#gid=' + gid), 'Mở sheet') + (S.length ? '<button type="button" class="a3-btn" data-cv="luu">Lưu lên sheet</button>' : '') + '</div>' + (v ? dongNut(v) : ''));
    A.forEach(o => { const q = 'l=' + encodeURIComponent(l) + '&gid=' + gid + '&r=' + r + '&c=' + o.c; anh(s.body.querySelector('[data-anh="' + o.c + '"]'), q, hinhNgay(s.body.querySelector('[data-hinh="' + o.c + '"]'), q, 'Ảnh siêu thị mình đã gửi', 1)); });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-cv]'); if (!b) return; const a = b.dataset.cv;
      if (a === 'mo') return H.moLink(b.dataset.u);
      if (a === 'chon') { const w = b.closest('.cv-o'), on = b.classList.contains('on'); w.querySelectorAll('.a3-chip').forEach(x => x.classList.remove('on')); if (!on) b.classList.add('on'); V[w.dataset.c] = on ? '' : b.dataset.v; return; }
      if (a === 'dong') return H.run(b, async () => { await dongV(v); s.close(); });
      if (a === 'luu') return H.run(b, async () => {
        const o = S.map(x => ({ c: x.c, cu: x.v, v: x.l ? (V[x.c] === undefined ? x.v : V[x.c]) : s.body.querySelector('#cv_' + x.c).value.trim() })).filter(x => x.v !== x.cu); if (!o.length) throw new Error('Chưa sửa ô nào.');
        D = await H.J('/api/vtb/cv/ghi', { l, gid: +gid, r: +r, o }); s.close(); ve(); if (window.UXFX) UXFX.ok('Đã ghi lên sheet Vùng'); else H.toast('Đã ghi lên sheet Vùng');
      });
    });
  }
  /** nap = gọi khi có thêm ảnh tải lên xong, để phần Đang có hiện ngay */
  function anh(host, q, nap) {
    const b = window.QST.anhBox(host, 10, '/api/vtb/cv/anh?' + q); let n = 0;
    new MutationObserver(() => { const xong = host.querySelectorAll('[data-i]:not(.qs-up):not(.qs-er)').length; if (xong > n && !host.querySelector('.qs-up')) nap(); if (!host.querySelector('.qs-up') || xong < n) n = xong; }).observe(host, { childList: true });
    return b;
  }
  const dongNut = v => v.st === 'can' ? '<div class="cv-ft" style="margin-top:10px"><button type="button" class="a3-btn sec" data-cv="dong">' + H.ic('check') + 'Đã xử lý, thôi nhắc</button></div>' : v.dg ? '<div class="cv-ft" style="margin-top:10px"><button type="button" class="a3-btn sec" data-cv="dong">Mở lại việc này</button></div>' : '';
  const dongV = async v => { D = await H.J('/api/vtb/cv/dong', { k: v.k, mo: v.dg ? 1 : 0 }); ve(); H.toast(v.dg ? 'Đã mở lại' : 'Đã đóng, app thôi nhắc'); };

  /* ---------- 1 việc ---------- */
  function viec(k) {
    const v = D.viec.find(x => x.k === k); if (!v) return H.toast('Việc này vừa đổi, bấm Đọc lại', 'err');
    if (v.loai === 'o') return dong(v.l + '|' + v.gid + '|' + v.r, v); if (v.loai === 'f') return muc(v.l, v.fid, v);
    let h = '';
    if (v.loai === 'c') h = '<div class="qs-c" style="padding:4px 16px">' + kv('Ngày chạy', dm(v.han)) + kv('Thứ tự', v.s) + '</div><div class="cv-ft">' + moNut(urlOf(v.l), 'Mở sheet') + '</div>' + dongNut(v);
    else {
      const x = ((D.L[v.l] || {}).V || []).find(y => y.k === v.vk) || {}, K = x.fid && D.D[x.fid];
      h = '<p class="vt-x" style="margin:0 4px 10px;font-weight:700;color:var(--a-ink)">' + e_(v.t) + '</p><div class="qs-c" style="padding:4px 16px">' + [['File kèm', K ? K.err ? 'Chưa đọc được' : K.n ? 'Có 1896, ' + K.n + ' dòng' : K.dau ? 'Chưa thấy 1896, còn trang chưa rà' : 'Không có 1896' : x.kem ? 'Mở xem' : ''], ['Hạn', x.han], ['Phụ trách', x.lead], ['Tỉnh', x.tinh], ['Vùng ghi', x.tt], ['Ghi chú', x.gc]].filter(y => y[1]).map(y => kv(y[0], y[1])).join('') + '</div>' + (x.ct ? H.h3('Nội dung') + '<div class="qs-c cv-nd">' + e_(x.ct) + '</div>' : '') +
        (K && !K.err && K.n ? K.T ? dongHtml(x.fid, K.T) : H.h3('Dòng của mình trong file · ' + K.n) + K.L.map(r => '<div class="qs-c" style="padding:4px 16px">' + r.map(y => kv(y[0], y[1])).join('') + '</div>').join('') : '') +
        '<div class="cv-ft">' + (x.kem && x.kem.u ? moNut(x.kem.u, 'Mở file kèm') : '') + moNut(urlOf(v.l), 'Mở sheet Vùng') + '</div>' + dongNut(v);
    }
    const s = H.sheet(v.loai === 'c' ? v.t : 'Việc Vùng giao', h);
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-cv]'); if (!b) return; const a = b.dataset.cv; if (a === 'mo') H.moLink(b.dataset.u); else if (a === 'dong') { if (b.dataset.id) dong(b.dataset.id); else H.run(b, async () => { await dongV(v); s.close(); }); } });
  }
  /** Tên file → [loại, chú thích]: "Share chiều - Vinh 1.jpg" → [Share chiều, Vinh 1]; bỏ mã ảnh ở cuối, tên máy tự đặt thì không chú thích */
  function tenHinh(n) {
    const P = n.replace(/\.\w{2,5}$/, '').split(' - '); if (P.length < 2) return ['Ảnh khác', '']; if (/^([\w-]{5}|\d{6})$/.test(P[P.length - 1])) P.pop();
    const m = /^(\D+?)\s+(\d.*)$/.exec(P[0]), g = m && (m[2].match(/\d{1,2}h\d{2}/) || [m[2]])[0]; return [m ? m[1] : P[0], [g].concat(P.slice(1)).filter(Boolean).join(', ')];
  }
  /** Ảnh đang có trong thư mục, gom theo ngày, bấm ngày thì mở hình thu nhỏ. Dùng chung cho mọi mục có ảnh của CV QL. tieu = tiêu đề phần (h3), an = trống thì không hiện gì */
  function hinhNgay(host, q, tieu, an) {
    let X = null, mo = null; const nay = vn(Date.now()).slice(0, 10), qua = vn(Date.now() - 864e5).slice(0, 10), ngay = d => (d === nay ? 'Hôm nay, ' : d === qua ? 'Hôm qua, ' : '') + d.slice(8) + '/' + d.slice(5, 7);
    const loai = a => { const M = new Map(); a.forEach((x, i) => { const [k, c] = tenHinh(x[1]); if (!M.has(k)) M.set(k, []); M.get(k).push([x[0], c, i]); }); return [...M].sort((x, y) => (x[0] === 'Ảnh khác') - (y[0] === 'Ảnh khác')); };
    const veN = () => {
      if (an && !X.so) { host.innerHTML = ''; return; }
      host.innerHTML = H.h3(tieu + (X.so ? ' · ' + X.so : '')) + (X.so ? '' : '<div class="qs-c"><div class="a3-empty">Chưa có ảnh nào</div></div>') + X.ng.map(n => {
        const L = loai(n.a), on = mo.has(n.d);
        return '<div class="qs-c cv-ngay' + (on ? ' on' : '') + '"><button type="button" class="qs-g" data-ng="' + n.d + '" aria-expanded="' + on + '"><img loading="lazy" alt="" src="' + e_(thumb(n.a[0][0], 200)) + '"><span class="qs-t"><b>' + ngay(n.d) + '</b><small class="cv-2">' + (L.length > 1 ? L.map(l => e_(l[0]) + ' ' + l[1].length).join(', ') : L[0][0] === 'Ảnh khác' ? n.a.length + ' ảnh' : e_(L[0][0])) + '</small></span><span class="qs-p g">' + n.a.length + '</span>' + H.ic('chev') + '</button>' +
          (on ? '<div class="cv-hn">' + L.map(l => (L.length > 1 ? '<h4>' + e_(l[0]) + ' · ' + l[1].length + '</h4>' : '') + '<div class="cv-h">' + l[1].map(x => '<button type="button" data-hd="' + n.d + '" data-i="' + x[2] + '" aria-label="' + e_(l[0] + ' ' + x[1]) + '"><img loading="lazy" alt="" src="' + e_(thumb(x[0], 300)) + '">' + (x[1] ? '<small>' + e_(x[1]) + '</small>' : '') + '</button>').join('') + '</div>').join('') + '</div>' : '') + '</div>';
      }).join('') + (X.k.length ? (X.ng.length ? H.h3('File khác') : '') + '<div class="qs-c">' + X.k.map(x => '<button type="button" class="qs-g cv-tep" data-cv="mo" data-u="' + e_(x.u) + '"><img loading="lazy" alt="" src="' + e_(thumb(x.id, 200)) + '"><span class="qs-t"><b>' + e_(x.n) + '</b></span>' + H.ic('ngoai') + '</button>').join('') + '</div>' : '');
    };
    const nap = async () => { try { X = await H.J('/api/vtb/cv/muc?' + q); if (!mo) mo = new Set(X.ng.length === 1 ? [X.ng[0].d] : []); veN(); } catch (e) { if (!X) host.innerHTML = H.h3(tieu) + '<div class="qs-c"><div class="a3-empty">' + e_(e.message) + '</div></div>'; } };
    host.innerHTML = an ? '' : H.h3(tieu) + '<div class="sk" style="height:76px;border-radius:18px"></div>'; nap();
    host.addEventListener('click', e => {
      const g = e.target.closest('[data-ng]'), h = e.target.closest('[data-hd]');
      if (g) { const d = g.dataset.ng; if (!mo.delete(d)) mo.add(d); veN(); const b = host.querySelector('[data-ng="' + d + '"]'); if (b) b.focus({ preventScroll: true }); }
      else if (h) { const n = X.ng.find(x => x.d === h.dataset.hd); APP3.viewer(ngay(n.d), n.a.length + ' ảnh', n.a.map(x => x[0]), +h.dataset.i); }
    });
    return nap;
  }
  /** Thư mục con: gửi ảnh thẳng lên Drive của Vùng */
  function muc(l, fid, v) {
    const F = (D.L[l] || {}).F, f = F && F.ds.find(x => x.id === fid); if (!f) return H.toast('Thư mục vừa đổi, bấm Đọc lại', 'err'); let bx = null;
    const s = H.sheet(f.n, (F.minh ? H.h3('Gửi ảnh vào thư mục này') + '<div data-anh></div><p class="vt-x" style="margin-top:8px">Ảnh chọn xong là nằm ngay trên Drive của Vùng.</p>' + (f.ngay ? '<p class="vt-x" style="margin-top:8px">App tự đưa vào thư mục con của ngày hôm nay.</p>' : '') : '') + '<div data-hinh></div>' + '<div class="cv-ft">' + moNut(f.u, 'Mở thư mục') + '</div>' + (v ? dongNut(v) : ''), () => { if (bx && bx.n()) doc(l).catch(() => {}); });
    const nap = hinhNgay(s.body.querySelector('[data-hinh]'), 'f=' + encodeURIComponent(fid), 'Đang có');
    if (F.minh) bx = anh(s.body.querySelector('[data-anh]'), 'f=' + encodeURIComponent(fid), nap);
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-cv]'); if (!b) return; if (b.dataset.cv === 'mo') H.moLink(b.dataset.u); else if (b.dataset.cv === 'dong') H.run(b, async () => { await dongV(v); s.close(); }); });
  }
  /* ---------- Báo cáo ngày Truyền thông Tết: 17:00 app tự ghi lên sheet Vùng (máy chủ bctet.js) ---------- */
  function baoCao(host, l) {
    let X = null, d = '', fid = '', luot = 0; const nay = vn(Date.now()).slice(0, 10), c = D.bct, N = [], F = (((D.L[l] || {}).F || {}).ds || []), so = s => s.trim() === '' ? '' : +s.replace(/\D/g, '');
    for (let t = Date.parse(c.a); t <= Date.parse(c.b); t += 864e5) N.push(new Date(t).toISOString().slice(0, 10));
    const dn = x => x.slice(8) + '/' + x.slice(5, 7), phi = F.find(f => /co phi/.test(fold(f.n))); d = nay < c.a ? c.a : nay > c.b ? c.b : nay; fid = (phi || F[0] || {}).id || '';
    host.innerHTML = H.h3('Báo cáo ngày') + '<div class="cv-ng">' + N.map(x => '<button type="button" class="a3-chip" data-bd="' + x + '">' + (x === nay ? 'Hôm nay ' : '') + dn(x) + '</button>').join('') + '</div><div data-bt style="margin-top:10px"></div>' + (F.length ? '<div data-bh></div>' : '');
    const bt = host.querySelector('[data-bt]'), bh = host.querySelector('[data-bh]');
    const phu = o => { const g = []; if (o.st === 'sua') g.push('Đã sửa, chờ 17:00'); else if (o.app !== undefined && o.st === 'md') g.push(d > X.nay ? 'Lấy số báo cáo lúc 17:00' : 'Đã báo cáo ' + o.app); else if (o.app !== undefined && o.app !== o.v) g.push('App đếm được ' + o.app + (o.tu ? ', sẽ tự tăng' : '')); if (o.ct) g.push('Chỉ tiêu ' + o.ct); return g.length ? '<small' + (o.ct && o.v !== '' && o.v < o.ct ? ' class="r"' : '') + '>' + e_(g.join(' · ')) + '</small>' : ''; };
    const o1 = o => '<div class="cv-r"><label for="bc_' + o.k + '">' + e_(o.ten) + phu(o) + '</label>' + (o.k === 'std' || o.k === 'ph' ? '<select class="a3-in" id="bc_' + o.k + '">' + ['Hoàn Tất', 'Chưa Hoàn Tất'].map(v => '<option' + (v === o.v ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>' : '<input class="a3-in" id="bc_' + o.k + '"' + (o.k === 'phi' ? ' data-tien' : '') + ' inputmode="numeric" autocomplete="off" value="' + e_(String(o.v).replace(/\B(?=(\d{3})+$)/g, '.')) + '">') + '</div>';
    const veB = () => {
      const trong = X.o.filter(o => o.cu === '').length;
      bt.innerHTML = (X.loi && !X.at ? '<div class="cv-b r">' + e_(X.loi) + '</div>' : '') + '<div class="cv-b">' + (X.cho ? trong ? '17:00 ngày ' + dn(d) + ' app tự ghi ' + (trong < X.o.length ? trong + ' ô còn trống' : 'các số này') + ' lên sheet.' : 'Sheet đã điền đủ.' : trong ? 'Sheet còn ' + trong + ' ô trống. Bấm Lưu để ghi.' : 'Trên sheet: ' + e_(X.tt || 'đã điền') + '.') + '</div><div class="qs-c">' + X.o.map(o1).join('') + '</div><div class="cv-ft">' + moNut(X.u, 'Mở sheet') + '<button type="button" class="a3-btn" data-bl>Lưu</button></div>';
    };
    const veH = () => {
      if (!bh) return; const q = 'f=' + encodeURIComponent(fid) + '&d=' + d;
      bh.innerHTML = H.h3('Up hình ngày ' + dn(d)) + '<div class="cv-ng cv-bc">' + F.slice().sort((a, b) => (b === phi) - (a === phi)).map(f => '<button type="button" class="a3-chip' + (f.id === fid ? ' on' : '') + '" data-bf="' + e_(f.id) + '">' + e_(f.n.replace(/^\d+\s*-\s*/, '')) + '</button>').join('') + '</div><div data-ba style="margin-top:10px"></div><p class="vt-x" style="margin-top:8px">Chọn xong là lên Drive của Vùng, thư mục ' + dn(d) + '.</p><div data-bx></div>';
      anh(bh.querySelector('[data-ba]'), q, hinhNgay(bh.querySelector('[data-bx]'), q, 'Đang có'));
    };
    const nap = async () => {
      const k = ++luot; host.querySelectorAll('[data-bd]').forEach(b => { const on = b.dataset.bd === d; b.classList.toggle('on', on); if (on) b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2; });
      bt.innerHTML = '<div class="sk" style="height:300px;border-radius:18px"></div>'; veH();
      try { const r = await H.J('/api/bct?d=' + d); if (k !== luot) return; X = r; veB(); } catch (e) { if (k === luot) bt.innerHTML = '<div class="cv-b r">' + e_(e.message) + '</div>'; }
    };
    host.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.bd) { d = b.dataset.bd; nap(); } else if (b.dataset.bf) { const x = b.parentNode.scrollLeft; fid = b.dataset.bf; veH(); bh.querySelector('.cv-ng').scrollLeft = x; }
      else if (b.dataset.bl !== undefined) H.run(b, async () => {
        const dg = d, o = X.o.map(x => { const i = bt.querySelector('#bc_' + x.k); return { k: x.k, cu: x.cu, v: i.tagName === 'SELECT' ? i.value : so(i.value), g: x.v }; }).filter(x => x.v !== x.g || (!X.cho && x.cu === '')).map(({ k, cu, v }) => ({ k, cu, v })); if (!o.length) throw new Error('Chưa sửa ô nào.');
        const r = await H.J('/api/bct', { d: dg, o }), t = r.da ? 'Đã ghi lên sheet Vùng' : 'Đã lưu, 17:00 app ghi lên sheet'; if (d === dg) { X = r; veB(); } H.toast(t);
      });
    });
    requestAnimationFrame(nap);
  }
  /* ---------- 1 link ---------- */
  function link(l) {
    const k = D.lk.find(x => x.id === l), x = D.L[l] || {}; if (!k) return; const V = D.viec.filter(v => v.l === l && v.loai === 'v'), uv = (x.T || []).some(t => t.uv);
    const bc = D.bct && D.bct.l === l, s = H.sheet(k.n, (bc ? '<div data-bc></div>' : '') + (x.err ? '<div class="cv-b r">' + e_(x.err) + '</div>' : '') + (x.F ? H.h3(e_(x.F.n)) + box(x.F.ds.map(f => hang('muc', f.id, f.n, '', f.so ? f.so + ' file' : 'Trống', f.so ? 'g' : x.F.minh ? 'y' : ''))) + (x.F.f.length ? box(x.F.f.map(f => '<button type="button" class="qs-g" data-cv="mo" data-u="' + e_(f.u) + '"><span class="qs-t"><b>' + e_(f.n) + '</b></span>' + H.ic('ngoai') + '</button>')) : '') : '') +
      (V.length ? H.h3('Việc hằng ngày') + box(V.map(viecR)) : '') + dongHtml(l, x.T || []) + (uv ? '<div class="cv-ft"><button type="button" class="a3-btn" data-cv="uv">Thêm ứng viên</button></div>' : '') +
      ((x.R || []).length ? H.h3('Cụm của mình') + '<div class="a3-chips">' + cumChon(x.R.flatMap(t => t.ds.map(c => c.cum))) + '</div>' + x.R.map(t => H.h3(e_(t.ten)) + '<div class="qs-c" style="padding:4px 16px">' + t.ds.map(c => kv('Cụm ' + c.cum + (c.nd ? ', ' + c.nd : ''), c.lan.map(dm).join(', '))).join('') + '</div>').join('') : '') +
      '<div class="cv-ft">' + moNut(k.u, x.F ? 'Mở thư mục' : 'Mở sheet') + '</div>');
    if (bc) baoCao(s.body.querySelector('[data-bc]'), l);
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-cv]'); if (!b) return; const a = b.dataset.cv, id = b.dataset.id; if (a === 'mo') H.moLink(b.dataset.u); else if (a === 'dong') dong(id); else if (a === 'viec') viec(id); else if (a === 'muc') muc(l, id); else if (a === 'uv') themUv(l); else if (a === 'cum') chonCum(b, () => { s.close(); }); });
  }
  const chonCum = (b, f) => H.run(b, async () => { D = await H.J('/api/vtb/cv/cfg', { cum: b.dataset.id }); ve(); H.toast('Đã chọn cụm ' + b.dataset.id); if (f) f(); });
  function themUv(l) {
    const o = (k, t, p, x) => '<div class="cv-o"><label for="cu_' + k + '">' + t + '</label><input class="a3-in" id="cu_' + k + '" autocomplete="off" placeholder="' + p + '" ' + (x || '') + '></div>';
    const s = H.sheet('Thêm ứng viên', '<div class="qs-c">' + o('ten', 'Họ và tên', 'Nguyễn Văn A') + o('sdt', 'Số điện thoại', '10 số', 'type="tel" inputmode="tel"') + o('u', 'Link hồ sơ (nếu có)', 'https://…', 'type="url"') + '</div><p class="vt-x" style="margin-top:8px">App ghi vào dòng trống tiếp theo trong bảng của Vùng, kèm mã siêu thị 1896. Tên quản lý, tên siêu thị bảng tự hiện.</p><div class="cv-ft"><button type="button" class="a3-btn" data-luu>Lưu lên sheet</button></div>');
    s.body.querySelector('[data-luu]').onclick = e => H.run(e.currentTarget, async () => { const v = k => s.body.querySelector('#cu_' + k).value.trim(); D = await H.J('/api/vtb/cv/uv', { l, ten: v('ten'), sdt: v('sdt'), u: v('u') }); s.close(); ve(); H.toast('Đã thêm ứng viên'); });
  }
  function suaLink() {
    let L = D.lk.map(x => Object.assign({}, x)); const s = H.sheet('Link của Vùng', ''), B = s.body.querySelector('.vt-b') || s.body;
    const lay = () => B.querySelectorAll('[data-i]').forEach(x => { L[+x.dataset.i][x.dataset.k] = x.value.trim(); });
    const draw = () => { B.innerHTML = '<div class="qs-c">' + L.map((x, i) => '<div class="cv-o"><input class="a3-in" data-i="' + i + '" data-k="n" value="' + e_(x.n) + '" placeholder="Tên" aria-label="Tên link ' + (i + 1) + '" style="margin-bottom:8px;font-weight:700"><input class="a3-in" type="url" data-i="' + i + '" data-k="u" value="' + e_(x.u) + '" placeholder="Dán link Google Sheet hoặc thư mục Drive" aria-label="Link ' + (i + 1) + '"><button type="button" class="vt-lk" data-xoa="' + i + '">Bỏ link này</button></div>').join('') + '</div><p class="vt-x">App tự tìm dòng có mã 1896 trong bảng, không cần cài gì thêm.</p><div class="cv-ft"><button type="button" class="a3-btn sec" data-them>Thêm link</button><button type="button" class="a3-btn" data-luu>Lưu</button></div>'; };
    draw(); B.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; lay(); if (b.dataset.xoa) { L.splice(+b.dataset.xoa, 1); return draw(); } if (b.dataset.them !== undefined) { L.push({ n: '', u: '' }); return draw(); }
      if (b.dataset.luu !== undefined) H.run(b, async () => { D = await H.J('/api/vtb/cv/cfg', { lk: L }); s.close(); ve(); H.toast('Đã lưu, đang đọc link'); doc().catch(er => H.toast(er.message, 'err')); });
    });
  }
  function click(b) {
    const a = b.dataset.cv, id = b.dataset.id;
    if (a === 'mo') return H.moLink(b.dataset.u); if (a === 'hinh') return APP3.viewer('Hình truyền thông', '', D.tt.h || [], +b.dataset.i); if (a === 'hinhhet') { hinhHet = true; return ve(); }
    if (a === 'viec') viec(id); else if (a === 'link') link(id); else if (a === 'sua') suaLink(); else if (a === 'cum') chonCum(b);
    else if (a === 'xong') { moXong = !moXong; ve(); } else if (a === 'khong') { moKhong = !moKhong; ve(); }
    else if (a === 'doc') H.run(b, async () => { H.toast('Đang đọc các bảng của Vùng'); await doc(); H.toast('Đã đọc xong'); });
  }
  window.CVV = { gan: (h, v) => { H = h; ve = v; css(); }, mo: async () => { moXong = moKhong = false; await tai(); ve(); if (!D.at || D.con || Date.now() - D.at > 5 * 6e4) doc().catch(() => {}); }, html, click, so: () => D ? D.viec.filter(v => v.st === 'can').length : 0 };
})();
