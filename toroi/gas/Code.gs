/**
 * 🗺️ TUYẾN TỜ RƠI — MÁY CHỦ (Google Apps Script)
 * ------------------------------------------------------------
 * File này KHÔNG dán vào GAS. Anh chỉ dán toroi/gas/Loader.gs một lần,
 * Loader tự tải file này + Index.html từ nhánh main trên GitHub.
 *
 * Dữ liệu: 1 Google Sheet "Tờ rơi - Dữ liệu" (tự tạo lần đầu), mỗi loại dữ liệu 1 tab.
 *   Cột: id | ver | at | json (dài thì nối sang các cột sau).
 * Ảnh nhân viên: thư mục Drive "Ảnh tờ rơi - ĐMX 07 Lê Văn Hiến" (tự tạo), ai có link xem được.
 * Telegram: token + chat ID chỉ nhập trong trang (thẻ Bổ sung › Hệ thống), lưu ở Script Properties.
 *
 * Trang gọi máy chủ qua api('appXxx', [...]) của Loader: chỉ các hàm tên appXxx.
 */
const APP_VER = '1.24.0';
// Từ 24/12/2026 Tờ rơi chạy trong app 58250: bản GAS này chỉ còn báo đã chuyển và nhận nốt ảnh chờ trên máy (appUpload), mọi lệnh ghi khác đều chặn.
function daChuyen_() { throw err_('permission_denied', 'Tờ rơi đã chuyển sang app 58250. Mở app 58250 › Tờ rơi để nhập tiếp.'); }
// Từ 01/01/2027 chặn nốt mọi lệnh xem dữ liệu, chỉ chừa appJs, appReload và appUpload (gửi nốt ảnh còn trên máy).
function khoa_() { if (Date.now() >= new Date('2027-01-01T00:00:00+07:00').getTime()) daChuyen_(); }
const APP_NAME = 'Tuyến tờ rơi · ĐMX 07 Lê Văn Hiến';
const SHEET_NAME = 'Tờ rơi - Dữ liệu';
const PHOTO_FOLDER = 'Ảnh tờ rơi - ĐMX 07 Lê Văn Hiến';
const EXPORT_FOLDER = 'Tờ rơi - File xuất';
const COLS = ['settings', 'staff', 'campaigns', 'analysis', 'track', 'roadshow', 'extra', 'mpoi',
  'assign', 'survey', 'wedit', 'log', 'photos'];
// chỉ quản lý (đã đăng nhập mật khẩu) mới ghi được các loại này — giống quyền của trang cũ
const ADMIN_COLS = ['settings', 'staff', 'campaigns', 'analysis', 'extra', 'mpoi', 'wedit', 'assign'];
const CELL_MAX = 45000;   // 1 ô Sheet tối đa 50.000 ký tự
const LOG_KEEP = 300;
const LITE_SKIP = ['photos', 'log']; // lần đầu mở trang: tải sau ở nền     // số dòng nhật ký gửi xuống trang
const DUP_BITS = 6;       // 2 ảnh lệch ≤ 6/64 bit dHash = coi như trùng

