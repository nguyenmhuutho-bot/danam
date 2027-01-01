// 📊 DASHBOARD 1896 (20/12): chuyển trang "Dashboard 1896" (trang Claude) vào app.
// Dữ liệu = bảng D1 dash_doc (mỗi tài liệu cũ meta/…, nhanVien/<mã>, thiDuaNV/<mã>, phien/<id> là 1 dòng).
// Đọc ảnh ĐMXwork bằng Gemini (key chỉ nằm trong D1, nhập ở Dashboard › Target NV › Cài đặt đọc ảnh).
// Quyền: ADMIN (cấp 2) thấy + sửa hết. NV / Leader chỉ nhận số tổng siêu thị + số của chính mình + hạng của mình.
import { appNameOf } from './lich.js';
import { Ctx } from './gas/core.js';
import * as google from './google.js';
import { dsMwg } from './mwgds.js';

const now = () => Date.now();
const PATH_OK = /^(meta|nhanVien|thiDuaNV|phien)\/[\w.-]{1,80}$/;
const NV_META = ['meta/info', 'meta/luyKeST', 'meta/thiDuaLuyKe'];   // NV được xem (số chung của siêu thị)
const MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview'];
const LITE = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Mã các nhân viên đang hiện trong Số liệu (Set), null = chưa có ai. Bảng số chỉ gồm các bạn này, KHÔNG có quản lý, trưởng ca (anh yêu cầu 28/12). */
export async function maHien(env) {
  const r = (await env.DB.prepare("SELECT path FROM dash_doc WHERE del=0 AND path>='nhanVien/' AND path<'nhanVien0' AND COALESCE(json_extract(d,'$.hien'),1)<>0").all()).results || [];
  return r.length ? new Set(r.map(x => x.path.slice(9))) : null;
}
/** Mã NV MWG → tên tài khoản app (NV siêu thị, không gồm PG). Tự ghép theo lịch MWG, ADMIN sửa tay được (kv ma_nv). */
export async function maMap(env, staffNames, kvGet) {
  const names = await staffNames(env), pg = (await kvGet(env, 'pg_cfg')) || {};
  const rows = await dsMwg(env);
  const m = {};
  rows.forEach(r => { const n = appNameOf(names, r.user, r.name); if (n && !pg[n]) m[String(r.user)] = n; });
  const ov = (await kvGet(env, 'ma_nv')) || {};
  Object.keys(ov).forEach(ma => { if (ov[ma] && names.indexOf(ov[ma]) >= 0) { Object.keys(m).forEach(k => { if (m[k] === ov[ma]) delete m[k]; }); m[ma] = ov[ma]; } else delete m[ma]; });
  return m;
}

