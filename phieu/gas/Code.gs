/**
 * 🎟 PHIẾU MUA HÀNG — máy chủ (GAS tự tải file này từ GitHub qua Loader.gs)
 * Sheet "1896 EVENT", MỌI tab có dòng mã (mỗi tab = 1 nhóm trong hộp chọn):
 *   A: "Ngày 18/12/2026 : Mã Phiếu mua hàng 1 - dùng cho Bộ 3 hộp nhựa: GUTQ9KMIHC"  (anh dán)
 *   B: Trạng thái ("Đã lấy" / "Đã dùng (báo)" / trống)   C: Mã NV   D: Tên NV   E: Giờ lấy
 *   F: Lịch sử hoàn trả (tự ghi thêm mỗi lần hoàn)   G: Mã đơn hàng (01896SO + 11 số, VD 01896SO26120688765)
 *   H: Báo đã dùng (ai báo, lúc nào, ghi chú) — dòng bị báo tô đỏ, không phát lại
 * Hàm trang gọi phải tên appXxx.
 */
const APP_VER = '1.1.2';
const SHEET_NAME = '1896 EVENT';
const LLV_NAME = '58250 - QL LLV';
const TZ = 'Asia/Ho_Chi_Minh';
const DA_LAY = 'Đã lấy';
const DA_DUNG = 'Đã dùng (báo)';
const ADMIN_NV = '58250';   // nhập mã NV này = toàn quyền xem mã của mọi người
const DON_RE = /^01896SO\d{11}$/; // mã đơn hàng hợp lệ: 18 ký tự, VD 01896SO26120688765

function doGet() {
  const out = (typeof LOADER !== 'undefined' && LOADER && LOADER.html)
    ? HtmlService.createHtmlOutput(LOADER.html().replace('<head>', '<head><script>window.VIA_LOADER=1</script>'))
    : HtmlService.createHtmlOutputFromFile('Index');
  return out.setTitle('Phiếu mua hàng')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Chạy 1 lần trong trình soạn thảo để cấp quyền + kiểm tra. */
function caiDat() {
  const ss = ss_();
  const list = doc_(ss).rows;
  Logger.log('Sheet: ' + ss.getName() + ' — ' + list.length + ' mã, còn ' + list.filter(r => !r.lay).length);
  Logger.log('Nhân viên đọc được từ "' + LLV_NAME + '": ' + nv_(true).length);
}

/* ================= Dữ liệu ================= */
function props_() { return PropertiesService.getScriptProperties(); }

function ss_() {
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss) {
    const P = props_(), id = P.getProperty('SHEET_ID');
    if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
    if (!ss) {
      const it = DriveApp.getFilesByName(SHEET_NAME);
      while (it.hasNext()) {
        const f = it.next();
        if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); P.setProperty('SHEET_ID', f.getId()); break; }
      }
    }
  }
  if (!ss) throw new Error('Không tìm thấy Google Sheet "' + SHEET_NAME + '"');
  return ss;
}

/** Tách 1 dòng cột A → {ngay:'2026-12-18', stt, loai, ma}. */
function parse_(s) {
  s = String(s || '').trim();
  if (!s) return null;
  const i = s.lastIndexOf(':');
  if (i < 0) return null;
  const ma = s.slice(i + 1).trim().replace(/\s+/g, '');
  if (!/^[A-Za-z0-9-]{4,}$/.test(ma)) return null;
  const truoc = s.slice(0, i);
  if (!/phiếu mua hàng/i.test(truoc)) return null;   // chỉ nhận dòng mã phiếu, bỏ qua ghi chú
  const d = truoc.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  const ngay = d ? d[3] + '-' + ('0' + d[2]).slice(-2) + '-' + ('0' + d[1]).slice(-2) : '';
  const st = truoc.match(/phiếu mua hàng\s*(\d+)/i);
  const lo = truoc.match(/dùng cho\s*(.+)$/i);
  return { ngay: ngay, stt: st ? +st[1] : 0, loai: lo ? lo[1].trim() : 'Phiếu mua hàng', ma: ma };
}

function fmt_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'dd/MM/yyyy HH:mm:ss') : String(d || ''); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

/** Đọc mọi tab: dòng nào cột A đúng mẫu thì là 1 mã. */
function doc_(ss) {
  const rows = [];
  ss.getSheets().forEach(function (sh) {
    const n = sh.getLastRow();
    if (n < 1) return;
    const tab = sh.getName();
    sh.getRange(1, 1, n, 8).getValues().forEach(function (r, i) {
      const p = parse_(r[0]);
      if (!p) return;
      p.sh = sh; p.tab = tab; p.row = i + 1;
      p.lay = String(r[1] || '').trim() === DA_LAY;
      p.dung = /^Đã dùng/i.test(String(r[1] || '').trim());   // POS báo đã dùng → khoá
      p.bao = String(r[7] || '');
      p.maNV = String(r[2] || '');
      p.tenNV = String(r[3] || '');
      p.gio = fmt_(r[4]);
      p.gioMs = r[4] instanceof Date ? r[4].getTime() : 0;
      p.hoan = String(r[5] || '');
      p.don = String(r[6] || '');
      rows.push(p);
    });
  });
  return { rows: rows };
}