/* ================== CỔNG VÀO ================== */
function doGet(e) {
  const parts = pageParts_();
  const out = HtmlService.createHtmlOutput(parts.html).setTitle(APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  try { out.setFaviconUrl('https://nguyenmhuutho-bot.github.io/danam/toroi/app/icon-180.png'); } catch (x) { }
  return out;
}
// HtmlService làm hỏng JS nội tuyến (dòng có https://) → tách hết <script> ra, gửi qua google.script.run (appJs)
function pageSrc_() {
  return (typeof LOADER !== 'undefined' && LOADER && LOADER.html)
    ? LOADER.html() : HtmlService.createHtmlOutputFromFile('Index').getContent();
}
function pageParts_() {
  const src = pageSrc_(), list = [];
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
  const html = src.replace(re, function (m, attrs, code) {
    const sm = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs);
    if (sm) {
      const it = { src: sm[1] };
      if (/leaflet/i.test(sm[1])) it.alt = ['https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
      list.push(it);
    } else if (code.trim()) list.push({ code: code });
    return '';
  });
  const via = (typeof LOADER !== 'undefined' && LOADER) ? 1 : 0;
  let boot = '<script>window.VIA_LOADER=' + via + ';(function(){' +
    'function fail(m){var l=document.getElementById("loading");if(l){l.hidden=false;l.style.display="";l.textContent=m}}' +
    'function next(list,i){if(i>=list.length)return;var s=list[i];' +
    'if(s.src){var alts=[s.src].concat(s.alt||[]),k=0;var one=function(){var e=document.createElement("script");e.src=alts[k];' +
    'e.onload=function(){next(list,i+1)};e.onerror=function(){k++;if(k<alts.length)one();else{fail("Không tải được thư viện bản đồ.");next(list,i+1)}};document.body.appendChild(e)};one();return}' +
    'try{var el=document.createElement("script");el.text=s.code;document.body.appendChild(el)}catch(x){fail("Lỗi trang: "+x)}next(list,i+1)}' +
    'var J=document.getElementById("jsb");if(J&&window.TextDecoder){try{var raw=atob(J.textContent.trim()),u=new Uint8Array(raw.length);for(var q=0;q<raw.length;q++)u[q]=raw.charCodeAt(q);next(JSON.parse(new TextDecoder().decode(u)),0);return}catch(x){}}' +
    'var r=google.script.run.withSuccessHandler(function(list){next(list,0)}).withFailureHandler(function(e){fail("Không tải được trang: "+(e&&e.message||e))});' +
    'if(window.VIA_LOADER)r.api("appJs",[]);else r.appJs()})()</script>';
  // Gửi luôn code JS trong trang (base64, HtmlService không sửa được) → bớt 1 lượt hỏi máy chủ
  const b64 = Utilities.base64Encode(JSON.stringify(list), Utilities.Charset.UTF_8);
  boot = '<div id="jsb" hidden style="display:none">' + b64 + '</div>' + boot;
  return { html: html.replace(/<\/body>/i, boot + '</body>'), list: list };
}
function appJs() { return pageParts_().list; }
/** Cổng cho app điện thoại (GitHub Pages): POST {fn:"appXxx", args:[...]} → {ok, r | error}. Chỉ cho gọi hàm appXxx, quyền kiểm như google.script.run. */
function doPost(e) {
  let body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return json_({ ok: false, error: '[invalid_argument] Dữ liệu gửi lên sai.' }); }
  const name = String(body && body.fn || '');
  if (!name) return json_({ ok: false });
  if (!/^app[A-Z]\w*$/.test(name)) return json_({ ok: false, error: '[invalid_argument] Không có chức năng ' + name });
  let fn = null;
  try { fn = eval(name); } catch (x) { fn = null; }
  if (typeof fn !== 'function') return json_({ ok: false, error: '[not_found] Không có chức năng ' + name });
  try { return json_({ ok: true, r: fn.apply(null, Array.isArray(body.args) ? body.args : []) }); }
  catch (x) { return json_({ ok: false, error: String((x && x.message) || x) }); }
}
/** App điện thoại: xoá bộ nhớ đệm Loader (giống nút Tải code mới trong trang GAS). */
function appReload() {
  const c = CacheService.getScriptCache();
  ['Code.gs', 'Index.html'].forEach(function (n) {
    const k = Number(c.get('L_' + n + '_n') || 0), keys = ['L_' + n + '_n'];
    for (let i = 0; i < k; i++) keys.push('L_' + n + '_' + i);
    c.removeAll(keys);
  });
  return { ver: APP_VER };
}
/** Chạy tay 1 lần trong trình soạn thảo (hoặc tự chạy lần đầu mở trang): tạo Sheet, thư mục ảnh. */
function setup() {
  const ss = ss_();
  photoFolder_();
  Logger.log('Sheet dữ liệu: ' + ss.getUrl());
  return ss.getUrl();
}
/** Hẹn giờ mỗi giờ (tự tạo khi anh bật báo cáo ngày): gửi tóm tắt ngày qua Telegram đúng giờ anh chọn. */
function tick() { return;   // không gửi Telegram nữa, app 58250 lo phần nhắc
  const P = props_(), h = Number(P.getProperty('TG_DAILY') || -1);
  const now = new Date(), hh = Number(Utilities.formatDate(now, tz_(), 'H'));
  const day = Utilities.formatDate(now, tz_(), 'yyyy-MM-dd');
  if (hh >= 1 && hh <= 5 && P.getProperty('PH_CLEAN_LAST') !== day) {
    P.setProperty('PH_CLEAN_LAST', day);
    try { cleanPhotos_(); } catch (e) { console.warn('Dọn ảnh: ' + e.message); }
  }
  const m = Number(P.getProperty('TG_MORNING') == null ? -1 : P.getProperty('TG_MORNING'));
  if (m >= 0 && hh === m && P.getProperty('TG_MORNING_LAST') !== day) {
    P.setProperty('TG_MORNING_LAST', day);
    try { const t = morningText_(); if (t) tgSend_(t); } catch (e) { console.warn('Báo sáng: ' + e.message); }
  }
  const nu = Number(P.getProperty('TG_NUDGE') == null ? -1 : P.getProperty('TG_NUDGE'));
  if (nu >= 0 && hh === nu && P.getProperty('TG_NUDGE_LAST') !== day) {
    P.setProperty('TG_NUDGE_LAST', day);
    try { const t = nudgeText_(day); if (t) tgSend_(t); } catch (e) { console.warn('Nhắc: ' + e.message); }
  }
  if (h < 0) return;
  if (hh !== h || P.getProperty('TG_DAILY_LAST') === day) return;
  P.setProperty('TG_DAILY_LAST', day);
  tgSend_(dailyText_());
  if (Utilities.formatDate(now, tz_(), 'u') === '7' && P.getProperty('TG_WEEK_LAST') !== day) {
    P.setProperty('TG_WEEK_LAST', day);
    try { tgSend_(weeklyText_(0)); } catch (e) { console.warn('Báo tuần: ' + e.message); }
  }
}
/** Thứ 2 → Chủ nhật của tuần hiện tại (+off tuần). */
function weekRange_(off) {
  const day = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  const d = new Date(day + 'T12:00:00+07:00');
  const dw = Number(Utilities.formatDate(d, tz_(), 'u')) - 1;
  const a = new Date(d.getTime() - (dw - 7 * (off || 0)) * 864e5), b = new Date(a.getTime() + 6 * 864e5);
  return [Utilities.formatDate(a, tz_(), 'yyyy-MM-dd'), Utilities.formatDate(b, tz_(), 'yyyy-MM-dd')];
}
/** Báo cáo tuần: tổng + xếp hạng nhân viên. */
function weeklyText_(off) {
  const r = weekRange_(off || 0), a = r[0], b = r[1];
  const from = new Date(a + 'T00:00:00+07:00').getTime(), to = new Date(b + 'T23:59:59+07:00').getTime();
  const z = function () { return { q: 0, r: 0, sp: 0, kh: 0, v: 0, rs: 0 }; };
  const T = z(), per = {}, km = [0];
  const P = function (id) { const n = staffName_(id); if (!n) return z(); per[n] = per[n] || z(); return per[n]; };
  const trk = readCol_('track'), tm = {};
  trk.forEach(function (t) { tm[t.id] = t; });
  readCol_('campaigns').forEach(function (c) {
    Object.keys(c.plan || {}).forEach(function (rid) {
      const p = c.plan[rid] || {}, its = (tm[c.id + '__' + rid] || {}).items || {}, ks = Object.keys(p.items || {});
      if (!ks.length || !ks.every(function (k) { return its[k] && its[k].st === 'da'; })) return;
      const last = ks.map(function (k) { return its[k].date || ''; }).sort().pop();
      if (last && last >= a && last <= b) { T.r++; P(p.staff).r++; }
    });
  });
  trk.forEach(function (t) {
    const its = t.items || {};
    Object.keys(its).forEach(function (k) {
      const v = its[k]; if (!v || v.st !== 'da' || !v.date || v.date < a || v.date > b) return;
      const q = Number(v.qty) || 0; T.q += q; P(v.staffId).q += q; if (t.spot) { T.sp++; P(v.staffId).sp++; }
    });
  });
  readCol_('lead').forEach(function (l) {
    const at = Number(l.at); if (!(at >= from && at <= to)) return; T.kh++; P(l.staffId).kh++; if (l.visit) { T.v++; P(l.staffId).v++; }
  });
  readCol_('roadshow').forEach(function (x) {
    if (x.status !== 'xong' || !x.date || x.date < a || x.date > b) return; T.rs++; km[0] += Number(x.km) || 0;
    (x.staffIds || []).forEach(function (i) { P(i).rs++; });
  });
  const f = function (n) { return Number(n).toLocaleString('vi-VN'); };
  const dm = function (iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); };
  let t = '📈 <b>Báo cáo tuần ' + dm(a) + ' – ' + dm(b) + '</b> · Tuyến tờ rơi\n\n' +
    '📮 ' + f(T.q) + ' tờ · ✅ ' + T.r + ' tuyến xong · 📍 ' + T.sp + ' điểm phát\n' +
    '👤 ' + T.kh + ' khách mới (' + T.v + ' sẽ ghé)\n' +
    '📣 ' + T.rs + ' buổi roadshow · ' + String(Math.round(km[0] * 10) / 10).replace('.', ',') + ' km\n';
  const names = Object.keys(per).sort(function (x, y) { return per[y].q - per[x].q || per[y].kh - per[x].kh; });
  if (names.length) {
    t += '\n🏆 <b>Xếp hạng</b>';
    names.forEach(function (n, i) {
      const o = per[n];
      t += '\n' + (i + 1) + '. <b>' + esc_(n) + '</b>: ' + [o.q ? f(o.q) + ' tờ' : '', o.r ? o.r + ' tuyến' : '', o.sp ? o.sp + ' điểm' : '', o.kh ? o.kh + ' khách' + (o.v ? ' (' + o.v + ' ghé)' : '') : '', o.rs ? o.rs + ' RS' : ''].filter(Boolean).join(', ');
    });
  }
  const act = readCol_('staff').filter(function (x) { return x.active !== false && !per[x.name]; }).map(function (x) { return x.name; });
  if (act.length) t += '\n\n💤 Không có số liệu: ' + esc_(act.join(', '));
  return t;
}
function appTgWeek(token, off) { khoa_();
  needAdmin_(token);
  tgSend_(weeklyText_(Math.min(0, Math.round(Number(off) || 0))));
  return { ok: true };
}
/** Nhắc buổi chiều: NV có việc tới hạn / quá hạn mà từ 0h chưa hoạt động (chưa cập nhật tuyến, up ảnh, nhập khách). */
function nudgeText_(day) {
  const from = new Date(day + 'T00:00:00+07:00').getTime();
  const act = {};
  readCol_('log').forEach(function (l) { if (Number(l.at) >= from && l.staffId && !l.admin) act[l.staffId] = 1; });
  readCol_('photos').forEach(function (p) { if (Number(p.at) >= from && p.staffId) act[p.staffId] = 1; });
  readCol_('lead').forEach(function (l) { if (Number(l.at) >= from && l.staffId) act[l.staffId] = 1; });
  const tr = {};
  readCol_('track').forEach(function (t) {
    tr[t.id] = t;
    const its = t.items || {};
    Object.keys(its).forEach(function (k) { const v = its[k]; if (v && v.date === day && v.staffId) act[v.staffId] = 1; });
  });
  const need = {};
  const add = function (id, txt) { if (!id || act[id]) return; (need[id] = need[id] || []).push(txt); };
  readCol_('campaigns').forEach(function (c) {
    if (c.deadline && c.deadline <= day && c.plan) {
      const per = {};
      Object.keys(c.plan).forEach(function (rid) {
        const p = c.plan[rid] || {}; if (!p.staff) return;
        const t = tr[c.id + '__' + rid] || {}, its = t.items || {}, ks = Object.keys(p.items || {});
        const done = ks.length && ks.every(function (k) { return its[k] && its[k].st === 'da'; }) && !(t.rv && t.rv.s === 'lai');
        if (!done) per[p.staff] = (per[p.staff] || 0) + 1;
      });
      Object.keys(per).forEach(function (i) { add(i, esc_(c.name || 'Đợt phát') + ' ' + per[i] + ' tuyến' + (c.deadline < day ? ' (quá hạn)' : ' (hạn hôm nay)')); });
    }
    const sp = c.spots || {};
    Object.keys(sp).forEach(function (k) {
      const x = sp[k]; if (!x || !x.date || x.date > day) return;
      const t = tr[c.id + '__spot-' + k] || {}; if (t.items && t.items.p && t.items.p.st === 'da') return;
      (x.staffIds || []).forEach(function (i) { add(i, 'điểm phát ' + esc_(x.name || '')); });
    });
  });
  readCol_('roadshow').forEach(function (x) {
    if (x.status === 'xong' || !x.date || x.date >= day) return;
    (x.staffIds || []).forEach(function (i) { add(i, 'roadshow ' + x.date.slice(8, 10) + '/' + x.date.slice(5, 7) + ' chưa xong'); });
  });
  const ids = Object.keys(need);
  if (!ids.length) return '';
  return '⏰ <b>Nhắc việc ' + day.slice(8, 10) + '/' + day.slice(5, 7) + '</b>: ' + ids.length + ' bạn có việc nhưng hôm nay chưa hoạt động\n' +
    ids.map(function (i) { return '\n• <b>' + esc_(staffName_(i) || '?') + '</b>: ' + need[i].join(', '); }).join('');
}
/** Việc quá hạn: tuyến của đợt đã qua hạn chưa xong (theo NV) + roadshow quá ngày chưa xong. */
function overdueLines_(day) {
  const tr = {}; readCol_('track').forEach(function (t) { tr[t.id] = t; });
  const lines = [];
  readCol_('campaigns').forEach(function (c) {
    if (!c.deadline || c.deadline >= day || !c.plan) return;
    const per = {};
    Object.keys(c.plan).forEach(function (rid) {
      const p = c.plan[rid] || {}; if (!p.staff) return;
      const t = tr[c.id + '__' + rid] || {}, its = t.items || {};
      const ks = Object.keys(p.items || {});
      const done = ks.length && ks.every(function (k) { return its[k] && its[k].st === 'da'; }) && !(t.rv && t.rv.s === 'lai');
      if (!done) per[p.staff] = (per[p.staff] || 0) + 1;
    });
    const sp = c.spots || {};
    Object.keys(sp).forEach(function (k) {
      const s = sp[k]; if (!s || !s.date || s.date >= day) return;
      const t = tr[c.id + '__spot-' + k] || {}; if (t.items && t.items.p && t.items.p.st === 'da') return;
      (s.staffIds || []).forEach(function (i) { per[i] = (per[i] || 0) + 1; });
    });
    const ids = Object.keys(per);
    if (ids.length) lines.push('📮 <b>' + esc_(c.name || 'Đợt phát') + '</b> (hạn ' + c.deadline.slice(8, 10) + '/' + c.deadline.slice(5, 7) + '): ' +
      ids.map(function (i) { return esc_(staffName_(i) || '?') + ' ' + per[i]; }).join(', '));
  });
  readCol_('roadshow').filter(function (x) { return x.status !== 'xong' && x.date && x.date < day; })
    .forEach(function (x) { lines.push('📣 Roadshow ' + x.date.slice(8, 10) + '/' + x.date.slice(5, 7) + ((x.areas || []).length ? ' · ' + esc_(x.areas.join(', ')) : '') + ': chưa hoàn tất'); });
  return lines;
}
/** Báo sáng: việc trong ngày (điểm phát chợ/trường/KCN + roadshow). Không có việc thì không gửi. */
function morningText_() {
  const day = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  const SPT = { cho: '🛒', truong: '🏫', kcn: '🏭', khac: '📍' };
  const names = function (ids) { return (ids || []).map(staffName_).filter(Boolean).join(', ') || 'chưa phân người'; };
  const lines = [];
  readCol_('campaigns').forEach(function (c) {
    const sp = c.spots || {};
    Object.keys(sp).map(function (k) { return sp[k]; }).filter(function (s) { return s && s.date === day; })
      .sort(function (a, b) { return String(a.t0 || '').localeCompare(String(b.t0 || '')); })
      .forEach(function (s) {
        lines.push((SPT[s.type] || '📍') + ' <b>' + esc_(s.name) + '</b>' + (s.t0 ? ' · tập trung <b>' + esc_(s.t0) + '</b>' + (s.t1 ? ', phát đến ' + esc_(s.t1) : '') : '') +
          ' · ' + Number(s.qty || 0) + ' tờ\n   👥 ' + esc_(names(s.staffIds)));
      });
  });
  readCol_('roadshow').filter(function (x) { return x.date === day && x.status !== 'xong'; })
    .sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); })
    .forEach(function (x) {
      lines.push('📣 <b>Roadshow</b>' + (x.time ? ' lúc <b>' + esc_(x.time) + '</b>' : '') + ((x.areas || []).length ? ' · khu ' + esc_(x.areas.join(', ')) : '') +
        (x.km ? ' · ' + x.km + ' km' : '') + '\n   👥 ' + esc_(names(x.staffIds)));
    });
  let od = [];
  try { od = overdueLines_(day); } catch (e) { console.warn('Quá hạn: ' + e.message); }
  if (!lines.length && !od.length) return '';
  return '☀️ <b>Việc hôm nay ' + Utilities.formatDate(new Date(), tz_(), 'dd/MM') + '</b> · Tuyến tờ rơi' +
    (lines.length ? '\n\n' + lines.join('\n\n') : '') +
    (od.length ? '\n\n⚠️ <b>Quá hạn chưa xong</b> (số tuyến/điểm)\n' + od.join('\n') : '');
}
/** Quên mật khẩu quản lý: chạy hàm này trong trình soạn thảo, lần vào sau trang cho đặt mật khẩu mới. */
function datLaiMatKhau() {
  props_().deleteProperty('ADM_HASH');
  props_().deleteProperty('ADM_TOKENS');
  Logger.log('Đã xoá mật khẩu quản lý. Mở trang, bấm ⚙️ để đặt mật khẩu mới.');
}

