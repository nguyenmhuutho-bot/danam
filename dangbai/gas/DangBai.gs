/**
 * 📘 ĐĂNG BÀI FANPAGE TỰ ĐỘNG (DangBai.gs)
 * ------------------------------------------------------------
 * Nhận bài (Telegram / LINE / RSS) → Gemini viết caption → GitHub sửa địa chỉ trên ảnh
 * → gửi duyệt (Telegram có nút; LINE gõ #duyet) → hẹn giờ đăng Facebook → thêm vào "bài cần share".
 *
 * Trang cài đặt: <link web app>?p=dangbai  (đăng nhập bằng mật khẩu ADMIN 2)
 * Dữ liệu: sheet "DangBai" trong file Sheet dữ liệu của app. Ảnh: thư mục "Đăng bài" trong thư mục ảnh của app.
 * Mã bí mật (Gemini, Facebook, GitHub) lưu trong Script Properties, nhập qua trang cài đặt.
 */

/* ================== HẰNG SỐ ================== */
const DB_SHEET = 'DangBai';
const DB_HEAD = ['ID', 'Tạo lúc', 'Nguồn', 'Người gửi', 'Caption gốc', 'Ảnh gốc (fileId)', 'Ảnh đã sửa (fileId)', 'Caption mới',
  'Trạng thái', 'Giờ đăng', 'FB post ID', 'Link bài', 'Ghi chú', 'Cập nhật'];
const DB_ST = {
  moi: 'Mới nhận', xuly: 'Đang xử lý', anh: 'Đang sửa ảnh', cho: 'Chờ duyệt',
  lich: 'Đã lên lịch', dang: 'Đã đăng', bo: 'Đã bỏ', loi: 'Lỗi'
};
const DB_ACTIVE = [DB_ST.moi, DB_ST.xuly, DB_ST.anh, DB_ST.lich];
const DB_FB_VER = 'v23.0';
const DB_GH_REPO = 'nguyenmhuutho-bot/danam';
const DB_MAX_IMG = 10;
const DB_KEEP_DAYS = 30;            // ảnh của bài đã đăng / đã bỏ giữ 30 ngày
const DB_GH_WAIT_MIN = 8;           // GitHub quá 8 phút chưa trả ảnh → dùng ảnh gốc

function dbDefaults_() {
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
    share: true,
    model: 'gemini-flash-latest',
    imgModel: 'gemini-2.5-flash-image',
    // Page nguồn: name = tên gợi nhớ, fb = link Facebook, rss = link RSS (RSS.app...) để tự lấy bài; trống = gửi tay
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
function dbCfg_() {
  const d = dbDefaults_(), s = jsonProp_('DB_CFG', null) || {};
  const c = Object.assign({}, d, s);
  ['lines', 'slots', 'sources'].forEach(k => { if (!Array.isArray(c[k])) c[k] = d[k]; });
  if (!c.lines.length) c.lines = d.lines;
  if (!c.slots.length) c.slots = d.slots;
  return c;
}
function dbFill_(text, cfg) {
  return String(text || '').replace(/\{(shop|maps)\}/g, (m, k) => cfg[k] || '');
}
function dbStamp_() { const n = nowInfo_(); return n.date + ' ' + Utilities.formatDate(new Date(), TZ, 'HH:mm:ss'); }
function dbAgeSec_(stamp) {
  if (!stamp) return 1e9;
  const t = new Date(String(stamp).replace(' ', 'T') + (String(stamp).length <= 16 ? ':00' : '') + '+07:00').getTime();
  return isNaN(t) ? 1e9 : (Date.now() - t) / 1000;
}
function dbJson_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/** Chữ in đậm kiểu 𝐀𝐁𝐂 → chữ thường (Facebook tìm kiếm được, điện thoại đọc đúng) */
function dbPlain_(s) { return String(s || '').normalize('NFKC').replace(/\r/g, '').trim(); }

/* ================== DỮ LIỆU (sheet DangBai) ================== */
function dbSheet_() { return ensureSheet_(db_(), DB_SHEET, DB_HEAD); }
function dbArr_(s) { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function dbRec_(r, row) {
  return { row: row, id: String(r[0]), at: r[1], src: r[2], by: r[3], cap0: r[4], img0: dbArr_(r[5]), img1: dbArr_(r[6]),
    cap1: r[7], st: r[8], when: r[9], fb: r[10], link: r[11], note: r[12], upd: r[13] };
}
function dbRead_() {
  const sh = dbSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, DB_HEAD.length).getDisplayValues().map((r, i) => dbRec_(r, i + 2)).filter(r => r.id);
}
function dbGet_(id) { return dbRead_().filter(r => r.id === String(id))[0] || null; }
function dbSave_(r) {
  r.upd = dbStamp_();
  const vals = [r.id, r.at, r.src, r.by, r.cap0, JSON.stringify(r.img0 || []), JSON.stringify(r.img1 || []), r.cap1,
    r.st, r.when, r.fb, r.link, String(r.note || '').slice(0, 500), r.upd].map(v => v == null ? '' : String(v))
    .map(v => /^[=+]/.test(v) ? "'" + v : v); // tránh Sheet hiểu thành công thức
  const sh = dbSheet_();
  if (r.row) sh.getRange(r.row, 1, 1, vals.length).setValues([vals]);
  else withLock_(() => { sh.appendRow(vals); r.row = sh.getLastRow(); });
  if (DB_ACTIVE.indexOf(r.st) >= 0) props_().setProperty('DB_BUSY', '1');
  return r;
}
function dbNew_(src, by, cap) {
  const id = withLock_(() => {
    const n = Number(props_().getProperty('DB_SEQ') || 0) + 1;
    props_().setProperty('DB_SEQ', String(n));
    return String(n);
  });
  return dbSave_({ id: id, at: dbStamp_(), src: src, by: by || '', cap0: dbPlain_(cap), img0: [], img1: [], cap1: '',
    st: DB_ST.moi, when: '', fb: '', link: '', note: '' });
}

/* ================== ẢNH (Drive) ================== */
function dbFolder_() {
  const p = props_(), id = p.getProperty('DB_FOLDER');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = rootFolder_().createFolder('Đăng bài');
  p.setProperty('DB_FOLDER', f.getId());
  return f;
}
function dbSaveBlob_(blob, name) {
  const type = blob.getContentType() || 'image/jpeg';
  blob.setName(name + (/png/.test(type) ? '.png' : '.jpg'));
  const f = dbFolder_().createFile(blob);
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} // để LINE hiện được ảnh
  return f.getId();
}
function dbAddImg_(r, blob) {
  if (r.img0.length >= DB_MAX_IMG) return false;
  r.img0.push(dbSaveBlob_(blob, 'DB' + r.id + '_' + (r.img0.length + 1)));
  dbSave_(r);
  return true;
}
function dbImgs_(r) { return (r.img1 && r.img1.length ? r.img1 : r.img0) || []; }

/* ================== TRÌNH KÍCH HOẠT ================== */
/** Cài trigger dbTick (mỗi 1 phút). Gọi từ trang cài đặt hoặc chạy tay 1 lần. */
function dbSetup() { return dbEnsureTrigger_(); }
function dbEnsureTrigger_() {
  const ts = ScriptApp.getProjectTriggers();
  if (ts.some(t => t.getHandlerFunction() === 'dbTick')) return 'Đã có';
  if (ts.length >= 20) throw new Error('Dự án đã dùng hết 20 trình kích hoạt của Google. Hãy giảm bớt lời nhắc việc rồi thử lại.');
  ScriptApp.newTrigger('dbTick').timeBased().everyMinutes(1).create();
  return 'Đã cài';
}

