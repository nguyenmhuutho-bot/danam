/************************************************************
 * BÁO CÁO BÁN HÀNG PG - ĐIỆN MÁY XANH
 * Code.gs — chạy qua Loader (pg/gas/Loader.gs), tự lấy từ GitHub nhánh main.
 * Cấu hình bí mật (ID Sheet, topic NTFY, mật khẩu Admin) nằm trong Script Properties,
 * KHÔNG ghi trong file này (repo công khai).
 ************************************************************/
const APP_VER = '4.5.1';
// Từ 06:00 28/12/2026 trang GAS này khoá, PG nhập đơn trong app 58250 (xem trước trang khoá: thêm ?khoa=1 vào link).
// Khoá nằm ở file này, KHÔNG đặt trong Index.html vì app 58250 dùng chung giao diện đó.
const KHOA_TU = '2026-12-28T06:00:00+07:00', APP_58250 = 'https://dmx58250.nguyenmhuutho.workers.dev';
function daKhoa_() { return Date.now() >= new Date(KHOA_TU).getTime(); }
function khoa_() { if (daKhoa_()) throw new Error('Trang này đã khoá từ 28/12/2026. Mở app 58250 › Bán hàng để nhập đơn.'); }
function trangKhoa_() {
  return HtmlService.createHtmlOutput('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><style>' +
    '*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#f4f5f7;color:#0B1B3F;font:16px/1.55 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px}' +
    '.the{width:100%;max-width:440px;background:#fff;border-radius:20px;padding:24px 20px;box-shadow:0 2px 14px rgba(11,27,63,.1)}h1{font-size:22px;line-height:1.3;margin:0 0 8px}p{margin:0 0 14px;color:#4a5568}' +
    '.nut{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:14px;background:#0B1B3F;color:#fff;font-weight:700;text-decoration:none;margin:12px 0}.nut.phu{background:#fff;color:#0B1B3F;border:1.5px solid #c9d1e0}' +
    '</style></head><body><div class="the"><h1>Báo cáo bán hàng đã chuyển sang app 58250</h1>' +
    '<p>Từ 28/12/2026 trang này không nhập đơn được nữa. Mở app 58250, đăng nhập bằng tên của bạn rồi bấm <b>Bán hàng</b> ở thanh dưới.</p>' +
    '<a class="nut" href="' + APP_58250 + '/#bh" target="_top">Mở app 58250</a>' +
    '<a class="nut phu" href="' + APP_58250 + '/cai" target="_top">Cài app lên điện thoại</a>' +
    '<p style="margin:0">Cài xong thì xoá biểu tượng cũ. Chưa đăng nhập được thì báo quản lý.</p></div></body></html>')
    .setTitle('Đã chuyển sang app 58250').addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

const CONFIG = {
  SHEET_NAME: 'Báo cáo bán hàng PG - ĐMX',  // tìm Sheet theo tên nếu chưa lưu ID
  LLV_NAME: '58250 - QL LLV',              // lịch làm việc (chỉ đọc tab Luu_Tru_PG)
  NTFY_SERVER: 'https://ntfy.sh',
  NTFY_KHI_LUU: true,                      // báo NTFY mỗi lần PG lưu
  GIO_BAO_CAO: 21,                         // giờ gửi tổng kết cuối ngày
  GIO_NHAC: [15, 19],                      // giờ nhắc PG chưa có đơn
  PHUT_DUOC_XOA: 10,                       // PG được tự xóa đơn trong X phút
  LICH_MAX_NGAY: 62,                       // bảng lịch theo dõi hiện tối đa bao nhiêu ngày
  TZ: 'Asia/Ho_Chi_Minh'
};

// Nhóm hàng mặc định: [Tên, Biểu tượng, Hiện ở mục 2 (SP chính), Hiện ở mục 3 (Bán thêm)]
const NHOM_MAC_DINH = [
  ['CE', '📺', true, true],
  ['DCNB', '🍳', true, true],
  ['Điện Gia Dụng', '🔌', true, true],
  ['Điện thoại', '📱', true, true],
  ['Đồng hồ', '⌚', true, true],
  ['MLN', '💧', true, true],
  ['Phụ Kiện', '🎧', true, true],
  ['Sim', '📶', true, true],
  ['Khác', '📦', false, true]
];

const SH_NV = 'DS_NV';
const SH_BC = 'BaoCao';
const SH_TK = 'ThongKe';
const SH_NHOM = 'DS_NHOM';
const HEADER_NHOM = ['Tên nhóm', 'Biểu tượng', 'Mục 2 (SP chính)', 'Mục 3 (Bán thêm)'];
const HEADER_NV = ['Họ tên', 'Vai trò (PG / NV)', 'Chỉ tiêu ngày', 'Chỉ tiêu tháng', 'Trạng thái'];
const HEADER_BC = ['Thời gian', 'Ngày', 'Mã đơn', 'PG', 'NV bán hàng', 'Loại', 'Nhóm hàng', 'Tên sản phẩm', 'Giá'];

function props_() { return PropertiesService.getScriptProperties(); }

// ===== KẾT NỐI GOOGLE SHEET =====
// Thứ tự: ID đã lưu (Script Properties) → tìm theo tên trong Drive → Sheet đang gắn → tự tạo mới
let SS_CACHE_ = null;
function ss_() {
  if (SS_CACHE_) return SS_CACHE_;
  const P = props_();
  const id = P.getProperty('SHEET_ID');
  if (id) { try { return (SS_CACHE_ = SpreadsheetApp.openById(id)); } catch (e) { } }
  let ss = null;
  const it = DriveApp.getFilesByName(CONFIG.SHEET_NAME);
  while (it.hasNext()) {
    const f = it.next();
    if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); break; }
  }
  if (!ss) { try { ss = SpreadsheetApp.getActive(); } catch (e) { } }
  if (!ss) ss = SpreadsheetApp.create(CONFIG.SHEET_NAME);
  P.setProperty('SHEET_ID', ss.getId());
  return (SS_CACHE_ = ss);
}

