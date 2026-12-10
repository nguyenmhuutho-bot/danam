/**
 * 📘 ĐĂNG BÀI FANPAGE — GAS riêng (không phụ thuộc app 58250)
 * ------------------------------------------------------------
 * Bài vào (tải ảnh lên trang / RSS page nguồn)
 *   → Gemini viết lại caption → GitHub sửa địa chỉ trên ảnh
 *   → NTFY báo "có bài chờ duyệt" → mở trang, xem bài + nội dung, bấm Duyệt
 *   → hẹn giờ đăng Facebook → đăng xong tự thêm vào "Bài cần share" của app 58250.
 *
 * Lần đầu: Triển khai › Tùy chọn triển khai mới › Ứng dụng web (Thực thi: Tôi · Ai có quyền: Bất kỳ ai)
 * rồi mở link web app → đặt mật khẩu → tab Cài đặt.
 */

/* ================== HẰNG SỐ ================== */
const APP_NAME = 'Đăng bài Fanpage';
const TZ = 'Asia/Ho_Chi_Minh';
const SHEET = 'DangBai';
const HEAD = ['ID', 'Tạo lúc', 'Nguồn', 'Người gửi', 'Caption gốc', 'Ảnh gốc (fileId)', 'Ảnh đã sửa (fileId)', 'Caption mới',
  'Trạng thái', 'Giờ đăng', 'FB post ID', 'Link bài', 'Ghi chú', 'Cập nhật', 'Dùng ảnh'];
const ST = {
  moi: 'Mới nhận', xuly: 'Đang xử lý', anh: 'Đang sửa ảnh', cho: 'Chờ duyệt',
  lich: 'Đã lên lịch', dang: 'Đã đăng', bo: 'Đã bỏ', loi: 'Lỗi'
};
const ACTIVE = [ST.moi, ST.xuly, ST.anh, ST.lich];
const APP_VER = '2026-12-11b (giao diện mới)'; // hiện ở Cài đặt → Tình trạng để biết đang chạy bản nào
const FB_VER = 'v23.0';
const GH_REPO = 'nguyenmhuutho-bot/danam';
const SHARE_SHEET_ID = '1oX4G7ff3uI3q4mZEqoivbi9VYwXlPGDXcQZ9iXv3evc'; // "58250 - AI - Dữ liệu"
const MAX_IMG = 10;
const KEEP_DAYS = 30;          // ảnh bài đã đăng / đã bỏ giữ 30 ngày
const GH_WAIT_MIN = 8;         // GitHub quá 8 phút chưa trả ảnh → dùng ảnh gốc

function defaults_() {
  return {
    on: true,
    lines: ['DMX 07', 'LÊ VĂN HIẾN', 'ĐÀ NẴNG'],
    shop: 'Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng',
    maps: 'https://maps.app.goo.gl/CLBnxBcyGGGzcHKJ7',
    footer: '📍 ĐIỆN MÁY XANH 07 LÊ VĂN HIẾN, NGŨ HÀNH SƠN, ĐÀ NẴNG\n🗺️ Chỉ đường: {maps}',
    hashtags: '#DienMayXanh #DMXLeVanHien #NguHanhSon #DaNang',
    prompt: [
      'Bạn là người viết bài Facebook cho cửa hàng {shop}.',
      'Viết lại BÀI GỐC bên dưới thành bài đăng Fanpage của cửa hàng:',
      '- Giữ đúng thông tin khuyến mãi, giá, thời gian, điều kiện. TUYỆT ĐỐI không tự thêm giá, quà, % giảm, ngày tháng không có trong bài gốc hoặc trong ảnh.',
      '- Được lấy thêm tên sản phẩm và giá đọc được trong ảnh.',
      '- Xoá mọi địa chỉ, số điện thoại, tên chi nhánh khác trong bài gốc (địa chỉ cửa hàng sẽ được thêm tự động ở cuối, bạn không cần viết).',
      '- Dùng chữ thường có dấu, KHÔNG dùng kiểu chữ in đậm đặc biệt (𝐀𝐁𝐂).',
      '- Dòng đầu là tiêu đề VIẾT HOA có emoji; sau đó các ý gạch đầu dòng ngắn có emoji; cuối cùng 1 câu mời khách ghé cửa hàng.',
      '- Dưới 120 chữ. Chỉ trả về nội dung bài, không giải thích, không dùng dấu ** hay markdown.'
    ].join('\n'),
    slots: ['07:30', '08:30', '11:30', '12:30'],
    share: true, shareSheet: SHARE_SHEET_ID, shareSang: '09:00', shareChieu: '17:00',
    remind: '20:00',             // giờ nhắc duyệt bài cho ngày mai (NTFY)
    model: 'gemini-flash-latest', imgModel: 'gemini-2.5-flash-image',
    ntfy: { server: 'https://ntfy.sh', topic: '' },
    sources: [
      { name: 'Điện Máy Xanh (trang chính)', fb: 'https://www.facebook.com/dienmayxanhcom', rss: '' },
      { name: 'Nguồn 2', fb: 'https://www.facebook.com/profile.php?id=61591588881986', rss: '' },
      { name: 'Nguồn 3', fb: 'https://www.facebook.com/profile.php?id=61572705819004', rss: '' },
      { name: 'Nguồn 4', fb: 'https://www.facebook.com/profile.php?id=61576893878233', rss: '' },
      { name: 'Nguồn 5', fb: 'https://www.facebook.com/profile.php?id=61550505105109', rss: '' },
      { name: 'Nguồn 6', fb: 'https://www.facebook.com/profile.php?id=100028842895360', rss: '' },
      { name: 'Nguồn 7', fb: 'https://www.facebook.com/profile.php?id=61583970256246', rss: '' }
    ]
  };
}

/* ================== TIỆN ÍCH ================== */
let PROPS_ = null;
function props_() {
  if (PROPS_) return PROPS_;
  const sp = PropertiesService.getScriptProperties();
  let all = null;
  const get = () => all || (all = sp.getProperties());
  PROPS_ = {
    getProperty: k => { const v = get()[k]; return v == null ? null : v; },
    setProperty: (k, v) => { sp.setProperty(k, String(v)); get()[k] = String(v); return PROPS_; },
    deleteProperty: k => { sp.deleteProperty(k); delete get()[k]; return PROPS_; },
    refresh: () => { all = null; }
  };
  return PROPS_;
}
function jsonProp_(k, def) { const v = props_().getProperty(k); if (!v) return def; try { return JSON.parse(v); } catch (e) { return def; } }
function nowInfo_() {
  const d = new Date(), hm = Utilities.formatDate(d, TZ, 'HH:mm');
  return { date: Utilities.formatDate(d, TZ, 'yyyy-MM-dd'), hm: hm, min: toMin_(hm) };
}
function toMin_(hm) { const p = String(hm).split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); }
function stamp_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function ageSec_(s) {
  if (!s) return 1e9;
  const t = new Date(String(s).replace(' ', 'T') + (String(s).length <= 16 ? ':00' : '') + '+07:00').getTime();
  return isNaN(t) ? 1e9 : (Date.now() - t) / 1000;
}
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  props_().refresh();
  try { return fn(); } finally { lock.releaseLock(); }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function lh3_(id, w) { return 'https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w' + (w || 800); }