/* ================== GỌI TỪ TRANG ================== */
/** Lần đầu mở trang: phiên bản, quyền, dữ liệu đầy đủ. */
function appInit(token, lite) { khoa_();
  const info = appInfo(token);
  const snap = readAll_(0, lite ? LITE_SKIP : null);
  info.dataVer = snap.ver; info.docs = snap.docs; if (lite) info.rest = LITE_SKIP;
  return info;
}
/** Thông tin trang (không đọc dữ liệu) — trang có bản lưu sẵn trong máy thì chỉ cần cái này. */
function appInfo(token) { khoa_();
  const ss = ss_();
  const P = props_();
  if (P.getProperty('TICK_ON') !== '2') { try { ensureTick_(true); P.setProperty('TICK_ON', '2'); } catch (e) { console.warn('tick: ' + e.message); } }
  const fid = P.getProperty('PHOTO_FOLDER');
  return {
    ver: APP_VER, admin: isAdmin_(token), hasPw: !!P.getProperty('ADM_HASH'),
    sheetUrl: ss.getUrl(), folderUrl: fid ? 'https://drive.google.com/drive/folders/' + fid : photoFolder_().getUrl(),
    serverVer: curVer_()
  };
}
/** Tải riêng vài loại dữ liệu (ảnh, nhật ký) sau khi trang đã hiện. */
function appCols(cols) { khoa_();
  cols = (cols || []).filter(function (c) { return COLS.indexOf(c) >= 0; });
  const snap = readAll_(0, null, cols);
  return { dataVer: snap.ver, docs: snap.docs };
}
/** Hỏi thay đổi từ lần trước (trang gọi mỗi ~12 giây). */
function appSync(since) { khoa_();
  since = Number(since) || 0;
  const v = curVer_();
  if (v && v === since) return { dataVer: v, docs: [] };
  return (function (s) { return { dataVer: s.ver, docs: s.docs }; })(readAll_(since));
}
/** Ghi dữ liệu: ops = [{op:'set'|'update'|'delete'|'add', col, id, data}] */
function appWrite(token, ops) { daChuyen_();
  const admin = isAdmin_(token);
  ops = ops || [];
  for (const o of ops) {
    if (COLS.indexOf(o.col) < 0) throw new Error('Không có loại dữ liệu ' + o.col);
    if (ADMIN_COLS.indexOf(o.col) >= 0 && !admin) throw err_('invalid_argument', 'Phần này chỉ quản lý sửa được. Bấm ⚙️ đăng nhập lại.');
    if (o.col === 'photos' && o.op !== 'update') throw err_('invalid_argument', 'Ảnh chỉ thêm qua nút Up hình.');
    if (o.col === 'photos' && !admin) throw err_('invalid_argument', 'Chỉ quản lý duyệt ảnh.');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  const out = [];
  let logs = [];
  try {
    const ss = ss_();
    let ver = nextVer_();
    for (const o of ops) {
      const sh = tab_(ss, o.col);
      const id = o.op === 'add' ? (o.id || newId_()) : String(o.id);
      const row = findRow_(sh, id);
      let data = null;
      if (o.op === 'set' || o.op === 'add') data = o.data || {};
      else if (o.op === 'update') data = merge_(row ? readRow_(sh, row) || {} : {}, o.data || {});
      writeRow_(sh, row, id, ver, data);
      out.push({ col: o.col, id: id });
      if (o.col === 'log' && data) logs.push(data);
    }
    setVer_(ver);
  } finally { lock.releaseLock(); }
  if (logs.length) { try { notifyLogs_(logs); } catch (e) { console.warn('Telegram: ' + e.message); } }
  return { dataVer: curVer_(), ids: out };
}
/** Đăng nhập quản lý. Chưa có mật khẩu thì mật khẩu nhập lần đầu thành mật khẩu. */
function appLogin(pw) { khoa_();
  pw = String(pw || '').trim();
  if (pw.length < 4) throw new Error('Mật khẩu ít nhất 4 ký tự.');
  const P = props_(), cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pwfail') || 0);
  if (fails >= 8) throw new Error('Sai nhiều lần, đợi 10 phút rồi thử lại.');
  let hash = P.getProperty('ADM_HASH');
  const salt = salt_();
  const h = sha_(salt + ':' + pw);
  let first = false;
  if (!hash) { P.setProperty('ADM_HASH', h); hash = h; first = true; }
  if (h !== hash) { cache.put('pwfail', String(fails + 1), 600); throw new Error('Sai mật khẩu.'); }
  const tok = Utilities.getUuid().replace(/-/g, '');
  const list = JSON.parse(P.getProperty('ADM_TOKENS') || '[]');
  list.unshift(sha_(tok));
  P.setProperty('ADM_TOKENS', JSON.stringify(list.slice(0, 30)));
  return { token: tok, first: first };
}
/** Đổi mật khẩu quản lý (phải đang đăng nhập). Mọi máy khác bị đăng xuất. */
function appSetPw(token, pw) { khoa_();
  needAdmin_(token);
  pw = String(pw || '').trim();
  if (pw.length < 4) throw new Error('Mật khẩu ít nhất 4 ký tự.');
  props_().setProperty('ADM_HASH', sha_(salt_() + ':' + pw));
  props_().setProperty('ADM_TOKENS', JSON.stringify([sha_(String(token))]));
  return { ok: true };
}

/* ---------- ẢNH ---------- */
/**
 * Up 1 ảnh (đã thu nhỏ ở điện thoại). meta: {src:'phat'|'survey', cid, cname, staffId, rid, rname, w, h(dHash), uid}
 * Trả về {id, dup:[...]}: id = mã file Drive, dup = các ảnh cũ trùng.
 */
function appUpload(token, b64, mime, meta) {
  meta = meta || {};
  mime = /^image\/(jpeg|png|webp|gif)$/.test(mime || '') ? mime : 'image/jpeg';
  const bytes = Utilities.base64Decode(String(b64 || ''));
  if (!bytes.length) throw new Error('Ảnh rỗng.');
  if (bytes.length > 8 * 1024 * 1024) throw err_('too_large', 'Ảnh quá lớn.');
  const md5 = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes));
  const staff = staffName_(meta.staffId);
  const at = Date.now();
  const day = Utilities.formatDate(new Date(at), tz_(), 'yyyy-MM-dd HH.mm');
  const ext = mime.split('/')[1].replace('jpeg', 'jpg');
  const src = ['survey', 'phat', 'rs'].indexOf(meta.src) >= 0 ? meta.src : 'phat';
  const kindVi = src === 'rs' ? (meta.kind === 'strava' ? 'Strava' : 'Roadshow') : '';
  const name = [src === 'survey' ? 'Khảo sát' : src === 'rs' ? 'Roadshow ' + (meta.rsDate || '') : (meta.cname || 'Phát tờ'), kindVi, meta.rname || '', staff || 'Chưa rõ NV', day]
    .filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, ' ') + '.' + ext;
  // Ảnh đã up rồi (máy up lại khi mạng chập chờn, hoặc NV chọn lại đúng ảnh đó cho cùng mục):
  // không tạo file mới, không tính là trùng, trả lại ảnh cũ.
  const all = readCol_('photos');
  const qid = String(meta.qid || '').slice(0, 40);
  const again = all.filter(function (p) {
    if (!p || p.gone) return false;
    if (qid && p.qid === qid) return true;
    return p.md5 === md5 && (p.staffId || '') === String(meta.staffId || '') && p.src === src &&
      (p.rid || '') === String(meta.rid || '') && (p.k || '') === String(meta.k || '') && (p.rsId || '') === String(meta.rsId || '') && (p.kind || '') === (src === 'rs' ? (meta.kind === 'strava' ? 'strava' : 'rs') : '');
  })[0];
  if (again) return { id: again.id, dup: [], md5: md5, again: true };
  const folder = subFolder_(photoFolder_(), src === 'survey' ? 'Khảo sát' : src === 'rs' ? 'Roadshow' : (meta.cname || 'Phát tờ rơi'));
  const file = folder.createFile(Utilities.newBlob(bytes, mime, name));
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { console.warn('share: ' + e.message); }
  const id = file.getId();
  // so trùng với mọi ảnh đã có (dHash + md5)
  const dup = [];
  const h = /^[0-9a-f]{16}$/.test(meta.h || '') ? meta.h : '';
  for (const p of all) {
    if (!p || p.gone) continue;
    let d = 99;
    if (p.md5 && p.md5 === md5) d = 0;
    else if (h && p.h) d = ham_(h, p.h);
    if (d <= DUP_BITS) dup.push({ id: p.id, d: d, staffId: p.staffId || '', at: p.at || 0, rname: p.rname || '', cname: p.cname || '', src: p.src || '' });
  }
  dup.sort(function (a, b) { return a.d - b.d; });
  const num = function (v, d) { v = Number(v); return isFinite(v) ? Math.round(v * Math.pow(10, d)) / Math.pow(10, d) : null; };
  const doc = {
    src: src, cid: meta.cid || '', staffId: meta.staffId || '', rid: meta.rid || '', rname: String(meta.rname || '').slice(0, 80),
    h: h, md5: md5, at: at, dup: dup.slice(0, 5).map(function (x) { return x.id; }), dupD: dup.length ? dup[0].d : null
  };
  if (meta.k) doc.k = String(meta.k).slice(0, 20);
  if (qid) doc.qid = qid;
  if (src === 'rs') { doc.rsId = String(meta.rsId || ''); doc.kind = meta.kind === 'strava' ? 'strava' : 'rs'; }
  if (num(meta.lat, 6) != null && num(meta.lon, 6) != null) { doc.lat = num(meta.lat, 6); doc.lon = num(meta.lon, 6); doc.gps = meta.gps === 'exif' ? 'exif' : 'dev'; }
  if (num(meta.far, 0) != null) doc.far = num(meta.far, 0);
  if (num(meta.shot, 0)) doc.shot = num(meta.shot, 0);
  if (meta.old) doc.old = 1;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = ss_(), sh = tab_(ss, 'photos'), ver = nextVer_();
    writeRow_(sh, null, id, ver, doc);
    setVer_(ver);
  } finally { lock.releaseLock(); }
  if (dup.length) {
    try {
      const o = dup[0];
      const same = o.staffId && o.staffId === meta.staffId;
      tgOn_('dup') && tgSend_('⚠️ <b>Ảnh trùng</b>\n' + esc_(staff || 'Nhân viên') + ' vừa up 1 ảnh ' +
        (o.d === 0 ? 'giống hệt' : 'rất giống') + ' ảnh ' + (same ? 'chính mình' : 'của ' + esc_(staffName_(o.staffId) || '?')) +
        ' up lúc ' + fmtTime_(o.at) + (o.rname ? ' (' + esc_(o.rname) + ')' : '') + '.\n' +
        (meta.rname ? 'Tuyến: ' + esc_(meta.rname) + '\n' : '') +
        '🆕 <a href="' + viewUrl_(id) + '">Ảnh mới</a> · 📁 <a href="' + viewUrl_(o.id) + '">Ảnh cũ</a>');
    } catch (e) { console.warn('Telegram: ' + e.message); }
  }
  return { id: id, dup: dup.slice(0, 5), md5: md5 };
}
/** Ảnh nhỏ (base64) để trang tính dấu vân tay cho ảnh cũ chưa có. */
function appThumb(id) { khoa_();
  try {
    const f = DriveApp.getFileById(String(id));
    const t = f.getThumbnail();
    return t ? Utilities.base64Encode(t.getBytes()) : '';
  } catch (e) { return ''; }
}
/** Quản lý xoá ảnh: chuyển vào thùng rác Drive + đánh dấu đã xoá. */
function appPhotoDel(token, id) { daChuyen_();
  needAdmin_(token);
  try { DriveApp.getFileById(String(id)).setTrashed(true); } catch (e) { }
  return appWrite(token, [{ op: 'update', col: 'photos', id: id, data: { gone: true, goneAt: Date.now() } }]);
}

