/**
 * 📊 BÁO CÁO BÁN HÀNG PG — LOADER
 * ------------------------------------------------------------
 * Dán đè TOÀN BỘ file Code.gs của dự án GAS "DATA PG", MỘT LẦN DUY NHẤT.
 * Từ đó GAS tự lấy code mới nhất (Code.gs + Index.html) từ GitHub:
 *   https://github.com/nguyenmhuutho-bot/danam/tree/main/pg/gas
 * Em sửa code trên GitHub → anh vào ⚙ Admin › Hệ thống › "🔄 Cập nhật code"
 * (hoặc đợi tối đa 10 phút) là trang dùng bản mới. Không phải dán lại.
 *
 * An toàn:
 *  - Bản tải được lưu dự phòng trong Drive; GitHub lỗi hoặc code mới hỏng thì dùng bản dự phòng.
 *  - Trang web chỉ gọi được các hàm tên bắt đầu bằng "app".
 */
const LOADER_SRC = 'https://raw.githubusercontent.com/nguyenmhuutho-bot/danam/main/pg/gas/';
const LOADER_TTL = 600; // giây: bao lâu thì kiểm tra GitHub lại một lần

/* ====== Cổng vào (Google gọi các hàm này) ====== */
function doGet(e) { return app_().doGet(e); }
function caiDat() { return app_().caiDat(); }
function guiBaoCaoCuoiNgay() { return app_().guiBaoCaoCuoiNgay(); }
function nhacChuaCoDon() { return app_().nhacChuaCoDon(); }
function datLaiMatKhau() { return app_().datLaiMatKhau(); }
function xemLinkSheet() { return app_().xemLinkSheet(); }
function testNtfy() { return app_().testNtfy(); }
/** Trang web gọi mọi chức năng qua đây. */
function api(name, args) {
  name = String(name || '');
  if (name === 'appReload') { loaderClear_(); return { ver: app_().APP_VER }; }
  if (!/^app[A-Z]\w*$/.test(name)) throw new Error('Không có chức năng ' + name);
  const fn = app_()[name];
  if (typeof fn !== 'function') throw new Error('Không có chức năng ' + name + ' (code trên GitHub chưa có?)');
  return fn.apply(null, args || []);
}
/** Chạy tay trong trình soạn thảo để xoá bộ nhớ đệm và tải lại ngay từ GitHub. */
function taiLaiCode() { loaderClear_(); Logger.log('Đang dùng phiên bản: ' + (app_().APP_VER || '?')); }

/* ====== Bên trong ====== */
let LOADER_APP = null;
function app_() {
  if (LOADER_APP) return LOADER_APP;
  const code = loaderFile_('Code.gs');
  const names = [];
  code.replace(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm, (m, n) => { names.push(n); return m; });
  const ver = (code.match(/const APP_VER = '([^']*)'/) || [])[1] || '';
  const ret = '\n;return {' + names.map(n => JSON.stringify(n) + ':' + n).join(',') + ',APP_VER:' + JSON.stringify(ver) + '};';
  const LOADER = { html: () => loaderFile_('Index.html'), ver: ver };
  LOADER_APP = new Function('LOADER', code + ret)(LOADER);
  return LOADER_APP;
}
const LOADER_FILES = ['Code.gs', 'Index.html'];
function loaderClear_() {
  const c = CacheService.getScriptCache();
  LOADER_FILES.forEach(n => {
    const k = Number(c.get('L_' + n + '_n') || 0);
    const keys = ['L_' + n + '_n'];
    for (let i = 0; i < k; i++) keys.push('L_' + n + '_' + i);
    c.removeAll(keys);
  });
  LOADER_APP = null;
}
/** Bộ nhớ đệm chia mảnh (1 mục tối đa 100 KB, trang ~270 KB). */
function cacheGet_(name) {
  const c = CacheService.getScriptCache();
  const n = Number(c.get('L_' + name + '_n') || 0);
  if (!n) return '';
  const keys = [];
  for (let i = 0; i < n; i++) keys.push('L_' + name + '_' + i);
  const got = c.getAll(keys);
  let s = '';
  for (const k of keys) { if (got[k] == null) return ''; s += got[k]; }
  return s;
}
function cachePut_(name, text) {
  const c = CacheService.getScriptCache(), size = 90000, o = {};
  let n = 0;
  for (let i = 0; i < text.length; i += size) o['L_' + name + '_' + (n++)] = text.slice(i, i + size);
  o['L_' + name + '_n'] = String(n);
  try { c.putAll(o, LOADER_TTL); } catch (e) { console.warn('Loader cache: ' + e.message); }
}
/** Lấy 1 file: bộ nhớ đệm → GitHub → bản dự phòng trong Drive. */
function loaderFile_(name) {
  const hit = cacheGet_(name);
  if (hit) return hit;
  const props = PropertiesService.getScriptProperties(), pk = 'L_BAK_' + name;
  let text = '';
  try {
    const res = UrlFetchApp.fetch(LOADER_SRC + name + '?t=' + Date.now(), { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('GitHub ' + res.getResponseCode());
    text = res.getContentText('UTF-8');
    if (name === 'Code.gs') new Function('LOADER', text); // kiểm tra cú pháp trước khi dùng
    if (text.length < 500) throw new Error('file quá ngắn');
  } catch (e) {
    console.warn('Loader: không lấy được ' + name + ' từ GitHub (' + e.message + '), dùng bản dự phòng');
    text = '';
  }
  if (text) {
    try {
      const id = props.getProperty(pk);
      let f = null;
      try { f = id ? DriveApp.getFileById(id) : null; } catch (e) { f = null; }
      if (!f || f.isTrashed()) props.setProperty(pk, DriveApp.createFile('pg-loader-' + name + '.txt', text, 'text/plain').getId());
      else if (f.getBlob().getDataAsString('UTF-8') !== text) f.setContent(text);
    } catch (e) { console.warn('Loader: không lưu được bản dự phòng: ' + e.message); }
  } else {
    const id = props.getProperty(pk);
    if (!id) throw new Error('Không tải được ' + name + ' từ GitHub và chưa có bản dự phòng. Thử lại sau ít phút.');
    text = DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8');
  }
  cachePut_(name, text);
  return text;
}
