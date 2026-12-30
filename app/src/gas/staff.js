// Phần nhân viên: chuyển từ Mã.gs (getState, uploadImage, submitTask, submitLink, resetTask, setOff, getSummary) + ADMIN 1.
import {
  APP_TITLE, KEEP_DAYS, CLEAN_MAX_IMAGES, SHARE_MAX_IMAGES, MAX_IMAGE_BYTES, TASK_KEYS, PHOTO_TASKS, SHIFT_KEYS,
  POST_HIDE_MIN, DEFAULT_TASKS, mienViec_, fail, nowInfo_, toMin_, dateLabel_, uuid8, str, addDays_
} from './core.js';
import * as drive from '../google.js';
import { rosterDay, rosterRange } from '../roster.js';

export const DEFAULT_STAFF = [];

/* ================== cấu hình ================== */
export async function getConfig_(G) {
  let staff = await G.jsonProp('STAFF', null);
  if (!Array.isArray(staff) || !staff.length) staff = DEFAULT_STAFF.slice();
  const saved = (await G.jsonProp('TASKS', {})) || {};
  const tasks = {};
  TASK_KEYS.forEach(k => {
    tasks[k] = {
      key: k,
      label: DEFAULT_TASKS[k].label,
      open: (saved[k] && saved[k].open) || DEFAULT_TASKS[k].open,
      deadline: (saved[k] && saved[k].deadline) || DEFAULT_TASKS[k].deadline
    };
  });
  return { staff, tasks };
}
const checkName_ = (cfg, name) => { if (cfg.staff.indexOf(String(name)) < 0) fail('Không tìm thấy nhân viên "' + name + '". Vui lòng chọn lại tên.'); };
const checkPhotoTask_ = task => { if (PHOTO_TASKS.indexOf(task) < 0) fail('Việc không hợp lệ.'); };
const checkTask_ = task => { if (TASK_KEYS.indexOf(task) < 0) fail('Việc không hợp lệ.'); };

/** Nhân viên chỉ thao tác cho chính mình; ADMIN 2 được thao tác thay. */
function checkSelf_(G, name) {
  const s = G.sess;
  if (!s) fail('Vui lòng đăng nhập.');
  if (s.level >= 2) return;
  if (s.name !== String(name)) fail('Bạn chỉ thao tác được cho chính mình (' + (s.name || '?') + ').');
}

/* ================== Log ================== */
function parseLink_(s) { try { const o = JSON.parse(s || '{}'); return o && o.link ? String(o.link) : ''; } catch (e) { return ''; } }
export function parseIds_(s) { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch (e) { return []; } }
function parsePhoto_(s) {
  try {
    const v = JSON.parse(s || '[]');
    if (Array.isArray(v)) return { files: v.map(String), posts: null, upd: '' };
    return { files: (v.files || []).map(String), posts: Array.isArray(v.posts) ? v.posts.map(String) : null, upd: v.upd || '', ut: v.ut };
  } catch (e) { return { files: [], posts: null, upd: '' }; }
}
const logRow_ = c => [str(c[0]).slice(0, 10), str(c[1]), str(c[2]), str(c[3]).slice(0, 5), str(c[4])];
function rowRec_(r) {
  if (r[2] === 'nghi') { let why = ''; try { why = String((JSON.parse(r[4] || '{}') || {}).why || ''); } catch (e) {} return { time: r[3], why }; }
  if (r[2] === 'tiktok') return { time: r[3], link: parseLink_(r[4]) };
  const p = parsePhoto_(r[4]);
  return { time: r[3], files: p.files, posts: p.posts, upd: p.upd, ut: p.ut };
}
export async function readDay_(G, date) {
  const out = {};
  (await G.rows('Log', { d: date })).forEach(x => {
    const r = logRow_(x.c);
    out[r[1]] = out[r[1]] || {};
    out[r[1]][r[2]] = rowRec_(r);
  });
  return out;
}
/**
 * 📅 Lịch làm việc → việc hằng ngày: OFF theo lịch = miễn hết (nghi.lich), PG làm ST khác = miễn vệ sinh + TikTok (stk).
 * OFF theo lịch mà vẫn nộp việc (đi làm thật) thì không coi là nghỉ.
 */
