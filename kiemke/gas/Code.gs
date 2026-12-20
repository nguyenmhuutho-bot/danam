/**
 * 📦 KIỂM KÊ 1896 — máy chủ (GAS tự tải file này từ GitHub qua Loader.gs)
 * Sheet "1896 - LỊCH KIỂM KÊ":
 *   NH  (có sẵn, chỉ đọc): A Khai báo (ngành: CE, ĐGD…) · C Nhóm hàng · E Nhân sự (danh sách NV ban đầu)
 *   KK  (có sẵn): giữ nguyên, không đụng tới.
 *   KK_KY   (tự tạo): mỗi dòng 1 kỳ kiểm kê
 *   KK_CHIA (tự tạo): mỗi dòng 1 nhóm hàng của 1 kỳ, chia cho 1 NV, trạng thái hoàn tất
 *   KK_NV   (tự tạo): danh sách dự phòng khi không đọc được "58250 - QL LLV"
 * Nhân viên lấy từ "58250 - QL LLV" › Trang tính1 (B mã, C họ tên); tên ngắn = chữ cuối, trùng thì thêm 3 số cuối mã: "Huy (118)".
 * Mật khẩu ADMIN KHÔNG nằm trong code: băm trong Script Properties, lần đăng nhập đầu tiên đặt mật khẩu.
 * Quên mật khẩu: chạy hàm datLaiMatKhau rồi đăng nhập lại (mật khẩu gõ lần đầu = mật khẩu mới).
 * Hàm trang gọi phải tên appXxx.
 */
const APP_VER = '1.1.0';
const LLV_NAME = '58250 - QL LLV'; // danh sách NV: tab "Trang tính1", cột B mã NV, cột C họ tên (chỉ đọc)
const SHEET_NAME = '1896 - LỊCH KIỂM KÊ';
const TZ = 'Asia/Ho_Chi_Minh';
const T_KY = 'KK_KY', H_KY = ['id', 'ngay', 'han', 'nganh', 'ghiChu', 'tao', 'dong'];
const T_CHIA = 'KK_CHIA', H_CHIA = ['ky', 'stt', 'nganh', 'nhom', 'nv', 'xong', 'xacNhan', 'lichSu'];
const T_NV = 'KK_NV', H_NV = ['ten'];
const TOK_DAYS = 60;

function doGet() {
  const out = (typeof LOADER !== 'undefined' && LOADER && LOADER.html)
    ? HtmlService.createHtmlOutput(LOADER.html().replace('<head>', '<head><script>window.VIA_LOADER=1</script>'))
    : htmlFallback_();
  return out.setTitle('Kiểm kê 1896')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Dán thẳng Code.gs (không qua Loader, không có file Index): tải giao diện từ GitHub. */
function htmlFallback_() {
  try { return HtmlService.createHtmlOutputFromFile('Index'); } catch (e) {}
  const url = 'https://raw.githubusercontent.com/nguyenmhuutho-bot/danam/main/kiemke/gas/Index.html?t=' + Date.now();
  return HtmlService.createHtmlOutput(UrlFetchApp.fetch(url).getContentText('UTF-8'));
}

/** Chạy 1 lần trong trình soạn thảo để cấp quyền + tạo các tab. */
function caiDat() {
  const ss = ss_();
  tab_(T_KY, H_KY); tab_(T_CHIA, H_CHIA); nvInfo_(true);
  const cat = catalog_();
  Logger.log('Sheet: ' + ss.getName() + ' — ' + cat.length + ' ngành, ' + cat.reduce((a, c) => a + c.nhom.length, 0) + ' nhóm hàng; ' + nvList_().length + ' nhân viên');
}
/** Quên mật khẩu ADMIN: chạy hàm này, lần đăng nhập tiếp theo đặt mật khẩu mới. */
function datLaiMatKhau() {
  props_().deleteProperty('ADM_PW'); props_().deleteProperty('ADM_TOK');
  Logger.log('Đã xoá mật khẩu. Mở trang › Quản lý › gõ mật khẩu mới.');
}

/* ================= Dữ liệu ================= */
function props_() { return PropertiesService.getScriptProperties(); }
let SS_ = null;
function ss_() {
  if (SS_) return SS_;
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
  return (SS_ = ss);
}
function tab_(name, head) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, sh.getMaxRows(), Math.max(head.length, 8)).setNumberFormat('@');
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#13294b').setFontColor('#fff');
    sh.setFrozenRows(1);
  }
  return sh;
}
function rows_(name, head) {
  const sh = tab_(name, head), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, head.length).getValues().map((r, i) => {
    const o = { _r: i + 2 };
    head.forEach((h, j) => { o[h] = r[j] instanceof Date ? r[j].getTime() : String(r[j] == null ? '' : r[j]); });
    return o;
  });
}
function line_(head, o) { return head.map(h => o[h] == null ? '' : String(o[h])); }
function put_(name, head, o) { tab_(name, head).getRange(o._r, 1, 1, head.length).setValues([line_(head, o)]); }
function add_(name, head, list) {
  if (!list.length) return;
  const sh = tab_(name, head), at = sh.getLastRow() + 1;
  sh.getRange(at, 1, list.length, head.length).setNumberFormat('@').setValues(list.map(o => line_(head, o)));
}
function lock_(fn) {
  const l = LockService.getScriptLock();
  l.waitLock(20000);
  try { return fn(); } finally { l.releaseLock(); }
}
function fmt_(ms) { return Utilities.formatDate(new Date(Number(ms)), TZ, 'HH:mm dd/MM/yyyy'); }
function clean_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function same_(a, b) { return clean_(a).toLowerCase() === clean_(b).toLowerCase(); }