// Thiếu sheet nào thì tự chạy cài đặt
function damBao_() {
  const ss = ss_();
  if (!ss.getSheetByName(SH_NV) || !ss.getSheetByName(SH_BC) || !ss.getSheetByName(SH_TK) || !ss.getSheetByName(SH_NHOM)) caiDat();
}

function xemLinkSheet() {
  const url = ss_().getUrl();
  console.log('Google Sheet: ' + url);
  return url;
}

// ===== WEB APP =====
function doGet(e) {
  if (daKhoa_() || (e && e.parameter && e.parameter.khoa === '1')) return trangKhoa_();
  const out = (typeof LOADER !== 'undefined' && LOADER && LOADER.html)
    ? HtmlService.createHtmlOutput(LOADER.html().replace('<head>', '<head><script>window.VIA_LOADER=1</script>'))
    : HtmlService.createHtmlOutputFromFile('Index');
  return out.setTitle('Báo cáo bán hàng PG')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ===== CÀI ĐẶT (chạy 1 lần, chạy lại khi nâng cấp) =====
function caiDat() {
  const ss = ss_();

  let nv = ss.getSheetByName(SH_NV);
  if (!nv) {
    nv = ss.insertSheet(SH_NV);
    nv.getRange(2, 1, 2, 5).setValues([
      ['PG Nguyễn Thị A', 'PG', 10000000, 250000000, 'Đang làm'],
      ['NV Lê Văn C', 'NV', '', '', 'Đang làm']
    ]);
  }
  nv.getRange(1, 1, 1, HEADER_NV.length).setValues([HEADER_NV]).setFontWeight('bold');
  nv.setFrozenRows(1);
  nv.getRange('C:D').setNumberFormat('#,##0');
  if (nv.getLastRow() > 1) {
    const st = nv.getRange(2, 5, nv.getLastRow() - 1, 1);
    st.setValues(st.getValues().map(r => [r[0] || 'Đang làm']));
  }

  let bc = ss.getSheetByName(SH_BC);
  if (!bc) {
    bc = ss.insertSheet(SH_BC);
    bc.getRange(1, 1, 1, HEADER_BC.length).setValues([HEADER_BC]).setFontWeight('bold');
    bc.setFrozenRows(1);
    bc.getRange('I:I').setNumberFormat('#,##0');
  }

  let nh = ss.getSheetByName(SH_NHOM);
  if (!nh) {
    nh = ss.insertSheet(SH_NHOM);
    nh.getRange(1, 1, 1, HEADER_NHOM.length).setValues([HEADER_NHOM]).setFontWeight('bold');
    nh.getRange(2, 1, NHOM_MAC_DINH.length, 4).setValues(NHOM_MAC_DINH);
    nh.getRange(2, 3, 200, 2).insertCheckboxes();
    nh.setFrozenRows(1);
  }

  if (!ss.getSheetByName(SH_TK)) ss.insertSheet(SH_TK);
  capNhatSheetThongKe_();

  // Mật khẩu Admin: chưa có thì tạo ngẫu nhiên, xem trong Nhật ký thực thi
  if (!props_().getProperty('ADMIN_PIN')) datLaiMatKhau();

  // Trigger
  ScriptApp.getProjectTriggers()
    .filter(t => ['guiBaoCaoCuoiNgay', 'nhacChuaCoDon'].includes(t.getHandlerFunction()))
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('guiBaoCaoCuoiNgay').timeBased()
    .everyDays(1).atHour(CONFIG.GIO_BAO_CAO).inTimezone(CONFIG.TZ).create();
  CONFIG.GIO_NHAC.forEach(h => ScriptApp.newTrigger('nhacChuaCoDon').timeBased()
    .everyDays(1).atHour(h).inTimezone(CONFIG.TZ).create());

  const trang = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (trang && ss.getSheets().length > 1 && trang.getLastRow() === 0) ss.deleteSheet(trang);

  console.log('✅ Cài đặt xong! Google Sheet: ' + ss.getUrl());
  try { ss.toast('Cài đặt xong!'); } catch (e) { }
}

/** Chạy tay trong trình soạn thảo khi quên mật khẩu Admin: đặt mật khẩu mới 6 số, xem trong Nhật ký. */
function datLaiMatKhau() {
  const pin = String(Math.floor(100000 + Math.random() * 900000));
  props_().setProperty('ADMIN_PIN', pin);
  CacheService.getScriptCache().remove('pin_sai');
  console.log('🔑 Mật khẩu Admin mới: ' + pin + ' (vào Admin › Đổi mật khẩu để đặt lại theo ý anh)');
  return pin;
}

// ===== NHÂN VIÊN =====
function docNV_() {
  const sh = ss_().getSheetByName(SH_NV);
  if (!sh) throw new Error('Chưa có sheet DS_NV. Hãy chạy hàm caiDat.');
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({
      ten: String(r[0]).trim(),
      vaiTro: String(r[1]).trim().toUpperCase() === 'PG' ? 'PG' : 'NV',
      ctNgay: so_(r[2]),
      ctThang: so_(r[3]),
      nghi: String(r[4]).trim() === 'Tạm nghỉ'
    }));
}

