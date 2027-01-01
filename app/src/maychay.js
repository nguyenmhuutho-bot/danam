// Tiện ích Chrome "58250 - AI" (4.79.0): nhiều máy cùng cài, mỗi lúc chỉ MỘT máy làm việc.
// Mỗi máy báo 30 giây/lần (POST /api/cvql/may). Quyền làm nằm ở kv cvql_chu {id, at}, đổi bằng so sánh rồi ghi nên 2 máy không cùng nhận.
// Máy đang làm im quá 150 giây (tắt máy, mất mạng) hoặc hết đăng nhập thì máy khác thay; tiện ích tự ngưng ở giây 100.
// Cài đặt + trạng thái dùng chung ở bảng cvql_kho (migration 0033), đi cùng lượt báo.
import { QUY_E, quyHet } from './b4.js';
const SONG = 150000;
const TRE = 15, GIAO = 20;   // vào ca 15 phút mới báo + mở sẵn cửa sổ đăng nhập, phút 20 mới giao máy (máy của ca trước làm tiếp tới lúc đó)
export const VO_VER = '1.2.8';     // = version trong public/ti-manifest.json; sửa phần vỏ thì tăng cả 2
import { rosterCodes, caNow } from './roster.js';
export const LICH_VER = '1.14';    // = @version script lịch trong lich.js; sửa script lịch thì tăng cả 2
const CHU = { 'chu400.ttf': 'bvn400.ttf', 'chu700.ttf': 'bvn700.ttf', 'chu800.ttf': 'bvn800.ttf' };   // font dùng chung với báo giá
const VO = ['manifest.json', 'nen.js', 'cau.js', 'bang.html', 'bang.js', 'capnhat.html', 'capnhat.js', 'chu400.ttf', 'chu700.ttf', 'chu800.ttf', 'icon16.png', 'icon32.png', 'icon48.png', 'icon128.png'];

/** Chọn máy làm: còn báo + cho phép chạy; ưu tiên còn đăng nhập → máy vừa được giao tay (đã sẵn sàng) → chủ máy đang trong ca (máy đang làm giữ tới khi chủ hết ca) → máy chính → máy đang làm. ca: {id: 1|0} */
export function chonMay(ds, chinh, chu, now, ca = {}, giao = '') {
  const L = Object.keys(ds).filter(i => ds[i].mo && now - ds[i].at < SONG);
  const d = i => (ds[i].dn ? 0 : 32) + (i === giao && ds[i].sn !== 0 ? 16 : 0) + (ca[i] ? 8 : 0) + (i === chu ? (ca[i] ? 4 : 1) : 0) + (i === chinh ? 2 : 0);
  return L.sort((a, b) => d(b) - d(a) || (a < b ? -1 : 1))[0] || '';
}

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
/** Gói .zip không nén; tệp: [tên, Uint8Array] */
export function zip(tep) {
  const e = new TextEncoder(), ra = [], muc = []; let vt = 0;
  const so = (...a) => { const b = []; for (const [v, n] of a) for (let i = 0; i < n; i++) b.push((v >>> (8 * i)) & 255); return Uint8Array.from(b); };
  for (const [ten, d] of tep) {
    const t = e.encode(ten), c = crc(d), chung = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5B99, 2], [c, 4], [d.length, 4], [d.length, 4], [t.length, 2], [0, 2]];
    const h = so([0x04034b50, 4], ...chung); muc.push(so([0x02014b50, 4], [20, 2], ...chung, [0, 2], [0, 2], [0, 2], [0, 4], [vt, 4]), t);
    ra.push(h, t, d); vt += h.length + t.length + d.length;
  }
  const cd = muc.reduce((a, x) => a + x.length, 0);
  return new Blob([...ra, ...muc, so([0x06054b50, 4], [0, 4], [tep.length, 2], [tep.length, 2], [cd, 4], [vt, 4], [0, 2])]);
}