export function applyRoster_(recs, day, mien) {
  Object.keys(mien || {}).forEach(n => { (recs[n] = recs[n] || {}).mien = mien[n]; });
  Object.keys(day || {}).forEach(n => {
    const x = day[n], r = recs[n] = recs[n] || {};
    if (x.c === 'OFF' && !r.nghi && !TASK_KEYS.some(k => r[k])) r.nghi = { time: '', lich: 1 };
    if (x.c === 'ST') r.stk = 1;
  });
  return recs;
}
export async function readDayR_(G, date) {
  const recs = await readDay_(G, date);
  let day = {};
  try { day = await rosterDay(G.env, date); } catch (e) { console.warn('roster', e); }
  return applyRoster_(recs, day, await G.jsonProp('MIEN', {}));
}
/** Xoá bản ghi (date,name,task); trả về fileId của bản bị xoá. */
async function deleteRecord_(G, date, name, task) {
  const files = [];
  for (const x of await G.rows('Log', { d: date })) {
    const r = logRow_(x.c);
    if (r[1] === name && r[2] === task) { parsePhoto_(r[4]).files.forEach(id => files.push(id)); await G.del(x.id); }
  }
  return files;
}
const appendLog_ = (G, row) => G.append('Log', row, row[0]);

/* ================== bài share ================== */
export async function readPosts_(G) {
  const out = { sang: [], chieu: [] };
  (await G.rows('Posts')).forEach(x => {
    const r = x.c, shift = str(r[1]);
    if (out[shift]) out[shift].push({ id: str(r[0]), title: str(r[2]), url: str(r[3]), at: str(r[4]).slice(0, 16), hid: str(r[5]).slice(0, 16), by: str(r[6]), gap: str(r[7]).slice(0, 5), _row: x.id });
  });
  return out;
}
export function visiblePosts_(posts) {
  const clean = a => a.filter(p => !p.hid).map(p => { const o = Object.assign({}, p); delete o._row; return o; });
  return { sang: clean(posts.sang || []), chieu: clean(posts.chieu || []) };
}
export function eligiblePosts_(posts, shift, date, deadline) {
  // Bài gấp (p.gap = hạn riêng HH:MM): tính cho đúng ngày thêm, kể cả thêm sau hạn của ca
  return (posts[shift] || []).filter(p => { const lim = date + ' ' + (p.gap || deadline); return (p.gap ? p.at.slice(0, 10) === date : !p.at || p.at < lim) && (!p.hid || p.hid > lim); });
}
/** Cả ca chỉ có bài gấp (Leader quên thêm bài thường): hạn của ca = hạn bài gấp muộn nhất */
const hanGap_ = el => el.length && el.every(p => p.gap) ? el.map(p => p.gap).sort().pop() : '';
const ganHg_ = (cfg, posts, date) => SHIFT_KEYS.forEach(k => { const h = hanGap_(eligiblePosts_(posts, k, date, cfg.tasks[k].deadline)); if (h) cfg.tasks[k].hg = h; });   // cho trang tính cùng hạn
const muon_ = (a, b) => b && b > a ? b : a;
/** 1 việc của 1 bạn có trễ không: '' = không · 'chưa nộp' · 'thiếu 1 bài' · 'nộp 12:06' · 'bổ sung 17:34'. r = bản ghi trong ngày của bạn đó, đã qua annotate_. Mọi chỗ tính trễ dùng hàm này. */
export function treViec_(t, r, nowMin) {
  const x = r && r[t.key], dl = muon_(t.deadline, r && r.hg && r.hg[t.key]);
  if (!x) return nowMin >= toMin_(dl) ? 'chưa nộp' : '';
  if (x.missing && x.missing.length) return nowMin >= toMin_(x.mh || dl) ? 'thiếu ' + x.missing.length + ' bài' : '';
  if (toMin_(x.time) >= toMin_(dl)) return 'nộp ' + x.time;
  return x.ul ? 'bổ sung ' + x.ul : '';
}
function missingOf_(rec, eligible, date) {
  return eligible.filter(p => rec.posts ? rec.posts.indexOf(p.id) < 0 : !!(p.at && p.at > date + ' ' + (rec.upd || rec.time)));
}
/** Ngày mở việc báo cáo cho NV (anh chốt 25/12): 28/12/2026 làm thử, 01/01/2027 tính thật từ 0. Ngày trước mốc: không giao, không nhắc, không tính trễ.
 *  Máy thử (tools/hd) đặt globalThis.MO_THU để chạy ngày cũ. */
