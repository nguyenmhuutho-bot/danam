/* Quy trình (4.127.0): tra quy trình công ty theo tình huống, tìm ngay trên máy (không dùng AI), tài liệu mới quản lý bấm gửi thì NV mới thấy.
   Máy chủ app/src/quytrinh.js (/api/qt*). Nội dung nằm trong D1, KHÔNG ghi vào đây. CSS bắt đầu bằng qt5-. Link: /#qt[=<mã tài liệu> | hoi | h<số câu hỏi>]
   Nút mở từ màn khác: data-qt-open="<mã>" hoặc "tim:<chữ>". PG không có mục này. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t), ME = () => window.ME || {};
  const dam = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'), NGAY = 864e5, vn = ms => new Date(ms + 7 * 36e5).toISOString(), ngay = ms => vn(ms).slice(0, 10);
  const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '', dmG = ms => vn(ms).slice(11, 16) + ' ngày ' + dm(ngay(ms)).slice(0, 5), short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const GOI = ['Khách mất SĐT, đổi trả', 'Xuyên kho ai giao', 'Khui seal bị trầy', 'Khi nào hàng về', 'Thẻ sinh viên', 'AirPods không lên nguồn'], NHOM = ['Chính sách', 'Bán hàng', 'Đổi trả', 'Vận hành khác'];
  const CSS = '<style data-keep id="qt5css">' +
    '.qt5-q{position:sticky;top:0;z-index:3;margin:-4px -4px 0;padding:4px;background:var(--a-bg)}.qt5-q label{display:flex;align-items:center;gap:10px;min-height:52px;padding:0 4px 0 15px;border-radius:16px;background:var(--a-card);box-shadow:0 0 0 1.5px var(--a-line)}.qt5-q label:focus-within{box-shadow:0 0 0 2px var(--a-ink)}.qt5-q .ic{width:21px;height:21px;flex:none}.qt5-q label input[type]{flex:1;min-width:0;height:50px;margin:0;padding:0;border:0;border-radius:0;outline:0;background:none;box-shadow:none;color:var(--a-ink);font-family:inherit;font-size:16px;font-weight:600;-webkit-appearance:none}.qt5-q input::-webkit-search-cancel-button{display:none}.qt5-q input::placeholder{color:var(--a-mut);opacity:1;font-weight:500}.qt5-q button{width:44px;height:44px;flex:none;display:grid;place-items:center;color:var(--a-mut)}.qt5-q [hidden]{display:none}' +
    '.qt5-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:22px 4px 10px}.qt5-h h3{margin:0;font-size:16px;font-weight:800;color:var(--a-ink)}.qt5-h span{font-size:13px;font-weight:600;color:var(--a-mut)}' +
    '.qt5-l{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);overflow:hidden}.qt5-r{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:12px 14px;text-align:left;color:var(--a-ink)}.qt5-r+.qt5-r{border-top:1px solid var(--a-line)}.qt5-r:active{background:var(--a-bsoft)}.qt5-r.t{min-height:52px}.qt5-r>span{flex:1;min-width:0}.qt5-r b{display:block;font-size:15px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}.qt5-r.t b{font-weight:600}.qt5-r small{display:block;margin-top:2px;font-size:13px;line-height:1.45;color:var(--a-mut);overflow-wrap:anywhere}.qt5-r .ic{width:18px;height:18px;flex:none;color:var(--a-mut)}' +
    '.qt5-n{flex:none;font-size:12px;font-weight:800;font-style:normal;padding:3px 8px;border-radius:8px;background:#F5C330;color:#0B1B3F;white-space:nowrap}.qt5-k{flex:none;font-size:12px;font-weight:700;font-style:normal;color:var(--a-mut);white-space:nowrap}' +
    '.qt5-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qt5-g button{min-height:64px;padding:12px 14px;border-radius:18px;background:var(--a-card);box-shadow:var(--a-sh);text-align:left;font-size:15px;font-weight:700;line-height:1.3;color:var(--a-ink)}.qt5-g small{display:block;margin-top:2px;font-size:13px;font-weight:500;color:var(--a-mut)}.qt5-g .on{background:#0B1B3F;color:#fff}.qt5-g .on small{color:#C9D2E6}' +
    '.qt5-a{display:block;width:100%;margin-bottom:10px;padding:16px;border-radius:20px;background:var(--a-card);box-shadow:var(--a-sh);text-align:left;color:var(--a-ink)}.qt5-a i{display:block;font-style:normal;font-size:14px;font-weight:600;line-height:1.4;color:var(--a-mut)}.qt5-a p{margin:6px 0 10px;font-size:16.5px;font-weight:500;line-height:1.5;overflow-wrap:anywhere}.qt5-a p b,.qt5-tl b{font-weight:800}.qt5-a small{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px;border-top:1px solid var(--a-line);font-size:13px;font-weight:600;color:var(--a-mut)}.qt5-a small .ic{width:16px;height:16px;flex:none}' +
    '.qt5-a.top,.qt5-d{background:#0B1B3F;color:#fff}.qt5-a.top i,.qt5-a.top small{color:#C9D2E6}.qt5-a.top small{border-color:rgba(255,255,255,.16)}.qt5-a.top p b{color:#F5C330}' +
    '.qt5-d{margin-bottom:10px;padding:16px;border-radius:20px}.qt5-d b{display:block;font-size:16px;line-height:1.35}.qt5-d p{margin:4px 0 12px;font-size:14px;line-height:1.45;color:#C9D2E6}.qt5-d div{display:flex;gap:10px}.qt5-d button{flex:1;min-height:46px;border-radius:14px;font-weight:800;text-align:center;background:rgba(255,255,255,.14);color:#fff}.qt5-d .c{background:#F5C330;color:#0B1B3F}' +
    'html[data-theme=dark] .qt5-a.top,html[data-theme=dark] .qt5-d,html[data-theme=dark] .qt5-g .on,html[data-theme=dark] .qt5-o li:before{background:#1B2233}' +
    '.qt5-l mark{background:rgba(245,195,48,.45);color:inherit;border-radius:4px}html[data-theme=dark] .qt5-l mark{background:rgba(245,195,48,.35)}.qt5-0{padding:26px 16px;text-align:center;font-size:14.5px;line-height:1.5;color:var(--a-mut)}.qt5-0 b{display:block;margin-bottom:2px;font-size:16px;color:var(--a-ink);overflow-wrap:anywhere}.qt5-0 .a3-btn{margin-top:16px}' +
    '.qt5-t{margin:2px 4px 12px;font-size:23px;line-height:1.25;font-weight:800;letter-spacing:-.015em;color:var(--a-ink);text-wrap:balance;overflow-wrap:anywhere}.qt5-m{margin:0 4px;font-size:14px;line-height:1.5;color:var(--a-mut)}.qt5-m b{color:var(--a-ink)}' +
    '.qt5-o{list-style:none;margin:0;padding:4px 16px;counter-reset:s}.qt5-o li{counter-increment:s;display:flex;gap:13px;padding:12px 0;font-size:15.5px;line-height:1.5;color:var(--a-ink)}.qt5-o li+li{border-top:1px solid var(--a-line)}.qt5-o li:before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;background:#0B1B3F;color:#F5C330;display:grid;place-items:center;font-size:13px;font-weight:800}.qt5-o span{min-width:0;overflow-wrap:anywhere}' +
    '.qt5-y{margin-top:12px;padding:13px 16px;border-radius:18px;background:#FFF4DC;color:#3A2A05;font-size:15px;line-height:1.5}html[data-theme=dark] .qt5-y{background:#2C2210;color:#F6E7C4}.qt5-y p{margin:0}.qt5-y p+p{margin-top:8px}' +
    '.qt5-l details+details{border-top:1px solid var(--a-line)}.qt5-l summary{padding:14px 16px;font-size:15px;font-weight:700;line-height:1.4;cursor:pointer;color:var(--a-ink)}.qt5-tl{padding:0 16px 14px;font-size:15px;line-height:1.5;color:var(--a-ink);overflow-wrap:anywhere}.qt5-tl small{display:block;margin-top:4px;font-size:13px;color:var(--a-mut)}' +
    '.qt5-f{position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));z-index:2;display:flex;gap:10px;margin:18px 0 calc(-30px - env(safe-area-inset-bottom));padding:22px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 26%)}.qt5-f .a3-btn{flex:1;margin:0}.qt5-mo{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin-top:10px;padding:0 14px;border-radius:14px;background:var(--a-card);box-shadow:var(--a-sh);font-size:14px;font-weight:700;color:var(--a-ink)}.qt5-mo .ic{width:18px;height:18px;flex:none}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('qt5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const H3 = (t, r) => '<div class="qt5-h"><h3>' + esc(t) + '</h3>' + (r ? '<span>' + esc(r) + '</span>' : '') + '</div>';
  const fresh = () => { if (window.B4 && B4.load) B4.load(); };

  /* ================= Tìm: không dấu, hiểu cách gọi của NV, tìm cả chữ trong tài liệu ================= */
  const f1 = c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const gon = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const fold = s => String(s).normalize('NFC').split('').map(c => { const x = f1(c); return x.length === 1 ? x : c; }).join('');   // giữ số ký tự để tô đúng chỗ
  const DN = [['boc seal', 'khui seal'], ['mo hop', 'khui seal'], ['boc hop', 'khui seal'], ['khui hop', 'khui seal'], ['phieu mua hang', 'pmh'], ['hoc sinh', 'hssv'], ['sinh vien', 'hssv'], ['giao vien', 'hssv'], ['airpod', 'tai nghe'], ['airpods', 'tai nghe'], ['tra hang', 'doi tra'], ['so dien thoai', 'sdt'], ['mat so', 'mat sdt'], ['mat sim', 'mat sdt'], ['ma xac nhan', 'otp'], ['chuan doan', 'chan doan'], ['can cuoc', 'cccd'], ['mo hinh', 'mockup'], ['hoan tien', 'bao gia'], ['kich hoat', 'active'], ['tray xuoc', 'tray'], ['serial', 'imei'], ['seri', 'imei']];
  const BO = new Set('khach co duoc khong thi la lam sao gi cho cua va o ai nao ma nhu the khi bi roi voi minh em anh a de can phai hoi bao nhieu'.split(' '));
  const norm = s => { s = ' ' + gon(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' '; DN.forEach(([a, b]) => { s = s.split(' ' + a + ' ').join(' ' + b + ' '); }); return s; };
  let VOC = new Set(), KHO = [], HOI = [];
  const tu = q => { const w = [...new Set(norm(q).trim().split(' ').filter(Boolean))], k = w.filter(x => !BO.has(x) && (x.length > 1 || /\d/.test(x))), z = k.length ? k : w; return z.map((x, i) => i < z.length - 1 || VOC.has(x) ? x + ' ' : x); };
  const co = (s, w) => s.includes(' ' + w);
  function lap() {   // gộp danh sách + chữ thành kho tìm
    const M = new Map(((C && C.ds) || []).map(x => [x.id, x]));
    KHO = D.ds.map(d => {
      const x = M.get(d.id) || {}, t = x.ct || null, k = Object.assign({}, d, { t, P: (x.chu || []).map(p => [p[0], norm(p[1]), p[1]]), T: norm(d.ten), K: norm(d.id + ' ' + (x.tk || '') + ' ' + d.nhom + ' ' + d.tep) });
      k.S = t ? norm([t.a].concat(t.b || [], t.l || [], (t.q || []).map(q => q[0] + ' ' + q[1])).join(' ')) : ' ';
      k.Q = t ? (t.q || []).map(q => ({ d: k, q: q[0], a: q[1], p: q[2], N: norm(q[0]), A: norm(q[1] + ' ' + d.ten + ' ' + (x.tk || '')) })) : []; return k;
    });
    HOI = D.hoi.filter(h => h.tl).map(h => ({ h, d: KHO.find(d => d.id === h.doc), q: h.q, a: h.tl, N: norm(h.q), A: norm(h.tl) }));
    VOC = new Set(); KHO.forEach(d => [d.T, d.K, d.S].concat(d.P.map(p => p[1])).forEach(s => s.split(' ').forEach(y => y && VOC.add(y)))); HOI.forEach(x => (x.N + x.A).split(' ').forEach(y => y && VOC.add(y)));
  }
  function tim(q) {
    const w = tu(q), n = w.length, can = n <= 2 ? n : Math.ceil(n * .67); if (!n) return { w, a: [], b: [] };
    const b = KHO.map(d => {
      let h = 0, s = 0, tr = null, mx = 0; w.forEach(k => { if (co(d.T, k)) { h++; s += 5; } else if (co(d.K, k)) { h++; s += 3; } else if (co(d.S, k)) { h++; s += 2; } else if (d.P.some(p => co(p[1], k))) { h++; s += 1; } });
      if (h >= can) d.P.forEach(p => { const c = w.filter(k => co(p[1], k)).length; if (c > mx) { mx = c; tr = p; } }); return { d, h, s, tr: mx >= can ? tr : null };
    }).filter(o => o.h >= can).sort((p, r) => r.s - p.s || r.h - p.h).filter((o, i, z) => o.s >= z[0].s * .45).slice(0, 6);
    // câu trả lời: khớp đủ chữ, hoặc thuộc quy trình khớp nhất; gõ trúng cụm từ trong câu hỏi thì lên trước
    const raw = norm(q).trim().split(' '), cap = raw.slice(1).map((x, i) => ' ' + raw[i] + ' ' + x + ' '), dau = b.length ? b[0].d : null;
    const a = HOI.concat(...KHO.map(d => d.Q)).map(x => { let h = 0, s = 0; w.forEach(k => { if (co(x.N, k)) { h++; s += 3; } else if (co(x.A, k)) { h++; s += 1; } }); return { x, h, s, t: s + (x.d && x.d === dau ? n : 0) + 2 * cap.filter(c => x.N.includes(c)).length }; }).filter(o => o.h >= can && o.s > n && (o.h === n || o.x.d === dau)).sort((p, r) => r.h - p.h || r.t - p.t).slice(0, 3).map(o => o.x);
    return { w, a, b };
  }
  const khop = (F, k) => { const n = k.trim(), re = new RegExp('(^|[^a-z0-9])' + n + (k === n ? '' : '(?![a-z0-9])'), 'g'), R = []; let m; while ((m = re.exec(F))) { R.push([m.index + m[1].length, m.index + m[1].length + n.length]); re.lastIndex = m.index + m[1].length + n.length; } return R; };
  const to = (s, w) => { const F = fold(s), R = [].concat(...w.map(k => khop(F, k))).sort((a, b) => a[0] - b[0]); let o = '', i = 0; R.forEach(([a, b]) => { if (a < i) return; o += esc(s.slice(i, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; i = b; }); return o + esc(s.slice(i)); };
  const doan = (s, w) => {   // đoạn chữ có nhiều từ đang tìm nhất
    s = s.normalize('NFC'); const F = fold(s), V = [].concat(...w.map((k, j) => khop(F, k).map(r => [r[0], j]))).sort((a, b) => a[0] - b[0]); let i = 0, mx = 0;
    V.forEach(([p]) => { const c = new Set(V.filter(v => v[0] >= p && v[0] < p + 85).map(v => v[1])).size; if (c > mx) { mx = c; i = p; } }); let a = Math.max(0, i - 22); if (a) a = s.indexOf(' ', a) + 1; return (a ? '…' : '') + to(s.slice(a, a + 115), w) + '…';
  };

  /* ================= Dữ liệu: danh sách lưu ở máy để mở là thấy ngay, chữ trong tài liệu chỉ tải lại khi có gì đổi ================= */
  let D = null, C = null, CV = '', MAIN = null, dangC = null;
  const LK = () => 'qt5:' + (ME().name || '@'), nho = () => { try { localStorage.setItem(LK(), JSON.stringify(D)); } catch (e) {} };
  const layCu = () => { try { return JSON.parse(localStorage.getItem(LK())); } catch (e) { return null; } };
  async function taiChu() {
    const v = D.v + '-' + (ME().name || '@'); if (CV === v) return; if (dangC) return dangC;
    return dangC = (async () => {
      const u = '/qt-chu-' + encodeURIComponent(v), kho = await (window.caches && !(window.HD5 && HD5._t.M.on) ? caches.open('doc-chu-qt').catch(() => null) : null), cu = kho && await kho.match(u).catch(() => null);
      if (cu) C = await cu.json(); else { C = await J('/api/qt/chu'); if (kho) { try { for (const k of await kho.keys()) await kho.delete(k); await kho.put(u, new Response(JSON.stringify(C))); } catch (e) {} } }
      CV = v; lap();
    })().finally(() => { dangC = null; });
  }
  let LUC = 0;   // vừa tải trong 2 phút thì mở lại không hỏi máy chủ nữa
  async function load() { D = await J('/api/qt'); LUC = Date.now(); nho(); lap(); veLai(); await taiChu(); veLai(); }
  const veLai = () => { if (MAIN && MAIN.ve) MAIN.ve(); };
  const san = () => CV === (D && D.v + '-' + (ME().name || '@'));

  /* ================= Màn chính ================= */
  const moi = d => d.gui ? Date.now() - d.gui < 14 * NGAY : d.ngay >= ngay(Date.now() - 10 * NGAY);
  const thieu = d => !d.co || d.cu;   // chưa có tóm tắt của bản mới nhất thì chưa gửi NV được, vì NV không mở được bản gốc
  const choXem = () => D.ql ? D.ds.filter(d => d.st === 'cho' || d.doi || d.mat === 1) : [];
  const dong = (d, sm) => '<button type="button" class="qt5-r" data-m="' + esc(d.id) + '"><span><b>' + esc(d.ten) + '</b><small>' + (sm || (d.trang ? d.trang + ' trang, ' : '') + 'cập nhật ' + dm(d.ngay)) + '</small></span>' + (d.st === 'cho' ? '<em class="qt5-k">Chưa gửi NV</em>' : d.ql ? '<em class="qt5-k">Chỉ quản lý</em>' : moi(d) ? '<em class="qt5-n">Mới</em>' : '') + ic('chev') + '</button>';
  const the = (x, t) => '<button type="button" class="qt5-a' + (t ? ' top' : '') + '" ' + (x.h ? 'data-tl="' + x.h.id + '"' : 'data-m="' + esc(x.d.id) + '"') + '><i>' + esc(x.q) + '</i><p>' + dam(x.a) + '</p><small>' + (x.h ? 'Quản lý trả lời ngày ' + dm(ngay(x.h.tl_at)) : esc(x.d.ten) + (x.p ? ', trang ' + x.p : '')) + ic('chev') + '</small></button>';
  const L = h => '<div class="qt5-l">' + h + '</div>';
  function khungHtml() {
    return '<div class="qt5-q"><label>' + ic('tim') + '<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="100" aria-label="Tìm quy trình" placeholder="Gõ tình huống cần hỏi"><button type="button" data-x="xoa" aria-label="Xoá chữ" hidden>' + ic('x') + '</button></label></div><div class="qt5-v" aria-live="polite"><div class="sk" style="height:220px;margin-top:22px"></div></div>';
  }
  function kqHtml(q) {
    if (!san()) return '<div class="sk" style="height:130px;margin-top:22px"></div><div class="sk" style="height:180px;margin-top:12px"></div>';
    const { w, a, b } = tim(q), cu = D.hoi.find(h => !h.tl && norm(h.q) === norm(q));
    const hoi = cu ? '<p class="qt5-m" style="margin-top:16px;text-align:center">Đã gửi câu này cho quản lý, đang chờ trả lời.</p>' : D.ql ? '' : '<button type="button" class="a3-btn sec" data-x="hoi" style="margin-top:16px">' + (a.length || b.length ? 'Chưa đúng ý? Hỏi quản lý' : 'Hỏi quản lý câu này') + '</button>';
    return (a.length ? H3('Trả lời ngay') + a.map((x, i) => the(x, !i)).join('') : '') +
      (b.length ? H3('Quy trình liên quan', b.length + ' mục') + L(b.map(o => dong(o.d, o.tr ? 'Trang ' + o.tr[0] + ': ' + doan(o.tr[2], w) : '')).join('')) : '') +
      (a.length || b.length ? hoi : '<div class="qt5-0"><b>Chưa tìm thấy "' + esc(q) + '"</b>Thử từ ngắn hơn, ví dụ "otp" hoặc "kiểm kê".' + hoi + '</div>');
  }
  function mainHtml(nh) {
    const ql = D.ql, cho = choXem(), ch = ql ? D.hoi.filter(h => !h.tl) : [], can = ql ? [] : D.ds.filter(d => d.gui && !d.nam && Date.now() - d.gui < 30 * NGAY), M = D.ds.filter(d => moi(d) && d.st !== 'cho' && can.indexOf(d) < 0).sort((a, b) => b.gui - a.gui || (b.ngay > a.ngay ? 1 : -1)).slice(0, 6), S = D.st || {};
    const duyet = d => '<div class="qt5-d"><b>' + esc(d.ten) + '</b><p>' + (d.mat === 1 ? 'Không còn trên link công ty.' : d.st === 'cho' ? 'Mới có trên link công ty, bản ngày ' + dm(d.ngay) + '.' : 'Bản gốc vừa sửa ngày ' + dm(d.ngay) + '. NV đang xem bản trước.') + (d.mat !== 1 && thieu(d) ? ' Nhờ Claude viết tóm tắt rồi mới gửi NV được.' : '') + '</p><div>' +
      (d.mat === 1 ? '<button type="button" data-x="giu" data-id="' + esc(d.id) + '">Giữ lại</button><button type="button" class="c" data-x="go" data-id="' + esc(d.id) + '">Gỡ khỏi app</button>' : '<button type="button" data-m="' + esc(d.id) + '">Xem trước</button>' + (thieu(d) ? '' : '<button type="button" class="c" data-x="gui" data-id="' + esc(d.id) + '">Gửi cho NV</button>')) + '</div></div>';
    return (!nh ? (cho.length ? H3('Chờ duyệt', cho.length > 1 ? cho.length + ' mục' : '') + cho.map(duyet).join('') : '') +
        (ch.length ? H3('NV hỏi, chờ trả lời') + L(ch.map(h => '<button type="button" class="qt5-r" data-tl="' + h.id + '"><span><b>' + esc(h.q) + '</b><small>' + esc(short(h.nv) || 'Quản lý') + ', ' + dmG(h.at) + '</small></span>' + ic('chev') + '</button>').join('')) : '') +
        (can.length ? H3('Cần đọc', can.length + ' quy trình') + L(can.map(d => dong(d, 'Đọc xong bấm Đã nắm')).join('')) : '') +
        H3('Hay hỏi') + L((san() ? GOI.filter(g => tim(g).a.length) : GOI).map(g => '<button type="button" class="qt5-r t" data-q="' + esc(g) + '"><span><b>' + esc(g) + '</b></span>' + ic('chev') + '</button>').join('')) +
        (M.length ? H3('Mới cập nhật') + L(M.map(d => dong(d, ql && d.gui ? 'NV đã nắm ' + d.nam + '/' + D.nv : '')).join('')) : '') : '') +
      H3('Xem theo nhóm') + '<div class="qt5-g">' + NHOM.map(g => '<button type="button" data-n="' + g + '" class="' + (nh === g ? 'on' : '') + '">' + g + '<small>' + D.ds.filter(d => d.nhom === g).length + ' quy trình</small></button>').join('') + '</div>' +
      (nh ? H3(nh) + L(D.ds.filter(d => d.nhom === nh).sort((a, b) => b.ngay > a.ngay ? 1 : -1).map(d => dong(d)).join('') || '<div class="qt5-0">Chưa có quy trình nào.</div>') : '') +
      (ql ? '<p class="qt5-m" style="margin-top:22px">' + (S.dang ? 'Đang đọc link công ty…' : S.loi ? '<b>Lần đọc link gần nhất bị lỗi.</b> ' + esc(S.loi) : S.ok ? 'Đọc link công ty lúc ' + dmG(S.ok) + '.' : 'Chưa đọc link công ty lần nào.') + ' App tự đọc mỗi thứ 2, khi máy ở siêu thị mở Chrome.</p><button type="button" class="qt5-mo" data-x="doc">' + ic('clock') + 'Đọc lại link ngay</button>' : '');
  }
  async function open(id) {
    css(); id = id === '1' || id === 'hoi' ? '' : String(id || ''); const q0 = id.indexOf('tim:') === 0 ? id.slice(4) : ''; if (q0) id = '';
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { load().catch(e => toast(e.message, 'err')); if (q0) MAIN.go(q0); return id && mo(id); }
    let CHU = q0, NH = '', hen = 0;
    const s = A().sheet({ title: 'Quy trình', html: khungHtml(), onClose: () => { if (MAIN === s) MAIN = null; fresh(); } }), inp = s.body.querySelector('input'), v = s.body.querySelector('.qt5-v'), xo = s.body.querySelector('[data-x=xoa]'); MAIN = s;
    s.ve = () => { if (!D) return; xo.hidden = !inp.value; const h = CHU.trim() ? kqHtml(CHU) : mainHtml(NH); if (v._h !== h) { v._h = h; v.innerHTML = h; } };
    s.go = q => { CHU = inp.value = q; s.ve(); s.body.scrollTop = 0; }; inp.value = CHU;
    inp.addEventListener('input', () => { CHU = inp.value; xo.hidden = !CHU; clearTimeout(hen); hen = setTimeout(s.ve, 60); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.x === 'xoa') { s.go(''); return inp.focus({ preventScroll: true }); }
      if (d.q) return s.go(d.q);
      if (d.n) { NH = NH === d.n ? '' : d.n; const y = b.getBoundingClientRect().top; s.ve(); const m = [...v.querySelectorAll('[data-n]')].find(x => x.dataset.n === d.n); if (m) s.body.scrollTop += m.getBoundingClientRect().top - (NH ? Math.min(y, s.body.getBoundingClientRect().top + 110) : y); return; }
      if (d.m) { inp.blur(); return ctSheet(d.m); }
      if (d.tl) { inp.blur(); return tlSheet(+d.tl); }
      if (d.x === 'hoi') return Q().run(b, async () => { await J('/api/qt/hoi', { q: CHU }); toast('Đã gửi cho quản lý, có trả lời app báo bạn'); await load(); });
      if (d.x === 'doc') return Q().run(b, async () => { const r = await J('/api/qt/act', { a: 'doc' }); toast(r.may ? 'Trong vài phút nữa có kết quả' : 'Chưa máy nào ở siêu thị sẵn sàng, mở Chrome có tiện ích 58250 rồi app tự đọc'); setTimeout(() => { if (MAIN === s) load().catch(() => {}); }, 60000); });
      if (d.x) return viec(b, d.x, d.id);
    });
    const cu = !D && layCu(); if (cu) { D = cu; lap(); } s.ve(); s.ve && D && taiChu().then(s.ve).catch(() => {});
    if (id && D) mo(id);
    try { if (!D || Date.now() - LUC > 12e4 || !san() || id) await load(); if (id && !cu && !document.querySelector('.sh.on .qt5-t')) mo(id); } catch (e) { if (!D) v.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; else toast(e.message, 'err'); }
  }
  const mo = id => { const m = /^h(\d+)$/.exec(id); if (m) return D.hoi.some(h => h.id === +m[1]) && tlSheet(+m[1]); if (D.ds.some(d => d.id === id)) ctSheet(id); };
  /** Quản lý: gui · rieng · go · giu */
  function viec(b, a, id, xong) {
    return Q().run(b, async () => { const r = await J('/api/qt/act', { a, id }); toast(a === 'gui' ? 'Đã gửi cho ' + r.n + ' NV' : a === 'rieng' ? 'Chỉ quản lý xem được' : a === 'go' ? 'Đã gỡ khỏi app' : 'Đã giữ lại'); if (xong) xong(); await load(); });
  }

  /* ================= 1 quy trình ================= */
  function ctSheet(id) {
    const s = A().sheet({ title: 'Quy trình', html: '<div class="sk" style="height:240px"></div>' }), day = () => KHO.find(d => d.id === id);
    const ve = () => {
      const d = day(), t = d && d.t; if (!d) { s.body.innerHTML = '<div class="qt5-0">Quy trình này đã được gỡ khỏi app.</div>'; return; }
      const H = HOI.filter(x => x.d === d), nut = D.ql ? (d.st === 'cho' || d.doi) && !thieu(d) ? '<button type="button" class="a3-btn" data-x="gui">Gửi cho NV</button>' : '' : d.gui ? '<button type="button" class="a3-btn' + (d.nam ? ' sec' : '') + '" data-x="nam"' + (d.nam ? ' disabled' : '') + '>' + (d.nam ? ic('check') : '') + 'Đã nắm</button>' : '';
      s.body.innerHTML = '<h1 class="qt5-t">' + esc(d.ten) + '</h1>' + (t ? '<p class="qt5-m"><b>' + esc(t.h) + '</b><br>' + esc(t.a) + '</p>' : '<p class="qt5-m">' + (d.trang ? d.trang + ' trang, ' : '') + 'cập nhật ' + dm(d.ngay) + '</p>') +
        (d.cu ? '<div class="qt5-y"><p>' + (t ? 'Bản gốc vừa sửa ngày ' + dm(d.ngay) + '. Tóm tắt dưới đây theo bản trước' + (D.ql ? ', xem bản gốc cho chắc.' : ', hỏi quản lý cho chắc.') : 'Bản gốc vừa sửa ngày ' + dm(d.ngay) + '.') + '</p></div>' : '') +
        (D.ql && d.gui ? '<div class="qt5-y" style="background:var(--a-bsoft);color:var(--a-ink)"><p><b>NV đã nắm ' + d.nam + '/' + D.nv + '</b>' + (d.chua.length ? '. Chưa nắm: ' + esc(d.chua.map(short).join(', ')) : '') + '</p></div>' : '') +
        (t ? (t.b && t.b.length ? H3('Cách làm') + L('<ol class="qt5-o">' + t.b.map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ol>') : '') + (t.l && t.l.length ? H3('Cần nhớ') + '<div class="qt5-y" style="margin:0">' + t.l.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>' : '')
          : san() ? '<div class="qt5-0"><b>Chưa có tóm tắt</b>' + (D.ql ? 'Bấm Xem bản gốc để đọc. Nhờ Claude viết tóm tắt thì mới gửi NV được, app đã lấy sẵn tệp.' : 'Cần gì thì hỏi quản lý.') + '</div>' : '<div class="sk" style="height:180px;margin-top:22px"></div>') +
        ((t && t.q && t.q.length) || H.length ? H3('Câu hay hỏi') + L(((t && t.q) || []).map(x => '<details><summary>' + esc(x[0]) + '</summary><div class="qt5-tl">' + dam(x[1]) + (x[2] ? '<small>Trang ' + x[2] + '</small>' : '') + '</div></details>').join('') + H.map(x => '<details><summary>' + esc(x.q) + '</summary><div class="qt5-tl">' + dam(x.a) + '<small>Quản lý trả lời</small></div></details>').join('')) : '') +
        (d.sc ? '<p class="qt5-m" style="margin-top:14px">Bản gốc là bản scan, chữ do máy đọc nên đoạn trích khi tìm có thể sai chính tả.</p>' : '') +
        (D.ql && !d.ql && (d.st === 'cho' || d.doi) ? '<p style="margin:16px 0 0;text-align:center"><button type="button" class="qs-lk" data-x="rieng">Chỉ để quản lý xem</button></p>' : '') +
        (D.ql || nut ? '<div class="qt5-f">' + (D.ql ? '<button type="button" class="a3-btn sec" data-x="goc">Xem bản gốc</button>' : '') + nut + '</div>' : '');
    };
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x, d = day(); if (!d) return;
      if (a === 'goc') return gocSheet(d);
      if (a === 'nam') return Q().run(b, async () => { await J('/api/qt/nam', { id }); const x = D.ds.find(x => x.id === id); if (x) x.nam = 1; nho(); lap(); veLai(); ve(); fresh(); if (window.UXFX) UXFX.ok('Đã nắm'); else toast('Đã nắm'); });
      viec(b, a, id, () => s.close());
    });
    ve(); if (!san()) taiChu().then(ve).catch(e => toast(e.message, 'err'));
  }
  /** Link công ty có mật khẩu: bấm 1 cái vừa chép mật khẩu vừa mở link, kèm tên tệp để tìm */
  function gocSheet(d) {
    const k = D.link; if (!k) return toast('Quản lý chưa gắn link quy trình.', 'err');
    const u = k.url + (d.thu ? '?path=' + encodeURIComponent('/' + d.thu) + '&dir=' + encodeURIComponent('/' + d.thu) : '');
    const s = A().sheet({ title: 'Xem bản gốc', full: false, html: '<ol class="qt5-o" style="padding:0 4px"><li><span>Bấm nút dưới, app chép sẵn mật khẩu rồi mở link công ty.</span></li><li><span>Link hỏi mật khẩu thì dán vào.</span></li><li><span>Mở tệp <b>' + esc(d.tep) + '</b>' + (d.thu ? ' trong thư mục ' + esc(d.thu.split('/').pop()) : '') + '.</span></li></ol><a class="a3-btn" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" style="margin-top:16px;text-decoration:none">' + (k.mk ? 'Chép mật khẩu và mở link' : 'Mở link') + '</a>' });
    s.body.querySelector('a').addEventListener('click', () => { if (k.mk && navigator.clipboard) navigator.clipboard.writeText(k.mk).then(() => toast('Đã chép mật khẩu'), () => toast('Chưa chép được, mật khẩu: ' + k.mk)); });
  }

  /* ================= Câu hỏi gửi quản lý ================= */
  function tlSheet(id) {
    const h = D.hoi.find(x => x.id === id); if (!h) return; const dc = h.doc && KHO.find(d => d.id === h.doc);
    if (!D.ql) { const s = A().sheet({ title: 'Quản lý trả lời', full: false, html: '<h1 class="qt5-t" style="font-size:18px">' + esc(h.q) + '</h1><p class="qt5-tl" style="margin:0;padding:0 4px;font-size:16px">' + (h.tl ? dam(h.tl) : 'Đang chờ quản lý trả lời.') + '</p>' + (dc ? '<button type="button" class="qt5-mo" data-m>' + ic('sach') + esc(dc.ten) + '</button>' : '') }); const b = s.body.querySelector('[data-m]'); if (b) b.onclick = () => ctSheet(dc.id); return; }
    const s = A().sheet({ title: h.tl ? 'Sửa câu trả lời' : 'Trả lời câu hỏi', full: false, html: (h.nv ? '<p class="qs-sm">' + esc(short(h.nv)) + ' hỏi lúc ' + dmG(h.at) + '. Trả lời xong, ai gõ tìm câu này cũng thấy.</p>' : '') + '<label class="a3-lb" for="qtQ">Câu hỏi</label><input class="a3-in" id="qtQ" maxlength="200" value="' + esc(h.q) + '"><label class="a3-lb" for="qtT">Trả lời</label><textarea class="a3-ta" id="qtT" maxlength="1000" style="min-height:120px" placeholder="Ghi ngắn, đúng việc cần làm">' + esc(h.tl) + '</textarea><label class="a3-lb" for="qtD">Thuộc quy trình</label><select class="a3-in" id="qtD"><option value="">Không gắn</option>' + D.ds.map(d => '<option value="' + esc(d.id) + '"' + (d.id === h.doc ? ' selected' : '') + '>' + esc(d.ten) + '</option>').join('') + '</select><button type="button" class="a3-btn" data-x="luu" style="margin-top:16px">' + (h.tl ? 'Lưu' : 'Trả lời') + '</button><p style="text-align:center;margin:10px 0 0"><button type="button" class="qs-lk" data-x="xoa">Xoá câu hỏi này</button></p>' });
    const q = x => s.body.querySelector(x).value;
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) Q().run(b, async () => { const xoa = b.dataset.x === 'xoa'; await J('/api/qt/tl', xoa ? { id, xoa: 1 } : { id, q: q('#qtQ'), tl: q('#qtT'), doc: q('#qtD') }); toast(xoa ? 'Đã xoá' : 'Đã trả lời'); s.close(); await load(); fresh(); }); });
  }

  /** Nút dẫn sang quy trình đặt trong màn khác (PG không có) */
  const nut = (k, chu) => ME().pg ? '' : '<p style="margin:14px 0 0;text-align:center"><button type="button" class="qt5-mo" data-qt-open="' + esc(k) + '">' + ic('sach') + esc(chu) + '</button></p>';
  document.addEventListener('click', e => { const b = e.target.closest('[data-qt-open]'); if (b) { e.stopPropagation(); open(b.dataset.qtOpen); } });
  window.QT5 = { open, nut: (k, c) => { css(); return nut(k, c); }, _tim: q => tim(q) };
})();
