/* Nhà mới, gói combo (4.132.0): NV báo từng nhà đang xây; quản lý chia chỉ tiêu, duyệt, xem tiến độ. Duyệt xong app ghi lên file của Vùng.
   Máy chủ app/src/nhamoi.js (/api/nm*). Dùng lại CSS qs- + ô ảnh của quyst.js (window.QST); CSS riêng bắt đầu bằng nm5-. Link: /#nhamoi[=<mã>|cho] */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, ''), dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '', dot = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
  const trieu = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + 'tr' : v ? dot(v) + 'đ' : '0', pt = (a, b) => b ? Math.round(a * 100 / b) + '%' : '0%';
  const CHOT = 'Đã chốt combo', HEN = 'Hẹn ngày chốt', DANG = ['Đang tư vấn', HEN];
  const CSS = '<style data-keep id="nm5css">' +
    '.nm5-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;text-align:center}.nm5-4.b2{grid-template-columns:repeat(2,minmax(0,1fr))}.nm5-4 b{display:block;font:800 30px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;white-space:nowrap}.nm5-4 b i{font-style:normal;font-size:18px;opacity:.8}.nm5-4 span{font-size:12.5px;font-weight:600;opacity:.88}.nm5-4 .y b{color:#F5C330}' +
    '.nm5-l{gap:6px}.nm5-l .a3-chip{padding:0 12px;min-height:44px;white-space:nowrap}' +
    '.nm5-s{margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.16);font-size:13.5px;font-weight:600;line-height:1.5}' +
    '.nm5-r{display:block;width:100%;padding:12px 14px;text-align:left;color:var(--a-ink)}.nm5-r+.nm5-r{border-top:1px solid var(--a-line)}.nm5-r:active{background:var(--a-bsoft)}.nm5-r b{display:block;font-size:15px;line-height:1.4;overflow-wrap:anywhere}.nm5-r small{display:block;margin-top:2px;font-size:13px;line-height:1.4;color:var(--a-mut)}.nm5-p{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.nm5-p .qs-p{white-space:normal}' +
    '.nm5-n{margin:0 0 12px;padding:12px 14px;border-radius:16px;background:var(--a-bsoft);color:var(--a-ink);font-size:14px;line-height:1.5}.nm5-n.r{background:var(--a-rsoft);color:var(--a-red)}' +
    '.nm5-t{width:100%;border-collapse:collapse;font-size:14px;color:var(--a-ink)}.nm5-t th{padding:12px 4px 8px;font-size:12.5px;font-weight:700;color:var(--a-mut);text-align:right}.nm5-t td{padding:11px 4px;border-top:1px solid var(--a-line);text-align:right;font-weight:700;white-space:nowrap}.nm5-t th:first-child,.nm5-t td:first-child{text-align:left;padding-left:14px;white-space:normal}.nm5-t th:last-child,.nm5-t td:last-child{padding-right:14px}.nm5-t .k{color:var(--a-red)}.nm5-t .g{color:var(--a-green)}.nm5-t .m{color:var(--a-mut);font-weight:600}.nm5-t tfoot td{font-weight:800;background:var(--a-bg)}.nm5-t tbody tr{cursor:pointer}' +
    '.nm5-c{padding:12px 14px}.nm5-c+.nm5-c{border-top:1px solid var(--a-line)}.nm5-c>div{display:flex;align-items:center;gap:10px}.nm5-c b{flex:1;min-width:0;font-size:15px;color:var(--a-ink)}.nm5-c .a3-in{margin:0}.nm5-c input[data-ct]{width:76px;flex:none;text-align:center;font-weight:800}.nm5-c input[data-ku]{margin-top:8px;font-size:16px}' +
    '.nm5-im{display:block;width:100%;border-radius:16px;overflow:hidden;background:var(--a-line);min-height:120px}.nm5-im img{display:block;width:100%}.nm5-a{display:flex;gap:10px;margin:14px 0 0}.nm5-a .a3-btn{flex:1}.nm5-ph{width:100%;min-height:120px;border-radius:16px;background:var(--a-card);box-shadow:inset 0 0 0 1.5px var(--a-line);color:var(--a-ink);font-weight:700;display:grid;place-items:center;align-content:center;gap:6px;overflow:hidden}.nm5-ph img{width:100%;display:block}.nm5-ph small{font-size:13px;font-weight:600;color:var(--a-mut)}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('nm5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; }, fresh = () => { if (window.B4 && B4.load) B4.load(); };
  const box = l => '<div class="qs-c">' + l.join('') + '</div>', H3 = (t, r) => '<div class="qs-h"><h3>' + t + '</h3>' + (r || '') + '</div>';
  const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); } catch (e) { prompt('Chép nội dung này', t); } };

  /* ================= dữ liệu ================= */
  let MAIN = null, D = null, loc = 'dot', seg = 'td';   // loc: dot | yyyy-mm-dd (ngày đi)
  const load = async () => { D = await J('/api/nm'); }, VANG = { khong: 'Không có ai', tho: 'Chỉ gặp thợ', hen: 'Chủ hẹn lại' }, chua = v => v.st === 'thay' || v.st === 'het', lanDi = v => { try { return JSON.parse(v.di || '[]'); } catch (e) { return []; } }, tinhDuoc = v => v.st !== 'tra' && !chua(v) && v.dm !== 'Sai', moi = v => DANG.indexOf(v.kq) >= 0, toiHen = v => moi(v) && v.hen && v.hen <= D.nay && v.st !== 'tra';
  const thay = v => { const i = D.ds.findIndex(x => x.id === v.id); if (i < 0) D.ds.unshift(v); else D.ds[i] = v; }, reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  const qua = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), pha = () => D.nay < D.c.a ? 'Bắt đầu tìm nhà từ ' + dm(D.c.a) : D.nay <= D.c.b ? 'Đang tìm nhà, tới hết ' + dm(D.c.b) : D.nay <= D.c.c2 ? 'Đang chốt combo, tới hết ' + dm(D.c.c2) : 'Chốt vét và giao lắp, tới hết ' + dm(D.c.c);
  async function open(id) {
    css(); if (id === 'thay') return thaySheet(); id = id === '1' ? '' : id || '';
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); if (id && id !== 'cho') ctSheet(id); return; }
    const s = A().sheet({ title: 'Nhà mới', html: '<div class="sk" style="height:150px"></div><div class="sk" style="height:220px"></div>', onClose: () => { if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; loc = 'dot'; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = D.ql ? qlHtml() : nvHtml(); s.body.scrollTop = y; };
    s.body.addEventListener('click', click); s.body.addEventListener('change', e => { if (e.target.id === 'nmN' && e.target.value) { loc = e.target.value; s.draw(); } });
    try { await load(); s.draw(); if (id && id !== 'cho') ctSheet(id); } catch (e) { err(s.body, e); }
  }
  const lau = v => Math.round((Date.parse(D.nay) - Date.parse(v.lai ? v.lai.slice(0, 10) : v.day)) / 864e5), ngayMs = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10), rsTen = r => [dm(r.d), r.g, r.w].filter(Boolean).join(' · ');
  const pill = v => v.st === 'het' ? '<span class="qs-p">Đi ' + lanDi(v).length + ' lần không gặp</span>' : v.st === 'thay' && v.lai ? '<span class="qs-p ' + (lau(v) >= 2 ? 'r' : lau(v) >= 0 ? 'y' : '') + '">' + (v.lai.slice(11) === 'chủ hẹn' ? 'Chủ hẹn ' + dm(v.lai) : 'Quay lại ' + dm(v.lai) + ' ' + esc(v.lai.slice(11))) + '</span><span class="qs-p">Đã tới ' + lanDi(v).length + ' lần</span>' : v.st === 'thay' ? '<span class="qs-p ' + (lau(v) >= 2 ? 'r' : 'y') + '">Cần quay lại' + (lau(v) >= 2 ? ', để ' + lau(v) + ' ngày' : '') + '</span>' : v.st === 'tra' ? '<span class="qs-p r">Cần sửa: ' + esc(v.ly) + '</span>' : v.dm === 'Sai' ? '<span class="qs-p r">DM báo sai' + (v.dmg ? ': ' + esc(v.dmg) : '') + '</span>' : v.st === 'cho' ? '<span class="qs-p y">Chờ duyệt</span>' : !v.len ? '<span class="qs-p y">Chưa lên file Vùng</span>' : v.kt && v.kt !== 'Hợp lệ' ? '<span class="qs-p r">' + esc(v.kt) + '</span>' : '<span class="qs-p g">' + (v.dm === 'Đúng' ? 'DM kiểm đúng' : 'Đã lên file Vùng') + '</span>';
  function row(v) {
    const k = chua(v) ? '' : v.kq === CHOT ? '<span class="qs-p g">Đã chốt ' + trieu(v.dt) + '</span>' : v.kq === HEN ? '<span class="qs-p' + (v.hen < D.nay ? ' r' : v.hen === D.nay ? ' y' : '') + '">Hẹn chốt ' + (v.hen === D.nay ? 'hôm nay' : dm(v.hen)) + '</span>' : '<span class="qs-p">' + esc(v.kq) + '</span>';
    return '<button type="button" class="nm5-r" data-nm="ct" data-id="' + esc(v.id) + '"><b>' + esc(v.dc) + '</b><small>' + esc([D.ql && short(v.nv), dm(v.day), v.gd, v.st === 'thay' && v.rs && 'Thấy lúc chạy roadshow'].filter(Boolean).join(' · ')) + '</small><span class="nm5-p">' + k + pill(v) + '</span></button>';
  }
  const nhom = (t, l, r) => l.length ? H3(t + ' · ' + l.length, r) + box(l.map(row)) : '';

  /* ================= màn của NV ================= */
  function nvHtml() {
    const x = D.nv[0], L = D.ds, c = L.filter(tinhDuoc), ch = c.filter(v => v.kq === CHOT), tra = L.filter(v => v.st === 'tra'), lai = L.filter(v => v.st === 'thay').sort((a, b) => lau(b) - lau(a)), het = L.filter(v => v.st === 'het'), hen = L.filter(toiHen), rs = (D.rs || []).find(r => r.d === D.nay), kh = L.filter(v => tra.indexOf(v) < 0 && !chua(v) && hen.indexOf(v) < 0), thieu = x ? x.can - c.length : 0, tim = D.nay >= D.c.a && D.nay <= D.c.b;
    return '<div class="qs-k"><div class="nm5-4 b2"><div class="y"><b>' + c.length + (x && x.ct ? '<i>/' + x.ct + '</i>' : '') + '</b><span>Nhà đã báo</span></div><div><b>' + ch.length + '</b><span>Đã chốt combo</span></div></div>' +
      '<p class="nm5-s">' + pha() + (x && tim && x.ct ? '.<br>' + (thieu > 0 ? 'Tới hôm nay còn thiếu ' + thieu + ' nhà.' : 'Bạn đã đủ phần tới hôm nay.') : '') + (rs && rs.w ? '<br>Hôm nay tìm ở vùng roadshow: ' + esc(rs.w) : x && x.khu ? '<br>Khu gợi ý: ' + esc(x.khu) : '') + '</p></div>' +
      '<button type="button" class="a3-btn" data-nm="them">' + ic('cam') + 'Thêm nhà</button><button type="button" class="a3-btn sec" data-nm="thay" style="margin-top:10px">Chụp nhanh, quay lại sau</button><p class="qs-sm" style="margin-top:10px">Chỉ báo nhà đang xây và chưa mua hàng điện máy. Mỗi nhà 1 hình riêng lúc phát thư ngỏ, thấy bạn và căn nhà.</p>' +
      nhom('Cần sửa lại', tra) + nhom('Cần quay lại', lai) + nhom('Tới hẹn chốt', hen) + nhom('Đang theo', kh.filter(moi)) + nhom('Đã xong', kh.filter(v => !moi(v))) + nhom('Không gặp được chủ nhà', het) + (L.length ? '' : '<div class="a3-empty">Bạn chưa báo nhà nào.</div>');
  }

  /* ================= màn của quản lý ================= */
  function qlHtml() {
    const dot1 = loc === 'dot', L = D.ds.filter(v => dot1 || v.day === loc), c = L.filter(tinhDuoc), ch = c.filter(v => v.kq === CHOT), dt = ch.reduce((a, v) => a + v.dt, 0), ct = D.nv.reduce((a, x) => a + x.ct, 0), cho = D.ds.filter(v => v.st === 'cho'), chua = D.ds.filter(v => v.st === 'ok' && !v.len), hq = qua(D.nay, -1), chip = (k, t) => '<button type="button" class="a3-chip' + (loc === k ? ' on' : '') + '" data-nm="loc" data-k="' + k + '" aria-pressed="' + (loc === k) + '">' + t + '</button>';
    const vg = {}; D.ds.forEach(v => lanDi(v).forEach(y => { if (dot1 || ngayMs(y[0]) === loc) vg[y[2]] = (vg[y[2]] || 0) + 1; }));
    const than = [...new Set(D.nv.map(x => x.n).concat(D.ds.map(v => v.nv)))].map(n => { const x = D.nv.find(y => y.n === n) || { n, ct: 0, can: 0 }, l = c.filter(v => v.nv === n), h = l.filter(v => v.kq === CHOT); return { n, x, vg: vg[n] || 0, c: l.length, ch: h.length, dt: h.reduce((a, v) => a + v.dt, 0) }; }).filter(r => r.x.ct || r.c || r.vg).sort((a, b) => b.ch - a.ch || b.c - a.c || a.n.localeCompare(b.n, 'vi'));
    const bang = '<div class="qs-h" data-cps data-cp="Nhà mới, gói combo|' + (dot1 ? 'Tới ngày ' + dm(D.nay) : 'Ngày ' + dm(loc)) + '"><h3>Tiến độ từng bạn</h3></div><div class="qs-c"><table class="nm5-t"><thead><tr><th>Nhân viên</th><th>Nhà' + (dot1 ? '/chỉ tiêu' : '') + '</th><th>Chưa gặp</th><th>Chốt</th><th>Doanh thu</th></tr></thead><tbody>' +
      than.map(r => '<tr data-nm="nv" data-n="' + esc(r.n) + '"><td>' + esc(short(r.n)) + '</td><td class="' + (!dot1 ? '' : r.c < r.x.can ? 'k' : r.x.ct && r.c >= r.x.ct ? 'g' : '') + '">' + r.c + (dot1 ? '<span class="m">/' + r.x.ct + '</span>' : '') + '</td><td class="m">' + r.vg + '</td><td>' + (r.ch || '<span class="m">0</span>') + '</td><td>' + (r.dt ? trieu(r.dt) : '<span class="m">0</span>') + '</td></tr>').join('') +
      '</tbody><tfoot><tr><td>Tổng</td><td>' + c.length + (dot1 ? '/' + ct : '') + '</td><td>' + than.reduce((a, r) => a + r.vg, 0) + '</td><td>' + ch.length + '</td><td>' + trieu(dt) + '</td></tr></tfoot></table></div>' + '<p class="qs-sm" data-cpx>' + (dot1 && than.some(r => r.c < r.x.can) ? 'Số đỏ là chưa đủ phần tính tới hôm nay. ' : '') + 'Chưa gặp là số lần đã tới nhà mà không gặp chủ.</p>';
    const lai = D.ds.filter(v => v.st === 'thay').sort((a, b) => lau(b) - lau(a)), het = D.ds.filter(v => v.st === 'het'), RS = (D.rs || []).filter(r => r.d <= D.nay).reverse().map(r => { const l = D.ds.filter(v => v.rs === r.id); return { r, n: l.length, x: l.filter(v => v.st !== 'thay' || v.tho).length }; });
    const quay = (RS.length ? '<div class="qs-h" data-cps data-cp="Nhà mới theo buổi roadshow|Tới ngày ' + dm(D.nay) + '"><h3>Theo buổi roadshow</h3></div><div class="qs-c"><table class="nm5-t"><thead><tr><th>Buổi</th><th>Thấy</th><th>Đã quay lại</th></tr></thead><tbody>' + RS.map(y => '<tr><td>' + esc(rsTen(y.r)) + '<small style="display:block;font-size:13px;font-weight:500;color:var(--a-mut)">' + esc(y.r.n.map(short).join(', ')) + '</small></td><td>' + (y.n || '<span class="m">0</span>') + '</td><td>' + (y.x || '<span class="m">0</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '') + (lai.length ? H3('Cần quay lại · ' + lai.length) + box(lai.map(row)) : '<div class="a3-empty">Không có nhà nào cần quay lại.</div>') + nhom('Không gặp được chủ nhà', het);
    return '<div class="qs-k"><div class="nm5-4"><div class="y"><b>' + c.length + (dot1 ? '<i>/' + ct + '</i>' : '') + '</b><span>Nhà mới</span></div><div><b>' + ch.length + '</b><span>Đã chốt</span></div><div><b>' + pt(ch.length, c.length) + '</b><span>Tỷ lệ</span></div><div><b>' + trieu(dt) + '</b><span>Doanh thu</span></div></div><p class="nm5-s">' + pha() + '</p></div>' +
      '<div class="a3-chips nm5-l" style="margin-bottom:12px">' + chip('dot', 'Cả đợt') + chip(D.nay, 'Hôm nay') + chip(hq, 'Hôm qua') + '<label class="a3-chip' + (!dot1 && loc !== D.nay && loc !== hq ? ' on' : '') + '" style="display:inline-flex;align-items:center;position:relative">' + (!dot1 && loc !== D.nay && loc !== hq ? 'Ngày ' + dm(loc) : 'Chọn ngày') + '<input type="date" id="nmN" aria-label="Chọn ngày" min="' + D.c.tu + '" max="' + D.nay + '" style="position:absolute;inset:0;opacity:0;width:100%"></label></div>' +
      (cho.length ? H3('Chờ duyệt · ' + cho.length, cho.length > 1 ? '<button type="button" data-nm="het">Duyệt hết</button>' : '') + box(cho.map(row)) : '') +
      (chua.length ? H3('Chưa lên file Vùng · ' + chua.length) + '<div class="nm5-n">' + (D.sua === 0 ? 'Tài khoản Google của app chưa sửa được file của Vùng. Copy các dòng này, mở file, dán vào ô đầu của dòng trống kế tiếp ở trang Nhập Đà Nẵng. Dán xong bấm Đọc lại file.' : 'Đã duyệt nhưng chưa ghi được lên file. Bấm Ghi lại.') + '<div class="nm5-a"><button type="button" class="a3-btn sm' + (D.sua === 0 ? '' : ' sec') + '" data-nm="copy">Copy ' + chua.filter(v => !v.dong).length + ' dòng</button><button type="button" class="a3-btn sm' + (D.sua === 0 ? ' sec' : '') + '" data-nm="lai">Ghi lại</button></div></div>' + box(chua.map(row)) : '') +
      '<div class="a3-seg" style="margin-top:16px">' + [['td', 'Từng bạn'], ['lai', 'Quay lại ' + lai.length], ['hen', 'Tới hẹn ' + D.ds.filter(toiHen).length], ['ds', 'Các nhà']].map(x => '<button type="button" class="' + (seg === x[0] ? 'on' : '') + '" data-nm="seg" data-k="' + x[0] + '" aria-pressed="' + (seg === x[0]) + '">' + x[1] + '</button>').join('') + '</div>' +
      (seg === 'lai' ? quay : seg === 'td' ? (than.length ? bang : '<div class="a3-empty">Chưa giao cho bạn nào.</div>') + pgBang() : seg === 'hen' ? box(D.ds.filter(toiHen).map(row)).replace('<div class="qs-c"></div>', '<div class="a3-empty">Không có nhà nào tới hẹn chốt.</div>') : L.some(v => !chua(v)) ? box(L.filter(v => !chua(v)).map(row)) : '<div class="a3-empty">Chưa có nhà nào.</div>') +
      '<div class="nm5-a"><button type="button" class="a3-btn" data-nm="chia">' + ic('users') + 'Chia việc</button><button type="button" class="a3-btn sec" data-nm="them">' + ic('plus') + 'Thêm nhà</button></div>' +
      (D.u ? '<div class="nm5-a" style="margin-top:10px"><a class="a3-btn sec sm" href="' + esc(D.u) + '" target="_blank" rel="noopener" style="flex:1;display:flex;align-items:center;justify-content:center">Mở file Vùng</a><button type="button" class="a3-btn sec sm" data-nm="doc">Đọc lại file</button></div>' : '') + '<p style="text-align:center;margin:12px 0 0"><button type="button" class="qs-lk" data-nm="link">Đổi link file Vùng</button></p>';
  }
  /** PG: chỉ tính ngày có lịch roadshow. Chỉ tiêu = số buổi đã tới × số nhà mỗi buổi */
  const pgBuoi = n => (D.rs || []).filter(r => r.n.some(y => short(y).toLowerCase() === short(n).toLowerCase()));
  function pgBang() {
    const P = D.pg; if (!P || !P.n.length) return ''; const trong = x => loc === 'dot' ? x <= D.nay : x === loc;
    const R = P.n.map(n => { const b = pgBuoi(n).filter(r => trong(r.d)), l = D.ds.filter(v => v.ai === n && (loc === 'dot' || ngayMs(v.tao) === loc)); return { n, b: b.length, ct: b.filter(r => r.d >= P.tu && r.d <= D.c.b).length * P.so, l: l.length, g: l.filter(v => !chua(v)).length }; }).filter(r => r.b || r.l).sort((a, b) => b.l - a.l || a.n.localeCompare(b.n, 'vi'));
    return '<div class="qs-h" data-cps data-cp="PG chụp nhà đang xây|' + (loc === 'dot' ? 'Tới ngày ' + dm(D.nay) : 'Ngày ' + dm(loc)) + '"><h3>PG chụp lúc chạy roadshow</h3></div>' + (R.length ? '<div class="qs-c"><table class="nm5-t"><thead><tr><th>PG</th><th>Buổi chạy</th><th>Đã chụp</th><th>Gặp được chủ</th></tr></thead><tbody>' + R.map(r => '<tr data-nm="nv" data-ai="1" data-n="' + esc(r.n) + '"><td>' + esc(r.n) + '</td><td class="m">' + r.b + '</td><td class="' + (r.l < r.ct ? 'k' : r.ct ? 'g' : '') + '">' + r.l + (r.ct ? '<span class="m">/' + r.ct + '</span>' : '') + '</td><td>' + (r.g || '<span class="m">0</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="a3-empty">Không có PG nào chạy roadshow ' + (loc === 'dot' ? 'tới hôm nay' : 'ngày này') + '.</div>');
  }
  /** Từng nhà 1 lượt để không dồn máy chủ và không tranh dòng trên file */
  async function chay(l, a) { let loi = '', n = 0; for (const v of l) { toast((a === 'duyet' ? 'Đang duyệt ' : 'Đang ghi ') + (++n) + '/' + l.length); try { const r = await J('/api/nm/act', { id: v.id, up: v.up, a }); if (r.loi) loi = r.loi; } catch (e) { loi = e.message; } if (loi && a === 'ghi') break; } await reload(); toast(loi || (a === 'duyet' ? 'Đã duyệt ' : 'Đã ghi ') + l.length + ' nhà', loi ? 'err' : ''); }
  function click(e) {
    const b = e.target.closest('[data-nm]'); if (!b) return; const a = b.dataset.nm, k = b.dataset.k;
    if (a === 'ct') return ctSheet(b.dataset.id); if (a === 'them') return formSheet(null); if (a === 'thay') return thaySheet(); if (a === 'chia') return chiaSheet(); if (a === 'link') return linkSheet();
    if (a === 'loc') { loc = k; return MAIN.draw(); } if (a === 'seg') { seg = k; return MAIN.draw(); }
    if (a === 'nv') { const n = b.dataset.n, ai = !!b.dataset.ai, l = D.ds.filter(v => (ai ? v.ai : v.nv) === n && (loc === 'dot' || v.day === loc)), x = D.nv.find(y => y.n === n); const s = sheet(short(n), (x && x.khu ? '<p class="qs-sm">Khu gợi ý: ' + esc(x.khu) + '</p>' : '') + (l.length ? box(l.map(row)) : '<div class="a3-empty">Chưa báo nhà nào.</div>')); s.body.addEventListener('click', click); return; }
    if (a === 'het') return Q().run(b, () => chay(D.ds.filter(v => v.st === 'cho'), 'duyet')); if (a === 'lai') return Q().run(b, () => chay(D.ds.filter(v => v.st === 'ok' && !v.len), 'ghi'));
    if (a === 'copy') return Q().run(b, async () => { const r = await J('/api/nm/dong'); await copy(r.t, 'Đã copy ' + r.n + ' dòng'); });
    if (a === 'doc') return Q().run(b, async () => { toast('Đang đọc file…'); await J('/api/nm/doc', {}); await reload(); toast('Đã đọc lại file của Vùng'); });
  }

  /* ================= 1 nhà ================= */
  function ctSheet(id) {
    const v = D.ds.find(x => x.id === id); if (!v) return toast('Nhà này không còn trong danh sách', 'err'); let g = v; const s = sheet('Chi tiết nhà', '');
    const draw = () => {
      const v = g, kv = (k, x) => x ? '<div class="qs-kv"><span>' + k + '</span><b>' + x + '</b></div>' : '', ll = v.vt.split(',');
      s.body.innerHTML = '<p style="margin:0 0 8px;font-size:17px;font-weight:800;line-height:1.4;color:var(--a-ink)">' + esc(v.dc) + '</p><div class="nm5-p" style="margin-bottom:12px">' + pill(v) + '</div>' +
        '<button type="button" class="nm5-im" aria-label="Hình phát thư ngỏ"><img data-anh="' + esc(v.anh) + '" alt="Hình phát thư ngỏ"></button>' + (v.vt ? '<p style="margin:10px 0"><a class="qs-lk" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + esc(ll[0] + ',' + ll[1]) + '">Xem vị trí chụp trên bản đồ</a></p>' : '<div class="nm5-n" style="margin-top:12px">Hình này không có vị trí. Vùng yêu cầu hình có ngày giờ và vị trí.</div>') +
        '<div class="a3c">' + (v.ai && v.ai !== v.nv ? kv('Người thấy', esc(v.ai === 'ADMIN' ? 'Quản lý' : v.ai)) : '') + kv(v.st === 'thay' ? 'NV quay lại' : 'NV', esc(v.nv)) + (v.lai ? kv('Nên quay lại', dm(v.lai) + esc(v.lai.slice(10))) : '') + kv(v.tho && chua(v) ? 'Ngày để thư ngỏ' : chua(v) ? 'Ngày thấy' : 'Ngày đi', dm(v.day)) + kv('Chủ nhà', esc(v.ten)) + kv('SĐT', v.sdt && '<a class="qs-lk" href="tel:' + esc(v.sdt) + '">' + esc(v.sdt) + '</a>') + kv('Giai đoạn', esc(v.gd)) + kv('Kết quả', esc(v.kq)) + kv('Hẹn chốt', dm(v.hen)) + kv('Mã đơn', esc(v.don)) + kv('Doanh thu', v.dt ? dot(v.dt) + 'đ' : '') + kv('Ghi chú', esc(v.ghi)) + kv('File Vùng', v.dong ? 'Dòng ' + v.dong + (v.kt ? ', ' + esc(v.kt) : '') : '') + kv('DM kiểm', esc([v.dm, v.dmg].filter(Boolean).join(', '))) + '</div>' +
        (chua(v) ? '<button type="button" class="a3-btn" data-a="sua" style="margin-top:14px">' + ic('check') + 'Đã có số chủ nhà</button>' + (v.st === 'thay' ? '<button type="button" class="a3-btn sec" data-a="vang" style="margin-top:10px">Chưa gặp chủ nhà</button>' : '') + '<div class="nm5-a" style="margin-top:10px">' + (v.vt ? '<a class="a3-btn sec" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center" href="https://www.google.com/maps/dir/?api=1&destination=' + esc(ll[0] + ',' + ll[1]) + '">Chỉ đường</a>' : '') + (D.ql && v.st === 'thay' ? '<button type="button" class="a3-btn sec" data-a="chuyen">Chuyển bạn khác</button>' : '') + '</div>' : D.ql && v.st === 'cho' ? '<div class="nm5-a"><button type="button" class="a3-btn" data-a="duyet">' + ic('check') + 'Duyệt</button><button type="button" class="a3-btn sec" data-a="tra">Trả lại</button></div>' : D.ql && v.st === 'ok' && !v.len ? '<button type="button" class="a3-btn" data-a="ghi" style="margin-top:14px">Ghi lên file Vùng</button>' : '') +
        (chua(v) ? '' : '<button type="button" class="a3-btn' + (D.ql ? ' sec' : '') + '" data-a="sua" style="margin-top:10px">' + (v.st === 'tra' ? 'Sửa và gửi lại' : 'Cập nhật kết quả') + '</button>') + (!v.dong && (D.ql || v.st !== 'ok') ? '<p style="text-align:center;margin:12px 0 0"><button type="button" class="qs-lk" data-a="xoa">Xoá nhà này</button></p>' : '') +
        H3('Lịch sử') + '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>';
      Q().anhLoad(s.body, v.id, '/api/nm/anh');
    };
    const act = async (a, o) => { const r = await J('/api/nm/act', Object.assign({ id: g.id, up: g.up, a }, o)); if (r.xoa) { D.ds = D.ds.filter(x => x.id !== g.id); s.close(); toast('Đã xoá'); } else { g = r; thay(r); draw(); toast(r.loi || (a === 'tra' ? 'Đã trả lại, app báo ' + short(r.nv) : a === 'chuyen' ? 'Đã chuyển, app báo ' + short(r.nv) : 'Đã lên file Vùng, dòng ' + r.dong), r.loi ? 'err' : ''); } reload(); };
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'sua') return formSheet(g, r => { g = r; draw(); }); if (a === 'vang') return vangSheet(g, '', r => { g = r; draw(); });
      if (a === 'tra') { const t = sheet('Trả lại cho ' + short(g.nv), '<textarea class="a3-ta" id="nmL" maxlength="200" style="min-height:90px" aria-label="Cần sửa gì" placeholder="VD: Hình chưa thấy căn nhà, chụp lại"></textarea><button type="button" class="a3-btn" data-x style="margin-top:14px">Gửi</button>'); t.body.querySelector('[data-x]').onclick = ev => Q().run(ev.currentTarget, async () => { await act('tra', { ly: t.body.querySelector('#nmL').value }); t.close(); }); return; }
      if (a === 'chuyen') { const t = sheet('Chuyển cho bạn khác', box(D.nv.filter(x => x.n !== g.nv).map(x => '<button type="button" class="nm5-r" data-n="' + esc(x.n) + '"><b>' + esc(x.n) + '</b><small>Đang có ' + D.ds.filter(y => y.nv === x.n && y.st === 'thay').length + ' nhà cần quay lại' + (x.nay ? '' : ' · hôm nay không đi làm') + '</small></button>'))); t.body.addEventListener('click', ev => { const k = ev.target.closest('[data-n]'); if (k) Q().run(k, async () => { await act('chuyen', { nv: k.dataset.n }); t.close(); }); }); return; }
      if (a === 'xoa' && !confirm('Xoá nhà này khỏi app?')) return; Q().run(b, () => act(a));
    });
    draw();
  }

  /* ================= hình + vị trí ================= */
  /** Vị trí ghi sẵn trong tệp ảnh (EXIF GPS) → [lat, lon] hoặc null */
  function exifVt(buf) {
    try {
      const b = new Uint8Array(buf), v = new DataView(buf), n = Math.min(b.length - 12, 4e6);
      for (let i = 0; i < n; i++) {
        if (b[i] !== 0x45 && b[i] !== 0x65 || b[i + 1] !== 0x78 && b[i + 1] !== 0x58) continue; const s = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]).toLowerCase(); if (s !== 'exif') continue;
        for (const q of [4, 6, 8]) {
          const p = i + q, le = v.getUint16(p) === 0x4949; if (!le && v.getUint16(p) !== 0x4D4D || v.getUint16(p + 2, le) !== 42) continue;
          const tim = (d, ma) => { const k = v.getUint16(d, le); for (let j = 0; j < Math.min(k, 200); j++) { const o = d + 2 + j * 12; if (v.getUint16(o, le) === ma) return o; } return 0; };
          const g = tim(p + v.getUint32(p + 4, le), 0x8825); if (!g) return null; const d = p + v.getUint32(g + 8, le), so = (ma, r) => { const o = tim(d, ma), h = tim(d, r); if (!o || !h) return NaN; const x = p + v.getUint32(o + 8, le), f = j => v.getUint32(x + j * 8, le) / v.getUint32(x + j * 8 + 4, le); const k = f(0) + f(1) / 60 + (f(2) || 0) / 3600; return /[SW]/.test(String.fromCharCode(v.getUint8(h + 8))) ? -k : k; };
          const a = so(2, 1), o = so(4, 3); return a && o && Math.abs(a) <= 90 && Math.abs(o) <= 180 ? [a, o] : null;
        }
      }
    } catch (e) {} return null;
  }
  const dinhVi = () => new Promise(r => { if (!navigator.geolocation) return r(null); navigator.geolocation.getCurrentPosition(p => r([p.coords.latitude, p.coords.longitude, Math.round(p.coords.accuracy)]), () => r(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); });
  /** Vị trí đang đứng chỉ dùng cho hình vừa chụp (15 phút); hình cũ lấy từ tệp, không có thì nói rõ là không có */
  async function hinh(f, ten) {
    const buf = await f.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(x => x.toString(16).padStart(2, '0')).join(''), g = window.DAU5 ? DAU5._t.docGio(buf) : '', luc = g ? Date.parse(g.replace(' ', 'T') + '+07:00') : f.lastModified || 0;
    let p = exifVt(buf); if (!p && Math.abs(Date.now() - luc) < 9e5) p = await dinhVi();
    const chu = (ten || 'Quản lý') + ' · 1896 · ' + (p ? 'Vị trí ' + p[0].toFixed(5) + ', ' + p[1].toFixed(5) + (p[2] ? ' (±' + p[2] + ' m)' : '') : 'không có vị trí');
    return { img: await window.compress(f, 1600, .8, window.DAU5 ? await DAU5.tem(f, chu) : null), h, vt: p ? p[0].toFixed(6) + ',' + p[1].toFixed(6) + (p[2] ? ',' + Math.min(99999, p[2]) : '') : '', ngay: g ? g.slice(0, 10) : '' };
  }

  /* ================= chụp nhanh lúc chạy roadshow (4.142.0): cả NV và PG. Trang roadshow gọi NMO.thay() ================= */
  function thaySheet() {
    const s = sheet('Nhà đang xây', '<button type="button" class="nm5-ph" id="nmTc" style="min-height:150px">' + ic('cam') + 'Chụp nhà<small>1 tấm thấy rõ nhà, app tự lưu vị trí</small></button><div id="nmTd"></div><p class="qs-sm" id="nmTn" style="margin-top:12px">Dừng xe rồi hãy chụp. Chạy xong quay lại phát thư ngỏ, xin số chủ nhà, lúc đó mới tính là 1 nhà.</p><div id="nmTl"></div>', { onClose: () => { if (MAIN) reload(); else fresh(); } });
    const q = x => s.body.querySelector(x), nut = q('#nmTc'), cu = nut.innerHTML; let L = [], dang = 0, me = '';
    const ve = () => { q('#nmTl').innerHTML = L.length ? H3('Đã chụp hôm nay · ' + L.length) + box(L.map(x => '<div class="nm5-r"><b>' + esc(x.dc) + '</b><small>' + (x.st === 'thay' ? esc(short(x.nv)) + ' quay lại' : 'Đã quay lại') + '</small></div>')) : ''; };
    const luu = async (o, kem) => { const r = await J('/api/nm/thay', Object.assign(o, kem)); L.unshift(r); q('#nmTd').innerHTML = ''; ve(); toast(r.gan ? 'Đã lưu. Gần đây có nhà ' + short(r.gan.nv) + ' đã báo, cách ' + r.gan.m + ' m.' : 'Đã lưu nhà này'); };
    J('/api/nm/thay').then(r => { L = r.ds; me = r.me; ve(); if (r.pg) q('#nmTn').textContent = 'Dừng xe rồi hãy chụp. Nhân viên chạy cùng buổi sẽ quay lại gặp chủ nhà.'; }).catch(e => err(s.body, e)); dinhVi();
    nut.onclick = () => {
      if (dang) return; const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.setAttribute('capture', 'environment'); f.hidden = true; document.body.appendChild(f);
      f.onchange = async () => {
        const t = f.files[0]; f.remove(); if (!t) return; dang = 1; nut.innerHTML = '<small>Đang lưu…</small>';
        try {
          const x = await hinh(t, me), r = await J('/api/nm/up', x); if (x.vt) await luu({ anh: r.id });
          else { q('#nmTd').innerHTML = '<div class="nm5-n r" style="margin-top:12px">Hình chưa có vị trí. Ghi địa chỉ để quay lại được, lần sau bật Định vị cho app.</div><input class="a3-in" id="nmTa" maxlength="160" aria-label="Địa chỉ nhà" placeholder="Số nhà hoặc lô, đường, phường"><button type="button" class="a3-btn" data-x style="margin-top:10px">Lưu nhà này</button>'; q('#nmTd [data-x]').onclick = e => Q().run(e.currentTarget, () => luu({ anh: r.id }, { dc: q('#nmTa').value })); }
        } catch (e) { toast(e.message, 'err'); }
        dang = 0; nut.innerHTML = cu;
      };
      f.click();
    };
  }

  /* ================= tới nhà mà chưa gặp chủ (4.143.0). anh = hình đã chụp sẵn ở màn Thêm nhà ================= */
  function vangSheet(v, anh, sau) {
    const can = !v.tho && !anh, auto = /^Nhà thấy lúc/.test(v.dc), lan = lanDi(v).length + 1, lb = (t, f) => '<label class="a3-lb"' + (f ? ' for="' + f + '"' : '') + '>' + t + '</label>';
    const s = sheet('Chưa gặp chủ nhà', '<div class="nm5-n">Gặp thợ thì nhờ cho số chủ nhà, gọi được là báo luôn, khỏi quay lại. Không có ai thì để lại thư ngỏ có tên và số Zalo của bạn.</div>' + (can ? lb('Hình lúc để lại thư ngỏ') + '<button type="button" class="nm5-ph" id="nmVc">' + ic('cam') + 'Chụp hình tại nhà<small>Thấy bạn và nhà đang xây</small></button>' : '') +
      lb('Lần ' + lan + ', tới nơi thì sao') + '<div class="a3-chips">' + Object.keys(VANG).map(k => '<button type="button" class="a3-chip" data-ly="' + k + '" aria-pressed="false" style="min-height:44px">' + VANG[k] + '</button>').join('') + '</div><div id="nmVh" hidden>' + lb('Chủ nhà hẹn ngày', 'nmVn') + '<input class="a3-in" id="nmVn" type="date" min="' + D.nay + '" max="' + D.c.c + '"></div>' +
      (auto ? lb('Địa chỉ nhà (nếu biết)', 'nmVd') + '<input class="a3-in" id="nmVd" maxlength="160" autocomplete="off" placeholder="Số nhà hoặc lô, đường, phường">' : '') + lb('Ghi chú', 'nmVg') + '<input class="a3-in" id="nmVg" maxlength="200" autocomplete="off" value="' + esc(v.ghi || '') + '" placeholder="VD: Thợ nói chủ ghé tối thứ 7"><button type="button" class="a3-btn" data-x style="margin-top:18px">Lưu</button>' + (lan >= 3 ? '<p class="qs-sm">Đây là lần thứ 3. Lưu xong app thôi nhắc nhà này, trừ khi chủ nhà có hẹn.</p>' : ''));
    const q = x => s.body.querySelector(x), vt = dinhVi(); let ly = '', dang = null;
    s.body.addEventListener('click', e => { const c = e.target.closest('[data-ly]'); if (!c) return; ly = c.dataset.ly; s.body.querySelectorAll('[data-ly]').forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', x === c); }); q('#nmVh').hidden = ly !== 'hen'; });
    if (can) q('#nmVc').onclick = () => {
      if (dang) return; const f = document.createElement('input'), o = q('#nmVc'), cu = o.innerHTML; f.type = 'file'; f.accept = 'image/*'; f.hidden = true; document.body.appendChild(f);
      f.onchange = () => { const t = f.files[0]; f.remove(); if (!t) return; o.innerHTML = '<small>Đang tải hình lên…</small>'; dang = (async () => { const x = await hinh(t, D.me), r = await J('/api/nm/up', x); anh = r.id; o.innerHTML = '<img src="' + x.img + '" alt="Hình đã chọn">'; })().catch(er => { o.innerHTML = cu; toast(er.message, 'err'); }).then(() => { dang = null; }); }; f.click();
    };
    q('[data-x]').onclick = e => Q().run(e.currentTarget, async () => {
      if (dang) await dang; const p = await Promise.race([vt, new Promise(r => setTimeout(r, 4000, null))]), r = await J('/api/nm/vang', { id: v.id, up: v.up, ly, hen: ly === 'hen' ? q('#nmVn').value : '', anh, dc: q('#nmVd') ? q('#nmVd').value : '', ghi: q('#nmVg').value, vt: p ? p[0].toFixed(6) + ',' + p[1].toFixed(6) : '' });
      thay(r); if (MAIN) MAIN.draw(); if (sau) sau(r); s.close(); toast(r.st === 'het' ? 'Đã tới đủ 3 lần, app thôi nhắc nhà này. Tìm nhà khác bù vào nhé.' : 'Đã lưu. Quay lại ' + dm(r.lai) + r.lai.slice(10)); reload();
    });
  }

  /* ================= thêm, cập nhật ================= */
  function formSheet(v, sau) {
    const lai = v && chua(v) ? v : null; if (lai) v = null;   // nhà đã chụp nhanh hoặc đã để thư ngỏ: điền như nhà mới; có hình để thư ngỏ rồi thì khỏi chụp lại
    const tho = lai && lai.tho, n = v || { day: tho ? lai.day : D.nay, dc: lai && !/^Nhà thấy lúc/.test(lai.dc) ? lai.dc : '', ten: '', sdt: '', gd: '', kq: '', hen: '', don: '', dt: 0, ghi: lai ? lai.ghi : '', anh: tho ? lai.anh : '' }, chips = (k, l, on) => '<div class="a3-chips" data-k="' + k + '">' + l.map(x => '<button type="button" class="a3-chip' + (x === on ? ' on' : '') + '" data-v="' + esc(x) + '" aria-pressed="' + (x === on) + '" style="min-height:44px">' + esc(x) + '</button>').join('') + '</div>', lb = (t, f) => '<label class="a3-lb"' + (f ? ' for="' + f + '"' : '') + '>' + t + '</label>', inp = (id, val, o) => '<input class="a3-in" id="' + id + '" value="' + esc(val) + '" autocomplete="off" ' + (o || '') + '>';
    const s = sheet(v ? 'Cập nhật nhà' : lai ? 'Đã có số chủ nhà' : 'Thêm nhà', (v && v.dong ? '' : lb('Hình lúc phát thư ngỏ') + (tho ? '<p class="qs-sm" style="margin:0 4px 8px">Dùng hình lúc để thư ngỏ ngày ' + dm(lai.day) + ', khỏi chụp lại.</p>' : '') + '<button type="button" class="nm5-ph" id="nmA">' + ic('cam') + (v || tho ? 'Đổi hình khác' : 'Chụp hình tại nhà') + '<small>Thấy bạn và nhà đang xây</small></button><div id="nmV"></div>') +
      (D.ql && !v && !lai ? lb('Nhân viên tìm được', 'nmNv') + '<select class="a3-in" id="nmNv"><option value="">Chọn nhân viên</option>' + D.nv.map(x => '<option' + (x.n === D.me ? ' selected' : '') + '>' + esc(x.n) + '</option>').join('') + '</select>' : '') +
      lb('Địa chỉ nhà', 'nmD') + inp('nmD', n.dc, 'maxlength="160" placeholder="Số nhà hoặc lô, đường, phường"') + lb('SĐT chủ nhà', 'nmS') + inp('nmS', n.sdt, 'type="tel" inputmode="tel" maxlength="15" placeholder="0905 123 456"') + '<p class="qs-sm" style="margin:6px 4px 0">Số của chủ nhà, không ghi số thợ: DM sẽ gọi kiểm tra. File của Vùng chỉ hiện 4 số cuối.</p>' + lb('Tên chủ nhà (không bắt buộc)', 'nmT') + inp('nmT', n.ten, 'maxlength="60"') + lb('Ngày đi', 'nmG') + inp('nmG', n.day, 'type="date" min="' + D.c.tu + '" max="' + D.nay + '"') +
      lb('Nhà đang ở giai đoạn') + chips('gd', D.gd, n.gd) + lb('Kết quả') + chips('kq', D.kq, n.kq) + '<div id="nmH">' + lb('Ngày hẹn chốt', 'nmHi') + inp('nmHi', n.hen, 'type="date" min="' + n.day + '"') + '</div><div id="nmC">' + lb('Mã đơn hàng combo', 'nmM') + inp('nmM', n.don, 'maxlength="40" autocapitalize="characters" placeholder="01896SO…"') + lb('Doanh thu của đơn', 'nmTi') + Q().moneyIn('nmTi', n.dt, '25.000.000') + '</div>' +
      lb('Ghi chú', 'nmGh') + inp('nmGh', n.ghi, 'maxlength="200" placeholder="VD: Cần 2 máy lạnh, 1 tủ lạnh"') + '<button type="button" class="a3-btn" data-x style="margin-top:18px">' + (v ? 'Lưu' : 'Gửi') + '</button>' + (v || D.ql ? '' : '<button type="button" class="a3-btn sec" id="nmVa" style="margin-top:10px">Chưa gặp chủ nhà</button>'));
    const q = x => s.body.querySelector(x), C = { gd: n.gd, kq: n.kq }; let anh = n.anh, dang = null; const an = () => { q('#nmH').hidden = C.kq !== HEN; q('#nmC').hidden = C.kq !== CHOT; }; an();
    if (!v) dinhVi();   // hỏi quyền định vị sớm, lúc chụp xong có sẵn
    s.body.addEventListener('click', e => {
      const c = e.target.closest('[data-v]'); if (c) { const k = c.parentElement.dataset.k; C[k] = c.dataset.v; c.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', x === c); }); an(); return; }
      if (!e.target.closest('#nmA') || dang) return;
      const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.hidden = true; document.body.appendChild(f);   // iPhone: ô chọn phải nằm trong trang
      f.onchange = () => {
        const t = f.files[0]; f.remove(); if (!t) return; const o = q('#nmA'), cu = o.innerHTML; o.innerHTML = '<small>Đang tải hình lên…</small>';
        dang = (async () => { const x = await hinh(t, D.me), r = await J('/api/nm/up', x); anh = r.id; o.innerHTML = '<img src="' + x.img + '" alt="Hình đã chọn">'; q('#nmV').innerHTML = x.vt ? '' : '<div class="nm5-n r" style="margin-top:10px">Hình chưa có vị trí. Mở Cài đặt của điện thoại, bật Định vị cho app này rồi chụp lại tại nhà.</div>'; if (!v && x.ngay >= D.c.tu && x.ngay <= D.nay) q('#nmG').value = x.ngay; })().catch(er => { o.innerHTML = cu; toast(er.message, 'err'); }).then(() => { dang = null; });
      };
      f.click();
    });
    if (tho) q('#nmA').lastElementChild.textContent = 'Đã có hình, chỉ chụp lại nếu cần';
    const sang = fn => { s.close(); setTimeout(fn, 350); };   // Android: đóng bảng dùng history.back(), mở bảng mới ngay thì nó đóng luôn bảng mới
    if (q('#nmVa')) q('#nmVa').onclick = e => Q().run(e.currentTarget, async () => {
      if (dang) await dang; if (lai) { return sang(() => vangSheet(lai, lai.tho || anh === lai.anh ? '' : anh, sau)); }
      if (!anh) throw new Error('Chụp hình lúc để lại thư ngỏ trước.'); const r = await J('/api/nm/thay', { anh, dc: q('#nmD').value, ghi: q('#nmGh').value }); await reload(); sang(() => vangSheet(D.ds.find(x => x.id === r.id) || r, anh));
    });
    q('[data-x]').onclick = e => Q().run(e.currentTarget, async () => {
      if (dang) await dang; const r = await J('/api/nm/luu', { id: (v || lai || {}).id, up: (v || lai || {}).up, nv: q('#nmNv') ? q('#nmNv').value : '', anh, day: q('#nmG').value, dc: q('#nmD').value, ten: q('#nmT').value, sdt: q('#nmS').value, gd: C.gd, kq: C.kq, hen: C.kq === HEN ? q('#nmHi').value : '', don: q('#nmM').value, dt: Q().num(q('#nmTi').value), ghi: q('#nmGh').value });
      thay(r); if (MAIN) MAIN.draw(); if (sau) sau(r); s.close(); toast(r.trung ? 'Đã gửi. 4 số cuối trùng với 1 nhà khác, Vùng sẽ không tính. Xin thêm số khác của chủ nhà nhé.' : r.giu ? 'Không có gì thay đổi' : 'Đã gửi, chờ quản lý duyệt', r.trung ? 'err' : ''); reload();
    });
  }

  /* ================= chia việc, link ================= */
  function chiaSheet() {
    const K = D.khu || []; let i = 0;
    const s = sheet('Chia việc', '<p class="qs-sm">Để trống chỉ tiêu thì app tính 1 nhà cho mỗi ngày đi làm từ ' + dm(D.c.a) + ' tới ' + dm(D.c.b) + '. Nhập 0 nếu không giao bạn đó.</p><datalist id="nmK">' + K.map(k => '<option value="' + esc(k) + '">').join('') + '</datalist>' +
      '<div class="qs-c">' + D.nv.map(x => '<div class="nm5-c"><div><b>' + esc(x.n) + '<small style="display:block;font-size:13px;font-weight:600;color:var(--a-mut)">' + x.lam + ' ngày đi làm</small></b><input class="a3-in" data-ct="' + esc(x.n) + '" inputmode="numeric" maxlength="2" value="' + (x.tay ? x.ct : '') + '" placeholder="' + x.lam + '" aria-label="Chỉ tiêu của ' + esc(x.n) + '"></div><input class="a3-in" data-ku="' + esc(x.n) + '" list="nmK" maxlength="160" value="' + esc(x.khu || K[i++ % (K.length || 1)] || '') + '" aria-label="Khu của ' + esc(x.n) + '"></div>').join('') + '</div><p class="qs-sm" id="nmTg"></p>' + (D.pg && D.pg.n.length ? H3('PG') + '<p class="qs-sm" style="margin-top:0">PG chỉ có phần vào ngày có lịch roadshow: chụp nhà đang xây, NV quay lại gặp chủ nhà.</p><div class="qs-c"><div class="nm5-c"><div><b>Số nhà chụp mỗi buổi chạy</b><input class="a3-in" id="nmPg" inputmode="numeric" maxlength="2" value="' + D.pg.so + '" aria-label="Số nhà PG chụp mỗi buổi" style="width:76px;flex:none;text-align:center;font-weight:800"></div></div>' + D.pg.n.map(n => { const l = pgBuoi(n).filter(r => r.d >= D.nay); return '<div class="nm5-c"><b>' + esc(n) + '</b><small style="display:block;margin-top:2px;font-size:13px;color:var(--a-mut)">' + (l.length ? 'Chạy ' + l.map(r => dm(r.d)).join(', ') : 'Chưa có lịch chạy') + '</small></div>'; }).join('') + '</div>' : '') + '<button type="button" class="a3-btn" data-x="1">Lưu và báo cho các bạn</button><button type="button" class="a3-btn sec" data-x="0" style="margin-top:10px">Chỉ lưu</button>');
    const L = [...s.body.querySelectorAll('[data-ct]')], tg = () => { s.body.querySelector('#nmTg').textContent = 'Cả siêu thị: ' + L.reduce((a, y) => a + (+(y.value.trim() || y.placeholder) || 0), 0) + ' nhà.'; }; tg(); s.body.addEventListener('input', tg);
    s.body.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => Q().run(b, async () => { const nv = {}; L.forEach(y => { nv[y.dataset.ct] = { ct: y.value.trim() === '' ? null : +y.value }; }); s.body.querySelectorAll('[data-ku]').forEach(y => { nv[y.dataset.ku].khu = y.value; }); const bao = +b.dataset.x; await J('/api/nm/chia', { nv, bao, pg: s.body.querySelector('#nmPg') ? s.body.querySelector('#nmPg').value.trim() : null }); s.close(); await reload(); toast(bao ? 'Đã lưu và báo cho các bạn' : 'Đã lưu'); }); });
  }
  function linkSheet() {
    const s = sheet('Link file của Vùng', '<p class="qs-sm">App tìm trang Nhập Đà Nẵng và dòng 1896 trong file. Đọc thử được mới lưu.</p><input class="a3-in" id="nmU" autocomplete="off" aria-label="Link file" placeholder="https://docs.google.com/spreadsheets/…"><button type="button" class="a3-btn" data-x style="margin-top:14px">Lưu và đọc thử</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const r = await J('/api/nm/link', { link: s.body.querySelector('#nmU').value }); s.close(); await reload(); toast('Đã đọc được: ' + r.shop); });
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-nm-open]'); if (b) open(b.dataset.nmOpen); });
  window.NMO = { open, thay: thaySheet, _t: { exifVt } };
})();
