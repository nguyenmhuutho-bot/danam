/**
 * 🎟 PHIẾU MUA HÀNG — máy chủ (GAS tự tải file này từ GitHub qua Loader.gs)
 * Sheet "1896 EVENT", MỌI tab có dòng mã (mỗi tab = 1 nhóm trong hộp chọn):
 *   A: "Ngày 18/12/2026 : Mã Phiếu mua hàng 1 - dùng cho Bộ 3 hộp nhựa: GUTQ9KMIHC"  (anh dán)
 *   B: Trạng thái ("Đã lấy" hoặc trống)   C: Mã NV   D: Tên NV   E: Giờ lấy
 *   F: Lịch sử hoàn trả (tự ghi thêm mỗi lần hoàn)   G: Mã đơn hàng (01896SO + 11 số, VD 01896SO26120688765)
 * Hàm trang gọi phải tên appXxx.
 */
const APP_VER = '1.0.4';
const SHEET_NAME = '1896 EVENT';
const LLV_NAME = '58250 - QL LLV';
const TZ = 'Asia/Ho_Chi_Minh';
const DA_LAY = 'Đã lấy';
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
    sh.getRange(1, 1, n, 7).getValues().forEach(function (r, i) {
      const p = parse_(r[0]);
      if (!p) return;
      p.sh = sh; p.tab = tab; p.row = i + 1;
      p.lay = String(r[1] || '').trim() === DA_LAY;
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
    if (!m[k]) m[k] = { tab: r.tab, loai: r.loai, tong: 0, con: 0, conHomNay: 0, ngay: {} };
    const o = m[k];
    o.tong++;
    if (!o.ngay[r.ngay]) o.ngay[r.ngay] = { ngay: r.ngay, tong: 0, con: 0 };
    o.ngay[r.ngay].tong++;
    if (!r.lay) { o.con++; o.ngay[r.ngay].con++; if (r.ngay === t) o.conHomNay++; }
  });
  return Object.keys(m).map(function (k) {
    const o = m[k];
    o.ngay = Object.keys(o.ngay).sort().map(function (d) { return o.ngay[d]; });
    return o;
  });
}

function danhSachLay_(rows) {
  return rows.filter(function (r) { return r.lay; })
    .sort(function (a, b) { return b.gioMs - a.gioMs; })
    .slice(0, 50)
    .map(function (r) { return { ma: r.ma, don: r.don, tab: r.tab, loai: r.loai, ngay: r.ngay, stt: r.stt, maNV: r.maNV, tenNV: r.tenNV, gio: r.gio }; });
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
function appInit() {
  const rows = doc_(ss_()).rows;
  return { ver: APP_VER, homNay: today_(), nv: nv_(), tong: tongHop_(rows), daLay: danhSachLay_(rows) };
}

function appTongHop() {
  const rows = doc_(ss_()).rows;
  return { homNay: today_(), tong: tongHop_(rows), daLay: danhSachLay_(rows) };
}

/** Lấy 1 mã: ưu tiên mã hôm nay, rồi các ngày tới, cuối cùng các ngày trước. */
function appLay(maNV, tenNV, loai, tab, don) {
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
    const con = rows.filter(function (r) { return !r.lay && r.loai === loai && (!tab || r.tab === tab); });
    if (!con.length) throw new Error('Hết phiếu "' + loai + '"');
    const nhom = function (r) { return r.ngay === t ? 0 : (r.ngay > t ? 1 : 2); };
    con.sort(function (a, b) {
      const x = nhom(a) - nhom(b); if (x) return x;
      if (a.ngay !== b.ngay) return nhom(a) === 2 ? (a.ngay < b.ngay ? 1 : -1) : (a.ngay < b.ngay ? -1 : 1);
      return a.stt - b.stt || a.row - b.row;
    });
    const p = con[0], now = new Date();
    p.sh.getRange(p.row, 2, 1, 4).setValues([[DA_LAY, maNV, tenNV, now]]);
    p.sh.getRange(p.row, 5).setNumberFormat('dd/MM/yyyy HH:mm:ss');
    p.sh.getRange(p.row, 7).setNumberFormat('@').setValue(don);
    SpreadsheetApp.flush();
    p.lay = true; p.maNV = maNV; p.tenNV = tenNV; p.gio = fmt_(now); p.gioMs = now.getTime(); p.don = don;
    return {
      phieu: { ma: p.ma, don: don, tab: p.tab, loai: p.loai, ngay: p.ngay, stt: p.stt, maNV: maNV, tenNV: tenNV, gio: p.gio },
      homNay: t, tong: tongHop_(rows), daLay: danhSachLay_(rows)
    };
  } finally { lock.releaseLock(); }
}

/** Hoàn trả 1 mã (nhập sai phiếu) → mã quay lại kho. Ai cũng hoàn được, có ghi lịch sử ở cột F. */
function appHoan(ma, nguoi) {
  ma = String(ma || '').trim().toUpperCase();
  if (!ma) throw new Error('Thiếu mã phiếu');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const rows = doc_(ss_()).rows;
    const p = rows.filter(function (r) { return r.ma.toUpperCase() === ma; })[0];
    if (!p) throw new Error('Không có mã ' + ma);
    if (!p.lay) throw new Error('Mã ' + ma + ' chưa ai lấy (đã ở trong kho)');
    const ghi = '↩ ' + fmt_(new Date()) + ' hoàn' + (nguoi ? ' bởi ' + nguoi : '') +
      ' (đã lấy: ' + [p.maNV, p.tenNV].filter(String).join(' - ') + ' lúc ' + p.gio + (p.don ? ', đơn ' + p.don : '') + ')';
    p.sh.getRange(p.row, 2, 1, 6).setValues([['', '', '', '', p.hoan ? p.hoan + '\n' + ghi : ghi, '']]);
    SpreadsheetApp.flush();
    p.lay = false; p.maNV = ''; p.tenNV = ''; p.gio = ''; p.gioMs = 0;
    return { ok: true, ma: p.ma, homNay: today_(), tong: tongHop_(rows), daLay: danhSachLay_(rows) };
  } finally { lock.releaseLock(); }
}