/** Chữ in đậm kiểu 𝐀𝐁𝐂 → chữ thường */
function plain_(s) { return String(s || '').normalize('NFKC').replace(/\r/g, '').trim(); }
function cfg_() {
  const d = defaults_(), s = jsonProp_('CFG', null) || {};
  const c = Object.assign({}, d, s);
  ['lines', 'slots', 'sources'].forEach(k => { if (!Array.isArray(c[k]) || (k !== 'sources' && !c[k].length)) c[k] = d[k]; });
  c.ntfy = Object.assign({}, d.ntfy, s.ntfy || {});
  return c;
}
function fill_(text, cfg) { return String(text || '').replace(/\{(shop|maps)\}/g, (m, k) => cfg[k] || ''); }
function whenTxt_(label) { return label ? label.slice(11, 16) + ' ' + label.slice(8, 10) + '/' + label.slice(5, 7) : ''; }
function appUrl_() {
  const u = props_().getProperty('APP_URL');
  if (u) return u;
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}
/** Ghi lỗi gần nhất (xem ở tab Cài đặt) + báo NTFY tối đa 1 lần/giờ */
function errNote_(where, err) {
  const msg = String(where) + ': ' + String((err && err.message) || err).slice(0, 300);
  console.error(msg);
  try {
    props_().setProperty('ERR_LAST', stamp_() + ' · ' + msg);
    const c = CacheService.getScriptCache();
    if (!c.get('erralert')) { c.put('erralert', '1', 3600); ntfy_('⚠️ Đăng bài: có lỗi', msg, { prio: 4, tags: ['warning'] }); }
  } catch (e) {}
}

/* ================== DỮ LIỆU ================== */
function folder_() {
  const p = props_(), id = p.getProperty('FOLDER_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder(APP_NAME);
  p.setProperty('FOLDER_ID', f.getId());
  return f;
}
let SS_ = null;
function ss_() {
  if (SS_) return SS_;
  const p = props_(), id = p.getProperty('DB_ID');
  if (id) { try { SS_ = SpreadsheetApp.openById(id); } catch (e) { SS_ = null; } }
  if (!SS_) {
    SS_ = SpreadsheetApp.create(APP_NAME + ' - Dữ liệu');
    SS_.setSpreadsheetTimeZone(TZ);
    p.setProperty('DB_ID', SS_.getId());
    try { DriveApp.getFileById(SS_.getId()).moveTo(folder_()); } catch (e) {}
  }
  return SS_;
}
function sheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), HEAD.length).setNumberFormat('@');
    const def = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
    if (def && ss.getSheets().length > 1) ss.deleteSheet(def);
  }
  return sh;
}
function arr_(s) { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function rec_(r, row) {
  return { row: row, id: String(r[0]), at: r[1], src: r[2], by: r[3], cap0: r[4], img0: arr_(r[5]), img1: arr_(r[6]),
    cap1: r[7], st: r[8], when: r[9], fb: r[10], link: r[11], note: r[12], upd: r[13], use: r[14] || 'sua' };
}
function readAll_() {
  const sh = sheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, HEAD.length).getDisplayValues().map((r, i) => rec_(r, i + 2)).filter(r => r.id);
}
function get_(id) { return readAll_().filter(r => r.id === String(id))[0] || null; }
function save_(r) {
  r.upd = stamp_();
  const vals = [r.id, r.at, r.src, r.by, r.cap0, JSON.stringify(r.img0 || []), JSON.stringify(r.img1 || []), r.cap1,
    r.st, r.when, r.fb, r.link, String(r.note || '').slice(0, 500), r.upd, r.use || 'sua']
    .map(v => v == null ? '' : String(v)).map(v => /^[=+]/.test(v) ? "'" + v : v);
  const sh = sheet_();
  if (r.row) sh.getRange(r.row, 1, 1, vals.length).setValues([vals]);
  else withLock_(() => { sh.appendRow(vals); r.row = sh.getLastRow(); });
  if (ACTIVE.indexOf(r.st) >= 0) props_().setProperty('BUSY', '1');
  return r;
}
function newPost_(src, by, cap) {
  const id = withLock_(() => {
    const n = Number(props_().getProperty('SEQ') || 0) + 1;
    props_().setProperty('SEQ', String(n));
    return String(n);
  });
  return save_({ id: id, at: stamp_(), src: src, by: by || '', cap0: plain_(cap), img0: [], img1: [], cap1: '',
    st: ST.moi, when: '', fb: '', link: '', note: '', use: 'sua' });
}
function saveBlob_(blob, name) {
  const type = blob.getContentType() || 'image/jpeg';
  blob.setName(name + (/png/.test(type) ? '.png' : '.jpg'));
  const f = folder_().createFile(blob);
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} // để trang + NTFY hiện được ảnh
  return f.getId();
}
function addImg_(r, blob) {
  if (r.img0.length >= MAX_IMG) return false;
  r.img0.push(saveBlob_(blob, 'B' + r.id + '_' + (r.img0.length + 1)));
  save_(r);
  return true;
}
/** Ảnh sẽ đăng: ảnh đã sửa (mặc định) hoặc ảnh gốc */
function imgs_(r) { return (r.use !== 'goc' && r.img1 && r.img1.length ? r.img1 : r.img0) || []; }

/* ================== NTFY ================== */
function ntfy_(title, msg, o) {
  o = o || {};
  const c = cfg_().ntfy;
  if (!c.server || !c.topic) return false;
  const payload = { topic: c.topic, title: String(title).slice(0, 250), message: String(msg || title).slice(0, 3900), priority: o.prio || 3 };
  if (o.tags) payload.tags = o.tags;
  const url = appUrl_();
  if (url) {
    payload.click = url + (o.id ? '?id=' + o.id : '');
    payload.actions = [{ action: 'view', label: 'Mở trang duyệt', url: payload.click }];
  }
  if (o.attach) payload.attach = o.attach;
  const headers = {}, tok = props_().getProperty('NTFY_TOKEN');
  if (tok) headers.Authorization = 'Bearer ' + tok;
  const res = UrlFetchApp.fetch(String(c.server).replace(/\/+$/, ''), {
    method: 'post', contentType: 'application/json', headers: headers, payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code >= 200 && code < 300) return true;
  if (o.throw) throw new Error('NTFY lỗi ' + code + ': ' + res.getContentText().slice(0, 150));
  console.error('NTFY lỗi ' + code);
  return false;
}
function ntfyReady_(r) {
  const n = readAll_().filter(x => x.st === ST.cho).length;
  const first = String(r.cap1 || r.cap0 || '').split('\n').filter(s => s.trim())[0] || '';
  const im = imgs_(r)[0];
  ntfy_('🆕 Bài #' + r.id + ' chờ duyệt' + (n > 1 ? ' (' + n + ' bài đang chờ)' : ''),
    first + (r.note ? '\n⚠️ ' + r.note : '') + '\nBấm để mở trang duyệt.',
    { id: r.id, tags: ['newspaper'], attach: im ? lh3_(im, 1080) : '' });
}

/* ================== WEB APP ================== */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.p === 'dbimg') return imgGet_(p);
  return HtmlService.createHtmlOutputFromFile('Index').setTitle(APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  if (body.dbImg) return imgPost_(body.dbImg);
  return json_({ ok: false });
}