/* ---------- DỮ LIỆU BẢN ĐỒ (dự phòng khi điện thoại không vào được jsDelivr/GitHub) ---------- */
const DATA_FILES = ['core.json', 'streets.json', 'roofs.json', 'roadgraph.json', 'info.json'];
const DATA_PART = 1500000;
/** Trả 1 phần (1,5 triệu ký tự) của file dữ liệu. Bản sao để trong Drive, làm mới mỗi 7 ngày. */
function appData(name, part) { khoa_();
  if (DATA_FILES.indexOf(name) < 0) throw new Error('Không có file ' + name);
  const P = props_(), k = 'DATA_' + name;
  let meta = {};
  try { meta = JSON.parse(P.getProperty(k) || '{}'); } catch (e) { }
  let text = '';
  if (meta.id && Date.now() - (meta.at || 0) < 7 * 864e5) {
    try { text = DriveApp.getFileById(meta.id).getBlob().getDataAsString('UTF-8'); } catch (e) { text = ''; }
  }
  if (!text) {
    const r = UrlFetchApp.fetch('https://raw.githubusercontent.com/nguyenmhuutho-bot/danam/main/toroi/data/' + name, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('GitHub ' + r.getResponseCode());
    text = r.getContentText('UTF-8');
    const folder = subFolder_(DriveApp.getRootFolder(), 'Tờ rơi - Dữ liệu bản đồ');
    let f = null;
    try { f = meta.id ? DriveApp.getFileById(meta.id) : null; } catch (e) { f = null; }
    if (f) f.setContent(text); else f = folder.createFile(name, text, 'application/json');
    P.setProperty(k, JSON.stringify({ id: f.getId(), at: Date.now() }));
  }
  part = Number(part) || 0;
  return { t: text.slice(part * DATA_PART, (part + 1) * DATA_PART), more: (part + 1) * DATA_PART < text.length };
}

/* ---------- FILE XUẤT (Excel, My Maps) ---------- */
/** Lưu file vào Drive rồi trả link (dùng trên điện thoại, nơi trang không tự tải file được). */
function appSaveFile(b64, name, mime) { khoa_();
  const folder = subFolder_(DriveApp.getRootFolder(), EXPORT_FOLDER);
  const f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime || 'application/octet-stream', String(name || 'file')));
  try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { }
  return { url: 'https://drive.google.com/uc?export=download&id=' + f.getId(), view: f.getUrl() };
}