/* ---------- xếp hạng (giống trang: hạng % dự kiến, hạng DT, hạng thi đua, hạng MLN) ---------- */
function hangCua(docs, ma) {
  const L = docs['meta/luyKeST'] || {};
  const nv = Object.keys(docs).filter(p => p.startsWith('nhanVien/')).map(p => Object.assign({ ma: p.slice(9) }, docs[p])).filter(v => v && v.hien !== false);
  const tgOf = v => v.targetDT != null ? v.targetDT : (L.targetMoiNV != null ? L.targetMoiNV : null);
  const pDK = v => { const t = tgOf(v); if (t && v.dtDuKien != null) return Math.round(v.dtDuKien / t * 100); return v.target != null ? v.target : null; };
  const ls = nv.map(v => ({ v, p: pDK(v) })).sort((a, b) => ((b.p == null ? -1e9 : b.p) - (a.p == null ? -1e9 : a.p)) || ((b.v.dt || 0) - (a.v.dt || 0)));
  let hDK = null; ls.forEach((o, i) => { o.h = (i > 0 && o.p === ls[i - 1].p) ? ls[i - 1].h : i + 1; if (o.v.ma === ma) hDK = o.h; });
  const co = nv.filter(v => v.dt != null);
  const rk = key => { const a = co.slice().sort((x, y) => { const p = key(x), q = key(y); if (p == null && q == null) return 0; if (p == null) return 1; if (q == null) return -1; return q - p; });
    const i = a.findIndex(v => v.ma === ma); return i < 0 || key(a[i]) == null ? null : i + 1; };
  const team = teamCua(docs, nv, tgOf, pDK);
  const hTD = team.td.findIndex(x => x.ma === ma);
  return {
    ma, n: co.length, nHien: ls.length, hangDK: hDK,
    hangDT: rk(v => v.dt), hangTD: hTD >= 0 ? hTD + 1 : rk(v => v.monDat == null ? null : v.monDat * 1e6 + (v.dt || 0)), hangML: rk(v => v.pctMLN),
    team: team.ls
  };
}
/** Tên môn trên ảnh cá nhân → đúng tên môn trong danh sách siêu thị (st), không khớp chắc thì null */
export const ck = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/tin dung/g, 'td').replace(/\bva\b/g, ' ').replace(/[^a-z0-9]+/g, '');
export const khopMon = st => t => { const k = ck(t); const e = st.find(x => ck(x) === k); if (e) return e; if (k.length < 4) return null; const ds = st.filter(x => { const m = ck(x); return m.includes(k) || k.includes(m); }); if (ds.length === 1) return ds[0]; const gan = ds.length || k.length < 10 ? [] : st.filter(x => lechChu(ck(x), k) <= Math.floor(k.length * 0.12)); return gan.length === 1 ? gan[0] : null; };
/** % target thi đua của 1 bạn: đặt riêng (targetTD) hoặc phần chia đều L.tdMac. L.tdMac trống (số trước 01/2027) = 100. Giống pctTD trong dash.html */
export const ptd = (L, v) => !L || L.tdMac == null ? 100 : v && +v.targetTD > 0 ? +v.targetTD : +L.tdMac;
/** 1 môn của 1 bạn: r = dòng thi đua ST [tên, loại, sao, lũy kế, target], n = số NV → {chung: target chia đều, tg: target của bạn đó, he: nhân vào % trên ảnh}. Giống tgTD, heTD trong dash.html */
export function monTD(r, n, p) {
  const t = r && r[4] != null && r[4] !== '' ? +r[4] : 0, sl = String((r || [])[1] || '').toUpperCase() === 'SL', f = x => !(t > 0) || !n ? 0 : sl ? Math.max(1, Math.round(t / n * x / 100)) : t / n * x / 100, chung = f(100), tg = f(p);
  return { chung, tg, he: chung > 0 && tg > 0 ? chung / tg : 100 / p };
}
/** Số chữ lệch giữa 2 tên (AI đọc "Tủ Hút Âm" thay cho "Hút Âm") */
function lechChu(a, b) { let d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(d[j] + 1, n[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = n; } return d[b.length]; }
/* Bảng tổng cả team cho NV (chỉ số tổng): tên, DT, target, % dự kiến, số môn thi đua đạt/gần/báo động.
   Thi đua ghép về danh sách môn ST (ảnh NV hay tách 1 môn thành nhiều mảnh); môn chưa có số = 0%. */
function teamCua(docs, nv, tgOf, pDK) {
  const L = docs['meta/luyKeST'] || {}, q = L.quyThoiGian || {}, he = q.ngay ? (q.tong || 30) / q.ngay : 1;
  const stD = docs['meta/thiDuaLuyKe'];
  const st = (stD && Array.isArray(stD.rows) ? stD.rows : []).map(r => String(r[0] || '')).filter(Boolean);
  const khop = khopMon(st), hang = {}, soNV = +L.soNV || nv.length || 1; (stD && Array.isArray(stD.rows) ? stD.rows : []).forEach(r => { hang[String(r[0] || '')] = r; });
  const ls = nv.filter(v => v.dt != null).map(v => {
    const T = docs['thiDuaNV/' + v.ma]; let td = null;
    if (T && Array.isArray(T.rows)) {
      const mp = new Map(), p = ptd(L, v);
      T.rows.forEach(x => { const n = st.length ? khop(x[0]) : String(x[0] || ''); if (n && !mp.has(n) && x[1] != null) mp.set(n, +x[1] * he * (hang[n] ? monTD(hang[n], soNV, p).he : 1)); });
      if (st.length) st.forEach(x => { if (!mp.has(x)) mp.set(x, 0); });
      const a = [...mp.values()];
      td = { dat: a.filter(x => x >= 100).length, gan: a.filter(x => x >= 70 && x < 100).length, n: a.length };
      td.bd = td.n - td.dat - td.gan;
    }
    return { ma: v.ma, ten: v.ten || v.ma, dt: v.dt, tg: tgOf(v), dk: v.dtDuKien != null ? v.dtDuKien : Math.round(v.dt * he), p: pDK(v), td };
  });
  const tdK = x => x.td ? x.td.dat * 1e8 + x.td.gan * 1e5 + (x.dt || 0) : -1;
  return { ls, td: ls.slice().sort((a, b) => tdK(b) - tdK(a)) };
}

export function dashRoutes(H) {
  const { session, body, kvGet, kvSet, staffNames, fail } = H;

  async function allDocs(env, since) {
    const r = (await env.DB.prepare('SELECT path,d,at,del FROM dash_doc WHERE at>?').bind(since || 0).all()).results || [];
    return r;
  }
  async function meMa(env, s) {
    if (s.level >= 2) return '';
    const m = await maMap(env, staffNames, kvGet);
    return Object.keys(m).find(k => m[k] === s.name) || '';
  }

  /** Gọi Gemini: ảnh + câu lệnh → JSON. Tắt "suy nghĩ" cho nhanh. Hết lượt (429) → đổi ngay sang model khác
   *  (mỗi model có hạn mức riêng); hết cả lượt mới chờ. lite = việc nhẹ (nhận loại ảnh) dùng model nhẹ trước; lite = 2: CHỈ model nhẹ (chừa lượt flash cho Dashboard). */
  async function gemini(env, prompt, img, mime, lite, manh) {
    const key = await kvGet(env, 'gemini_key');
    if (!key) fail(400, 'Chưa có Gemini API key. ADMIN nhập ở Dashboard › Target NV › Cài đặt đọc ảnh.');
    const pick = await kvGet(env, 'gemini_model');
    const list = lite === 2 ? LITE : lite ? LITE.concat([pick], MODELS) : [pick].concat(MODELS, LITE);
    const models = list.filter((m, i, a) => m && a.indexOf(m) === i);
    const parts = []; if (img) parts.push({ inline_data: { mime_type: mime || 'image/png', data: img } }); (manh || []).forEach(d => parts.push({ inline_data: { mime_type: 'image/jpeg', data: d } }));
    parts.push({ text: prompt + (manh && manh.length ? '\nẢnh 1 là toàn bộ. ' + manh.length + ' ảnh sau là chính ảnh đó cắt ngang từ trên xuống, phóng to, mép chồng nhau một ít: đọc số ở các ảnh sau cho rõ, dòng nào nằm ở 2 ảnh thì chỉ trả 1 lần.' : '') });
    const think = m => /2\.5/.test(m) ? (/lite/.test(m) ? null : { thinkingBudget: 0 }) : { thinkingLevel: 'minimal' };
    const bad = {}, noThink = {};
    let last = '', delay = 0;
    for (let vong = 0; vong < 3; vong++) {
      if (vong) await sleep(Math.min(20, delay || 5) * 1000);
      delay = 0;
      for (const model of models) {
        if (bad[model]) continue;
        const gc = { temperature: 0, responseMimeType: 'application/json' };
        const th = noThink[model] ? null : think(model); if (th) gc.thinkingConfig = th;
        let r;
        try {
          r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc }),
            signal: AbortSignal.timeout(/lite/.test(model) ? 60000 : 40000)   // Google quá tải: chờ tối đa 40 giây rồi đổi model
          });
        } catch (e) { last = 'Gemini ' + model + ' trả lời quá chậm'; bad[model] = 1; continue; }
        const t = await r.text();
        if (r.ok) {
          let j; try { j = JSON.parse(t); } catch { last = 'Gemini trả về lỗi định dạng'; continue; }
          const ps = (((j.candidates || [])[0] || {}).content || {}).parts || [];
          const s = ps.filter(p => p.text && !p.thought).map(p => p.text).join('').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
          try { return { r: JSON.parse(s), model }; } catch { last = 'Gemini không trả về JSON hợp lệ'; continue; }
        }
        if (r.status === 400 && th && /thinking/i.test(t)) { noThink[model] = 1; vong--; delay = 0.01; break; }   // model không nhận cài đặt "suy nghĩ" → gọi lại không kèm
        if (r.status === 400 || r.status === 403) {
          if (/API key|API_KEY|permission/i.test(t)) fail(400, 'Gemini API key không đúng hoặc chưa bật. Kiểm tra lại ở Cài đặt đọc ảnh.');
          last = 'Gemini ' + r.status + ': ' + t.slice(0, 160); bad[model] = 1; continue;
        }
        if (r.status === 404) { last = 'Không có model ' + model; bad[model] = 1; continue; }
        last = 'Gemini ' + r.status + (r.status === 429 ? ' (hết lượt miễn phí trong phút)' : '');
        const m = /"retryDelay":\s*"(\d+)/.exec(t); if (m) delay = Math.max(delay, +m[1] + 1);
      }
    }
    fail(502, last || 'Không gọi được Gemini');
  }

  return {
    _gemini: gemini,
    /** Đồng bộ: ADMIN nhận mọi thay đổi sau mốc since; NV nhận trọn phần được xem (đã lọc + hạng của mình). */
    'GET /api/dash/sync': async (env, req, url) => {
      const s = await session(env, req);
      if (s.level >= 2) {
        const since = Number(url.searchParams.get('since')) || 0;
        const r = await allDocs(env, since);
        return { admin: true, now: now(), full: !since, docs: r.map(x => ({ p: x.path, d: x.del ? null : JSON.parse(x.d) })), me: '' };
      }
      const ma = await meMa(env, s);
      const r = (await allDocs(env, 0)).filter(x => !x.del);
      const docs = {}; r.forEach(x => { docs[x.path] = JSON.parse(x.d); });
      const out = [];
      NV_META.forEach(p => { if (docs[p]) out.push({ p, d: p === 'meta/info' ? { tenSieuThi: docs[p].tenSieuThi, maUser: docs[p].maUser, capNhatLuc: docs[p].capNhatLuc } : docs[p] }); });
      if (ma) {
        if (docs['nhanVien/' + ma]) out.push({ p: 'nhanVien/' + ma, d: docs['nhanVien/' + ma] });
        if (docs['thiDuaNV/' + ma]) out.push({ p: 'thiDuaNV/' + ma, d: docs['thiDuaNV/' + ma] });
        out.push({ p: 'meta/hangToi', d: hangCua(docs, ma) });
      }
      return { admin: false, now: now(), full: true, docs: out, me: ma, name: s.name };
    },

    /** Ghi / xoá tài liệu (chỉ ADMIN). ops: [{p, d}] — d = null là xoá */
    'POST /api/dash/write': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req), ops = Array.isArray(b.ops) ? b.ops : [];
      if (!ops.length || ops.length > 200) fail(400, 'Không có gì để ghi.');
      const t = now(), st = [], ds = ops.some(o => o && o.d && /^nhanVien\//.test(String(o.p || ''))) ? await dsMwg(env).catch(() => []) : [];
      for (const o of ops) {
        const p = String(o.p || '');
        if (!PATH_OK.test(p)) fail(400, 'Đường dẫn không hợp lệ: ' + p);
        // AI đọc dấu trong tên mỗi lần một kiểu (Thuỷ, Thuỳ, Thuý): cùng tên thì viết theo lịch làm việc MWG
        if (o.d && o.d.ten && p.startsWith('nhanVien/')) { const x = ds.find(r => 'nhanVien/' + r.user === p); if (x && x.ht && ck(x.ht) === ck(o.d.ten)) o.d.ten = x.ht; }
        const d = o.d == null ? null : JSON.stringify(o.d);
        if (d && d.length > 900000) fail(400, 'Dữ liệu quá lớn: ' + p);
        st.push(env.DB.prepare('INSERT INTO dash_doc(path,d,at,del) VALUES(?,?,?,?) ON CONFLICT(path) DO UPDATE SET d=excluded.d, at=excluded.at, del=excluded.del')
          .bind(p, d || '{}', t, d ? 0 : 1));
      }
      // phiên đọc ảnh cũ hơn 20 ngày: xoá hẳn cho nhẹ
      st.push(env.DB.prepare("DELETE FROM dash_doc WHERE path LIKE 'phien/%' AND at<?").bind(t - 20 * 864e5));
      await env.DB.batch(st);
      return { at: t };
    },

    /** Đọc ảnh: {prompt, img: base64, mime} → {r: JSON} (chỉ ADMIN) */
    'POST /api/dash/ai': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      const prompt = String(b.prompt || '');
      if (!prompt) fail(400, 'Thiếu câu lệnh.');
      const manh = (Array.isArray(b.manh) ? b.manh : []).slice(0, 4).map(String);
      if (String(b.img || '').length + manh.reduce((s, x) => s + x.length, 0) > 18e6) fail(400, 'Ảnh quá lớn.');
      return gemini(env, prompt, b.img ? String(b.img) : '', String(b.mime || 'image/png'), !!b.lite, manh);
    },
    /** Mã + tên người của siêu thị theo lịch làm việc: ảnh có mã lạ thì hỏi, không tự thêm người */
    'GET /api/dash/ds': async (env, req) => { await session(env, req, 2); return { ds: (await dsMwg(env)).map(r => ({ ma: String(r.user), ten: r.ht })) }; },

    /** Cài đặt đọc ảnh + ghép tài khoản (chỉ ADMIN) */
    'GET /api/dash/cfg': async (env, req) => {
      await session(env, req, 2);
      const names = await staffNames(env), pg = (await kvGet(env, 'pg_cfg')) || {};
      return {
        hasKey: !!(await kvGet(env, 'gemini_key')), model: (await kvGet(env, 'gemini_model')) || '', models: MODELS,
        map: await maMap(env, staffNames, kvGet), names: names.filter(n => !pg[n]),
        google: !!(await google.googleInfo(env.DB)).connected
      };
    },
    'POST /api/dash/cfg': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      if (b.key !== undefined) {
        const k = String(b.key || '').trim();
        if (!k) await env.DB.prepare("DELETE FROM kv WHERE k='gemini_key'").run();
        else { if (!/^[\w.-]{30,}$/.test(k)) fail(400, 'Gemini API key không đúng dạng (chuỗi dài bắt đầu bằng AIza…).'); await kvSet(env, 'gemini_key', k); }
      }
      if (b.model !== undefined) {
        const m = String(b.model || '').trim();
        if (m && !/^[\w.-]{3,60}$/.test(m)) fail(400, 'Tên model không hợp lệ.');
        if (m) await kvSet(env, 'gemini_model', m); else await env.DB.prepare("DELETE FROM kv WHERE k='gemini_model'").run();
      }
      if (b.link) {   // {ma, name}: ghép mã NV ↔ tài khoản app ('' = bỏ ghép tay, về tự ghép)
        const ma = String(b.link.ma || '').trim(), name = String(b.link.name || '');
        if (!/^\d{3,10}$/.test(ma)) fail(400, 'Mã NV không hợp lệ.');
        if (name && (await staffNames(env)).indexOf(name) < 0) fail(400, 'Không có tài khoản ' + name);
        const ov = (await kvGet(env, 'ma_nv')) || {};
        if (name) { Object.keys(ov).forEach(k => { if (ov[k] === name) delete ov[k]; }); ov[ma] = name; } else delete ov[ma];
        await kvSet(env, 'ma_nv', ov);
      }
      if (b.test) { const x = await gemini(env, 'Trả lời đúng JSON {"ok":true}', '', ''); return { ok: true, model: x.model }; }
      return { ok: true, map: await maMap(env, staffNames, kvGet) };
    },

    /** Gửi bot LINE: tạo file trong thư mục Drive nhận số (bot #doso của GAS 58250 đọc). {folder, name, mime, b64 | text} */
    'POST /api/dash/drive': async (env, req) => {
      await session(env, req, 2);
      const b = await body(req);
      const folder = (await new Ctx(env).prop('DOSO_FOLDER')) || String(b.folder || ''), name = String(b.name || '');
      if (!/^[\w-]{10,}$/.test(folder)) fail(400, 'ID thư mục không đúng.');
      if (!/^doso__[\w.-]{3,120}$/.test(name)) fail(400, 'Tên file không hợp lệ.');
      let bytes;
      if (b.b64) { const bin = atob(String(b.b64)); bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); }
      else bytes = new TextEncoder().encode(String(b.text || ''));
      if (bytes.length > 8e6) fail(400, 'File quá lớn.');
      try { return { id: await google.upload(new Ctx(env), folder, name, String(b.mime || 'application/octet-stream'), bytes) }; }
      catch (e) { const m = String(e.message || e); fail(/404|not ?found|parent/i.test(m) ? 404 : 502, /404|not ?found/i.test(m) ? 'not found: không thấy thư mục nhận số' : m); }
    }
  };
}