/* ================== MẬT KHẨU ================== */
function auth_(pw) {
  const real = props_().getProperty('PW');
  if (!real) throw new Error('Chưa đặt mật khẩu');
  const cache = CacheService.getScriptCache(), fails = Number(cache.get('pwfail') || 0);
  if (fails >= 20) throw new Error('Nhập sai quá nhiều lần, thử lại sau 15 phút.');
  if (hash_(pw) !== real) { cache.put('pwfail', String(fails + 1), 900); throw new Error('Sai mật khẩu.'); }
}
function hash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'dangbai|' + String(s || ''), Utilities.Charset.UTF_8));
}
/** Lần đầu (chưa có mật khẩu): đặt mật khẩu mới */
function appInit(newPw) {
  if (props_().getProperty('PW')) throw new Error('Đã có mật khẩu');
  if (String(newPw || '').length < 4) throw new Error('Mật khẩu tối thiểu 4 ký tự');
  props_().setProperty('PW', hash_(newPw));
  setup();
  return true;
}
function appHasPw() { return !!props_().getProperty('PW'); }
function appSetPw(pw, newPw) {
  auth_(pw);
  if (String(newPw || '').length < 4) throw new Error('Mật khẩu tối thiểu 4 ký tự');
  props_().setProperty('PW', hash_(newPw));
  return true;
}

/* ================== TRÌNH KÍCH HOẠT ================== */
/** Tạo Sheet, thư mục ảnh, cài trình kích hoạt (chạy tự động khi đặt mật khẩu). */
function setup() {
  sheet_(); folder_();
  const ts = ScriptApp.getProjectTriggers();
  if (!ts.some(t => t.getHandlerFunction() === 'tick')) ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  return 'OK';
}
/** Mỗi 5 phút: xử lý bài mới (RSS), GitHub quá lâu, kiểm tra bài đã đăng, nhắc duyệt, dọn ảnh. */
function tick() {
  const cache = CacheService.getScriptCache();
  if (cache.get('tick')) return;
  cache.put('tick', '1', 280);
  try {
    if (!cfg_().on) return;
    props_().setProperty('LAST_TICK', stamp_());
    const step = (name, fn) => { try { fn(); } catch (e) { errNote_(name, (e && e.stack) || e); } };
    step('RSS', rss_);
    if (props_().getProperty('BUSY') === '1') step('XỬ LÝ', work_);
    step('NHẮC DUYỆT', remind_);
    step('DỌN ẢNH', cleanup_);
  } finally { cache.remove('tick'); }
}
function work_() {
  const recs = readAll_();
  let done = 0, active = 0;
  recs.forEach(r => {
    if (ACTIVE.indexOf(r.st) >= 0) active++;
    try {
      if (r.st === ST.moi) {
        if (!r.img0.length) { if (ageSec_(r.at) > 1800) { r.st = ST.bo; r.note = 'Không có ảnh'; save_(r); } return; }
        if (ageSec_(r.upd) < 60 || done >= 3) return;
        done++;
        process_(r);
      } else if (r.st === ST.xuly && ageSec_(r.upd) > 600) {
        r.st = ST.moi; r.note = 'Xử lý lại'; save_(r);
      } else if (r.st === ST.anh && ageSec_(r.upd) > GH_WAIT_MIN * 60) {
        props_().deleteProperty('JOB_' + r.id);
        r.img1 = []; r.use = 'goc'; r.st = ST.cho;
        r.note = 'Chưa sửa được ảnh (GitHub quá lâu) → đang dùng ảnh gốc, bấm 🎨 để sửa bằng AI';
        save_(r); ntfyReady_(r);
      } else if (r.st === ST.lich && r.fb) {
        const t = new Date(String(r.when).replace(' ', 'T') + ':00+07:00').getTime();
        if (Date.now() < t + 60000) return;
        const b = fb_(r.fb, { fields: 'is_published,permalink_url' }, 'get');
        if (b.is_published) {
          r.st = ST.dang; r.link = b.permalink_url || ''; save_(r);
          addShare_(r);
        } else if (Date.now() > t + 3600000 && r.note.indexOf('chưa thấy đăng') < 0) {
          r.note = 'Quá giờ 1 tiếng mà Facebook chưa thấy đăng, kiểm tra trong Meta Business Suite'; save_(r);
          ntfy_('⚠️ Bài #' + r.id + ' chưa đăng', r.note, { id: r.id, prio: 4, tags: ['warning'] });
        }
      }
    } catch (e) { errNote_('BÀI #' + r.id, (e && e.stack) || e); }
  });
  if (!active) props_().setProperty('BUSY', '0');
}
/** Viết caption (Gemini) rồi gửi ảnh cho GitHub sửa. */
function process_(r) {
  r.st = ST.xuly; r.note = ''; save_(r);
  r.cap1 = caption_(r);
  if (props_().getProperty('GH_TOKEN')) {
    try { ghDispatch_(r); r.st = ST.anh; save_(r); return r; }
    catch (e) { r.note = (r.note ? r.note + ' · ' : '') + 'Không gọi được GitHub: ' + e.message; }
  } else r.note = (r.note ? r.note + ' · ' : '') + 'Chưa cài GitHub → dùng ảnh gốc';
  r.use = 'goc'; r.st = ST.cho; save_(r);
  ntfyReady_(r);
  return r;
}
/** 20:00: ngày mai còn khung giờ trống mà có bài chờ duyệt → nhắc */
function remind_() {
  const c = cfg_(), now = nowInfo_();
  if (!c.remind || now.min < toMin_(c.remind) || props_().getProperty('REMIND') === now.date) return;
  props_().setProperty('REMIND', now.date);
  const recs = readAll_();
  const tmr = Utilities.formatDate(new Date(Date.now() + 86400000), TZ, 'yyyy-MM-dd');
  const taken = recs.filter(r => (r.st === ST.lich || r.st === ST.dang) && String(r.when).slice(0, 10) === tmr).length;
  const wait = recs.filter(r => r.st === ST.cho).length;
  if (taken >= c.slots.length) return;
  ntfy_('📅 Ngày mai mới có ' + taken + '/' + c.slots.length + ' bài',
    wait ? 'Có ' + wait + ' bài đang chờ duyệt. Bấm để duyệt.' : 'Chưa có bài chờ duyệt, anh gửi thêm bài nhé.', { prio: 3, tags: ['calendar'] });
}