/** Tổng hợp còn lại theo loại và theo ngày. */
function tongHop_(rows) {
  const t = today_(), m = {};
  rows.forEach(function (r) {
    const k = r.tab + '\u0001' + r.loai;
    if (!m[k]) m[k] = { tab: r.tab, loai: r.loai, tong: 0, con: 0, conHomNay: 0, dung: 0, ngay: {} };
    const o = m[k];
    o.tong++;
    if (!o.ngay[r.ngay]) o.ngay[r.ngay] = { ngay: r.ngay, tong: 0, con: 0 };
    o.ngay[r.ngay].tong++;
    if (r.dung) o.dung++;
    else if (!r.lay) { o.con++; o.ngay[r.ngay].con++; if (r.ngay === t) o.conHomNay++; }
  });
  return Object.keys(m).map(function (k) {
    const o = m[k];
    o.ngay = Object.keys(o.ngay).sort().map(function (d) { return o.ngay[d]; });
    return o;
  });
}

/** Mã nhận diện 1 phiếu để hoàn trả mà không cần lộ mã thật. */
function id_(ma) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'phieu|' + ma)
    .slice(0, 8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function che_(s, dau, cuoi) { s = String(s || ''); return s.length <= dau + cuoi ? s : s.slice(0, dau) + '••••' + s.slice(-cuoi); }
const laCuaToi_ = function (r, maNV) { return !!maNV && String(r.maNV).trim().toLowerCase() === String(maNV).trim().toLowerCase(); };

/** Danh sách đã lấy: mã của chính NV đang nhập thì hiện đủ, của người khác thì che bớt (NV 58250 xem đủ tất cả). */
function danhSachLay_(rows, maNV) {
  return rows.filter(function (r) { return r.lay; })
    .sort(function (a, b) { return b.gioMs - a.gioMs; })
    .slice(0, 50)
    .map(function (r) {
      const own = laCuaToi_(r, maNV), xem = own || String(maNV || '').trim() === ADMIN_NV;
      return { id: id_(r.ma), own: own, xem: xem, ma: xem ? r.ma : che_(r.ma, 4, 2), don: xem ? r.don : che_(r.don, 7, 4),
        tab: r.tab, loai: r.loai, ngay: r.ngay, stt: r.stt, maNV: r.maNV, tenNV: r.tenNV, gio: r.gio };
    });
}

/* ================= Nhân viên (đọc "58250 - QL LLV", chỉ đọc) ================= */
function nv_(force) {
  const c = CacheService.getScriptCache(), hit = force ? null : c.get('NV');
  if (hit) return JSON.parse(hit);
  const out = [];
  try {
    const P = props_();
    let ss = null;
    const id = P.getProperty('LLV_ID');
    if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
    if (!ss) {
      const it = DriveApp.getFilesByName(LLV_NAME);
      while (it.hasNext()) { const f = it.next(); if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); P.setProperty('LLV_ID', f.getId()); break; } }
    }
    if (ss) {
      const sh = ss.getSheetByName('Trang tính1') || ss.getSheets()[0];
      const v = sh.getDataRange().getDisplayValues();
      let hr = -1, cU = -1, cN = -1;
      for (let r = 0; r < Math.min(5, v.length) && hr < 0; r++) {
        const h = v[r].map(function (x) { return String(x).trim().toLowerCase(); });
        if (h.indexOf('user') >= 0) { hr = r; cU = h.indexOf('user'); cN = h.indexOf('họ tên'); }
      }
      if (hr < 0) { hr = 1; cU = 1; cN = 2; }
      if (cN < 0) cN = cU + 1;
      const seen = {};
      for (let r = hr + 1; r < v.length; r++) {
        const ma = String(v[r][cU] || '').trim(), ten = String(v[r][cN] || '').trim();
        if (!ma || !ten || seen[ma]) continue;
        seen[ma] = 1;
        out.push({ ma: ma, ten: ten });
      }
    }
  } catch (e) { console.warn('LLV: ' + e.message); }
  try { c.put('NV', JSON.stringify(out), 1800); } catch (e) { }
  return out;
}

/* ================= Trang gọi ================= */
function appInit(maNV) {
  const rows = doc_(ss_()).rows;
  return { ver: APP_VER, homNay: today_(), nv: nv_(), tong: tongHop_(rows), daLay: danhSachLay_(rows, maNV) };
}