/* ---------- HỆ THỐNG & TELEGRAM ---------- */
/* ===== Khách hàng xin được khi phát tờ =====
 * Lưu ở tab 'lead' (KHÔNG nằm trong COLS → không đồng bộ xuống máy NV, SĐT chỉ quản lý xem).
 * Số khách mỗi tuyến ghi vào track/<cid>__<rid>.leadN để trang NV tính rule % khách. */
const LEAD_NEEDS = ['Tivi', 'Tủ lạnh', 'Máy lạnh', 'Máy giặt', 'Điện thoại', 'Laptop', 'Gia dụng', 'Khác'];
function phoneNorm_(p) {
  let s = String(p || '').replace(/[^\d+]/g, '');
  if (s.indexOf('+84') === 0) s = '0' + s.slice(3); else if (s.indexOf('84') === 0 && s.length === 11) s = '0' + s.slice(2);
  return /^0[35789]\d{8}$/.test(s) ? s : '';
}
function leadCount_(ss, cid, rid, meta) {
  const all = readCol_('lead');
  const n = all.filter(function (x) { return x.cid === cid && x.rid === rid && x.visit; }).length;
  const sh = tab_(ss, 'track'), id = cid + '__' + rid, row = findRow_(sh, id);
  const old = row ? readRow_(sh, row) || {} : { campaignId: cid, rid: rid, w: meta.w || '', no: meta.no || '', items: {} };
  old.leadN = n;
  const ver = nextVer_();
  writeRow_(sh, row, id, ver, old);
  setVer_(ver);
  return n;
}
/** NV nhập khách. d = {phone,name,needs[],note,staffId,cid,cname,rid,rname,w,no,lat,lon,acc,dist} */
function appLeadAdd(d) { daChuyen_();
  d = d || {};
  const phone = phoneNorm_(d.phone);
  if (!phone) throw new Error('SĐT không đúng (cần 10 số, bắt đầu 03/05/07/08/09).');
  if (!d.cid || !d.rid) throw new Error('Thiếu tuyến.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = ss_();
    const dup = readCol_('lead').filter(function (x) { return x.phone === phone; })[0];
    if (dup) return { dup: true, at: dup.at, rname: dup.rname || '', mine: dup.staffId === d.staffId };
    const lead = {
      phone: phone, name: String(d.name || '').trim().slice(0, 80),
      needs: (d.needs || []).filter(function (x) { return LEAD_NEEDS.indexOf(x) >= 0; }),
      note: String(d.note || '').trim().slice(0, 300), at: Date.now(),
      staffId: String(d.staffId || ''), staff: staffName_(d.staffId) || '',
      cid: String(d.cid), cname: String(d.cname || ''), rid: String(d.rid), rname: String(d.rname || ''), w: String(d.w || ''),
      lat: Number(d.lat) || null, lon: Number(d.lon) || null, acc: Number(d.acc) || null, dist: d.dist == null ? null : Number(d.dist),
      visit: !!d.visit, st: 'moi'
    };
    const id = newId_();
    writeRow_(tab_(ss, 'lead'), 0, id, nextVer_(), lead);
    const n = leadCount_(ss, lead.cid, lead.rid, d);
    return { ok: true, id: id, n: n };
  } finally { lock.releaseLock(); }
}
function leadMask_(p) { return p ? p.slice(0, 4) + ' ••• ' + p.slice(-3) : ''; }
/** NV xem khách mình đã nhập ở 1 tuyến (SĐT che bớt). */
function appLeadMine(staffId, cid, rid) { khoa_();
  return readCol_('lead').filter(function (x) { return x.staffId === staffId && x.cid === cid && x.rid === rid; })
    .sort(function (a, b) { return b.at - a.at; })
    .map(function (x) { return { name: x.name, phone: leadMask_(x.phone), needs: x.needs, note: x.note, at: x.at, visit: !!x.visit }; });
}
/** NV: tất cả khách mình đã nhập, đủ SĐT để gọi/Zalo/SMS (không lưu trên máy NV). */
function leadMy_(x) { return { id: x.id, name: x.name, phone: x.phone, needs: x.needs, note: x.note, at: x.at, visit: !!x.visit, st: x.st || 'moi', callAt: x.callAt || 0, smemo: x.smemo || '', cname: x.cname, rname: x.rname, w: x.w }; }
function appLeadMy(staffId) { khoa_();
  if (!staffId) return [];
  return readCol_('lead').filter(function (x) { return x.staffId === staffId; })
    .sort(function (a, b) { return b.at - a.at; }).map(leadMy_);
}
/** NV: đánh dấu đã gọi + ghi chú cho khách của chính mình. Đã mua / doanh số chỉ quản lý nhập. */
function appLeadCall(staffId, id, d) { daChuyen_();
  d = d || {};
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const ss = ss_(), sh = tab_(ss, 'lead'), row = findRow_(sh, id);
    if (!row) throw new Error('Không tìm thấy khách.');
    const o = readRow_(sh, row) || {};
    if (!staffId || o.staffId !== staffId) throw new Error('Đây không phải khách của bạn.');
    if (d.called) { o.callAt = Date.now(); if (!o.st || o.st === 'moi') o.st = 'goi'; }
    if (d.called === false) {
      if (o.st !== 'goi' || !o.callAt) throw new Error('Khách này quản lý đã cập nhật, không bỏ được.');
      if (Date.now() - o.callAt > 3600000) throw new Error('Quá 60 phút, báo quản lý sửa.');
      o.st = 'moi'; o.callAt = 0;
    }
    if (d.memo != null) o.smemo = String(d.memo).slice(0, 300);
    o.updAt = Date.now();
    writeRow_(sh, row, id, nextVer_(), o);
    return leadMy_(Object.assign({ id: id }, o));
  } finally { lock.releaseLock(); }
}
/** Quản lý: toàn bộ khách. */
function appLeads(token) { khoa_(); needAdmin_(token); return readCol_('lead'); }
/** Quản lý: cập nhật trạng thái (moi|goi|mua|khong|sai), doanh số, ghi chú. */
function appLeadUpd(token, id, d) { daChuyen_();
  needAdmin_(token);
  const ss = ss_(), sh = tab_(ss, 'lead'), row = findRow_(sh, id);
  if (!row) throw new Error('Không tìm thấy khách.');
  const o = readRow_(sh, row) || {};
  if (d.st && ['moi', 'goi', 'mua', 'khong', 'sai'].indexOf(d.st) >= 0) o.st = d.st;
  if (d.amount != null) o.amount = Math.max(0, Number(d.amount) || 0);
  if (d.memo != null) o.memo = String(d.memo).slice(0, 300);
  if (d.visit != null) o.visit = !!d.visit;
  o.updAt = Date.now();
  writeRow_(sh, row, id, nextVer_(), o);
  if (d.visit != null && o.cid && o.rid) leadCount_(ss, o.cid, o.rid, o);
  return o;
}
function appLeadDel(token, id) { daChuyen_();
  needAdmin_(token);
  const ss = ss_(), sh = tab_(ss, 'lead'), row = findRow_(sh, id);
  if (!row) return { ok: true };
  const o = readRow_(sh, row) || {};
  sh.deleteRow(row);
  if (o.cid && o.rid) leadCount_(ss, o.cid, o.rid, o);
  return { ok: true };
}

/* link web app hiện tại, để trang tự tải lại sau khi cập nhật code */
function appUrl() { khoa_(); try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }

function appSys(token) { khoa_();
  needAdmin_(token);
  const P = props_();
  return {
    ver: APP_VER, sheetUrl: ss_().getUrl(), folderUrl: photoFolder_().getUrl(),
    tg: { hasToken: !!P.getProperty('TG_TOKEN'), chat: P.getProperty('TG_CHAT') || '', on: tgFlags_(), daily: Number(P.getProperty('TG_DAILY') || -1), morning: Number(P.getProperty('TG_MORNING') == null ? -1 : P.getProperty('TG_MORNING')), nudge: Number(P.getProperty('TG_NUDGE') == null ? -1 : P.getProperty('TG_NUDGE')) },
    phKeep: phKeep_()
  };
}
/** Số ngày giữ ảnh (0 = giữ mãi). Mặc định 90 ngày. */
function phKeep_() { const v = props_().getProperty('PH_KEEP'); return v == null ? 90 : Number(v) || 0; }
function appPhKeep(token, days) { khoa_();
  needAdmin_(token);
  days = Math.max(0, Math.round(Number(days) || 0));
  props_().setProperty('PH_KEEP', String(days));
  ensureTick_(true);
  return appSys(token);
}
/** Tự xoá ảnh cũ hơn PH_KEEP ngày: file vào thùng rác Drive, dòng ảnh thành trống (số liệu phát vẫn giữ). */
function cleanPhotos_() {
  const keep = phKeep_();
  if (!keep) return 0;
  const ss = ss_(), sh = ss.getSheetByName('photos');
  if (!sh || sh.getLastRow() < 2) return 0;
  const lim = Date.now() - keep * 864e5, t0 = Date.now();
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(4, sh.getLastColumn())).getValues();
  const old = [];
  v.forEach(function (r, i) { const d = parseRow_(r); if (d && Number(d.at) && Number(d.at) < lim) old.push({ row: i + 2, id: String(r[0]) }); });
  let n = 0;
  for (const o of old) {
    if (Date.now() - t0 > 240000) break;
    try { DriveApp.getFileById(o.id).setTrashed(true); } catch (e) { }
    n++;
  }
  if (!n) return 0;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ver = nextVer_();
    old.slice(0, n).forEach(function (o) { writeRow_(sh, o.row, o.id, ver, null); });
    setVer_(ver);
  } finally { lock.releaseLock(); }
  return n;
}
/** Lưu cài đặt Telegram. token để trống = giữ token cũ. */
function appTgSave(token, cfg) { khoa_();
  needAdmin_(token);
  cfg = cfg || {};
  const P = props_();
  if (cfg.token) {
    const t = String(cfg.token).trim();
    if (!/^\d{5,}:[\w-]{20,}$/.test(t)) throw new Error('Token Telegram không đúng dạng (số:chuỗi).');
    P.setProperty('TG_TOKEN', t);
  }
  if (cfg.clearToken) P.deleteProperty('TG_TOKEN');
  if (cfg.chat !== undefined) P.setProperty('TG_CHAT', String(cfg.chat).replace(/[^\d,\-\s]/g, '').trim());
  if (cfg.on) P.setProperty('TG_ON', JSON.stringify(cfg.on));
  if (cfg.morning !== undefined) {
    const mh = Number(cfg.morning);
    P.setProperty('TG_MORNING', String(isFinite(mh) ? mh : -1));
    ensureTick_(true);
  }
  if (cfg.nudge !== undefined) {
    const nh = Number(cfg.nudge);
    P.setProperty('TG_NUDGE', String(isFinite(nh) ? nh : -1));
    ensureTick_(true);
  }
  if (cfg.daily !== undefined) {
    const h = Number(cfg.daily);
    P.setProperty('TG_DAILY', String(isFinite(h) ? h : -1));
    ensureTick_(true);
  }
  return appSys(token);
}
/** Tìm chat ID: anh nhắn 1 tin bất kỳ cho bot (hoặc thêm bot vào nhóm) rồi bấm nút. */
function appTgFind(token) { khoa_();
  needAdmin_(token);
  const t = props_().getProperty('TG_TOKEN');
  if (!t) throw new Error('Chưa lưu token bot.');
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/getUpdates', { muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.ok) throw new Error('Telegram báo lỗi: ' + (j.description || r.getResponseCode()));
  const seen = {};
  (j.result || []).forEach(function (u) {
    const m = u.message || u.channel_post || u.my_chat_member || u.edited_message;
    const c = m && m.chat;
    if (c) seen[c.id] = { id: String(c.id), name: c.title || [c.first_name, c.last_name].filter(Boolean).join(' ') || c.username || '', type: c.type };
  });
  return Object.keys(seen).map(function (k) { return seen[k]; });
}
function appTgTest(token) { khoa_();
  needAdmin_(token);
  tgSend_('✅ Kết nối Telegram với trang <b>Tuyến tờ rơi</b> thành công.\nBản ' + APP_VER + ' · ' + fmtTime_(Date.now()));
  return { ok: true };
}
function appTgDaily(token) { khoa_();
  needAdmin_(token);
  tgSend_(dailyText_());
  return { ok: true };
}


/* ================== LỊCH LÀM VIỆC (đọc file "58250 - QL LLV" trong Drive của anh, chỉ đọc) ================== */
const LLV_NAME = '58250 - QL LLV';
const TT_NAME = '1896 - LAYOUT', TT_TAB = 'NV MỚI - LLV'; // lịch nhân viên thực tập (mỗi tuần 1 khối: dòng ngày dd/MM, dòng "user - tên", ô ghi số ca "123" / OFF / ghi chú)
/** Trả {week:[{label,date}], people:[{user,name,days:[[số ca]]}]} của tuần trong tab đầu (Trang tính1). */
function appLich(token, force) { khoa_();
  needAdmin_(token);
  const c = CacheService.getScriptCache(), hit = force ? null : c.get('LLV');
  if (hit) return JSON.parse(hit);
  const P = props_();
  let ss = null;
  const id = P.getProperty('LLV_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    const it = DriveApp.getFilesByName(LLV_NAME);
    while (it.hasNext()) { const f = it.next(); if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); P.setProperty('LLV_ID', f.getId()); break; } }
  }
  if (!ss) return { none: true };
  const sh = ss.getSheetByName('Trang tính1') || ss.getSheets()[0];
  const v = sh.getDataRange().getDisplayValues();
  if (v.length < 3) return { none: true };
  const head = v[0], sub = v[1];
  const now = new Date(), y = now.getFullYear(), m0 = now.getMonth() + 1;
  const week = [];
  head.forEach(function (h, col) {
    const mm = String(h).match(/^\s*(T[2-7]|CN)\s*\((\d{1,2})\/(\d{1,2})\)/i);
    if (!mm) return;
    const d = +mm[2], mo = +mm[3];
    let yy = y; if (mo - m0 > 6) yy--; else if (m0 - mo > 6) yy++;
    const cas = [];
    for (let k = col; k < sub.length; k++) {
      if (k > col && String(head[k] || '').trim() !== '') break;              // sang ngày kế tiếp
      const cm = String(sub[k]).match(/Ca\s*(\d)/i);
      if (!cm) { if (k > col) break; else continue; }
      if (cas.some(function (c) { return c.n === +cm[1]; })) break;           // ca lặp lại = đã sang ngày khác
      cas.push({ col: k, n: +cm[1] });
    }
    week.push({ label: mm[1].toUpperCase() + ' ' + ('0' + d).slice(-2) + '/' + ('0' + mo).slice(-2), date: yy + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2), cas: cas });
  });
  const hc = sub.map(function (x) { return String(x).trim().toLowerCase(); });
  const cU = hc.indexOf('user'), cN = hc.indexOf('họ tên');
  const people = [];
  for (let r = 2; r < v.length; r++) {
    const name = String(v[r][cN >= 0 ? cN : 2] || '').trim();
    if (!name) continue;
    people.push({
      user: String(v[r][cU >= 0 ? cU : 1] || '').trim(), name: name,
      days: week.map(function (w) { return w.cas.filter(function (c) { return String(v[r][c.col] || '').trim() !== ''; }).map(function (c) { return c.n; }); })
    });
  }
  // PG: tab Luu_Tru_PG (mỗi tuần 1 nhóm dòng, cột T2..CN ghi Sáng / Chiều / Gãy / OFF / ST Khác)
  try { pgRows_(ss, week).forEach(function (x) { people.push(x); }); } catch (e) { console.warn('PG: ' + e.message); }
  try { ttRows_(week).forEach(function (x) { if (!people.some(function (p) { return p.user && p.user === x.user; })) people.push(x); }); } catch (e) { console.warn('Thực tập: ' + e.message); }
  const out = { week: week.map(function (w) { return { label: w.label, date: w.date }; }), people: people, at: Date.now() };
  try { c.put('LLV', JSON.stringify(out), 600); } catch (e) { }
  return out;
}