/* ================== GEMINI ================== */
function gemini_(parts, model, gen) {
  const key = props_().getProperty('GEMINI_KEY');
  if (!key) throw new Error('Chưa nhập Gemini API key');
  // Viết chữ: máy chủ quá tải (429/500/503) thì thử lại; quá tải mãi hoặc model không còn (404) thì đổi sang model dự phòng.
  const isImg = !!(gen && gen.responseModalities);
  const models = [model].concat(isImg ? [] : ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.5-flash-lite']).filter((m, i, a) => m && a.indexOf(m) === i);
  let last = '';
  for (let i = 0; i < models.length; i++) {
    for (let t = 0; t < 2; t++) {
      const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(models[i]) + ':generateContent', {
        method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true,
        payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: Object.assign({ temperature: 0.7 }, gen || {}) })
      });
      let b = {};
      try { b = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
      const code = res.getResponseCode();
      if (code === 200) return (((b.candidates || [])[0] || {}).content || {}).parts || [];
      last = 'Gemini ' + code + ' (' + models[i] + '): ' + String((b.error && b.error.message) || '').slice(0, 200);
      if (code === 404 && i < models.length - 1) break;
      if ([429, 500, 503].indexOf(code) < 0) throw new Error(last);
      if (t === 0) Utilities.sleep(3000);
    }
  }
  throw new Error(last);
}
function imgPart_(fileId) {
  const blob = DriveApp.getFileById(fileId).getBlob();
  return { inlineData: { mimeType: blob.getContentType() || 'image/jpeg', data: Utilities.base64Encode(blob.getBytes()) } };
}
/** Đổi "ĐMX/ĐIỆN MÁY XANH <số> <đường>" của chi nhánh khác thành địa chỉ cửa hàng mình. */
function fixAddr_(text, cfg) {
  const lines = (cfg.lines || []).map(x => String(x).trim()).filter(Boolean);
  const iNum = lines.findIndex(x => /\d/.test(x));
  if (iNum < 0) return text;
  const num = (lines[iNum].match(/\d+[a-zA-Z]?(?:\/\d+)?/) || [''])[0];
  const street = lines[iNum + 1] && !/\d/.test(lines[iNum + 1]) ? lines[iNum + 1] : '';
  if (!num) return text;
  const title = t => t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const re = /(điện máy xanh|đmx|dmx)([ \t]*[-–:]?[ \t]*)(\d+[a-z]?(?:\/\d+)?)(?:([ \t]+)([\p{L}. \t]*?\p{L})(?=[ \t]*(?:[,–\-|•(]|$|[^\p{L}\p{N}\s])))?/gimu;
  return String(text || '').replace(re, (m, brand, sep, n, sp, st) => {
    if (n === num) return m;
    if (!street || !st) return brand + sep + num + (sp || '') + (st || '');
    return brand + sep + num + sp + (st === st.toUpperCase() ? street.toUpperCase() : title(street));
  });
}
function withFooter_(body, cfg) {
  body = fixAddr_(plain_(body).replace(/\*\*/g, ''), cfg);
  // Bỏ nhãn "Dòng 1:" và gạch đầu dòng "- " trước emoji mà AI hay chép theo câu lệnh.
  body = body.split('\n').map(l => l.replace(/^\s*[-*•]?\s*Dòng\s*\d+\s*[:.]\s*/iu, '').replace(/^\s*[-*•]\s+(?=\p{Extended_Pictographic})/u, '')).join('\n');
  const foot = fill_(cfg.footer, cfg).trim();
  if (!foot || (cfg.maps && body.indexOf(cfg.maps) >= 0)) return body;
  // Dòng địa chỉ 📍 trong bài bỏ đi, vì cuối bài đã có địa chỉ cửa hàng.
  body = body.split('\n').filter(l => !/^\s*📍/u.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return [body, foot, String(cfg.hashtags || '').trim()].filter(Boolean).join('\n\n');
}
function caption_(r, srcText) {
  const cfg = cfg_();
  const src = plain_(srcText != null ? srcText : r.cap0);
  const parts = [{ text: fill_(cfg.prompt, cfg) + '\n\nBÀI GỐC:\n' + (src || '(bài gốc không có chữ, hãy viết theo nội dung trong ảnh)') }];
  try { if (r && r.img0 && r.img0[0]) parts.push(imgPart_(r.img0[0])); } catch (e) {}
  try {
    const out = gemini_(parts, cfg.model).filter(p => p.text).map(p => p.text).join('').trim();
    if (!out) throw new Error('Gemini không trả lời');
    return withFooter_(out, cfg);
  } catch (e) {
    if (r) r.note = (r.note ? r.note + ' · ' : '') + 'Caption giữ nguyên bài gốc (' + e.message + ')';
    return withFooter_(src, cfg);
  }
}
function aiImage_(r) {
  const cfg = cfg_();
  const ask = 'Trong ảnh quảng cáo này có địa chỉ một cửa hàng Điện Máy Xanh (ví dụ dạng "DMX 242 NGUYỄN HỮU THỌ ĐÀ NẴNG"). ' +
    'Hãy đổi ĐÚNG phần chữ địa chỉ đó thành:\n' + cfg.lines.join('\n') + '\n' +
    'Giữ nguyên font chữ, màu chữ, cỡ chữ, vị trí, số dòng và toàn bộ phần còn lại của ảnh. Viết đúng chính tả tiếng Việt có dấu. Không thêm chữ nào khác.';
  return r.img0.map((fid, i) => {
    const parts = gemini_([{ text: ask }, imgPart_(fid)], cfg.imgModel, { responseModalities: ['TEXT', 'IMAGE'] });
    const img = parts.filter(p => p.inlineData || p.inline_data)[0];
    if (!img) throw new Error('Gemini không trả về ảnh');
    const d = img.inlineData || img.inline_data;
    return saveBlob_(Utilities.newBlob(Utilities.base64Decode(d.data), d.mimeType || d.mime_type || 'image/png'), 'B' + r.id + '_' + (i + 1) + '_ai');
  });
}

/* ================== GITHUB (sửa địa chỉ trên ảnh) ================== */
function ghDispatch_(r, test) {
  const tok = props_().getProperty('GH_TOKEN');
  if (!tok) throw new Error('Chưa nhập GitHub token');
  const repo = props_().getProperty('GH_REPO') || GH_REPO;
  let payload;
  if (test) payload = { test: 1 };
  else {
    const url = appUrl_();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) throw new Error('Chưa có link web app (/exec) — nhập ở tab Cài đặt');
    const k = Utilities.getUuid().replace(/-/g, '');
    props_().setProperty('JOB_' + r.id, JSON.stringify({ k: k, exp: Date.now() + 30 * 60000 }));
    payload = { u: url, j: String(r.id), k: k };
  }
  const res = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/dispatches', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    payload: JSON.stringify({ event_type: 'sua-anh', client_payload: payload })
  });
  if (res.getResponseCode() !== 204) throw new Error('GitHub ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 150));
}
function jobOk_(id, k) { const j = jsonProp_('JOB_' + id, null); return !!(j && k && j.k === String(k) && Date.now() < j.exp); }
function imgGet_(p) {
  if (!jobOk_(p.job, p.k)) return json_({ ok: false, msg: 'Mã không hợp lệ hoặc đã hết hạn' });
  const r = get_(p.job);
  if (!r) return json_({ ok: false, msg: 'Không thấy bài' });
  return json_({ ok: true, lines: cfg_().lines,
    images: r.img0.map((fid, i) => ({ i: i, b64: Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()) })) });
}
function imgPost_(d) {
  if (!d || !jobOk_(d.job, d.k)) return json_({ ok: false, msg: 'Mã không hợp lệ hoặc đã hết hạn' });
  props_().deleteProperty('JOB_' + d.job);
  const r = get_(d.job);
  if (!r || r.st !== ST.anh) return json_({ ok: true, msg: 'Bài đã chuyển trạng thái' });
  const notes = [];
  r.img1 = r.img0.map((fid, i) => {
    const x = (d.results || []).filter(o => Number(o.i) === i)[0];
    if (x && x.b64) return saveBlob_(Utilities.newBlob(Utilities.base64Decode(x.b64), 'image/jpeg'), 'B' + r.id + '_' + (i + 1) + '_sua');
    notes.push('Ảnh ' + (i + 1) + ': ' + ((x && x.reason) || 'không sửa được') + ' → giữ ảnh gốc');
    return fid;
  });
  if (notes.length) r.note = (r.note ? r.note + ' · ' : '') + notes.join(' · ');
  r.use = 'sua'; r.st = ST.cho;
  save_(r);
  try { ntfyReady_(r); } catch (e) {}
  return json_({ ok: true });
}