export function mayChay({ kvGet, kvSet, notify, fail, nowInfo_, phepCo = async () => false, mail = null, qt = null }) {
  const now = () => Date.now(), clip = (s, n) => String(s == null ? '' : s).slice(0, n);
  const chuOf = async env => { const r = await env.DB.prepare("SELECT v FROM kv WHERE k='cvql_chu'").first(); return { raw: r ? r.v : null, d: r ? JSON.parse(r.v) : { id: '', at: 0 } }; };
  const datChu = async (env, raw, d) => {
    const v = JSON.stringify(d);
    if (raw === null) return (await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES('cvql_chu',?)").bind(v).run()).meta.changes === 1;
    return (await env.DB.prepare("UPDATE kv SET v=? WHERE k='cvql_chu' AND v=?").bind(v, raw).run()).meta.changes === 1;
  };
  const coKho = async env => !!(await env.DB.prepare('SELECT 1 x FROM cvql_kho LIMIT 1').first());
  const ghiKho = async (env, ds, id, moi) => {
    const ks = Object.keys(ds || {}).filter(k => k.length < 80).slice(0, 400), t = now(); if (!ks.length) return 0;
    const lenh = ks.map(k => env.DB.prepare(moi ? 'INSERT OR IGNORE INTO cvql_kho(k,v,m,rev) VALUES(?,?,?,?)' : 'INSERT INTO cvql_kho(k,v,m,rev) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, m=excluded.m, rev=excluded.rev').bind(k, JSON.stringify(ds[k] === undefined ? null : ds[k]), id, t)).filter((_, i) => JSON.stringify(ds[ks[i]] ?? null).length < 9e5);
    for (let i = 0; i < lenh.length; i += 80) await env.DB.batch(lenh.slice(i, i + 80));
    return ks.length;
  };
  /** Ca hôm nay của chủ từng máy (kv cvql_ng {mã máy: mã NV}, lịch MWG): { id: { in, t, ten, sap } }. in, sap tính trễ so với giờ vào ca (TRE, GIAO). sap = từ 15 phút sau giờ vào tới hết ngày làm: mở sẵn, đăng nhập sẵn */
  const caMay = async env => {
    const ng = (await kvGet(env, 'cvql_ng')) || {}, ids = Object.keys(ng), t = nowInfo_(), out = {}; if (!ids.length) return out;
    const ma = [...new Set(Object.values(ng))], R = await rosterCodes(env, t.date, ma), T = {};
    ((await env.DB.prepare('SELECT user,name FROM llv_mwg WHERE day=? AND user IN (' + ma.map(() => '?').join(',') + ')').bind(t.date, ...ma).all()).results || []).forEach(x => { T[x.user] = x.name; });
    ids.forEach(i => { const r = R[ng[i]], c = caNow(r, t.min); out[i] = { ma: ng[i], ten: T[ng[i]] || '', in: caNow(r, t.min - GIAO).in, t: c.t, sap: r && r.length && t.min >= Math.min(...r.map(x => x[0])) + TRE && t.min < Math.max(...r.map(x => x[1])) ? 1 : 0 }; });
    return out;
  };
  /** Máy đang được giao tay (kv cvql_giao {den, tu, at, ngay, het phút}): hết ca của người nhận hoặc hết ngày thì về lại theo lịch */
  const giaoOf = async env => { const g = await kvGet(env, 'cvql_giao'), t = nowInfo_(); return g && g.den && g.ngay === t.date && t.min < g.het ? g : null; };
  const trongCa = C => Object.fromEntries(Object.keys(C).map(i => [i, C[i].in === 1 ? 1 : 0]));
  const xem = async (env, C) => {
    C = C || await caMay(env);
    const ds = (await kvGet(env, 'cvql_may')) || {}, { d } = await chuOf(env), t = now(), chinh = (await kvGet(env, 'cvql_chinh')) || '';
    return Object.keys(ds).map(id => ({ id, ten: ds[id].ten || 'Máy chưa đặt tên', cach: t - ds[id].at, song: t - ds[id].at < SONG, dn: ds[id].dn || 0, mo: ds[id].mo, t: ds[id].t || '', pb: ds[id].pb, lam: d.id === id && t - d.at < SONG, chinh: id === chinh, sn: ds[id].sn, ma: (C[id] || {}).ma || '', nguoi: (C[id] || {}).ten || '', ca: (C[id] || {}).t || '' })).sort((a, b) => b.lam - a.lam || a.cach - b.cach);
  };

  /** Quản lý (tài khoản ADMIN) + trưởng ca: { n: '@admin' | tên, ma: [mã NV], in }. in = đã vào ca 15 phút, chưa hết ca · doi = vừa vào ca chưa đủ 15 phút, hoặc đầu ngày chưa ai vào ca */
  const nguoiQl = async env => {
    const t = nowInfo_(), tk = (await kvGet(env, 'tk_ql')) || [], ten = ((await env.DB.prepare('SELECT name FROM acct WHERE role>=2').all()).results || []).map(r => r.name);
    const q = ((await env.DB.prepare("SELECT user FROM llv_mwg WHERE day=? AND dept LIKE 'BP Quản Lý%'").bind(t.date).all()).results || []).map(r => String(r.user));
    const P = [{ n: '@admin', ma: q }, ...ten.map(n => ({ n, ma: tk.filter(x => x.n === n && x.ma).map(x => String(x.ma)) }))], R = await rosterCodes(env, t.date, P.flatMap(p => p.ma));
    const dauNgay = Math.min(...Object.values(R).flatMap(L => L.map(r => r[0])));
    return P.map(p => {
      const L = p.ma.flatMap(m => R[m] || []).sort((a, b) => a[0] - b[0]), dau = L.filter(r => !L.some(q => q !== r && q[0] < r[0] && q[1] >= r[0]));   // dau = lúc bắt đầu mỗi đợt ca liền nhau
      const moi = dau.some(r => t.min >= r[0] && t.min < r[0] + TRE);
      return { ...p, in: !moi && L.some(r => t.min >= r[0] && t.min < r[1]), doi: moi || (isFinite(dauNgay) && t.min < dauNgay) };
    });
  };
  const NOI = { o: 'Phân ca', c: 'Công, Máy cũ', k: 'Kiểm quỹ' };
  /** Máy hết đăng nhập: báo người ĐANG TRONG CA (anh chốt 25/12). Đổi ca mà vẫn chưa đăng nhập thì người vào ca được báo tiếp; mỗi người 1 lần cho mỗi nơi.
   *  x.bn = {nơi: [đã báo ai]}, nơi: l Điều phối (máy ngưng hẳn) · o Phân ca · c Công, Máy cũ · k Kiểm quỹ */
  async function baoDn(env, id, x, ds, C, nho, G0) {
    const thieu = [...(x.dn ? ['l'] : []), ...new Set(x.dk)]; x.bn = Object.fromEntries(thieu.map(k => [k, x.bn[k] || []]));
    const t = now(), h = new Date(t + 7 * 36e5).getUTCHours(); if (!x.mo || h < 7 || h >= 22 || !(thieu.length || nho.length)) return;
    const P = await nguoiQl(env), c = C[id] || {}; if (G0) { const ma = k => String((C[k] || {}).ma || '-'); for (const p of P) if (p.ma.includes(ma(G0.den))) Object.assign(p, { in: true, doi: false }); else if (p.ma.includes(ma(G0.tu))) Object.assign(p, { in: false, doi: false }); }   // giao tay: người nhận coi như đang trong ca, người giao coi như đã về
    const chu = P.find(p => p.ma.includes(String(c.ma))), trong = P.filter(p => p.in), { d } = await chuOf(env);
    const khac = Object.keys(ds).find(k => k !== id && ds[k].mo && !ds[k].dn && t - ds[k].at < SONG), lam = d.id === id && t - d.at < SONG;
    const ql = trong.length ? trong : P.some(p => p.doi) ? [] : P;   // sắp có người vào ca đủ 15 phút thì đợi; không ai trong ca (hoặc chưa có lịch) thì báo cả hai
    const chuCa = chu && chu.in ? [chu] : null;
    // Đang ngưng hẳn: mọi người trong ca. Còn máy khác làm: chỉ chủ máy này, và chỉ khi chủ trong ca
    const ai = k => (k === 'l' || !lam) && khac ? chuCa || (chu ? [] : ql) : k === 'l' ? ql : chuCa || ql;
    const gui = (p, tin) => notify(env, { kind: 'cvql', url: '/#cvqlcf', ...tin, ...(p.n === '@admin' ? { admin: true, staff: false } : { admin: false, staff: [p.n], force: true }) });
    const cho = 'Bấm biểu tượng 58250 trên Chrome của ' + (x.ten || 'máy chạy') + ', chọn Đăng nhập', may = x.ten || 'Máy chạy MWG', G = new Map();
    for (const k of thieu) for (const p of ai(k)) if (!x.bn[k].includes(p.n)) { x.bn[k].push(p.n); G.set(p, [...(G.get(p) || []), k]); }
    for (const [p, L] of G) {
      if (L.includes('l')) await gui(p, { title: may + ' cần đăng nhập', body: khac ? (ds[khac].ten || 'Máy khác') + ' đang chạy thay. ' + cho : 'Đang ngưng gán đơn. ' + cho + (p !== chu ? '. Hoặc mở Chrome trên máy của bạn để chạy thay' : '') });
      else await gui(p, { title: may + ' cần đăng nhập ' + L.map(k => NOI[k]).join(' và '), body: cho });
      G.set(p, 1);
    }
    if (nho.length) for (const p of ai(nho[0])) if (!G.has(p)) await gui(p, { title: 'Sắp tới giờ ' + nho.map(k => ({ ...NOI, o: 'lấy ca' })[k]).join(' và ') + ' mà chưa đăng nhập', body: cho });
  }

  /** Dòng thời gian cho bảng tiện ích: các giờ kiểm quỹ (b4.js quyTick) + công nợ hôm nay (congno.js) */
  async function dongTG(env) {
    const L = await env.DB.prepare("SELECT k,v FROM kv WHERE k IN ('b4_quy','cn_st')").all(), K = {}; (L.results || []).forEach(x => { K[x.k] = JSON.parse(x.v); });
    const t = nowInfo_(), Q = (K.b4_quy || {}).date === t.date ? K.b4_quy.e || {} : {}, S = K.cn_st || {};
    const quy = QUY_E.map(E => {
      const q = Q[E] || {};
      return { g: E, s: q.r1 ? 'x' : q.q1 ? (now() - q.q1 > 30 * 60000 ? 'k' : 'g') : t.min >= quyHet(E) ? 'b' : 'c', at: q.q1 || 0 };
    });
    const hom = x => !!x && new Date(x + 7 * 36e5).toISOString().slice(0, 10) === t.date;
    const co = hom(S.mt) || !!S.cho, doc = hom(S.mt) && S.at >= S.mt, no = S.mt ? ((await env.DB.prepare("SELECT COUNT(*) n FROM cn_don WHERE st='mo'").first()) || {}).n || 0 : 0;
    const ban = S.ts ? new Date(S.ts + 7 * 36e5).toISOString() : '';
    const cn = S.mt ? { ban: 'Sheet ' + +ban.slice(11, 13) + 'h ngày ' + ban.slice(8, 10) + '/' + ban.slice(5, 7), ds: [
      { t: 'Sheet mới', s: hom(S.mt) ? 'x' : S.cho ? 'g' : 'c', at: hom(S.mt) ? S.mt : 0, d: S.cho ? 'Đang dán' : 'Chưa có' },
      { t: 'Đọc xong', s: S.err ? 'k' : doc && !S.cho ? 'x' : co ? 'g' : 'c', at: !S.err && doc && !S.cho ? S.at : 0, d: S.err ? 'Đọc lỗi' : co ? 'Đang đọc' : 'Chờ' },
      { t: 'Báo NV', s: doc && !S.cho && !S.err ? (S.bao ? 'g' : 'x') : 'c', at: 0, d: doc && !S.cho && !S.err ? (S.bao ? 'Chờ gửi' : 'Đã báo') : 'Chờ' },
      { t: 'Nộp bill', s: no ? 'g' : hom(S.mt) ? 'x' : 'c', at: 0, d: no ? 'Còn ' + no + ' đơn' : 'Đủ bill' }] } : null;
    return { quy, cn };
  }

  return {
    xem, giaoOf, kho: coKho,
    /** Có tiện ích đang làm không (script Tampermonkey hỏi để tự nhường) */
    async dangLam(env) { const x = (await xem(env)).find(m => m.lam); return x ? x.ten : ''; },
    /** Quản lý + trưởng ca trên lịch MWG, để chọn chủ máy */
    async ql(env) { const d = nowInfo_().date; return ((await env.DB.prepare("SELECT DISTINCT user,name FROM llv_mwg WHERE day>=date(?,'-7 day') AND day<=date(?,'+7 day') AND (dept LIKE 'BP Quản Lý%' OR dept LIKE 'BP Trưởng Ca%') ORDER BY name").bind(d, d).all()).results || []).map(x => ({ ma: x.user, ten: x.name })); },
    /** Giao tay cho 1 máy (id), '' = về lại theo lịch ca. Máy đang làm vẫn làm tới khi máy kia đăng nhập xong */
    async giao(env, den, tu, ai) {
      if (!den) { await kvSet(env, 'cvql_giao', null); return { ok: true, may: await xem(env) }; }
      const ds = (await kvGet(env, 'cvql_may')) || {}, x = ds[den], t = nowInfo_(); if (!x) fail(404, 'Không thấy máy này.');
      if (now() - x.at >= SONG) fail(409, 'Máy đó đang tắt. Mở Chrome trên máy đó rồi giao lại.'); if (!x.mo) fail(409, 'Máy đó đang tắt quyền chạy trong Cài đặt máy.');
      const C = await caMay(env), c = C[den] || {}, R = c.ma ? (await rosterCodes(env, t.date, [c.ma]))[c.ma] || [] : [], het = Math.max(0, ...R.map(r => r[1])), cu = (await giaoOf(env)) || {};
      const { d } = await chuOf(env), lam = d.id && now() - d.at < SONG ? d.id : '';
      await kvSet(env, 'cvql_giao', { den, tu: lam && lam !== den ? lam : cu.den === den ? cu.tu : '', at: now(), ngay: t.date, het: het > t.min ? het : 1440 });
      if (tu !== den && c.ma && cu.den !== den) {
        const p = (await nguoiQl(env)).find(p => p.ma.includes(String(c.ma)));
        if (p && p.n !== ai) await notify(env, { kind: 'cvql', url: '/#cvqlcf', title: 'Bạn được giao máy chạy MWG', body: 'Mở ' + (x.ten || 'laptop') + ', hiện cửa sổ đăng nhập thì vào hết các nơi, xong máy tự chạy', ...(p.n === '@admin' ? { admin: true, staff: false } : { admin: false, staff: [p.n], force: true }) });
      }
      return { ok: true, may: await xem(env) };
    },
    async chinh(env, b) {
      if (b.may !== undefined) { const n = (await kvGet(env, 'cvql_ng')) || {}; if (b.ng) n[clip(b.may, 20)] = clip(b.ng, 12); else delete n[b.may]; await kvSet(env, 'cvql_ng', n); }
      const ds = (await kvGet(env, 'cvql_may')) || {};
      if (b.xoa && ds[b.xoa]) { delete ds[b.xoa]; await kvSet(env, 'cvql_may', ds); }
      if (b.chinh !== undefined) {
        await kvSet(env, 'cvql_chinh', ds[b.chinh] ? b.chinh : ''); await kvSet(env, 'cvql_giao', null);
        const { raw, d } = await chuOf(env), c = ds[b.chinh]; if (c && c.mo && now() - c.at < SONG && d.id && d.id !== b.chinh) await datChu(env, raw, { ...d, nha: 1 });   // máy đang làm tự nhả ở nhịp sau, không để 2 máy cùng làm
      }
      return { ok: true, may: await xem(env) };
    },
    async nhip(env, b) {
      if (b.hoi) return { ok: true, may: await this.dangLam(env) };
      if (b.kham) { const s = JSON.stringify(b.kham); if (s.length < 6000) await kvSet(env, 'cvql_kham', [{ at: now(), ...b.kham }, ...((await kvGet(env, 'cvql_kham')) || [])].slice(0, 6)); return { ok: true }; }
      if (b.mail) { if (mail) await mail.bao(env, clip(b.tu, 20), { st: 'dn' }); return { ok: true }; }   // tab portal bị đưa về trang đăng nhập
      if (b.chinh) return this.chinh(env, { chinh: b.chinh });
      if (b.giao !== undefined) return this.giao(env, clip(b.giao, 20), clip(b.tu, 20));
      const id = clip(b.id, 20); if (!/^[0-9a-f-]{6,20}$/.test(id)) fail(400, 'Thiếu mã máy.');
      const t = now(), ds = (await kvGet(env, 'cvql_may')) || {}, cu = ds[id] || {};
      const x = ds[id] = { ten: clip(b.ten, 40), at: t, mo: b.mo ? 1 : 0, dn: b.dn ? cu.dn || t : 0, bn: cu.bn || {}, pb: clip(b.pb, 12), sn: b.sn === undefined ? undefined : b.sn ? 1 : 0, t: clip(b.t, 80), ban: b.ban ? 1 : 0, ml: b.ml ? 1 : 0, qt: b.qt ? 1 : 0, dk: String(b.dk || '').replace(/[^ock]/g, '') };
      for (const k of Object.keys(ds)) if (t - ds[k].at > 30 * 864e5) delete ds[k];
      const C = await caMay(env), G = await giaoOf(env), gd = G ? G.den : '';
      await baoDn(env, id, x, ds, C, [...new Set(String(b.nho || '').replace(/[^ock]/g, ''))], G);
      await kvSet(env, 'cvql_may', ds);
      if (b.moiHet && !(await coKho(env))) await ghiKho(env, { daCai: 1 }, id);
      const san = await coKho(env);
      const nap = (await kvGet(env, 'cvql_nap')) || null;
      if (san && nap && b.day && (+b.rev || 0) < nap.at) {   // máy chưa nhận cài đặt vừa chuyển từ Tampermonkey: không được ghi đè lại bằng cài đặt mặc định
        const tm = new Set(((await env.DB.prepare("SELECT k FROM cvql_kho WHERE m='tm'").all()).results || []).map(x => x.k)); for (const k of Object.keys(b.day)) if (tm.has(k)) delete b.day[k];
      }
      if (san) await ghiKho(env, b.day, id);

      // Ai được làm: máy đang làm tự nhả khi có máy hợp hơn (đang dở việc thì làm xong mới nhả), máy mới nhận ở nhịp sau
      const { raw, d } = await chuOf(env), con = t - d.at < SONG && !!d.id, nen = chonMay(ds, (await kvGet(env, 'cvql_chinh')) || '', con && !d.nha ? d.id : '', t, trongCa(C), gd);
      let lam = false;
      if (con && d.id === id) {
        if (nen === id || (b.ban && x.mo && !x.dn)) lam = await datChu(env, raw, { id, at: t }); else await datChu(env, raw, { id: '', at: 0 });
      } else if (!con && nen === id && san) lam = await datChu(env, raw, { id, at: t });
      if (lam) await kvSet(env, 'cvql_seen', t);

      const rev = +b.rev || 0, rs = san ? (await env.DB.prepare('SELECT k,v,rev,m FROM cvql_kho WHERE rev > ? ORDER BY rev LIMIT 500').bind(rev ? rev - 3000 : 0).all()).results || [] : [], kho = {};
      rs.forEach(r => { if (!rev || r.m !== id) kho[r.k] = JSON.parse(r.v); });
      const ver = (await kvGet(env, 'cvql_ver')) || '', xc = await kvGet(env, 'xc_lenh'), c2 = await chuOf(env), cm = c2.d.id && ds[c2.d.id];
      return { ok: true, lam, sap: !lam && x.mo && ((C[id] || {}).sap && !(G && G.tu === id) || gd === id) ? 1 : 0, giao: G ? { den: G.den, het: G.het } : null, san, rev: rs.length ? rs[rs.length - 1].rev : rev, kho, ver, ma: ver + '-' + LICH_VER, vo: VO_VER, nap: nap ? nap.at : 0, tl: await dongTG(env).catch(() => null), xc: lam && xc && (xc.st === 'cho' || xc.st === 'chay') ? 1 : 0, ph: lam && await phepCo(env).catch(() => false) ? 1 : 0, qt: qt && b.qt && x.mo ? await qt.giao(env, id).catch(e => { console.warn('qt giao', e && e.message); return null; }) : null, ml: mail && san && b.ml && x.mo && await mail.giao(env, id, x.ten).catch(() => 0) ? 1 : 0,
        chu: cm ? { id: c2.d.id, ten: cm.ten, cach: t - c2.d.at, t: cm.t } : null, may: await xem(env, C) };
    },
    /** Script Tampermonkey gửi cài đặt cũ lên cho tiện ích: nhận 1 lần, thay cho cài đặt mặc định đang có (bản bị thay lưu ở kv cvql_kho_cu). Muốn nhận lại thì xoá kv cvql_nap */
    async nap(env, b) {
      if (await kvGet(env, 'cvql_nap')) return { ok: true, co: 1 };
      const ds = { ...(b.ds || {}), daCai: 1 }; if (Object.keys(ds).length < 5) fail(400, 'Chưa có cài đặt để chuyển.');
      // Số liệu chạy của máy đang làm thì giữ, chỉ thay cài đặt
      if (await coKho(env)) { ['logs', 'counts', 'sessionDate', 'unSeen', 'rrIndex', 'nextScanAt', 'pendingScan', 'phanca', 'phancaErr', 'errStreak', 'loginAlertSent'].forEach(k => delete ds[k]);
        await kvSet(env, 'cvql_kho_cu', (await env.DB.prepare('SELECT k,v,m FROM cvql_kho').all()).results || []); }
      const n = await ghiKho(env, ds, 'tm'); await kvSet(env, 'cvql_nap', { at: now(), n }); return { ok: true, n };
    },
    /** Gói tiện ích kèm sẵn mã của cửa hàng */
    async goi(env, origin, ma, lich, json) {
      const lay = async f => new Uint8Array(await (await env.ASSETS.fetch(new Request('https://a/' + f))).arrayBuffer()), e = new TextEncoder();
      const tep = await Promise.all(VO.map(async f => ['58250-AI/' + f, await lay(CHU[f] || 'ti-' + f)]));
      tep.push(['58250-AI/cauhinh.json', e.encode(JSON.stringify({ goc: origin, ma, lich }))]);
      // Nút Cập nhật trong tiện ích: cùng bộ tệp, dạng JSON
      if (json) return JSON.stringify({ ver: VO_VER, tep: Object.fromEntries(tep.map(([t, d]) => { let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return [t.split('/')[1], btoa(s)]; })) });
      return zip(tep);
    }
  };
}
