/**
 * Tự động (thay cronCheck của GAS 58250): Cloudflare gọi mỗi 5 phút.
 *  - Báo trễ sau hạn chót mỗi ca share, Tổng kết Vệ sinh, Tổng kết Truyền thông cuối ngày, Lời nhắc việc (ADMIN 2 cài).
 *  - 23h ẩn bài share.
 * Gửi: thông báo đẩy của app (ADMIN nhận bản đầy đủ, ai bị nhắc tên thì chính người đó nhận),
 *      + LINE / Telegram khi bật công tắc APP_EXT (mặc định TẮT, tránh trùng với GAS cũ trong lúc chuyển).
 * Mẫu tin, giờ hạn, lời nhắc đọc từ cấu hình đã chép từ GAS (TPL, TASKS, REM_IDS/REM_*, TAG_FMT, PUSH_SW).
 */
import { TASK_KEYS, SHIFT_KEYS, APP_TITLE, nowInfo_, toMin_, dateLabel_, isoDow_ } from './core.js';
import { getConfig_, readDay_, readPosts_, visiblePosts_, annotate_, computeAlerts_, hidePosts_, monthLate_ } from './staff.js';

const MARK_ = '\u200b';
export const nm_ = name => '\u0001' + name + '\u0002';
export const plainTags_ = (s, at) => String(s == null ? '' : s).replace(/\u0001([^\u0001\u0002]*)\u0002/g, (m, n) => (at ? '@' : '') + n);
const tagged_ = s => { const out = []; String(s).replace(/\u0001([^\u0001\u0002]*)\u0002/g, (m, n) => { if (out.indexOf(n) < 0) out.push(n); return m; }); return out; };

const VS_TPL_LINES_ = '\n\n🗺 Khu chưa vệ sinh:{khu_chua_vs}\n🚫 Khu bỏ trống: {khu_trong}';
const TPL_DEF = {
  share_deadline: '⏰ Hết hạn {viec} ({han})\n❗ Trễ: {ds_tre}\n✅ Tất cả đã hoàn thành đúng hạn.{neu_dung_han}\n😴 Nghỉ: {ds_nghi}',
  share_summary: '📋 TỔNG KẾT TRUYỀN THÔNG – {ngay}\n{cua_hang}\n😴 Nghỉ: {ds_nghi}\n\n📣 Share ca sáng (hạn {han_sang}): {sang_xong}\n   ❗ {sang_tre}\n   ✅ Đúng hạn hết{sang_dung_han}\n📣 Share ca chiều (hạn {han_chieu}): {chieu_xong}\n   ❗ {chieu_tre}\n   ✅ Đúng hạn hết{chieu_dung_han}\n🎵 TikTok (hạn {han_tiktok}): {tiktok_xong}\n   ❗ {tiktok_tre}\n   ✅ Đúng hạn hết{tiktok_dung_han}\n\n📊 Trễ tháng {thang}: {tre_thang}',
  clean_summary: '📋 TỔNG KẾT VỆ SINH – {ngay}\n{cua_hang}\n😴 Nghỉ: {ds_nghi}\n\n🧹 Vệ sinh (hạn {han}): {xong}\n   ❌ Không vệ sinh: {ds_khong_vs}\n   ⚠️ Vệ sinh trễ: {ds_vs_tre}\n   ✅ Tất cả đã vệ sinh đúng hạn.{neu_dung_han}' + VS_TPL_LINES_
};
const TAG_FMT_DEF = { mode: 'all', person: '{tag} ({ghi_chu})', sep: ', ' };
const PUSH_KINDS = ['sang', 'chieu', 'vesinh', 'summary', 'rem', 'tb', 'tt'];