/* ================== FACEBOOK ================== */
function fb_(path, params, method, token) {
  token = token || props_().getProperty('FB_PAGE_TOKEN');
  if (!token) throw new Error('Chưa kết nối Facebook');
  let url = 'https://graph.facebook.com/' + FB_VER + '/' + path;
  const opt = { method: method || 'post', muteHttpExceptions: true };
  const all = Object.assign({}, params || {}, { access_token: token });
  if (opt.method === 'get' || opt.method === 'delete') url += '?' + Object.keys(all).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(all[k])).join('&');
  else opt.payload = all;
  const res = UrlFetchApp.fetch(url, opt);
  let b = {};
  try { b = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (b.error) throw new Error('Facebook: ' + (b.error.error_user_msg || b.error.message || res.getResponseCode()));
  return b;
}
function fbPublish_(r, t) {
  const page = props_().getProperty('FB_PAGE_ID');
  if (!page) throw new Error('Chưa kết nối Facebook');
  const media = imgs_(r).map(fid => fb_(page + '/photos', { source: DriveApp.getFileById(fid).getBlob(), published: 'false', temporary: t ? 'true' : 'false' }).id);
  const p = { message: r.cap1 || r.cap0 || '' };
  media.forEach((m, i) => { p['attached_media[' + i + ']'] = JSON.stringify({ media_fbid: m }); });
  if (t) { p.published = 'false'; p.scheduled_publish_time = String(Math.floor(t / 1000)); }
  return fb_(page + '/feed', p).id;
}
/** Các khung giờ trống sắp tới (cách hiện tại ≥ 15 phút) */
function freeSlots_(recs, n) {
  const c = cfg_(), taken = {};
  recs.forEach(r => { if ((r.st === ST.lich || r.st === ST.dang) && r.when) taken[String(r.when).slice(0, 16)] = 1; });
  const min = Date.now() + 15 * 60000, out = [];
  const slots = c.slots.filter(s => /^\d{2}:\d{2}$/.test(s)).sort();
  for (let d = 0; d < 30 && out.length < n; d++) {
    const date = Utilities.formatDate(new Date(Date.now() + d * 86400000), TZ, 'yyyy-MM-dd');
    slots.forEach(s => {
      const label = date + ' ' + s, t = new Date(date + 'T' + s + ':00+07:00').getTime();
      if (t >= min && !taken[label] && out.length < n) out.push({ label: label, t: t, txt: whenTxt_(label) });
    });
  }
  return out;
}
/** Đăng xong → thêm vào "Bài cần share" của app 58250 (sheet Posts) */
function addShare_(r) {
  const c = cfg_();
  if (!c.share || !c.shareSheet || !r.link) return;
  const hm = String(r.when).slice(11, 16);
  const shift = toMin_(hm) < toMin_(c.shareSang) ? 'sang' : (toMin_(hm) < toMin_(c.shareChieu) ? 'chieu' : '');
  if (!shift || String(r.when).slice(0, 10) !== nowInfo_().date) return;
  try {
    const sh = SpreadsheetApp.openById(c.shareSheet).getSheetByName('Posts');
    if (!sh) throw new Error('Không thấy sheet "Posts"');
    const title = ('📘 ' + (String(r.cap1 || r.cap0).split('\n').filter(s => s.trim())[0] || 'Bài Fanpage #' + r.id)).slice(0, 120);
    const n = nowInfo_();
    sh.appendRow([Utilities.getUuid().slice(0, 8), shift, title, r.link, n.date + ' ' + n.hm, '', 'Bot đăng bài']);
  } catch (e) { errNote_('THÊM BÀI CẦN SHARE', e); }
}

/* ================== HÀNH ĐỘNG DUYỆT ================== */
function action_(id, act, arg) {
  const recs = readAll_();
  const r = recs.filter(x => x.id === String(id))[0];
  if (!r) throw new Error('Không thấy bài #' + id);
  const need = sts => { if (sts.indexOf(r.st) < 0) throw new Error('Bài #' + r.id + ' đang "' + r.st + '"'); };
  if (act === 'ok') {
    need([ST.cho]);
    if (arg && arg.cap != null) r.cap1 = withFooter_(arg.cap, cfg_());
    const free = freeSlots_(recs, 60);
    const s = (arg && arg.slot ? free.filter(x => x.label === arg.slot)[0] : null) || free[0];
    if (!s) throw new Error('Hết khung giờ trống trong 30 ngày');
    r.fb = fbPublish_(r, s.t); r.when = s.label; r.st = ST.lich; r.note = ''; save_(r);
    return '✅ Bài #' + r.id + ' sẽ đăng lúc ' + s.txt;
  }
  if (act === 'now') {
    need([ST.cho]);
    if (arg && arg.cap != null) r.cap1 = withFooter_(arg.cap, cfg_());
    r.fb = fbPublish_(r, null); r.when = nowInfo_().date + ' ' + nowInfo_().hm; r.st = ST.dang; r.note = '';
    try { Utilities.sleep(1500); r.link = fb_(r.fb, { fields: 'permalink_url' }, 'get').permalink_url || ''; } catch (e) {}
    save_(r); addShare_(r);
    return '⚡ Bài #' + r.id + ' đã đăng';
  }
  if (act === 'no') { need([ST.moi, ST.xuly, ST.anh, ST.cho, ST.loi]); r.st = ST.bo; save_(r); return '❌ Đã bỏ bài #' + r.id; }
  if (act === 'unsched') {
    need([ST.lich]);
    try { fb_(r.fb, {}, 'delete'); } catch (e) { if (!/does not exist|Unsupported/i.test(e.message)) throw e; }
    r.fb = ''; r.when = ''; r.st = ST.cho; save_(r);
    return '↩️ Đã huỷ lịch, bài #' + r.id + ' quay về Chờ duyệt';
  }
  if (act === 'setcap') { need([ST.cho]); r.cap1 = withFooter_(arg && arg.cap, cfg_()); save_(r); return '💾 Đã lưu caption bài #' + r.id; }
  if (act === 're') { need([ST.cho]); r.note = ''; r.cap1 = caption_(r); save_(r); return '🔄 Đã viết lại caption bài #' + r.id; }
  if (act === 'ai') { need([ST.cho]); r.img1 = aiImage_(r); r.use = 'sua'; r.note = 'Ảnh sửa bằng AI — xem kỹ chữ có dấu'; save_(r); return '🎨 Đã sửa ảnh bài #' + r.id + ' bằng AI'; }
  if (act === 'goc') { need([ST.cho]); r.use = 'goc'; save_(r); return '🖼 Bài #' + r.id + ' sẽ dùng ảnh gốc'; }
  if (act === 'sua') { need([ST.cho]); if (!r.img1.length) throw new Error('Bài chưa có ảnh đã sửa'); r.use = 'sua'; save_(r); return '🖼 Bài #' + r.id + ' sẽ dùng ảnh đã sửa'; }
  if (act === 'retry') { need([ST.cho, ST.loi]); r.st = ST.moi; save_(r); process_(r); return '🔁 Đang xử lý lại bài #' + r.id; }
  throw new Error('Lệnh không hợp lệ');
}

