/**
 * Tự động (thay cronCheck của GAS 58250): Cloudflare gọi mỗi 5 phút.
 *  - Báo trễ sau hạn chót mỗi ca share, Tổng kết Vệ sinh, Tổng kết Truyền thông cuối ngày, Lời nhắc việc (ADMIN 2 cài).
 *  - 23h ẩn bài share.
 * Gửi: thông báo đẩy của app (ADMIN nhận bản đầy đủ, ai bị nhắc tên thì chính người đó nhận),
 *      + LINE / Telegram khi bật công tắc APP_EXT (mặc định TẮT, tránh trùng với GAS cũ trong lúc chuyển).
 * Mẫu tin, giờ hạn, lời nhắc đọc từ cấu hình đã chép từ GAS (TPL, TASKS, REM_IDS/REM_*, TAG_FMT, PUSH_SW).
 */
import { lapDa } from '../lap.js';
import { TASK_KEYS, mienViec_, SHIFT_KEYS, APP_TITLE, nowInfo_, toMin_, dateLabel_, isoDow_ } from './core.js';
import { getConfig_, readDayR_, readPosts_, visiblePosts_, annotate_, computeAlerts_, hidePosts_, monthLate_, chuaMo_ } from './staff.js';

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
const workingOf_ = (cfg, recs) => cfg.staff.filter(n => !(recs[n] && recs[n].nghi));
const isDone_ = x => !!x && !(x.missing && x.missing.length);
function doneOf_(cfg, recs, key) {
  const w = workingOf_(cfg, recs).filter(n => !mienViec_(recs[n], key));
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
  const notDone = k => w.filter(n => !(recs[n] && recs[n][k]) && !mienViec_(recs[n], k)).map(nm_).join(', ');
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

/** Tin riêng cho từng người (chỉ việc của chính họ). mode 'late' = đã qua hạn, 'todo' = lời nhắc việc chưa làm. */
const TEN_ = { sang: 'Share sáng', chieu: 'Share chiều', vesinh: 'Vệ sinh', tiktok: 'TikTok' };
function personal_(cfg, recs, alerts, keys, mode, da, date) {   // da = 'tên|khoá' đã bấm Hoàn tất (lap.js): bỏ dòng của việc đó
  const out = {};
  const add = (n, line, k, h) => { const l = 'cv:' + k + ':' + date; if (da && da.has(n + '|' + l)) return; (out[n] = out[n] || []).push(line); (out[n].lap = out[n].lap || []).push(l); (out[n].v = out[n].v || []).push({ t: TEN_[k], h: h || cfg.tasks[k].deadline }); };
  if (mode === 'late') {
    alerts.late.filter(l => keys.indexOf(l.key) >= 0).forEach(l => l.names.forEach(x => isDone_((recs[x.name] || {})[l.key]) || add(x.name,   // đã bổ sung đủ thì thôi, không báo lại lỗi cũ
     
      '❗ ' + l.label + ': ' + (x.note === 'chưa nộp' ? 'bạn chưa nộp' : x.note) + ' (hạn ' + l.deadline + ')', l.key)));
  } else {
    workingOf_(cfg, recs).forEach(n => keys.forEach(k => {
      const r = recs[n] || {}, x = r[k], t = cfg.tasks[k];
      if (mienViec_(r, k)) return;
      if (!x) add(n, '⏳ ' + t.label + ': bạn chưa làm (hạn ' + t.deadline + ')', k);
      else if (x.missing && x.missing.length) add(n, '⏳ ' + t.label + ': cần bổ sung ' + x.missing.length + ' bài (hạn ' + (x.mh || t.deadline) + ')', k, x.mh);
    }));
  }
  return out;
}
const REM_KEYS_ = { sang: /chua_nop_sang|can_bo_sung_sang/, chieu: /chua_nop_chieu|can_bo_sung_chieu/, vesinh: /chua_vs/, tiktok: /chua_tiktok/ };
async function leadNgay_(G) { try { const r = await G.db.prepare("SELECT v FROM kv WHERE k='pc_lead'").first(), p = r && JSON.parse(r.v); return p && p.date === nowInfo_().date ? p.names : []; } catch (e) { return []; } }
async function leaders_(G) {
  // Trưởng ca (cấp 2) + Leader theo phân công hôm nay (kv pc_lead do phancong.js ghi, cron làm mới trước)
  const tc = ((await G.db.prepare('SELECT name FROM acct WHERE role>=2').all()).results || []).map(x => x.name);
  let pl = null; try { const r = await G.db.prepare("SELECT v FROM kv WHERE k='pc_lead'").first(); pl = r && JSON.parse(r.v); } catch (e) {}
  return [...new Set(tc.concat(pl && pl.date === nowInfo_().date ? pl.names : []))];
}

/**
 * 1 tin: bản đầy đủ (có tên mọi người) chỉ đến ADMIN + Leader; mỗi NV bị nhắc tên nhận tin riêng về việc của chính mình
 * (per = { tên: [dòng...] }), và LINE/Telegram nếu đã bật.
 * test = true: chỉ ADMIN nhận, có chữ [THỬ], không gửi LINE/Telegram.
 */
async function deliver_(G, notify, kind, room, text, test, per, im, k) {   // im: bản đầy đủ chỉ nằm trong app (22:05 đã có báo cáo cuối ngày) · k: loại gom tin riêng ('tre' | 'han')
  if (!text) return;
  const plain = plainTags_(text);
  const lines = plain.split('\n');
  const title = (test ? '[THỬ] ' : '') + lines[0].slice(0, 120);
  const body = lines.slice(1).join('\n').trim() || lines[0];
  const cfg = await getConfig_(G);
  const lead = test ? [] : (await leaders_(G)).filter(n => cfg.staff.indexOf(n) >= 0);
  if (test || im) await notify(G.env, { kind, title, body, url: '/', admin: true, staff: lead, im: test ? 0 : 1 });
  else {   // báo trễ giữa ngày: Leader ngày đi nhắc nên phải reo; quản lý xem trong app
    const ld = await leadNgay_(G), a = lead.filter(n => ld.indexOf(n) >= 0), c = lead.filter(n => ld.indexOf(n) < 0);
    await notify(G.env, { kind, title, body, url: '/', admin: true, staff: c, im: 1 });
    if (a.length) await notify(G.env, { kind, title, body, url: '/', admin: false, staff: a });
  }
  if (!test) {
    const names = tagged_(text).filter(n => cfg.staff.indexOf(n) >= 0 && (per || lead.indexOf(n) < 0));   // Leader cũng nhận tin về việc của chính mình
    const head = lines[0].replace(/^[^\p{L}\d]+/u, '').slice(0, 80);
    for (const n of names) {
      const my = per && per[n];
      if (per && !(my && my.length)) continue;
      const v = my && my.v || [];
      if (v.length) { for (let i = 0; i < v.length; i++) await notify(G.env, { kind, admin: false, staff: [n], url: '/#tb', lap: my.lap[i], gom: { k: k || 'tre', t: v[i].t, h: v[i].h }, title: (k === 'han' ? 'Chưa xong: ' : 'Quá hạn: ') + v[i].t, body: 'Hạn ' + v[i].h + '. Nộp ngay trong app.' }); continue; }
      await notify(G.env, { kind, admin: false, staff: [n], url: '/', lap: my && my.lap,
        title: head || 'Việc của bạn',
        body: my && my.length ? my.join('\n') : 'Bạn có tên trong tin "' + head + '". Mở app xem việc của bạn.' });
    }
  }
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
    if ((await G.prop('APP_AUTO')) === '0' || chuaMo_(now.date)) return [];
  }
  const cfg = await getConfig_(G);
  let sent = (await G.jsonProp('APP_SENT', {})) || {};
  if (sent.date !== now.date) sent = { date: now.date, keys: [] };
  const posts = await readPosts_(G);
  const recs = annotate_(cfg, await readDayR_(G, now.date), posts, now.date);
  const alerts = computeAlerts_(cfg, recs, now.min);
  const tpl = await templates_(G);
  const base = baseVars_(alerts, now.date);
  const da = test ? null : await lapDa(G.db, TASK_KEYS.map(k => 'cv:' + k + ':' + now.date));
  const due = key => now.min >= toMin_(cfg.tasks[key].deadline);
  const skip = key => !test && sent.keys.indexOf(key) >= 0;
  const out = [];
  const send = async (key, kind, room, text, per, im, k) => {
    await deliver_(G, notify, kind, room, text, test, per, im, k);
    out.push({ key, text: plainTags_(text, true) });
    if (!test) sent.keys.push(key);
  };

  for (const k of SHIFT_KEYS) {
    if (!due(k) || skip(k)) continue;
    await send(k, k, 'A', renderTpl_(tpl.share_deadline, Object.assign({}, base, await shareVars_(G, cfg, alerts, k))), personal_(cfg, recs, alerts, [k], 'late', da, now.date));
  }
  if (due('vesinh') && !skip('vesinh')) {
    await send('vesinh', 'vesinh', 'B', renderTpl_(tpl.clean_summary, Object.assign({}, base, await cleanVars_(G, cfg, recs, alerts, now, posts))), personal_(cfg, recs, alerts, ['vesinh'], 'late', da, now.date), 1);
  }
  const lastDl = Math.max.apply(null, TASK_KEYS.map(k => toMin_(cfg.tasks[k].deadline)));
  if (now.min >= lastDl && !skip('summary')) {
    await send('summary', 'summary', 'A', renderTpl_(tpl.share_summary, Object.assign({}, base, await shareSummaryVars_(G, cfg, recs, alerts, now, posts))), personal_(cfg, recs, alerts, ['tiktok'], 'late', da, now.date), 1);   // share sáng, chiều đã báo lúc hết hạn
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
    const rk = TASK_KEYS.filter(k => REM_KEYS_[k].test(r.text));
    if (txt) await send(key, 'rem', r.room || 'A', txt, rk.length ? personal_(cfg, recs, alerts, rk, 'todo', da, now.date) : null, 0, 'han');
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
