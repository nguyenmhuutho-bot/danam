// Công nợ (23/12, app 4.41.0): đơn đã xuất hàng mà chưa thu đủ tiền, tự đọc từ Google Sheet công nợ hệ thống (chỉ đọc).
// Bảng D1 (migration 0021): cn_don, cn_anh. kv: cn_cfg {id, gid} link sheet · cn_st lần đọc gần nhất · cn_ngay tin đã gửi trong ngày.
// Sheet có tên khách của toàn hệ thống: KHÔNG ghi link sheet vào code (repo công khai), quản lý dán link trong app.
// Hoàn tất = NV nộp ảnh bill + đơn hết trong sheet. Quá 24 giờ từ lúc xuất = báo động khẩn NV + quản lý. Không tự ghi vi phạm.
import { Ctx, nowInfo_ } from './gas/core.js';
import { maMap } from './dash.js';
import { rosterDay } from './roster.js';
import * as google from './google.js';

const MA_ST = '01896', KHO = /(^|\D)0?7 Lê Văn Hiến/i, DON_RE = /^\d{5}SO\d{11}$/;
const GIO = 3600e3, NGAY = 864e5, MAX_ANH = 6, CHO_YEN = 4 * 60000, NHAC = 15 * 60000;
const now = () => Date.now();
const clean = (s, n) => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const vn = ms => new Date(ms + 7 * GIO).toISOString();
const dmOf = ms => vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7);
const gioY = ms => vn(ms).slice(11, 16) + ' ' + dmOf(ms) + '/' + vn(ms).slice(0, 4);
const hanT = ms => vn(ms).slice(11, 16) === '00:00' ? 'hạn hết ngày ' + dmOf(ms - 1) : 'hạn ' + vn(ms).slice(11, 16) + ' ' + dmOf(ms);
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const dot = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
const js = s => { try { const a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const tong = L => L.reduce((a, v) => a + v.no, 0);
const maOf = s => (/^\s*(\d{3,10})(?!\d)/.exec(String(s || '')) || [])[1] || '';

/** Số tiền: 7791000 hoặc "7.791.000" */
const soOf = v => typeof v === 'number' ? Math.round(v) : +String(v || '').replace(/\D/g, '') || 0;
/** Ngày xuất: số ngày của Google Sheet, "22-12-26", "22-12-2026" hoặc "15/12/2026 14:38" → {t: ms, gio: có ghi giờ không} */
export function ngayXuat(v) {
  if (typeof v === 'number' && v > 40000 && v < 80000) return { t: Math.round((v - 25569) * 1440) * 60000 - 7 * GIO, gio: Math.abs(v - Math.round(v)) > 1e-6 };
  const m = /(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(String(v || '')); if (!m) return { t: 0, gio: false };
  const t = Date.UTC(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) - 7 * GIO;
  return { t: isNaN(t) ? 0 : t, gio: !!m[4] };
}
/** Mốc quá 24 giờ. Sheet thường chỉ ghi ngày, không ghi giờ: khi đó tính từ hết ngày xuất để không báo oan. */
export const hanOf = (x, dau) => x.t ? x.t + (x.gio ? NGAY : 2 * NGAY) : dau + NGAY;
/** "Công nợ update đến 15h ngày 23/12/2026…" → ms (không đọc được thì 0) */
export function mocOf(s) {
  const d = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(String(s || '')); if (!d) return 0;
  const h = /(\d{1,2})\s*(?:h|g|giờ|:)\s*(\d{2})?(?![\d/])/i.exec(String(s).replace(d[0], ' '));
  return Date.UTC(+d[3], d[2] - 1, +d[1], h ? Math.min(+h[1], 24) : 23, h ? +(h[2] || 0) : 59) - 7 * GIO;
}
/** Bảng của sheet → {tieu, ts, rows}. Tìm cột theo TÊN cột nên sheet chèn / đổi chỗ cột vẫn đọc đúng; không thấy đủ cột thì null. */
export function docSheet(V) {
  const f = s => clean(s, 60).toLowerCase(), i = (V || []).slice(0, 10).findIndex(r => (r || []).some(c => /^mã (yêu cầu|yc) xuất/.test(f(c))));
  if (i < 0) return null;
  const H = V[i].map(f), at = re => H.findIndex(h => re.test(h));
  const c = { mdh: at(/^mã (yêu cầu|yc) xuất/), khach: at(/^tên khách/), xuat: at(/^ngày xuất/), no: at(/^còn nợ/), kho: at(/^kho/), giao: at(/^nhân viên giao/), thu: at(/^người thu/), nhac: at(/^ghi chú/) };
  if (c.no < 0 || c.kho < 0 || c.giao < 0) return null;
  const tieu = clean((V.slice(0, i).flat().find(x => /\d{1,2}[/-]\d{1,2}[/-]\d{4}/.test(String(x || '')))) || '', 200), g = (r, k) => c[k] < 0 ? '' : r[c[k]], seen = {};
  const rows = V.slice(i + 1).map(r => ({ mdh: clean((r || [])[c.mdh], 40).toUpperCase(), khach: clean(g(r, 'khach'), 80), xuat: ngayXuat(g(r, 'xuat')), no: soOf(g(r, 'no')), kho: clean(g(r, 'kho'), 80), giao: clean(g(r, 'giao'), 80), thu: clean(g(r, 'thu'), 80), nhac: clean(g(r, 'nhac'), 160) }))
    .filter(r => DON_RE.test(r.mdh) && r.no > 0 && !seen[r.mdh] && (seen[r.mdh] = 1));
  return { tieu, ts: mocOf(tieu), rows };
}
/** Đơn của siêu thị mình: mã đơn 01896, kho 7 Lê Văn Hiến, hoặc NV của mình giao / thu tiền */
export const cuaMinh = (r, ma) => r.mdh.startsWith(MA_ST) || KHO.test(r.kho) || !!ma[maOf(r.giao)] || !!ma[maOf(r.thu)];
/** Người phụ trách: NV giao hàng, trống hoặc không phải người của mình thì lấy người thu tiền */
export function nvOf(r, ma) {
  const a = ma[maOf(r.giao)], b = ma[maOf(r.thu)];
  return a ? { nv: a, nvt: r.giao } : b ? { nv: b, nvt: r.thu } : { nv: '', nvt: r.giao || r.thu };
}

export function cnRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const byOf = s => s.role === 'admin' ? 'ADMIN' : s.name;
  const isPg = async (env, n) => !!n && !!((await kvGet(env, 'pg_cfg')) || {})[n];
  const them = (ls, s) => (ls ? ls + '\n' : '') + gioY(now()) + ' ' + s;
  const quaHan = v => v.st === 'mo' && !v.het && now() >= v.han;
  /** Đúng mẫu anh yêu cầu: mã đơn - mã NV - họ tên - số tiền */
  const dong = v => v.mdh + ' - ' + (v.nvt || 'Chưa rõ NV giao') + ' - ' + dot(v.no);
  const noi = v => [v.mdh, v.khach, v.xuat ? 'xuất ' + dmOf(v.xuat) : ''].filter(Boolean).join(' · ');
  const nhieu = (L, f, n) => L.slice(0, n).map(f).join('\n') + (L.length > n ? '\nvà ' + (L.length - n) + ' đơn nữa' : '');
  const url = L => '/#cn' + (L.length === 1 ? '=' + L[0].mdh : '');

  async function ctx(env, req, lv) {
    const s = await session(env, req, lv), P = { s, me: s.role === 'admin' ? '' : s.name, ql: s.level >= 2 };
    if (!P.ql && await isPg(env, P.me)) fail(403, 'Mục Công nợ dành cho nhân viên siêu thị.');
    return P;
  }
  async function donOf(env, P, id) {
    const v = await one(env, 'SELECT * FROM cn_don WHERE mdh=?', String(id || '').toUpperCase());
    if (!v || !P.ql && v.nv !== P.me) fail(404, 'Không tìm thấy đơn này trong công nợ của bạn.');
    return v;
  }
  const quyen = (P, v) => (v.st === 'mo' ? ['nop'] : []).concat(P.ql ? (v.st === 'mo' ? ['gan'] : []).concat((v.st === 'bill' || v.st === 'xong') && v.nop ? ['tra'] : [], v.st === 'mo' || v.st === 'bill' ? ['bo'] : v.st === 'bo' ? ['mo'] : []) : []);
  const gon = v => { const { ls, anh, ...o } = v; return Object.assign(o, { na: js(anh).length }); };
  const view = (P, v) => Object.assign(gon(v), { anh: js(v.anh), ls: v.ls.split('\n').filter(Boolean).reverse(), can: quyen(P, v), now: now() });

  /* ---------- đọc sheet ---------- */
  async function tai(env, c) {
    const G = new Ctx(env), S = 'https://sheets.googleapis.com/v4/spreadsheets/' + c.id;
    const tabs = ((await (await google.gfetch(G, S + '?fields=sheets.properties(sheetId,title)')).json()).sheets || []).map(x => x.properties);
    const tab = tabs.find(x => x.sheetId === (c.gid || 0)) || tabs[0]; if (!tab) throw new Error('Sheet công nợ không có tab nào.');
    const V = (await (await google.gfetch(G, S + '/values/' + encodeURIComponent("'" + tab.title.replace(/'/g, "''") + "'!A1:Z") + '?valueRenderOption=UNFORMATTED_VALUE')).json()).values || [];
    const D = docSheet(V); if (!D) throw new Error('Sheet công nợ đổi cột, không thấy đủ cột Mã yêu cầu xuất, Còn nợ, KHO, Nhân viên giao hàng.');
    return D;
  }
  async function maNv(env) {
    const m = Object.assign({}, await maMap(env, staffNames, kvGet));
    ((await kvGet(env, 'tk_ql')) || []).forEach(x => { if (x.ma) m[String(x.ma)] = String(x.n); });
    return m;
  }
  /** Đọc sheet nếu có bản mới, ghi vào cn_don. ep = đọc ngay kể cả chưa đổi. Trả null nếu không có gì mới. */
  async function sync(env, ep) {
    const c = await kvGet(env, 'cn_cfg'); if (!c || !c.id) return null;
    const S = (await kvGet(env, 'cn_st')) || {};
    const mt = Date.parse((await (await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + c.id + '?fields=modifiedTime&supportsAllDrives=true')).json()).modifiedTime) || 0;
    if (!ep && mt === S.mt && !S.err) return null;
    const doi = S.cho ? now() - S.cho : 0;   // người ta còn đang dán số thì chờ sheet đứng yên 4 phút, tối đa 30 phút
    if (!ep && now() - mt < CHO_YEN && doi < 30 * 60000) { if (!S.cho) await kvSet(env, 'cn_st', Object.assign(S, { cho: now() })); return null; }
    const D = await tai(env, c);
    if (!D.rows.length || S.n && D.rows.length < S.n * 0.2 && doi < 60 * 60000) {   // sheet đang bị xoá trắng để dán lại: đừng coi là hết nợ
      if (ep) fail(400, 'Sheet đang trống hoặc đang được cập nhật, thử lại sau ít phút.');
      if (!S.cho) await kvSet(env, 'cn_st', Object.assign(S, { cho: now() })); return null;
    }
    const ts = D.ts || mt, ma = await maNv(env), co = {}; D.rows.forEach(r => { co[r.mdh] = r; });
    const cu = {}, own = D.rows.filter(r => cuaMinh(r, ma));
    (await all(env, "SELECT * FROM cn_don WHERE st IN ('mo','bill') UNION SELECT * FROM cn_don WHERE mdh IN (SELECT value FROM json_each(?))", JSON.stringify(own.map(r => r.mdh)))).forEach(v => { cu[v.mdh] = v; });
    const Q = [], moi = [], ghi = (v, o) => { const k = Object.keys(o); Q.push(env.DB.prepare('UPDATE cn_don SET ' + k.map(x => x + '=?').join(',') + ' WHERE mdh=?').bind(...k.map(x => o[x]), v.mdh)); };
    for (const r of own.concat(D.rows.filter(r => cu[r.mdh] && !cuaMinh(r, ma)))) {
      const v = cu[r.mdh], p = nvOf(r, ma);
      if (!v) {
        const t = now(); moi.push(r.mdh);
        Q.push(env.DB.prepare('INSERT INTO cn_don(mdh,nv,nvt,khach,kho,nhac,no,xuat,gio,han,dau,thay,ls) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(mdh) DO NOTHING')
          .bind(r.mdh, p.nv, p.nvt, r.khach, r.kho, r.nhac, r.no, r.xuat.t, r.xuat.gio ? 1 : 0, hanOf(r.xuat, t), t, ts, them('', 'Có trong sheet công nợ, còn nợ ' + dot(r.no) + 'đ')));
        continue;
      }
      if (v.st === 'bo') continue;
      const o = { khach: r.khach, kho: r.kho, nhac: r.nhac, no: r.no, thay: ts }; let ls = v.ls;
      if (!v.gan) { o.nv = p.nv; o.nvt = p.nvt; if (p.nv && p.nv !== v.nv) moi.push(v.mdh); }
      if (v.no !== r.no) ls = them(ls, 'Sheet đổi số nợ ' + dot(v.no) + 'đ → ' + dot(r.no) + 'đ');
      if (v.st !== 'mo' && ts > Math.max(v.nop, v.st === 'xong' ? v.xong : 0)) { o.st = 'mo'; o.het = 0; o.xong = 0; moi.push(v.mdh); ls = them(ls, 'Đã nộp bill nhưng sheet lúc ' + gioY(ts) + ' vẫn còn nợ, mở lại'); }
      else if (v.st === 'mo' && v.het) { o.het = 0; moi.push(v.mdh); ls = them(ls, 'Có lại trong sheet công nợ'); }
      if (ls !== v.ls) o.ls = ls;
      ghi(v, o);
    }
    let het = 0;
    Object.values(cu).filter(v => !co[v.mdh] && (v.st === 'bill' || v.st === 'mo' && !v.het)).forEach(v => {
      het++;
      if (v.st === 'bill') ghi(v, { st: 'xong', het: now(), xong: now(), ls: them(v.ls, 'Hết nợ trong sheet, hoàn tất') });
      else ghi(v, { het: now(), ls: them(v.ls, 'Hết nợ trong sheet, còn thiếu bill') });
    });
    for (let i = 0; i < Q.length; i += 50) await env.DB.batch(Q.slice(i, i + 50));
    const bao = S.bao || {};   // tin chờ gửi: giữ trong kv để đọc sheet ngoài giờ thì sáng ra vẫn báo
    if (ts !== S.ts) bao.all = 1;
    bao.moi = (bao.moi || []).concat(moi).filter((x, i, l) => l.indexOf(x) === i).slice(0, 100);
    await kvSet(env, 'cn_st', { mt, ts, tieu: D.tieu, n: D.rows.length, at: now(), bao });
    if (het) for (const n of [...new Set(Object.values(cu).map(v => v.nv).filter(Boolean))]) await donTin(env, n);
    return { n: own.length, moi: moi.length, het };
  }
  /** Lỗi đọc sheet kéo dài 1 giờ thì báo ADMIN, mỗi ngày 1 lần */
  async function loi(env, e) {
    const S = (await kvGet(env, 'cn_st')) || {}, t = nowInfo_(), m = clean(e && e.message, 200), x = S.err || { at: now() };
    x.m = m;
    if (now() - x.at >= GIO && x.bao !== t.date && t.min >= 480) { x.bao = t.date; await notify(env, { kind: 'err', title: 'Không đọc được sheet công nợ', body: m, url: '/#cn', admin: true, staff: false }); }
    await kvSet(env, 'cn_st', Object.assign(S, { err: x }));
  }

  /* ---------- tin báo ---------- */
  const baoNv = (env, n, title, b, L, urg) => notify(env, { kind: 'cn', title, body: b, url: url(L), admin: false, staff: [n], force: true, urgent: urg ? 1 : 0 });
  /** NV hết đơn quá hạn → tắt tin khẩn; hết đơn nợ → coi như xong mọi tin công nợ */
  async function donTin(env, n) {
    const L = await all(env, "SELECT st,het,han FROM cn_don WHERE nv=? AND st='mo'", n), t = now(), tu = t - 15 * NGAY;
    if (n && !L.some(quaHan)) await env.DB.batch([
      env.DB.prepare("INSERT INTO nstat(nid,who,seen,done) SELECT id,?1,?2,?2 FROM notifs WHERE kind='cn' AND to_staff=?3 AND at>?4" + (L.length ? ' AND urgent=1' : '') + ' ON CONFLICT(nid,who) DO UPDATE SET seen=COALESCE(nstat.seen,excluded.seen), done=COALESCE(nstat.done,excluded.done)').bind(n, t, '|' + n + '|', tu),
      env.DB.prepare("UPDATE notifs SET closed=1 WHERE kind='cn' AND urgent=1 AND closed=0 AND to_staff=? AND at>?").bind('|' + n + '|', tu)]);
    if (!(await one(env, "SELECT 1 x FROM cn_don WHERE st='mo' AND het=0 AND han<=?", t))) await env.DB.prepare("UPDATE notifs SET closed=1 WHERE kind='cn' AND urgent=1 AND closed=0 AND at>?").bind(tu).run();
  }
  async function baoTin(env, t) {
    const S = (await kvGet(env, 'cn_st')) || {}, B = S.bao || {}, R = await all(env, "SELECT * FROM cn_don WHERE st='mo' ORDER BY han,mdh");
    if (S.bao) { delete S.bao; await kvSet(env, 'cn_st', S); }
    if (!R.length) return;
    let N = (await kvGet(env, 'cn_ngay')) || {}; if (N.d !== t.date) N = { d: t.date, k: {}, b: {}, q: [] };
    const cu = JSON.stringify(N), no = R.filter(v => !v.het), qua = no.filter(quaHan), chua = no.filter(v => !quaHan(v)), moiD = B.moi || [];
    const nvs = [...new Set(R.map(v => v.nv).filter(Boolean))];
    let day = null; const lich = async n => (day = day || await rosterDay(env, t.date).catch(() => ({})))[n];
    const trongCa = async n => { const x = await lich(n); return !x || x.c === 'W' && (!x.ranges.length || x.ranges.some(r => t.min >= r[0] && t.min < r[1])); };
    for (const n of nvs) {
      const Q = qua.filter(v => v.nv === n), C = chua.filter(v => v.nv === n && (B.all || moiD.indexOf(v.mdh) >= 0)), T = R.filter(v => v.nv === n && v.het), k = N.k[n];
      if (C.length) await baoNv(env, n, C.length === 1 ? 'Đơn còn nợ ' + dot(C[0].no) + 'đ' : C.length + ' đơn còn nợ ' + dot(tong(C)) + 'đ',
        (C.length === 1 ? noi(C[0]) : nhieu(C, v => dot(v.no) + 'đ · ' + noi(v), 6)) + '\nThu tiền rồi nộp ảnh bill trong app' + ', ' + hanT(C[0].han) + '.', C);
      if (Q.length) {
        const ids = Q.map(v => v.mdh), them2 = !k || ids.some(x => k.ids.indexOf(x) < 0), td = 'Công nợ quá 24 giờ: ' + dot(tong(Q)) + 'đ', nd = nhieu(Q, v => dot(v.no) + 'đ · ' + noi(v), 6) + (Q.some(v => v.nop) ? '\nĐã nộp bill nhưng sheet vẫn còn nợ, kiểm tra lại với thu ngân.' : '\nThu tiền và nộp ảnh bill ngay.');
        if (them2) {
          await env.DB.prepare("UPDATE notifs SET closed=1 WHERE kind='cn' AND urgent=1 AND closed=0 AND to_staff=?").bind('|' + n + '|').run();
          await baoNv(env, n, td, nd, Q, true); N.k[n] = { ids, t: now() };
        } else if (now() - k.t >= NHAC - 30000 && await trongCa(n)) {   // nhắc lại 15 phút/lần khi NV đang trong ca, chỉ đẩy, không thêm tin
          await notify(env, { kind: 'cn', title: 'Nhắc lại: ' + td, body: nd, url: url(Q), admin: false, staff: [n], force: true, urgent: 1, feed: false }); k.t = now();
        }
      }
      if (T.length && !N.b[n] && t.min >= 540) { const x = await lich(n); if (!x || x.c === 'W') { N.b[n] = 1; await baoNv(env, n, 'Còn thiếu ảnh bill', nhieu(T, v => dot(v.no) + 'đ · ' + noi(v), 6) + '\nĐơn đã hết nợ, nộp ảnh bill để hoàn tất.', T); } }
    }
    const quaMoi = qua.filter(v => N.q.indexOf(v.mdh) < 0), coMoi = !!B.all || no.some(v => moiD.indexOf(v.mdh) >= 0);
    if (quaMoi.length) {
      N.q = qua.map(v => v.mdh);
      await toQL(env, { kind: 'cn', urgent: 1, title: qua.length + ' đơn công nợ quá 24 giờ: ' + dot(tong(qua)) + 'đ', body: nhieu(qua, dong, 8) + (coMoi && chua.length ? '\nChưa quá 24 giờ:\n' + nhieu(chua, dong, 6) : ''), url: url(no) }, true);
    } else if (coMoi && no.length) await toQL(env, { kind: 'cn', title: 'Công nợ: ' + no.length + ' đơn, ' + dot(tong(no)) + 'đ', body: nhieu(no, dong, 10), url: url(no) });
    if (JSON.stringify(N) !== cu) await kvSet(env, 'cn_ngay', N);
  }
  async function chay(env, ep) {
    const t = nowInfo_(); if (!ep && (t.min < 420 || t.min >= 1320)) return null;
    let r = null;
    try { r = await sync(env, ep); } catch (e) { if (ep) throw e; await loi(env, e); }
    if (t.min >= 480 && t.min < 1320) await baoTin(env, t);
    return r;
  }

  /* ---------- số cho trang Hôm nay, Việc sai, báo cáo cuối ngày ---------- */
  const dem = L => { const no = L.filter(v => v.st === 'mo' && !v.het), q = no.filter(quaHan); return { n: no.length, tien: tong(no), qua: q.length, bill: L.filter(v => v.st === 'mo' && v.het).length }; };
  async function mini(env, s) {
    const n = s.role === 'admin' ? '' : s.name, ql = s.level >= 2;
    const R = ql ? await all(env, "SELECT * FROM cn_don WHERE st='mo' ORDER BY han") : await all(env, "SELECT * FROM cn_don WHERE nv=? AND st='mo' ORDER BY han", n), L = R.filter(v => n && v.nv === n);
    if (!R.length) return null;
    return Object.assign({ me: L.length ? Object.assign(dem(L), { g: { mdh: L[0].mdh, no: L[0].no, khach: L[0].khach, han: L[0].han, het: L[0].het } }) : null }, ql ? { ca: dem(R) } : { ds: L.slice(0, 6).map(v => ({ mdh: v.mdh, no: v.no, khach: v.khach, han: v.han, het: v.het })) });
  }
  const _sai = async env => (await all(env, "SELECT * FROM cn_don WHERE st='mo' AND het=0 AND han<=? ORDER BY no DESC", now())).map(v => ({ nv: v.nv, nvt: v.nvt, no: v.no }));
  async function bc(env) {
    const d = dem(await all(env, "SELECT * FROM cn_don WHERE st='mo'"));
    return d.n || d.bill ? 'Công nợ: ' + d.n + ' đơn, ' + dot(d.tien) + 'đ' + (d.qua ? ' · ' + d.qua + ' quá 24 giờ' : '') + (d.bill ? ' · ' + d.bill + ' thiếu bill' : '') : '';
  }

  return {
    _cron: env => chay(env), _mini: mini, _sai, _bc: bc,

    'GET /api/cn': async (env, req) => {
      const P = await ctx(env, req), S = (await kvGet(env, 'cn_st')) || {}, tu = now() - 30 * NGAY;
      const W = P.ql ? '' : ' AND nv=?', a = P.ql ? [] : [P.me];
      return Object.assign({ me: P.me, ql: P.ql, now: now(), tieu: S.tieu || '', at: S.at || 0, ts: S.ts || 0,
        ds: (await all(env, "SELECT * FROM cn_don WHERE st IN ('mo','bill')" + W + ' ORDER BY han,mdh', ...a)).map(gon),
        cu: (await all(env, "SELECT * FROM cn_don WHERE st IN ('xong','bo') AND xong>=?" + W + ' ORDER BY xong DESC LIMIT 30', tu, ...a)).map(gon) },
        P.ql ? { link: !!((await kvGet(env, 'cn_cfg')) || {}).id, err: S.err ? S.err.m : '' } : {});
    },
    'GET /api/cn/don': async (env, req, u) => { const P = await ctx(env, req); return view(P, await donOf(env, P, u.searchParams.get('id'))); },
    /** Người phụ trách chọn được: NV siêu thị, bỏ PG */
    'GET /api/cn/nv': async (env, req) => {
      await ctx(env, req, 2); const pg = (await kvGet(env, 'pg_cfg')) || {}, day = await rosterDay(env, nowInfo_().date).catch(() => ({}));
      return (await staffNames(env)).filter(n => !pg[n]).map(n => ({ n, off: !!day[n] && day[n].c !== 'W' }));
    },
    /** {id, a:'nop', anh:[id], ghi?} NV (hoặc quản lý) nộp bill · quản lý: {a:'gan', den} · {a:'tra', ly} chụp lại bill · {a:'bo', ly} thôi theo dõi · {a:'mo'} theo dõi lại */
    'POST /api/cn/act': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), v = await donOf(env, P, b.id), a = String(b.a || ''), by = byOf(P.s);
      if (quyen(P, v).indexOf(a) < 0) fail(400, 'Đơn vừa được cập nhật, tải lại trang.');
      const ghi = async o => {
        const k = Object.keys(o), r = await env.DB.prepare('UPDATE cn_don SET ' + k.map(x => x + '=?').join(',') + ' WHERE mdh=? AND st=? AND nv=? AND het=?').bind(...k.map(x => o[x]), v.mdh, v.st, v.nv, v.het).run();
        if (!r.meta.changes) fail(409, 'Đơn vừa được cập nhật, tải lại trang.');
        return Object.assign(v, o);
      };
      const lyOf = m => { const s = clean(b.ly, 200); if (s.length < 3) fail(400, m); return s; };
      if (a === 'nop') {
        const ids = [].concat(b.anh || []).map(String).filter((x, i, l) => /^[\w-]{10,80}$/.test(x) && l.indexOf(x) === i).slice(0, MAX_ANH), g = clean(b.ghi, 300);
        if (!ids.length) fail(400, 'Phải có ảnh bill mới hoàn tất được.');
        const co = js(v.anh); if (ids.some(x => co.indexOf(x) >= 0)) fail(400, 'Phải chụp ảnh bill mới.');
        if ((await one(env, 'SELECT COUNT(*) n FROM cn_anh WHERE by_=? AND id IN (' + ids.map(() => '?').join(',') + ')', by, ...ids)).n !== ids.length) fail(400, 'Ảnh chưa tải lên xong, thử lại.');
        const xong = !!v.het, tre = !xong && now() >= v.han;
        await ghi({ st: xong ? 'xong' : 'bill', nop: now(), xong: xong ? now() : 0, anh: JSON.stringify(co.concat(ids)), ls: them(v.ls, by + ' nộp ' + ids.length + ' ảnh bill' + (tre ? ' (quá 24 giờ)' : '') + (g ? ': ' + g : '')) });
        if (v.nv) await donTin(env, v.nv);
        if (!P.ql) await toQL(env, { kind: 'cn', title: short(v.nv) + ' đã nộp bill ' + dot(v.no) + 'đ', body: noi(v) + (g ? '\n' + g : ''), url: '/#cn=' + v.mdh });
      } else if (a === 'gan') {
        const den = clean(b.den, 60), tu = v.nv;
        if (den === tu) fail(400, 'Đơn này đang của ' + tu + '.');
        if ((await staffNames(env)).indexOf(den) < 0 || await isPg(env, den)) fail(400, 'Chọn người phụ trách.');
        const ma = await maNv(env), m = Object.keys(ma).find(k => ma[k] === den);
        await ghi({ nv: den, nvt: (m ? m + ' - ' : '') + den, gan: 1, ls: them(v.ls, by + ' giao cho ' + den + (tu ? ' (trước đó ' + tu + ')' : '')) });
        if (tu) await donTin(env, tu);
        if (den !== P.me) await baoNv(env, den, 'Bạn phụ trách đơn còn nợ ' + dot(v.no) + 'đ', noi(v) + '\nThu tiền rồi nộp ảnh bill trong app.', [v]);
      } else if (a === 'tra') {
        const ly = lyOf('Ghi bill sai chỗ nào.');
        await ghi({ st: 'mo', nop: 0, xong: 0, ls: them(v.ls, by + ' yêu cầu chụp lại bill: ' + ly) });
        if (v.nv && v.nv !== P.me) await baoNv(env, v.nv, 'Chụp lại bill đơn ' + dot(v.no) + 'đ', ly + '\n' + noi(v), [v]);
      } else if (a === 'bo') {
        const ly = lyOf('Ghi lý do thôi theo dõi.');
        await ghi({ st: 'bo', xong: now(), ls: them(v.ls, by + ' thôi theo dõi: ' + ly) });
        if (v.nv) await donTin(env, v.nv);
      } else await ghi({ st: 'mo', xong: 0, ls: them(v.ls, by + ' theo dõi lại') });
      return view(P, v);
    },
    /** Quản lý bấm "Nhắc Huy" trên thẻ thông báo: đẩy lại đơn còn nợ cho từng NV, không thêm tin trong hộp thư, mỗi người cách nhau 5 phút */
    'POST /api/cn/nhac': async (env, req) => {
      await ctx(env, req, 2);
      const b = await body(req), ten = [...new Set([].concat(b.nv || []).map(x => clean(x, 60)).filter(Boolean))].slice(0, 20), N = (await kvGet(env, 'cn_nhac')) || {}, t = now(); let gui = 0, may = 0, cho = 0;
      for (const n of ten) {
        const L = await all(env, "SELECT * FROM cn_don WHERE nv=? AND st='mo' AND het=0 ORDER BY han,mdh", n); if (!L.length) continue;
        if (t - (N[n] || 0) < 5 * 60000) { cho++; continue; }
        const r = await notify(env, { kind: 'cn', title: 'Quản lý nhắc: công nợ ' + dot(tong(L)) + 'đ', body: nhieu(L, v => dot(v.no) + 'đ · ' + noi(v), 6) + '\nThu tiền và nộp ảnh bill trong app.', url: url(L), admin: false, staff: [n], force: true, urgent: L.some(quaHan) ? 1 : 0, feed: false });
        N[n] = t; gui++; may += (r && r.sent) || 0;
      }
      if (!gui) fail(400, cho ? 'Vừa nhắc rồi, chờ 5 phút nữa.' : 'Đơn này không còn nợ, tải lại trang.');
      await kvSet(env, 'cn_nhac', Object.fromEntries(Object.entries(N).filter(x => t - x[1] < NGAY)));
      return { nguoi: gui, may };
    },
    /** Ảnh bill: thư mục Drive "Công nợ / 2026-12", không chia sẻ công khai → {id} */
    'POST /api/cn/up': async (env, req) => {
      const P = await ctx(env, req), b = await body(req), m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(b.img || '')); if (!m) fail(400, 'File không phải ảnh hợp lệ.');
      const bin = atob(m[2]); if (bin.length > 8 * 1024 * 1024) fail(400, 'Ảnh quá lớn.');
      const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const G = new Ctx(env), t = nowInfo_(), k = t.date.slice(0, 7); let f = await kvGet(env, 'cn_fd');
      if (!f || f.k !== k) { f = { k, id: await google.findOrCreateFolder(G, await google.findOrCreateFolder(G, await google.rootFolder(G), 'Công nợ'), k) }; await kvSet(env, 'cn_fd', f); }
      const id = await google.upload(G, f.id, 'bill_' + t.stamp + '_' + crypto.randomUUID().slice(0, 6) + '.' + m[1].split('/')[1].replace('jpeg', 'jpg'), m[1], bytes, false);
      await env.DB.prepare('INSERT INTO cn_anh(id,by_,at) VALUES(?,?,?)').bind(id, byOf(P.s), now()).run();
      return { id };
    },
    'GET /api/cn/anh': async (env, req, u) => {
      const P = await ctx(env, req), v = await donOf(env, P, u.searchParams.get('gd')), id = u.searchParams.get('id');
      if (js(v.anh).indexOf(id) < 0) fail(404, 'Không có ảnh này.');
      const r = await google.gfetch(new Ctx(env), 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media');
      return new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
    },
    /** Quản lý: đọc lại sheet ngay */
    'POST /api/cn/doc': async (env, req) => { await ctx(env, req, 2); if (!((await kvGet(env, 'cn_cfg')) || {}).id) fail(400, 'Chưa có link sheet công nợ.'); return (await chay(env, true)) || {}; },
    /** Quản lý: đổi link sheet {link}; đọc thử được mới lưu */
    'POST /api/cn/cfg': async (env, req) => {
      await ctx(env, req, 2); const l = String((await body(req)).link || ''), m = /\/spreadsheets\/d\/([\w-]{20,})/.exec(l); if (!m) fail(400, 'Dán đúng link Google Sheet.');
      const c = { id: m[1], gid: +(/[#&?]gid=(\d+)/.exec(l) || [])[1] || 0 };
      let D; try { D = await tai(env, c); } catch (e) { fail(400, /Google (403|404)/.test(e.message) ? 'Tài khoản Google của app chưa xem được sheet này.' : e.message); }
      await kvSet(env, 'cn_cfg', c); const S = (await kvGet(env, 'cn_st')) || {}; delete S.err; delete S.n; await kvSet(env, 'cn_st', S);
      return { n: D.rows.length, tieu: D.tieu };
    }
  };
}