/** Thay {biến}; dòng có biến đang trống thì ẩn cả dòng (giống GAS). */
export function renderTpl_(text, vars) {
  const lines = String(text).replace(/\r/g, '').split('\n').filter(line => {
    const names = line.match(/\{([a-z_]+)\}/g) || [];
    return names.every(n => { const k = n.slice(1, -1); return !(k in vars) || (vars[k] !== '' && vars[k] != null); });
  }).map(line => line.replace(/\{([a-z_]+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)));
  return lines.join('\n').split(MARK_).join('').replace(/\n{3,}/g, '\n\n').trim();
}

async function templates_(G) {
  const saved = (await G.jsonProp('TPL', {})) || {};
  const out = {};
  Object.keys(TPL_DEF).forEach(k => { out[k] = saved[k] || TPL_DEF[k]; });
  if (out.clean_summary.indexOf('{khu_') < 0) out.clean_summary += VS_TPL_LINES_;
  return out;
}
export async function reminders_(G) {
  const ids = (await G.jsonProp('REM_IDS', [])) || [];
  const out = [];
  for (const id of ids) { const r = await G.jsonProp('REM_' + id, null); if (r) out.push(r); }
  return out;
}
async function fmtPeople_(G, names) {
  const F = Object.assign({}, TAG_FMT_DEF, (await G.jsonProp('TAG_FMT', {})) || {});
  const sep = String(F.sep == null ? ', ' : F.sep).replace(/\\n/g, '\n');
  return (names || []).map(n => {
    const doTag = F.mode === 'all' || (F.mode === 'miss' && n.note === 'chưa nộp');
    return renderTpl_(F.person || TAG_FMT_DEF.person, { tag: doTag ? nm_(n.name) : n.name, ten: n.name, ghi_chu: n.note || '' });
  }).join(sep);
}

const lateOf_ = (alerts, key) => { const l = alerts.late.filter(x => x.key === key)[0]; return l ? l.names : []; };
const STK_FREE_ = ['vesinh', 'tiktok'];
const workingOf_ = (cfg, recs) => cfg.staff.filter(n => !(recs[n] && recs[n].nghi));
const isDone_ = x => !!x && !(x.missing && x.missing.length);
function doneOf_(cfg, recs, key) {
  const w = workingOf_(cfg, recs).filter(n => !(STK_FREE_.indexOf(key) >= 0 && recs[n] && recs[n].stk));
  return w.filter(n => recs[n] && isDone_(recs[n][key])).length + '/' + w.length;
}
const baseVars_ = (alerts, date) => ({ ngay: dateLabel_(date), cua_hang: APP_TITLE, ds_nghi: alerts.off.join(', '), thang: String(Number(date.slice(5, 7))) });

async function shareVars_(G, cfg, alerts, k) {
  const names = lateOf_(alerts, k);
  return {
    viec: cfg.tasks[k].label, han: cfg.tasks[k].deadline, ds_tre: await fmtPeople_(G, names),
    ds_chua_nop: names.filter(n => n.note === 'chưa nộp').map(n => nm_(n.name)).join(', '),
    ds_nop_tre: names.filter(n => n.note !== 'chưa nộp').map(n => nm_(n.name) + ' (' + n.note.replace('nộp ', '') + ')').join(', '),
    neu_co_tre: names.length ? MARK_ : '', neu_dung_han: names.length ? '' : MARK_
  };
}
async function shareSummaryVars_(G, cfg, recs, alerts, now, posts) {
  const s = lateOf_(alerts, 'sang'), c = lateOf_(alerts, 'chieu'), t = lateOf_(alerts, 'tiktok');
  const month = await monthLate_(G, cfg, now.date, now, posts, ['sang', 'chieu', 'tiktok']);
  return {
    han_tiktok: cfg.tasks.tiktok.deadline, tiktok_xong: doneOf_(cfg, recs, 'tiktok'), tiktok_tre: await fmtPeople_(G, t), tiktok_dung_han: t.length ? '' : MARK_,
    han_sang: cfg.tasks.sang.deadline, sang_xong: doneOf_(cfg, recs, 'sang'), sang_tre: await fmtPeople_(G, s), sang_dung_han: s.length ? '' : MARK_,
    han_chieu: cfg.tasks.chieu.deadline, chieu_xong: doneOf_(cfg, recs, 'chieu'), chieu_tre: await fmtPeople_(G, c), chieu_dung_han: c.length ? '' : MARK_,
    tre_thang: month.map(x => x.name + ' ' + x.count).join(' · ')
  };
}
async function cleanVars_(G, cfg, recs, alerts, now, posts) {
  const names = lateOf_(alerts, 'vesinh');
  const month = await monthLate_(G, cfg, now.date, now, posts, ['vesinh']);
  return {
    han: cfg.tasks.vesinh.deadline, xong: doneOf_(cfg, recs, 'vesinh'),
    ds_khong_vs: names.filter(n => n.note === 'chưa nộp').map(n => nm_(n.name)).join(', '),
    ds_vs_tre: names.filter(n => n.note !== 'chưa nộp').map(n => nm_(n.name) + ' (' + n.note + ')').join(', '),
    neu_co_tre: names.length ? MARK_ : '', neu_dung_han: names.length ? '' : MARK_,
    tre_thang_vs: month.map(x => x.name + ' ' + x.count).join(' · '),
    khu_chua_vs: '', khu_trong: ''   // Sơ đồ vệ sinh: chuyển ở giai đoạn sau
  };
}
function reminderVars_(cfg, recs, alerts, posts, now) {
  const w = workingOf_(cfg, recs);
  const notDone = k => w.filter(n => !(recs[n] && recs[n][k]) && !(STK_FREE_.indexOf(k) >= 0 && recs[n] && recs[n].stk)).map(nm_).join(', ');
  const needSup = k => w.filter(n => recs[n] && recs[n][k] && recs[n][k].missing && recs[n][k].missing.length).map(nm_).join(', ');
  const vp = visiblePosts_(posts);
  return Object.assign(baseVars_(alerts, now.date), {
    gio: now.hm,
    chua_nop_sang: notDone('sang'), can_bo_sung_sang: needSup('sang'), so_bai_sang: String(vp.sang.length), han_sang: cfg.tasks.sang.deadline,
    chua_nop_chieu: notDone('chieu'), can_bo_sung_chieu: needSup('chieu'), so_bai_chieu: String(vp.chieu.length), han_chieu: cfg.tasks.chieu.deadline,
    chua_vs: notDone('vesinh'), han_vs: cfg.tasks.vesinh.deadline, chua_tiktok: notDone('tiktok'), han_tiktok: cfg.tasks.tiktok.deadline,
    khu_chua_vs: '', khu_trong: ''
  });
}

/* ================== GỬI ================== */
export async function tgSend_(G, text) {
  const token = await G.prop('TG_TOKEN'), chat = await G.prop('TG_CHAT');
  if (!token || !chat) return 'Telegram: chưa nhập token / chat ID';
  const r = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: plainTags_(text).slice(0, 4000), disable_web_page_preview: true })
  });
  const j = await r.json().catch(() => ({}));
  return j.ok ? '' : 'Telegram báo lỗi: ' + (j.description || r.status);
}
export async function lineSend_(G, room, text) {
  const token = await G.prop('LINE_TOKEN');
  const a = (await G.prop('LINE_TO_A')) || (await G.prop('LINE_TO')) || '', b = (await G.prop('LINE_TO_B')) || '';
  if (!token || !(a || b)) return 'LINE: chưa nhập token / chưa chọn room';
  const rooms = room === 'AB' ? ['A', 'B'] : [room];
  const done = {}, errs = [];
  for (const rm of rooms) {
    const to = rm === 'B' ? (b || a) : (a || b);
    if (!to || done[to]) continue;
    done[to] = 1;
    // Tag @ thật trên LINE sẽ làm cùng bot LINE; tạm thời ghi "@Tên"
    const r = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ to, messages: [{ type: 'text', text: plainTags_(text, true).slice(0, 4900) }] })
    });
    if (!r.ok) errs.push('LINE báo lỗi ' + r.status + ': ' + (await r.text()).slice(0, 150));
  }
  return errs.join(' · ');
}

