// 👥 PHÂN CÔNG NHIỆM VỤ (chuyển từ "Bảng 4" của GAS 58250 - AI › LLV.gs), dựa trên Lịch làm việc của app (llv_mwg).
// Luật giữ nguyên:
//  - 📣 BCNB - MXH: mỗi ngày 1 NV làm ĐÚP (ca liền từ sáng tới tối). Không ai đúp → chọn NV ca GÃY.
//    Ưu tiên người ít lượt nhất trong tuần → trong tháng → bốc thăm cố định theo tuần. ADMIN chọn tay được khi có ≥ 2 người.
//  - 📷 Hình ảnh 8NTTT: 2 NV cả tuần, không trùng người MXH tuần đó, có đi làm, chưa làm trong tháng, ưu tiên NV có ca tối.
//  - Tuần đã qua: giữ nguyên (không bốc lại). Chỉ NV siêu thị (không tính PG).
// Lưu: kv `pc:<thứ 2>` = { mxh: { 'YYYY-MM-DD': { n, cas, m (ADMIN chọn), note } }, img: [tên], at }
import { nowInfo_, addDays_, Ctx } from './gas/core.js';
import * as google from './google.js';
import { rosterRange } from './roster.js';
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
    const r = (await env.DB.prepare("SELECT k,v FROM kv WHERE k LIKE 'pc:%'").all()).results || [];
    const out = {};
    r.forEach(x => { const wk = x.k.slice(3); if (month && monthOfWeek(wk) !== month) return; try { out[wk] = JSON.parse(x.v); } catch (e) {} });
    return out;
  }

  /** Tính (và lưu khi đổi) phân công 1 tuần. opts: { reshuffle, override: {iso, n} } */
  async function build(env, week, opts = {}) {
    const reshuffle = !!opts.reshuffle, ov = opts.override || null;
    const today = nowInfo_().date, cur = mondayOf(today);
    const names = await staffNames(env), pgs = (await kvGet(env, 'pg_cfg')) || {};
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

  /** Mỗi sáng 07:00: báo người phụ trách MXH hôm nay; thứ 2 báo 2 người Hình ảnh của tuần */
  async function cron(env) {
    if (!(await kvGet(env, 'pc_imp'))) { try { await importSheet(env); } catch (e) { console.warn('pc import', e && e.message); await kvSet(env, 'pc_imp', -1); } }
    const t = nowInfo_();
    if (t.min < 7 * 60 || t.min > 9 * 60) return;
    if ((await kvGet(env, 'pc_sent')) === t.date) return;
    await kvSet(env, 'pc_sent', t.date);
    const wk = mondayOf(t.date), r = await build(env, wk);
    const d = r.days.filter(x => x.iso === t.date)[0];
    if (d && d.mxh) await notify(env, { kind: 'lich', title: '📣 Hôm nay bạn phụ trách BCNB - MXH', body: 'Xử lý BCNB trong ngày, tương tác khách hàng và truyền thông MXH (sáng + chiều).', url: '/#pc', admin: false, staff: [d.mxh.n], force: true });
    if (wk === t.date && r.img.length) await notify(env, { kind: 'lich', title: '📷 Tuần này bạn kiểm tra Hình ảnh 8NTTT', body: 'Cả tuần ' + r.label + ': kiểm tra kỹ hình ảnh mọi ngóc ngách siêu thị. Cùng làm: ' + r.img.join(', ') + '.', url: '/#pc', admin: false, staff: r.img, force: true });
  }

  return {
    'GET /api/pc': async (env, req, url) => {
      const s = await session(env, req);
      const cur = mondayOf(nowInfo_().date);
      let w = url.searchParams.get('week') || cur; if (!validWeek(w)) w = cur;
      const r = await build(env, w);
      return Object.assign(r, { cur, today: nowInfo_().date, admin: s.level >= 2, me: s.role === 'admin' ? '' : s.name });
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
    'POST /api/pc/import': async (env, req) => { await session(env, req, 2); return importSheet(env); },
    _cron: cron
  };
}