function appLayDanhSach() { khoa_();
  damBao_();
  const all = docNV_();
  const ds = all.filter(n => !n.nghi);
  const ct = {};
  ds.forEach(n => { if (n.vaiTro === 'PG') ct[n.ten] = n.ctNgay; });
  return {
    tatCa: all.map(n => n.ten),
    ct,
    pg: ds.filter(n => n.vaiTro === 'PG').map(n => n.ten),
    nv: ds.filter(n => n.vaiTro === 'NV').map(n => n.ten),
    nhom: docNhom_(),
    homNay: homNay_(),
    phutXoa: CONFIG.PHUT_DUOC_XOA,
    ver: APP_VER
  };
}

// ===== NHÓM HÀNG =====
function docNhom_() {
  const sh = ss_().getSheetByName(SH_NHOM);
  if (!sh || sh.getLastRow() < 2) return NHOM_MAC_DINH.map(r => ({ ten: r[0], icon: r[1], chinh: r[2], them: r[3] }));
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({ ten: String(r[0]).trim(), icon: String(r[1] || '📦'), chinh: r[2] === true, them: r[3] === true }));
}

// ===== LƯU BÁO CÁO =====
function appLuuBaoCao(d) { khoa_();
  if (!d || !d.pg) throw new Error('Chưa chọn tên PG');
  if (!d.nvBan) throw new Error('Chưa chọn NV bán hàng');
  if (!d.spChinh || !d.spChinh.ten) throw new Error('Chưa nhập sản phẩm chính');
  damBao_();

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss_().getSheetByName(SH_BC);
    const now = new Date();
    const ngay = Utilities.formatDate(now, CONFIG.TZ, 'dd/MM/yyyy');
    const maDon = 'DH' + Utilities.formatDate(now, CONFIG.TZ, 'yyMMddHHmmss') + Math.floor(Math.random() * 90 + 10);

    const rows = [[now, ngay, maDon, d.pg, d.nvBan, 'Chính', d.spChinh.nhom || '', d.spChinh.ten, so_(d.spChinh.gia)]];
    (d.banThem || []).forEach(b => {
      if (b && b.ten) rows.push([now, ngay, maDon, d.pg, d.nvBan, 'Bán thêm', b.nhom, b.ten, so_(b.gia)]);
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADER_BC.length).setValues(rows);
    const tong = rows.reduce((s, r) => s + r[8], 0);

    if (CONFIG.NTFY_KHI_LUU) {
      const msg = `${d.pg} + ${d.nvBan}\n• Chính: ${d.spChinh.ten} - ${tien_(so_(d.spChinh.gia))}` +
        (rows.length > 1 ? '\n' + rows.slice(1).map(r => `• ${r[6]}: ${r[7]} - ${tien_(r[8])}`).join('\n') : '') +
        `\nTổng đơn: ${tien_(tong)}`;
      guiNtfy_('Đơn mới ' + maDon, msg, 'shopping_cart');
    }
    return { ok: true, maDon, tong };
  } finally {
    lock.releaseLock();
  }
}