/**
 * 1 tin: đẩy về app (ADMIN + chính những người bị nhắc tên), và LINE/Telegram nếu đã bật.
 * test = true: chỉ ADMIN nhận, có chữ [THỬ], không gửi LINE/Telegram.
 */
async function deliver_(G, notify, kind, room, text, test) {
  if (!text) return;
  const plain = plainTags_(text);
  const lines = plain.split('\n');
  const title = (test ? '[THỬ] ' : '') + lines[0].slice(0, 120);
  const body = lines.slice(1).join('\n').trim() || lines[0];
  const cfg = await getConfig_(G);
  const names = test ? [] : tagged_(text).filter(n => cfg.staff.indexOf(n) >= 0);
  await notify(G.env, { kind, title, body, url: '/', admin: true, staff: names });
  if (test || (await G.prop('APP_EXT')) !== '1') return;
  const sw = ((await G.jsonProp('PUSH_SW', {})) || {})[kind] || {};
  const now = nowInfo_(), stamp = now.date + ' ' + now.hm, errs = [];
  if (sw.tg !== false) { const e = await tgSend_(G, text).catch(e => 'Telegram: ' + e.message); if (e && !/chưa nhập/.test(e)) errs.push(e); }
  if (sw.line !== false) { const e = await lineSend_(G, room, text).catch(e => 'LINE: ' + e.message); if (e && !/chưa nhập/.test(e)) errs.push(e); }
  if (errs.length) await G.setProp('APP_EXT_ERR', stamp + ' · ' + errs.join(' · '));
  else await G.setProp('APP_EXT_OK', stamp + ' · ' + kind);
}

/**
 * Chạy 1 lượt. opt.test: gửi thử ngay bản tin của mọi mốc đã qua trong hôm nay (chỉ ADMIN, không đánh dấu đã gửi).
 * Trả về danh sách tin đã gửi.
 */