/** Danh mục ngành → nhóm hàng từ tab NH (cột A ngành, cột C nhóm). */
function catalog_() {
  const sh = ss_().getSheetByName('NH');
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getDisplayValues();
  const out = [], idx = {};
  v.forEach(r => {
    const ng = clean_(r[0]), nh = clean_(r[2]);
    if (!ng || !nh) return;
    if (!(ng in idx)) { idx[ng] = out.length; out.push({ nganh: ng, nhom: [] }); }
    const g = out[idx[ng]];
    if (g.nhom.indexOf(nh) < 0) g.nhom.push(nh);
  });
  return out;
}
/** Danh sách NV [{ten, full, ma}] từ "58250 - QL LLV" › Trang tính1 (cache 10 phút). */
function nvInfo_(fresh) {
  const c = CacheService.getScriptCache();
  if (!fresh) { const h = c.get('KK_NV'); if (h) return JSON.parse(h); }
  let list = [];
  try { list = llvNv_(); } catch (e) { console.warn('Không đọc được ' + LLV_NAME + ': ' + e.message); }
  if (list.length) {
    // lưu dự phòng vào tab KK_NV
    try {
      const sh = tab_(T_NV, H_NV), n = sh.getLastRow(), old = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [];
      if (old.join('|') !== list.map(x => x.ten).join('|')) {
        if (n > 1) sh.getRange(2, 1, n - 1, 1).clearContent();
        add_(T_NV, H_NV, list.map(x => ({ ten: x.ten })));
      }
    } catch (e) {}
  } else {
    list = rows_(T_NV, H_NV).map(r => clean_(r.ten)).filter(Boolean).map(t => ({ ten: t, full: '', ma: '' }));
  }
  c.put('KK_NV', JSON.stringify(list), 600);
  return list;
}
function nvList_() { return nvInfo_().map(x => x.ten); }
function llvNv_() {
  const P = props_();
  let ss = null, id = P.getProperty('LLV_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    const it = DriveApp.getFilesByName(LLV_NAME);
    while (it.hasNext()) {
      const f = it.next();
      if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); P.setProperty('LLV_ID', f.getId()); break; }
    }
  }
  if (!ss) throw new Error('không thấy file');
  const sh = ss.getSheetByName('Trang tính1') || ss.getSheets()[0];
  const v = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 3).getDisplayValues();
  let start = v.findIndex(r => /họ tên/i.test(r[2]));
  const out = [];
  for (let i = start + 1; i < v.length; i++) {
    const ma = clean_(v[i][1]), full = clean_(v[i][2]);
    if (!full || /họ tên/i.test(full)) continue;
    if (out.some(x => x.full === full)) continue;
    out.push({ ma: ma, full: full, ten: full.split(' ').pop() });
  }
  out.forEach(x => {
    if (out.filter(y => same_(y.ten, x.ten)).length > 1) x.dup = true;
  });
  out.forEach(x => { if (x.dup) { x.ten = x.ten + ' (' + (x.ma.slice(-3) || x.full) + ')'; delete x.dup; } });
  return out;
}