// ===== ĐỌC ĐƠN =====
// Đọc toàn bộ dòng BaoCao 1 lần cho mỗi lượt gọi
function docDong_() {
  const sh = ss_().getSheetByName(SH_BC);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, HEADER_BC.length).getValues().filter(r => r[2]);
}
// Gộp dòng theo mã đơn, mới nhất trước
function gopDon_(rows) {
  const map = {};
  rows.forEach(r => {
    const t = new Date(r[0]);
    if (!map[r[2]]) map[r[2]] = { maDon: r[2], ms: t.getTime(), gio: Utilities.formatDate(t, CONFIG.TZ, 'HH:mm dd/MM'),
      pg: r[3], nv: r[4], items: [], tong: 0 };
    const gia = Number(r[8]) || 0;
    map[r[2]].items.push({ loai: r[5], nhom: r[6], ten: r[7], gia });
    map[r[2]].tong += gia;
  });
  return Object.values(map).sort((a, b) => b.ms - a.ms);
}
function docDon_(locFn) { return gopDon_(docDong_().filter(locFn)); }

function xoaDon_(maDon) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss_().getSheetByName(SH_BC);
    const last = sh.getLastRow();
    if (last < 2) return 0;
    const ma = sh.getRange(2, 3, last - 1, 1).getValues();
    let n = 0;
    for (let i = ma.length - 1; i >= 0; i--) {
      if (ma[i][0] === maDon) { sh.deleteRow(i + 2); n++; }
    }
    return n;
  } finally {
    lock.releaseLock();
  }
}

// ===== ĐƠN CỦA PG =====
function appDonCuaToi(pg) { khoa_();
  const hn = homNay_();
  const han = CONFIG.PHUT_DUOC_XOA * 60000;
  const now = Date.now();
  return docDon_(r => r[3] === pg && ymd_(r[0]) === hn)
    .map(d => Object.assign(d, { xoaDuoc: now - d.ms < han, conLai: Math.max(0, Math.ceil((han - (now - d.ms)) / 60000)) }));
}

function appPgXoaDon(pg, maDon) { khoa_();
  const don = docDon_(r => r[2] === maDon)[0];
  if (!don) throw new Error('Không tìm thấy đơn');
  if (don.pg !== pg) throw new Error('Đơn này không phải của bạn');
  if (Date.now() - don.ms > CONFIG.PHUT_DUOC_XOA * 60000)
    throw new Error(`Đã quá ${CONFIG.PHUT_DUOC_XOA} phút, nhờ Admin xóa giúp`);
  xoaDon_(maDon);
  guiNtfy_('PG xóa đơn', `${pg} đã xóa đơn ${maDon} (${tien_(don.tong)})`, 'wastebasket');
  return true;
}

// ===== LỊCH LÀM VIỆC PG (đọc file "58250 - QL LLV", tab Luu_Tru_PG — chỉ đọc) =====
// Trả { 'yyyy-MM-dd': { 'tên pg (chữ thường)': 'Sáng' | 'Chiều' | 'Gãy' | 'OFF' | 'ST Khác' | '' } }
function lichPG_() {
  const c = CacheService.getScriptCache();
  const hit = c.get('LLV_PG');
  if (hit) { try { return JSON.parse(hit); } catch (e) { } }
  const out = {};
  try {
    const P = props_();
    let ss = null;
    const id = P.getProperty('LLV_ID');
    if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
    if (!ss) {
      const it = DriveApp.getFilesByName(CONFIG.LLV_NAME);
      while (it.hasNext()) {
        const f = it.next();
        if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); P.setProperty('LLV_ID', f.getId()); break; }
      }
    }
    const sh = ss && ss.getSheetByName('Luu_Tru_PG');
    if (sh) {
      const v = sh.getDataRange().getDisplayValues();
      const h = v[0].map(x => String(x).trim().toLowerCase());
      const cR = h.indexOf('khoảng thời gian'), cN = h.indexOf('tên pg');
      const DK = ['t2', 't3', 't4', 't5', 't6', 't7', 'cn'].map(d => h.indexOf(d));
      for (let r = 1; r < v.length; r++) {
        // "30/11 - 06/12/2026" → ngày bắt đầu tuần
        const m = String(v[r][cR] || '').match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        const ten = String(v[r][cN] || '').trim();
        if (!m || !ten) continue;
        let y = Number(m[3] || m[6]);
        if (!m[3] && Number(m[2]) > Number(m[5])) y--; // tuần vắt qua năm mới
        const start = Date.UTC(y, Number(m[2]) - 1, Number(m[1]));
        DK.forEach((col, i) => {
          if (col < 0) return;
          const d = Utilities.formatDate(new Date(start + i * 86400000), 'UTC', 'yyyy-MM-dd');
          (out[d] = out[d] || {})[chuan_(ten)] = String(v[r][col] || '').trim();
        });
      }
    }
  } catch (e) {
    console.warn('Không đọc được lịch PG: ' + e.message);
  }
  try { c.put('LLV_PG', JSON.stringify(out), 600); } catch (e) { }
  return out;
}
// Ca trong lịch → 'lam' (làm ở siêu thị này), 'off' (nghỉ / ST khác / không xếp), null (chưa có lịch ngày đó)
function trangThaiCa_(lich, ymd, ten) {
  const ngay = lich[ymd];
  if (!ngay) return { tt: null, ca: '' };
  const ca = ngay[chuan_(ten)];
  if (ca === undefined || ca === '') return { tt: 'off', ca: '' };
  const k = ca.toLowerCase();
  if (/^off/.test(k) || /st\s*khác/.test(k)) return { tt: 'off', ca };
  return { tt: 'lam', ca };
}