export const MO_VIEC = '2026-12-28', NAM_MOI = '2027-01-01';
export function chuaMo_(date) { return date < (globalThis.MO_THU || (nowInfo_().date < NAM_MOI ? MO_VIEC : NAM_MOI)); }
export function annotate_(cfg, recs, posts, date) {
  if (chuaMo_(date)) cfg.staff.forEach(n => { (recs[n] = recs[n] || {}).mo = 1; });
  SHIFT_KEYS.forEach(k => {
    const dl = cfg.tasks[k].deadline, el = eligiblePosts_(posts, k, date, dl), hg = hanGap_(el);
    if (hg) cfg.staff.forEach(n => { const r = recs[n] = recs[n] || {}; (r.hg = r.hg || {})[k] = hg; });
    Object.keys(recs).forEach(n => {
      const x = recs[n][k]; if (!x) return; const M = missingOf_(x, el, date);
      x.missing = M.map(p => p.id); if (M.length) x.mh = M.map(p => p.gap || dl).sort()[0];   // hạn gần nhất của bài còn thiếu
      x.ul = x.ut !== undefined ? x.ut : x.upd && toMin_(x.upd) >= toMin_(dl) ? x.upd : '';   // giờ bổ sung TRỄ ('' = đúng hạn)
    });
  });
  return recs;
}
/** 23h: ẩn mọi bài share (và bài ngày trước lỡ chưa ẩn). */
export async function hidePosts_(G, now) {
  const lateNight = now.min >= POST_HIDE_MIN;
  let n = 0;
  for (const x of await G.rows('Posts')) {
    const r = x.c;
    if (!r[0] || r[5]) continue;
    const at = str(r[4]).slice(0, 16);
    if (lateNight || at.slice(0, 10) < now.date) {
      while (r.length < 6) r.push('');
      r[5] = now.date + ' ' + now.hm;
      await G.update(x.id, r); n++;
    }
  }
  if (n) await G.setProp('POSTS_UPDATED', now.date + ' ' + now.hm);
  return n;
}

/* ================== cảnh báo trễ ================== */
export function computeAlerts_(cfg, recs, nowMin) {
  const off = cfg.staff.filter(n => recs[n] && recs[n].nghi);
  const late = [];
  TASK_KEYS.map(k => cfg.tasks[k]).sort((a, b) => toMin_(a.deadline) - toMin_(b.deadline)).forEach(t => {
    const names = [];
    cfg.staff.forEach(n => {
      const r = recs[n] || {};
      if (r.nghi || r.mo) return;
      if (mienViec_(r, t.key)) return;
      const note = treViec_(t, r, nowMin); if (note) names.push({ name: n, note });
    });
    if (names.length) late.push({ key: t.key, label: t.label, deadline: t.deadline, names });
  });
  return { late, off };
}

/* ================== API nhân viên ================== */
export async function getState(G) {
  const now = nowInfo_();
  const cfg = await getConfig_(G);
  const posts = await readPosts_(G);
  const recs = annotate_(cfg, await readDayR_(G, now.date), posts, now.date);
  ganHg_(cfg, posts, now.date);
  return {
    mo: chuaMo_(now.date) ? MO_VIEC : '',   // việc báo cáo chưa mở: trang ghi "Mở từ 28/12"
    title: APP_TITLE, date: now.date, dateLabel: dateLabel_(now.date), nowMin: now.min, nowHm: now.hm,
    staff: cfg.staff, tasks: cfg.tasks, posts: visiblePosts_(posts), records: recs,
    alerts: computeAlerts_(cfg, recs, now.min), cleanMax: CLEAN_MAX_IMAGES, keepDays: KEEP_DAYS
  };
}