/* ================== RSS (page nguồn) ================== */
function rss_() {
  const feeds = cfg_().sources.filter(x => x.rss);
  if (!feeds.length) return;
  const p = props_(), last = Number(p.getProperty('RSS_LAST') || 0);
  if (Date.now() - last < 30 * 60000) return;
  p.setProperty('RSS_LAST', String(Date.now()));
  const seen = jsonProp_('RSS_SEEN', {}) || {};
  const hash = s => Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s)).slice(0, 10);
  const next = {};
  feeds.forEach(src => {
    const hk = hash(src.rss), old = seen[hk];
    try {
      const res = UrlFetchApp.fetch(src.rss, { muteHttpExceptions: true });
      if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
      const items = rssItems_(res.getContentText());
      if (!old) { next[hk] = items.map(it => hash(it.key)).slice(0, 40); return; } // lần đầu: chỉ ghi nhớ
      const list = old.slice();
      items.slice(0, 5).reverse().forEach(it => {
        const k = hash(it.key);
        if (list.indexOf(k) >= 0) return;
        list.unshift(k);
        if (!it.images.length) return;
        const r = newPost_('RSS', src.name || it.source || '', it.text || it.title);
        it.images.slice(0, 4).forEach(u => { try { const b = UrlFetchApp.fetch(u, { muteHttpExceptions: true }); if (b.getResponseCode() === 200) addImg_(r, b.getBlob()); } catch (e) {} });
      });
      next[hk] = list.slice(0, 40);
    } catch (e) {
      if (old) next[hk] = old;
      errNote_('RSS ' + (src.name || ''), e);
    }
  });
  p.setProperty('RSS_SEEN', JSON.stringify(next));
}
function rssItems_(xml) {
  const root = XmlService.parse(xml).getRootElement();
  const MEDIA = XmlService.getNamespace('http://search.yahoo.com/mrss/');
  const ATOM = XmlService.getNamespace('http://www.w3.org/2005/Atom');
  const strip = s => String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n').trim();
  const imgsIn = html => { const out = [], re = /<img[^>]+src=["']([^"']+)["']/gi; let m; while ((m = re.exec(String(html || '')))) out.push(m[1].replace(/&amp;/g, '&')); return out; };
  const uniq = a => a.filter((u, i) => a.indexOf(u) === i);
  const out = [], channel = root.getChild('channel');
  if (channel) {
    const source = channel.getChildText('title') || '';
    channel.getChildren('item').forEach(it => {
      const desc = it.getChildText('description') || '', imgs = [];
      it.getChildren('enclosure').forEach(e => { const u = e.getAttribute('url'), t = e.getAttribute('type'); if (u && (!t || /image/.test(t.getValue()))) imgs.push(u.getValue()); });
      it.getChildren('content', MEDIA).forEach(e => { const u = e.getAttribute('url'); if (u) imgs.push(u.getValue()); });
      imgsIn(desc).forEach(u => imgs.push(u));
      out.push({ key: it.getChildText('guid') || it.getChildText('link') || it.getChildText('title') || desc.slice(0, 80),
        title: it.getChildText('title') || '', text: strip(desc), images: uniq(imgs), source: source });
    });
  } else if (root.getName() === 'feed') {
    const source = root.getChildText('title', ATOM) || '';
    root.getChildren('entry', ATOM).forEach(it => {
      const html = it.getChildText('content', ATOM) || it.getChildText('summary', ATOM) || '', imgs = imgsIn(html);
      it.getChildren('link', ATOM).forEach(l => { const r = l.getAttribute('rel'), t = l.getAttribute('type'); if (r && r.getValue() === 'enclosure' && t && /image/.test(t.getValue())) imgs.push(l.getAttribute('href').getValue()); });
      out.push({ key: it.getChildText('id', ATOM) || it.getChildText('title', ATOM) || html.slice(0, 80), title: it.getChildText('title', ATOM) || '',
        text: strip(html), images: uniq(imgs), source: source });
    });
  }
  return out;
}

