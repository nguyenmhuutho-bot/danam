/**
 * 📘 ĐĂNG BÀI FANPAGE — LOADER
 * ------------------------------------------------------------
 * Dán file này vào Code.gs của GAS MỘT LẦN DUY NHẤT.
 * Từ đó, mỗi lần chạy, GAS tự lấy code mới nhất (Code.gs + Index.html) từ GitHub:
 *   https://github.com/nguyenmhuutho-bot/danam/tree/main/dangbai/gas
 * → em sửa code trên GitHub là trang tự dùng bản mới (chậm nhất ~10 phút), anh không phải dán nữa.
 *
 * An toàn:
 *  - Bản tải được lưu dự phòng trong Drive; GitHub lỗi hoặc code mới hỏng thì dùng bản dự phòng.
 *  - Trang web chỉ gọi được các hàm tên bắt đầu bằng "app".
 * File này gần như không bao giờ phải sửa lại.
 */
const LOADER_SRC = 'https://raw.githubusercontent.com/nguyenmhuutho-bot/danam/main/dangbai/gas/';
const LOADER_TTL = 600; // giây: bao lâu thì kiểm tra GitHub lại một lần

/* ====== Cổng vào (Google gọi các hàm này) ====== */
function doGet(e) { return app_().doGet(e); }
function doPost(e) { return app_().doPost(e); }
function tick() { return app_().tick(); }
function setup() { return app_().setup(); }
/** Trang web gọi mọi chức năng qua đây. */
function api(name, args) {
  name = String(name || '');
  if (name === 'appReload') { loaderClear_(); return app_().appLoad.apply(null, args || []); }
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
function loaderClear_() {
  const c = CacheService.getScriptCache();
  c.removeAll(['L_Code.gs', 'L_Index.html']);
  LOADER_APP = null;
}
/** Lấy 1 file: bộ nhớ đệm → GitHub → bản dự phòng trong Drive. */
function loaderFile_(name) {
  const cache = CacheService.getScriptCache(), key = 'L_' + name;
  const hit = cache.get(key);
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
    // lưu dự phòng vào Drive (chỉ khi nội dung đổi)
    try {
      const id = props.getProperty(pk);
      const f = id ? DriveApp.getFileById(id) : null;
      if (!f) props.setProperty(pk, DriveApp.createFile('dangbai-loader-' + name + '.txt', text, 'text/plain').getId());
      else if (f.getBlob().getDataAsString('UTF-8') !== text) f.setContent(text);
    } catch (e) { console.warn('Loader: không lưu được bản dự phòng: ' + e.message); }
  } else {
    const id = props.getProperty(pk);
    if (!id) throw new Error('Không tải được ' + name + ' từ GitHub và chưa có bản dự phòng. Thử lại sau ít phút.');
    text = DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8');
  }
  if (text.length < 95000) cache.put(key, text, LOADER_TTL);
  return text;
}