export async function uploadImage(G, name, task, dataUrl) {
  const cfg = await getConfig_(G);
  checkName_(cfg, name); checkSelf_(G, name); if (['dk', 'gn', 'tg', 'lv'].indexOf(task) < 0) checkPhotoTask_(task);
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) fail('File không phải ảnh hợp lệ.');
  const bin = atob(m[2]);
  if (bin.length > MAX_IMAGE_BYTES) fail('Ảnh quá lớn (tối đa 8MB).');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const now = nowInfo_();
  const folder = await drive.dayFolder(G, now.date);
  const ext = m[1].split('/')[1].replace('jpeg', 'jpg');
  const fname = task + '_' + name + '_' + now.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + ext;
  return drive.upload(G, folder, fname, m[1], bytes, true);
}

export async function submitTask(G, name, task, ids) {
  const cfg = await getConfig_(G);
  checkName_(cfg, name); checkSelf_(G, name); checkPhotoTask_(task);
  ids = (Array.isArray(ids) ? ids : []).map(String).filter(id => /^[\w-]{10,}$/.test(id));
  ids = ids.filter((id, i) => ids.indexOf(id) === i);
  const now = nowInfo_(), t = cfg.tasks[task];
  if (chuaMo_(now.date)) fail('Mở nộp từ thứ 2, 28/12. Hôm nay bạn xem trước giao diện nha.');
  if (now.min < toMin_(t.open)) fail(t.label + ' chưa mở (mở lúc ' + t.open + ').');
  if (!ids.length) fail('Chưa có ảnh.');
  const todayFolder = await drive.dayFolder(G, now.date);
  for (const id of ids) if (!(await drive.inFolder(G, id, todayFolder))) fail('Ảnh không hợp lệ, vui lòng tải lại.');

  const isShare = SHIFT_KEYS.indexOf(task) >= 0;
  const el = isShare ? eligiblePosts_(await readPosts_(G), task, now.date, t.deadline) : [];
  const max = task === 'vesinh' ? CLEAN_MAX_IMAGES : SHARE_MAX_IMAGES;
  const recs = await readDay_(G, now.date);
  if (recs[name] && recs[name].nghi) fail('Bạn đang báo nghỉ hôm nay. Huỷ nghỉ trước khi nộp.');
  const ex = recs[name] && recs[name][task];
  if (ex && isShare) {
    const missing = missingOf_(ex, el, now.date);
    if (!missing.length) fail('Báo cáo đã đủ, không cần bổ sung.');
    if (ids.length < missing.length) fail('Cần bổ sung ít nhất ' + missing.length + ' ảnh (bài mới).');
    const files = ex.files.concat(ids.filter(id => ex.files.indexOf(id) < 0));
    if (files.length > max) fail('Tối đa ' + max + ' ảnh.');
    const cu = ex.ut !== undefined ? ex.ut : ex.upd && toMin_(ex.upd) >= toMin_(t.deadline) ? ex.upd : '', ut = missing.some(p => now.min >= toMin_(p.gap || t.deadline)) ? now.hm : cu;
    await deleteRecord_(G, now.date, name, task);
    await appendLog_(G, [now.date, name, task, ex.time, JSON.stringify({ files, posts: el.map(p => p.id), upd: now.hm, ut })]);
    await gapXong_(G, name, task);
    return getState(G);
  }
  const need = isShare ? Math.max(1, el.length) : 1;
  if (ids.length < need) fail('Cần ít nhất ' + need + ' ảnh cho ' + t.label + '.');
  if (ids.length > max) fail('Tối đa ' + max + ' ảnh.');
  const old = await deleteRecord_(G, now.date, name, task);
  await drive.trashIds(G, old.filter(id => ids.indexOf(id) < 0));
  await appendLog_(G, [now.date, name, task, now.hm, JSON.stringify(isShare ? { files: ids, posts: el.map(p => p.id) } : { files: ids })]);
  if (isShare) await gapXong_(G, name, task);
  return getState(G);
}