// ===== THỐNG KÊ =====
// tuNgay, denNgay: 'yyyy-MM-dd'; ky: 'ngay' | '7ngay' | 'thang' | 'tuy'
function appLayThongKe(tuNgay, denNgay, ky) { khoa_();
  damBao_();
  const hn = homNay_();
  const tu = tuNgay || hn, den = denNgay && denNgay >= tu ? denNgay : tu;
  const soNgay = Math.round((parseYmd_(den) - parseYmd_(tu)) / 86400000) + 1;
  const truocDen = congNgay_(tu, -1), truocTu = congNgay_(tu, -soNgay);

  const all = docDong_();
  const rows = [], truoc = { tong: 0, don: {}, them: 0 };
  all.forEach(r => {
    const d = ymd_(r[0]);
    if (d >= tu && d <= den) rows.push(r);
    else if (d >= truocTu && d <= truocDen) {
      const gia = Number(r[8]) || 0;
      truoc.tong += gia; truoc.don[r[2]] = 1;
      if (r[5] !== 'Chính') truoc.them++;
    }
  });

  // Theo PG + nhóm hàng + top sản phẩm
  const map = {}, nhomTong = {}, sp = {};
  let tongAll = 0, slThemAll = 0;
  const donAll = {};
  rows.forEach(r => {
    const pg = r[3], gia = Number(r[8]) || 0;
    if (!map[pg]) map[pg] = { pg, rows: [], chinh: 0, them: 0, slThem: 0, tong: 0, nv: {} };
    const m = map[pg];
    m.rows.push(r);
    if (r[5] === 'Chính') m.chinh += gia;
    else { m.them += gia; m.slThem++; slThemAll++; nhomTong[r[6]] = (nhomTong[r[6]] || 0) + gia; }
    if (r[5] === 'Chính') m.nv[r[4]] = (m.nv[r[4]] || 0) + 1;
    m.tong += gia;
    tongAll += gia;
    donAll[r[2]] = 1;
    const k = chuan_(r[7]);
    if (k) {
      if (!sp[k]) sp[k] = { ten: String(r[7]).trim(), nhom: r[6], sl: 0, dt: 0, chinh: 0 };
      sp[k].sl++; sp[k].dt += gia;
      if (r[5] === 'Chính') sp[k].chinh++;
    }
  });

  const dsNV = docNV_();
  const ctOf = ten => {
    const n = dsNV.find(x => x.ten === ten);
    if (!n) return 0;
    return ky === 'thang' ? n.ctThang : n.ctNgay * soNgay;
  };

  const bang = Object.values(map).map(m => {
    const don = gopDon_(m.rows);
    const soDon = don.length;
    const ct = ctOf(m.pg);
    return { pg: m.pg, soDon, chinh: m.chinh, them: m.them, slThem: m.slThem, tong: m.tong,
      chiTieu: ct, phanTram: ct ? Math.round(m.tong / ct * 100) : null,
      tyLeThem: soDon ? Math.round(m.slThem / soDon * 10) / 10 : 0,
      nvBan: Object.entries(m.nv).sort((a, b) => b[1] - a[1]).map(([ten, sl]) => ({ ten, sl })),
      don: don.map(d => ({ maDon: d.maDon, gio: d.gio, nv: d.nv, tong: d.tong, items: d.items })) };
  }).sort((a, b) => b.tong - a.tong);

  const pgDangLam = dsNV.filter(n => n.vaiTro === 'PG' && !n.nghi);
  const tongCT = pgDangLam.reduce((s, n) => s + ctOf(n.ten), 0);

  // Lịch trong đúng khoảng đang xem (để tính "cả kỳ chưa có đơn"); bảng lịch trên trang tải riêng qua appLichTheoDoi
  const lich = lichPG_();
  const lichTu = soNgay > CONFIG.LICH_MAX_NGAY ? congNgay_(den, -(CONFIG.LICH_MAX_NGAY - 1)) : tu;
  const bangLich = bangLich_(all, pgDangLam, lich, lichTu, den, hn);

  // Cả kỳ chưa có đơn: bỏ qua PG cả kỳ đều nghỉ / làm siêu thị khác theo lịch
  const chuaCo = bangLich.filter(r => !map[r.pg] && r.o.some(o => o.tt === 'thieu' || o.tt === 'nay')).map(r => r.pg);

  // Báo động hôm nay: PG có ca làm hôm nay (theo lịch) mà chưa có đơn nào
  let baoDong = [], nghiHomNay = [];
  if (hn >= tu && hn <= den) {
    const coHomNay = {};
    rows.forEach(r => { if (ymd_(r[0]) === hn) coHomNay[r[3]] = 1; });
    pgDangLam.forEach(n => {
      if (coHomNay[n.ten]) return;
      const ca = trangThaiCa_(lich, hn, n.ten);
      if (ca.tt === 'off') nghiHomNay.push({ pg: n.ten, ca: ca.ca || 'Không xếp lịch' });
      else baoDong.push({ pg: n.ten, ca: ca.ca });
    });
  }

  const topSP = Object.values(sp).sort((a, b) => b.sl - a.sl || b.dt - a.dt).slice(0, 60);

  return {
    tu, den, soNgay, bang, tongAll, nhomTong, chuaCo, tongCT, topSP,
    soDon: Object.keys(donAll).length, slThem: slThemAll,
    kyTruoc: { tu: truocTu, den: truocDen, tong: truoc.tong, soDon: Object.keys(truoc.don).length, slThem: truoc.them },
    baoDong, nghiHomNay, homNay: hn
  };
}

