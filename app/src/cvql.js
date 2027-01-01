// CVQL (3.11): script Tampermonkey "CVQL - 1896 (58250 - AI)" báo về app thay Telegram.
// - Script gửi: tin báo (→ ADMIN), danh sách đơn chưa gán, NV giữ tiền (→ báo riêng từng NV), kết quả gán đơn.
// - ADMIN chọn đơn + NV trong app → hàng lệnh; script hỏi lệnh mỗi ~30 giây, gán trên trang logistic, báo kết quả.
// Script xác thực bằng mã riêng (kv cvql_key, header X-Cvql-Key), không dùng mật khẩu.
import { maMap } from './dash.js';
import { rosterDay, rosterCodes, caNow } from './roster.js';
import { nowInfo_ } from './gas/core.js';
import { giuQuy, QUY_TOI } from './b4.js';
import { chamCong } from './chamcong.js';
import { mayChay, VO_VER } from './maychay.js';

const now = () => Date.now();
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const CMD_MAX = 30 * 60000;          // lệnh quá 30 phút chưa chạy thì bỏ

/** 13119000 → "13,1 tr"; 865000 → "865k" */
const tien = v => { v = Math.round(+v || 0); return v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',').replace(/,0$/, '') + ' tr' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : v + 'đ'; };
/** "Nguyễn Thị Bích Nhung" → "Nhung" */
const ten = n => String(n || '').trim().split(/\s+/).pop() || '?';
/** "Phường Hoà Hải, Ngũ Hành Sơn" → "Hoà Hải" */
const phuong = a => String(a || '').split(',').pop().replace(/^\s*(Phường|Xã|P\.)\s*/i, '').trim();
/** Bỏ thẻ "[1896]", dòng giờ "🕘 …", gạch đầu dòng thừa */
const gon = t => String(t || '').replace(/\[\s*\d{3,6}\s*\]\s*/g, '').split('\n')
  .filter(l => !/^\s*\S*\s*\d{1,2}:\d{2}(:\d{2})?\s+\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*$/.test(l) && !/Bấm để gán đơn trong app/i.test(l)).join('\n');