/** Chạy mỗi phút: đọc Telegram, xử lý bài mới, kiểm tra bài đã đăng, RSS, dọn ảnh. */
function dbTick() {
  const cache = CacheService.getScriptCache();
  if (cache.get('dbtick')) return;
  cache.put('dbtick', '1', 240);
  try {
    if (!dbCfg_().on) return;
    const now = nowInfo_();
    props_().setProperty('DB_LAST_TICK', now.date + ' ' + now.hm);
    const night = now.min < 6 * 60 || now.min >= 22 * 60 + 30;
    if (night && now.min % 15) return; // ban đêm 15 phút chạy 1 lần cho đỡ tốn giờ chạy
    const step = (name, fn) => { try { fn(); } catch (e) { errNote_('ĐĂNG BÀI ' + name, (e && e.stack) || e); } };
    step('TELEGRAM', dbTgPoll_);
    if (props_().getProperty('DB_BUSY') === '1') step('XỬ LÝ', dbWork_);
    step('RSS', dbRss_);
    step('DỌN ẢNH', dbCleanup_);
  } finally { cache.remove('dbtick'); }
}

/** Bài mới → caption + sửa ảnh; GitHub quá lâu → dùng ảnh gốc; bài đã lên lịch → kiểm tra đã đăng chưa. */
function dbWork_() {
  const recs = dbRead_();
  let done = 0, active = 0;
  recs.forEach(r => {
    if (DB_ACTIVE.indexOf(r.st) >= 0) active++;
    try {
      if (r.st === DB_ST.moi) {
        if (dbAgeSec_(r.upd) < 45) return;                 // chờ gửi đủ ảnh
        if (!r.img0.length) {
          if (dbAgeSec_(r.at) > 600) { r.st = DB_ST.bo; r.note = 'Không nhận được ảnh'; dbSave_(r); }
          return;
        }
        if (done >= 2) return;                             // mỗi phút xử lý tối đa 2 bài
        done++;
        dbProcess_(r);
      } else if (r.st === DB_ST.xuly && dbAgeSec_(r.upd) > 600) {
        r.st = DB_ST.moi; r.note = 'Xử lý lại'; dbSave_(r);
      } else if (r.st === DB_ST.anh && dbAgeSec_(r.upd) > DB_GH_WAIT_MIN * 60) {
        props_().deleteProperty('DB_JOB_' + r.id);
        r.img1 = r.img0.slice(); r.st = DB_ST.cho;
        r.note = 'GitHub chưa sửa xong ảnh → đang dùng ảnh gốc (bấm 🎨 để sửa bằng AI)';
        dbSave_(r); dbSendReview_(r);
      } else if (r.st === DB_ST.lich && r.fb) {
        if (Math.floor(Date.now() / 60000) % 5) return;  // 5 phút kiểm tra 1 lần
        const t = new Date(String(r.when).replace(' ', 'T') + ':00+07:00').getTime();
        if (Date.now() < t + 60000) return;
        const b = dbFb_(r.fb, { fields: 'is_published,permalink_url' }, 'get');
        if (b.is_published) {
          r.st = DB_ST.dang; r.link = b.permalink_url || ''; dbSave_(r);
          dbAddShare_(r);
        } else if (Date.now() > t + 3600000 && r.note.indexOf('chưa thấy đăng') < 0) {
          r.note = 'Quá giờ 1 tiếng mà Facebook chưa thấy đăng, anh kiểm tra trong Meta Business Suite'; dbSave_(r);
          dbTgSend_('⚠️ Bài #' + r.id + ': ' + r.note);
        }
      }
    } catch (e) {
      errNote_('ĐĂNG BÀI #' + r.id, (e && e.stack) || e);
    }
  });
  if (!active) props_().setProperty('DB_BUSY', '0');
}

/** Viết caption bằng Gemini, rồi gửi ảnh cho GitHub sửa (hoặc gửi duyệt luôn nếu chưa cài GitHub). */
function dbProcess_(r) {
  r.st = DB_ST.xuly; r.note = ''; dbSave_(r);
  r.cap1 = dbCaption_(r);
  if (dbGhReady_()) {
    try {
      dbGhDispatch_(r);
      r.st = DB_ST.anh; dbSave_(r);
      return;
    } catch (e) { r.note = (r.note ? r.note + ' · ' : '') + 'Không gọi được GitHub: ' + e.message; }
  } else r.note = (r.note ? r.note + ' · ' : '') + 'Chưa cài GitHub → dùng ảnh gốc';
  r.img1 = r.img0.slice(); r.st = DB_ST.cho; dbSave_(r);
  dbSendReview_(r);
}

/* ================== CAPTION (Gemini) ================== */
function dbGemini_(parts, model, gen) {
  const key = props_().getProperty('GEMINI_KEY');
  if (!key) throw new Error('Chưa nhập Gemini API key');
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: Object.assign({ temperature: 0.7 }, gen || {}) })
  });
  let b = {};
  try { b = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (res.getResponseCode() !== 200) throw new Error('Gemini ' + res.getResponseCode() + ': ' + String((b.error && b.error.message) || '').slice(0, 200));
  return (((b.candidates || [])[0] || {}).content || {}).parts || [];
}
function dbImgPart_(fileId) {
  const blob = DriveApp.getFileById(fileId).getBlob();
  return { inlineData: { mimeType: blob.getContentType() || 'image/jpeg', data: Utilities.base64Encode(blob.getBytes()) } };
}
/** Thêm địa chỉ + hashtag ở cuối (nếu chưa có). */
function dbWithFooter_(body, cfg) {
  body = dbPlain_(body).replace(/\*\*/g, '');
  const foot = dbFill_(cfg.footer, cfg).trim();
  if (!foot || (cfg.maps && body.indexOf(cfg.maps) >= 0)) return body;
  return [body, foot, String(cfg.hashtags || '').trim()].filter(Boolean).join('\n\n');
}
function dbCaption_(r, srcText) {
  const cfg = dbCfg_();
  const src = dbPlain_(srcText != null ? srcText : r.cap0);
  const parts = [{ text: dbFill_(cfg.prompt, cfg) + '\n\nBÀI GỐC:\n' + (src || '(bài gốc không có chữ, hãy viết theo nội dung trong ảnh)') }];
  try { if (r && r.img0 && r.img0[0]) parts.push(dbImgPart_(r.img0[0])); } catch (e) {}
  try {
    const out = dbGemini_(parts, cfg.model).filter(p => p.text).map(p => p.text).join('').trim();
    if (!out) throw new Error('Gemini không trả lời');
    return dbWithFooter_(out, cfg);
  } catch (e) {
    if (r) r.note = (r.note ? r.note + ' · ' : '') + 'Caption giữ nguyên bài gốc (' + e.message + ')';
    return dbWithFooter_(src, cfg);
  }
}