// Bảng lịch theo dõi: mỗi PG đang làm × mỗi ngày từ lichTu đến den
function bangLich_(all, pgDangLam, lich, lichTu, den, hn) {
  const ngayDs = [];
  for (let d = lichTu; d <= den; d = congNgay_(d, 1)) ngayDs.push(d);
  const demNgay = {};
  all.forEach(r => {
    const d = ymd_(r[0]);
    if (d < lichTu || d > den) return;
    const k = r[3] + '|' + d;
    (demNgay[k] = demNgay[k] || {})[r[2]] = 1;
  });
  return pgDangLam.map(n => ({
    pg: n.ten,
    o: ngayDs.map(d => {
      const soDon = Object.keys(demNgay[n.ten + '|' + d] || {}).length;
      const ca = trangThaiCa_(lich, d, n.ten);
      let tt;
      if (soDon) tt = 'co';
      else if (d > hn) tt = 'sau';
      else if (ca.tt === 'off') tt = 'off';
      else tt = d === hn ? 'nay' : 'thieu';
      return { d: soDon, tt, ca: ca.ca };
    })
  }));
}
/** Bảng lịch theo dõi cho khoảng tu..den (tối đa LICH_MAX_NGAY ngày cuối). */
function appLichTheoDoi(tuNgay, denNgay) { khoa_();
  damBao_();
  const hn = homNay_();
  const den = denNgay || hn;
  let tu = tuNgay && tuNgay <= den ? tuNgay : congNgay_(den, -13);
  let catBot = false;
  if (congNgay_(tu, CONFIG.LICH_MAX_NGAY - 1) < den) { tu = congNgay_(den, -(CONFIG.LICH_MAX_NGAY - 1)); catBot = true; }
  const lich = lichPG_();
  const pgDangLam = docNV_().filter(n => n.vaiTro === 'PG' && !n.nghi);
  const ngay = [];
  for (let d = tu; d <= den; d = congNgay_(d, 1)) ngay.push(d);
  return { tu, den, ngay, pg: bangLich_(docDong_(), pgDangLam, lich, tu, den, hn), coLich: Object.keys(lich).length > 0, catBot, homNay: hn };
}

function capNhatSheetThongKe_() {
  const tk = ss_().getSheetByName(SH_TK);
  tk.clear();
  tk.getRange('A1').setValue('THỐNG KÊ THEO PG (toàn bộ dữ liệu)').setFontWeight('bold');
  tk.getRange('A2').setFormula(
    '=IFERROR(QUERY(BaoCao!A:I,"select D, count(C), sum(I) where D is not null group by D order by sum(I) desc label D \'PG\', count(C) \'Số dòng SP\', sum(I) \'Doanh thu\'",1),"Chưa có dữ liệu")');
  tk.getRange('E1').setValue('THEO NHÓM HÀNG BÁN THÊM').setFontWeight('bold');
  tk.getRange('E2').setFormula(
    '=IFERROR(QUERY(BaoCao!A:I,"select G, count(H), sum(I) where F = \'Bán thêm\' group by G order by sum(I) desc label G \'Nhóm hàng\', count(H) \'SL\', sum(I) \'Doanh thu\'",1),"Chưa có dữ liệu")');
  tk.getRange('C:C').setNumberFormat('#,##0');
  tk.getRange('G:G').setNumberFormat('#,##0');
}