function appTongHop(maNV) {
  const rows = doc_(ss_()).rows;
  return { homNay: today_(), tong: tongHop_(rows), daLay: danhSachLay_(rows, maNV) };
}

/** Chọn 1 mã còn trong kho cùng loại (bỏ qua mã đã lấy / đã báo dùng / mã `tru`).
 *  Hôm nay hết mà khacNgay = false → lỗi HET_HOM_NAY để trang hỏi lại. */
function chonMa_(rows, loai, tab, t, khacNgay, tru) {
  let con = rows.filter(function (r) { return !r.lay && !r.dung && r !== tru && r.loai === loai && (!tab || r.tab === tab); });
  if (!con.length) throw new Error('Hết phiếu "' + loai + '"');
  if (!khacNgay) {
    const homNay = con.filter(function (r) { return r.ngay === t; });
    if (!homNay.length) throw new Error('HET_HOM_NAY: Hôm nay hết phiếu "' + loai + '", còn ' + con.length + ' mã của ngày khác.');
    con = homNay;
  }
  const nhom = function (r) { return r.ngay === t ? 0 : (r.ngay > t ? 1 : 2); };
  con.sort(function (a, b) {
    const x = nhom(a) - nhom(b); if (x) return x;
    if (a.ngay !== b.ngay) return nhom(a) === 2 ? (a.ngay < b.ngay ? 1 : -1) : (a.ngay < b.ngay ? -1 : 1);
    return a.stt - b.stt || a.row - b.row;
  });
  return con[0];
}

/** Ghi "Đã lấy" vào dòng mã p. */
function ghiLay_(p, maNV, tenNV, don) {
  const now = new Date();
  p.sh.getRange(p.row, 2, 1, 4).setValues([[DA_LAY, maNV, tenNV, now]]);
  p.sh.getRange(p.row, 5).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  p.sh.getRange(p.row, 7).setNumberFormat('@').setValue(don);
  SpreadsheetApp.flush();
  p.lay = true; p.maNV = maNV; p.tenNV = tenNV; p.gio = fmt_(now); p.gioMs = now.getTime(); p.don = don;
}

/** Lấy 1 mã của HÔM NAY. Hôm nay hết thì chỉ lấy ngày khác khi khacNgay = true (ngày tới trước, rồi ngày trước).
 *  1 mã đơn chỉ lấy được 1 phiếu cho mỗi loại. */
function appLay(maNV, tenNV, loai, tab, don, khacNgay) {
  maNV = String(maNV || '').trim(); tenNV = String(tenNV || '').trim(); loai = String(loai || '').trim();
  if (!maNV) throw new Error('Nhập mã số nhân viên');
  if (!tenNV) throw new Error('Nhập tên nhân viên');
  if (!loai) throw new Error('Chọn loại phiếu');
  don = String(don || '').toUpperCase().replace(/\s+/g, '');
  if (!DON_RE.test(don)) throw new Error('Mã đơn hàng phải là 01896SO + 11 số (VD 01896SO26120688765)');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const rows = doc_(ss_()).rows;
    const t = today_();
    tab = String(tab || '');
    const cungLoai = function (r) { return r.loai === loai && (!tab || r.tab === tab); };
    const trung = rows.filter(function (r) { return r.lay && r.don === don && cungLoai(r); })[0];
    if (trung) throw new Error('Đơn ' + don + ' đã lấy phiếu "' + loai + '" lúc ' + trung.gio + ' (' + [trung.maNV, trung.tenNV].filter(String).join(' - ') + '). Mỗi đơn chỉ lấy 1 phiếu mỗi loại.');
    const p = chonMa_(rows, loai, tab, t, khacNgay, null);
    ghiLay_(p, maNV, tenNV, don);
    return {
      phieu: { id: id_(p.ma), own: true, ma: p.ma, don: don, tab: p.tab, loai: p.loai, ngay: p.ngay, stt: p.stt, maNV: maNV, tenNV: tenNV, gio: p.gio },
      homNay: t, tong: tongHop_(rows), daLay: danhSachLay_(rows, maNV)
    };
  } finally { lock.releaseLock(); }
}

/** Hoàn trả 1 mã (nhập sai phiếu) → mã quay lại kho. Ai cũng hoàn được nhưng phải nhập đúng mã đơn đã dùng khi lấy.
 *  id = id_(mã) (danh sách gửi xuống trang không lộ mã của người khác). Lịch sử ghi ở cột F. */