export async function runAuto(G, notify, opt = {}) {
  const now = nowInfo_();
  const test = !!opt.test;
  if (!test) {
    await G.setProp('APP_CRON_LAST', now.date + ' ' + now.hm);
    try { await hidePosts_(G, now); } catch (e) { console.warn('Ẩn bài', e); }
    if ((await G.prop('APP_AUTO')) === '0') return [];
  }
  const cfg = await getConfig_(G);
  let sent = (await G.jsonProp('APP_SENT', {})) || {};
  if (sent.date !== now.date) sent = { date: now.date, keys: [] };
  const posts = await readPosts_(G);
  const recs = annotate_(cfg, await readDay_(G, now.date), posts, now.date);
  const alerts = computeAlerts_(cfg, recs, now.min);
  const tpl = await templates_(G);
  const base = baseVars_(alerts, now.date);
  const due = key => now.min >= toMin_(cfg.tasks[key].deadline);
  const skip = key => !test && sent.keys.indexOf(key) >= 0;
  const out = [];
  const send = async (key, kind, room, text) => {
    await deliver_(G, notify, kind, room, text, test);
    out.push({ key, text: plainTags_(text, true) });
    if (!test) sent.keys.push(key);
  };

  for (const k of SHIFT_KEYS) {
    if (!due(k) || skip(k)) continue;
    await send(k, k, 'A', renderTpl_(tpl.share_deadline, Object.assign({}, base, await shareVars_(G, cfg, alerts, k))));
  }
  if (due('vesinh') && !skip('vesinh')) {
    await send('vesinh', 'vesinh', 'B', renderTpl_(tpl.clean_summary, Object.assign({}, base, await cleanVars_(G, cfg, recs, alerts, now, posts))));
  }
  const lastDl = Math.max.apply(null, TASK_KEYS.map(k => toMin_(cfg.tasks[k].deadline)));
  if (now.min >= lastDl && !skip('summary')) {
    await send('summary', 'summary', 'A', renderTpl_(tpl.share_summary, Object.assign({}, base, await shareSummaryVars_(G, cfg, recs, alerts, now, posts))));
  }
  const dow = isoDow_(now.date);
  let remVars = null;
  for (const r of await reminders_(G)) {
    if (!r.on || (r.days || []).indexOf(dow) < 0) continue;
    const tm = toMin_(r.time);
    if (now.min < tm || (!test && now.min - tm > 60)) continue;   // chỉ gửi trong 60 phút sau giờ nhắc
    const key = 'rem:' + r.id;
    if (skip(key)) continue;
    remVars = remVars || reminderVars_(cfg, recs, alerts, posts, now);
    const txt = renderTpl_(r.text, Object.assign({}, remVars, { gio: r.time }));
    if (txt) await send(key, 'rem', r.room || 'A', txt);
    else if (!test) sent.keys.push(key);
  }
  if (!test && out.length) await G.setProp('APP_SENT', JSON.stringify(sent));
  return out;
}

/** Trạng thái + cấu hình cho trang Cài đặt (ADMIN 2) */
export async function autoInfo(G) {
  const now = nowInfo_();
  const cfg = await getConfig_(G);
  const sent = (await G.jsonProp('APP_SENT', {})) || {};
  const tg = await G.prop('TG_TOKEN'), ln = await G.prop('LINE_TOKEN');
  const rems = (await reminders_(G)).map(r => ({ time: r.time, days: r.days, on: r.on, room: r.room, text: plainTags_(r.text).slice(0, 80) }));
  return {
    on: (await G.prop('APP_AUTO')) !== '0', ext: (await G.prop('APP_EXT')) === '1',
    lastRun: (await G.prop('APP_CRON_LAST')) || '', sentToday: sent.date === now.date ? sent.keys : [],
    times: TASK_KEYS.map(k => ({ label: cfg.tasks[k].label, deadline: cfg.tasks[k].deadline })), reminders: rems,
    tg: { hasToken: !!tg, hint: tg ? '…' + tg.slice(-4) : '', chat: (await G.prop('TG_CHAT')) || '' },
    line: { hasToken: !!ln, hint: ln ? '…' + ln.slice(-4) : '', toA: !!(await G.prop('LINE_TO_A')), toB: !!(await G.prop('LINE_TO_B')) },
    extOk: (await G.prop('APP_EXT_OK')) || '', extErr: (await G.prop('APP_EXT_ERR')) || ''
  };
}
export async function autoSave(G, b) {
  if ('on' in b) await G.setProp('APP_AUTO', b.on ? '1' : '0');
  if ('ext' in b) {
    if (b.ext && !(await G.prop('TG_TOKEN')) && !(await G.prop('LINE_TOKEN'))) throw new Error('Nhập token LINE hoặc Telegram trước khi bật.');
    await G.setProp('APP_EXT', b.ext ? '1' : '0');
  }
  const tok = (k, v) => v === '-' ? G.delProp(k) : (v && String(v).trim() ? G.setProp(k, String(v).trim()) : null);
  if (b.tgToken) await tok('TG_TOKEN', b.tgToken);
  if (b.lineToken) await tok('LINE_TOKEN', b.lineToken);
  if (typeof b.tgChat === 'string' && b.tgChat.trim()) await G.setProp('TG_CHAT', b.tgChat.trim().slice(0, 40));
  await G.delProp('APP_EXT_ERR');
  return autoInfo(G);
}