export function cvqlRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;

  async function key(env, renew) {
    let k = await kvGet(env, 'cvql_key');
    if (!k || renew) { k = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join(''); await kvSet(env, 'cvql_key', k); }
    return k;
  }
  async function script(env, req) {
    const k = req.headers.get('X-Cvql-Key') || '';
    if (!k || k !== (await kvGet(env, 'cvql_key'))) fail(403, 'Mã CVQL không đúng. Vào app › Menu › Cài đặt › CVQL lấy link mới rồi dán vào script.');
    if (now() - ((await kvGet(env, 'cvql_seen')) || 0) > 50000) await kvSet(env, 'cvql_seen', now());   // máy hỏi 5 giây/lần: đừng ghi mỗi lượt
    return body(req);
  }
  const toAdmin = (env, title, b, url, im) => notify(env, { im, kind: 'cvql', title: clip(title, 200), body: clip(b, 3000), url: url || '/#cvql', admin: true, staff: false });
  /** Lượt quét không có đơn mới: 1 = đừng reo. Còn dưới 1 giờ tới giờ giao thì reo thêm 1 lần */
  async function donCu(env, t) {
    const ma = [...new Set(t.match(/\d{5}SO\d{8,}/g) || [])], d = nowInfo_(), cu = (await kvGet(env, 'cvql_bao')) || {}, S = cu.d === d.date ? cu : { d: d.date, m: {} }; if (!ma.length) return 0;
    let reo = 0;
    t.split('\n').forEach(l => { const m = /\d{5}SO\d{8,}/.exec(l); if (!m) return; const g = /\b(\d{1,2}):(\d{2})\b/.exec(l), gap = g && +g[1] * 60 + +g[2] - d.min <= 60 ? 2 : 1; if ((S.m[m[0]] || 0) < gap) { S.m[m[0]] = gap; reo = 1; } });
    if (reo) await kvSet(env, 'cvql_bao', S); return reo ? 0 : 1;
  }
  const toStaff = (env, names, title, b, url) => names.length ? notify(env, { kind: 'cvql', title, body: b, url: url || '/#tb', admin: false, staff: names, force: true }) : null;
  /** mã NV → tên tài khoản app (theo lịch MWG / Dashboard › Target NV) */
  const nameOf = async env => { const m = await maMap(env, staffNames, kvGet); return code => m[String(code || '').replace(/\D/g, '')] || ''; };
  const queue = async env => ((await kvGet(env, 'cvql_q')) || []).filter(c => now() - c.at < 2 * 864e5);

  const MC = mayChay({ kvGet, kvSet, notify, fail, nowInfo_, phepCo: H.phepCo, mail: H.mail, qt: H.qt });
  /** Như script() nhưng không ghi "script còn sống": máy đứng chờ cũng gọi */
  const maDung = async (env, req) => { const k = req.headers.get('X-Cvql-Key') || ''; if (!k || k !== (await kvGet(env, 'cvql_key'))) fail(403, 'Mã CVQL đã đổi. Tải lại tiện ích trong app › Menu › Cài đặt › CVQL.'); return body(req); };
  /** Dựng 1 lệnh gán đơn: codes = mã đơn, staff = mã NV */
  const lenhGan = async (env, b, by) => {
    const codes = (Array.isArray(b.codes) ? b.codes : []).map(c => clip(c, 40)).filter(Boolean).slice(0, 50), staff = String(b.staff || '').replace(/\D/g, '').slice(0, 10);
    if (!codes.length) fail(400, 'Chưa chọn đơn.'); if (!staff) fail(400, 'Chưa chọn NV giao.');
    const D = (await kvGet(env, 'cvql_don')) || {};
    return { id: 'a' + now().toString(36), t: 'gan', codes, staff, sname: ((D.staff || []).find(x => x.code === staff) || {}).name || '', by, at: now(), st: 'cho' };
  };
  /** Đơn từng NV của hôm nay (bản hôm qua thì bỏ) */
  const donNv = async env => { const V = await kvGet(env, 'cvql_nv'); return V && new Date(V.at + 7 * 36e5).toISOString().slice(0, 10) === nowInfo_().date ? V : null; };
  const CC = chamCong({ kvGet, kvSet, notify, nameOf, nowInfo_ });

  return {
    /** Link cài + tự cập nhật script (Tampermonkey gọi). Nội dung script chỉ nằm trong kv cvql_src, không nằm trong repo */
    _userscript: async (env, req, url) => {
      const m = /^\/api\/cvql\/s\/([0-9a-f]{20,64})\/(cvql\.user\.js|tienich\.zip|tienich\.json)$/.exec(url.pathname);
      if (!m || m[1] !== (await kvGet(env, 'cvql_key'))) return new Response('Link không đúng hoặc đã đổi mã. Lấy link mới trong app › Menu › Cài đặt › CVQL.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      if (m[2] === 'tienich.json') return new Response(await MC.goi(env, url.origin, m[1], await H.lichKey(env), true), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
      if (m[2] === 'tienich.zip') return new Response(await MC.goi(env, url.origin, m[1], await H.lichKey(env)), { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="58250-AI-' + VO_VER + '.zip"', 'Cache-Control': 'no-store' } });
      const js = await kvGet(env, 'cvql_src');
      if (!js) return new Response('Chưa có script.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      const u = url.origin + url.pathname;
      return new Response(js.replace(/^(\/\/ @version .*)$/m, '$1\n// @updateURL    ' + u + '\n// @downloadURL  ' + u), { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' } });
    },
    /** Tiện ích Chrome báo nhịp, nhận quyền làm + cài đặt chung; {hoi:1} = script Tampermonkey hỏi có tiện ích đang làm không */
    'POST /api/cvql/may': async (env, req) => {
      const b = await maDung(env, req);
      // Bảng tiện ích: gán đơn chờ (gan), quét lại danh sách (quet), xem lệnh tới đâu (lenh). Đi chung hàng lệnh với app nên máy đang đứng chờ cũng bấm được
      if (b.gan || b.quet) {
        const by = clip((((await kvGet(env, 'cvql_may')) || {})[b.tu] || {}).ten || 'Máy tính', 40), q = await queue(env);
        const c = b.quet ? { id: 'r' + now().toString(36), t: 'ds', keys: [], by, at: now(), st: 'cho' } : await lenhGan(env, b.gan, by);
        q.push(c); await kvSet(env, 'cvql_q', q.slice(-40)); return { ok: true, id: c.id };
      }
      if (b.lenh) { const c = (await queue(env)).find(x => x.id === b.lenh); return { ok: true, c: c ? { st: c.st, ok: (c.ok || []).map(x => x.code), fail: c.fail || [], note: c.note || '' } : null }; }
      return MC.nhip(env, b);
    },
    /** Tiện ích trả kết quả đọc link quy trình công ty (src/quytrinh.js) */
    'POST /api/cvql/qt': async (env, req) => H.qt.nhan(env, await maDung(env, req)),
    'POST /api/cvql/kho': async (env, req) => MC.nap(env, await maDung(env, req)),
    /** Chọn máy chính / bỏ máy cũ */
    'POST /api/cvql/mayset': async (env, req) => { await session(env, req, 2); const b = await body(req); return b.giao !== undefined ? MC.giao(env, clip(b.giao, 20), '') : MC.chinh(env, b); },
    /** Ai đã chấm công hôm nay (đọc từ trang phân ca) */
    'POST /api/cvql/cham': async (env, req) => CC.nhan(env, await script(env, req)),
    /** Bật / tắt nhắc nhân viên chấm công */
    'POST /api/cvql/chamnhac': async (env, req) => { await session(env, req, 2); const b = await body(req); return CC.nhac(env, (Array.isArray(b.n) ? b.n : []).map(String).slice(0, 40), await staffNames(env)); },
    'POST /api/cvql/chamcfg': async (env, req) => { await session(env, req, 2); const b = await body(req); await kvSet(env, 'cham_cfg', { mo: b.mo ? 1 : 0 }); return { ok: true, mo: b.mo ? 1 : 0 }; },
    /* ---------- script gọi (mã X-Cvql-Key) ---------- */
    'POST /api/cvql/ping': async (env, req) => { await script(env, req); return { ok: true }; },
    /** Tin báo của script (xác nhận công, kết quả CVQL, đơn chưa gán, lỗi…) → chỉ ADMIN */
    'POST /api/cvql/msg': async (env, req) => {
      const b = await script(env, req);
      const t = gon(String(b.text || '').trim()); if (!t) fail(400, 'Tin trống.');
      const lines = t.split('\n'), head = lines.shift();
      // Kết quả CVQL: chỉ giữ dòng ✔/✖ của từng việc; Quỹ đã có tin riêng (/tien) nên bỏ khi thành công
      if (/Kết quả CVQL/i.test(head)) {
        const st = lines.filter(l => /^\s*[✔✖]/.test(l)).map(l => ({ ok: /^\s*✔/.test(l), t: l.replace(/^\s*[✔✖]\s*/, '').trim() }));
        const rest = st.filter(x => !(x.ok && /^Quỹ:/.test(x.t)));
        if (st.length && !rest.length) return { ok: true, skip: 1 };
        if (rest.length) {
          const bad = rest.filter(x => !x.ok);
          const title = bad.length ? 'CVQL lỗi: ' + bad.map(x => x.t).join(' · ') : 'CVQL xong: ' + rest.map(x => x.t).join(' · ');
          await toAdmin(env, title, bad.length ? rest.filter(x => x.ok).map(x => x.t).join('\n') : '', '/#tb', bad.length ? 0 : 1);
          return { ok: true };
        }
      }
      // Đơn chưa gán: chỉ reo khi có đơn mới hoặc còn dưới 1 giờ tới giờ giao; quét lại vẫn đơn cũ thì nằm trong app
      const im = b.type === 'unassigned' ? await donCu(env, t) : 0;
      // Đơn chưa gán: lấy danh sách script vừa gửi (/don) để tóm tắt
      if (b.type === 'unassigned') {
        const D = await kvGet(env, 'cvql_don'), L = D && now() - D.at < 5 * 60000 ? D.list : null;
        if (L && L.length) {
          const g = L.slice().sort((a, c) => (a.gio || '99').localeCompare(c.gio || '99'));
          const ds = g.slice(0, 4).map(o => (o.gio || '--:--') + ' ' + (phuong(o.addr) || o.code) + (o.nvb ? ' · NVBH ' + o.nvb : '')).join('\n') + (g.length > 4 ? '\n+' + (g.length - 4) + ' đơn' : '');
          await toAdmin(env, (/NHẮC/i.test(head) ? 'Nhắc chốt: ' : '') + L.length + ' đơn chưa gán', ds, '/#cvql', im);
          return { ok: true };
        }
      }
      const title = b.type === 'unassigned' ? head.replace(/^.*?(\d+) đơn chưa gán.*$/, '$1 đơn chưa gán') : head, body = lines.join('\n').trim();
      await toAdmin(env, title, body, b.type === 'unassigned' ? '/#cvql' : '/#tb', im || (/^Tổng kết/i.test(head) ? 1 : 0));
      return { ok: true };
    },
    /** Danh sách đơn chưa gán (đánh số) + NV đang ca của lần quét gần nhất */
    'POST /api/cvql/don': async (env, req) => {
      const b = await script(env, req);
      const list = (Array.isArray(b.list) ? b.list : []).slice(0, 200).map((o, i) => ({ n: i + 1, code: clip(o.code, 40), gio: clip(o.gio, 20), kx: clip(o.kx, 60), addr: clip(o.addr, 200), nvb: clip(o.nvb, 60), ld: clip(o.ld, 120) })).filter(o => o.code);
      const staff = (Array.isArray(b.staff) ? b.staff : []).slice(0, 80).map(s => ({ code: clip(s.code, 12), name: clip(s.name, 60), info: clip(s.info, 40) })).filter(s => s.code);
      await kvSet(env, 'cvql_don', { at: now(), kho: clip(b.kho, 10), list, staff });
      return { ok: true };
    },
    /** Đơn từng NV đang có (mọi đơn đã gán của lượt quét) */
    'POST /api/cvql/nvdon': async (env, req) => {
      const b = await script(env, req);
      const list = (Array.isArray(b.list) ? b.list : []).slice(0, 400).map(o => ({ code: clip(o.code, 40), nv: clip(o.nv, 12).replace(/\D/g, ''), nn: clip(o.nn, 60), gio: clip(o.gio, 10), ng: clip(o.ng, 8), kx: clip(o.kx, 60), addr: clip(o.addr, 200), x: o.x ? 1 : 0, tt: clip(o.tt, 80) })).filter(o => o.code && o.nv);
      await kvSet(env, 'cvql_nv', { at: now(), list });
      return { ok: true };
    },
    /** Script hỏi lệnh mới: trả lệnh đang chờ và đánh dấu "đang chạy" */
    'POST /api/cvql/poll': async (env, req) => {
      await script(env, req);
      const q = await queue(env), out = []; let doi = 0;
      q.forEach(c => {
        if (c.st !== 'cho') return; doi = 1;
        if (now() - c.at > CMD_MAX) { c.st = 'loi'; c.note = 'Quá 30 phút script không nhận lệnh (máy / trang Điều phối tắt?)'; return; }
        c.st = 'dang'; c.taken = now(); out.push(c);
      });
      if (doi) await kvSet(env, 'cvql_q', q);
      return { cmds: out, ver: (await kvGet(env, 'cvql_ver')) || '' };
    },
    /** Kết quả 1 lệnh. Gán đơn: báo NV được gán + ADMIN; bỏ đơn đã gán khỏi danh sách */
    'POST /api/cvql/res': async (env, req) => {
      const b = await script(env, req);
      const q = await queue(env), c = q.find(x => x.id === b.id);
      const ok = (Array.isArray(b.ok) ? b.ok : []).slice(0, 200), bad = (Array.isArray(b.fail) ? b.fail : []).slice(0, 200);
      if (c) { c.st = b.err ? 'loi' : b.retry ? 'dang' : bad.length && !ok.length ? 'loi' : 'xong'; c.done = now(); c.ok = (c.ok || []).concat(ok); c.fail = bad; c.note = clip(b.err || b.note, 300); }
      await kvSet(env, 'cvql_q', q);
      if (!ok.length && !bad.length) return { ok: true };
      const D = (await kvGet(env, 'cvql_don')) || { list: [] }, info = {};
      D.list.forEach(o => { info[o.code] = o; });
      const het = ok.concat(bad.filter(x => /không còn thấy đơn|đơn đã /.test(x.err || ''))).map(x => x.code);   // đơn người khác gán rồi, đã giao, đã huỷ cũng bỏ khỏi danh sách
      if (het.length) { D.list = D.list.filter(o => !het.includes(o.code)); await kvSet(env, 'cvql_don', D); }
      // Cộng ngay vào số đơn của người được gán, không đợi lượt quét sau
      const V = ok.length ? await donNv(env) : null;
      if (V) { const co = new Set(ok.map(x => x.code)); V.list = V.list.filter(o => !co.has(o.code)).concat(ok.map(x => { const o = info[x.code] || {}; return { code: clip(x.code, 40), nv: clip(x.staff, 12), nn: clip(x.name, 60), gio: o.gio || '', ng: '', kx: o.kx || '', addr: o.addr || '', x: 0 }; })); await kvSet(env, 'cvql_nv', V); }
      // NV được gán: mỗi người 1 tin, liệt kê giờ giao + mã đơn + địa chỉ
      const nm = await nameOf(env), per = {};
      ok.forEach(x => { (per[x.staff] = per[x.staff] || []).push(x); });
      for (const code of Object.keys(per)) {
        const n = nm(code); if (!n) continue;
        const ds = per[code].map(x => { const o = info[x.code] || {}; return (o.gio || '--:--') + ' ' + (phuong(o.addr) || x.code); });
        await toStaff(env, [n], ds.length === 1 && /^\d/.test(ds[0]) ? 'Đơn giao ' + ds[0].slice(0, 5) : 'Bạn có ' + ds.length + ' đơn giao', ds.length === 1 && /^\d/.test(ds[0]) ? ds[0].slice(6) : ds.sort().join('\n'));
      }
      const tn = c => nm(c) || ten((ok.find(x => x.staff === c) || {}).name) || c, ks = Object.keys(per);
      if (ok.length) await toAdmin(env, 'Đã gán ' + ok.length + ' đơn' + (ks.length === 1 ? ' cho ' + tn(ks[0]) : ''),
        (ks.length > 1 ? ks.map(c => tn(c) + ' ' + per[c].length).join(' · ') : '') +
        (ks.some(c => !nm(c)) ? (ks.length > 1 ? '\n' : '') + 'Chưa có tài khoản app: ' + ks.filter(c => !nm(c)).map(tn).join(', ') : ''), '', 1);
      if (bad.length) await toAdmin(env, 'Gán lỗi ' + bad.length + ' đơn', bad.map(x => x.code + ': ' + x.err).join('\n'));
      return { ok: true };
    },
    /** Kiểm quỹ: báo riêng từng NV đang giữ tiền (ADMIN đã có bảng tổng hợp trong tin kết quả CVQL) */
    'POST /api/cvql/tien': async (env, req) => {
      const b = await script(env, req), nm = await nameOf(env);
      const hs = (Array.isArray(b.holders) ? b.holders : []).slice(0, 100);
      const miss = [], auto = now() - ((await kvGet(env, 'b4_quy_last')) || 0) < 15 * 60000;   // lượt kiểm quỹ tự động theo ca (b4.js)
      let day = null, tm = 0; const cuT = Object.fromEntries((((await kvGet(env, 'cvql_tien')) || {}).holders || []).filter(h => h.app).map(h => [h.app, h]));
      if (auto) { const t = nowInfo_(); day = await rosterDay(env, t.date); tm = t.min; }
      const ended = n => !day || !day[n] || !day[n].ranges.length || Math.max(...day[n].ranges.map(x => x[1])) <= tm + 15;   // sắp hết ca trong 15 phút (kiểm 14:45, 21:45) cũng nhắc nộp trước khi về
      hs.forEach(h => { const m = /^\s*(\d{3,10})\s*[-–:]/.exec(String(h.name || '')); h.app = nm(String(h.code || '').trim() || (m && m[1])); });
      // Từ 21:00: thu ngân gom tiền cả nhóm giữ là đúng, không nhắc bạn đó; các bạn khác nộp về bạn đó
      const giu = nowInfo_().min >= QUY_TOI ? giuQuy(hs, (((await kvGet(env, 'cca_cfg')) || {}).nguoi || {}).tn, day || await rosterDay(env, nowInfo_().date)) : '';
      for (const h of hs) {
        // Bảng kiểm quỹ không có cột mã riêng: mã nằm đầu tên "11248 - Nguyễn Thị Bích Nhung"
        const m = /^\s*(\d{3,10})\s*[-–:]\s*(.*)$/.exec(String(h.name || ''));
        if (!String(h.code || '').trim() && m) { h.code = m[1]; h.name = m[2]; }
        h.app = nm(h.code);
        if (!h.app) { miss.push(ten(h.name)); continue; }
        if (h.app === giu || !ended(h.app)) continue;
        const c = cuT[h.app]; if (c && c.nid && now() - (c.nat || 0) < 40 * 60000) { h.nid = c.nid; h.nat = c.nat; continue; }   // vừa nhắc chưa tới 40 phút: không reo thêm
        const r = await notify(env, { kind: 'quy', title: 'Đang giữ ' + tien(h.amt), body: 'Nộp về thu ngân' + (giu ? ' ' + giu : '') + ' trước khi về', url: '/#tb', admin: false, staff: [h.app], force: true, thay: 'Đang giữ ' });
        if (r && r.id) { h.nid = r.id; h.nat = now(); }
      }
      {   // ai nộp hết rồi thì thẻ "Đang giữ" tự xong
        const con = new Set(hs.map(h => h.app).filter(n => n !== giu)), Q = ((await env.DB.prepare("SELECT id,to_staff s FROM notifs WHERE at>? AND kind='quy' AND substr(title,1,9)='Đang giữ '").bind(now() - 864e5).all()).results || []).map(x => ({ i: x.id, n: x.s.slice(1, -1) })).filter(x => !con.has(x.n));
        if (Q.length) await env.DB.prepare("INSERT INTO nstat(nid,who,seen,done) SELECT json_extract(value,'$.i'),json_extract(value,'$.n'),?1,?1 FROM json_each(?2) WHERE true ON CONFLICT(nid,who) DO UPDATE SET done=COALESCE(nstat.done,excluded.done)").bind(now(), JSON.stringify(Q)).run();
      }
      await kvSet(env, 'cvql_tien', { at: now(), holders: hs, total: +b.total || 0 });
      if (hs.length && !auto) {
        const g = hs.slice().sort((a, c) => (+c.amt || 0) - (+a.amt || 0)), tot = +b.total || hs.reduce((a, h) => a + (+h.amt || 0), 0);
        await toAdmin(env, hs.length + ' NV giữ ' + tien(tot),
          g.slice(0, 3).map(h => (h.app || ten(h.name)) + ' ' + tien(h.amt).replace(' tr', '')).join(' · ') + (g.length > 3 ? ' · +' + (g.length - 3) + ' người' : '') +
          (miss.length ? '\nChưa có tài khoản app: ' + miss.join(', ') : ''), '/#quy', Math.abs(nowInfo_().min - 1290) <= 15 || giu && hs.length === 1 ? 1 : 0);   // lượt cuối ngày 21:30: 21:45 còn kiểm lại, 22:05 có trong báo cáo
      }
      return { ok: true, miss };
    },

    /* ---------- ADMIN trong app ---------- */
    'GET /api/cvql': async (env, req, url) => {
      await session(env, req, 2);
      const k = await key(env), V = await donNv(env);
      if (V) { const nm = await nameOf(env), t = V.ten = {}; V.list.forEach(o => { const n = nm(o.nv); if (n) t[o.nv] = n; }); }
      return {
        nv: V,
        don: (await kvGet(env, 'cvql_don')) || null, q: (await queue(env)).slice(-15).reverse(), seen: (await kvGet(env, 'cvql_seen')) || 0,
        tien: (await kvGet(env, 'cvql_tien')) || null, link: url.origin + '/?cvql=' + k,
        cai: url.origin + '/api/cvql/s/' + k + '/cvql.user.js', ver: (await kvGet(env, 'cvql_ver')) || '', cham: (await CC.cfg(env)).mo, may: await MC.xem(env), giao: await MC.giaoOf(env), mql: await MC.ql(env), vo: VO_VER, chamAt: ((await kvGet(env, 'cham_ngay')) || {}).at || 0
      };
    },
    /** Chi tiết kiểm quỹ gần nhất + NV đã xem tin chưa */
    'GET /api/cvql/quy': async (env, req) => {
      await session(env, req, 2);
      const t = (await kvGet(env, 'cvql_tien')) || null;
      if (t) {
        const ids = t.holders.map(h => h.nid).filter(Boolean);
        const seen = {};
        if (ids.length) ((await env.DB.prepare('SELECT nid, seen FROM nstat WHERE seen IS NOT NULL AND nid IN (' + ids.map(() => '?').join(',') + ')').bind(...ids).all()).results || []).forEach(r => { seen[r.nid] = r.seen; });
        t.holders.forEach(h => { if (h.nid) h.seen = seen[h.nid] || 0; });
        // Trong ca / ngoài ca tính theo giờ đang xem, không phải lúc kiểm quỹ
        const n = nowInfo_(), day = await rosterDay(env, n.date), so = h => String(h.code || '').replace(/\D/g, '');
        const ma = await rosterCodes(env, n.date, [...new Set(t.holders.filter(h => !day[h.app]).map(so).filter(Boolean))].slice(0, 90));
        t.holders.forEach(h => { const d = day[h.app]; h.ca = d && d.c === 'ST' ? { in: 0, t: 'ST khác hôm nay' } : caNow(d ? d.ranges : ma[so(h)], n.min); });
        t.gio = n.hm;
      }
      return { tien: t };
    },
    'POST /api/cvql/key': async (env, req, url) => { await session(env, req, 2); const k = await key(env, true); return { link: url.origin + '/?cvql=' + k, cai: url.origin + '/api/cvql/s/' + k + '/cvql.user.js' }; },
    /** Gán đơn: codes = mã đơn, staff = mã NV */
    'POST /api/cvql/gan': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), c = await lenhGan(env, b, s.role === 'admin' ? 'ADMIN' : s.name), q = await queue(env);
      q.push(c);
      await kvSet(env, 'cvql_q', q.slice(-40));
      return { ok: true, q: q.slice(-15).reverse() };
    },
    /** Chạy việc CVQL từ xa (keys: cong, tien, maycu) hoặc quét lại đơn chưa gán (ds) */
    'POST /api/cvql/run': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req);
      const keys = (Array.isArray(b.keys) ? b.keys : []).filter(k => ['cong', 'tien', 'maycu'].indexOf(k) >= 0);
      if (!b.ds && !keys.length) fail(400, 'Chưa chọn việc.');
      const q = await queue(env);
      q.push({ id: 'r' + now().toString(36), t: b.ds ? 'ds' : 'run', keys, by: s.role === 'admin' ? 'ADMIN' : s.name, at: now(), st: 'cho' });
      await kvSet(env, 'cvql_q', q.slice(-40));
      return { ok: true, q: q.slice(-15).reverse() };
    }
  };
}