/* ================= ADMIN ================= */
function hash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'kk1896|' + s, Utilities.Charset.UTF_8));
}
function toks_() { try { return JSON.parse(props_().getProperty('ADM_TOK') || '{}'); } catch (e) { return {}; } }
function adm_(tok) {
  const t = toks_(), at = t[String(tok || '')];
  if (!at || Date.now() - at > TOK_DAYS * 864e5) throw new Error('Hết phiên quản lý, đăng nhập lại.');
}
function appLogin(pw) {
  pw = String(pw || '');
  if (pw.length < 4) throw new Error('Mật khẩu ít nhất 4 ký tự');
  return lock_(() => {
    const P = props_(), saved = P.getProperty('ADM_PW');
    if (!saved) P.setProperty('ADM_PW', hash_(pw));          // lần đầu: đặt mật khẩu
    else if (saved !== hash_(pw)) throw new Error('Sai mật khẩu');
    const t = toks_(), now = Date.now();
    Object.keys(t).forEach(k => { if (now - t[k] > TOK_DAYS * 864e5) delete t[k]; });
    const keys = Object.keys(t).sort((a, b) => t[a] - t[b]);
    while (keys.length > 15) delete t[keys.shift()];
    const tok = Utilities.getUuid().replace(/-/g, '');
    t[tok] = now;
    P.setProperty('ADM_TOK', JSON.stringify(t));
    return { tok: tok, first: !saved };
  });
}
function appCheck(tok) { try { adm_(tok); return true; } catch (e) { return false; } }

/* ================= Đọc ================= */
/** Toàn bộ dữ liệu cho trang (không có gì bí mật). */
function appData() {
  const ky = rows_(T_KY, H_KY), chia = rows_(T_CHIA, H_CHIA);
  const by = {};
  chia.forEach(c => { (by[c.ky] = by[c.ky] || []).push({ stt: +c.stt || 0, nganh: c.nganh, nhom: c.nhom, nv: c.nv, xong: +c.xong || 0, xacNhan: c.xacNhan, lichSu: c.lichSu }); });
  const list = ky.map(k => ({
    id: k.id, ngay: k.ngay, han: +k.han || 0, nganh: k.nganh, ghiChu: k.ghiChu, tao: +k.tao || 0, dong: k.dong === '1',
    chia: (by[k.id] || []).sort((a, b) => a.stt - b.stt)
  })).sort((a, b) => b.han - a.han).slice(0, 60);
  const info = nvInfo_();
  return { ver: APP_VER, now: Date.now(), nv: info.map(x => x.ten), nvFull: info.reduce((o, x) => (o[x.ten] = x.full, o), {}), ky: list };
}
function appCatalog() { return catalog_(); }

/* ================= Nhân viên ================= */
/** NV bấm Hoàn tất (1 hoặc nhiều nhóm của mình), đã tick cam kết chịu trách nhiệm. */
function appDone(kyId, nhoms, ten, camKet) {
  ten = clean_(ten);
  if (!ten) throw new Error('Chưa chọn tên');
  if (camKet !== true) throw new Error('Phải xác nhận chịu trách nhiệm trước khi hoàn tất');
  nhoms = [].concat(nhoms || []).map(clean_);
  return lock_(() => {
    const k = rows_(T_KY, H_KY).find(r => r.id === kyId);
    if (!k) throw new Error('Kỳ kiểm kê không còn');
    if (k.dong === '1') throw new Error('Kỳ này đã đóng');
    const now = Date.now(), han = +k.han || 0;
    const mine = rows_(T_CHIA, H_CHIA).filter(c => c.ky === kyId && nhoms.indexOf(clean_(c.nhom)) >= 0);
    if (!mine.length) throw new Error('Không thấy nhóm cần hoàn tất');
    let n = 0;
    mine.forEach(c => {
      if (!same_(c.nv, ten)) throw new Error('Nhóm "' + c.nhom + '" không phải của ' + ten);
      if (+c.xong) return;
      c.xong = now;
      c.xacNhan = ten + ' xác nhận đã kiểm kỹ, đúng trạng thái, đúng thực tế và chịu trách nhiệm · ' + fmt_(now) + (han && now > han ? ' · TRỄ HẠN' : '');
      put_(T_CHIA, H_CHIA, c); n++;
    });
    return { n: n, tre: !!(han && now > han), at: now };
  });
}