/** 🎨 Sửa ảnh bằng AI (Gemini tạo ảnh) — dự phòng khi cách miễn phí chưa đẹp. */
function dbAiImage_(r) {
  const cfg = dbCfg_();
  const ask = 'Trong ảnh quảng cáo này có địa chỉ một cửa hàng Điện Máy Xanh (ví dụ dạng "DMX 242 NGUYỄN HỮU THỌ ĐÀ NẴNG"). ' +
    'Hãy đổi ĐÚNG phần chữ địa chỉ đó thành:\n' + cfg.lines.join('\n') + '\n' +
    'Giữ nguyên font chữ, màu chữ, cỡ chữ, vị trí, số dòng và toàn bộ phần còn lại của ảnh. Viết đúng chính tả tiếng Việt có dấu. Không thêm chữ nào khác.';
  const out = [];
  r.img0.forEach((fid, i) => {
    const parts = dbGemini_([{ text: ask }, dbImgPart_(fid)], cfg.imgModel, { responseModalities: ['TEXT', 'IMAGE'] });
    const img = parts.filter(p => p.inlineData || p.inline_data)[0];
    if (!img) throw new Error('Gemini không trả về ảnh');
    const d = img.inlineData || img.inline_data;
    const blob = Utilities.newBlob(Utilities.base64Decode(d.data), d.mimeType || d.mime_type || 'image/png');
    out.push(dbSaveBlob_(blob, 'DB' + r.id + '_' + (i + 1) + '_ai'));
  });
  return out;
}

/* ================== GITHUB (sửa địa chỉ trên ảnh, miễn phí) ================== */
function dbGhReady_() { return !!props_().getProperty('GH_TOKEN'); }
function dbUrl_() {
  const u = props_().getProperty('DB_URL');
  if (u) return u;
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}
function dbGhDispatch_(r, test) {
  const tok = props_().getProperty('GH_TOKEN');
  if (!tok) throw new Error('Chưa nhập GitHub token');
  const repo = props_().getProperty('GH_REPO') || DB_GH_REPO;
  let payload;
  if (test) payload = { test: 1 };
  else {
    const url = dbUrl_();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) throw new Error('Chưa có link web app (/exec) — nhập ở mục Kết nối');
    const k = Utilities.getUuid().replace(/-/g, '');
    props_().setProperty('DB_JOB_' + r.id, JSON.stringify({ k: k, exp: Date.now() + 30 * 60000 }));
    payload = { u: url, j: String(r.id), k: k };
  }
  const res = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/dispatches', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    payload: JSON.stringify({ event_type: 'sua-anh', client_payload: payload })
  });
  if (res.getResponseCode() !== 204) throw new Error('GitHub ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 150));
}
function dbJob_(id, k) {
  const j = jsonProp_('DB_JOB_' + id, null);
  return !!(j && k && j.k === String(k) && Date.now() < j.exp);
}