export async function submitLink(G, name, text) {
  const cfg = await getConfig_(G);
  checkName_(cfg, name); checkSelf_(G, name);
  const now = nowInfo_(), t = cfg.tasks.tiktok;
  if (chuaMo_(now.date)) fail('Mở nộp từ thứ 2, 28/12. Hôm nay bạn xem trước giao diện nha.');
  if (now.min < toMin_(t.open)) fail(t.label + ' chưa mở (mở lúc ' + t.open + ').');
  text = String(text || '').trim();
  if (!text) fail('Vui lòng dán link.');
  let link = (text.match(/https?:\/\/[^\s"'<>]+/i) || [])[0];
  if (!link) link = 'https://' + text.split(/\s+/)[0].replace(/^\/+/, '');
  if (link.length > 600) fail('Link quá dài.');
  const recs = await readDay_(G, now.date);
  if (recs[name] && recs[name].nghi) fail('Bạn đang báo nghỉ hôm nay. Huỷ nghỉ trước khi nộp.');
  await deleteRecord_(G, now.date, name, 'tiktok');
  await appendLog_(G, [now.date, name, 'tiktok', now.hm, JSON.stringify({ link })]);
  return getState(G);
}

export async function resetTask(G, name, task) {
  const cfg = await getConfig_(G);
  checkName_(cfg, name); checkSelf_(G, name); checkTask_(task);
  const now = nowInfo_();
  await drive.trashIds(G, await deleteRecord_(G, now.date, name, task));
  return getState(G);
}

/** 😴 Báo nghỉ đột xuất (có lý do) / huỷ. Không cần duyệt, ADMIN được báo. */
export async function setOff(G, name, on, why) {
  const cfg = await getConfig_(G);
  checkName_(cfg, name); checkSelf_(G, name);
  const now = nowInfo_();
  why = String(why || '').trim().slice(0, 200);
  if (on && !why && !(G.sess && G.sess.level >= 2)) fail('Ghi lý do nghỉ.');
  const had = (await readDay_(G, now.date))[name];
  await deleteRecord_(G, now.date, name, 'nghi');
  if (on) await appendLog_(G, [now.date, name, 'nghi', now.hm, JSON.stringify({ why })]);
  const by = G.sess && G.sess.level >= 2 && G.sess.name !== name ? ' (ADMIN ghi thay)' : '';
  if (G.notify && (on || (had && had.nghi))) {
    try {
      await G.notify(G.env, { kind: 'nghi', admin: true, staff: [], url: '/#hn',
        title: on ? '😴 ' + name + ' báo nghỉ hôm nay' + by : '↩️ ' + name + ' huỷ báo nghỉ' + by,
        body: on ? 'Lý do: ' + (why || '—') + ' · lúc ' + now.hm : 'Đi làm lại · lúc ' + now.hm });
    } catch (e) { console.warn('notify nghi', e); }
  }
  return getState(G);
}

export async function getSummary(G, date) {
  date = String(date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('Ngày không hợp lệ.');
  const now = nowInfo_();
  const cfg = await getConfig_(G);
  const posts = await readPosts_(G);
  const recs = annotate_(cfg, await readDayR_(G, date), posts, date);
  const nowMin = date < now.date ? 24 * 60 : (date > now.date ? -1 : now.min);
  const names = cfg.staff.slice();
  Object.keys(recs).forEach(n => { if (names.indexOf(n) < 0) names.push(n); });
  let vp = null;
  try { vp = await vpPublic_(G, date); } catch (e) { console.warn(e); }
  ganHg_(cfg, posts, date);
  return {
    date, dateLabel: dateLabel_(date), isToday: date === now.date, nowMin, staff: names, tasks: cfg.tasks, records: recs,
    alerts: computeAlerts_(cfg, recs, nowMin), keepDays: KEEP_DAYS,
    monthLabel: 'Tháng ' + date.slice(5, 7) + '/' + date.slice(0, 4),
    monthLate: await monthLate_(G, cfg, date, now, posts), vp, vs: null
  };
}

export async function monthLate_(G, cfg, date, now, posts, keys) {
  keys = keys || TASK_KEYS;
  const month = date.slice(0, 7);
  const byDay = {};
  (await G.rows('Log', { from: month + '-01', to: date < now.date ? date : now.date })).forEach(x => {
    const r = logRow_(x.c);
    const d = byDay[r[0]] = byDay[r[0]] || {};
    d[r[1]] = d[r[1]] || {};
    d[r[1]][r[2]] = rowRec_(r);
  });
  let ros = {};
  try { ros = await rosterRange(G.env, month + '-01', date < now.date ? date : now.date); } catch (e) { console.warn('roster', e); }
  const mien = await G.jsonProp('MIEN', {});
  Object.keys(byDay).forEach(day => annotate_(cfg, applyRoster_(byDay[day], ros[day], mien), posts, day));
  const counts = {};
  cfg.staff.forEach(n => { counts[n] = 0; });
  Object.keys(byDay).forEach(day => {
    const nowMin = day < now.date ? 24 * 60 : now.min;
    computeAlerts_(cfg, byDay[day], nowMin).late.forEach(l => {
      if (keys.indexOf(l.key) < 0) return;
      l.names.forEach(x => { if (x.name in counts) counts[x.name]++; });
    });
  });
  return Object.keys(counts).filter(n => counts[n] > 0).map(n => ({ name: n, count: counts[n] }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
}

/** Bản ghi việc từng ngày trong khoảng (đã gắn lịch + bài share): { 'YYYY-MM-DD': recs } — kể cả ngày không ai nộp. */
export async function daysRecs_(G, cfg, from, to, posts) {
  const byDay = {};
  for (let d = from; d <= to; d = addDays_(d, 1)) byDay[d] = {};
  (await G.rows('Log', { from, to })).forEach(x => {
    const r = logRow_(x.c);
    const d = byDay[r[0]]; if (!d) return;
    d[r[1]] = d[r[1]] || {};
    d[r[1]][r[2]] = rowRec_(r);
  });
  let ros = {};
  try { ros = await rosterRange(G.env, from, to); } catch (e) { console.warn('roster', e); }
  const mien = await G.jsonProp('MIEN', {});
  Object.keys(byDay).forEach(day => annotate_(cfg, applyRoster_(byDay[day], ros[day], mien), posts, day));
  return byDay;
}

/* ================== bảng vi phạm công khai (tab Tổng hợp) ================== */
/** o: {from,to} ngày = chỉ đọc khoảng đó (cột d = ngày vi phạm); bỏ trống = tất cả */
export async function vpRows_(G, o) {
  return (await G.rows('ViPham', o)).map(x => {
    const r = x.c;
    return {
      _row: x.id, id: Number(r[0]) || 0, date: str(r[1]).slice(0, 10), time: str(r[2]).slice(0, 5), type: str(r[3]), label: str(r[4]),
      staff: str(r[5]), content: str(r[6]), by: str(r[7]), byId: str(r[8]), chat: str(r[9]),
      files: parseIds_(str(r[10] || '[]')), deleted: str(r[11] || '')
    };
  }).filter(v => v.id);
}
async function vpPublic_(G, date) {
  const ym = String(date).slice(0, 7);
  const bc = (await G.jsonProp('BOT_CFG', {})) || {};
  const types = Array.isArray(bc.types) && bc.types.length ? bc.types
    : [{ id: 'loi', label: 'Lỗi', icon: '❌' }, { id: 'nhac', label: 'Nhắc nhở', icon: '⚠️' }];
  const live = (await vpRows_(G)).filter(v => !v.deleted);
  const today = nowInfo_().date;
  const first = live.reduce((m, v) => (!m || v.date < m ? v.date : m), '');
  const by = {};
  live.forEach(v => {
    const o = by[v.staff] = by[v.staff] || { name: v.staff, counts: {}, total: 0, all: 0, rows: [] };
    o.all++;
    if (v.date.slice(0, 7) === ym) {
      o.counts[v.type] = (o.counts[v.type] || 0) + 1; o.total++;
      o.rows.push({ id: v.id, date: v.date, time: v.time, type: v.type, label: v.label, content: v.content, by: v.by, files: v.files });
    }
  });
  const list = Object.keys(by).map(k => by[k]).sort((a, b) => b.total - a.total || b.all - a.all || a.name.localeCompare(b.name, 'vi'));
  list.forEach(o => o.rows.sort((a, b) => b.id - a.id));
  return { month: 'Tháng ' + Number(ym.slice(5)) + '/' + ym.slice(0, 4), types: types.map(t => ({ id: t.id, label: t.label, icon: t.icon })), from: first, to: today, list };
}

/* ================== ADMIN 1: bài cần share ================== */
/* 4.105 (anh duyệt 28/12): Leader thêm bài trước GIỜ CHỐT. Sau đó chỉ thêm được Bài gấp: báo khẩn, mỗi bạn có ít nhất 2 giờ để bổ sung mà không tính trễ. */
export const CHOT_BAI = { sang: '10:00', chieu: '14:30' };
const GAP_PHUT = 120, GAP_MUON = 22 * 60, GAP_THEM = 21 * 60;
const hm_ = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/** Thêm bài lúc này thì sao: {st: 'thuong' | 'gap' (kèm han) | 'dong' (hết nhận)} */
export function chotBai_(cfg, shift, min) {
  const dl = toMin_(cfg.tasks[shift].deadline);
  if (min < toMin_(CHOT_BAI[shift])) return { st: 'thuong', chot: CHOT_BAI[shift], han: hm_(dl) };
  if (min >= (shift === 'sang' ? dl : GAP_THEM)) return { st: 'dong', chot: CHOT_BAI[shift] };
  return { st: 'gap', chot: CHOT_BAI[shift], han: hm_(Math.max(dl, Math.min(GAP_MUON, min + GAP_PHUT))) };
}
/** Báo khẩn Bài gấp cho các bạn đi làm hôm nay phải share. L = [{id, title}] vừa thêm */
export async function baoGap_(G, notify, shift, L, han, by) {
  const cfg = await getConfig_(G), t = nowInfo_(), recs = annotate_(cfg, await readDayR_(G, t.date), { sang: [], chieu: [] }, t.date);
  const ns = cfg.staff.filter(n => { const r = recs[n] || {}; return !r.nghi && !r.mo && !mienViec_(r, shift); });
  if (!ns.length || !L.length) return 0;
  await notify(G.env, { kind: shift, urgent: 1, title: 'Bài gấp, share trước ' + han, body: L.map(p => p.title).join('\n') + '\nBạn nào nộp rồi thì chỉ bổ sung ảnh bài này.', url: '/#share=' + shift, admin: false, staff: ns, force: true, sender: by || '@admin', due: han, lap: 'gap:' + L[0].id });
  return ns.length;
}
/** Nộp đủ rồi thì tắt tin khẩn Bài gấp của bạn đó */
async function gapXong_(G, name, shift) {
  try { const t = Date.now(); await G.db.prepare("INSERT INTO nstat(nid,who,seen,done) SELECT id,?1,?2,?2 FROM notifs WHERE urgent=1 AND closed=0 AND kind=?3 AND lap>='gap:' AND lap<'gap;' AND instr(to_staff,'|'||?1||'|')>0 AND at>?4 ON CONFLICT(nid,who) DO UPDATE SET done=COALESCE(nstat.done,excluded.done)").bind(name, t, shift, t - 864e5).run(); } catch (e) { console.warn('gap', e && e.message); }
}
export async function admin1Data_(G) {
  const posts = visiblePosts_(await readPosts_(G));
  let updated = (await G.prop('POSTS_UPDATED')) || '';
  if (!updated) SHIFT_KEYS.forEach(k => posts[k].forEach(p => { if (p.at > updated) updated = p.at; }));
  const cfg = await getConfig_(G), t = nowInfo_(), min = t.min, nop = {};   // nop[id] = số bạn đã nộp ảnh bài đó hôm nay (cảnh báo khi xoá)
  Object.values(await readDay_(G, t.date)).forEach(r => SHIFT_KEYS.forEach(k => r[k] && (r[k].posts || []).forEach(id => { nop[id] = (nop[id] || 0) + 1; })));
  return { posts, nop, updated, nowMin: min, chot: { sang: chotBai_(cfg, 'sang', min), chieu: chotBai_(cfg, 'chieu', min) } };
}
/** o.gap = đồng ý thêm dạng Bài gấp · o.im = không tự báo (bot LINE thêm nhiều bài rồi báo 1 tin) · o.by = ai thêm */
export async function admin1AddPost(G, shift, title, url, o) {
  o = o || {};
  if (SHIFT_KEYS.indexOf(shift) < 0) fail('Ca không hợp lệ.');
  title = String(title || '').trim(); url = String(url || '').trim();
  if (!title) fail('Vui lòng nhập tiêu đề.');
  if (title.length > 200) fail('Tiêu đề quá dài (tối đa 200 ký tự).');
  if (!/^https?:\/\/\S+$/i.test(url)) fail('Link phải bắt đầu bằng http:// hoặc https://');
  const n = nowInfo_(), stamp = n.date + ' ' + n.hm, c = chotBai_(await getConfig_(G), shift, n.min), id = uuid8(), by = String(o.by || (G.sess && G.sess.name) || '');
  if (c.st === 'dong') fail(shift === 'sang' ? 'Đã hết hạn ca sáng, thêm vào ca chiều nhé.' : 'Sau 21:00 không nhận thêm bài.');
  if (c.st === 'gap' && !o.gap) fail('Đã qua giờ chốt ' + c.chot + '. Tải lại màn này rồi bấm Thêm bài gấp.');
  await G.append('Posts', [id, shift, title, url, stamp, '', by, c.st === 'gap' ? c.han : ''], n.date);
  await G.setProp('POSTS_UPDATED', stamp);
  if (c.st === 'gap' && !o.im && G.notify) try { await baoGap_(G, G.notify, shift, [{ id, title }], c.han, by); } catch (e) { console.error('baogap', e); }
  return admin1Data_(G);
}
/** Sửa tiêu đề, link của bài đang có: giữ mã bài, giờ thêm, hạn nên bạn đã nộp không phải nộp lại, không báo khẩn lại. */
export async function admin1EditPost(G, id, title, url) {
  title = String(title || '').trim(); url = String(url || '').trim();
  if (!title) fail('Vui lòng nhập tiêu đề.');
  if (title.length > 200) fail('Tiêu đề quá dài (tối đa 200 ký tự).');
  if (!/^https?:\/\/\S+$/i.test(url)) fail('Link phải bắt đầu bằng http:// hoặc https://');
  if (url.length > 600) fail('Link quá dài.');
  const x = (await G.rows('Posts')).find(r => str(r.c[0]) === String(id) && !str(r.c[5]));
  if (!x) fail('Bài này không còn. Tải lại màn này nhé.');
  const c = x.c.slice(), n = nowInfo_(); c[2] = title; c[3] = url;
  await G.update(x.id, c);
  await G.setProp('POSTS_UPDATED', n.date + ' ' + n.hm);
  return admin1Data_(G);
}
export async function admin1DeletePost(G, id) {
  for (const x of await G.rows('Posts')) if (str(x.c[0]) === String(id)) await G.del(x.id);
  await G.db.prepare('UPDATE notifs SET closed=1 WHERE urgent=1 AND closed=0 AND lap=?').bind('gap:' + id).run();
  const n = nowInfo_();
  await G.setProp('POSTS_UPDATED', n.date + ' ' + n.hm);
  return admin1Data_(G);
}