function ttRows_(week) {
  if (!week.length) return [];
  const P = props_();
  let ss = null;
  const id = P.getProperty('TT_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    const it = DriveApp.getFilesByName(TT_NAME);
    while (it.hasNext()) { const f = it.next(); if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { ss = SpreadsheetApp.openById(f.getId()); P.setProperty('TT_ID', f.getId()); break; } }
  }
  const sh = ss && ss.getSheetByName(TT_TAB);
  if (!sh) return [];
  const v = sh.getDataRange().getDisplayValues();
  const want = week.map(function (w) { const p = w.date.split('-'); return p[2] + '/' + p[1]; });
  const dm = function (x) { const m = String(x || '').trim().match(/^(\d{1,2})\/(\d{1,2})/); return m ? ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) : ''; };
  for (let r = 0; r < v.length; r++) {
    const cols = {};
    v[r].forEach(function (x, c) { const d = dm(x); const i = d ? want.indexOf(d) : -1; if (i >= 0) cols[i] = c; });
    if (Object.keys(cols).length < 3) continue;   // dòng ngày của đúng tuần này
    const out = [];
    for (let k = r + 1; k < v.length; k++) {
      const row = v[k], cell = row.map(function (x) { return String(x).trim(); });
      const lab = cell.find(function (x) { return /^\d{4,}\s*-\s*\S/.test(x); });
      if (!lab) { if (cell.join('') === '' || /nhân sự/i.test(cell.join(' '))) break; continue; }
      const m = lab.match(/^(\d+)\s*-\s*(.+)$/);
      const days = [], txt = [];
      week.forEach(function (w, i) {
        const t = cols[i] != null ? cell[cols[i]] : '';
        const digits = /^[1-6]+$/.test(t.replace(/[\s,]/g, ''));
        days.push(digits ? t.replace(/[^1-6]/g, '').split('').map(Number) : []);
        txt.push(digits ? '' : (/^off$/i.test(t) ? 'Nghỉ' : t));
      });
      out.push({ user: m[1], name: m[2].trim(), intern: true, days: days, txt: txt });
    }
    return out;
  }
  return [];
}
function pgRows_(ss, week) {
  const sh = ss.getSheetByName('Luu_Tru_PG');
  if (!sh || !week.length) return [];
  const v = sh.getDataRange().getDisplayValues();
  const h = v[0].map(function (x) { return String(x).trim().toLowerCase(); });
  const col = function (n) { return h.indexOf(n.toLowerCase()); };
  const cR = col('Khoảng thời gian'), cB = col('Hãng'), cN = col('Tên PG');
  const DK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(function (d) { return col(d); });
  const cSv = col('Sáng vào'), cSr = col('Sáng ra'), cCv = col('Chiều vào'), cCr = col('Chiều ra'), cG1 = col('Gãy vào 1'), cG1r = col('Gãy ra 1'), cG2 = col('Gãy vào 2'), cG2r = col('Gãy ra 2');
  const ddmm = function (iso) { const p = iso.split('-'); return p[2] + '/' + p[1]; };
  const want = week.map(function (w) { return ddmm(w.date); });
  const out = [];
  for (let r = 1; r < v.length; r++) {
    const m = String(v[r][cR] || '').match(/(\d{1,2})\/(\d{1,2})/);
    if (!m) continue;
    const start = ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2);
    const i0 = want.indexOf(start);
    if (i0 < 0) continue;
    const name = String(v[r][cN] || '').trim();
    if (!name) continue;
    const g = function (c) { return c >= 0 ? String(v[r][c] || '').trim() : ''; };
    const span = function (a, b) { return a ? a + '–' + b : ''; };
    const hrs = { s: span(g(cSv), g(cSr)), c: span(g(cCv), g(cCr)), g: [span(g(cG1), g(cG1r)), span(g(cG2), g(cG2r))].filter(Boolean).join(', ') };
    const txt = [], days = [], hr = [];
    week.forEach(function (w, i) {
      const lab = w.label.split(' ')[0];
      const di = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].indexOf(lab);
      const t = di >= 0 && DK[di] >= 0 ? String(v[r][DK[di]] || '').trim() : '';
      const k = t.toLowerCase();
      txt.push(t);
      days.push(/^sáng/.test(k) ? [1, 2, 3] : /^chiều/.test(k) ? [4, 5, 6] : /^gãy/.test(k) ? [1, 2, 3, 4, 5, 6] : []);
      hr.push(/^sáng/.test(k) ? hrs.s : /^chiều/.test(k) ? hrs.c : /^gãy/.test(k) ? hrs.g : '');
    });
    out.push({ user: 'pg:' + name + '|' + g(cB), name: name, brand: g(cB), pg: true, days: days, txt: txt, hrs: hr });
  }
  return out;
}
/* ================== DỮ LIỆU (Sheet) ================== */
function props_() { return PropertiesService.getScriptProperties(); }
function tz_() { return Session.getScriptTimeZone() || 'Asia/Ho_Chi_Minh'; }
let SS_ = null;
function ss_() {
  if (SS_) return SS_;
  const P = props_();
  let id = P.getProperty('SHEET_ID');
  if (id) { try { SS_ = SpreadsheetApp.openById(id); } catch (e) { SS_ = null; } }
  if (!SS_) {
    const it = DriveApp.getFilesByName(SHEET_NAME);
    while (it.hasNext()) {
      const f = it.next();
      if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { SS_ = SpreadsheetApp.openById(f.getId()); break; }
    }
    if (!SS_) SS_ = SpreadsheetApp.create(SHEET_NAME);
    P.setProperty('SHEET_ID', SS_.getId());
  }
  return SS_;
}
const HEAD = ['id', 'ver', 'at', 'json'];
function tab_(ss, col) {
  let sh = ss.getSheetByName(col);
  if (!sh) {
    sh = ss.insertSheet(col);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
    const first = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
    if (first && first.getLastRow() === 0) { try { ss.deleteSheet(first); } catch (e) { } }
  }
  return sh;
}
function findRow_(sh, id) {
  const n = sh.getLastRow();
  if (n < 2) return 0;
  const f = sh.getRange(2, 1, n - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
function readRow_(sh, row) {
  const w = Math.max(4, sh.getLastColumn());
  const v = sh.getRange(row, 1, 1, w).getValues()[0];
  return parseRow_(v);
}
function parseRow_(v) {
  const s = v.slice(3).join('');
  if (!s) return null;
  try { return JSON.parse(s); } catch (e) { return null; }
}
function writeRow_(sh, row, id, ver, data) {
  const s = data == null ? '' : JSON.stringify(data);
  const parts = [];
  for (let i = 0; i < s.length; i += CELL_MAX) parts.push(s.slice(i, i + CELL_MAX));
  if (!parts.length) parts.push('');
  const old = row ? Math.max(4, sh.getLastColumn()) - 3 : 0;
  const vals = [String(id), ver, new Date()].concat(parts);
  while (vals.length - 3 < old) vals.push('');
  if (!row) row = sh.getLastRow() + 1;
  if (sh.getMaxColumns() < vals.length) sh.insertColumnsAfter(sh.getMaxColumns(), vals.length - sh.getMaxColumns());
  const r = sh.getRange(row, 1, 1, vals.length);
  r.setNumberFormat('@');
  r.setValues([vals.map(String)]);
}
function readCol_(col) {
  const sh = ss_().getSheetByName(col);
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(4, sh.getLastColumn())).getValues();
  const out = [];
  for (const r of v) { const d = parseRow_(r); if (d) { d.id = String(r[0]); out.push(d); } }
  return out;
}
/** Mọi tài liệu có ver > since. Tài liệu đã xoá trả về {del:true}. */
function readAll_(since, skip, only) {
  const ss = ss_();
  const docs = [];
  let maxv = curVer_();
  for (const col of COLS) {
    if (skip && skip.indexOf(col) >= 0) continue;
    if (only && only.indexOf(col) < 0) continue;
    const sh = ss.getSheetByName(col);
    if (!sh || sh.getLastRow() < 2) continue;
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(4, sh.getLastColumn())).getValues();
    let rows = v.filter(function (r) { return r[0] !== '' && Number(r[1]) > since; });
    if (col === 'log' && !since) rows = rows.filter(function (r) { return r[3]; }).slice(-LOG_KEEP);
    for (const r of rows) {
      const ver = Number(r[1]);
      if (ver > maxv) maxv = ver;
      const d = parseRow_(r);
      if (!d && !since) continue;
      docs.push(d ? { c: col, id: String(r[0]), v: ver, d: d } : { c: col, id: String(r[0]), v: ver, del: true });
    }
  }
  return { ver: maxv, docs: docs };
}
function curVer_() {
  const c = CacheService.getScriptCache().get('VER');
  if (c) return Number(c);
  const v = Number(props_().getProperty('VER') || 0);
  CacheService.getScriptCache().put('VER', String(v), 21600);
  return v;
}
/** Phiên bản dữ liệu = thời điểm ghi (ms), luôn tăng. */
function nextVer_() { return Math.max(Number(props_().getProperty('VER') || 0) + 1, Date.now()); }
function setVer_(v) {
  props_().setProperty('VER', String(v));
  CacheService.getScriptCache().put('VER', String(v), 21600);
}
/** Gộp sâu như kho dữ liệu cũ: object lồng thì gộp, null = xoá khoá, mảng thì thay. */
function merge_(a, b) {
  const o = (a && typeof a === 'object' && !Array.isArray(a)) ? a : {};
  Object.keys(b).forEach(function (k) {
    const v = b[k];
    if (v === null) delete o[k];
    else if (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) o[k] = merge_(o[k], v);
    else o[k] = v;
  });
  return o;
}
function newId_() { return Date.now().toString(36) + Utilities.getUuid().replace(/-/g, '').slice(0, 8); }