/* ================= Quản lý ================= */
function parseHan_(d, t) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '') || !/^\d{1,2}:\d{2}$/.test(t || '')) throw new Error('Hạn chót chưa đúng');
  return Utilities.parseDate(d + ' ' + t, TZ, 'yyyy-MM-dd HH:mm').getTime();
}
/** Tạo kỳ: o = {ngay, hanNgay, hanGio, ghiChu, nhom:[{nganh, nhom}]} */
function appAdmCreate(tok, o) {
  adm_(tok);
  o = o || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.ngay || '')) throw new Error('Chưa chọn ngày kiểm kê');
  const han = parseHan_(o.hanNgay, o.hanGio);
  const list = (o.nhom || []).map(x => ({ nganh: clean_(x.nganh), nhom: clean_(x.nhom) })).filter(x => x.nhom);
  if (!list.length) throw new Error('Chưa chọn nhóm hàng nào');
  return lock_(() => {
    const id = 'K' + Date.now().toString(36).toUpperCase();
    const ng = list.map(x => x.nganh).filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
    add_(T_KY, H_KY, [{ id: id, ngay: o.ngay, han: han, nganh: ng, ghiChu: clean_(o.ghiChu), tao: Date.now(), dong: '' }]);
    add_(T_CHIA, H_CHIA, list.map((x, i) => ({ ky: id, stt: i + 1, nganh: x.nganh, nhom: x.nhom, nv: '', xong: '', xacNhan: '', lichSu: '' })));
    return { id: id };
  });
}
/** Giao tay: map {nhóm: tên NV hoặc ''}. Nhóm đã hoàn tất thì phải mở lại trước. */
function appAdmAssign(tok, kyId, map) {
  adm_(tok);
  map = map || {};
  return lock_(() => {
    let n = 0;
    rows_(T_CHIA, H_CHIA).forEach(c => {
      if (c.ky !== kyId || !(c.nhom in map)) return;
      const nv = clean_(map[c.nhom]);
      if (same_(nv, c.nv)) return;
      if (+c.xong) throw new Error('"' + c.nhom + '" đã hoàn tất, mở lại trước khi đổi người');
      c.nv = nv;
      c.lichSu = (c.lichSu ? c.lichSu + '\n' : '') + fmt_(Date.now()) + ' giao: ' + (nv || '(bỏ chia)');
      put_(T_CHIA, H_CHIA, c); n++;
    });
    return { n: n };
  });
}
/** Tự chia đều cho các NV được chọn. reset = chia lại cả nhóm đã chia (trừ nhóm đã hoàn tất). */
function appAdmAuto(tok, kyId, names, reset) {
  adm_(tok);
  names = [].concat(names || []).map(clean_).filter(Boolean);
  if (!names.length) throw new Error('Chọn ít nhất 1 nhân viên');
  return lock_(() => {
    const all = rows_(T_CHIA, H_CHIA).filter(c => c.ky === kyId).sort((a, b) => (+a.stt) - (+b.stt));
    const free = all.filter(c => !+c.xong && (reset || !c.nv));
    if (!free.length) throw new Error('Không còn nhóm nào để chia');
    const cnt = {};
    names.forEach(n => cnt[n] = 0);
    all.forEach(c => { if (free.indexOf(c) < 0) names.forEach(n => { if (same_(n, c.nv)) cnt[n]++; }); });
    const total = free.length + names.reduce((a, n) => a + cnt[n], 0);
    const base = Math.floor(total / names.length), extra = total % names.length;
    // mỗi người được bao nhiêu nhóm (người có sẵn ít hơn được ưu tiên phần dư)
    const order = names.slice().sort((a, b) => cnt[a] - cnt[b]);
    const want = {};
    order.forEach((n, i) => want[n] = Math.max(0, base + (i < extra ? 1 : 0) - cnt[n]));
    // giao theo khối liền nhau (các nhóm cùng ngành đi cùng 1 người)
    let pi = 0;
    const stamp = fmt_(Date.now());
    free.forEach(c => {
      while (pi < order.length && want[order[pi]] <= 0) pi++;
      const nv = order[Math.min(pi, order.length - 1)];
      want[nv]--;
      if (!same_(nv, c.nv)) {
        c.nv = nv;
        c.lichSu = (c.lichSu ? c.lichSu + '\n' : '') + stamp + ' tự chia: ' + nv;
        put_(T_CHIA, H_CHIA, c);
      }
    });
    return { n: free.length };
  });
}
/** Mở lại nhóm đã hoàn tất (NV phải kiểm và xác nhận lại). */
function appAdmReopen(tok, kyId, nhom) {
  adm_(tok);
  return lock_(() => {
    const c = rows_(T_CHIA, H_CHIA).find(r => r.ky === kyId && same_(r.nhom, nhom));
    if (!c) throw new Error('Không thấy nhóm');
    c.lichSu = (c.lichSu ? c.lichSu + '\n' : '') + fmt_(Date.now()) + ' mở lại (trước đó: ' + (c.xacNhan || 'chưa xong') + ')';
    c.xong = ''; c.xacNhan = '';
    put_(T_CHIA, H_CHIA, c);
    return true;
  });
}
/** Sửa kỳ: o = {hanNgay, hanGio, ghiChu, dong: true|false, xoa: true, them:[{nganh,nhom}], bo:[nhóm]} */
function appAdmKy(tok, kyId, o) {
  adm_(tok);
  o = o || {};
  return lock_(() => {
    const k = rows_(T_KY, H_KY).find(r => r.id === kyId);
    if (!k) throw new Error('Không thấy kỳ');
    if (o.xoa) {
      const sh = tab_(T_CHIA, H_CHIA);
      rows_(T_CHIA, H_CHIA).filter(c => c.ky === kyId).map(c => c._r).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
      tab_(T_KY, H_KY).deleteRow(k._r);
      return { xoa: true };
    }
    if (o.hanNgay) k.han = parseHan_(o.hanNgay, o.hanGio);
    if ('ghiChu' in o) k.ghiChu = clean_(o.ghiChu);
    if ('dong' in o) k.dong = o.dong ? '1' : '';
    const chia = rows_(T_CHIA, H_CHIA).filter(c => c.ky === kyId);
    if (o.bo && o.bo.length) {
      const sh = tab_(T_CHIA, H_CHIA);
      chia.filter(c => o.bo.some(b => same_(b, c.nhom))).map(c => c._r).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
    }
    if (o.them && o.them.length) {
      let stt = chia.reduce((m, c) => Math.max(m, +c.stt || 0), 0);
      const have = chia.map(c => clean_(c.nhom));
      const add = o.them.map(x => ({ nganh: clean_(x.nganh), nhom: clean_(x.nhom) })).filter(x => x.nhom && have.indexOf(x.nhom) < 0);
      add_(T_CHIA, H_CHIA, add.map(x => ({ ky: kyId, stt: ++stt, nganh: x.nganh, nhom: x.nhom, nv: '', xong: '', xacNhan: '', lichSu: '' })));
    }
    const ng = rows_(T_CHIA, H_CHIA).filter(c => c.ky === kyId).map(c => c.nganh).filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
    k.nganh = ng;
    put_(T_KY, H_KY, k);
    return true;
  });
}
/** Đọc lại danh sách NV từ "58250 - QL LLV" ngay (bỏ cache). */
function appAdmNvReload(tok) {
  adm_(tok);
  return nvInfo_(true);
}
