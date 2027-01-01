// Bản 3.0: Thông báo (Đã xem / Hoàn tất, khẩn, hẹn giờ, mẫu tin, gửi theo ca), Giao việc, Góp ý, Ca làm việc, chuỗi ngày.
import { lapGhi } from './lap.js';
import { gomInbox } from './gomtin.js';
import { demTin, HAN, MOC } from './demtin.js';
import { Ctx, nowInfo_, addDays_, noAccent, TASK_KEYS, mienViec_ } from './gas/core.js';
import { getConfig_, chuaMo_ } from './gas/staff.js';
import { tgSend_, lineSend_ } from './gas/auto.js';
import * as google from './google.js';
import { rosterDay, rosterRange, pickGroup, lopCa } from './roster.js';

const DAY = 864e5;
const CATS = { cv: 'Công việc', hh: 'Hàng hóa / trưng bày', kh: 'Khách hàng', app: 'App / khác' };
const URGENT_EVERY = 15 * 60000;

export function v3Routes(H) {
  const { session, body, kvGet, kvSet, notify, pushTo, staffNames, whoOf, visibleSql, fail, clip } = H;
  const now = () => Date.now();
  const G0 = env => new Ctx(env);

  /** Người nhận (tên NV) của 1 tin */
  /** Tin chỉ để đọc: đọc là đủ, không có nút Hoàn tất */
  const chiDoc = n => !n.xn && !n.due && !n.need_img && !n.urgent;
  async function recipients(env, n) {
    if (n.to_staff === '*') return staffNames(env);
    return String(n.to_staff || '').split('|').filter(Boolean);
  }
  /** Ảnh data URL → Google Drive (công khai để xem) → id */
  async function saveImg(env, data, prefix) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(data || ''));
    if (!m) return '';
    const bin = atob(m[2]);
    if (bin.length > 6 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const G = G0(env), d = nowInfo_();
    return google.upload(G, await google.dayFolder(G, d.date), prefix + '_' + d.stamp + '.jpg', m[1], bytes, true);
  }
  async function devicesOf(env, names, admin) {
    const conds = [], args = [];
    if (admin) conds.push("s.role='admin'");
    if (names && names.length) { conds.push("(s.role='staff' AND s.name IN (" + names.map(() => '?').join(',') + '))'); args.push(...names); }
    if (!conds.length) return [];
    return (await env.DB.prepare('SELECT d.*, s.role, s.name, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE ' + conds.join(' OR ')).bind(...args).all()).results || [];
  }
  /** Số ✓ / 👁 của tin. Nhớ trong máy chủ để đỡ đọc D1: tin trong 2 ngày nhớ 1 phút, tin cũ hơn nhớ 10 phút */
  const statNho = new Map();
  async function stats(env, L) {
    const t = now(), o = {}, thieu = [];
    L.forEach(x => { const c = statNho.get(x.id); if (c && t - c.t < (t - x.at < 2 * DAY ? 6e4 : 6e5)) o[x.id] = c.v; else thieu.push(x.id); });
    if (!thieu.length) return o;
    const r = (await env.DB.prepare('SELECT nid, SUM(seen IS NOT NULL) AS s, SUM(done IS NOT NULL) AS d FROM nstat WHERE who<>\'@admin\' AND nid IN (SELECT value FROM json_each(?)) GROUP BY nid')
      .bind(JSON.stringify(thieu)).all()).results || [];
    if (statNho.size > 3000) statNho.clear();
    thieu.forEach(id => { o[id] = { seen: 0, done: 0 }; }); r.forEach(x => { o[x.nid] = { seen: x.s, done: x.d }; }); thieu.forEach(id => statNho.set(id, { t, v: o[id] }));
    return o;
  }
  /** Nhóm người nhận: all · now (đang trong ca lúc gửi) · sang/toi · ca1..ca6 (theo ca hôm nay) · nv · pg */
  const GROUPS = ['all', 'now', 'sang', 'toi', 'ca1', 'ca2', 'ca3', 'ca4', 'ca5', 'ca6', 'nv', 'pg', 'lam'];
  /** Nhóm nhận theo lịch ngày d (trống hoặc sai = hôm nay); 'now' luôn tính theo hôm nay */
  const dOk = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : '';
  async function groupNames(env, g, d) {
    const t = nowInfo_(), cfg = await getConfig_(G0(env));
    const pg = new Set(Object.keys((await kvGet(env, 'pg_cfg')) || {}));
    return pickGroup(g, await rosterDay(env, g !== 'now' && dOk(d) || t.date), cfg.staff, pg, t.min);
  }
  /** Gửi 1 tin theo yêu cầu soạn (dùng cả khi hẹn giờ tới) */
  async function sendNow(env, p) {
    let to = p.to === 'chieu' ? 'toi' : p.to;
    if (typeof to === 'string' && GROUPS.includes(to) && to !== 'all') to = await groupNames(env, to, p.day);
    const staff = to === 'admin' ? false : to === 'all' || to === true ? true : Array.isArray(to) ? to : true;
    const r = await notify(env, {
      kind: p.kind || 'msg', title: p.title || (p.urgent ? 'Tin khẩn' : 'Thông báo'), body: p.body, staff, admin: true, force: true,
      urgent: p.urgent ? 1 : 0, img: p.img || '', sender: p.sender || '@admin', due: p.due || '', need_img: p.need_img ? 1 : 0, xn: p.xn && !p.urgent && !p.due ? 1 : 0
    });
    if (p.urgent) {
      const G = G0(env);
      if ((await G.prop('APP_EXT')) === '1') {
        const text = '🚨 KHẨN: ' + (p.title || '') + (p.body ? '\n' + p.body : '');
        await tgSend_(G, text).catch(() => '');
        await lineSend_(G, 'AB', text).catch(() => '');
      }
      await kvSet(env, 'urg:' + r.id, now());
    }
    return r;
  }

  /* ---------- Ca làm việc: đọc (chỉ đọc) "58250 - QL LLV" › Trang tính1 ---------- */
  const fold = s => noAccent(String(s || '')).replace(/\s+/g, ' ').trim();
  /** Lịch tuần T2→CN: NV từ lịch MWG (nút Tampermonkey; chưa có thì Sheet LLV) + PG từ app */
  async function llvData(env, fresh, week) {
    if (H.weekView) return H.weekView(env, week, () => llvSheet(env, fresh));
    return llvSheet(env, fresh);
  }
  async function llvSheet(env, fresh) {
    const c = await kvGet(env, 'llv_cache');
    if (!fresh && c && c.at > now() - 10 * 60000) return c.v;
    const G = G0(env);
    let id = await kvGet(env, 'llv_id');
    if (!id) {
      const q = "name='58250 - QL LLV' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
      const r = await (await google.gfetch(G, 'https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q))).json();
      id = r.files && r.files[0] && r.files[0].id;
      if (!id) fail(404, 'Không tìm thấy file "58250 - QL LLV" trong Drive.');
      await kvSet(env, 'llv_id', id);
    }
    const vals = await google.sheetValues(G, id, 'Trang tính1!A1:AT120');
    const head = vals[0] || [];
    const days = [];
    for (let i = 0; i < 7; i++) days.push(String(head[4 + i * 6] || '').trim());
    const staff = await staffNames(env);
    const fs = staff.map(n => [n, fold(n)]);
    const match = full => {
      const f = fold(full), last = f.split(' ').pop();
      const hit = fs.find(x => x[1] === f) || fs.find(x => x[1] === last) || fs.find(x => f.endsWith(' ' + x[1]));
      return hit ? hit[0] : '';
    };
    const num = v => Number(String(v || '').replace(',', '.')) || 0;
    const rows = [];
    vals.slice(2).forEach(r => {
      const full = String(r[2] || '').trim();
      if (!full) return;
      const d = [];
      for (let i = 0; i < 7; i++) {
        const cs = r.slice(4 + i * 6, 10 + i * 6).map(num);
        const h = cs.reduce((s, x) => s + x, 0);
        d.push({ c: lopCa(cs.map((x, j) => x ? j + 1 : 0).filter(Boolean)), h: Math.round(h * 10) / 10, ca: cs.map(x => x ? 1 : 0).join('') });
      }
      rows.push({ full, name: match(full), dept: String(r[0] || ''), total: String(r[3] || ''), d });
    });
    // hôm nay là cột nào: tiêu đề "T2 (14/12)"
    const t = nowInfo_(), dm = t.date.slice(8, 10) + '/' + t.date.slice(5, 7);
    const ti = days.findIndex(x => x.indexOf(dm) >= 0);
    const today = { sang: [], chieu: [], off: [], idx: ti };
    if (ti >= 0) rows.forEach(r => {
      if (!r.name) return;
      const x = r.d[ti];
      if (x.c === 'OFF') today.off.push(r.name);
      if (/SANG|DUP|GAY/.test(x.c)) today.sang.push(r.name);
      if (/TOI|DUP|GAY/.test(x.c)) today.chieu.push(r.name);
    });
    const v = { days, rows, today, at: now() };
    await kvSet(env, 'llv_cache', { at: now(), v });
    return v;
  }

  /* ---------- Chuỗi ngày hoàn tất đủ việc (🔥) ---------- */
  async function streaks(env) {
    const c = await kvGet(env, 'streak_cache');
    const t = nowInfo_();
    if (c && c.date === t.date && c.at > now() - 30 * 60000) return c.v;
    const G = G0(env), cfg = await getConfig_(G);
    const from = addDays_(t.date, -40);
    const rows = (await env.DB.prepare("SELECT d, c FROM rows WHERE sheet='Log' AND d>=? AND d<?").bind(from, t.date).all()).results || [];
    const by = {};   // name → date → Set(task)
    rows.forEach(x => {
      let c; try { c = JSON.parse(x.c); } catch { return; }
      const n = String(c[1] || ''), k = String(c[2] || '');
      ((by[n] = by[n] || {})[x.d] = by[n][x.d] || new Set()).add(k);
    });
    let ros = {};
    try { ros = await rosterRange(env, from, addDays_(t.date, -1)); } catch (e) { console.warn('roster', e); }
    const out = {};
    const mien = await G.jsonProp('MIEN', {});
    cfg.staff.forEach(n => {
      let s = 0;
      for (let i = 1; i <= 40; i++) {
        const d = addDays_(t.date, -i), set = (by[n] || {})[d], ro = (ros[d] || {})[n];
        if (set && set.has('nghi')) continue;           // ngày nghỉ: không tính, không đứt
        if (ro && ro.c === 'OFF' && !(set && TASK_KEYS.some(k => set.has(k)))) continue;   // OFF theo lịch
        const mr = { stk: ro && ro.c === 'ST', mien: mien[n] };   // ST khác: không cần vệ sinh, TikTok; miễn riêng (props MIEN)
        if (chuaMo_(d)) break;
        if (!set) { if (i <= 1) continue; break; }       // hôm qua chưa có dữ liệu: bỏ qua 1 ngày
        if (TASK_KEYS.every(k => set.has(k) || mienViec_(mr, k))) s++;
        else break;
      }
      if (s) out[n] = s;
    });
    await kvSet(env, 'streak_cache', { date: t.date, at: now(), v: out });
    return out;
  }

  return {
    /** Hộp thư: tin 7 ngày + trạng thái của tôi; người gửi / ADMIN có số ✓ / 👁. ?v=<số bản đang có>: chưa có gì đổi thì trả {same:1}, khỏi đọc bảng tin · ?before=<tu>: tin cũ hơn, tới 30 ngày */
    'GET /api/inbox': async (env, req, url) => {
      const s = await session(env, req), v = visibleSql(s), who = whoOf(s), t = now(), cu = Number(url.searchParams.get('before')) || 0, tu30 = t - 30 * DAY, tu = cu ? tu30 : t - HAN;
      const ver = cu ? 0 : (await demTin(env.DB, v, who, s.read_id, t)).at || 0;   // lấy số bản TRƯỚC khi đọc tin: có gì đổi giữa chừng thì lượt sau tải lại
      if (ver && Number(url.searchParams.get('v')) === ver) return { same: 1 };
      const m = await env.DB.prepare(MOC.replace('SELECT id', 'SELECT id,at').slice(1, -1)).bind(tu).first(), COT = 'n.id,n.at,n.kind,n.title,n.body,n.url,n.urgent,n.img,n.sender,n.due,n.need_img,n.closed,n.to_staff,n.lap,n.im,n.xn, st.seen, st.done, st.files', thay = v.where.replace(/to_/g, 'n.to_');
      const items = (await env.DB.prepare('SELECT ' + COT + ' FROM notifs n LEFT JOIN nstat st ON st.nid=n.id AND st.who=? WHERE n.id>? AND n.id<? AND n.at>? AND ' + thay + ' ORDER BY n.id DESC LIMIT 300')
        .bind(who, (m && m.id) || 0, cu || 9e15, tu, ...v.args).all()).results || [];
      const day = items.length >= 300, toi = day ? items[299].id : ((m && m.id) || 0) + 1, con = day || (!cu && !!m && m.at > tu30) ? 1 : 0;
      // việc được giao (có hạn, cần ảnh) chưa xong mà cũ hơn 7 ngày thì vẫn phải hiện
      if (!cu && s.role === 'staff' && m && m.at > tu30) items.push(...((await env.DB.prepare('SELECT ' + COT + " FROM notifs n INDEXED BY notifs_viec LEFT JOIN nstat st ON st.nid=n.id AND st.who=? WHERE n.closed=0 AND (n.due>'' OR n.need_img=1) AND n.at>? AND n.at<=? AND st.done IS NULL AND " + thay + ' ORDER BY n.id DESC LIMIT 50')
        .bind(who, tu30, tu, ...v.args).all()).results || []));
      // tin do tôi gửi (Leader) cũng hiện dù không nằm trong danh sách nhận
      if (!cu && s.role === 'staff' && s.level >= 1) {
        const mine = (await env.DB.prepare('SELECT id,at,kind,title,body,url,urgent,img,sender,due,need_img,closed,to_staff,xn FROM notifs WHERE sender=? AND at>? ORDER BY id DESC LIMIT 100').bind(s.name, now() - 30 * DAY).all()).results || [];
        const have = new Set(items.map(x => x.id));
        mine.forEach(x => { if (!have.has(x.id)) { x.seen = 1; x.mineOnly = 1; items.push(x); } });
        items.sort((a, b) => b.id - a.id);
      }
      const canStat = x => s.role === 'admin' || x.sender === s.name;
      const st = await stats(env, items.filter(canStat));
      const total = (await staffNames(env)).length;
      items.forEach(x => {
        if (canStat(x)) {
          const n = x.to_staff === '*' ? total : String(x.to_staff || '').split('|').filter(Boolean).length;
          x.stat = Object.assign({ n, seen: 0, done: 0 }, st[x.id] || {});
          x.mine = 1;
        }
        delete x.to_staff;
        if (x.files) { try { x.files = JSON.parse(x.files); } catch { x.files = []; } }
      });
      if (s.level >= 2) await gomInbox(env, kvGet, items);
      return { items, who, level: s.level, readId: s.read_id, v: ver, con, tu: toi };
    },
    /** 4.10.0: đánh dấu đã xem nhiều tin 1 lần {ids:[...]} */
    'POST /api/nseen': async (env, req) => {
      const s = await session(env, req), b = await body(req), who = whoOf(s), t = now();
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(x => x > 0).slice(0, 300);
      if (ids.length) await env.DB.batch(ids.map(id => env.DB.prepare('INSERT INTO nstat(nid,who,seen) VALUES(?,?,?) ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen)').bind(id, who, t)));
      return { ok: true, unread: await H.unreadOf(env, s) };
    },
    /** NV vuốt 1 việc trong Cần làm: thôi nhắc việc đó {lap, undo?:1} */
    'POST /api/nlap': async (env, req) => {
      const s = await session(env, req), b = await body(req), l = String(b.lap || ''); if (s.role === 'admin' || l.indexOf('|') >= 0 || !/^(cv|dk|cca|kk|tg|lv|snv|bg|pbh|jc|pgs|tr|phep):.{1,80}$/.test(l)) fail(400, 'Không rõ việc.');
      await lapGhi(env.DB, l, s.name, b.undo); return { ok: true };
    },
    /** {id, seen?:1, done?:1, undo?:1, img?:dataURL} */
    'POST /api/nstat': async (env, req) => {
      const s = await session(env, req), b = await body(req), who = whoOf(s), id = Number(b.id) || 0;
      const n = await env.DB.prepare('SELECT id,need_img,kind,lap FROM notifs WHERE id=?').bind(id).first();
      if (!n) fail(404, 'Tin đã bị xoá.');
      let files = null;
      if (b.done && b.img) files = JSON.stringify([await saveImg(env, b.img, 'viec_' + id + '_' + noAccent(who).replace(/\W+/g, ''))]);
      if (b.done && n.need_img && !files && s.role !== 'admin') fail(400, 'Việc này cần kèm ảnh.');
      if (b.done && n.kind === 'cn' && s.role !== 'admin' && await env.DB.prepare("SELECT 1 FROM cn_don WHERE nv=? AND st='mo'").bind(s.name).first()) fail(400, 'Đơn còn nợ: bấm vào tin để mở Công nợ, nộp ảnh bill mới hoàn tất được.');
      const t = now();
      await env.DB.prepare('INSERT INTO nstat(nid,who,seen,done,files) VALUES(?,?,?,?,?) ON CONFLICT(nid,who) DO UPDATE SET ' +
        'seen=COALESCE(nstat.seen,excluded.seen), done=CASE WHEN ? THEN NULL WHEN excluded.done IS NOT NULL THEN excluded.done ELSE nstat.done END, files=COALESCE(excluded.files,nstat.files)')
        .bind(id, who, t, b.done ? t : null, files, b.undo ? 1 : 0).run();
      if (n.lap && who !== '@admin' && (b.done || b.undo)) await lapGhi(env.DB, n.lap, who, b.undo);   // các lượt nhắc sau của việc này bỏ qua bạn đó
      return { ok: true, unread: await H.unreadOf(env, s) };
    },
    /** Chi tiết ai đã xem / hoàn tất 1 tin (ADMIN hoặc người gửi) */
    'GET /api/nstat': async (env, req, url) => {
      const s = await session(env, req), id = Number(url.searchParams.get('id')) || 0;
      const n = await env.DB.prepare('SELECT * FROM notifs WHERE id=?').bind(id).first();
      if (!n) fail(404, 'Tin đã bị xoá.');
      if (s.role !== 'admin' && n.sender !== s.name) fail(403, 'Chỉ người gửi xem được.');
      const names = await recipients(env, n);
      const st = {};
      ((await env.DB.prepare('SELECT who,seen,done,files FROM nstat WHERE nid=?').bind(id).all()).results || []).forEach(x => { st[x.who] = x; });
      return {
        id, urgent: n.urgent, closed: n.closed, xn: n.xn, doc: chiDoc(n) ? 1 : 0,
        list: names.map(nm => ({ name: nm, seen: (st[nm] || {}).seen || 0, done: (st[nm] || {}).done || 0, files: (() => { try { return JSON.parse((st[nm] || {}).files || '[]'); } catch { return []; } })(), av: '' }))
      };
    },
    /** Nhắc lại người chưa hoàn tất */
    'POST /api/nremind': async (env, req) => {
      const s = await session(env, req), b = await body(req), id = Number(b.id) || 0;
      const n = await env.DB.prepare('SELECT * FROM notifs WHERE id=?').bind(id).first();
      if (!n) fail(404, 'Tin đã bị xoá.');
      if (s.role !== 'admin' && n.sender !== s.name) fail(403, 'Chỉ người gửi được nhắc.');
      const done = new Set(((await env.DB.prepare('SELECT who FROM nstat WHERE nid=? AND (done IS NOT NULL' + (chiDoc(n) ? ' OR seen IS NOT NULL' : '') + ')').bind(id).all()).results || []).map(x => x.who));
      let left = (await recipients(env, n)).filter(x => !done.has(x));
      if (Array.isArray(b.names)) left = left.filter(x => b.names.includes(x));
      const r = await pushTo(env, await devicesOf(env, left, false), { id, kind: n.kind, title: 'Nhắc lại: ' + n.title, body: n.body || '', url: '/#tb', urgent: n.urgent, sender: n.sender, due: n.due });
      return Object.assign({ people: left.length }, r);
    },
    /** Người từng nhóm nhận cho ô "Gửi tới"; ?d=YYYY-MM-DD: theo lịch ngày đó, không có = hôm nay */
    'GET /api/ngroups': async (env, req) => {
      await session(env, req, 1);
      const t = nowInfo_(), cfg = await getConfig_(G0(env));
      const pg = new Set(Object.keys((await kvGet(env, 'pg_cfg')) || {}));
      const d = dOk(new URL(req.url).searchParams.get('d')) || t.date, R = await rosterRange(env, t.date < d ? t.date : d, d > t.date ? d : t.date), day = R[d] || {}, out = {};
      GROUPS.forEach(g => { out[g] = pickGroup(g, g === 'now' ? R[t.date] || {} : day, cfg.staff, pg, t.min); });
      return { groups: out, hasLich: Object.keys(day).length > 0, hm: t.hm, day: d, today: t.date };
    },
    /** Soạn tin: {title, body, to:'all'|'now'|'sang'|'toi'|'ca1'..|'nv'|'pg'|'lam'|[tên], day: ngày lấy lịch cho nhóm theo ca (trống = ngày gửi), urgent, img(dataURL), at(ms hẹn giờ), due('HH:MM'), need_img, xn: 1 = nhân viên phải bấm Đã nắm} */
    'POST /api/nsend': async (env, req) => {
      const s = await session(env, req, 1), b = await body(req);
      const p = {
        title: clip(b.title, 200), body: clip(b.body, 3000), to: Array.isArray(b.to) ? b.to.map(String).slice(0, 200) : GROUPS.includes(b.to) ? b.to : b.to === 'chieu' ? 'toi' : 'all',
        urgent: !!b.urgent && s.level >= 2, due: /^\d{1,2}:\d{2}$/.test(b.due || '') ? b.due : '', need_img: !!b.need_img, xn: !!b.xn, day: dOk(b.day),
        kind: b.due ? 'tb' : 'msg', sender: s.role === 'admin' ? '@admin' : s.name
      };
      if (!p.title && !p.body) fail(400, 'Nhập tiêu đề hoặc nội dung.');
      if (b.img) p.img = await saveImg(env, b.img, 'tin');
      const at = Number(b.at) || 0;
      if (at > now() + 60000) {
        await env.DB.prepare('INSERT INTO sched(at,by,payload) VALUES(?,?,?)').bind(at, p.sender, JSON.stringify(p)).run();
        return { scheduled: at };
      }
      return sendNow(env, p);
    },
    'GET /api/sched': async (env, req) => {
      const s = await session(env, req, 1);
      const r = (await env.DB.prepare('SELECT id,at,by,payload FROM sched' + (s.role === 'admin' ? '' : ' WHERE by=?') + ' ORDER BY at').bind(...(s.role === 'admin' ? [] : [s.name])).all()).results || [];
      return { items: r.map(x => Object.assign({ id: x.id, at: x.at, by: x.by }, JSON.parse(x.payload))) };
    },
    'POST /api/sched/del': async (env, req) => {
      const s = await session(env, req, 1), b = await body(req);
      await env.DB.prepare('DELETE FROM sched WHERE id=?' + (s.role === 'admin' ? '' : ' AND by=?')).bind(Number(b.id) || 0, ...(s.role === 'admin' ? [] : [s.name])).run();
      return { ok: true };
    },
    'POST /api/nclose': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      await env.DB.prepare('UPDATE notifs SET closed=1 WHERE id=?').bind(Number(b.id) || 0).run();
      return { ok: true };
    },
    /** Mẫu tin */
    'GET /api/tpl': async (env, req) => { await session(env, req, 1); return { items: (await kvGet(env, 'ntpl')) || [] }; },
    'POST /api/tpl': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      const a = Array.isArray(b.items) ? b.items.slice(0, 30).map(x => ({ title: clip(x.title, 200), body: clip(x.body, 3000) })).filter(x => x.title || x.body) : [];
      await kvSet(env, 'ntpl', a);
      return { items: a };
    },

    /* ---------- Góp ý ---------- */
    'POST /api/gopy': async (env, req) => {
      const s = await session(env, req), b = await body(req);
      const cat = CATS[b.cat] ? b.cat : 'app', text = clip(b.body, 3000);
      if (!text) fail(400, 'Nhập nội dung góp ý.');
      const img = b.img ? await saveImg(env, b.img, 'gopy') : '';
      const r = await env.DB.prepare('INSERT INTO gopy(at,who,anon,tok,cat,body,img) VALUES(?,?,?,?,?,?,?)')
        .bind(now(), s.role === 'admin' ? '@admin' : s.name, b.anon ? 1 : 0, s.token, cat, text, img).run();
      await pushTo(env, await devicesOf(env, [], true), { id: 0, kind: 'msg', title: '💬 Góp ý mới · ' + CATS[cat], body: (b.anon ? 'Ẩn danh: ' : s.name + ': ') + text.slice(0, 200), url: '/#gopy' });
      return { id: r.meta.last_row_id };
    },
    /** NV: góp ý của mình (ẩn danh chỉ máy gửi thấy) · ADMIN: tất cả (ẩn danh không lộ tên) */
    'GET /api/gopy': async (env, req) => {
      const s = await session(env, req);
      let rows;
      if (s.role === 'admin') rows = (await env.DB.prepare('SELECT * FROM gopy ORDER BY id DESC LIMIT 200').all()).results || [];
      else rows = (await env.DB.prepare('SELECT * FROM gopy WHERE (anon=0 AND who=?) OR (anon=1 AND tok=?) ORDER BY id DESC LIMIT 100').bind(s.name, s.token).all()).results || [];
      return {
        cats: CATS, admin: s.role === 'admin',
        items: rows.map(x => ({ id: x.id, at: x.at, who: x.anon && s.role === 'admin' ? '' : x.who, anon: x.anon, cat: x.cat, body: x.body, img: x.img, st: x.st, reply: x.reply, reply_at: x.reply_at })),
        newCount: s.role === 'admin' ? rows.filter(x => !x.st).length : rows.filter(x => x.reply && x.reply_at > (Number(new URL(req.url).searchParams.get('since')) || 0)).length
      };
    },
    'POST /api/gopy/reply': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), id = Number(b.id) || 0;
      const g = await env.DB.prepare('SELECT * FROM gopy WHERE id=?').bind(id).first();
      if (!g) fail(404, 'Không tìm thấy góp ý.');
      const st = Math.max(0, Math.min(2, Number(b.st) || 0)), reply = b.reply === undefined ? g.reply : clip(b.reply, 2000);
      await env.DB.prepare('UPDATE gopy SET st=?, reply=?, reply_at=? WHERE id=?').bind(st, reply || null, reply && reply !== g.reply ? now() : g.reply_at, id).run();
      if (reply && reply !== g.reply) {
        const devs = g.anon ? ((await env.DB.prepare('SELECT d.*, s.role, s.name, s.read_id FROM devices d JOIN sessions s ON s.token=d.token WHERE d.token=?').bind(g.tok).all()).results || [])
          : await devicesOf(env, [g.who], false);
        await pushTo(env, devs, { id: 0, kind: 'msg', title: '💬 Quản lý đã trả lời góp ý', body: reply.slice(0, 200), url: '/#gopy' });
      }
      return { ok: true };
    },

    /* ---------- Ca làm việc + chuỗi ngày ---------- */
    'GET /api/llv': async (env, req, url) => {
      const s = await session(env, req);
      const v = await llvData(env, url.searchParams.get('fresh') === '1' && s.level >= 1, url.searchParams.get('week') || '');
      const me = s.role === 'admin' ? '' : s.name;
      // NV chỉ xem BP All In One + PG (và chính mình); ADMIN xem tất cả
      const rows = s.level >= 2 ? v.rows : v.rows.filter(r => r.pg || /all\s*in\s*one/i.test(r.dept || '') || (me && r.name === me));
      return Object.assign({ me }, v, { rows });
    },
    'GET /api/streak': async (env, req) => { await session(env, req); return { s: await streaks(env) }; },
    'GET /api/avatars': async (env, req) => {
      await session(env, req);
      const r = (await env.DB.prepare("SELECT k,v FROM kv WHERE k LIKE 'av:%'").all()).results || [];
      const o = {}; r.forEach(x => { try { const v = JSON.parse(x.v); if (v) o[x.k.slice(3)] = v; } catch {} });
      return { av: o };
    },

    /** Cron mỗi 5 phút: gửi tin hẹn giờ + nhắc lại tin khẩn mỗi 15 phút */
    /* ----- Quên mật khẩu: NV gửi (không cần đăng nhập) → ADMIN duyệt → mật khẩu về mặc định ----- */
    'POST /api/pwreq': async (env, req) => {
      const b = await body(req), name = await H.resolveName(env, b.name);
      if (name === H.ADMIN_NAME) fail(400, 'Tài khoản ADMIN không đặt lại qua đây.');
      const old = await env.DB.prepare('SELECT * FROM pwreq WHERE name=?').bind(name).first();
      if (old && old.st === 0 && now() - old.at < 10 * 60000) fail(429, 'Đã báo Quản lý rồi, chờ duyệt nhé.');
      const tok = Math.random().toString(36).slice(2) + now().toString(36);
      await env.DB.prepare('INSERT INTO pwreq(name,at,st,tok) VALUES(?,?,0,?) ON CONFLICT(name) DO UPDATE SET at=excluded.at, st=0, tok=excluded.tok, done_at=NULL').bind(name, now(), tok).run();
      await pushTo(env, await devicesOf(env, [], true), { id: 0, kind: 'msg', title: '🔑 ' + name + ' xin đặt lại mật khẩu', body: 'Bấm để Duyệt hoặc Từ chối.', url: '/#pwreq' });
      return { ok: true, name, tok };
    },
    /** Máy đã gửi xem kết quả: st 0 chờ · 1 duyệt · 2 từ chối */
    'GET /api/pwreq': async (env, req, url) => {
      const r = await env.DB.prepare('SELECT name,st FROM pwreq WHERE tok=?').bind(String(url.searchParams.get('tok') || '')).first();
      return r ? { name: r.name, st: r.st } : { st: -1 };
    },
    'GET /api/pwreq/list': async (env, req) => {
      await session(env, req, 2);
      return { items: (await env.DB.prepare('SELECT name,at,st,done_at FROM pwreq WHERE st=0 OR done_at>? ORDER BY st, at DESC').bind(now() - 7 * 864e5).all()).results || [] };
    },
    'POST /api/pwreq/ok': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), name = String(b.name || ''), ok = !!b.ok;
      const r = await env.DB.prepare('SELECT * FROM pwreq WHERE name=? AND st=0').bind(name).first();
      if (!r) fail(404, 'Yêu cầu không còn chờ duyệt.');
      await env.DB.prepare('UPDATE pwreq SET st=?, done_at=? WHERE name=?').bind(ok ? 1 : 2, now(), name).run();
      if (ok) {
        await env.DB.prepare('UPDATE acct SET pw=NULL WHERE name=?').bind(name).run();
        await pushTo(env, await devicesOf(env, [name], false), { id: 0, kind: 'msg', title: '🔑 Mật khẩu đã được đặt lại', body: 'Đăng nhập bằng mật khẩu mặc định rồi đổi mật khẩu mới nhé.', url: '/' });
      }
      return { ok: true };
    },
    _cron: async env => {
      const due = (await env.DB.prepare('SELECT * FROM sched WHERE at<=?').bind(now() + 30000).all()).results || [];
      for (const x of due) {
        await env.DB.prepare('DELETE FROM sched WHERE id=?').bind(x.id).run();
        try { await sendNow(env, JSON.parse(x.payload)); } catch (e) { console.error('sched', e); }
      }
      // tin khách đặt hàng do chat.js tự nhắc (baoDat) · tin khẩn công nợ (cn) do congno.js tự nhắc: chỉ khi NV đang trong ca, không nhắc đêm
      const urg = (await env.DB.prepare('SELECT * FROM notifs WHERE urgent=1 AND closed=0 AND kind!=\'cn\' AND NOT (kind=\'chat\' AND title LIKE \'Khách đặt hàng:%\') AND at>?').bind(now() - DAY).all()).results || [];
      for (const n of urg) {
        const last = (await kvGet(env, 'urg:' + n.id)) || n.at;
        if (now() - last < URGENT_EVERY - 30000) continue;
        const done = new Set(((await env.DB.prepare('SELECT who FROM nstat WHERE nid=? AND done IS NOT NULL').bind(n.id).all()).results || []).map(x => x.who));
        const left = (await recipients(env, n)).filter(x => !done.has(x));
        await kvSet(env, 'urg:' + n.id, now());
        if (!left.length) { await env.DB.prepare('UPDATE notifs SET closed=1 WHERE id=?').bind(n.id).run(); continue; }
        await pushTo(env, await devicesOf(env, left, false), { id: n.id, kind: n.kind, title: 'Nhắc lại tin khẩn: ' + n.title, body: n.body || '', url: '/#tb', urgent: 1, sender: n.sender, due: n.due });
      }
    }
  };
}
