/* Đặt VPP (4.30.0; 4.42.0: danh sách kiểu menu bán hàng, mỗi nhóm 1 màu, mỗi món 1 hình): cả siêu thị gom chung 1 đơn, có định mức tối đa (từng món / tổng tiền tháng), chốt đơn → file Excel gửi nhà cung cấp.
   Máy chủ app/src/vpp.js (/api/vpp*). Lớp CSS bắt đầu bằng vp5- + dùng chung lớp qs- của quyst.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), gio = ms => vn(ms).slice(11, 16) + ' ' + vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);
  const dot = v => String(Math.abs(Math.round(+v || 0))).replace(/\B(?=(\d{3})+$)/g, '.'), tien = v => (v < 0 ? '−' : '') + dot(v) + 'đ', num = s => +String(s || '').replace(/\D/g, '') || 0;
  const key = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const kyT = k => 'T' + (+k.slice(5)) + '/' + k.slice(0, 4);
  const D = { d: null, seg: 'dat', q: '', cho: 0 };
  const CSS = '<style data-keep id="vp5css">' +
    '.vp5-g{--k:var(--c);--s:var(--t)}html[data-theme=dark] .vp5-g{--k:var(--d);--s:var(--u)}' +
    '.vp5-hr{border-radius:20px;padding:13px 16px;margin-bottom:10px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172)}html[data-theme=dark] .vp5-hr{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}.vp5-hr p{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0}.vp5-hr small{font-size:13px;font-weight:600;opacity:.88;line-height:1.35;min-width:0}.vp5-hr b{flex:none;font:800 30px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330}.vp5-hr button{flex:none;min-height:44px;margin:-6px -4px -8px 0;padding:0 4px;color:#fff;font-size:13px;font-weight:700;text-decoration:underline;text-underline-offset:3px}' +
    '.vp5-bar{height:8px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden;margin:8px 0 6px}.vp5-bar i{display:block;height:100%;border-radius:5px;background:#F5C330;transition:width .3s}.vp5-bar i.r{background:#FF9DAE}' +
    '.vp5-top{position:sticky;top:-4px;z-index:4;background:var(--a-bg);margin:0 -14px 10px;padding:6px 14px 0;box-shadow:0 -10px 0 var(--a-bg),0 10px 12px -12px rgba(15,23,42,.35)}.vp5-top .a3-in{margin:0}' +
    '.vp5-st{display:flex;gap:4px;overflow-x:auto;margin:8px -14px 0;padding:0 14px;scrollbar-width:none;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}.vp5-st::-webkit-scrollbar{display:none}.vp5-st[hidden]{display:none}.vp5-st button{flex:none;width:70px;padding:2px 0 7px;border-bottom:3px solid transparent;color:var(--a-ink2,var(--a-mut));font-size:12px;font-weight:600;line-height:1.25;text-align:center}.vp5-st i{display:grid;place-items:center;width:52px;height:52px;margin:0 auto 5px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 2.5px var(--c);overflow:hidden;color:var(--c)}.vp5-st img{width:44px;height:44px;border-radius:50%;object-fit:cover}.vp5-st i .ic{width:22px;height:22px}.vp5-st button.on{color:var(--k);font-weight:800;border-color:var(--k)}' +
    '.vp5-c{background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);overflow:hidden;margin-bottom:12px;color:var(--a-ink)}.vp5-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:11px 14px;background:var(--c);color:#fff;font:800 15.5px/1.3 "Be Vietnam Pro",sans-serif}.vp5-h em{flex:none;font-style:normal;font-size:12.5px;font-weight:700;background:rgba(255,255,255,.22);border-radius:20px;padding:3px 10px;white-space:nowrap}' +
    '.vp5-r{display:flex;align-items:center;gap:11px;min-height:74px;padding:8px 10px;color:var(--a-ink);transition:background-color .2s}.vp5-r+.vp5-r{border-top:1px solid var(--a-line)}.vp5-r.vp5-on{background:var(--s)}.vp5-r .qs-t b{font-size:14.5px}.vp5-r .qs-t small{font-size:13px}.vp5-r .qs-t em{font-style:normal;font-weight:700;color:var(--a-ink)}' +
    '.vp5-i{flex:none;display:grid;place-items:center;width:58px;height:58px;padding:0;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 1px var(--a-line);overflow:hidden;color:var(--a-mut)}.vp5-i img{display:block;width:100%;height:100%;object-fit:cover}.vp5-i.no{background:var(--s,var(--a-bsoft));box-shadow:none;color:var(--k,var(--a-mut))}.vp5-i .ic{width:24px;height:24px}html[data-theme=dark] .vp5-i{box-shadow:none}' +
    '.vp5-s{flex:none;display:flex;align-items:center;border-radius:14px;background:var(--s);color:var(--k)}.vp5-s button{width:44px;height:44px;display:grid;place-items:center;color:inherit;font-size:23px;font-weight:700;line-height:1}.vp5-s button:disabled{opacity:.3}.vp5-s input{width:34px;height:44px;border:0;background:transparent;text-align:center;font:800 19px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:inherit;padding:0;border-radius:0}.vp5-r:not(.vp5-on) .vp5-s [data-n="-1"],.vp5-r:not(.vp5-on) .vp5-s input{display:none}.vp5-on .vp5-s{background:var(--c);color:#fff}html[data-theme=dark] .vp5-on .vp5-s{background:var(--d);color:#111}' +
    '.vp5-bt{position:sticky;bottom:calc(-18px - env(safe-area-inset-bottom)/2);z-index:4;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:4px;padding:9px 9px 9px 16px;border-radius:18px;background:#0B1B3F;color:#fff;box-shadow:0 12px 28px -8px rgba(11,27,63,.6)}.vp5-bt[hidden]{display:none}html[data-theme=dark] .vp5-bt{background:#1B2233;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 12px 28px -8px #000}.vp5-bt small{display:block;font-size:12.5px;opacity:.88}.vp5-bt b{display:block;font:800 23px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330}.vp5-bt button{flex:none;min-height:46px;padding:0 18px;border-radius:13px;background:#F5C330;color:#111;font-size:15px;font-weight:800}' +
    '.vp5-l{display:block;width:100%;aspect-ratio:1;max-height:56vh;object-fit:contain;border-radius:18px;background:#fff center/contain no-repeat;box-shadow:inset 0 0 0 1px var(--a-line)}' +
    '.vp5-d summary{list-style:none;cursor:pointer}.vp5-d summary::-webkit-details-marker{display:none}.vp5-d summary .ic{width:18px;height:18px;opacity:.5;transition:transform .2s}.vp5-d[open] summary .ic{transform:rotate(90deg)}.vp5-d .qs-g{gap:8px;padding-right:10px}' +
    '.vp5-q{position:sticky;top:0;z-index:2;padding:2px 0 10px;background:var(--a-bg)}.vp5-dm{flex:0 0 74px;width:74px;min-height:44px;text-align:center;padding:0 4px;font-weight:800}' +
    '.vp5-ft{position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));padding:14px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 24%);z-index:2}@media (prefers-reduced-motion:reduce){.vp5-bar i,.vp5-r{transition:none}}</style>';
  const css = () => { if (window.QST) QST.css(); if (!document.getElementById('vp5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => window.B4 && B4.load && B4.load();
  async function run(btn, fn) {
    if (btn && btn.dataset.vpbusy) return false;
    if (btn) { btn.dataset.vpbusy = 1; btn.disabled = true; }
    try { await fn(); return true; } catch (e) { toast(e.message, 'err'); return false; } finally { if (btn) { delete btn.dataset.vpbusy; btn.disabled = false; } }
  }

  /* ================= File Excel (.xlsx) tự dựng, không cần thư viện ================= */
  const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  /** Đóng gói ZIP không nén: files = {tên: chuỗi} */
  function zip(files) {
    const en = new TextEncoder(), P = [], C = []; let off = 0, n = 0;
    const w = (a, sz) => { const b = new Uint8Array(a.reduce((x, y) => x + y[1], 0)), v = new DataView(b.buffer); let o = 0; a.forEach(([x, s]) => { s === 4 ? v.setUint32(o, x, true) : v.setUint16(o, x, true); o += s; }); return b; };
    const t = new Date(), dt = ((t.getFullYear() - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate(), tm = (t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1);
    Object.keys(files).forEach(k => {
      const nm = en.encode(k), b = en.encode(files[k]), c = crc(b), h = [[20, 2], [0x0800, 2], [0, 2], [tm, 2], [dt, 2], [c, 4], [b.length, 4], [b.length, 4], [nm.length, 2], [0, 2]];
      P.push(w([[0x04034b50, 4]].concat(h)), nm, b); C.push(w([[0x02014b50, 4], [20, 2]].concat(h, [[0, 2], [0, 2], [0, 2], [0, 4], [off, 4]])), nm); off += 30 + nm.length + b.length; n++;
    });
    const cs = C.reduce((a, b) => a + b.length, 0);
    return new Blob(P.concat(C, [w([[0x06054b50, 4], [0, 2], [0, 2], [n, 2], [n, 2], [cs, 4], [off, 4], [0, 2]])]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const X = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** Đơn → Blob .xlsx, bố cục theo bảng "VPP Mới": nhà cung cấp + địa chỉ nhận, TỔNG, STT · Tên hàng · ĐVT · Đơn giá · Số Lượng Đặt · Thành Tiền, chia theo nhóm */
  function xlsx(o) {
    const SS = [], si = s => { s = String(s == null ? '' : s); let i = SS.indexOf(s); if (i < 0) i = SS.push(s) - 1; return i; };
    const R = [], M = [], c = 'ABCDEF', row = (ht, cells) => { const r = R.length + 1; R.push('<row r="' + r + '" ht="' + ht + '" customHeight="1">' + cells.map((x, i) => { if (!x) return ''; const a = ' r="' + c[i] + r + '" s="' + x[0] + '"', v = x[1]; return v === undefined ? '<c' + a + '/>' : typeof v === 'number' ? '<c' + a + '><v>' + v + '</v></c>' : v && v.f ? '<c' + a + '><f>' + v.f + '</f><v>' + v.v + '</v></c>' : '<c' + a + ' t="s"><v>' + si(v) + '</v></c>'; }).join('') + '</row>'); return r; };
    const C = o.cfg || {}, L = o.ct, tot = L.reduce((a, x) => a + x.sl * x.gia, 0), sl = L.reduce((a, x) => a + x.sl, 0), ng = vn(o.dat || Date.now());
    // s: 1 tiêu đề trắng · 2 nền đỏ chữ trắng · 3 vàng · 4 cam · 5 đầu bảng · 6 nhóm · 7 số giữa · 8 chữ trái · 9 chữ giữa · 10 tiền · 11 tiền đậm · 12 cam tiền · 13 ghi chú
    row(24, [[1, 'ĐMX 07 Lê Văn Hiến'], [1], [1, C.ncc ? 'Địa chỉ: ' + C.ncc : 'Nhà cung cấp VPP'], [1], [1], [1]]); M.push('A1:B1', 'C1:F1');
    row(24, [[1, C.dt ? 'ĐT : ' + C.dt : ''], [1], [2, C.nhan ? 'Địa chỉ nhận: ' + C.nhan : ''], [2], [2], [2]]); M.push('A2:B2', 'C2:F2');
    const g = []; L.forEach(x => { let y = g.find(z => z.n === x.nhom); if (!y) g.push(y = { n: x.nhom, l: [] }); y.l.push(x); });
    const last = 4 + g.length + L.length;
    row(30, [[3, 'ĐƠN ĐẶT HÀNG THÁNG ' + (+o.ky.slice(5)) + '/' + o.ky.slice(0, 4)], [3], [3], [4, 'TỔNG'], [4, { f: 'SUM(E5:E' + last + ')', v: sl }], [12, { f: 'SUM(F5:F' + last + ')', v: tot }]]); M.push('A3:C3');
    row(24, ['STT', 'Tên hàng', 'ĐVT', 'Đơn giá', 'Số Lượng Đặt', 'Thành Tiền'].map(x => [5, x]));
    let i = 0;
    g.forEach(y => { const r = row(22, [[6, y.n || 'Khác'], [6], [6], [6], [6], [6]]); M.push('A' + r + ':F' + r); y.l.forEach(x => { const k = R.length + 1; row(20, [[7, ++i], [8, x.ten], [9, x.dvt], [10, x.gia], [7, x.sl], [11, { f: 'E' + k + '*D' + k, v: x.sl * x.gia }]]); }); });
    const r = row(22, [[13, 'Ngày đặt: ' + ng.slice(8, 10) + '/' + ng.slice(5, 7) + '/' + ng.slice(0, 4) + (o.dat_by ? ' · Người đặt: ' + o.dat_by : '') + (o.ghi ? ' · Ghi chú: ' + o.ghi : '')], [13], [13], [13], [13], [13]]); M.push('A' + r + ':F' + r);
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', ns = 'xmlns="' + NS + 'spreadsheetml/2006/main"', rel = NS + 'officeDocument/2006/relationships', ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const f = (sz, b, col) => '<font>' + (b ? '<b/>' : '') + '<sz val="' + sz + '"/><color rgb="' + (col || 'FF000000') + '"/><name val="Arial"/><family val="2"/></font>', fi = x => '<fill><patternFill patternType="solid"><fgColor rgb="' + x + '"/><bgColor indexed="64"/></patternFill></fill>', bd = ['left', 'right', 'top', 'bottom'].map(x => '<' + x + ' style="thin"><color rgb="FF9AA3B2"/></' + x + '>').join('');
    const xf = (fo, fl, bo, nu, h, wr) => '<xf numFmtId="' + nu + '" fontId="' + fo + '" fillId="' + fl + '" borderId="' + bo + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' + h + '" vertical="center"' + (wr ? ' wrapText="1"' : '') + '/></xf>';
    return zip({
      '[Content_Types].xml': H + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + ct + 'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + ct + 'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="' + ct + 'styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="' + ct + 'sharedStrings+xml"/></Types>',
      '_rels/.rels': H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': H + '<workbook ' + ns + ' xmlns:r="' + rel + '"><sheets><sheet name="Don VPP" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + rel + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + rel + '/styles" Target="styles.xml"/><Relationship Id="rId3" Type="' + rel + '/sharedStrings" Target="sharedStrings.xml"/></Relationships>',
      'xl/styles.xml': H + '<styleSheet ' + ns + '><fonts count="6">' + f(11) + f(12, 1) + f(12, 1, 'FFFFFFFF') + f(16, 1) + f(12) + f(11, 0, 'FF475569') + '</fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + fi('FFFF0000') + fi('FFFFFF00') + fi('FFFF9900') + fi('FF687887') + fi('FFE8EDF3') + '</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' + bd + '<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="14">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' + xf(1, 0, 1, 0, 'center', 1) + xf(2, 2, 1, 0, 'center', 1) + xf(3, 3, 1, 0, 'center') + xf(1, 4, 1, 3, 'center') + xf(2, 5, 1, 0, 'center') + xf(1, 6, 1, 0, 'left') + xf(4, 0, 1, 3, 'center') + xf(4, 0, 1, 0, 'left', 1) + xf(4, 0, 1, 0, 'center') + xf(4, 0, 1, 3, 'right') + xf(1, 0, 1, 3, 'right') + xf(1, 4, 1, 3, 'right') + xf(5, 0, 0, 0, 'left', 1) +
        '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
      'xl/worksheets/sheet1.xml': H + '<worksheet ' + ns + '><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:F' + R.length + '"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols><col min="1" max="1" width="7" customWidth="1"/><col min="2" max="2" width="48" customWidth="1"/><col min="3" max="3" width="10" customWidth="1"/><col min="4" max="4" width="13" customWidth="1"/><col min="5" max="5" width="17" customWidth="1"/><col min="6" max="6" width="17" customWidth="1"/></cols><sheetData>' + R.join('') + '</sheetData><mergeCells count="' + M.length + '">' + M.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>',
      'xl/sharedStrings.xml': H + '<sst ' + ns + ' uniqueCount="' + SS.length + '">' + SS.map(s => '<si><t xml:space="preserve">' + X(s) + '</t></si>').join('') + '</sst>'
    });
  }
  const tenFile = o => 'Don VPP 1896 T' + o.ky.slice(5) + '-' + o.ky.slice(0, 4) + '.xlsx';
  function tai(o) { const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(o)); a.download = tenFile(o); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  const phone = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  /** Điện thoại: mở bảng chia sẻ (Zalo, mail…) · máy tính: tải file về */
  async function gui(o) {
    const f = new File([xlsx(o)], tenFile(o), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if (phone() && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') return toast('Bấm "Gửi file Excel" để gửi'); } }
    tai(o); toast('Đã tải file Excel');
  }

  /* ================= Màn đặt hàng ================= */
  const slOf = id => { const c = D.d.don.ct.find(x => x.sp === id); return c ? c.sl : 0; };
  const spOf = id => D.d.sp.find(x => x.id === id);
  const tong = () => D.d.don.ct.reduce((a, c) => { const s = spOf(c.sp); return a + (s ? s.gia * c.sl : 0); }, 0);
  const conDm = s => s.dm ? Math.max(0, s.dm - (D.d.dung.sp[s.id] || 0)) : 0;
  /* Mỗi nhóm 1 màu theo thứ tự trong danh mục: [màu chính, màu chữ trên nền tối] */
  const MAU = [['#C2410C', '#FDBA74'], ['#6D28D9', '#C4B5FD'], ['#A16207', '#FCD34D'], ['#0369A1', '#7DD3FC'], ['#4338CA', '#A5B4FC'], ['#047857', '#6EE7B7'], ['#BE185D', '#F9A8D4'], ['#4D7C0F', '#BEF264'], ['#0E7490', '#67E8F9'], ['#86198F', '#F0ABFC'], ['#475569', '#CBD5E1']];
  /* Hàng nhóm hình tròn: [nhận tên nhóm, tên ngắn, món làm hình đại diện]; nhóm lạ thì lấy phần đầu tên + món đầu tiên có hình */
  const NGAN = [[/dao/, 'Dao, kéo', /^keo cat/], [/ghim/, 'Kim, kẹp', /^kep buom/], [/tay rua/, 'Tẩy rửa', /rua kinh/], [/bia cong|bao thu/, 'Bìa hồ sơ', /^bia cong/], [/bang keo/, 'Băng keo', /^bang keo trong/], [/giay/, 'Giấy', /a4 plus/], [/but/, 'Bút', /^but long kim/], [/ve sinh/, 'Dụng cụ VS', /^xo nhua/], [/mang/, 'Màng quấn', /khong hop/], [/bao/, 'Bao, túi', /zipper/], [/khac/, 'VPP khác', /^gom/]];
  const nhoms = () => [...new Set(D.d.sp.map(s => s.nhom))];
  const mau = nh => { const m = MAU[Math.max(0, nhoms().indexOf(nh)) % MAU.length]; return '--c:' + m[0] + ';--t:' + m[0] + '1C;--d:' + m[1] + ';--u:' + m[1] + '26'; };
  const anhU = (k, l) => '/api/vpp/anh?k=' + encodeURIComponent(k) + (l ? '&l=1' : '');
  const anhI = (k, eager) => k ? '<img alt="" decoding="async"' + (eager ? '' : ' loading="lazy"') + ' src="' + anhU(k) + '">' : ic('cam');
  /** Ô hình nhỏ: có hình thì chạm để xem lớn; chưa có thì quản lý chạm để chụp */
  const oHinh = (id, k, ten, sua) => { const a = ' class="vp5-i' + (k ? '' : ' no') + '" data-hinh="' + id + '" data-k="' + esc(k || '') + '" data-ten="' + esc(ten) + '"'; return k || sua ? '<button type="button"' + a + ' aria-label="' + (k ? 'Xem hình ' : 'Thêm hình ') + esc(ten) + '">' + anhI(k) + '</button>' : '<span' + a + '>' + anhI() + '</span>'; };
  document.addEventListener('error', e => { const i = e.target, p = i && i.tagName === 'IMG' && i.closest('.vp5-i,.vp5-st i'); if (p) { p.classList.add('no'); p.innerHTML = ic('cam'); } }, true);
  /** Đổi hình ở mọi chỗ đang hiện món này */
  function hinhUp(id, k) {
    const s = D.d && spOf(id); if (s) s.anh = k;
    document.querySelectorAll('.vp5-i[data-hinh="' + id + '"]').forEach(x => { const w = document.createElement('div'); w.innerHTML = oHinh(id, k, x.dataset.ten, D.d && D.d.ql); x.replaceWith(w.firstChild); });
    const st = MAIN && MAIN.body.querySelector('#vpS'); if (st) { const y = st.scrollLeft; st.innerHTML = stripHtml(); st.scrollLeft = y; spy(); }
  }
  function chonHinh(id, after) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = async () => {
      const f = i.files[0]; i.remove(); if (!f) return; toast('Đang lưu hình');
      try { const r = await J('/api/vpp/anh', { sp: id, nho: await window.compress(f, 240, .78), lon: await window.compress(f, 800, .8) }); hinhUp(id, r.anh); toast('Đã lưu hình'); if (after) after(r.anh); } catch (e) { toast(e && e.message || 'Không đọc được ảnh này.', 'err'); }
    };
    i.click();
  }
  function hinhSheet(id, k, ten) {
    const ql = !!(D.d && D.d.ql && spOf(id)), s = A().sheet({ title: ten, full: false, html: '<img class="vp5-l" alt="' + esc(ten) + '"><p class="qs-sm" style="text-align:center;margin:10px 0 0">Hình minh hoạ, hàng giao có thể khác hãng hoặc khác màu.</p>' + (ql ? '<div class="qs-2" style="margin:14px 0 0"><button type="button" class="a3-btn" data-x="doi">' + ic('cam') + 'Đổi hình</button><button type="button" class="a3-btn sec" data-x="bo">Bỏ hình</button></div>' : '') });
    const im = s.body.querySelector('img'), ve = q => { im.style.backgroundImage = 'url("' + anhU(q) + '")'; im.src = anhU(q, 1); }; ve(k);
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'doi') return chonHinh(id, ve);
      if (await window.ask({ t: 'Bỏ hình của món này?', d: ten + ' sẽ hiện biểu tượng máy ảnh đến khi có hình mới.', ok: 'Bỏ hình' })) run(b, async () => { await J('/api/vpp/anh', { sp: id, xoa: 1 }); hinhUp(id, null); s.close(); toast('Đã bỏ hình'); });
    });
  }
  /** Bấm vào ô hình ở bất kỳ bảng nào; trả true nếu đã xử lý */
  const bamHinh = e => { const x = e.target.closest('button.vp5-i'); if (!x) return false; const id = +x.dataset.hinh; x.dataset.k ? hinhSheet(id, x.dataset.k, x.dataset.ten) : chonHinh(id); return true; };
  const chuaDm = () => D.d.ql && !D.d.cfg.tong && !D.d.sp.some(s => s.dm);   // quản lý chưa đặt định mức nào → dòng nhắc vàng
  function heroHtml() {
    const d = D.d, t = tong(), da = d.dung.tien, mx = d.cfg.tong, p = mx ? Math.min(100, (t + da) / mx * 100) : 0;
    const x = (mx ? 'Còn ' + tien(Math.max(0, mx - t - da)) + ' trong ' + tien(mx) + '/tháng' : da ? 'Chưa đặt định mức tháng' : '') + (da ? (mx ? ', đã' : '. Đã') + ' đặt ' + tien(da) : '');
    return '<div class="vp5-hr"><p><small>Đơn đang gom · ' + kyT(d.ky) + '</small><b>' + tien(t) + '</b></p>' + (mx ? '<div class="vp5-bar"><i class="' + (t + da >= mx ? 'r' : '') + '" style="width:' + p + '%"></i></div>' : '') +
      (x || d.ql && !chuaDm() ? '<p><small>' + (x || 'Chưa đặt định mức tháng') + '</small>' + (d.ql ? '<button type="button" data-vp="dm">Danh mục, định mức</button>' : '') + '</p>' : '') + '</div>';
  }
  const giaHtml = s => { const n = slOf(s.id), da = D.d.dung.sp[s.id] || 0, c = D.d.don.ct.find(x => x.sp === s.id); return '<em>' + tien(s.gia) + '</em>/' + esc(s.dvt.toLowerCase()) + (s.dm ? ' · tối đa ' + s.dm + '/tháng' + (da ? ', đã đặt ' + da : '') : da ? ' · tháng này đã đặt ' + da : '') + (n && c && c.by && c.by !== D.d.me ? ' · ' + esc(c.by) + ' ghi' : ''); };
  const hetDm = s => !!(s.dm && slOf(s.id) >= conDm(s) || s.an);
  function stepHtml(s) {
    const n = slOf(s.id);
    return '<div class="vp5-r vp5-g' + (n ? ' vp5-on' : '') + '" style="' + mau(s.nhom) + '" data-sp="' + s.id + '">' + oHinh(s.id, s.anh, s.ten, D.d.ql) + '<span class="qs-t"><b>' + esc(s.ten) + '</b><small>' + giaHtml(s) + '</small></span>' +
      '<span class="vp5-s"><button type="button" data-n="-1" aria-label="Bớt ' + esc(s.ten) + '">−</button><input inputmode="numeric" autocomplete="off" aria-label="Số lượng ' + esc(s.ten) + '" value="' + n + '"><button type="button" data-n="1" aria-label="Thêm ' + esc(s.ten) + '"' + (hetDm(s) ? ' disabled' : '') + '>+</button></span></div>';
  }
  const byNhom = l => { const g = []; l.forEach(s => { let y = g.find(z => z.n === s.nhom); if (!y) g.push(y = { n: s.nhom, l: [] }); y.l.push(s); }); return g; };
  const demT = g => { const n = g.l.filter(s => slOf(s.id)).length; return n ? 'Đang đặt ' + n : g.l.length + ' món'; };
  const nhomHtml = g => '<div class="vp5-c vp5-g" style="' + mau(g.n) + '" data-nh="' + esc(g.n) + '"><h3 class="vp5-h"><span>' + esc(g.n || 'Khác') + '</span><em>' + demT(g) + '</em></h3>' + g.l.map(stepHtml).join('') + '</div>';
  const spMo = () => D.d.sp.filter(s => !s.an);
  function stripHtml() {
    return byNhom(spMo()).map(g => {
      const k = key(g.n), N = NGAN.find(x => x[0].test(k)), co = g.l.filter(s => s.anh), dd = N && co.find(s => N[2].test(key(s.ten))) || co[0];
      return '<button type="button" class="vp5-g" style="' + mau(g.n) + '" data-nhay="' + esc(g.n) + '"><i>' + anhI(dd && dd.anh, 1) + '</i>' + esc(N ? N[1] : (g.n || 'Khác').split(/[,\-–]/)[0].trim()) + '</button>';
    }).join('');
  }
  function dsHtml() {
    const q = key(D.q).trim(), l = spMo().filter(s => !q || q.split(/\s+/).every(w => key(s.ten).indexOf(w) >= 0));
    if (!l.length) return '<div class="a3-empty">' + ic('box') + 'Không có món nào khớp.</div>';
    return q ? '<div class="vp5-c">' + l.map(stepHtml).join('') + '</div>' : byNhom(l).map(nhomHtml).join('');
  }
  const barHtml = () => { const n = D.d.don.ct.filter(c => c.sl).length; return '<span><small>' + n + ' món trong đơn</small><b>' + tien(tong()) + '</b></span><button type="button" data-vp="seg" data-s="don">Xem đơn</button>'; };
  function donHtml() {
    const d = D.d, l = d.sp.filter(s => slOf(s.id));
    if (!l.length) return '<div class="a3-empty">' + ic('box') + 'Đơn chưa có món nào.<br>Sang mục Chọn món để thêm.</div>';
    return byNhom(l).map(nhomHtml).join('') +
      (d.chot ? '<label class="a3-lb">Ghi chú cho nhà cung cấp (không bắt buộc)</label><input class="a3-in" id="vpG" maxlength="200" autocomplete="off" placeholder="VD: Giao trước 10 giờ"><div class="vp5-ft"><button type="button" class="a3-btn" data-vp="chot">' + ic('check') + 'Chốt đơn, xuất Excel</button></div>' : '<p class="qs-sm">Quản lý' + ' hoặc thủ quỹ chốt đơn khi đủ món.</p>');
  }
  const ST = { dat: ['Chờ giao', 'y'], xong: ['Đã nhận', 'g'], huy: ['Đã huỷ', ''] };
  const cuHtml = () => D.d.cu.length ? '<div class="qs-c">' + D.d.cu.map(o => '<button type="button" class="qs-g" data-vp="don" data-id="' + o.id + '"><span class="qs-t"><b>Đơn ' + kyT(o.ky) + '</b><small>' + esc(o.dat_by) + ' chốt ' + gio(o.dat) + '</small></span><span class="qs-r"><span class="qs-v">' + tien(o.nhan != null ? o.nhan : o.tong) + '</span><span class="qs-p ' + ST[o.st][1] + '">' + ST[o.st][0] + '</span></span></button>').join('') + '</div>' : '<div class="a3-empty">' + ic('box') + 'Chưa có đơn nào đã đặt.</div>';
  let MAIN = null;
  function mainHtml() {
    const d = D.d;
    if (!d.sp.length) return '<div class="a3-empty">' + ic('box') + 'Chưa có danh mục VPP.</div>' + (d.ql ? '<button type="button" class="a3-btn" data-vp="nap">Nạp từ Sheet VPP Mới</button>' : '');
    const n = d.don.ct.filter(c => c.sl).length, w = d.cu.filter(o => o.st === 'dat').length;
    return '<div id="vpH">' + heroHtml() + '</div>' + (chuaDm() ? '<button type="button" class="qs-al" data-vp="dm">' + ic('alert') + '<span>Chưa đặt định mức tối đa. Đặt ở đây.</span>' + ic('chev') + '</button>' : '') +
      '<div class="a3-seg" style="position:static">' + [['dat', 'Chọn món'], ['don', 'Trong đơn' + (n ? ' (' + n + ')' : '')], ['cu', 'Đã đặt' + (w ? '<em>' + w + '</em>' : '')]].map(s => '<button type="button" data-vp="seg" data-s="' + s[0] + '" class="' + (D.seg === s[0] ? 'on' : '') + '">' + s[1] + '</button>').join('') + '</div>' +
      (D.seg === 'dat' ? '<div class="vp5-top"><input class="a3-in" id="vpQ" type="search" autocomplete="off" placeholder="Tìm: bút, giấy A4, băng keo…" value="' + esc(D.q) + '"><div class="vp5-st" id="vpS"' + (D.q.trim() ? ' hidden' : '') + '>' + stripHtml() + '</div></div><div id="vpL">' + dsHtml() + '</div><div class="vp5-bt" id="vpB"' + (n ? '' : ' hidden') + '>' + barHtml() + '</div>' : D.seg === 'don' ? '<div id="vpL">' + donHtml() + '</div>' : cuHtml());
  }
  const load = async () => D.d = await J('/api/vpp');
  const draw = () => { if (!MAIN) return; const B = MAIN.body, y = B.scrollTop, st = B.querySelector('#vpS'), x0 = st ? st.scrollLeft : 0, g = B.querySelector('#vpG'), v = g && g.value; B.innerHTML = mainHtml(); B.scrollTop = y; const st2 = B.querySelector('#vpS'); if (st2) st2.scrollLeft = x0; spy(); if (v) { const x = MAIN.body.querySelector('#vpG'); if (x) x.value = v; } };
  /* Cuộn tới nhóm nào thì hình tròn nhóm đó sáng lên; chạm hình tròn thì nhảy tới nhóm */
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches; let khoa = 0;
  const duoi = () => { const t = MAIN.body.querySelector('.vp5-top'); return t ? t.offsetHeight + 6 : 0; };
  function sang(st, b, em) { if (!b || b.classList.contains('on')) return; st.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); const l = b.offsetLeft - st.offsetLeft - (st.clientWidth - b.offsetWidth) / 2; st.scrollTo({ left: Math.max(0, l), behavior: em && !RM() ? 'smooth' : 'auto' }); }
  function spy(em) {
    const st = MAIN && MAIN.body.querySelector('#vpS'); if (!st || st.hidden || Date.now() < khoa) return;
    const y = MAIN.body.getBoundingClientRect().top + duoi() + 60, L = [...MAIN.body.querySelectorAll('#vpL [data-nh]')]; let i = 0; L.forEach((g, j) => { if (g.getBoundingClientRect().top <= y) i = j; });
    if (MAIN.body.scrollTop > 40 && MAIN.body.scrollTop + MAIN.body.clientHeight >= MAIN.body.scrollHeight - 4) i = L.length - 1;
    sang(st, st.children[i], em);
  }
  function nhay(b) {
    const B = MAIN.body, g = [...B.querySelectorAll('#vpL [data-nh]')].find(x => x.dataset.nh === b.dataset.nhay); if (!g) return;
    const y = B.scrollTop + g.getBoundingClientRect().top - B.getBoundingClientRect().top - duoi(), xa = Math.abs(y - B.scrollTop) > 2400;
    khoa = Date.now() + (xa || RM() ? 120 : 700); sang(b.parentNode, b, 1); B.scrollTo({ top: y, behavior: xa || RM() ? 'auto' : 'smooth' });
  }
  const reload = () => load().then(draw).catch(e => toast(e.message, 'err'));
  /** Đổi số lượng: hiện ngay, gom các lần bấm liền nhau rồi mới gửi (mỗi món 1 lượt gửi) */
  const PD = {};
  function dat(id, n) {
    const s = spOf(id), ct = D.d.don.ct; let c = ct.find(x => x.sp === id);
    n = Math.max(0, Math.min(9999, Math.round(n) || 0));
    if (s.dm && n > conDm(s)) { n = conDm(s); toast(s.ten + ' tối đa ' + s.dm + '/tháng', 'err'); }
    const p = PD[id] = PD[id] || { cu: slOf(id) };
    if (!c) ct.push(c = { sp: id, sl: 0, by: D.d.me }); c.sl = n; c.by = D.d.me;
    paint(id); clearTimeout(p.t); p.t = setTimeout(() => send(id), 450);
  }
  async function send(id) {
    const p = PD[id]; if (!p) return; if (p.bz) { p.lai = 1; return; } p.bz = 1; D.cho++; const sl = slOf(id);
    try { if (sl !== p.cu) { await J('/api/vpp/sl', { sp: id, sl, cu: p.cu }); p.cu = sl; } } catch (e) { toast(e.message, 'err'); const c = D.d.don.ct.find(x => x.sp === id); if (c) c.sl = p.cu; clearTimeout(p.t); delete PD[id]; D.cho--; await reload(); return; }
    D.cho--; p.bz = 0; if (p.lai || slOf(id) !== p.cu) { p.lai = 0; return send(id); } delete PD[id];
  }
  const guiHet = async () => { for (const id of Object.keys(PD)) { clearTimeout(PD[id].t); await send(+id); } for (let i = 0; i < 40 && Object.keys(PD).length; i++) await new Promise(r => setTimeout(r, 100)); };
  /** Cập nhật tại chỗ (không vẽ lại cả dòng để hình khỏi nháy) */
  function paint(id) {
    if (!MAIN) return; const B = MAIN.body, h = B.querySelector('#vpH'), s = spOf(id), sl = slOf(id); if (h) h.innerHTML = heroHtml();
    B.querySelectorAll('[data-sp="' + id + '"]').forEach(r => { const i = r.querySelector('input'); r.classList.toggle('vp5-on', !!sl); if (i !== document.activeElement) i.value = sl; r.querySelector('[data-n="1"]').disabled = hetDm(s); r.querySelector('.qs-t small').innerHTML = giaHtml(s); });
    B.querySelectorAll('[data-nh]').forEach(g => { if (g.dataset.nh === s.nhom) g.querySelector('.vp5-h em').textContent = demT({ l: D.seg === 'don' ? [...g.querySelectorAll('[data-sp]')].map(r => spOf(+r.dataset.sp)) : spMo().filter(x => x.nhom === s.nhom) }); });
    const n = D.d.don.ct.filter(c => c.sl).length, b = B.querySelector('.a3-seg [data-s="don"]'), t = B.querySelector('#vpB'); if (b) b.textContent = 'Trong đơn' + (n ? ' (' + n + ')' : ''); if (t) { t.hidden = !n; t.innerHTML = barHtml(); }
  }
  async function open(id) {
    css();
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); if (id) donSheet(id); return; }
    D.seg = 'dat'; D.q = '';
    const s = A().sheet({ title: 'Đặt VPP', html: '<div class="sk" style="height:130px"></div>', onClose: () => { clearInterval(tm); guiHet(); if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s;
    s.body.addEventListener('input', e => {
      if (e.target.id !== 'vpQ') return; D.q = e.target.value; const B = s.body, t = B.querySelector('.vp5-top'), seg = B.querySelector('.a3-seg'); B.querySelector('#vpL').innerHTML = dsHtml(); B.querySelector('#vpS').hidden = !!D.q.trim();
      const y = B.scrollTop + seg.getBoundingClientRect().bottom - B.getBoundingClientRect().top + 8; if (t && B.scrollTop > y) B.scrollTop = y; spy();
    });
    let ra = 0; s.body.addEventListener('scroll', () => { if (!ra) ra = requestAnimationFrame(() => { ra = 0; spy(1); }); }, { passive: true });
    s.body.addEventListener('touchstart', e => { if (e.target.closest('.vp5-st')) e.stopPropagation(); }, { capture: true, passive: true });   // vuốt ngang hàng nhóm không kéo bảng xuống
    s.body.addEventListener('focusin', e => { if (e.target.closest('.vp5-s') && e.target.tagName === 'INPUT') e.target.select(); });
    s.body.addEventListener('change', e => { const r = e.target.closest('[data-sp]'); if (r && e.target.tagName === 'INPUT') { const el = e.target; el.blur(); dat(+r.dataset.sp, num(el.value)); } });
    s.body.addEventListener('click', click);
    const tm = setInterval(() => { if (!document.hidden && !Object.keys(PD).length && !(document.activeElement && s.body.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) { const o = JSON.stringify(D.d); load().then(d => { if (JSON.stringify(d) !== o) draw(); }).catch(() => {}); } }, 30000);
    if (id) donSheet(id);
    try { await load(); draw(); } catch (e) { err(s.body, e); }
  }
  function click(e) {
    if (bamHinh(e)) return; const nb = e.target.closest('[data-nhay]'); if (nb) return nhay(nb);
    const st = e.target.closest('.vp5-s [data-n]'); if (st) { const id = +st.closest('[data-sp]').dataset.sp; return dat(id, slOf(id) + +st.dataset.n); }
    const b = e.target.closest('[data-vp]'); if (!b) return; const a = b.dataset.vp;
    if (a === 'seg') { D.seg = b.dataset.s; draw(); MAIN.body.scrollTop = 0; return; }
    if (a === 'don') return donSheet(b.dataset.id);
    if (a === 'dm') return dmSheet();
    if (a === 'nap') return nap(b, reload);
    if (a === 'chot') return run(b, async () => {
      await guiHet(); const n = D.d.don.ct.filter(c => c.sl).length, t = tong(), ghi = MAIN.body.querySelector('#vpG').value;
      if (!(await window.ask({ t: 'Chốt đơn ' + n + ' món, ' + tien(t) + '?', d: 'App xuất file Excel để gửi nhà cung cấp. Chưa giao thì vẫn mở lại sửa được.', ok: 'Chốt đơn' }))) return;
      try { const r = await J('/api/vpp/chot', { id: D.d.don.id, tong: t, ghi }); D.seg = 'cu'; await reload(); donSheet(r.id, true); } catch (er) { await reload(); throw er; }
    });
  }
  const nap = (b, after) => run(b, async () => { const r = await J('/api/vpp/nap', {}); toast(r.moi === r.n ? 'Đã nạp ' + r.n + ' món' : 'Đã cập nhật: ' + r.moi + ' món mới, ' + r.gia + ' món đổi giá'); await after(); });

  /* ================= Đơn đã chốt ================= */
  function donSheet(id, moi) {
    const s = A().sheet({ title: 'Đơn VPP', html: '<div class="sk" style="height:200px"></div>', onClose: () => { if (doi) reload(); fresh(); } }); let o = null, doi = false;
    const show = () => {
      const lech = o.st === 'xong' ? o.ct.filter(c => c.nhan !== c.sl) : [];
      s.title('Đơn VPP ' + kyT(o.ky));
      s.body.innerHTML = '<div class="qs-big"><b>' + tien(o.nhan != null ? o.nhan : o.tong) + '</b><span class="qs-p ' + ST[o.st][1] + '">' + ST[o.st][0] + (lech.length ? ' · lệch ' + lech.length + ' món' : '') + '</span></div>' +
        (o.st !== 'huy' ? '<button type="button" class="a3-btn" data-x="gui">' + ic('send') + (phone() ? 'Gửi file Excel' : 'Tải file Excel') + '</button>' : '') + (o.st === 'dat' ? '<button type="button" class="a3-btn sec" data-x="nhan" style="margin-top:8px">' + ic('box') + 'Đã nhận hàng</button>' : '') +
        (o.st === 'xong' && o.chot && window.QST ? '<button type="button" class="a3-btn sec" data-x="chi" style="margin-top:8px">' + ic('cash') + 'Nhập khoản chi vào Quỹ ST</button>' : '') +
        '<div class="qs-h"><h3>' + o.ct.length + ' món</h3></div><div class="qs-c">' + o.ct.map(c => '<div class="qs-g">' + oHinh(c.sp, c.anh, c.ten) + '<span class="qs-t"><b>' + esc(c.ten) + '</b><small>' + tien(c.gia) + '/' + esc(c.dvt.toLowerCase()) + (c.by_ ? ' · ' + esc(c.by_) + ' ghi' : '') + '</small></span><span class="qs-r"><span class="qs-v' + (o.st === 'xong' && c.nhan !== c.sl ? ' r' : '') + '">' + (o.st === 'xong' && c.nhan !== c.sl ? c.nhan + '/' + c.sl : c.sl) + '</span><small style="font-size:12.5px;color:var(--a-mut)">' + tien((o.st === 'xong' ? c.nhan : c.sl) * c.gia) + '</small></span></div>').join('') + '</div>' +
        (o.ghi ? '<p class="qs-sm">Ghi chú: ' + esc(o.ghi) + '</p>' : '') + (o.st === 'dat' && o.chot ? '<div class="a3-chips" style="margin-bottom:12px"><button type="button" class="a3-chip" data-x="molai" style="min-height:44px">Mở lại để sửa</button><button type="button" class="a3-chip" data-x="huy" style="min-height:44px;color:var(--a-red)">Huỷ đơn</button></div>' : '') +
        '<ul class="qs-ls">' + o.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>';
    };
    const get = async () => { o = await J('/api/vpp/don?id=' + encodeURIComponent(id)); show(); };
    s.body.addEventListener('click', async e => {
      if (bamHinh(e)) return; const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x;
      if (a === 'gui') return gui(o);
      if (a === 'nhan') return nhanSheet(o, async () => { doi = true; await get(); });
      if (a === 'chi') { s.close(); return setTimeout(() => QST.chiVpp({ muc: 'Văn phòng phẩm', nd: 'Đơn VPP ' + kyT(o.ky), tien: o.nhan }).catch(er => toast(er.message, 'err')), 250); }
      if (a === 'molai') { if (await window.ask({ t: 'Mở lại đơn để sửa?', d: 'Nếu đã gửi file cho nhà cung cấp thì phải gửi lại file mới.', ok: 'Mở lại' })) run(b, async () => { await J('/api/vpp/act', { id, a }); D.seg = 'don'; doi = true; s.close(); }); return; }
      if (a === 'huy') { const h = A().sheet({ title: 'Huỷ đơn', full: false, html: '<label class="a3-lb">Lý do huỷ</label><textarea class="a3-ta" style="min-height:80px"></textarea><button type="button" class="a3-btn red" style="margin-top:16px">Huỷ đơn</button>' }); h.body.querySelector('button').onclick = ev => run(ev.currentTarget, async () => { await J('/api/vpp/act', { id, a, ly: h.body.querySelector('textarea').value }); h.close(); doi = true; await get(); }); }
    });
    get().then(() => { if (moi) gui(o); }).catch(e => err(s.body, e));
  }
  function nhanSheet(o, after) {
    const s = A().sheet({ title: 'Nhận hàng', html: '<p class="qs-sm">Đếm từng món. Món nào thiếu thì sửa lại số thực nhận.</p><div class="qs-c">' + o.ct.map(c => '<div class="qs-g">' + oHinh(c.sp, c.anh, c.ten) + '<span class="qs-t"><b>' + esc(c.ten) + '</b><small>Đặt ' + c.sl + ' ' + esc(c.dvt.toLowerCase()) + '</small></span><input class="a3-in vp5-dm" inputmode="numeric" data-n="' + c.sp + '" value="' + c.sl + '" aria-label="Số nhận ' + esc(c.ten) + '"></div>').join('') + '</div><label class="a3-lb">Ghi chú (không bắt buộc)</label><input class="a3-in" id="vnG" maxlength="200" autocomplete="off"><div class="vp5-ft"><button type="button" class="a3-btn" data-x>' + ic('check') + 'Xác nhận đã nhận</button></div>' });
    s.body.addEventListener('click', bamHinh);
    s.body.querySelector('[data-x]').onclick = e => run(e.currentTarget, async () => { await J('/api/vpp/act', { id: o.id, a: 'nhan', ct: [...s.body.querySelectorAll('[data-n]')].map(i => ({ sp: +i.dataset.n, nhan: num(i.value) })), ghi: s.body.querySelector('#vnG').value }); s.close(); if (window.UXFX) UXFX.ok('Đã nhận hàng'); await after(); });
  }

  /* ================= Danh mục + định mức (quản lý) ================= */
  function dmSheet() {
    const s = A().sheet({ title: 'Danh mục, định mức', html: '', onClose: reload }), C = D.d.cfg; let q = '';
    const ds = () => { const k = key(q).trim(); return byNhom(D.d.sp.filter(x => !k || k.split(/\s+/).every(w => key(x.ten).indexOf(w) >= 0))).map(g => '<div class="vp5-c vp5-g" style="' + mau(g.n) + '"><h3 class="vp5-h"><span>' + esc(g.n || 'Khác') + '</span></h3>' + g.l.map(x => '<div class="qs-g">' + oHinh(x.id, x.anh, x.ten, 1) + '<button type="button" class="qs-t" data-sua="' + x.id + '" style="text-align:left;color:inherit;min-height:44px"><b>' + esc(x.ten) + (x.an ? ' (ẩn)' : '') + '</b><small>' + tien(x.gia) + '/' + esc(x.dvt.toLowerCase()) + '</small></button><input class="a3-in vp5-dm" inputmode="numeric" autocomplete="off" data-dm="' + x.id + '" placeholder="–" value="' + (x.dm || '') + '" aria-label="Tối đa ' + esc(x.ten) + '"></div>').join('') + '</div>').join('') || '<div class="a3-empty">Không có món nào khớp.</div>'; };
    const show = () => {
      s.body.innerHTML = '<div class="a3c"><h4>Tối đa mỗi tháng</h4><p class="a3-mu" style="margin:0 0 8px">Tổng tiền VPP cả siêu thị. Để trống là không giới hạn.</p><input class="a3-in" data-tien id="vcT" inputmode="numeric" autocomplete="off" placeholder="VD: 1.200.000" value="' + (C.tong ? dot(C.tong) : '') + '" style="font-weight:800;font-size:18px"><details class="vp5-d" style="margin-top:6px"><summary class="qs-g" style="padding:0;min-height:44px"><span class="qs-t"><b style="font-size:14px">Thông tin in trên file Excel</b></span>' + ic('chev') + '</summary><label class="a3-lb">Địa chỉ nhà cung cấp</label><input class="a3-in" id="vcN" value="' + esc(C.ncc) + '"><label class="a3-lb">Điện thoại nhà cung cấp</label><input class="a3-in" id="vcD" value="' + esc(C.dt) + '"><label class="a3-lb">Địa chỉ nhận hàng</label><input class="a3-in" id="vcA" value="' + esc(C.nhan) + '"></details><button type="button" class="a3-btn" data-x="cfg" style="margin-top:12px">Lưu</button></div>' +
        '<div class="qs-2"><button type="button" class="a3-btn sec" data-x="them">' + ic('plus') + 'Thêm món</button><button type="button" class="a3-btn sec" data-x="nap">Cập nhật giá từ Sheet</button></div>' +
        '<div class="qs-h"><h3>Tối đa từng món / tháng</h3></div><p class="qs-sm">Gõ số vào ô bên phải, tự lưu. Trống là không giới hạn. Chạm tên để sửa giá hoặc ẩn món, chạm hình để đổi hình.</p><div class="vp5-q"><input class="a3-in" id="vcQ" type="search" autocomplete="off" placeholder="Tìm món" value="' + esc(q) + '"></div><div id="vcL">' + ds() + '</div>';
    };
    s.body.addEventListener('input', e => { if (e.target.id === 'vcQ') { q = e.target.value; s.body.querySelector('#vcL').innerHTML = ds(); } });
    s.body.addEventListener('change', async e => { const i = e.target; if (!i.dataset.dm) return; const x = spOf(+i.dataset.dm); try { x.dm = (await J('/api/vpp/sp', { id: x.id, dm: num(i.value) })).dm; i.value = x.dm || ''; toast('Đã lưu ' + x.ten + (x.dm ? ': tối đa ' + x.dm : ': không giới hạn')); } catch (er) { i.value = x.dm || ''; toast(er.message, 'err'); } });
    s.body.addEventListener('click', e => {
      if (bamHinh(e)) return; const v = i => s.body.querySelector(i).value, su = e.target.closest('[data-sua]'); if (su) return spSheet(spOf(+su.dataset.sua), again); const b = e.target.closest('[data-x]'); if (!b) return;
      if (b.dataset.x === 'cfg') return run(b, async () => { const o = { tong: num(v('#vcT')), ncc: v('#vcN'), dt: v('#vcD'), nhan: v('#vcA') }; await J('/api/vpp/cfg', o); Object.assign(C, o); toast('Đã lưu'); });
      if (b.dataset.x === 'them') return spSheet(null, again);
      if (b.dataset.x === 'nap') return nap(b, again);
    });
    const again = async () => { await load(); Object.assign(C, D.d.cfg); const y = s.body.scrollTop; show(); s.body.scrollTop = y; };
    show();
  }
  function spSheet(x, after) {
    const nh = [...new Set(D.d.sp.map(y => y.nhom))], s = A().sheet({ title: x ? 'Sửa món' : 'Thêm món', full: false, html: '<label class="a3-lb">Tên hàng</label><input class="a3-in" id="vsT" maxlength="160" value="' + esc(x ? x.ten : '') + '"><label class="a3-lb">Nhóm</label><select class="a3-sel" id="vsN">' + nh.map(n => '<option' + (x && x.nhom === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select><div class="qs-2" style="margin-top:12px"><label><span class="a3-lb">Đơn vị</span><input class="a3-in" id="vsD" maxlength="20" value="' + esc(x ? x.dvt : 'Cái') + '"></label><label><span class="a3-lb">Đơn giá</span><input class="a3-in" id="vsG" data-tien inputmode="numeric" value="' + (x ? dot(x.gia) : '') + '"></label></div><label class="a3-lb">Tối đa mỗi tháng (trống là không giới hạn)</label><input class="a3-in" id="vsM" inputmode="numeric" value="' + (x && x.dm || '') + '">' + (x ? '<label class="a3-row" style="margin-top:14px;min-height:44px"><span class="f1" style="font-weight:700">Cho đặt món này</span><input type="checkbox" class="a3-sw" id="vsA"' + (x.an ? '' : ' checked') + '></label>' : '') + '<button type="button" class="a3-btn" data-x style="margin-top:16px">Lưu</button>' });
    const v = i => s.body.querySelector(i).value;
    s.body.querySelector('[data-x]').onclick = e => run(e.currentTarget, async () => { await J('/api/vpp/sp', { id: x ? x.id : 0, ten: v('#vsT'), nhom: v('#vsN'), dvt: v('#vsD'), gia: num(v('#vsG')), dm: num(v('#vsM')), an: x ? !s.body.querySelector('#vsA').checked : 0 }); s.close(); toast('Đã lưu'); await after(); });
  }
  window.VPP5 = { open, xlsx };
})();