function appHoan(id, nguoi, don, maNV) {
  id = String(id || '').trim();
  if (!id) throw new Error('Thiếu mã phiếu');
  don = String(don || '').toUpperCase().replace(/\s+/g, '');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const rows = doc_(ss_()).rows;
    const p = rows.filter(function (r) { return id_(r.ma) === id || r.ma.toUpperCase() === id.toUpperCase(); })[0];
    if (!p) throw new Error('Không tìm thấy phiếu này (sheet vừa đổi?). Bấm Cập nhật mã rồi thử lại.');
    if (!p.lay) throw new Error('Phiếu này chưa ai lấy (đã ở trong kho)');
    if (p.don && p.don !== don) throw new Error('Mã đơn không khớp với đơn đã dùng khi lấy phiếu này');
    const ghi = '↩ ' + fmt_(new Date()) + ' hoàn' + (nguoi ? ' bởi ' + nguoi : '') +
      ' (đã lấy: ' + [p.maNV, p.tenNV].filter(String).join(' - ') + ' lúc ' + p.gio + (p.don ? ', đơn ' + p.don : '') + ')';
    p.sh.getRange(p.row, 2, 1, 6).setValues([['', '', '', '', p.hoan ? p.hoan + '\n' + ghi : ghi, '']]);
    SpreadsheetApp.flush();
    p.lay = false; p.maNV = ''; p.tenNV = ''; p.gio = ''; p.gioMs = 0; p.don = '';
    return { ok: true, id: id, homNay: today_(), tong: tongHop_(rows), daLay: danhSachLay_(rows, maNV) };
  } finally { lock.releaseLock(); }
}

/** POS báo phiếu đã dùng: khoá mã đó (B = "Đã dùng (báo)", H = ai báo + ghi chú, tô đỏ dòng)
 *  rồi cấp ngay 1 mã mới cùng loại cho đúng mã đơn. Phải nhập đúng mã đơn đã dùng khi lấy phiếu. */
function appBaoDung(ma, don, ghiChu, maNV, tenNV, khacNgay) {
  ma = String(ma || '').toUpperCase().replace(/\s+/g, '');
  don = String(don || '').toUpperCase().replace(/\s+/g, '');
  maNV = String(maNV || '').trim(); tenNV = String(tenNV || '').trim(); ghiChu = String(ghiChu || '').trim();
  if (!maNV || !tenNV) throw new Error('Nhập mã số và tên nhân viên ở phần Lấy phiếu');
  if (!ma) throw new Error('Nhập mã phiếu bị báo đã dùng');
  if (!DON_RE.test(don)) throw new Error('Mã đơn hàng phải là 01896SO + 11 số');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const rows = doc_(ss_()).rows;
    const t = today_();
    const p = rows.filter(function (r) { return r.ma.toUpperCase() === ma || id_(r.ma) === ma.toLowerCase(); })[0];
    if (!p) throw new Error('Không có mã phiếu ' + ma + ' trong sheet');
    if (p.dung) throw new Error('Mã ' + p.ma + ' đã được báo đã dùng trước đó');
    if (!p.lay) throw new Error('Mã ' + p.ma + ' chưa ai lấy qua trang này, không báo được');
    if (p.don && p.don !== don) throw new Error('Mã đơn không khớp với đơn đã dùng khi lấy phiếu ' + p.ma);
    // chọn mã thay thế TRƯỚC khi khoá, để nếu hôm nay hết thì trang hỏi lại mà chưa đổi gì
    let moi = null, hetMa = false;
    try { moi = chonMa_(rows, p.loai, p.tab, t, khacNgay, p); }
    catch (e) { if (/^HET_HOM_NAY/.test(e.message)) throw e; hetMa = true; }
    const ghi = '⚠ ' + fmt_(new Date()) + ' báo đã dùng bởi ' + maNV + ' - ' + tenNV + (ghiChu ? ': ' + ghiChu : '') +
      (moi ? ' → cấp mã mới ' + moi.ma : ' → hết mã thay thế');
    p.sh.getRange(p.row, 2).setValue(DA_DUNG);
    p.sh.getRange(p.row, 8).setValue(p.bao ? p.bao + '\n' + ghi : ghi);
    p.sh.getRange(p.row, 1, 1, 8).setBackground('#fde2e1');
    p.lay = false; p.dung = true;
    if (moi) ghiLay_(moi, maNV, tenNV, don);
    SpreadsheetApp.flush();
    return {
      baoMa: p.ma, hetMa: hetMa,
      phieu: moi ? { id: id_(moi.ma), own: true, ma: moi.ma, don: don, tab: moi.tab, loai: moi.loai, ngay: moi.ngay, stt: moi.stt, maNV: maNV, tenNV: tenNV, gio: moi.gio } : null,
      homNay: t, tong: tongHop_(rows), daLay: danhSachLay_(rows, maNV)
    };
  } finally { lock.releaseLock(); }
}
