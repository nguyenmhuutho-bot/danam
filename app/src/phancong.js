// 👥 PHÂN CÔNG NHIỆM VỤ (chuyển từ "Bảng 4" của GAS 58250 - AI › LLV.gs), dựa trên Lịch làm việc của app (llv_mwg).
// Luật giữ nguyên:
//  - 📣 BCNB - MXH: mỗi ngày 1 NV làm ĐÚP (ca liền từ sáng tới tối). Không ai đúp → chọn NV ca GÃY.
//    Ưu tiên người ít lượt nhất trong tuần → trong tháng → bốc thăm cố định theo tuần. ADMIN chọn tay được khi có ≥ 2 người.
//  - 📷 Hình ảnh 8NTTT: 2 NV cả tuần, không trùng người MXH tuần đó, có đi làm, chưa làm trong tháng, ưu tiên NV có ca tối.
//  - Tuần đã qua: giữ nguyên (không bốc lại). Chỉ NV siêu thị (không tính PG).
// Lưu: kv `pc:<thứ 2>` = { mxh: { 'YYYY-MM-DD': { n, cas, m (ADMIN chọn), note } }, img: [tên], at }
import { nowInfo_, addDays_, Ctx } from './gas/core.js';
import * as google from './google.js';
import { rosterRange, rosterDay } from './roster.js';
import { mondayOf, appNameOf } from './lich.js';

const IMG_COUNT = 2;
const EVENING = [4, 5, 6];
const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const now = () => Date.now();
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const validWeek = w => /^\d{4}-\d{2}-\d{2}$/.test(w || '') && mondayOf(w) === w;
const monthOfWeek = wk => addDays_(wk, 3).slice(0, 7);