/* ================== QUYỀN ================== */
function salt_() {
  const P = props_();
  let s = P.getProperty('SALT');
  if (!s) { s = Utilities.getUuid(); P.setProperty('SALT', s); }
  return s;
}
function sha_(t) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)); }
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function isAdmin_(token) {
  if (!token) return false;
  const list = JSON.parse(props_().getProperty('ADM_TOKENS') || '[]');
  return list.indexOf(sha_(String(token))) >= 0;
}
/* Điểm dừng roadshow: mở link Google Maps (kể cả maps.app.goo.gl) để lấy toạ độ + tên chỗ */
function mapLLParse_(u) {
  u = String(u || '');
  let d = u; try { d = decodeURIComponent(u); } catch (e) { }
  const nm = (d.match(/\/maps\/place\/([^\/@?]+)/) || [])[1];
  const name = nm ? nm.replace(/\+/g, ' ').trim() : '';
  let m = d.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (!m) m = d.match(/[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+)\s*,\s*\+?(-?\d+\.\d+)/);
  if (!m) m = d.match(/\/(?:place|search|dir)\/(-?\d+\.\d+)\s*,\s*\+?(-?\d+\.\d+)/);
  if (!m) m = d.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  return m ? { lat: +m[1], lng: +m[2], name: name } : null;
}
function appMapLL(token, url) { khoa_();
  needAdmin_(token);
  let u = String(url || '').trim();
  const direct = u.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (direct) return { lat: +direct[1], lng: +direct[2], name: '' };
  if (!/^https?:\/\/([\w-]+\.)*(google\.[a-z.]+|goo\.gl|g\.co)\//i.test(u)) throw err_('invalid_argument', 'Link không phải Google Maps.');
  for (let i = 0; i < 6; i++) {
    const hit = mapLLParse_(u); if (hit) return hit;
    const r = UrlFetchApp.fetch(u, { followRedirects: false, muteHttpExceptions: true });
    const h = r.getAllHeaders(), loc = h.Location || h.location;
    if (!loc) { const b = r.getContentText().slice(0, 200000); const hb = mapLLParse_(b.replace(/\\u0026/g, '&')); if (hb) return hb; break; }
    u = Array.isArray(loc) ? loc[0] : loc;
  }
  throw err_('invalid_argument', 'Không đọc được toạ độ từ link này.');
}

function needAdmin_(token) { if (!isAdmin_(token)) throw err_('invalid_argument', 'Cần đăng nhập quản lý (bấm ⚙️).'); }
function err_(code, msg) { return new Error('[' + code + '] ' + msg); }

/* ================== DRIVE ================== */
function photoFolder_() {
  const P = props_();
  const id = P.getProperty('PHOTO_FOLDER');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) { if (f.getName() !== PHOTO_FOLDER) { try { f.setName(PHOTO_FOLDER); } catch (e) { } } return f; } } catch (e) { } }
  const f = subFolder_(DriveApp.getRootFolder(), PHOTO_FOLDER);
  P.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}
function subFolder_(parent, name) {
  name = String(name).replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Khác';
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function viewUrl_(id) { return 'https://drive.google.com/file/d/' + id + '/view'; }
function ham_(a, b) {
  let d = 0;
  for (let i = 0; i < 16; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) { d += x & 1; x >>= 1; }
  }
  return d;
}

/* ================== TELEGRAM ================== */
const TG_KINDS = {
  dup: 'Ảnh trùng', photo: 'Ảnh mới', track: 'Kết quả phát', survey: 'Khảo sát', roadshow: 'Roadshow', admin: 'Thay đổi của quản lý'
};
function tgFlags_() {
  const d = { dup: true, photo: false, track: true, survey: true, roadshow: true, admin: false };
  try { const o = JSON.parse(props_().getProperty('TG_ON') || '{}'); Object.keys(o).forEach(function (k) { d[k] = !!o[k]; }); } catch (e) { }
  return d;
}
function tgOn_(k) { return !!tgFlags_()[k] && !!props_().getProperty('TG_TOKEN') && !!props_().getProperty('TG_CHAT'); }
function tgSend_(text) {
  const P = props_(), t = P.getProperty('TG_TOKEN'), chats = String(P.getProperty('TG_CHAT') || '').split(/[,\s]+/).filter(Boolean);
  if (!t || !chats.length) throw new Error('Chưa cài Telegram (token + chat ID).');
  let bad = '';
  chats.forEach(function (c) {
    const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/sendMessage', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ chat_id: c, text: String(text).slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true })
    });
    if (r.getResponseCode() !== 200) bad = r.getContentText().slice(0, 200);
  });
  if (bad) throw new Error('Telegram báo lỗi: ' + bad);
}
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
function fmtTime_(t) { return t ? Utilities.formatDate(new Date(Number(t)), tz_(), 'HH:mm dd/MM') : '?'; }
let STAFF_ = null;
function staffName_(id) {
  if (!id) return '';
  if (!STAFF_) { STAFF_ = {}; readCol_('staff').forEach(function (s) { STAFF_[s.id] = s.name; }); }
  return STAFF_[id] || '';
}
function routeName_(rid) {
  const m = String(rid || '').match(/^(.*)_(\d+)$/);
  return m ? 'tuyến ' + m[2] + ' (' + m[1].replace(/-/g, ' ') + ')' : String(rid || '');
}
const LOG_TG = {
  track: ['track', '📦'], survey: ['survey', '📝'], 'survey-edit': ['survey', '✏️'], 'survey-del': ['survey', '🗑️'],
  'roadshow-add': ['roadshow', '📣'], 'roadshow-edit': ['roadshow', '📣'], 'roadshow-del': ['roadshow', '📣'],
  photo: ['photo', '📷'], 'route-done': ['track', '✅'], 'roadshow-done': ['roadshow', '✅']
};
const KIND_VI = {
  track: 'cập nhật phát', survey: 'nhập khảo sát', 'survey-edit': 'sửa khảo sát', 'survey-del': 'xoá khảo sát',
  'survey-give': 'giao khảo sát', 'roadshow-add': 'thêm roadshow', 'roadshow-edit': 'cập nhật roadshow', 'roadshow-del': 'xoá roadshow',
  photo: 'up ảnh', 'route-done': 'hoàn tất tuyến', 'track-item': 'xong mục', 'track-qty': 'sửa số tờ thực tế', 'roadshow-done': 'hoàn tất roadshow',
  'staff-add': 'thêm nhân viên', 'staff-del': 'xoá nhân viên', assign: 'đổi khu phụ trách', reassign: 'đổi người phụ trách tuyến',
  'spot-add': 'thêm điểm phát', 'spot-del': 'xoá điểm phát', 'campaign-add': 'tạo đợt', 'campaign-edit': 'sửa đợt', 'campaign-del': 'xoá đợt', settings: 'đổi cài đặt', analysis: 'lưu phân tích',
  'ward-edit': 'sửa ranh khu', 'ward-add': 'thêm khu', 'ward-del': 'xoá khu', 'ward-rename': 'đổi tên khu', 'ward-reset': 'về ranh gốc', kml: 'xuất My Maps', 'kml-import': 'nhập My Maps'
};
function notifyLogs_(logs) {
  if (!props_().getProperty('TG_TOKEN') || !props_().getProperty('TG_CHAT')) return;
  const on = tgFlags_();
  const lines = [];
  logs.forEach(function (l) {
    const k = LOG_TG[l.kind];
    const cat = k ? k[0] : (l.admin ? 'admin' : '');
    if (!cat || !on[cat]) return;
    const who = l.admin && !l.staffId ? 'Quản lý' : (staffName_(l.staffId) || 'Nhân viên');
    let t = (k ? k[1] : '⚙️') + ' <b>' + esc_(who) + '</b> ' + (KIND_VI[l.kind] || l.kind);
    const tgt = l.rid || l.target;
    if (l.rname) t += ' · ' + esc_(l.rname);
    else if (tgt) t += ' · ' + esc_(/_\d+$/.test(tgt) ? routeName_(tgt) : tgt);
    if (l.item) t += ' · ' + esc_(l.item);
    if (l.change) t += '\n' + esc_(l.change);
    if (l.name && !l.change) t += ' · ' + esc_(l.name);
    lines.push(t);
  });
  if (lines.length) tgSend_(lines.join('\n\n'));
}
function dailyText_() {
  const day = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  const from = new Date(day + 'T00:00:00+07:00').getTime();
  const logs = readCol_('log').filter(function (l) { return Number(l.at) >= from; });
  const photos = readCol_('photos').filter(function (p) { return Number(p.at) >= from && !p.gone; });
  const per = {};
  const add = function (id, k) { const n = staffName_(id) || (id ? '?' : 'Quản lý'); per[n] = per[n] || { route: 0, item: 0, track: 0, survey: 0, rs: 0, photo: 0, dup: 0 }; per[n][k]++; };
  logs.forEach(function (l) {
    if (l.kind === 'track' || l.kind === 'track-qty') add(l.staffId, 'track');
    if (l.kind === 'track-item') add(l.staffId, 'item');
    if (l.kind === 'route-done') add(l.staffId, 'route');
    if (l.kind === 'roadshow-done') add(l.staffId, 'rs');
    if (l.kind === 'survey') add(l.staffId, 'survey');
  });
  photos.forEach(function (p) { add(p.staffId, 'photo'); if (p.dup && p.dup.length && !p.okDup) add(p.staffId, 'dup'); });
  const names = Object.keys(per).sort();
  let t = '📊 <b>Tổng kết ngày ' + Utilities.formatDate(new Date(), tz_(), 'dd/MM') + '</b> · Tuyến tờ rơi\n';
  if (!names.length) return t + 'Hôm nay chưa có cập nhật nào.';
  names.forEach(function (n) {
    const o = per[n];
    t += '\n• <b>' + esc_(n) + '</b>: ' + [o.route ? '✅ ' + o.route + ' tuyến xong' : '', o.item ? o.item + ' mục xong' : '', o.rs ? '📣 ' + o.rs + ' roadshow' : '', o.track ? o.track + ' lần sửa' : '', o.survey ? o.survey + ' tuyến khảo sát' : '', o.photo ? o.photo + ' ảnh' : '', o.dup ? '⚠️ ' + o.dup + ' ảnh trùng' : '']
      .filter(Boolean).join(', ');
  });
  return t;
}
function ensureTick_(on) {
  const has = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'tick'; });
  if (on && !has.length) ScriptApp.newTrigger('tick').timeBased().everyHours(1).create();
  if (!on) has.forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