/** doGet ?p=dangbai (trang cài đặt) · ?p=dbimg (GitHub lấy ảnh gốc) */
function dbDoGet_(e) {
  const p = e.parameter || {};
  if (p.p === 'dbimg') {
    if (!dbJob_(p.job, p.k)) return dbJson_({ ok: false, msg: 'Mã không hợp lệ hoặc đã hết hạn' });
    const r = dbGet_(p.job);
    if (!r) return dbJson_({ ok: false, msg: 'Không thấy bài' });
    const images = r.img0.map((fid, i) => ({ i: i, b64: Utilities.base64Encode(DriveApp.getFileById(fid).getBlob().getBytes()) }));
    return dbJson_({ ok: true, lines: dbCfg_().lines, images: images });
  }
  return HtmlService.createHtmlOutputFromFile('DangBaiAdmin').setTitle('Đăng bài Fanpage')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** doPost {dbImg: {...}}: GitHub gửi ảnh đã sửa về */
function dbImgPost_(d) {
  if (!d || !dbJob_(d.job, d.k)) return dbJson_({ ok: false, msg: 'Mã không hợp lệ hoặc đã hết hạn' });
  props_().deleteProperty('DB_JOB_' + d.job);
  const r = dbGet_(d.job);
  if (!r || r.st !== DB_ST.anh) return dbJson_({ ok: true, msg: 'Bài đã chuyển trạng thái, bỏ qua' });
  const notes = [];
  r.img1 = r.img0.map((fid, i) => {
    const x = (d.results || []).filter(o => Number(o.i) === i)[0];
    if (x && x.b64) return dbSaveBlob_(Utilities.newBlob(Utilities.base64Decode(x.b64), 'image/jpeg'), 'DB' + r.id + '_' + (i + 1) + '_sua');
    notes.push('Ảnh ' + (i + 1) + ': ' + ((x && x.reason) || 'không sửa được') + ' → giữ ảnh gốc');
    return fid;
  });
  if (notes.length) r.note = (r.note ? r.note + ' · ' : '') + notes.join(' · ');
  r.st = DB_ST.cho;
  dbSave_(r);
  try { dbSendReview_(r); } catch (e) { errNote_('ĐĂNG BÀI GỬI DUYỆT', (e && e.stack) || e); }
  return dbJson_({ ok: true });
}

/* ================== FACEBOOK ================== */
function dbFb_(path, params, method, token) {
  token = token || props_().getProperty('FB_PAGE_TOKEN');
  if (!token) throw new Error('Chưa kết nối Facebook');
  let url = 'https://graph.facebook.com/' + DB_FB_VER + '/' + path;
  const opt = { method: method || 'post', muteHttpExceptions: true };
  const all = Object.assign({}, params || {}, { access_token: token });
  if (opt.method === 'get' || opt.method === 'delete') {
    url += '?' + Object.keys(all).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(all[k])).join('&');
  } else opt.payload = all;
  const res = UrlFetchApp.fetch(url, opt);
  let b = {};
  try { b = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (b.error) throw new Error('Facebook: ' + (b.error.error_user_msg || b.error.message || res.getResponseCode()));
  return b;
}
/** Đăng bài (t = giờ hẹn, ms) hoặc đăng ngay (t = null). Trả về ID bài. */
function dbFbPublish_(r, t) {
  const page = props_().getProperty('FB_PAGE_ID');
  if (!page) throw new Error('Chưa kết nối Facebook');
  const media = dbImgs_(r).map(fid => dbFb_(page + '/photos', {
    source: DriveApp.getFileById(fid).getBlob(), published: 'false', temporary: t ? 'true' : 'false'
  }).id);
  const p = { message: r.cap1 || r.cap0 || '' };
  media.forEach((m, i) => { p['attached_media[' + i + ']'] = JSON.stringify({ media_fbid: m }); });
  if (t) { p.published = 'false'; p.scheduled_publish_time = String(Math.floor(t / 1000)); }
  return dbFb_(page + '/feed', p).id;
}
/** Khung giờ trống gần nhất (cách hiện tại ≥ 15 phút). */
function dbNextSlot_(recs) {
  const cfg = dbCfg_();
  const taken = {};
  (recs || dbRead_()).forEach(r => { if ((r.st === DB_ST.lich || r.st === DB_ST.dang) && r.when) taken[String(r.when).slice(0, 16)] = 1; });
  const min = Date.now() + 15 * 60000;
  const slots = cfg.slots.filter(s => /^\d{2}:\d{2}$/.test(s)).sort();
  for (let d = 0; d < 30; d++) {
    const date = Utilities.formatDate(new Date(Date.now() + d * 86400000), TZ, 'yyyy-MM-dd');
    for (let i = 0; i < slots.length; i++) {
      const label = date + ' ' + slots[i];
      const t = new Date(date + 'T' + slots[i] + ':00+07:00').getTime();
      if (t >= min && !taken[label]) return { label: label, t: t };
    }
  }
  throw new Error('30 ngày tới đã kín lịch đăng');
}
function dbWhenTxt_(label) { return label ? label.slice(11, 16) + ' ' + label.slice(8, 10) + '/' + label.slice(5, 7) : ''; }

/** Đăng xong → thêm vào "bài cần share" (ca sáng nếu đăng trước giờ mở ca sáng, còn lại ca chiều). */
function dbAddShare_(r) {
  if (!dbCfg_().share || !r.link) return;
  const hm = String(r.when).slice(11, 16), tasks = getConfig_().tasks;
  const shift = toMin_(hm) < toMin_(tasks.sang.open) ? 'sang' : (toMin_(hm) < toMin_(tasks.chieu.deadline) ? 'chieu' : '');
  if (!shift || String(r.when).slice(0, 10) !== nowInfo_().date) return;
  const title = ('📘 ' + (String(r.cap1 || r.cap0).split('\n').filter(s => s.trim())[0] || 'Bài Fanpage #' + r.id)).slice(0, 120);
  const stamp = nowInfo_().date + ' ' + nowInfo_().hm;
  withLock_(() => postSheet_().appendRow([Utilities.getUuid().slice(0, 8), shift, title, r.link, stamp, '', 'Bot đăng bài']));
  props_().setProperty('POSTS_UPDATED', stamp);
}

/* ================== DUYỆT: HÀNH ĐỘNG CHUNG (Telegram / LINE / trang cài đặt) ================== */
function dbAction_(id, act, text) {
  const recs = dbRead_();
  const r = recs.filter(x => x.id === String(id))[0];
  if (!r) return { ok: false, msg: 'Không thấy bài #' + id };
  const need = (sts) => { if (sts.indexOf(r.st) < 0) throw new Error('Bài #' + r.id + ' đang "' + r.st + '"'); };
  try {
    if (act === 'ok') {
      need([DB_ST.cho]);
      const s = dbNextSlot_(recs);
      r.fb = dbFbPublish_(r, s.t); r.when = s.label; r.st = DB_ST.lich; dbSave_(r);
      return { ok: true, msg: '✅ Bài #' + r.id + ' đã lên lịch đăng lúc ' + dbWhenTxt_(s.label) };
    }
    if (act === 'now') {
      need([DB_ST.cho]);
      r.fb = dbFbPublish_(r, null); r.when = nowInfo_().date + ' ' + nowInfo_().hm; r.st = DB_ST.dang;
      try { Utilities.sleep(1500); r.link = dbFb_(r.fb, { fields: 'permalink_url' }, 'get').permalink_url || ''; } catch (e) {}
      dbSave_(r); dbAddShare_(r);
      return { ok: true, msg: '⚡ Bài #' + r.id + ' đã đăng' + (r.link ? ': ' + r.link : '') };
    }
    if (act === 'no') {
      need([DB_ST.moi, DB_ST.xuly, DB_ST.anh, DB_ST.cho, DB_ST.loi]);
      r.st = DB_ST.bo; dbSave_(r);
      return { ok: true, msg: '❌ Đã bỏ bài #' + r.id };
    }
    if (act === 'unsched') {
      need([DB_ST.lich]);
      try { dbFb_(r.fb, {}, 'delete'); } catch (e) { if (!/does not exist|Unsupported/i.test(e.message)) throw e; }
      r.fb = ''; r.when = ''; r.st = DB_ST.cho; dbSave_(r);
      return { ok: true, msg: '↩️ Đã huỷ lịch bài #' + r.id + ', bài quay về "Chờ duyệt"' };
    }
    if (act === 'setcap') {
      need([DB_ST.cho]);
      r.cap1 = dbWithFooter_(text, dbCfg_()); dbSave_(r);
      return { ok: true, msg: '✏️ Đã sửa caption bài #' + r.id, rec: r };
    }
    if (act === 're') {
      need([DB_ST.cho]);
      r.note = ''; r.cap1 = dbCaption_(r); dbSave_(r);
      return { ok: true, msg: '🔄 Đã viết lại caption bài #' + r.id, rec: r };
    }
    if (act === 'ai') {
      need([DB_ST.cho]);
      r.img1 = dbAiImage_(r); r.note = 'Ảnh sửa bằng AI — anh xem kỹ chữ có dấu'; dbSave_(r);
      return { ok: true, msg: '🎨 Đã sửa ảnh bài #' + r.id + ' bằng AI', rec: r };
    }
    if (act === 'org') {
      need([DB_ST.cho]);
      r.img1 = r.img0.slice(); dbSave_(r);
      return { ok: true, msg: '🖼 Bài #' + r.id + ' dùng ảnh gốc', rec: r };
    }
    return { ok: false, msg: 'Lệnh không hợp lệ' };
  } catch (e) {
    return { ok: false, msg: '⚠️ ' + e.message };
  }
}

/* ================== TELEGRAM ================== */
function dbChat_() { return props_().getProperty('TG_DUYET_CHAT') || ''; }
function dbTg_(method, payload, multipart) {
  const tk = getTg_().token;
  if (!tk) throw new Error('Chưa có token Telegram (nhập ở ADMIN 2)');
  const opt = { method: 'post', muteHttpExceptions: true };
  if (multipart) opt.payload = payload;
  else { opt.contentType = 'application/json'; opt.payload = JSON.stringify(payload); }
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + tk + '/' + method, opt);
  let b = {};
  try { b = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (!b.ok) throw new Error('Telegram ' + method + ': ' + (b.description || res.getResponseCode()));
  return b.result;
}
function dbTgSend_(text, markup) {
  const chat = dbChat_();
  if (!chat || !getTg_().token || !text) return;
  const p = { chat_id: chat, text: String(text).slice(0, 4000), disable_web_page_preview: true };
  if (markup) p.reply_markup = markup;
  try { dbTg_('sendMessage', p); } catch (e) { console.warn(e); }
}
function dbKb_(r) {
  const b = (t, a) => ({ text: t, callback_data: 'db:' + a + ':' + r.id });
  return { inline_keyboard: [
    [b('✅ Duyệt & lên lịch', 'ok'), b('⚡ Đăng ngay', 'now')],
    [b('✏️ Sửa caption', 'cap'), b('🔄 Viết lại caption', 're')],
    [b('🎨 Sửa ảnh bằng AI', 'ai'), b('🖼 Dùng ảnh gốc', 'org')],
    [b('❌ Bỏ bài', 'no')]
  ] };
}
/** Gửi bài chờ duyệt sang Telegram: ảnh + caption + nút bấm. */
function dbSendReview_(r, head) {
  const chat = dbChat_();
  if (!chat || !getTg_().token) return false;
  const ids = dbImgs_(r).slice(0, DB_MAX_IMG);
  const title = (head || '🆕 BÀI CHỜ DUYỆT') + ' #' + r.id + (r.by ? ' · ' + r.by : '');
  if (ids.length === 1) {
    dbTg_('sendPhoto', { chat_id: chat, caption: title, photo: DriveApp.getFileById(ids[0]).getBlob() }, true);
  } else if (ids.length > 1) {
    const p = { chat_id: chat };
    const media = ids.map((fid, i) => {
      p['f' + i] = DriveApp.getFileById(fid).getBlob().setName('f' + i + '.jpg');
      const m = { type: 'photo', media: 'attach://f' + i };
      if (!i) m.caption = title;
      return m;
    });
    p.media = JSON.stringify(media);
    dbTg_('sendMediaGroup', p, true);
  }
  let slot = '';
  try { slot = dbWhenTxt_(dbNextSlot_().label); } catch (e) {}
  const info = '— — —\nBài #' + r.id + (r.note ? '\n⚠️ ' + r.note : '') + (slot ? '\n👉 Bấm Duyệt sẽ đăng lúc ' + slot : '');
  dbTgSend_((r.cap1 || r.cap0 || '(chưa có caption)') + '\n\n' + info, dbKb_(r));
  return true;
}

/** Đọc tin Telegram mới (getUpdates). */
function dbTgPoll_() {
  if (!getTg_().token) return;
  const p = props_();
  const off = Number(p.getProperty('DB_TG_OFF') || 0);
  const ups = dbTg_('getUpdates', Object.assign({ timeout: 0, allowed_updates: ['message', 'callback_query'] }, off ? { offset: off } : {}));
  ups.forEach(u => {
    p.setProperty('DB_TG_OFF', String(u.update_id + 1));
    try { dbTgUpdate_(u); } catch (e) { errNote_('ĐĂNG BÀI TELEGRAM', (e && e.stack) || e); }
  });
}
function dbTgFile_(fileId) {
  const f = dbTg_('getFile', { file_id: fileId });
  return UrlFetchApp.fetch('https://api.telegram.org/file/bot' + getTg_().token + '/' + f.file_path).getBlob();
}
function dbTgUpdate_(u) {
  if (u.callback_query) return dbTgCallback_(u.callback_query);
  const m = u.message;
  if (!m || !m.chat) return;
  const chat = String(m.chat.id);
  const text = String(m.text || '').trim();
  // Kết nối chat duyệt: /duyet 123456 (mã lấy ở trang cài đặt)
  const reg = /^\/duyet(?:@\w+)?\s+(\d{6})\b/.exec(text);
  if (reg) {
    const c = jsonProp_('DB_TG_CODE', null);
    const send = t => { try { dbTg_('sendMessage', { chat_id: chat, text: t }); } catch (e) {} };
    if (c && c.code === reg[1] && Date.now() < c.exp) {
      props_().setProperty('TG_DUYET_CHAT', chat);
      props_().deleteProperty('DB_TG_CODE');
      send('✅ Đã kết nối! Chat này sẽ nhận bài chờ duyệt.\nGửi ảnh + caption vào đây để tạo bài mới. Gõ /help để xem lệnh.');
    } else send('Mã không đúng hoặc đã hết hạn. Lấy mã mới ở trang cài đặt Đăng bài.');
    return;
  }
  if (chat !== dbChat_()) return;
  const by = [m.from && m.from.first_name, m.from && m.from.last_name].filter(Boolean).join(' ');
  const cache = CacheService.getScriptCache();
  // Ảnh (gửi kiểu ảnh hoặc kiểu file)
  let fileId = '';
  if (m.photo && m.photo.length) fileId = m.photo[m.photo.length - 1].file_id;
  else if (m.document && /^image\//.test(m.document.mime_type || '')) fileId = m.document.file_id;
  if (fileId) {
    let r = null;
    const gid = m.media_group_id ? cache.get('dbmg:' + m.media_group_id) : null;
    if (gid) r = dbGet_(gid);
    if (!r || r.st !== DB_ST.moi) {
      r = dbNew_('Telegram', by, m.caption || '');
      if (m.media_group_id) cache.put('dbmg:' + m.media_group_id, r.id, 21600);
      cache.put('dbtglast', r.id, 600);
      dbTgSend_('📥 Đã nhận bài #' + r.id + '. Khoảng 1–2 phút nữa bot gửi bản đã sửa để anh duyệt.' + (m.caption ? '' : '\n(Chưa có caption: gửi tiếp caption gốc trong 10 phút, hoặc để trống cho AI tự viết theo ảnh)'));
    } else if (m.caption && !r.cap0) { r.cap0 = dbPlain_(m.caption); }
    dbAddImg_(r, dbTgFile_(fileId));
    return;
  }
  if (!text) return;
  // Lệnh
  const cmd = /^\/(\w+)(?:@\w+)?\s*(.*)$/.exec(text);
  if (cmd) {
    const c = cmd[1].toLowerCase(), arg = cmd[2].trim();
    if (c === 'huy') { props_().deleteProperty('DB_TG_EDIT'); return dbTgSend_('Đã thôi sửa caption.'); }
    if (c === 'cho') {
      const list = dbRead_().filter(r => r.st === DB_ST.cho);
      if (!list.length) return dbTgSend_('Không có bài chờ duyệt.');
      list.slice(0, 3).forEach(r => dbSendReview_(r));
      if (list.length > 3) dbTgSend_('Còn ' + (list.length - 3) + ' bài nữa, gõ /cho lần nữa sau khi duyệt.');
      return;
    }
    if (c === 'lich') return dbTgSend_(dbLichText_());
    if (c === 'nguon') return dbTgSend_(dbNguonText_());
    if (c === 'huylich') return dbTgSend_(dbAction_(arg.replace(/\D/g, ''), 'unsched').msg);
    return dbTgSend_(dbHelpTg_());
  }
  // Đang chờ caption mới cho bài vừa bấm ✏️
  const ed = jsonProp_('DB_TG_EDIT', null);
  if (ed && Date.now() < ed.until) {
    props_().deleteProperty('DB_TG_EDIT');
    const res = dbAction_(ed.id, 'setcap', text);
    if (res.rec) return dbSendReview_(res.rec, '✏️ ĐÃ SỬA CAPTION');
    return dbTgSend_(res.msg);
  }
  // Caption gửi sau ảnh
  const lastId = cache.get('dbtglast');
  if (lastId) {
    const r = dbGet_(lastId);
    if (r && r.st === DB_ST.moi && !r.cap0) {
      r.cap0 = dbPlain_(text); dbSave_(r);
      return dbTgSend_('📝 Đã gắn caption cho bài #' + r.id);
    }
  }
  dbTgSend_(dbHelpTg_());
}
function dbTgCallback_(q) {
  const chat = String((q.message && q.message.chat && q.message.chat.id) || '');
  const ans = t => { try { dbTg_('answerCallbackQuery', { callback_query_id: q.id, text: t || '' }); } catch (e) {} };
  if (!chat || chat !== dbChat_()) return ans('Không có quyền');
  const m = /^db:(\w+):(\d+)$/.exec(q.data || '');
  if (!m) return ans();
  ans('Đang xử lý…');
  const act = m[1], id = m[2];
  const clear = () => { try { dbTg_('editMessageReplyMarkup', { chat_id: chat, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }); } catch (e) {} };
  if (act === 'cap') {
    props_().setProperty('DB_TG_EDIT', JSON.stringify({ id: id, until: Date.now() + 10 * 60000 }));
    return dbTgSend_('✏️ Gửi caption mới cho bài #' + id + ' (trong 10 phút). Địa chỉ + hashtag sẽ tự thêm ở cuối. Gõ /huy để thôi.');
  }
  const res = dbAction_(id, act);
  if (res.ok) clear();
  if (res.rec) return dbSendReview_(res.rec, res.msg.split(' bài')[0].toUpperCase());
  dbTgSend_(res.msg);
}
function dbLichText_() {
  const list = dbRead_().filter(r => r.st === DB_ST.lich).sort((a, b) => a.when < b.when ? -1 : 1);
  if (!list.length) return '📅 Chưa có bài nào lên lịch.';
  return '📅 BÀI ĐÃ LÊN LỊCH\n' + list.map(r => '• #' + r.id + ' ' + dbWhenTxt_(r.when) + ' – ' +
    (String(r.cap1 || r.cap0).split('\n').filter(s => s.trim())[0] || '').slice(0, 50)).join('\n');
}
function dbNguonText_() {
  const s = dbCfg_().sources;
  if (!s.length) return 'Chưa có page nguồn (thêm ở trang cài đặt Đăng bài).';
  return '📰 PAGE NGUỒN (🤖 = tự lấy qua RSS, 👆 = mở xem rồi gửi ảnh vào bot)\n' +
    s.map((x, i) => (x.rss ? '🤖 ' : '👆 ') + (i + 1) + '. ' + (x.name || 'Nguồn ' + (i + 1)) + (x.fb ? '\n' + x.fb : '')).join('\n');
}
function dbHelpTg_() {
  return '📘 ĐĂNG BÀI FANPAGE\n' +
    '• Gửi ẢNH (1 hoặc nhiều) kèm caption gốc → bot tạo bài, sửa địa chỉ, viết lại caption rồi gửi lại để duyệt.\n' +
    '• /cho – xem bài chờ duyệt\n• /lich – bài đã lên lịch\n• /nguon – danh sách page nguồn\n• /huylich 12 – huỷ lịch bài #12\n• /huy – thôi sửa caption';
}

/* ================== LINE (chỉ trả lời khi được gọi → không tốn quota) ================== */
/** Gọi trong doPost (Mã.gs) trước botHandle_: true = tin thuộc phần Đăng bài, đã xử lý xong. */
function dbLineSafe_(ev) {
  try { return dbLine_(ev); } catch (e) { errNote_('ĐĂNG BÀI LINE', (e && e.stack) || e); return false; }
}
/** true = tin này thuộc phần Đăng bài (đã xử lý). */
function dbLine_(ev) {
  if (ev.type !== 'message' || !ev.replyToken) return false;
  const src = ev.source || {};
  const chatId = src.groupId || src.roomId || src.userId, uid = src.userId || '';
  if (!chatId || botBlocked_(chatId)) return false;
  const m = ev.message || {};
  const ctx = { token: ev.replyToken, uid: uid };
  const cache = CacheService.getScriptCache();
  if (m.type === 'image') {
    const pid = uid && cache.get('dbl:' + uid);
    if (!pid) return false;
    BOT_HIT_ = true;
    const r = dbGet_(pid);
    if (!r || r.st !== DB_ST.moi) return true;
    const res = lineApiGet_('https://api-data.line.me/v2/bot/message/' + m.id + '/content');
    if (res) dbAddImg_(r, res.getBlob());
    cache.put('dbl:' + uid, pid, 300);
    const set = m.imageSet;
    if (set && set.total && Number(set.index) !== Number(set.total)) return true;
    replyText_(ctx, '🖼 Bài #' + r.id + ': đã nhận ' + r.img0.length + ' ảnh.\nKhoảng 1–2 phút nữa gõ #duyet để xem bản đã sửa.');
    return true;
  }
  if (m.type !== 'text') return false;
  const text = String(m.text || '').trim();
  if (!/^[#＃]/.test(text)) return false;
  const keys = [['nguondang', '#nguondang'], ['dangngay', '#dangngay'], ['huylich', '#huylich'], ['lichdang', '#lichdang'], ['caption', '#caption'],
    ['duyet', '#duyet'], ['dang', '#dang'], ['ok', '#ok'], ['bo', '#bo']];
  let hit = null, args = '';
  for (let i = 0; i < keys.length; i++) { const a = matchKey_(text, keys[i][1]); if (a !== null) { hit = keys[i][0]; args = a; break; } }
  if (!hit) return false;
  BOT_HIT_ = true;
  if (!hasPerm_(ctx)) { noPerm_(ctx); return true; }
  const num = (args.match(/\d+/) || [''])[0];
  if (hit === 'dang') {
    const u = lineUser_(uid) || {};
    const r = dbNew_('LINE', u.staff || u.name || '', args);
    cache.put('dbl:' + uid, r.id, 300);
    replyText_(ctx, '📥 Đã tạo bài #' + r.id + '. Anh gửi ẢNH (tối đa ' + DB_MAX_IMG + ') trong 5 phút.' + (args ? '' : '\n(Muốn kèm caption gốc: gõ "#dang <caption>" rồi gửi ảnh)'));
    return true;
  }
  if (hit === 'duyet') { dbLineReview_(ctx, num); return true; }
  if (hit === 'lichdang') { replyText_(ctx, dbLichText_()); return true; }
  if (hit === 'nguondang') { replyText_(ctx, dbNguonText_()); return true; }
  if (!num) { replyText_(ctx, 'Thiếu số bài, ví dụ: ' + '#' + hit + ' 12'); return true; }
  if (hit === 'caption') {
    const cap = args.replace(/^\s*\d+\s*/, '');
    const res = dbAction_(num, 'setcap', cap);
    replyText_(ctx, res.msg + (res.ok ? '\nGõ #duyet ' + num + ' để xem lại.' : ''));
    return true;
  }
  const act = { ok: 'ok', bo: 'no', dangngay: 'now', huylich: 'unsched' }[hit];
  replyText_(ctx, dbAction_(num, act).msg);
  return true;
}
function dbLineReview_(ctx, num) {
  const recs = dbRead_();
  const list = recs.filter(r => r.st === DB_ST.cho).sort((a, b) => Number(a.id) - Number(b.id));
  const busy = recs.filter(r => [DB_ST.moi, DB_ST.xuly, DB_ST.anh].indexOf(r.st) >= 0).length;
  let r = num ? list.filter(x => x.id === num)[0] : list[0];
  if (num && !r) r = list.filter(x => Number(x.id) > Number(num))[0] || list[0]; // "bài sau"
  if (!r) return replyText_(ctx, '✅ Không có bài chờ duyệt.' + (busy ? '\n⏳ ' + busy + ' bài đang xử lý, đợi 1–2 phút.' : ''));
  const imgs = dbImgs_(r).slice(0, 3).map(fid => ({ type: 'image', originalContentUrl: lh3_(fid, 1600), previewImageUrl: lh3_(fid, 400) }));
  let slot = '';
  try { slot = dbWhenTxt_(dbNextSlot_(recs).label); } catch (e) {}
  const pos = list.indexOf(r) + 1;
  const txt = '🆕 BÀI #' + r.id + ' (' + pos + '/' + list.length + ' chờ duyệt)' + (dbImgs_(r).length > 3 ? ' · ' + dbImgs_(r).length + ' ảnh' : '') +
    '\n\n' + (r.cap1 || r.cap0) + (r.note ? '\n\n⚠️ ' + r.note : '') +
    '\n\n👉 #ok ' + r.id + ' → lên lịch ' + slot + '\n#dangngay ' + r.id + ' · #bo ' + r.id + '\n#caption ' + r.id + ' <nội dung mới>';
  const q = (label, t) => ({ type: 'action', action: { type: 'message', label: label.slice(0, 20), text: t } });
  const quick = [q('✅ Duyệt #' + r.id, '#ok ' + r.id), q('⚡ Đăng ngay', '#dangngay ' + r.id), q('❌ Bỏ #' + r.id, '#bo ' + r.id)];
  if (list.length > 1) quick.push(q('➡️ Bài sau', '#duyet ' + (Number(r.id) + 1)));
  return lineReply_(ctx.token, imgs.concat([{ type: 'text', text: txt.slice(0, 4900) }]), quick);
}

/* ================== RSS (cách B: tự lấy bài từ page nguồn) ================== */
function dbRss_() {
  const cfg = dbCfg_();
  const feeds = cfg.sources.filter(x => x.rss);
  if (!feeds.length) return;
  const p = props_(), last = Number(p.getProperty('DB_RSS_LAST') || 0);
  if (Date.now() - last < 30 * 60000) return;
  p.setProperty('DB_RSS_LAST', String(Date.now()));
  const seen = jsonProp_('DB_RSS_SEEN', {}) || {};
  const hash = s => Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s)).slice(0, 10);
  const next = {};
  feeds.forEach(src => {
    const url = src.rss;
    const old = seen[hash(url)];
    try {
      const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      if (res.getResponseCode() !== 200) throw new Error('HTTP ' + res.getResponseCode());
      const items = dbRssItems_(res.getContentText());
      const keys = items.map(it => hash(it.key));
      if (!old) { next[hash(url)] = keys.slice(0, 40); return; } // lần đầu: chỉ ghi nhớ, không lấy bài cũ
      const list = old.slice();
      items.slice(0, 5).reverse().forEach((it, i) => {
        const k = hash(it.key);
        if (list.indexOf(k) >= 0) return;
        list.unshift(k);
        if (!it.images.length) return;
        const r = dbNew_('RSS', src.name || it.source || '', it.text || it.title);
        it.images.slice(0, 4).forEach(u => {
          try { const b = UrlFetchApp.fetch(u, { muteHttpExceptions: true }); if (b.getResponseCode() === 200) dbAddImg_(r, b.getBlob()); } catch (e) {}
        });
      });
      next[hash(url)] = list.slice(0, 40);
    } catch (e) {
      if (old) next[hash(url)] = old;
      errNote_('ĐĂNG BÀI RSS', url.slice(0, 60) + ': ' + e.message);
    }
  });
  p.setProperty('DB_RSS_SEEN', JSON.stringify(next));
}
function dbRssItems_(xml) {
  const doc = XmlService.parse(xml), root = doc.getRootElement();
  const MEDIA = XmlService.getNamespace('http://search.yahoo.com/mrss/');
  const ATOM = XmlService.getNamespace('http://www.w3.org/2005/Atom');
  const strip = s => String(s || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n').trim();
  const imgsIn = html => { const out = [], re = /<img[^>]+src=["']([^"']+)["']/gi; let m; while ((m = re.exec(String(html || '')))) out.push(m[1].replace(/&amp;/g, '&')); return out; };
  const out = [];
  const channel = root.getChild('channel');
  if (channel) {
    const source = channel.getChildText('title') || '';
    channel.getChildren('item').forEach(it => {
      const desc = it.getChildText('description') || '';
      const imgs = [];
      it.getChildren('enclosure').forEach(e => { const u = e.getAttribute('url'); const t = e.getAttribute('type'); if (u && (!t || /image/.test(t.getValue()))) imgs.push(u.getValue()); });
      it.getChildren('content', MEDIA).forEach(e => { const u = e.getAttribute('url'); if (u) imgs.push(u.getValue()); });
      imgsIn(desc).forEach(u => imgs.push(u));
      out.push({ key: it.getChildText('guid') || it.getChildText('link') || it.getChildText('title') || desc.slice(0, 80),
        title: it.getChildText('title') || '', text: strip(desc), images: imgs.filter((u, i, a) => a.indexOf(u) === i), source: source });
    });
  } else if (root.getName() === 'feed') {
    const source = root.getChildText('title', ATOM) || '';
    root.getChildren('entry', ATOM).forEach(it => {
      const html = it.getChildText('content', ATOM) || it.getChildText('summary', ATOM) || '';
      const imgs = imgsIn(html);
      it.getChildren('link', ATOM).forEach(l => { const r = l.getAttribute('rel'), t = l.getAttribute('type'); if (r && r.getValue() === 'enclosure' && t && /image/.test(t.getValue())) imgs.push(l.getAttribute('href').getValue()); });
      out.push({ key: it.getChildText('id', ATOM) || it.getChildText('title', ATOM) || html.slice(0, 80), title: it.getChildText('title', ATOM) || '',
        text: strip(html), images: imgs.filter((u, i, a) => a.indexOf(u) === i), source: source });
    });
  }
  return out;
}

/* ================== DỌN ẢNH CŨ (mỗi ngày 1 lần) ================== */
function dbCleanup_() {
  const today = nowInfo_().date, p = props_();
  if (p.getProperty('DB_CLEAN') === today) return;
  p.setProperty('DB_CLEAN', today);
  const folderId = dbFolder_().getId();
  dbRead_().forEach(r => {
    if ([DB_ST.dang, DB_ST.bo].indexOf(r.st) < 0 || dbAgeSec_(r.at) < DB_KEEP_DAYS * 86400) return;
    if (!r.img0.length && !r.img1.length) return;
    r.img0.concat(r.img1).forEach(id => { if (inFolder_(id, folderId)) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} } });
    r.img0 = []; r.img1 = []; r.note = (r.note ? r.note + ' · ' : '') + 'Đã dọn ảnh';
    dbSave_(r);
  });
}

/* ================== TRANG CÀI ĐẶT (?p=dangbai) ================== */
function dbAdmData_() {
  const p = props_();
  const recs = dbRead_().slice(-40).reverse();
  const trig = ScriptApp.getProjectTriggers();
  let nextSlot = '';
  try { nextSlot = dbWhenTxt_(dbNextSlot_().label); } catch (e) { nextSlot = e.message; }
  return {
    cfg: dbCfg_(),
    st: {
      gemini: !!p.getProperty('GEMINI_KEY'),
      fb: p.getProperty('FB_PAGE_ID') ? (p.getProperty('FB_PAGE_NAME') || p.getProperty('FB_PAGE_ID')) : '',
      fbExp: p.getProperty('FB_TOKEN_EXP') || '',
      fbApp: !!(p.getProperty('FB_APP_ID') && p.getProperty('FB_APP_SECRET')),
      gh: !!p.getProperty('GH_TOKEN'), ghRepo: p.getProperty('GH_REPO') || DB_GH_REPO,
      tgToken: !!getTg_().token, tgChat: dbChat_(),
      url: dbUrl_(), urlSaved: !!p.getProperty('DB_URL'),
      trigger: trig.some(t => t.getHandlerFunction() === 'dbTick'), triggers: trig.length,
      lastTick: p.getProperty('DB_LAST_TICK') || '', nextSlot: nextSlot
    },
    posts: recs.map(r => ({ id: r.id, at: r.at, src: r.src, by: r.by, st: r.st, when: r.when, link: r.link, note: r.note,
      cap: String(r.cap1 || r.cap0 || '').slice(0, 600), img: (dbImgs_(r)[0] ? lh3_(dbImgs_(r)[0], 400) : ''), n: dbImgs_(r).length })),
    stLabels: DB_ST
  };
}
function dbAdmLoad(pw) { auth_(pw, 2); return dbAdmData_(); }
function dbAdmSaveCfg(pw, c) {
  auth_(pw, 2);
  const d = dbDefaults_();
  const str = (v, max) => String(v == null ? '' : v).slice(0, max);
  const lines = String(c.lines || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 5);
  const slots = String(c.slots || '').split(/[\s,;]+/).map(s => s.trim().replace(/^(\d):/, '0$1:').replace('h', ':'))
    .filter(s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)).filter((s, i, a) => a.indexOf(s) === i).sort().slice(0, 12);
  // mỗi dòng: Tên | link Facebook | link RSS (có thể bỏ trống)
  const sources = String(c.sources || '').split('\n').map(s => s.split('|').map(x => x.trim())).filter(a => a.join('')).slice(0, 30).map(a => {
    const urls = a.filter(x => /^https?:\/\/\S+$/.test(x));
    const fb = urls.filter(u => /facebook\.com|fb\.com/i.test(u))[0] || '';
    const rss = urls.filter(u => u !== fb)[0] || '';
    const name = a.filter(x => !/^https?:\/\//.test(x))[0] || '';
    return { name: name.slice(0, 80), fb: fb, rss: rss };
  }).filter(x => x.fb || x.rss);
  const cfg = {
    on: c.on !== false, lines: lines.length ? lines : d.lines, shop: str(c.shop, 200), maps: str(c.maps, 300),
    footer: str(c.footer, 800), hashtags: str(c.hashtags, 400), prompt: str(c.prompt, 3000) || d.prompt,
    slots: slots.length ? slots : d.slots, share: c.share !== false,
    model: str(c.model, 60) || d.model, imgModel: str(c.imgModel, 60) || d.imgModel, sources: sources
  };
  props_().setProperty('DB_CFG', JSON.stringify(cfg));
  return dbAdmData_();
}
/** Lưu mã bí mật. Ô để trống = giữ nguyên. */
function dbAdmSaveKeys(pw, k) {
  auth_(pw, 2);
  const p = props_(), v = x => String(x || '').trim();
  if (v(k.gemini)) { if (!/^[\w-]{30,}$/.test(v(k.gemini))) throw new Error('Gemini API key không đúng dạng'); p.setProperty('GEMINI_KEY', v(k.gemini)); }
  if (v(k.gh)) { if (!/^(github_pat_|ghp_)\w{20,}$/.test(v(k.gh))) throw new Error('GitHub token không đúng dạng (github_pat_...)'); p.setProperty('GH_TOKEN', v(k.gh)); }
  if (v(k.ghRepo)) { if (!/^[\w.-]+\/[\w.-]+$/.test(v(k.ghRepo))) throw new Error('Repo dạng chu/ten-repo'); p.setProperty('GH_REPO', v(k.ghRepo)); }
  if (v(k.appId)) { if (!/^\d{6,}$/.test(v(k.appId))) throw new Error('App ID chỉ gồm số'); p.setProperty('FB_APP_ID', v(k.appId)); }
  if (v(k.appSecret)) { if (!/^[0-9a-f]{32}$/i.test(v(k.appSecret))) throw new Error('App Secret gồm 32 ký tự'); p.setProperty('FB_APP_SECRET', v(k.appSecret)); }
  if (v(k.url)) { if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(v(k.url))) throw new Error('Link web app phải dạng https://script.google.com/.../exec'); p.setProperty('DB_URL', v(k.url)); }
  return dbAdmData_();
}
/** Kết nối Facebook: dán token lấy ở Graph API Explorer. Tự đổi sang mã dài hạn (nếu có App ID/Secret) và lấy mã của Page. */
function dbAdmFbConnect(pw, token, pageId) {
  auth_(pw, 2);
  token = String(token || '').trim();
  if (!token) throw new Error('Chưa dán token');
  const p = props_(), appId = p.getProperty('FB_APP_ID'), sec = p.getProperty('FB_APP_SECRET');
  let user = token, msg = [];
  if (appId && sec) {
    try {
      const b = dbFb_('oauth/access_token', { grant_type: 'fb_exchange_token', client_id: appId, client_secret: sec, fb_exchange_token: token }, 'get', token);
      if (b.access_token) { user = b.access_token; msg.push('Đã đổi sang mã dài hạn'); }
    } catch (e) { msg.push('Không đổi được mã dài hạn (' + e.message + ')'); }
  }
  let pages = [];
  try { pages = dbFb_('me/accounts', { fields: 'id,name,access_token', limit: 100 }, 'get', user).data || []; } catch (e) {}
  let page;
  if (pages.length) {
    page = pageId ? pages.filter(x => x.id === pageId)[0] : (pages.length === 1 ? pages[0] : null);
    if (!page) return { pick: pages.map(x => ({ id: x.id, name: x.name })) };
  } else {
    const me = dbFb_('me', { fields: 'id,name' }, 'get', token); // token đã là mã của Page
    page = { id: me.id, name: me.name, access_token: token };
  }
  p.setProperty('FB_PAGE_ID', page.id);
  p.setProperty('FB_PAGE_TOKEN', page.access_token);
  p.setProperty('FB_PAGE_NAME', page.name || '');
  let exp = 'không rõ (cần App ID + App Secret để kiểm tra)';
  if (appId && sec) {
    try {
      const d = dbFb_('debug_token', { input_token: page.access_token }, 'get', appId + '|' + sec).data || {};
      exp = !d.expires_at ? 'Không hết hạn ✅' : 'Hết hạn ' + Utilities.formatDate(new Date(d.expires_at * 1000), TZ, 'dd/MM/yyyy HH:mm') + ' ⚠️';
      const sc = d.scopes || [];
      const miss = ['pages_manage_posts', 'pages_read_engagement', 'pages_show_list'].filter(s => sc.length && sc.indexOf(s) < 0);
      if (miss.length) msg.push('Thiếu quyền: ' + miss.join(', '));
    } catch (e) {}
  }
  p.setProperty('FB_TOKEN_EXP', exp);
  const out = dbAdmData_();
  out.msg = '✅ Đã kết nối Fanpage "' + page.name + '". Mã: ' + exp + (msg.length ? '\n' + msg.join('\n') : '');
  return out;
}
function dbAdmTgCode(pw) {
  auth_(pw, 2);
  if (!getTg_().token) throw new Error('Chưa có token bot Telegram (nhập ở ADMIN 2 › Telegram trước)');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  props_().setProperty('DB_TG_CODE', JSON.stringify({ code: code, exp: Date.now() + 15 * 60000 }));
  let bot = '';
  try { bot = dbTg_('getMe', {}).username || ''; } catch (e) {}
  return { code: code, bot: bot };
}
function dbAdmInstall(pw) { auth_(pw, 2); const m = dbEnsureTrigger_(); const out = dbAdmData_(); out.msg = '⏱ Trình kích hoạt: ' + m; return out; }
function dbAdmTest(pw, what) {
  auth_(pw, 2);
  if (what === 'gemini') return '✅ Gemini trả lời: ' + dbGemini_([{ text: 'Trả lời đúng 1 câu: "Gemini đã sẵn sàng"' }], dbCfg_().model).map(p => p.text || '').join('').trim();
  if (what === 'fb') { const b = dbFb_(props_().getProperty('FB_PAGE_ID'), { fields: 'name,fan_count' }, 'get'); return '✅ Fanpage: ' + b.name + (b.fan_count != null ? ' · ' + b.fan_count + ' lượt thích' : ''); }
  if (what === 'gh') { dbGhDispatch_(null, true); return '✅ Đã gọi GitHub. Mở repo › tab Actions sẽ thấy "Đăng bài - sửa ảnh" chạy (khoảng 1 phút).'; }
  if (what === 'tg') { if (!dbChat_()) throw new Error('Chưa kết nối chat duyệt'); dbTg_('sendMessage', { chat_id: dbChat_(), text: '✅ Kết nối Telegram duyệt bài OK.\n\n' + dbHelpTg_() }); return '✅ Đã gửi tin thử sang Telegram'; }
  throw new Error('Không rõ mục cần thử');
}
function dbAdmPreview(pw, text) { auth_(pw, 2); return dbCaption_({ img0: [], note: '' }, text); }
function dbAdmAction(pw, id, act, text) {
  auth_(pw, 2);
  const res = dbAction_(id, act, text);
  const out = dbAdmData_();
  out.msg = res.msg;
  return out;
}