/** Lớp ca giống GAS: SANG / TOI / DUP (liền, từ sáng qua tối) / GAY (đứt quãng) / OFF / NONE */
export function shiftClass(cas) {
  if (!cas || !cas.length) return 'OFF';
  const a = cas.slice().sort((x, y) => x - y);
  for (let i = 1; i < a.length; i++) if (a[i] - a[i - 1] !== 1) return 'GAY';
  if (a[0] >= 4) return 'TOI';
  if (a[a.length - 1] <= 4) return 'SANG';
  return 'DUP';
}
function hash01(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export function pcRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;

  async function allStored(env, month) {
    const r = (await env.DB.prepare("SELECT k,v FROM kv WHERE k>='pc:' AND k<'pc;'").all()).results || [];
    const out = {};
    r.forEach(x => { const wk = x.k.slice(3); if (month && monthOfWeek(wk) !== month) return; try { out[wk] = JSON.parse(x.v); } catch (e) {} });
    return out;
  }

  /** Tính (và lưu khi đổi) phân công 1 tuần. opts: { reshuffle, override: {iso, n} } */
  async function build(env, week, opts = {}) {
    const reshuffle = !!opts.reshuffle, ov = opts.override || null;
    const today = nowInfo_().date, cur = mondayOf(today);
    const ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n);   // tài khoản quản lý không nhận phân công
    const names = (await staffNames(env)).filter(n => ql.indexOf(n) < 0), pgs = (await kvGet(env, 'pg_cfg')) || {};
    const ros = await rosterRange(env, week, addDays_(week, 6));
    const iso = [0, 1, 2, 3, 4, 5, 6].map(i => addDays_(week, i));
    // NV có lịch tuần này (không tính PG)
    const elig = names.filter(n => !pgs[n] && iso.some(d => ros[d] && ros[d][n] && !ros[d][n].pg));
    const casOf = (n, d) => (ros[d] && ros[d][n] && ros[d][n].cas) || [];
    const cl = (n, d) => shiftClass(casOf(n, d));
    const tie = {}; elig.forEach(n => { tie[n] = reshuffle ? Math.random() : hash01(week + '|' + n); });

    const mk = monthOfWeek(week);
    const all = await allStored(env, mk), stored = all[week] || null;
    const frozen = !!stored && week < cur && !reshuffle && !ov;
    const mxhMonth = {}, imgUsed = {}, used = [];
    Object.keys(all).sort().forEach(wk => {
      if (wk === week) return;
      const w = all[wk];
      Object.keys(w.mxh || {}).forEach(d => { const n = w.mxh[d].n; mxhMonth[n] = (mxhMonth[n] || 0) + 1; });
      if ((w.img || []).length) used.push({ week: wk, label: dm(wk) + ' – ' + dm(addDays_(wk, 6)), names: w.img });
      if (wk < week) (w.img || []).forEach(n => { imgUsed[n] = true; });
    });

    const out = { week, label: dm(week) + ' – ' + dm(addDays_(week, 6)), month: 'tháng ' + (+mk.slice(5, 7)) + '/' + mk.slice(0, 4),
      days: [], img: [], used, warnings: [], hasLich: elig.length > 0, frozen };
    const mxhWeek = {}, save = { mxh: {}, img: [] };
    iso.forEach((d, i) => {
      const dup = elig.filter(n => cl(n, d) === 'DUP');
      let tier = dup, fb = false;
      if (!tier.length) { tier = elig.filter(n => cl(n, d) === 'GAY'); fb = tier.length > 0; }
      const old = stored && stored.mxh && stored.mxh[d];
      let pick = null, manual = false, note = '';
      if (frozen) {
        if (old) { pick = old.n; manual = !!old.m; note = old.note || ''; }
      } else {
        if (ov && ov.iso === d) {
          if (tier.indexOf(ov.n) < 0) fail(400, ov.n + ' không làm ' + (fb ? 'gãy' : 'đúp') + ' ngày ' + dm(d) + '.');
          pick = ov.n; manual = true;
        } else if (old && d < today && !reshuffle) { pick = old.n; manual = !!old.m; note = old.note || ''; }   // ngày đã qua: giữ nguyên
        else if (old && (!reshuffle || old.m) && tier.indexOf(old.n) >= 0) { pick = old.n; manual = !!old.m; }
        if (!pick && tier.length) pick = tier.slice().sort((a, b) => (mxhWeek[a] || 0) - (mxhWeek[b] || 0) || (mxhMonth[a] || 0) - (mxhMonth[b] || 0) || tie[a] - tie[b])[0];
        if (pick && fb) note = 'Không ai làm đúp, chọn NV ca gãy';
        else if (!pick && elig.length) note = 'Không có NV làm đúp / gãy';
      }
      const pc = pick ? (casOf(pick, d).join('') || (old && old.n === pick ? old.cas || '' : '')) : '';
      if (pick) { mxhWeek[pick] = (mxhWeek[pick] || 0) + 1; save.mxh[d] = { n: pick, cas: pc, m: manual ? 1 : 0, note }; }
      out.days.push({ iso: d, dow: DOW[i], date: dm(d), mxh: pick ? { n: pick, cas: pc } : null, manual, note,
        options: tier.map(n => ({ n, cas: casOf(n, d).join('') })), dup: dup.map(n => ({ n, cas: casOf(n, d).join('') })) });
    });

    if (frozen) out.img = (stored.img || []).slice();
    else {
      const mx = {}; out.days.forEach(x => { if (x.mxh) mx[x.mxh.n] = 1; });
      const works = n => iso.some(d => casOf(n, d).length);
      const evening = n => iso.some(d => casOf(n, d).some(c => EVENING.indexOf(c) >= 0));
      const ok = n => works(n) && !mx[n];
      const chosen = [];
      if (stored && !reshuffle) (stored.img || []).forEach(n => { if (elig.indexOf(n) >= 0 && ok(n) && !imgUsed[n] && chosen.indexOf(n) < 0 && chosen.length < IMG_COUNT) chosen.push(n); });
      const fill = pool => pool.filter(n => chosen.indexOf(n) < 0).sort((a, b) => tie[a] - tie[b]).forEach(n => { if (chosen.length < IMG_COUNT) chosen.push(n); });
      fill(elig.filter(n => ok(n) && !imgUsed[n] && evening(n)));
      fill(elig.filter(n => ok(n) && !imgUsed[n]));
      const k = chosen.length;
      fill(elig.filter(ok));
      if (chosen.length > k) out.warnings.push('Không đủ NV chưa làm Hình ảnh trong ' + out.month + ' → phải lặp lại người.');
      if (elig.length && chosen.length < IMG_COUNT) out.warnings.push('Không đủ ' + IMG_COUNT + ' NV (ngoài người phụ trách MXH) để kiểm tra Hình ảnh.');
      out.img = chosen;
      save.img = chosen;
      if (elig.length) {
        const sig = o => JSON.stringify([iso.map(d => o && o.mxh && o.mxh[d] ? o.mxh[d].n + (o.mxh[d].m ? '*' : '') : ''), (o && o.img) || []]);
        if (sig(save) !== sig(stored)) { save.at = now(); await kvSet(env, 'pc:' + week, save); }
      }
    }
    return out;
  }

  /** Chép phân công cũ từ GAS: Sheet "58250 - QL LLV" › Phan_Cong_Nhiem_Vu (Tuần | Khoảng | Loại MXH/HINH_ANH | Ngày | User | Tên | Ca | Ghi chú) */
  async function importSheet(env) {
    const G = new Ctx(env), names = await staffNames(env);
    const q = "name='58250 - QL LLV' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
    const f = await (await google.gfetch(G, 'https://www.googleapis.com/drive/v3/files?fields=files(id)&q=' + encodeURIComponent(q))).json();
    const id = f.files && f.files[0] && f.files[0].id; if (!id) fail(404, 'Không thấy file "58250 - QL LLV" trong Drive.');
    const v = await google.sheetValues(G, id, "'Phan_Cong_Nhiem_Vu'");
    const W = {}, skip = [];
    v.slice(1).forEach(r => {
      const wk = String(r[0] || '').trim(), type = String(r[2] || '').trim().toUpperCase(), user = String(r[4] || '').trim(), nm = String(r[5] || '').trim();
      if (!validWeek(wk) || !user) return;
      const n = appNameOf(names, user, nm); if (!n) { if (skip.indexOf(nm) < 0) skip.push(nm); return; }
      const w = W[wk] || (W[wk] = { mxh: {}, img: [], at: now(), src: 'gas' });
      const d = String(r[3] || '').trim();
      if ((type === 'MXH' || type === 'MHX') && /^\d{4}-\d{2}-\d{2}$/.test(d)) w.mxh[d] = { n, cas: String(r[6] || '').replace(/\D/g, ''), m: String(r[7] || '') === 'Admin chọn' ? 1 : 0, note: String(r[7] || '') === 'Admin chọn' ? '' : String(r[7] || '') };
      else if (type === 'HINH_ANH' && w.img.indexOf(n) < 0) w.img.push(n);
    });
    for (const wk of Object.keys(W)) await kvSet(env, 'pc:' + wk, W[wk]);
    await kvSet(env, 'pc_imp', now());
    return { weeks: Object.keys(W).sort(), skip };
  }

  /* ================== NHIỆM VỤ HẰNG NGÀY (nộp báo cáo) ================== */
  const CFG_DEF = { img: '22:30', imgMin: 5, mxh: '22:30', mxhMin: 2, mxhMax: 5 };
  const cfgOf = async env => Object.assign({}, CFG_DEF, (await kvGet(env, 'pc_cfg')) || {});
  const toMin = hm => { const p = String(hm || '0:0').split(':'); return +p[0] * 60 + +(p[1] || 0); };
  const LABEL = { mxh: 'BCNB - MXH', img: 'Hình ảnh 8NTTT' };
  const LD = { mxh: 'Leader CV ngày', img: 'Leader Hình ảnh' };
  async function reports(env, date) {
    const r = (await env.DB.prepare("SELECT id,c FROM rows WHERE sheet='PC' AND d=?").bind(date).all()).results || [];
    const out = {};
    r.forEach(x => { try { const c = JSON.parse(x.c); const o = JSON.parse(c[4] || '{}'); (out[c[1]] = out[c[1]] || {})[c[2]] = { id: x.id, time: c[3], files: o.files || [], note: o.note || '' }; } catch (e) {} });
    return out;
  }
  /** Ai có nhiệm vụ ngày date: [{k, n, partner}] — 8NTTT chỉ tính ngày người đó đi làm (không OFF lịch, không báo nghỉ) */
  async function dutiesOn(env, date) {
    const r = await build(env, mondayOf(date));
    const day = r.days.filter(x => x.iso === date)[0];
    let ros = {}; try { ros = await rosterDay(env, date); } catch (e) {}
    const nghi = {};
    ((await env.DB.prepare("SELECT c FROM rows WHERE sheet='Log' AND d=?").bind(date).all()).results || []).forEach(x => { try { const c = JSON.parse(x.c); if (c[2] === 'nghi') nghi[c[1]] = 1; } catch (e) {} });
    const works = n => !nghi[n] && (!ros[n] || ros[n].c === 'W');
    const out = [];
    if (day && day.mxh && !nghi[day.mxh.n]) out.push({ k: 'mxh', n: day.mxh.n });
    const imgW = r.img.filter(works);
    imgW.forEach(n => out.push({ k: 'img', n, partner: r.img.filter(x => x !== n).join(', '), alone: imgW.length === 1 && r.img.length > 1 }));
    return out;
  }
  async function myToday(env, name) {
    const t = nowInfo_(), cfg = await cfgOf(env);
    const du = (await dutiesOn(env, t.date)).filter(x => x.n === name), rep = (await reports(env, t.date))[name] || {};
    const tasks = du.map(x => {
      const dl = x.k === 'img' ? cfg.img : cfg.mxh, done = rep[x.k] || null;
      return { k: x.k, label: LABEL[x.k], dl, need: x.k === 'img' ? +cfg.imgMin || 1 : +cfg.mxhMin || 1, max: x.k === 'img' ? 30 : +cfg.mxhMax || 5, partner: x.partner || '', alone: !!x.alone, done,
        late: done ? toMin(done.time) > toMin(dl) : t.min > toMin(dl), left: toMin(dl) - t.min };
    });
    // báo trước ngày mai
    let tmr = null;
    if (t.min >= 18 * 60) { const d2 = addDays_(t.date, 1); const nx = (await dutiesOn(env, d2)).filter(x => x.n === name).map(x => LABEL[x.k]); if (nx.length) tmr = { date: d2, list: nx }; }
    return { date: t.date, hm: t.hm, cfg, tasks, tmr };
  }
  async function teamToday(env, date) {
    const t = nowInfo_(), cfg = await cfgOf(env), rep = await reports(env, date);
    return { date, cfg, items: (await dutiesOn(env, date)).map(x => {
      const dl = x.k === 'img' ? cfg.img : cfg.mxh, d = (rep[x.n] || {})[x.k] || null;
      return { k: x.k, label: LABEL[x.k], n: x.n, dl, done: d, late: d ? toMin(d.time) > toMin(dl) : (date < t.date || (date === t.date && t.min > toMin(dl))) };
    }) };
  }
  /** Leader hôm nay theo phân công: người trực MXH + 2 người 8NTTT (ngày đi làm). Cache kv pc_lead 5 phút. */
  async function dutyLeads(env, force) {
    const t = nowInfo_(), c = await kvGet(env, 'pc_lead');
    if (!force && c && c.date === t.date && Date.now() - c.at < 300000) return c.names;
    let names = [];
    try { names = [...new Set((await dutiesOn(env, t.date)).map(x => x.n))]; } catch (e) { if (c && c.date === t.date) return c.names; }
    await kvSet(env, 'pc_lead', { date: t.date, names, at: Date.now() });
    return names;
  }
  /** Trưởng ca (cấp 2, đặt tay) + Leader theo phân công hôm nay */
  async function leaders(env) {
    const tc = ((await env.DB.prepare('SELECT name FROM acct WHERE role>=2').all()).results || []).map(x => x.name);
    return [...new Set(tc.concat(await dutyLeads(env)))];
  }

  /** Cron 5 phút: sáng báo việc · nhắc trước hạn · báo trễ · 20:00 báo trước ngày mai */
  async function cron(env) {
    if (!(await kvGet(env, 'pc_imp'))) { try { await importSheet(env); } catch (e) { console.warn('pc import', e && e.message); await kvSet(env, 'pc_imp', -1); } }
    const t = nowInfo_();
    if (t.min < 7 * 60) return;
    let sent = await kvGet(env, 'pc_sent'); if (!sent || sent.date !== t.date) sent = { date: t.date, keys: [] };
    const once = async (k, fn) => { if (sent.keys.indexOf(k) >= 0) return; sent.keys.push(k); await kvSet(env, 'pc_sent', sent); await fn(); };
    const cfg = await cfgOf(env);
    const push = (staff, title, body) => notify(env, { kind: 'lich', title, body, url: '/#pcm', admin: false, staff, force: true });
    const du = () => dutiesOn(env, t.date);
    const notDone = async k => { const rep = await reports(env, t.date); return (await du()).filter(x => x.k === k && !((rep[x.n] || {})[k])); };
    if (t.min <= 10 * 60) await once('am', async () => {
      for (const x of await du()) {
        if (x.k === 'mxh') await push([x.n], '📣 Hôm nay bạn trực BCNB - MXH', 'Hôm nay bạn là Leader CV ngày: xử lý mail BCNB, truyền thông MXH, take care khách các kênh. Nộp ' + cfg.mxhMin + '–' + cfg.mxhMax + ' ảnh (mail BCNB + tin nhắn FB/Zalo) trước ' + cfg.mxh + ', trễ = Leader báo trễ.');
        else await push([x.n], '📷 Hôm nay bạn kiểm tra hình ảnh 8NTTT', 'Hôm nay bạn là Leader Hình ảnh: nhắc xử lý hình ảnh sai 8NTTT. Chụp mới ≥ ' + cfg.imgMin + ' ảnh tổng quan siêu thị, nộp trước ' + cfg.img + ', trễ = Leader báo trễ' + (x.alone ? ' (hôm nay bạn làm 1 mình)' : x.partner ? ' · cùng ' + x.partner : '') + '.');
      }
    });
    const late = async (k, dl) => {
      if (t.min < toMin(dl) || t.min > toMin(dl) + 120) return;
      await once(k + 'Late', async () => {
        const xs = await notDone(k); if (!xs.length) return;
        const names = xs.map(x => x.n);
        for (const n of names) await push([n], '⏰ ' + LD[k] + ' báo trễ (' + dl + ')', 'Bạn chưa nộp ảnh báo cáo ' + LD[k] + ' hôm nay. Mở app nộp ngay, hệ thống ghi nhận Leader báo trễ.');
        await notify(env, { kind: 'lich', title: '⏰ ' + LD[k] + ' báo trễ (' + dl + ')', body: 'Chưa nộp: ' + names.join(', '), url: '/#pcm', admin: true, staff: await leaders(env), force: true });
      });
    };
    const rem = async (k, dl, before) => {
      if (t.min < toMin(dl) - before || t.min >= toMin(dl)) return;
      await once(k + 'Rem', async () => { const xs = await notDone(k); if (xs.length) await push(xs.map(x => x.n), '⏳ Còn ' + Math.round((toMin(dl) - t.min) / 60 * 10) / 10 + ' giờ: ' + LD[k], 'Bạn chưa nộp ảnh báo cáo ' + LD[k] + ' (hạn ' + dl + ', trễ = Leader báo trễ).'); });
    };
    await rem('img', cfg.img, 60); await rem('mxh', cfg.mxh, 120);
    await late('img', cfg.img); await late('mxh', cfg.mxh);
    if (t.min >= 20 * 60 && t.min <= 22 * 60) await once('tmr', async () => {
      const d2 = addDays_(t.date, 1);
      for (const x of await dutiesOn(env, d2)) {
        if (x.k === 'mxh') await push([x.n], '📣 Ngày mai bạn trực BCNB - MXH', 'Ngày ' + dm(d2) + ' bạn phụ trách BCNB - MXH (sáng + chiều).');
        else if (mondayOf(d2) === d2) await push([x.n], '📷 Tuần sau bạn kiểm tra hình ảnh 8NTTT', 'Mỗi ngày đi làm tuần ' + dm(d2) + ' – ' + dm(addDays_(d2, 6)) + ': kiểm tra 8NTTT, chụp ≥ ' + cfg.imgMin + ' ảnh tổng quan siêu thị, nộp trước ' + cfg.img + '.');
      }
    });
  }

  return {
    'GET /api/pc': async (env, req, url) => {
      const s = await session(env, req);
      const cur = mondayOf(nowInfo_().date);
      let w = url.searchParams.get('week') || cur; if (!validWeek(w)) w = cur;
      const r = await build(env, w);
      return Object.assign(r, { cur, today: nowInfo_().date, admin: s.level >= 2, me: s.role === 'admin' ? '' : s.name, cfg: await cfgOf(env), leads: await dutyLeads(env) });
    },
    'POST /api/pc/pick': async (env, req) => {
      await session(env, req, 2); const b = await body(req);
      if (!validWeek(b.week) || !/^\d{4}-\d{2}-\d{2}$/.test(b.iso || '')) fail(400, 'Dữ liệu không hợp lệ.');
      return build(env, b.week, { override: { iso: b.iso, n: String(b.n || '') } });
    },
    'POST /api/pc/reshuffle': async (env, req) => {
      await session(env, req, 2); const b = await body(req);
      if (!validWeek(b.week)) fail(400, 'Tuần không hợp lệ.');
      return build(env, b.week, { reshuffle: true });
    },
    /** Nhiệm vụ hôm nay của tôi (thẻ đầu Công việc hằng ngày) */
    'GET /api/pc/me': async (env, req) => {
      const s = await session(env, req);
      if (s.role === 'admin') return { tasks: [], tmr: null };
      return myToday(env, s.name);
    },
    /** Up 1 ảnh (dataURL) lên thư mục ngày của app → id */
    'POST /api/pc/up': async (env, req) => {
      await session(env, req); const b = await body(req);
      const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || ''));
      if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), t = nowInfo_();
      const id = await google.upload(G, await google.dayFolder(G, t.date), 'pc_' + t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], bytes, true);
      return { id };
    },
    /** Nộp báo cáo nhiệm vụ: {k:'mxh'|'img', ids, note} */
    'POST /api/pc/done': async (env, req) => {
      const s = await session(env, req); const b = await body(req);
      const k = b.k === 'img' ? 'img' : b.k === 'mxh' ? 'mxh' : ''; if (!k) fail(400, 'Nhiệm vụ không hợp lệ.');
      const me = await myToday(env, s.name), task = me.tasks.filter(x => x.k === k)[0];
      if (!task) fail(400, 'Hôm nay bạn không có nhiệm vụ ' + LABEL[k] + '.');
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).filter(x => /^[\w-]{10,}$/.test(x)).slice(0, 30);
      if (ids.length < task.need) fail(400, 'Cần ít nhất ' + task.need + ' ảnh.');
      if (ids.length > task.max) fail(400, 'Tối đa ' + task.max + ' ảnh.');
      const t = nowInfo_();
      if (!task.done && t.min > toMin(task.dl)) await notify(env, { kind: 'lich', title: LD[k] + ' báo trễ: ' + s.name, body: s.name + ' nộp lúc ' + t.hm + ' (hạn ' + task.dl + ').', url: '/#pcm', admin: true, staff: await leaders(env), force: true });
      if (task.done) await env.DB.prepare('DELETE FROM rows WHERE id=?').bind(task.done.id).run();
      await env.DB.prepare('INSERT INTO rows(sheet,d,c) VALUES(?,?,?)').bind('PC', t.date, JSON.stringify([t.date, s.name, k, t.hm, JSON.stringify({ files: ids, note: String(b.note || '').slice(0, 500) })])).run();
      return myToday(env, s.name);
    },
    'POST /api/pc/undo': async (env, req) => {
      const s = await session(env, req); const b = await body(req);
      const t = nowInfo_(), rep = (await reports(env, t.date))[s.name] || {}, d = rep[b.k];
      if (d) await env.DB.prepare('DELETE FROM rows WHERE id=?').bind(d.id).run();
      return myToday(env, s.name);
    },
    /** ADMIN / Leader: tình hình nhiệm vụ trong ngày */
    'GET /api/pc/today': async (env, req, url) => {
      await session(env, req, 1);
      const d = url.searchParams.get('date') || nowInfo_().date;
      return teamToday(env, /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : nowInfo_().date);
    },
    'POST /api/pc/cfg': async (env, req) => {
      await session(env, req, 2); const b = await body(req), c = await cfgOf(env);
      const hm = v => /^\d{1,2}:\d{2}$/.test(v || '') ? v : null;
      if (hm(b.img)) c.img = b.img; if (hm(b.mxh)) c.mxh = b.mxh;
      if (+b.imgMin >= 1 && +b.imgMin <= 20) c.imgMin = +b.imgMin;
      if (+b.mxhMin >= 1 && +b.mxhMin <= 10) c.mxhMin = +b.mxhMin;
      if (+b.mxhMax >= 1 && +b.mxhMax <= 10) c.mxhMax = Math.max(+b.mxhMax, c.mxhMin || 1);
      await kvSet(env, 'pc_cfg', c); return c;
    },
    'POST /api/pc/import': async (env, req) => { await session(env, req, 2); return importSheet(env); },
    _cron: cron,
    _leads: dutyLeads,
    _today: teamToday
  };
}
