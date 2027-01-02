// Bản 4 (20/12, kế hoạch app/KE_HOACH_4.md): nhắc 3 bậc, tự ghi vi phạm, chuyên cần, ghi nhận NV, việc định kỳ,
// kiểm quỹ theo ca, cảnh báo script CVQL im, báo cáo QL (07:30, cuối ngày, tuần, tháng — chỉ gửi khi người nhận trong ca).
import { Ctx, nowInfo_, toMin_, addDays_, isoDow_, TASK_KEYS, mienViec_, str } from './gas/core.js';
import { lapBb, huyBb, canNop } from './bienban.js';
import { getConfig_, readPosts_, daysRecs_, computeAlerts_, vpRows_, chuaMo_, treViec_, chotBai_, CHOT_BAI, visiblePosts_ } from './gas/staff.js';
import { rosterRange, rosterDay } from './roster.js';
import { maMap, ptd, monTD } from './dash.js';
import { chatStats } from './chat.js';
import { trViec, viecHan, tenTr } from './toroi.js';
import { xongBan, xongBuoi } from './rsd.js';

const now = () => Date.now();
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const TNAME = { sang: 'Share sáng', chieu: 'Share chiều', tiktok: 'TikTok', vesinh: 'Vệ sinh' };
/** Giờ kiểm quỹ (anh chốt 26/12, 4.97.1). Đi theo cặp: lần đầu nhắc nộp, lần sau (QUY_SO) còn giữ mà đã hết ca từ 30 phút thì ghi lỗi */
export const QUY_E = ['14:45', '15:30', '21:00', '21:45'];
const QUY_SO = { '15:30': '14:45', '21:45': '21:00' };
/** Phút hết hiệu lực của 1 mốc: tới mốc kế tiếp, muộn nhất 105 phút (máy tắt lâu thì bỏ mốc đó) */
/** Anh chốt 28/12: trong ngày nhiều bạn giữ tiền là bình thường, cuối ngày mọi người nộp về 1 thu ngân nên còn ĐÚNG 1 bạn giữ là chuẩn. Từ 21:00 (QUY_TOI) trừ bạn đó ra.
    hs = [{app, amt}], tn = tổ Thu ngân, day = lịch hôm nay → tên bạn giữ quỹ: thu ngân về muộn nhất, rồi giữ nhiều nhất; chỉ còn 1 bạn giữ thì là bạn đó, nhiều bạn mà không có thu ngân nào thì ''  */
export const QUY_TOI = 1260;
export function giuQuy(hs, tn, day) {
  if ((hs || []).length === 1) return hs[0].app || '';
  const ve = n => day && day[n] && day[n].ranges && day[n].ranges.length ? Math.max(...day[n].ranges.map(x => x[1])) : 0;
  const L = (hs || []).filter(h => h.app && (tn || []).indexOf(h.app) >= 0).sort((a, b) => ve(b.app) - ve(a.app) || (+b.amt || 0) - (+a.amt || 0)); return L.length ? L[0].app : '';
}
export const quyHet = E => { const e = toMin_(E), k = QUY_E[QUY_E.indexOf(E) + 1]; return Math.min(e + 105, k ? toMin_(k) : 1440); };
const CFG_DEF = { nhac: true, autovp: true, vpTu: '2027-01-01' /* anh chốt 23/12: tự ghi vi phạm tính từ năm sau */, quy: true, bc: true, silent: true, ql: '' };
const LOI = ['Tác phong', 'Đồng phục', 'Điện thoại', 'Thái độ với khách', 'Vệ sinh khu', 'Đi trễ / về sớm', 'Khác'];
const tr = v => (Math.round(v / 1e5) / 10).toLocaleString('vi-VN') + ' tr';
const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
const gon = n => /\(\d+\)$/.test(n || '') ? n : short(n);   // trùng tên thì giữ đuôi số: Huy (118)

/** 4.51: trang Hôm nay gọi ~15 mục, nhiều mục đọc lại cùng 1 câu (kv, nhân viên, lịch): trong 1 lần gọi, câu SELECT giống hệt chỉ hỏi D1 1 lần.
    Chỉ dùng cho đường chỉ đọc; mỗi nơi nhận bản sao riêng nên sửa kết quả không ảnh hưởng nơi khác. */