// ===== ADMIN =====
function kiemTraPin_(pin) {
  const cache = CacheService.getScriptCache();
  const sai = Number(cache.get('pin_sai') || 0);
  if (sai >= 5) throw new Error('Nhập sai quá 5 lần, thử lại sau 10 phút');
  const dung = props_().getProperty('ADMIN_PIN');
  if (!dung) throw new Error('Chưa đặt mật khẩu Admin: mở GAS, chạy hàm datLaiMatKhau rồi xem Nhật ký');
  if (String(pin) !== String(dung)) {
    cache.put('pin_sai', String(sai + 1), 600);
    throw new Error('Sai mật khẩu');
  }
  cache.remove('pin_sai');
}

function appAdminDangNhap(pin) { khoa_();
  kiemTraPin_(pin);
  return { nv: docNV_(), nhom: docNhom_() };
}

// list: [{ten, icon, chinh, them}] theo đúng thứ tự hiển thị
function appAdminLuuNhom(pin, list) { khoa_();
  kiemTraPin_(pin);
  const seen = {};
  list.forEach(n => {
    n.ten = String(n.ten || '').trim();
    if (!n.ten) throw new Error('Có nhóm chưa nhập tên');
    if (seen[n.ten]) throw new Error('Trùng tên nhóm: ' + n.ten);
    seen[n.ten] = 1;
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    damBao_();
    const sh = ss_().getSheetByName(SH_NHOM);
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, 4).clearContent();
    sh.getRange(2, 3, Math.max(list.length, 1) + 50, 2).insertCheckboxes();
    if (list.length) sh.getRange(2, 1, list.length, 4)
      .setValues(list.map(n => [n.ten, n.icon || '📦', !!n.chinh, !!n.them]));
  } finally {
    lock.releaseLock();
  }
  return { nhom: docNhom_() };
}

// list: [{ten, vaiTro, ctNgay, ctThang, nghi}]
function appAdminLuuNV(pin, list) { khoa_();
  kiemTraPin_(pin);
  const ten = {};
  list.forEach(n => {
    n.ten = String(n.ten || '').trim();
    if (!n.ten) throw new Error('Có dòng chưa nhập tên');
    if (ten[n.ten]) throw new Error('Trùng tên: ' + n.ten);
    ten[n.ten] = 1;
  });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss_().getSheetByName(SH_NV);
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, 5).clearContent();
    if (list.length) {
      sh.getRange(2, 1, list.length, 5).setValues(list.map(n => [
        n.ten, n.vaiTro === 'PG' ? 'PG' : 'NV',
        so_(n.ctNgay) || '', so_(n.ctThang) || '', n.nghi ? 'Tạm nghỉ' : 'Đang làm'
      ]));
    }
  } finally {
    lock.releaseLock();
  }
  return { nv: docNV_() };
}

function appAdminLayDon(pin, ngayYmd) { khoa_();
  kiemTraPin_(pin);
  return docDon_(r => ymd_(r[0]) === ngayYmd);
}

function appAdminXoaDon(pin, maDon) { khoa_();
  kiemTraPin_(pin);
  return xoaDon_(maDon);
}

function appAdminDoiPin(pin, pinMoi) { khoa_();
  kiemTraPin_(pin);
  if (!/^\d{4,8}$/.test(String(pinMoi))) throw new Error('Mật khẩu mới phải là 4–8 chữ số');
  props_().setProperty('ADMIN_PIN', String(pinMoi));
  return true;
}

// Hệ thống: phiên bản, NTFY, link Sheet, tình trạng lịch PG
function appAdminHeThong(pin) { khoa_();
  kiemTraPin_(pin);
  const lich = lichPG_();
  const ngay = Object.keys(lich).sort();
  return {
    ver: APP_VER,
    loader: typeof LOADER !== 'undefined' && !!LOADER,
    ntfy: props_().getProperty('NTFY_TOPIC') || '',
    sheetUrl: ss_().getUrl(),
    lich: ngay.length ? 'Đã đọc lịch PG: ' + ngay.length + ' ngày (' + dmy_(ngay[0]) + ' → ' + dmy_(ngay[ngay.length - 1]) + ')'
      : 'Chưa đọc được lịch PG (file "' + CONFIG.LLV_NAME + '", tab Luu_Tru_PG)'
  };
}
function appAdminLuuNtfy(pin, topic) { khoa_();
  kiemTraPin_(pin);
  topic = String(topic || '').trim();
  if (topic && !/^[\w-]{6,64}$/.test(topic)) throw new Error('Topic chỉ gồm chữ không dấu, số, - và _ (6–64 ký tự)');
  if (topic) props_().setProperty('NTFY_TOPIC', topic); else props_().deleteProperty('NTFY_TOPIC');
  return appAdminHeThong(pin);
}
function appAdminTestNtfy(pin) { khoa_();
  kiemTraPin_(pin);
  if (!props_().getProperty('NTFY_TOPIC')) throw new Error('Chưa nhập topic NTFY');
  guiNtfy_('Test PG DMX', 'Kết nối NTFY OK ✅ (bản ' + APP_VER + ')', 'white_check_mark');
  return true;
}
// Xoá bộ nhớ lịch PG để đọc lại ngay
function appAdminTaiLaiLich(pin) { khoa_();
  kiemTraPin_(pin);
  CacheService.getScriptCache().remove('LLV_PG');
  return appAdminHeThong(pin);
}