/* ================== DỌN ẢNH CŨ ================== */
function cleanup_() {
  const today = nowInfo_().date, p = props_();
  if (p.getProperty('CLEAN') === today) return;
  p.setProperty('CLEAN', today);
  readAll_().forEach(r => {
    if ([ST.dang, ST.bo].indexOf(r.st) < 0 || ageSec_(r.at) < KEEP_DAYS * 86400 || (!r.img0.length && !r.img1.length)) return;
    r.img0.concat(r.img1).forEach(id => { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
    r.img0 = []; r.img1 = []; r.note = (r.note ? r.note + ' · ' : '') + 'Đã dọn ảnh';
    save_(r);
  });
}

/* ================== HÀM GỌI TỪ TRANG (google.script.run) ================== */
function view_(r) {
  return { id: r.id, at: r.at, src: r.src, by: r.by, st: r.st, when: r.when, whenTxt: whenTxt_(r.when), link: r.link, note: r.note,
    cap: r.cap1 || r.cap0, cap0: r.cap0, use: r.use,
    img0: r.img0.map(f => lh3_(f, 1080)), img1: r.img1.map(f => lh3_(f, 1080)) };
}
function data_() {
  const recs = readAll_(), p = props_(), c = cfg_();
  const by = sts => recs.filter(r => sts.indexOf(r.st) >= 0);
  return {
    cho: by([ST.cho]).map(view_),
    xuly: by([ST.moi, ST.xuly, ST.anh, ST.loi]).map(view_),
    lich: by([ST.lich]).sort((a, b) => a.when < b.when ? -1 : 1).map(view_),
    xong: by([ST.dang, ST.bo]).slice(-30).reverse().map(view_),
    slots: freeSlots_(recs, 12).map(s => ({ label: s.label, txt: s.txt })),
    st: {
      ver: APP_VER,
      gemini: !!p.getProperty('GEMINI_KEY'),
      fb: p.getProperty('FB_PAGE_ID') ? (p.getProperty('FB_PAGE_NAME') || p.getProperty('FB_PAGE_ID')) : '',
      fbExp: p.getProperty('FB_TOKEN_EXP') || '', fbApp: !!(p.getProperty('FB_APP_ID') && p.getProperty('FB_APP_SECRET')),
      gh: !!p.getProperty('GH_TOKEN'), ghRepo: p.getProperty('GH_REPO') || GH_REPO,
      ntfy: !!c.ntfy.topic, ntfyTok: !!p.getProperty('NTFY_TOKEN'),
      url: appUrl_(), trigger: ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'tick'),
      lastTick: p.getProperty('LAST_TICK') || '', err: p.getProperty('ERR_LAST') || '', upd: p.getProperty('UPD_LAST') || ''
    },
    cfg: c, ST: ST, today: nowInfo_().date, tomorrow: Utilities.formatDate(new Date(Date.now() + 86400000), TZ, 'yyyy-MM-dd'), now: nowInfo_().hm
  };
}
function appLoad(pw) { auth_(pw); return data_(); }
function appAction(pw, id, act, arg) { auth_(pw); const msg = action_(id, act, arg); const d = data_(); d.msg = msg; return d; }
/** Tạo bài từ trang: images = ['data:image/jpeg;base64,...'] (trang đã thu nhỏ ảnh) */
function appUpload(pw, caption, images, by) {
  auth_(pw);
  if (!images || !images.length) throw new Error('Chưa chọn ảnh');
  const r = newPost_('Tải lên', String(by || '').slice(0, 40), caption);
  images.slice(0, MAX_IMG).forEach((d, i) => {
    const m = /^data:(image\/[\w+.-]+);base64,(.+)$/.exec(String(d));
    if (m) r.img0.push(saveBlob_(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1]), 'B' + r.id + '_' + (i + 1)));
  });
  save_(r);
  return r.id;
}
/** Xử lý ngay (Gemini + GitHub) sau khi tải lên, khỏi đợi 5 phút */
function appProcess(pw, id) {
  auth_(pw);
  const r = get_(id);
  if (r && r.st === ST.moi && r.img0.length) process_(r);
  const d = data_(); d.msg = '📥 Đã nhận bài #' + id + '. Ảnh đang được sửa (khoảng 1 phút), NTFY sẽ báo khi xong.'; return d;
}
function appSaveCfg(pw, c) {
  auth_(pw);
  const d = defaults_(), str = (v, max) => String(v == null ? '' : v).slice(0, max);
  const lines = String(c.lines || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 5);
  const slots = String(c.slots || '').split(/[\s,;]+/).map(s => s.trim().replace(/^(\d):/, '0$1:').replace('h', ':'))
    .filter(s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)).filter((s, i, a) => a.indexOf(s) === i).sort().slice(0, 12);
  const hm = (v, def) => { v = String(v || '').trim().replace(/^(\d):/, '0$1:'); return /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : def; };
  const sources = String(c.sources || '').split('\n').map(s => s.split('|').map(x => x.trim())).filter(a => a.join('')).slice(0, 30).map(a => {
    const urls = a.filter(x => /^https?:\/\/\S+$/.test(x));
    const fb = urls.filter(u => /facebook\.com|fb\.com/i.test(u))[0] || '';
    return { name: (a.filter(x => !/^https?:\/\//.test(x))[0] || '').slice(0, 80), fb: fb, rss: urls.filter(u => u !== fb)[0] || '' };
  }).filter(x => x.fb || x.rss);
  const server = str(c.ntfyServer, 200).trim().replace(/\/+$/, '') || d.ntfy.server;
  if (!/^https:\/\/\S+$/.test(server)) throw new Error('Server NTFY phải bắt đầu bằng https://');
  const topic = str(c.ntfyTopic, 64).trim();
  if (topic && !/^[A-Za-z0-9_-]{1,64}$/.test(topic)) throw new Error('Topic NTFY chỉ gồm chữ không dấu, số, - và _');
  let sheet = str(c.shareSheet, 200).trim();
  const m = /\/d\/([\w-]{20,})/.exec(sheet); if (m) sheet = m[1];
  props_().setProperty('CFG', JSON.stringify({
    on: c.on !== false, lines: lines.length ? lines : d.lines, shop: str(c.shop, 200), maps: str(c.maps, 300),
    footer: str(c.footer, 800), hashtags: str(c.hashtags, 400), prompt: str(c.prompt, 3000) || d.prompt,
    slots: slots.length ? slots : d.slots, share: c.share !== false, shareSheet: sheet,
    shareSang: hm(c.shareSang, d.shareSang), shareChieu: hm(c.shareChieu, d.shareChieu), remind: c.remind ? hm(c.remind, d.remind) : '',
    model: str(c.model, 60) || d.model, imgModel: str(c.imgModel, 60) || d.imgModel,
    ntfy: { server: server, topic: topic }, sources: sources
  }));
  const out = data_(); out.msg = '✅ Đã lưu'; return out;
}
/** Lưu mã bí mật. Ô trống = giữ nguyên; "-" = xoá. */
function appSaveKeys(pw, k) {
  auth_(pw);
  const p = props_(), v = x => String(x || '').trim();
  const set = (name, val, re, err) => {
    if (!val) return;
    if (val === '-') return p.deleteProperty(name);
    if (re && !re.test(val)) throw new Error(err);
    p.setProperty(name, val);
  };
  set('GEMINI_KEY', v(k.gemini), /^[\w.-]{30,}$/, 'Gemini API key không đúng dạng');
  set('GH_TOKEN', v(k.gh), /^(github_pat_|ghp_)\w{20,}$/, 'GitHub token không đúng dạng (github_pat_...)');
  set('GH_REPO', v(k.ghRepo), /^[\w.-]+\/[\w.-]+$/, 'Repo dạng chu/ten-repo');
  set('FB_APP_ID', v(k.appId), /^\d{6,}$/, 'App ID chỉ gồm số');
  set('FB_APP_SECRET', v(k.appSecret), /^[0-9a-f]{32}$/i, 'App Secret gồm 32 ký tự');
  set('NTFY_TOKEN', v(k.ntfyTok), /^\S{8,}$/, 'Token NTFY không đúng');
  set('APP_URL', v(k.url), /^https:\/\/script\.google\.com\/.+\/exec$/, 'Link web app phải dạng https://script.google.com/.../exec');
  const out = data_(); out.msg = '✅ Đã lưu'; return out;
}
function appFbConnect(pw, token, pageId) {
  auth_(pw);
  token = String(token || '').trim();
  if (!token) throw new Error('Chưa dán token');
  const p = props_(), appId = p.getProperty('FB_APP_ID'), sec = p.getProperty('FB_APP_SECRET');
  let user = token;
  const msg = [];
  if (appId && sec) {
    try {
      const b = fb_('oauth/access_token', { grant_type: 'fb_exchange_token', client_id: appId, client_secret: sec, fb_exchange_token: token }, 'get', token);
      if (b.access_token) { user = b.access_token; msg.push('Đã đổi sang mã dài hạn'); }
    } catch (e) { msg.push('Không đổi được mã dài hạn (' + e.message + ')'); }
  }
  let pages = [];
  try { pages = fb_('me/accounts', { fields: 'id,name,access_token', limit: 100 }, 'get', user).data || []; } catch (e) {}
  let page;
  if (pages.length) {
    page = pageId ? pages.filter(x => x.id === pageId)[0] : (pages.length === 1 ? pages[0] : null);
    if (!page) return { pick: pages.map(x => ({ id: x.id, name: x.name })) };
  } else {
    const me = fb_('me', { fields: 'id,name' }, 'get', token);
    page = { id: me.id, name: me.name, access_token: token };
  }
  p.setProperty('FB_PAGE_ID', page.id); p.setProperty('FB_PAGE_TOKEN', page.access_token); p.setProperty('FB_PAGE_NAME', page.name || '');
  let exp = 'không rõ (cần App ID + App Secret để kiểm tra)';
  if (appId && sec) {
    try {
      const d = fb_('debug_token', { input_token: page.access_token }, 'get', appId + '|' + sec).data || {};
      exp = !d.expires_at ? 'Không hết hạn ✅' : 'Hết hạn ' + Utilities.formatDate(new Date(d.expires_at * 1000), TZ, 'dd/MM/yyyy HH:mm') + ' ⚠️';
      const sc = d.scopes || [];
      const miss = ['pages_manage_posts', 'pages_read_engagement', 'pages_show_list'].filter(s => sc.length && sc.indexOf(s) < 0);
      if (miss.length) msg.push('Thiếu quyền: ' + miss.join(', '));
    } catch (e) {}
  }
  p.setProperty('FB_TOKEN_EXP', exp);
  const out = data_();
  out.msg = '✅ Đã kết nối Fanpage "' + page.name + '". Mã: ' + exp + (msg.length ? '\n' + msg.join('\n') : '');
  return out;
}
function appTest(pw, what) {
  auth_(pw);
  if (what === 'gemini') return '✅ Gemini: ' + gemini_([{ text: 'Trả lời đúng 1 câu: "Gemini đã sẵn sàng"' }], cfg_().model).map(p => p.text || '').join('').trim();
  if (what === 'fb') { const b = fb_(props_().getProperty('FB_PAGE_ID'), { fields: 'name,fan_count' }, 'get'); return '✅ Fanpage: ' + b.name + (b.fan_count != null ? ' · ' + b.fan_count + ' lượt thích' : ''); }
  if (what === 'gh') { ghDispatch_(null, true); return '✅ Đã gọi GitHub. Mở repo › tab Actions sẽ thấy "Đăng bài - sửa ảnh" chạy (khoảng 1 phút).'; }
  if (what === 'ntfy') { if (!cfg_().ntfy.topic) throw new Error('Chưa nhập topic NTFY'); ntfy_('✅ ' + APP_NAME, 'Kết nối NTFY thành công. Bấm để mở trang duyệt.', { throw: true }); return '✅ Đã gửi NTFY thử'; }
  if (what === 'share') { const c = cfg_(); const sh = SpreadsheetApp.openById(c.shareSheet).getSheetByName('Posts'); if (!sh) throw new Error('Không thấy sheet "Posts"'); return '✅ Mở được sheet Posts của app 58250 (' + (sh.getLastRow() - 1) + ' bài)'; }
  throw new Error('Không rõ mục cần thử');
}
function appPreview(pw, text) {
  auth_(pw);
  const r = { img0: [], note: '' };
  const out = caption_(r, text);
  return r.note ? '⚠️ ' + r.note + '\n\n' + out : out;
}
function appInstall(pw) { auth_(pw); setup(); const d = data_(); d.msg = '⏱ Đã cài trình kích hoạt (5 phút/lần)'; return d; }


/* ================== CẬP NHẬT CODE TỪ GITHUB ==================
 * Lấy Code.gs, Index.html, appsscript.json mới nhất trong repo (thư mục dangbai/gas),
 * ghi đè vào chính project này qua Apps Script API, tạo phiên bản mới và chuyển link /exec sang phiên bản đó.
 * Cần: bật "Google Apps Script API" tại script.google.com/home/usersettings (1 lần).
 */
const UPD_DIR = 'dangbai/gas';
const UPD_FILES = [
  { path: 'Code.gs', name: 'Code', type: 'SERVER_JS' },
  { path: 'Index.html', name: 'Index', type: 'HTML' },
  { path: 'appsscript.json', name: 'appsscript', type: 'JSON' }
];

/** Chạy hàm này 1 lần trong trình soạn thảo (nút ▶ Chạy) để cấp quyền mới cho Google. */
function capQuyen() {
  ScriptApp.getOAuthToken();
  Logger.log('✅ Đã cấp quyền. Phiên bản code: ' + APP_VER);
}

function updGh_(path) {
  const tok = props_().getProperty('GH_TOKEN'), repo = props_().getProperty('GH_REPO') || GH_REPO;
  const h = { Accept: 'application/vnd.github+json', 'User-Agent': 'dangbai-gas' };
  if (tok) h.Authorization = 'Bearer ' + tok;
  const res = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/' + path, { headers: h, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('GitHub ' + res.getResponseCode() + ' khi đọc ' + path.split('?')[0]);
  return JSON.parse(res.getContentText());
}
/** Đọc 3 file ở commit mới nhất của nhánh main (theo mã commit để không bị bộ nhớ đệm trả bản cũ). */
function updFetch_() {
  const sha = updGh_('commits/main').sha;
  const files = UPD_FILES.map(f => {
    const j = updGh_('contents/' + UPD_DIR + '/' + f.path + '?ref=' + sha);
    const src = Utilities.newBlob(Utilities.base64Decode(String(j.content || '').replace(/\s/g, ''))).getDataAsString('UTF-8');
    if (!src) throw new Error('File ' + f.path + ' trên GitHub bị trống');
    return { name: f.name, type: f.type, source: src };
  });
  const ver = ((files[0].source.match(/const APP_VER = '([^']*)'/) || [])[1]) || '';
  return { sha: sha, ver: ver, files: files };
}
function updApi_(method, path, body) {
  const res = UrlFetchApp.fetch('https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId() + path, {
    method: method, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: body ? JSON.stringify(body) : undefined
  });
  let b = {};
  try { b = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  const code = res.getResponseCode();
  if (code >= 200 && code < 300) return b;
  const msg = String((b.error && b.error.message) || res.getContentText() || '').slice(0, 300);
  if (/has not enabled the Apps Script API|usersettings/i.test(msg))
    throw new Error('Chưa bật Google Apps Script API. Vào script.google.com/home/usersettings → bật "Google Apps Script API", đợi 2 phút rồi bấm lại.');
  if (/has not been used in project|it is disabled/i.test(msg))
    throw new Error('Google chặn tự cập nhật cho project này (cần dự án Google Cloud riêng). Anh cập nhật bằng cách dán code như cũ. Chi tiết: ' + msg.slice(0, 160));
  if (code === 401 || (code === 403 && /scope|permission|insufficient/i.test(msg)))
    throw new Error('Thiếu quyền. Mở trình soạn thảo GAS, chọn hàm capQuyen rồi bấm ▶ Chạy và Cho phép. Chi tiết: ' + msg.slice(0, 160));
  throw new Error('Apps Script API ' + code + ': ' + msg);
}

function appUpdCheck(pw) {
  auth_(pw);
  const u = updFetch_();
  return { cur: APP_VER, latest: u.ver, sha: u.sha.slice(0, 7), same: u.ver === APP_VER };
}

function appUpdate(pw) {
  auth_(pw);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error('Đang có việc khác chạy, thử lại sau 1 phút.');
  try {
    const u = updFetch_();
    // Kiểm tra cú pháp trước khi ghi đè, để không làm hỏng trang.
    try { new Function(u.files[0].source); } catch (e) { throw new Error('Code trên GitHub bị lỗi cú pháp, chưa cập nhật: ' + e.message); }
    try { JSON.parse(u.files[2].source); } catch (e) { throw new Error('appsscript.json trên GitHub bị lỗi, chưa cập nhật.'); }
    // Giữ các file khác anh tự thêm vào project.
    const cur = updApi_('get', '/content');
    const names = u.files.map(f => f.name);
    const keep = (cur.files || []).filter(f => names.indexOf(f.name) < 0).map(f => ({ name: f.name, type: f.type, source: f.source }));
    updApi_('put', '/content', { files: u.files.concat(keep) });
    const v = updApi_('post', '/versions', { description: 'Tự cập nhật: ' + (u.ver || u.sha.slice(0, 7)) });
    // Chuyển link /exec đang dùng sang phiên bản mới.
    const url = ScriptApp.getService().getUrl() || '', mine = (url.match(/\/s\/([^/]+)\/(exec|dev)/) || [])[1] || '';
    const deps = (updApi_('get', '/deployments').deployments || []).filter(d => d.deploymentConfig && d.deploymentConfig.versionNumber &&
      (d.entryPoints || []).some(e => e.entryPointType === 'WEB_APP'));
    const targets = deps.filter(d => d.deploymentId === mine);
    (targets.length ? targets : deps).forEach(d => updApi_('put', '/deployments/' + d.deploymentId, {
      deploymentConfig: { scriptId: ScriptApp.getScriptId(), versionNumber: v.versionNumber, manifestFileName: 'appsscript', description: 'Tự cập nhật ' + (u.ver || '') }
    }));
    props_().setProperty('UPD_LAST', nowInfo_().date + ' ' + nowInfo_().hm + ' → ' + (u.ver || u.sha.slice(0, 7)));
    return { ok: true, ver: u.ver, version: v.versionNumber, deps: (targets.length ? targets : deps).length };
  } finally { lock.releaseLock(); }
}