function docGop(env) {
  const M = new Map(), D = env.DB;
  const st = (sql, a) => {
    const that = () => a.length ? D.prepare(sql).bind(...a) : D.prepare(sql), doc = /^\s*SELECT/i.test(sql);
    const goi = (k, ...x) => { if (!doc) return that()[k](...x); const key = k + '|' + sql + '|' + JSON.stringify([a, x]); if (!M.has(key)) M.set(key, that()[k](...x)); return M.get(key).then(r => r && typeof r === 'object' ? structuredClone(r) : r); };
    return { bind: (...b) => st(sql, b), all: () => goi('all'), first: (...x) => goi('first', ...x), raw: (...x) => goi('raw', ...x), run: () => that().run(), get __s() { return that(); } };
  };
  return Object.assign({}, env, { goc: env.goc || env, DB: { prepare: sql => st(sql, []), batch: l => D.batch(l.map(x => x.__s || x)) } });
}
const MAY_IM = 6 * 60000;
export function b4Routes(H) {
  const { session, body, notify, fail, kvGet, kvSet, staffNames, PC, PGS, EV, KK, QST, VPP, SNV, CN, BG, PBH, CCA, CK, KH, JC, QT, NM } = H;
  const cfgOf = async env => Object.assign({}, CFG_DEF, (await kvGet(env, 'b4_cfg')) || {});
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const tc = async env => (await all(env, 'SELECT name FROM acct WHERE role>=2')).map(x => x.name);

  /* ---------- ai đang trong ca ---------- */
  function inShift(day, n, min) {
    const x = day && day[n];
    if (!x) return null;                                // không có lịch: không biết
    return x.c === 'W' && x.ranges.some(r => min >= r[0] - 15 && min < r[1]);
  }
  /** Gửi QL + Trưởng ca: trong ca thì gửi ngay, ngoài ca giữ lại tới khi vào ca. urgent = gửi ngay bất kể ca. */
  async function toQL(env, o, urgent) {
    const c = await cfgOf(env), t = nowInfo_(), day = await rosterDay(env, t.date);
    const go = async who => who === '@admin'
      ? notify(env, Object.assign({ kind: 'bc4', admin: true, staff: false }, o))
      : notify(env, Object.assign({ kind: 'bc4', admin: false, staff: [who], force: true }, o));
    const hold = who => env.DB.prepare('INSERT INTO b4_hold(who,kind,title,body,url,at) VALUES(?,?,?,?,?,?)').bind(who, o.kind || 'bc4', o.title, o.body || '', o.url || '', now()).run();
    if (o.im) urgent = true;   // chỉ nằm trong app, không reo: khỏi giữ lại đợi vào ca
    const qIn = !c.ql || inShift(day, c.ql, t.min) !== false;
    if (urgent || qIn) await go('@admin'); else await hold('@admin');
    for (const n of await tc(env)) { if (urgent || inShift(day, n, t.min) !== false) await go(n); else await hold(n); }
  }
  async function releaseHold(env) {
    const rows = await all(env, 'SELECT * FROM b4_hold ORDER BY id');
    if (!rows.length) return;
    const c = await cfgOf(env), t = nowInfo_(), day = await rosterDay(env, t.date);
    for (const r of rows) {
      const n = r.who === '@admin' ? c.ql : r.who;
      const ok = r.who === '@admin' ? (!c.ql || inShift(day, n, t.min) !== false) : inShift(day, n, t.min) !== false;
      if (now() - r.at > 3 * 864e5) { await env.DB.prepare('DELETE FROM b4_hold WHERE id=?').bind(r.id).run(); continue; }
      if (!ok) continue;
      const o = { kind: r.kind || 'bc4', title: r.title, body: r.body, url: r.url };
      if (r.who === '@admin') await notify(env, Object.assign(o, { admin: true, staff: false }));
      else await notify(env, Object.assign(o, { admin: false, staff: [r.who], force: true }));
      await env.DB.prepare('DELETE FROM b4_hold WHERE id=?').bind(r.id).run();
    }
  }

  /* ---------- vi phạm (ghi vào bảng ViPham dùng chung với "Vi phạm của tôi") ---------- */
  async function addVp(G, o) {
    const r = await G.db.prepare("SELECT MAX(CAST(json_extract(c,'$[0]') AS INTEGER)) m FROM rows WHERE sheet='ViPham'").first();
    const id = ((r && r.m) || 0) + 1, t = nowInfo_();
    await G.append('ViPham', [id, o.date || t.date, o.time || t.hm, o.type || 'loi', o.label || 'Lỗi', o.staff, o.content, o.by || 'Hệ thống', o.byId || 'auto', '', '[]', ''], o.date || t.date);
    return id;
  }

  /* ---------- chuyên cần ---------- */
  function period(p, off) {
    const t = nowInfo_().date;
    if (p === 'm') {
      const d = new Date(t + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - (off || 0));
      const from = d.toISOString().slice(0, 8) + '01';
      const e = new Date(Date.UTC(+from.slice(0, 4), +from.slice(5, 7), 0)).toISOString().slice(0, 10);
      return { from, to: e < t ? e : t, label: 'Tháng ' + +from.slice(5, 7) };
    }
    const mon = addDays_(t, 1 - isoDow_(t) - 7 * (off || 0)), sun = addDays_(mon, 6);
    return { from: mon, to: sun < t ? sun : t, label: 'Tuần ' + mon.slice(8) + '/' + mon.slice(5, 7) + ' – ' + sun.slice(8) + '/' + sun.slice(5, 7) };
  }
  async function cc(env, p, off) {
    const P = period(p, off), ck = 'b4_cc:' + p + ':' + P.from + ':' + P.to, hit = await kvGet(env, ck);
    if (hit && now() - hit.at < 10 * 60000) return hit.d;
    const G = new Ctx(env), cfg = await getConfig_(G), t = nowInfo_();
    const first = ((await env.DB.prepare("SELECT MIN(d) d FROM rows WHERE sheet='Log'").first()) || {}).d || P.from;
    const from = P.from < first ? first : P.from;
    const S = {}; cfg.staff.forEach(n => { S[n] = { n, need: 0, ok: 0, late: 0, miss: 0, vp: 0, nhac: 0 }; });
    if (from <= P.to) {
      const days = await daysRecs_(G, cfg, from, P.to, await readPosts_(G));
      Object.keys(days).forEach(d => {
        const recs = days[d], nm = d < t.date ? 1440 : t.min;
        cfg.staff.forEach(n => {
          const r = recs[n] || {}; if (r.nghi || r.mo) return;
          TASK_KEYS.forEach(k => {
            if (mienViec_(r, k)) return;
            const dl = toMin_(cfg.tasks[k].deadline); if (d === t.date && nm < dl) return;
            const x = r[k], s = S[n]; s.need++;
            if (!x) s.miss++;
            else if (!treViec_(cfg.tasks[k], r, nm)) s.ok++;
            else s.late++;
          });
        });
      });
    }
    (await vpRows_(G, { from: P.from, to: P.to })).filter(v => !v.deleted && v.date >= P.from && v.date <= P.to && S[v.staff]).forEach(v => { if (v.type === 'nhac') S[v.staff].nhac++; else S[v.staff].vp++; });
    const list = Object.values(S).filter(s => s.need || s.vp).map(s => Object.assign(s, { pct: s.need ? Math.round(s.ok / s.need * 100) : 100 }))
      .map(s => Object.assign(s, { score: Math.max(0, s.pct - 5 * s.vp) })).sort((a, b) => b.score - a.score || b.need - a.need || a.n.localeCompare(b.n, 'vi'));
    list.forEach((s, i) => { s.rank = i && list[i - 1].score === s.score ? list[i - 1].rank : i + 1; });
    const d = { p, from: P.from, to: P.to, label: P.label, list };
    await kvSet(env, ck, { at: now(), d });
    return d;
  }

  /* ---------- việc định kỳ ---------- */
  async function dkList(env) { return (await all(env, 'SELECT * FROM dk ORDER BY id')).map(r => Object.assign({}, JSON.parse(r.d || '{}'), { id: r.id, on: !!r.on_, tao: r.at })); }
  function dkDue(t, d) {
    if (t.cyc === 'once') return t.date === d;
    if (t.cyc === 'd') return true;
    if (t.cyc === 'w') return (t.dow || []).indexOf(isoDow_(d)) >= 0;
    if (t.cyc === 'm') {
      const dom = +d.slice(8), last = +new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).toISOString().slice(8, 10);
      return (t.dom || []).some(x => +x === dom || (+x >= 31 && dom === last));
    }
    return false;
  }
  /** Mẫu việc có giao ngày d không; ngày trước khi tạo mẫu thì không tính */
  const dkCo = (t, d) => t.on && dkDue(t, d) && d >= new Date((t.tao || 0) + 7 * 36e5).toISOString().slice(0, 10);
  /** Ngày gần nhất có việc trước (b = -1) / sau (b = 1) ngày d, tối đa 31 ngày, không quá hôm nay */
  const dkGan = (L, d, b, nay) => { for (let i = 1; i <= 31; i++) { const x = addDays_(d, b * i); if (x > nay) return ''; if (L.some(t => dkCo(t, x))) return x; } return ''; };
  const trongNhom = x => x.who === 'mot' && !x.people.length;   // cả nhóm OFF: không ai nhận, QL phải biết
  async function dkDay(env, d, staff) {
    const ts = (await dkList(env)).filter(t => dkCo(t, d));
    if (!ts.length) return [];
    if (!staff) { const ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n); staff = (await staffNames(env)).filter(n => ql.indexOf(n) < 0); }
    const day = await rosterDay(env, d), done = {};
    const to = ts.some(t => t.nhom) ? ((await kvGet(env, 'cca_cfg')) || {}).nguoi || {} : {}, nhom = { nam: to.kho || [], nu: to.tn || [], nv: (to.kho || []).concat(to.tn || []) };   // nam / nữ = tổ Kho / Thu ngân của Cuối ca
    (await all(env, 'SELECT * FROM dk_do WHERE day=?', d)).forEach(r => { done[r.tid + '|' + r.name] = { at: r.at, note: r.note, files: JSON.parse(r.files || '[]') }; });
    return ts.map(t => {
      const pool = (t.nhom && nhom[t.nhom] ? nhom[t.nhom] : t.nhom === 'chon' || t.pool && t.pool.length ? t.pool || [] : staff).filter(n => staff.indexOf(n) >= 0).sort((a, b) => a.localeCompare(b, 'vi'));
      const work = pool.filter(n => !day[n] || day[n].c === 'W');
      let ppl = t.who === 'all' ? pool : work;
      if (t.who === 'xoay' && work.length) {
        const k = t.cyc === 'm' ? +d.slice(0, 4) * 12 + +d.slice(5, 7) : Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5 / (t.cyc === 'w' ? 7 : 1));
        ppl = [work[k % work.length]];
      }
      const parts = (t.parts || []).filter(Boolean);
      if (parts.length && ppl.length > parts.length) {   // ít phần hơn người: xoay vòng người nhận theo ngày
        const o = Math.floor(Date.parse(d + 'T00:00:00Z') / 864e5) % ppl.length;
        ppl = ppl.slice(o).concat(ppl.slice(0, o)).slice(0, parts.length).sort((a, b) => a.localeCompare(b, 'vi'));
      }
      const people = ppl.map((n, i) => ({ n, part: parts.length ? parts.filter((_, j) => j % ppl.length === i).join(', ') : '', done: done[t.id + '|' + n] || null, off: day[n] && day[n].c !== 'W' }));
      if (t.who === 'mot') {   // cả nhóm nhận việc, 1 bạn xong là cả nhóm xong; đã xong thì giữ người làm dù lịch đổi
        const l = Object.keys(done).filter(k => k.startsWith(t.id + '|')).map(k => Object.assign({ by: k.slice(String(t.id).length + 1) }, done[k])).sort((a, b) => a.at - b.at)[0];
        if (l) people.forEach(p => { p.done = l; });
      }
      return { tid: t.id, name: t.name, dl: t.dl || '21:00', img: !!t.img, so: t.img ? t.so || 1 : 0, anh: t.img ? t.anh || [] : [], tc: t.tc || [], note: t.note || '', who: t.who, people };
    });
  }
  const SEED = [
    { name: 'Tổng vệ sinh kính', cyc: 'w', dow: [1], who: 'ca', parts: ['Kính mặt tiền', 'Tủ kính điện thoại', 'Tủ kính đồng hồ', 'Kính cửa ra vào'], dl: '17:00', img: true, note: 'Chụp ảnh sau khi lau' },
    { name: 'Kiểm kê hàng hoá', cyc: 'm', dom: [31], who: 'ca', parts: ['Điện thoại - Tablet', 'Laptop - Phụ kiện', 'Tivi - Loa', 'Gia dụng', 'Điện lạnh', 'Kho'], dl: '21:00', img: false, note: 'Có chênh lệch ghi rõ vào ghi chú' }
  ];
  async function dkSeed(env) {
    if ((await env.DB.prepare('SELECT 1 FROM dk LIMIT 1').first())) return;
    for (const s of SEED) await env.DB.prepare('INSERT INTO dk(d,on_,at) VALUES(?,0,?)').bind(JSON.stringify(s), now()).run();
  }

  /* ---------- roadshow (Tờ rơi) thành việc trong danh sách hôm nay ---------- */
  async function rsDocs(env) {
    const m = await tenTr(env).catch(() => ({ app: {}, ten: {} })), st = Object.assign({}, m.ten, m.app);
    return (await all(env, "SELECT id,d FROM tr_doc WHERE col='roadshow'").catch(() => [])).map(r => { try { const x = JSON.parse(r.d); return { id: r.id, date: x.date || '', time: x.time || '', done: xongBuoi(x), dl: !!x.dl, w: (x.areas || [])[0] || (x.vung || {}).w || '', names: (x.staffIds || []).map(i => st[i]).filter(Boolean), xn: (x.staffIds || []).filter(i => xongBan(x, i)).map(i => st[i]).filter(Boolean) }; } catch (e) { return null; } }).filter(x => x && x.date);
  }
  /** Việc tờ rơi của 1 người (gom sẵn trong toroi.js). Ngày của tuyến chỉ là gợi ý, chỉ coi là trễ khi qua HẠN của đợt; điểm phát, khách phải gọi */
  async function trCua(env, n, day) {
    const V = await trViec(env, day), L = V.ds.filter(x => x[0] === n), T = L.filter(x => !x[2]), mai = addDays_(day, 2), qua = x => x[6] && x[6] < day, han = A => A.map(x => x[6]).filter(Boolean).sort()[0] || '';
    const N = T.filter(x => !qua(x) && x[1] <= day), C = T.filter(qua), G = (V.goi[n] || []).slice().sort((a, b) => a - b), o = { goi: G.length ? { n: G.length, han: G[0], tre: G.filter(h => h < now()).length } : null, nay: N.length, hanNay: han(N), tre: C.length, cu: han(C), sap: {}, diem: L.filter(x => x[2] && x[1] >= day && x[1] <= mai).map(x => ({ d: x[1], t: x[4], n: x[3] })) };
    T.filter(x => !qua(x) && x[1] > day && x[1] <= mai).forEach(x => { o.sap[x[1]] = (o.sap[x[1]] || 0) + 1; });
    return o.goi || o.nay || o.tre || o.diem.length || Object.keys(o.sap).length ? o : null;
  }
  const sameName = (app, tr) => app === tr || short(app) === tr || short(app).toLowerCase() === String(tr).toLowerCase();

  /* ---------- trang chủ ---------- */
  async function kpi(env) {
    const r = await env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/luyKeST' AND del=0").first().catch(() => null);
    if (!r) return null;
    const L = JSON.parse(r.d || '{}');
    if (L.dtqdLuyKe == null) return null;
    const nh = (L.nganhHang || []).map(x => ({ t: x[0], dt: x[2], tg: x[4], pct: x[4] ? Math.round(x[2] / x[4] * 100) : null })).filter(x => x.tg);
    return { lk: L.dtqdLuyKe, tg: L.targetThang, pct: L.targetThang ? Math.round(L.dtqdLuyKe / L.targetThang * 100) : null, dk: L.duKienThang,
      pctDk: L.targetThang && L.duKienThang ? Math.round(L.duKienThang / L.targetThang * 100) : null,
      can: L.canMoiNgay, con: L.ngayConLai, qtg: L.quyThoiGian ? L.quyThoiGian.pct : null, den: L.denHetNgay || '', at: L.capNhat || '',
      lnqd: L.pctHTLNQD, nh: nh.sort((a, b) => a.pct - b.pct).slice(0, 4), td: await tdST(env) };
  }
  /** Thi đua lũy kế ST (meta/thiDuaLuyKe: rows [ten,loai,sao,lk,tg,ht,dk]) → đạt ≥100 · gần 80–100 · báo động < 80 (theo % dự kiến) */
  const tdSum = (mons, lo) => {
    const m = mons.filter(x => x.dk != null && isFinite(x.dk));
    if (!m.length) return null;
    return { dat: m.filter(x => x.dk >= 100).length, gan: m.filter(x => x.dk >= lo && x.dk < 100).length, bd: m.filter(x => x.dk < lo).length, n: m.length, lo,
      low: m.filter(x => x.dk < 100).sort((a, b) => a.dk - b.dk).slice(0, 6).map(x => ({ t: x.t, dk: Math.round(x.dk) })) };
  };
  async function tdST(env) {
    const r = await env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/thiDuaLuyKe' AND del=0").first().catch(() => null);
    if (!r) return null;
    try { const T = JSON.parse(r.d || '{}'); return tdSum((T.rows || []).map(x => ({ t: String(x[0] || ''), dk: x[6] == null || x[6] === '' ? null : +x[6] })), 80); } catch (e) { return null; }
  }
  async function nvMonth(env, name) {
    const m = await maMap(env, staffNames, kvGet), ma = Object.keys(m).find(k => m[k] === name);
    if (!ma) return null;
    const docs = {};
    (await all(env, "SELECT path,d FROM dash_doc WHERE del=0 AND (path LIKE 'nhanVien/%' OR path='meta/luyKeST')")).forEach(r => { try { docs[r.path] = JSON.parse(r.d); } catch (e) {} });
    const v = docs['nhanVien/' + ma]; if (!v || v.dt == null) return null;
    const L = docs['meta/luyKeST'] || {}, tg = v.targetDT != null ? v.targetDT : L.targetMoiNV;
    const co = Object.keys(docs).filter(p => p.startsWith('nhanVien/')).map(p => docs[p]).filter(x => x && x.dt != null && x.hien !== false).sort((a, b) => b.dt - a.dt);
    let td = null;
    try {
      const T = docs['thiDuaNV/' + ma] || JSON.parse(((await env.DB.prepare('SELECT d FROM dash_doc WHERE path=? AND del=0').bind('thiDuaNV/' + ma).first()) || {}).d || 'null');
      const q = L.quyThoiGian || {}, he = q.ngay ? (q.tong || 30) / q.ngay : 1;
      if (T && Array.isArray(T.rows)) {
        // ghép về đúng danh sách môn của siêu thị (ảnh NV hay bị tách 1 môn thành nhiều mảnh); môn chưa có số = 0%
        const ck = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/tin dung/g, 'td').replace(/\bva\b/g, ' ').replace(/[^a-z0-9]+/g, '');
        const stR = JSON.parse(((await env.DB.prepare("SELECT d FROM dash_doc WHERE path='meta/thiDuaLuyKe' AND del=0").first().catch(() => null)) || {}).d || 'null');
        const st = (stR && Array.isArray(stR.rows) ? stR.rows : []).map(r => String(r[0] || '')).filter(Boolean);
        const khop = t => { const k = ck(t); const e = st.find(x => ck(x) === k); if (e) return e; if (k.length < 4) return null; const ds = st.filter(x => { const m = ck(x); return m.includes(k) || k.includes(m); }); return ds.length === 1 ? ds[0] : null; };
        const mp = new Map();
        T.rows.forEach(x => { const name = st.length ? khop(x[0]) : String(x[0] || ''); if (name && !mp.has(name) && x[1] != null) mp.set(name, +x[1] * he * monTD((stR.rows || []).find(r => String(r[0] || '') === name), +L.soNV || co.length || 1, ptd(L, v)).he); });
        if (st.length) st.forEach(x => { if (!mp.has(x)) mp.set(x, 0); });
        td = tdSum([...mp].map(([t, dk]) => ({ t, dk })), 70);
      }
    } catch (e) {}
    return { td, dt: v.dt, tg, pct: tg ? Math.round(v.dt / tg * 100) : null, dk: v.dtDuKien, can: tg && L.ngayConLai ? Math.max(0, Math.round((tg - v.dt) / L.ngayConLai)) : null, hang: co.indexOf(v) + 1, n: co.length };
  }
  async function viecSai(env) {
    const G = new Ctx(env), cfg = await getConfig_(G), t = nowInfo_(), out = [];
    const days = await daysRecs_(G, cfg, t.date, t.date, await readPosts_(G));
    computeAlerts_(cfg, days[t.date], t.min).late.forEach(l => {
      const miss = l.names.filter(x => x.note === 'chưa nộp');
      if (miss.length) out.push({ k: 'late', key: l.key, dl: l.deadline, t: TNAME[l.key] + ' quá hạn', v: miss.length, sub: miss.map(x => short(x.name)).join(', '), names: miss.map(x => x.name), go: 'nh' });
    });
    const dk = await dkDay(env, t.date, cfg.staff);
    dk.forEach(x => { if (t.min >= toMin_(x.dl)) { const m = x.people.filter(p => !p.done); if (m.length || trongNhom(x)) out.push({ k: 'dk', t: x.name + (x.who === 'mot' ? ' chưa ai báo cáo' : ' chưa xong'), v: x.who === 'mot' ? 1 : m.length, sub: m.map(p => gon(p.n)).join(', ') || 'Không có bạn nào trong nhóm đi làm', go: 'dk' }); } });
    const q = await kvGet(env, 'b4_quy');
    if (q && q.date === t.date && q.bad && q.bad.length) out.push({ k: 'quy', t: 'Giữ tiền sau ca', v: q.bad.length, sub: q.bad.map(b => short(b.n) + ' ' + tr(b.amt)).join(', '), go: 'quy' });
    const don = await kvGet(env, 'cvql_don');
    if (don && t.date === new Date(don.at + 7 * 36e5).toISOString().slice(0, 10) && don.list.length) out.push({ k: 'don', t: 'Đơn giao chưa gán', v: don.list.length, sub: '', go: 'cvql' });
    try { const pg = await PGS.overview(env); if (t.min >= 15 * 60 && pg.chua.length) out.push({ k: 'pg', t: 'PG chưa có đơn', v: pg.chua.length, sub: pg.chua.map(short).join(', '), go: 'bh' }); } catch (e) {}
    const seen = await kvGet(env, 'cvql_seen');
    if (seen && t.min > 8 * 60 && t.min < 22 * 60 && now() - seen > MAY_IM && now() - seen < 14 * 36e5) out.push({ k: 'sil', t: 'Không máy nào chạy MWG', v: Math.round((now() - seen) / 60000) + "'", sub: 'Mở Chrome trên máy chạy', go: 'cvqlcf' });
    const rs = (await rsDocs(env)).filter(x => !x.done && x.date < t.date && x.date >= addDays_(t.date, -7));
    if (rs.length) out.push({ k: 'rs', t: 'Roadshow chưa hoàn tất', v: rs.length, sub: rs.map(x => x.date.slice(8) + '/' + x.date.slice(5, 7)).join(', '), go: 'rs' });
    const gq = await all(env, "SELECT name,loi FROM gn WHERE st='' AND due!='' AND due<?", t.date + ' ' + t.hm);
    const kq = KK ? await KK._qua(env).catch(() => []) : [];
    if (kq.length) out.push({ k: 'kk', t: 'Kiểm kê quá hạn', v: kq.reduce((a, x) => a + x.n, 0), sub: kq.map(x => (x.nv ? short(x.nv) : 'Chưa chia') + ' ' + x.n).join(', '), go: 'q_kk' });
    const qq = QST ? await QST._qua(env).catch(() => []) : [];
    if (qq.length) out.push({ k: 'qst', t: 'Quỹ ST: trễ nộp', v: qq.length, sub: qq.map(x => short(x.nv) + (x.st === 'ung' ? ' (hoá đơn)' : '')).filter((x, i, a) => a.indexOf(x) === i).join(', '), go: 'q_qst' });
    const cq = CN ? await CN._sai(env).catch(() => []) : [];
    if (cq.length) out.unshift({ k: 'cn', t: 'Công nợ quá 24 giờ', v: cq.length, sub: cq.map(x => (x.nv ? short(x.nv) : x.nvt || 'Chưa rõ NV') + ' ' + tr(x.no)).join(', '), go: 'q_cn' });
    if (CCA) out.push(...await CCA._sai(env).catch(e => { console.warn('cca sai', e && e.message); return []; }));
    if (CK) out.push(...await CK._sai(env).catch(e => { console.warn('ck sai', e && e.message); return []; }));
    if (gq.length) out.push({ k: 'gn', t: 'Chưa khắc phục lỗi', v: gq.length, sub: gq.map(x => short(x.name)).join(', '), go: 'gn' });
    return out;
  }

  /* ---------- cron ---------- */
  async function sentKv(env) { const t = nowInfo_(); let s = (await kvGet(env, 'b4_sent')) || {}; if (s.date !== t.date) s = { date: t.date, k: [] }; return s; }
  async function cron(env) {
    const c = await cfgOf(env), t = nowInfo_(), S = await sentKv(env), n0 = S.k.length;
    const once = async (k, fn) => { if (S.k.indexOf(k) >= 0) return; S.k.push(k); try { await fn(); } catch (e) { console.warn('b4 ' + k, e && e.message); } };
    try { await releaseHold(env); } catch (e) { console.warn('hold', e); }
    const G = new Ctx(env), cfg = await getConfig_(G);
    let recs = null;
    const R = async () => { if (!recs) recs = (await daysRecs_(G, cfg, t.date, t.date, await readPosts_(G)))[t.date]; return recs; };
    const working = (r, k) => cfg.staff.filter(n => { const x = r[n] || {}; return !x.nghi && !x.mo && !mienViec_(x, k); });
    // 1. Nhắc 3 bậc (bậc 2 = báo trễ lúc hạn của auto.js gửi Leader + QL)
    if (c.nhac) for (const k of TASK_KEYS) {
      const dl = toMin_(cfg.tasks[k].deadline), op = toMin_(cfg.tasks[k].open);
      if (t.min >= dl - 30 && t.min < dl && t.min >= op) await once('n1:' + k, async () => {
        const r = await R(), ns = working(r, k).filter(n => { const x = (r[n] || {})[k]; return !x || x.missing && x.missing.length && x.mh <= cfg.tasks[k].deadline; });
        if (ns.length) await notify(env, { kind: 'nhac', gom: { k: 'han', t: TNAME[k], h: cfg.tasks[k].deadline }, title: 'Còn ' + (dl - t.min) + ' phút: ' + TNAME[k], body: 'Hạn ' + cfg.tasks[k].deadline + '. Nộp ngay trong app.', url: '/', admin: false, staff: ns, force: true, lap: 'cv:' + k + ':' + t.date });
      });
    }
    // 4.105: nhắc Leader ngày thêm bài trước giờ chốt 30 phút; Bài gấp hết hạn thì tắt tin khẩn
    if (!chuaMo_(t.date)) for (const k of ['sang', 'chieu']) {
      const ch = toMin_(CHOT_BAI[k]);
      if (t.min >= ch - 30 && t.min < ch) await once('chot:' + k, async () => {
        const L = (await PC._duties(env, t.date)).filter(x => x.k === 'mxh').map(x => x.n), n = visiblePosts_(await readPosts_(G))[k].length;
        if (L.length) await notify(env, { kind: 'nhac', title: 'Thêm bài ca ' + (k === 'sang' ? 'sáng' : 'chiều') + ' trước ' + CHOT_BAI[k], body: (n ? 'Đang có ' + n + ' bài.' : 'Chưa có bài nào.') + ' Sau giờ này chỉ thêm được Bài gấp.', url: '/#baishare', admin: false, staff: L, force: true });
      });
    }
    await env.DB.prepare("UPDATE notifs SET closed=1 WHERE urgent=1 AND closed=0 AND lap>='gap:' AND lap<'gap;' AND (due<=? OR at<?)").bind(t.hm, now() - 864e5).run();
    // việc định kỳ: tối hôm trước báo, 30' trước hạn nhắc, quá 1 giờ báo QL
    const dk = await dkDay(env, t.date, cfg.staff);
    for (const x of dk) {
      const dl = toMin_(x.dl), left = x.people.filter(p => !p.done && !(x.who !== 'all' && p.off));
      if (t.min >= 7 * 60 + 10) await once('dk0:' + x.tid, async () => { const ns = x.people.map(p => p.n); if (ns.length) await notify(env, { kind: 'dk', gom: { k: 'dau', t: x.name, h: x.dl }, title: 'Hôm nay: ' + x.name, body: 'Hạn ' + x.dl + (x.who === 'mot' ? '. 1 bạn báo cáo, chụp ' + (x.so || 1) + ' ảnh' + (x.anh.length ? ' (' + x.anh.join(', ').toLowerCase() + ')' : '') + ' là đủ.' : '. Mở app xem phần của bạn.'), url: '/#dk', admin: false, staff: ns, force: true, lap: 'dk:' + x.tid + ':' + t.date, moi: 1 }); });
      if (c.nhac && t.min >= dl - 30 && t.min < dl) await once('dk1:' + x.tid, async () => { if (left.length) await notify(env, { kind: 'nhac', gom: { k: 'han', t: x.name, h: x.dl }, title: 'Còn ' + (dl - t.min) + ' phút: ' + x.name, body: 'Hạn ' + x.dl + '.', url: '/#dk', admin: false, staff: left.map(p => p.n), force: true, lap: 'dk:' + x.tid + ':' + t.date }); });
      if (c.nhac && x.who !== 'mot' && t.min >= dl + 60) await once('dk3:' + x.tid, async () => { if (left.length) await toQL(env, { im: 1, title: x.name + ': ' + left.length + ' NV chưa xong', body: left.map(p => short(p.n)).join(', '), url: '/#dk' }); });
    }
    // việc chung cả nhóm cùng hạn (4 ô kính): gom 1 tin cho QL
    for (const h of new Set(dk.filter(x => x.who === 'mot').map(x => x.dl))) if (c.nhac && t.min >= toMin_(h)) await once('dk3m:' + h, async () => {
      const L = dk.filter(x => x.who === 'mot' && x.dl === h && (trongNhom(x) || x.people.some(p => !p.done)));
      if (L.length) await toQL(env, { im: h >= '21:00' ? 1 : 0, title: L.length > 1 ? L.length + ' việc định kỳ chưa ai báo cáo' : L[0].name + ': chưa ai báo cáo', body: L.map(x => (L.length > 1 ? x.name + ': ' : '') + (x.people.map(p => gon(p.n)).join(', ') || 'không có bạn nào trong nhóm đi làm')).join('\n'), url: '/#dk' });
    });
    for (const x of (await rsDocs(env)).filter(y => y.date === t.date && !y.done && y.time)) {
      const m = toMin_(x.time);
      if (t.min >= m - 60 && t.min < m) await once('rs1:' + x.id, async () => {
        const ns = cfg.staff.filter(n => x.names.some(m2 => sameName(n, m2)) && !x.xn.some(m2 => sameName(n, m2)));
        if (ns.length) await notify(env, { kind: 'nhac', title: 'Roadshow lúc ' + x.time, body: x.dl ? 'Chụp 1 ảnh trước khi chạy, chạy xong gửi 1 ảnh Strava.' : 'Chuẩn bị đồ và có mặt đúng giờ.', url: x.dl ? '/#tr=rsd' : '/', admin: false, staff: ns, force: true });
      });
    }
    if (t.min >= 20 * 60) await once('dkmai', async () => {
      for (const x of await dkDay(env, addDays_(t.date, 1), cfg.staff)) { const ns = x.people.filter(p => !p.off).map(p => p.n); if (ns.length) await notify(env, { kind: 'dk', gom: { k: 'mai', t: x.name, h: x.dl }, title: 'Ngày mai: ' + x.name, body: 'Hạn ' + x.dl + (x.note ? '. ' + x.note : ''), url: '/#dk', admin: false, staff: ns, force: true }); }
    });
    // 2. Tự ghi vi phạm cuối ngày (23:00): việc hằng ngày + việc định kỳ chưa làm / trễ. OFF, báo nghỉ không tính.
    if (c.autovp && t.date >= c.vpTu && t.min >= 23 * 60) await once('vp', async () => {
      const r = await R();
      // Chốt an toàn: cả ngày gần như không ai nộp trên app (app lỗi / đang nộp chỗ khác) thì không ghi hàng loạt, chỉ báo QL
      const lam = cfg.staff.filter(n => !(r[n] && r[n].nghi)), nop = lam.filter(n => r[n] && ['sang', 'chieu', 'tiktok', 'vesinh'].some(k => r[n][k]));
      if (lam.length >= 5 && nop.length < lam.length * 0.2) return toQL(env, { title: 'Hôm nay không tự ghi vi phạm', body: 'Chỉ ' + nop.length + '/' + lam.length + ' người nộp việc trên app nên app không ghi trễ hàng loạt. Kiểm tra lại giúp.', url: '/' });
      for (const l of computeAlerts_(cfg, r, 1440).late) for (const x of l.names)
        await addVp(G, { staff: x.name, type: 'tre', label: 'Trễ hạn', content: TNAME[l.key] + ' (hạn ' + l.deadline + '): ' + x.note });
      for (const x of dk) for (const p of x.people) {
        if (x.who === 'mot') continue;   // việc chung cả nhóm: chỉ báo QL, không ghi lỗi từng bạn
        if (x.who !== 'all' && p.off) continue;
        if (!p.done) await addVp(G, { staff: p.n, type: 'tre', label: 'Trễ hạn', content: x.name + ' (hạn ' + x.dl + '): chưa làm' });
        else if (new Date(p.done.at + 7 * 36e5).toISOString().slice(11, 16) > x.dl) await addVp(G, { staff: p.n, type: 'tre', label: 'Trễ hạn', content: x.name + ': nộp trễ' });
      }
      try {
        for (const x of (await PC._today(env, t.date)).items) if (x.late) await addVp(G, { staff: x.n, type: 'tre', label: 'Leader báo trễ', content: x.label + ' (hạn ' + x.dl + '): ' + (x.done ? 'gửi Cuối ca lúc ' + x.done.time : 'chưa gửi Cuối ca, mới xong ' + x.x + '/' + x.all + ' việc') });
      } catch (e) { console.warn('vp leader', e && e.message); }
      try { const pg = await PGS.overview(env); for (const n of pg.chua) await addVp(G, { staff: n, type: 'tre', label: 'Trễ hạn', content: 'Có ca mà cả ngày chưa nhập đơn bán hàng' }); } catch (e) {}
    });
    // Ghi nhận: quá hạn khắc phục → báo QL
    for (const g of await all(env, "SELECT * FROM gn WHERE st='' AND due!='' AND due<?", t.date + ' ' + t.hm)) {
      await env.DB.prepare("UPDATE gn SET st='qua' WHERE id=?").bind(g.id).run();
      await toQL(env, { title: short(g.name) + ' chưa khắc phục: ' + g.loi, body: g.note || '', url: '/#gn' });
    }
    // 3. Kiểm quỹ theo ca
    if (c.quy) try { await quyTick(env, c, t); } catch (e) { console.warn('quy', e); }
    // 4. Cả 2 máy chạy MWG đều im > 6 phút (máy kia thay mất ~3 phút): báo cả quản lý + trưởng ca, kể cả ngoài ca
    if (c.silent) {
      const seen = await kvGet(env, 'cvql_seen'), al = await kvGet(env, 'b4_silent');
      if (seen && t.min > 8 * 60 && t.min < 22 * 60 && now() - seen > MAY_IM && now() - seen < 14 * 36e5 && al !== seen) {
        // Máy đang mở, chỉ thiếu đăng nhập: maychay.js đã báo người trong ca, sau 30 phút vẫn chưa ai đăng nhập mới báo cả hai
        const dn = Object.values((await kvGet(env, 'cvql_may')) || {}).some(m => m.mo && m.dn && now() - m.at < 150000), ph = Math.round((now() - seen) / 60000);
        if (!dn || ph >= 30) {
          await kvSet(env, 'b4_silent', seen);
          await toQL(env, { kind: 'bc4', title: 'Không máy nào chạy MWG ' + ph + ' phút', body: 'Đang ngưng gán đơn. ' + (dn ? 'Máy đang mở nhưng chưa ai đăng nhập.' : 'Mở Chrome trên máy quản lý hoặc trưởng ca là tự chạy lại.'), url: '/#cvqlcf' }, true);
        }
      }
    }
    // 5. Báo cáo QL
    if (c.bc) {
      if (t.min >= 7 * 60 + 30 && t.min < 10 * 60) await once('bc:sang', () => bcSang(env, t, cfg));
      if (t.min >= 22 * 60 + 5) await once('bc:toi', () => bcToi(env, t, cfg, dk));
      if (isoDow_(t.date) === 7 && !chuaMo_(t.date) && t.min >= 21 * 60 + 30) await once('bc:tuan', () => bcKy(env, 'w'));
      const last = addDays_(t.date, 1).slice(8) === '01';
      if (last && t.min >= 21 * 60 + 40) await once('bc:thang', () => bcKy(env, 'm'));
    }
    if (S.k.length !== n0) await kvSet(env, 'b4_sent', S);
  }

  /** Cho tin "Hôm nay của bạn" (gomgui.js): việc hằng ngày của từng người đi làm. nv = mọi nhân viên */
  async function viecNgay(env, d) {
    const G = new Ctx(env), cfg = await getConfig_(G), r = (await daysRecs_(G, cfg, d, d, await readPosts_(G)))[d], ds = {}, day = await rosterDay(env, d).catch(() => ({})); if (chuaMo_(d)) return { ds, nv: cfg.staff };
    const T = { sang: 'Share sáng', chieu: 'Share chiều', tiktok: 'TikTok', vesinh: 'Vệ sinh' };
    cfg.staff.forEach(n => { const x = r[n] || {}; if (x.nghi || x.mo || day[n] && day[n].c === 'OFF') return; ds[n] = TASK_KEYS.filter(k => !mienViec_(x, k) && !x[k]).map(k => ({ t: T[k], h: cfg.tasks[k].deadline })); });
    return { ds, nv: cfg.staff };
  }

  const tnOf = async env => (((await kvGet(env, 'cca_cfg')) || {}).nguoi || {}).tn || [];
  /* kiểm quỹ đúng các giờ QUY_E (script CVQL); lần sau của cặp mà người đã hết ca vẫn giữ → vi phạm + báo QL */
  async function quyTick(env, c, t) {
    let Q = (await kvGet(env, 'b4_quy')) || {};
    if (Q.date !== t.date) Q = { date: t.date, e: {}, bad: [] };
    const tien = (await kvGet(env, 'cvql_tien')) || null;
    const run = async () => {
      const q = ((await kvGet(env, 'cvql_q')) || []).filter(x => now() - x.at < 2 * 864e5);
      q.push({ id: 'q' + now().toString(36), t: 'run', keys: ['tien'], by: 'Tự động', at: now(), st: 'cho' });
      await kvSet(env, 'cvql_q', q.slice(-40));
      await kvSet(env, 'b4_quy_last', now());
      return now();
    };
    const res = after => tien && tien.at > after ? (tien.holders || []).map(h => ({ n: h.app || h.name || h.code, app: h.app, amt: +h.amt || 0 })) : null;
    let ch = false;
    for (const E of QUY_E) {
      const e = toMin_(E), s = Q.e[E] = Q.e[E] || {};
      if (t.min < e || t.min >= quyHet(E)) continue;
      if (!s.q1) { s.q1 = await run(); ch = true; continue; }
      if (s.r1) continue;
      const r = res(s.q1); if (!r) continue;
      s.r1 = r; ch = true;
      const day = await rosterDay(env, t.date), giu = e >= QUY_TOI ? giuQuy(r, await tnOf(env), day) : '', con = r.filter(h => !giu || h.app !== giu);   // con: phải nộp về thu ngân
      if (E === QUY_E[QUY_E.length - 1] && con.length && r.length > 1) await toQL(env, { title: 'Cuối ngày còn ' + r.length + ' bạn giữ tiền', body: con.slice(0, 5).map(h => gon(h.n) + ' ' + tr(h.amt)).join(', ') + ' chưa nộp về ' + (giu ? 'thu ngân ' + gon(giu) : '1 thu ngân') + '.', url: '/#quy' }, true);
      const dau = (Q.e[QUY_SO[E]] || {}).r1;
      if (!dau || !dau.length || !r.length) continue;
      const ve = n => day[n] && day[n].ranges.length ? Math.max(...day[n].ranges.map(x => x[1])) : 9999;
      const bad = con.filter(h => h.app && ve(h.app) <= e - 30 && dau.some(x => x.n === h.n));
      for (const b of bad) {
        if (Q.bad.some(x => x.n === b.n)) continue;
        Q.bad.push(b);
        const v = ve(b.app);
        await addVp(new Ctx(env), { staff: b.app, type: 'loi', label: 'Nộp tiền', content: 'Hết ca ' + String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0') + ', kiểm quỹ ' + E + ' vẫn giữ ' + tr(b.amt) });
        await notify(env, { kind: 'quy', title: 'Ghi lỗi: chưa nộp tiền', body: 'Bạn còn giữ ' + tr(b.amt) + ' sau khi hết ca. Nộp ngay cho ' + (giu ? 'thu ngân ' + gon(giu) : 'thu ngân') + '.', url: '/#tb', admin: false, staff: [b.app], force: true });
      }
      if (bad.length && E !== QUY_E[QUY_E.length - 1]) await toQL(env, { title: bad.length + ' NV hết ca vẫn giữ tiền', body: bad.map(b => short(b.n) + ' ' + tr(b.amt)).join(', '), url: '/#quy' });
    }
    if (ch) await kvSet(env, 'b4_quy', Q);
  }

  /* báo cáo */
  async function bcSang(env, t, cfg) {
    const K = await kpi(env), L = [];
    if (K) L.push('DS lũy kế ' + K.lk + ' tr / ' + K.tg + ' tr (' + K.pct + '%)', 'Cần ' + K.can + ' tr/ngày · còn ' + K.con + ' ngày · dự kiến ' + (K.pctDk || '?') + '%');
    const day = await rosterDay(env, t.date), off = Object.keys(day).filter(n => day[n].c === 'OFF');
    const lam = Object.keys(day).filter(n => day[n].c === 'W').length; if (lam) L.push(lam + ' bạn đi làm' + (off.length ? ', nghỉ: ' + off.map(short).join(', ') : '')); else if (off.length) L.push('Nghỉ: ' + off.map(short).join(', '));
    try { const D = await PC._duties(env, t.date); if (D.length) L.push('Leader: ' + D.map(x => gon(x.n)).join(', ')); } catch (e) { console.warn('bc leader', e && e.message); }
    const dk = await dkDay(env, t.date, cfg.staff);
    dk.forEach(x => L.push(x.name + ' (hạn ' + x.dl + '): ' + x.people.map(p => short(p.n)).join(', ')));
    try { if (CCA) L.push(...await CCA._bc(env, addDays_(t.date, -1))); } catch (e) { console.warn('bc cca', e && e.message); }
    await toQL(env, { title: 'Sáng ' + t.date.slice(8) + '/' + t.date.slice(5, 7) + (K ? ': cần ' + K.can + ' tr/ngày' : ''), body: L.join('\n'), url: '/' });
  }
  async function bcToi(env, t, cfg, dk) {
    const G = new Ctx(env), P0 = await readPosts_(G), r = (await daysRecs_(G, cfg, t.date, t.date, P0))[t.date], L = [];
    const al = computeAlerts_(cfg, r, 1440).late;
    let need = 0, ok = 0;
    cfg.staff.forEach(n => { const x = r[n] || {}; if (x.nghi || x.mo) return; TASK_KEYS.forEach(k => { if (mienViec_(x, k)) return; need++; if (!treViec_(cfg.tasks[k], x, 1440)) ok++; }); });
    if (need) L.push('Việc đúng hạn ' + ok + '/' + need);
    const gap = [].concat(...['sang', 'chieu'].map(k => P0[k].filter(p => p.gap && p.at.slice(0, 10) === t.date)));
    if (gap.length) L.push('Bài thêm sau giờ chốt: ' + gap.map(p => p.title + ' (' + (p.by ? short(p.by) + ', ' : '') + p.at.slice(11) + ')').join(', '));
    al.forEach(l => L.push(TNAME[l.key] + ' trễ: ' + l.names.map(x => short(x.name)).join(', ')));
    dk.forEach(x => { const m = x.people.filter(p => !p.done); if (m.length || trongNhom(x)) L.push(x.name + (x.who === 'mot' ? ' chưa ai báo cáo: ' : ' chưa xong: ') + (m.map(p => gon(p.n)).join(', ') || 'không có bạn nào trong nhóm đi làm')); });
    try { const pg = await PGS.overview(env); L.push('PG: ' + pg.don + ' đơn' + (pg.chua.length ? ' · chưa đơn: ' + pg.chua.map(short).join(', ') : '')); } catch (e) {}
    try { const nv = SNV ? await SNV._bc(env) : ''; if (nv) L.push(nv); } catch (e) { console.warn('bc snv', e && e.message); }
    try { const v = await trViec(env, t.date), w = {}, g = Object.keys(v.goi).filter(n => v.goi[n].some(h => h < now())); viecHan(v, t.date).forEach(x => { w[x[0]] = (w[x[0]] || 0) + 1; }); const k = Object.keys(w); if (k.length) L.push('Tờ rơi chưa phát xong: ' + k.map(n => short(n) + ' ' + w[n]).join(', ')); if (g.length) L.push('Khách tờ rơi quá 24 giờ chưa gọi: ' + g.map(n => short(n) + ' ' + v.goi[n].filter(h => h < now()).length).join(', ')); } catch (e) { console.warn('bc tr', e && e.message); }
    try { const ck = CK ? await CK._bc(env) : ''; if (ck) L.push(ck); } catch (e) { console.warn('bc ck', e && e.message); }
    try { const cn = CN ? await CN._bc(env) : ''; if (cn) L.push(cn); } catch (e) { console.warn('bc cn', e && e.message); }
    try { const jc = JC ? await JC._bc(env) : ''; if (jc) L.push(jc); } catch (e) { console.warn('bc jc', e && e.message); }
    const tien = await kvGet(env, 'cvql_tien');
    if (tien && now() - tien.at < 3 * 36e5) {
      const H = tien.holders, ten = h => gon(h.app || h.name || ''), giu = giuQuy(H, await tnOf(env), await rosterDay(env, t.date)), con = H.filter(h => !giu || h.app !== giu);
      if (H.length === 1) L.push('Quỹ: ' + ten(H[0]) + ' giữ ' + tr(+H[0].amt || 0) + ', đúng 1 bạn');
      else if (H.length) L.push('Quỹ: còn ' + H.length + ' bạn giữ, ' + con.map(h => ten(h) + ' ' + tr(+h.amt || 0)).join(', ') + ' chưa nộp về ' + (giu ? gon(giu) : '1 thu ngân'));
    }
    const don = await kvGet(env, 'cvql_don');
    if (don && t.date === new Date(don.at + 7 * 36e5).toISOString().slice(0, 10) && don.list.length) L.push('Đơn chưa gán: ' + don.list.length);
    try {   // tin nhắn khách hôm nay
      const d0 = Date.parse(t.date + 'T00:00:00+07:00'), cc = Object.assign({ open: '08:00', close: '22:00', r1: 5 }, (await kvGet(env, 'chat_cfg')) || {});
      const C = await chatStats(env, d0, d0 + 864e5, cc);
      if (C.khach) L.push('Tin nhắn: ' + C.khach + ' khách (' + C.moi + ' mới)' + (C.rep ? ' · trả lời TB ' + C.avg + ' phút' + (C.slow ? ', ' + C.slow + ' lượt chậm' : '') : '') + ' · ' + C.phone + ' SĐT'
        + (C.per.length ? ' · ' + C.per.slice(0, 4).map(x => short(x.n) + ' ' + x.cnt + ' lượt/' + x.avg + "'").join(', ') : ''));
      const Q = C.q || {};
      if (Q.ai) L.push('Máy trả lời: ' + Q.ai + ' lượt · tự xử lý ' + Math.round(100 * (Q.ai - (Q.ho || 0)) / Q.ai) + '% · chuyển NV ' + (Q.ho || 0) + (Q.down ? ' · bị chê ' + Q.down : '') + (Q.up ? ' · được khen ' + Q.up : ''));
    } catch (e) { console.error('bc chat', e && e.message); }
    try {   // bạn đi làm mà cả ngày không đọc tin nào (từ 2 tin có reo trở lên)
      const day = await rosterDay(env, t.date), X = (await all(env, 'SELECT who, SUM(xem IS NOT NULL) x, COUNT(*) n FROM ntheo WHERE at>=? AND gui IS NOT 2 GROUP BY who', Date.parse(t.date + 'T00:00:00+07:00'))).filter(y => !y.x && y.n >= 2 && cfg.staff.indexOf(y.who) >= 0 && (!day[y.who] || day[y.who].c === 'W'));
      if (X.length) L.push('Cả ngày chưa đọc tin: ' + X.map(y => gon(y.who)).join(', '));
      const N = {}; (await all(env, 'SELECT n.id,n.title,t.who FROM notifs n INDEXED BY notifs_xn JOIN ntheo t ON t.nid=n.id WHERE n.xn=1 AND n.closed=0 AND n.at>? AND t.xong IS NULL', now() - 2 * 864e5)).forEach(y => { if (cfg.staff.indexOf(y.who) >= 0) (N[y.id] = N[y.id] || { t: y.title, l: [] }).l.push(gon(y.who)); });
      Object.values(N).slice(0, 5).forEach(y => L.push('Chưa bấm Đã nắm "' + y.t + '": ' + y.l.join(', ')));
    } catch (e) { console.warn('bc doc', e && e.message); }
    const mai = addDays_(t.date, 1), dm = await dkDay(env, mai, cfg.staff);
    if (dm.length) L.push('Mai: ' + dm.map(x => x.name).join(', '));
    await toQL(env, { title: 'Cuối ngày' + (need ? ': đúng hạn ' + Math.round(ok / need * 100) + '%' : ' ' + t.date.slice(8) + '/' + t.date.slice(5, 7)) + (al.length ? ' · ' + al.reduce((a, l) => a + l.names.length, 0) + ' lượt trễ' : ''), body: L.join('\n'), url: '/' });
  }
  async function bcKy(env, p) {
    const d = await cc(env, p, 0), K = await kpi(env), L = [];
    if (K) L.push('DS ' + K.lk + '/' + K.tg + ' tr (' + K.pct + '%) · dự kiến ' + (K.pctDk || '?') + '%');
    const top = d.list.slice(0, 3), bot = d.list.slice(-3).reverse().filter(x => top.indexOf(x) < 0);
    if (top.length) L.push('Chuyên cần cao: ' + top.map(x => short(x.n) + ' ' + x.score).join(', '));
    if (bot.length) L.push('Thấp: ' + bot.map(x => short(x.n) + ' ' + x.score).join(', '));
    const vp = d.list.reduce((a, x) => a + x.vp, 0); L.push('Vi phạm: ' + vp);
    const talk = d.list.filter(x => x.score < 80 || x.vp >= 2);
    if (talk.length) L.push('Cần trao đổi: ' + talk.map(x => short(x.n)).join(', '));
    await toQL(env, { title: (p === 'w' ? 'Tuần' : 'Tháng') + ': chuyên cần TB ' + (d.list.length ? Math.round(d.list.reduce((a, x) => a + x.score, 0) / d.list.length) : 0) + (K ? ' · DS ' + K.pct + '%' : ''), body: L.join('\n'), url: '/#cc' });
  }

  /** 4.11: việc ngày mai của 1 người: ca (lịch app), trực MXH / 8NTTT (Phân công), việc định kỳ, roadshow */
  async function maiOf(env, n, d) {
    const r = (await rosterDay(env, d))[n] || null;
    const CA = ['07:30–09', '09–12', '12–15', '15–18', '18–21', '21–22'], hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    let ca = '';
    if (r) ca = r.c === 'OFF' ? 'OFF' : r.c === 'ST' ? 'Siêu thị khác' : r.pg ? ({ S: 'Ca sáng', C: 'Ca chiều', G: 'Ca gãy' }[r.kind] || 'Đi làm') + (r.ranges.length ? ' ' + r.ranges.map(x => hm(x[0]) + '–' + hm(x[1])).join(', ') : '')
      : 'Ca ' + r.cas.join(', ') + ' (' + CA[r.cas[0] - 1].split('–')[0] + '–' + CA[r.cas[r.cas.length - 1] - 1].split('–')[1] + ')';
    const wk = addDays_(d, 1 - isoDow_(d)), pc = (await kvGet(env, 'pc:' + wk)) || {};
    const mx = pc.mxh && pc.mxh[d], works = !r || r.c === 'W';
    const dk = (await dkDay(env, d).catch(() => [])).filter(x => x.people.some(p => p.n === n)).map(x => x.name + ' (hạn ' + x.dl + ')');
    return { d, ca, mxh: !!(mx && mx.n === n), img: works && ((pc.img || []).indexOf(n) >= 0 || Object.values((pc.thay || {})[d] || {}).indexOf(n) >= 0), dk };
  }

  /* ---------- routes ---------- */
  const me = s => s.role === 'admin' ? '' : s.name;
  return {
    _cron: cron, _viecNgay: viecNgay, _toQL: toQL, _addVp: async (env, o) => { const c = await cfgOf(env); return c.autovp && nowInfo_().date >= c.vpTu ? addVp(new Ctx(env), o) : 0; }, _cc: cc, _nv: nvMonth, _kpi: kpi, _dk: dkDay,
    /** Trang chủ bản 4: QL = việc sai + KPI + chuyên cần; NV = số tháng + việc định kỳ + ghi nhận cần khắc phục */
    'GET /api/b4/home': async (env, req) => {
      env = docGop(env);
      const s = await session(env, req), t = nowInfo_(), n = me(s);
      const out = { date: t.date, kpi: await kpi(env).catch(() => null), ev: EV ? await EV._mini(env, s).catch(() => null) : null, kk: KK ? await KK._mini(env, s).catch(() => null) : null, tg: H.TG ? await H.TG._mini(env, s).catch(e => { console.warn('tg mini', e && e.message); return null; }) : null, lv: H.LV ? await H.LV._mini(env, s).catch(e => { console.warn('lv mini', e && e.message); return null; }) : null,
        kh: KH ? await KH._mini(env, s).catch(e => { console.warn('kh mini', e && e.message); return null; }) : null,
        ck: CK ? await CK._mini(env, s).catch(e => { console.warn('ck mini', e && e.message); return null; }) : null,
        cca: CCA ? await CCA._mini(env, s).catch(e => { console.warn('cca mini', e && e.message); return null; }) : null, qst: QST ? await QST._mini(env, s).catch(() => null) : null, vpp: VPP ? await VPP._mini(env).catch(() => null) : null, snv: SNV ? await SNV._mini(env, s).catch(() => null) : null, cn: CN ? await CN._mini(env, s).catch(() => null) : null, jc: JC ? await JC._mini(env, s).catch(e => { console.warn('jc mini', e && e.message); return null; }) : null, nm: NM ? await NM._mini(env, s).catch(e => { console.warn('nm mini', e && e.message); return null; }) : null, qt: QT ? await QT._mini(env, s).catch(e => { console.warn('qt mini', e && e.message); return null; }) : null, bg: BG ? await BG._mini(env, s).catch(() => null) : null, pbh: PBH ? await PBH._mini(env, s).catch(() => null) : null, phep: H.PHEP ? await H.PHEP._mini(env, s).catch(() => null) : null };
      if (s.level >= 2) { out.dkq = await dkDay(env, t.date).then(l => l.map(x => { const p = x.who === 'mot' ? (x.people[0] || {}).done : null, m = x.people.filter(y => !y.off); return { t: x.name, dl: x.dl, x: x.who === 'mot' ? +!!p : m.filter(y => y.done).length, n: x.who === 'mot' ? 1 : m.length, by: p ? p.by : '', at: p ? p.at : 0 }; })).catch(() => null);
        out.sai = await viecSai(env).catch(e => (console.warn(e), [])); const w = await cc(env, 'm', 0).catch(() => null); if (w) out.cc = { label: w.label, top: w.list.slice(0, 3), bot: w.list.slice(-3).reverse() }; }
      if (n) {
        out.mon = await nvMonth(env, n).catch(() => null);
        const w = await cc(env, 'm', 0).catch(() => null), x = w && w.list.find(y => y.n === n);
        out.myCc = x ? { score: x.score, rank: x.rank, n: w.list.length, pct: x.pct, vp: x.vp } : null;
        out.dk = (await dkDay(env, t.date)).filter(x => x.people.some(p => p.n === n)).map(x => Object.assign({}, x, { me: x.people.find(p => p.n === n) }));
        out.rs = (await rsDocs(env)).filter(x => (x.date === t.date || x.date === addDays_(t.date, 1)) && x.names.some(m => sameName(n, m))).map(x => ({ date: x.date, time: x.time, done: x.dl ? x.xn.some(m => sameName(n, m)) : x.done, dl: x.dl, today: x.date === t.date, w: x.w }));
        if (out.nm && out.nm.pg) { const r = out.rs.find(x => x.today); if (r) out.nm.rs = { w: r.w, g: r.time }; }   // PG: ngày có lịch chạy mới có việc chụp nhà
        if (out.nm && !out.nm.ql && !out.nm.pg) { const r = out.rs.find(x => x.today && x.w); if (r) out.nm.khu = 'Vùng roadshow ' + r.w; }   // ngày có lịch chạy thì tìm nhà ở vùng chạy
        out.gn = (await all(env, "SELECT * FROM gn WHERE name=? AND (st='' OR st='qua') AND due!='' ORDER BY id DESC LIMIT 10", n));
        out.mai = await maiOf(env, n, addDays_(t.date, 1)).catch(() => null);
        out.bb = await canNop(env, n).catch(e => (console.warn('bb', e && e.message), null));
        if (s.level < 2) {   // 4.51: danh sách việc theo giờ hạn (public/viec.js)
          out.tr = await trCua(env, n, t.date).catch(e => (console.warn('trCua', e && e.message), null));
          if ((await kvGet(env, 'pg_cfg') || {})[n]) out.pgd = await PGS.overview(env).then(o => o.mo || o.co.indexOf(n) < 0 ? null : { don: o.chua.indexOf(n) < 0 }).catch(() => null);
        }
      }
      return out;
    },
    'GET /api/cc': async (env, req, url) => {
      await session(env, req);
      const p = url.searchParams.get('p') === 'w' ? 'w' : 'm', off = Math.max(0, Math.min(12, +url.searchParams.get('off') || 0));
      return cc(env, p, off);
    },
    /* việc định kỳ */
    'GET /api/dk': async (env, req, url) => {
      const s = await session(env, req), d = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('d') || '') ? url.searchParams.get('d') : nowInfo_().date;
      if (s.level >= 2) await dkSeed(env);
      const nay = nowInfo_().date, L = s.level >= 2 ? await dkList(env) : [];
      return { day: d, nay, tr: dkGan(L, d, -1, nay), sau: d < nay ? dkGan(L, d, 1, nay) || nay : '', list: await dkDay(env, d), tpls: s.level >= 2 ? await dkList(env) : null, staff: s.level >= 2 ? await (async () => { const ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n); return (await staffNames(env)).filter(n => ql.indexOf(n) < 0); })() : null };
    },
    'POST /api/dk/save': async (env, req) => {
      await session(env, req, 2); const b = await body(req), d = b.d || {};
      const t = { name: clip(d.name, 60), cyc: ['d', 'w', 'm', 'once'].indexOf(d.cyc) >= 0 ? d.cyc : 'w', dow: (d.dow || []).map(Number).filter(x => x >= 1 && x <= 7),
        dom: (d.dom || []).map(Number).filter(x => x >= 1 && x <= 31), date: clip(d.date, 10), who: ['xoay', 'ca', 'all', 'mot'].indexOf(d.who) >= 0 ? d.who : 'ca', nhom: ['nam', 'nu', 'nv', 'chon'].indexOf(d.nhom) >= 0 ? d.nhom : '', so: Math.max(1, Math.min(10, d.so | 0 || 1)), anh: (d.anh || []).map(x => clip(x, 40).trim()).filter(Boolean).slice(0, 10), tc: (d.tc || []).map(x => clip(x, 200)).filter(Boolean).slice(0, 12),
        pool: (d.pool || []).map(String).slice(0, 60), parts: (d.parts || []).map(x => clip(x, 60)).filter(Boolean).slice(0, 40),
        dl: /^\d{2}:\d{2}$/.test(d.dl) ? d.dl : '21:00', img: !!d.img, note: clip(d.note, 300) };
      if (t.anh.length) { t.so = t.anh.length; t.img = true; }
      if (t.nhom === 'chon' && !t.pool.length) fail(400, 'Chưa chọn ai nhận việc.'); if (t.nhom !== 'chon') t.pool = [];
      if (!t.name) fail(400, 'Chưa nhập tên việc.');
      if (b.id) await env.DB.prepare('UPDATE dk SET d=?, on_=? WHERE id=?').bind(JSON.stringify(t), b.on ? 1 : 0, b.id).run();
      else await env.DB.prepare('INSERT INTO dk(d,on_,at) VALUES(?,?,?)').bind(JSON.stringify(t), b.on === false ? 0 : 1, now()).run();
      return { tpls: await dkList(env) };
    },
    'POST /api/dk/del': async (env, req) => { await session(env, req, 2); const b = await body(req); await env.DB.prepare('DELETE FROM dk WHERE id=?').bind(b.id | 0).run(); return { tpls: await dkList(env) }; },
    'POST /api/dk/done': async (env, req) => {
      const s = await session(env, req), b = await body(req), t = nowInfo_();
      const n = s.level >= 2 && b.name ? String(b.name) : me(s); if (!n) fail(400, 'Tài khoản ADMIN không nộp việc.');
      const x = (await dkDay(env, t.date)).find(y => y.tid === (b.tid | 0)); if (!x) fail(400, 'Hôm nay không có việc này.');
      if (!x.people.some(p => p.n === n)) fail(403, 'Việc này không giao cho bạn.');
      const files = (Array.isArray(b.files) ? b.files : []).map(String).filter(f => /^[\w-]{10,}$/.test(f)).slice(0, 10);
      if (x.img && files.length < (x.so || 1) && !b.undo) fail(400, x.so > 1 ? 'Việc này cần ' + x.so + ' ảnh, mới có ' + files.length + '.' : 'Việc này cần ảnh.');
      if (!b.undo && (b.tick | 0) < x.tc.length) fail(400, 'Còn ' + (x.tc.length - (b.tick | 0)) + ' tiêu chí chưa tick.');
      const ai = x.who === 'mot' && !b.undo && x.people.map(p => p.done).find(Boolean); if (ai && ai.by !== n) fail(400, ai.by + ' đã hoàn tất việc này rồi.');
      if (b.undo) await env.DB.prepare('DELETE FROM dk_do WHERE tid=? AND day=? AND name=?').bind(x.tid, t.date, n).run();
      else await env.DB.prepare('INSERT INTO dk_do(tid,day,name,at,note,files) VALUES(?,?,?,?,?,?) ON CONFLICT(tid,day,name) DO UPDATE SET at=excluded.at, note=excluded.note, files=excluded.files')
        .bind(x.tid, t.date, n, now(), clip(b.note, 500), JSON.stringify(files)).run();
      return { list: await dkDay(env, t.date) };
    },
    /* ghi nhận NV */
    'GET /api/gn': async (env, req, url) => {
      const s = await session(env, req), n = me(s), m = /^\d{4}-\d{2}$/.test(url.searchParams.get('m') || '') ? url.searchParams.get('m') : nowInfo_().date.slice(0, 7);
      const from = Date.parse(m + '-01T00:00:00+07:00'), to = from + 32 * 864e5;
      const rows = s.level >= 2 ? await all(env, 'SELECT * FROM gn WHERE at>=? AND at<? ORDER BY id DESC', from, to) : await all(env, 'SELECT * FROM gn WHERE name=? AND at>=? AND at<? ORDER BY id DESC', n, from, to);
      return { m, loi: LOI, rows: rows.map(r => Object.assign(r, { fix_files: JSON.parse(r.fix_files || '[]') })), staff: s.level >= 2 ? await staffNames(env) : null };
    },
    'POST /api/gn': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), t = nowInfo_(), G = new Ctx(env);
      const name = String(b.name || ''); if ((await staffNames(env)).indexOf(name) < 0) fail(400, 'Chưa chọn nhân viên.');
      const loi = clip(b.loi, 40) || 'Khác', note = clip(b.note, 500);
      let muc = b.muc === 'vp' ? 'vp' : 'nhac', up = false;
      if (muc === 'nhac') {
        const from = Date.parse(t.date.slice(0, 7) + '-01T00:00:00+07:00');
        if ((await env.DB.prepare("SELECT 1 FROM gn WHERE name=? AND loi=? AND muc='nhac' AND at>=?").bind(name, loi, from).first())) { muc = 'vp'; up = true; }
      }
      const by = s.role === 'admin' ? 'Quản lý' : s.name;
      const vid = await addVp(G, { staff: name, type: muc === 'vp' ? 'loi' : 'nhac', label: muc === 'vp' ? 'Vi phạm' : 'Nhắc nhở', content: loi + (note ? ': ' + note : '') + (up ? ' (nhắc lần 2 trong tháng)' : ''), by, byId: 'gn' });
      const due = b.due && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(b.due) ? b.due : '';
      await env.DB.prepare('INSERT INTO gn(vid,name,loi,muc,note,due,need_img,st,by_,at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(vid, name, loi, muc, note, due, b.img ? 1 : 0, '', by, now()).run();
      if (muc !== 'vp' || up || due) await notify(env, { kind: 'gn', title: (muc === 'vp' ? 'Vi phạm: ' : 'Nhắc nhở: ') + loi, body: (note ? note + '\n' : '') + (up ? 'Lần 2 trong tháng nên tính vi phạm. ' : '') + (due ? 'Khắc phục trước ' + due.slice(11) + ' ' + due.slice(8, 10) + '/' + due.slice(5, 7) + '.' : ''), url: '/#gn', admin: false, staff: [name], force: true });
      // vi phạm do người ghi → biên bản 4 bậc (tin biên bản đã có nội dung lỗi nên chỉ gửi 1 tin); nhắc lần 2 app tự nâng lên thì không
      const bb = muc === 'vp' && !up ? await lapBb(env, notify, { staff: name, nd: loi + (note ? ': ' + note : ''), vp: vid, by }) : null;
      return { ok: true, muc, up, bb };
    },
    'POST /api/gn/fix': async (env, req) => {
      const s = await session(env, req), b = await body(req), g = await env.DB.prepare('SELECT * FROM gn WHERE id=?').bind(b.id | 0).first();
      if (!g || (g.name !== me(s) && s.level < 2)) fail(404, 'Không tìm thấy.');
      const files = (Array.isArray(b.files) ? b.files : []).map(String).filter(f => /^[\w-]{10,}$/.test(f)).slice(0, 6);
      if (g.need_img && !files.length) fail(400, 'Cần ảnh khắc phục.');
      await env.DB.prepare("UPDATE gn SET st='xong', fix_note=?, fix_files=?, fix_at=? WHERE id=?").bind(clip(b.note, 500), JSON.stringify(files), now(), g.id).run();
      await toQL(env, { title: short(g.name) + ' đã khắc phục: ' + g.loi, body: clip(b.note, 200), url: '/#gn' });
      return { ok: true };
    },
    'POST /api/gn/del': async (env, req) => {
      await session(env, req, 2); const b = await body(req), g = await env.DB.prepare('SELECT * FROM gn WHERE id=?').bind(b.id | 0).first();
      if (!g) fail(404, 'Không tìm thấy.');
      const G = new Ctx(env);
      const row = (await G.rows('ViPham')).find(x => Number(x.c[0]) === g.vid);
      if (row) { row.c[11] = 'Huỷ ' + nowInfo_().date; await G.update(row.id, row.c); }
      await huyBb(env, g.vid, 'gỡ ghi nhận');
      await env.DB.prepare('DELETE FROM gn WHERE id=?').bind(g.id).run();
      return { ok: true };
    },
    /* cài đặt */
    'GET /api/b4/cfg': async (env, req) => { await session(env, req, 2); return { cfg: await cfgOf(env), staff: await staffNames(env), hold: (await env.DB.prepare('SELECT COUNT(*) n FROM b4_hold').first()).n }; },
    'POST /api/b4/cfg': async (env, req) => {
      await session(env, req, 2); const b = await body(req), c = await cfgOf(env);
      ['nhac', 'autovp', 'quy', 'bc', 'silent'].forEach(k => { if (k in b) c[k] = !!b[k]; });
      if ('ql' in b) c.ql = clip(b.ql, 60);
      await kvSet(env, 'b4_cfg', c);
      return { cfg: c };
    },
    /** Gửi thử báo cáo ngay (bỏ qua giờ) */
    'POST /api/b4/test': async (env, req) => {
      await session(env, req, 2); const b = await body(req), t = nowInfo_(), cfg = await getConfig_(new Ctx(env));
      if (b.k === 'sang') await bcSang(env, t, cfg);
      else if (b.k === 'toi') await bcToi(env, t, cfg, await dkDay(env, t.date, cfg.staff));
      else await bcKy(env, b.k === 'thang' ? 'm' : 'w');
      return { ok: true };
    }
  };
}