// ===== NTFY =====
function guiBaoCaoCuoiNgay() {
  if (daKhoa_()) return;
  const d = homNay_();
  const tk = appLayThongKe(d, d, 'ngay');
  let msg = `Tổng doanh thu: ${tien_(tk.tongAll)}` + (tk.tongCT ? ` / CT ${tien_(tk.tongCT)} (${Math.round(tk.tongAll / tk.tongCT * 100)}%)` : '') + '\n\n';
  tk.bang.forEach((r, i) => {
    msg += `${i + 1}. ${r.pg}: ${tien_(r.tong)}` + (r.phanTram !== null ? ` (${r.phanTram}% CT)` : '') +
      ` · ${r.soDon} đơn · ${r.tyLeThem} SP thêm/đơn\n`;
  });
  if (!tk.bang.length) msg += 'Chưa có đơn nào hôm nay.\n';
  if (tk.baoDong.length) msg += `\n🚨 Có ca mà chưa có đơn: ${tk.baoDong.map(x => x.pg + (x.ca ? ' (' + x.ca + ')' : '')).join(', ')}`;
  guiNtfy_('Tổng kết PG ngày ' + Utilities.formatDate(new Date(), CONFIG.TZ, 'dd/MM'), msg, 'bar_chart');
}

function nhacChuaCoDon() {
  if (daKhoa_()) return;
  const d = homNay_();
  const tk = appLayThongKe(d, d, 'ngay');
  const gio = Utilities.formatDate(new Date(), CONFIG.TZ, 'HH:mm');
  const duoiCT = tk.bang.filter(r => r.phanTram !== null && r.phanTram < 50);
  if (!tk.baoDong.length && !duoiCT.length) return;
  let msg = '';
  if (tk.baoDong.length) msg += `🚨 Chưa có đơn: ${tk.baoDong.map(x => x.pg + (x.ca ? ' (' + x.ca + ')' : '')).join(', ')}\n`;
  if (duoiCT.length) msg += `🟡 Dưới 50% CT: ${duoiCT.map(r => `${r.pg} (${r.phanTram}%)`).join(', ')}`;
  guiNtfy_(`Nhắc PG lúc ${gio}`, msg.trim(), 'warning');
}

function guiNtfy_(title, message, tag) {
  const topic = props_().getProperty('NTFY_TOPIC');
  if (!topic) return;
  try {
    UrlFetchApp.fetch(CONFIG.NTFY_SERVER + '/' + topic, {
      method: 'post',
      payload: Utilities.newBlob(message).getBytes(),
      headers: { 'Title': '=?UTF-8?B?' + Utilities.base64Encode(title, Utilities.Charset.UTF_8) + '?=', 'Tags': tag || '' },
      muteHttpExceptions: true
    });
  } catch (e) {
    console.error('NTFY lỗi: ' + e);
  }
}

// ===== TIỆN ÍCH =====
function so_(v) { return typeof v === 'number' ? v : Number(String(v || 0).replace(/[^\d]/g, '')) || 0; }
function tien_(n) { return Number(n).toLocaleString('vi-VN') + 'đ'; }
function homNay_() { return Utilities.formatDate(new Date(), CONFIG.TZ, 'yyyy-MM-dd'); }
function chuan_(s) { return String(s || '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' '); }
// Ngày của cột Thời gian (Date thật) → yyyy-MM-dd theo giờ VN
function ymd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, CONFIG.TZ, 'yyyy-MM-dd');
  const m = String(v).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
function parseYmd_(s) { const p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function congNgay_(s, n) { return Utilities.formatDate(new Date(parseYmd_(s) + n * 86400000), 'UTC', 'yyyy-MM-dd'); }
function dmy_(s) { const p = s.split('-'); return p[2] + '/' + p[1]; }

function testNtfy() { guiNtfy_('Test PG DMX', 'Kết nối NTFY OK ✅', 'white_check_mark'); }
