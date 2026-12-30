// Thay giá (30/12): việc chung cả siêu thị. Quản lý mở đợt, chọn bạn nào bận, app chia theo số mã trưng bày (nạp file tồn) hoặc theo khu khi chưa có file.
// Bảng D1 (migration 0045): tg_dot (đợt; mo=0 là nháp, nhân viên chưa thấy), tg_sp (phần của từng bạn), tg_anh (ảnh báo xong). kv: tg_ton (file tồn gần nhất), tg_map (nhóm hàng → khu), tg_tu (đợt cuối tháng app tự soạn).
// Ghi nhiều dòng luôn qua json_each trong 1 câu: mỗi lượt gọi chỉ được 50 truy vấn D1.
import { nowInfo_, addDays_ } from './gas/core.js';
import { rosterDay } from './roster.js';

const W_CA = 20;        // khu không đếm được mã (POSM, đầu line…) tính bằng 20 mã khi đã có file tồn
const MAX_SP = 4000;
const TC = 3;           // 3 ý phải tick khi báo xong (chữ ở public/thaygia.js)
/** Khu thay giá theo sheet THAY GIÁ. vs = tên khu trên sơ đồ vệ sinh (để biết ai quen khu nào), ca = khu luôn tính cả khu */
export const KHU = [
  { id: 'tv', ten: 'Tivi/Audio: tivi, loa thanh, dàn máy', vs: /^TIVI/i },
  { id: 'tl', ten: 'Tủ lạnh 1, 2', vs: /^TỦ LẠNH/i },
  { id: 'mg', ten: 'Máy giặt 2 tầng: máy giặt, máy sấy, máy rửa chén', vs: /^MÁY GIẶT/i },
  { id: 'ml', ten: 'ML/MNN', vs: /^ML\/MNN/i },
  { id: 'mln', ten: 'MLN, Bục RO', vs: /^(MLN|BỤC RO)/i },
  { id: 'vk', ten: 'Vách kính: quạt điều hoà, quạt đứng, loa karaoke', vs: /VÁCH KÍNH|^LOA$/i },
  { id: 'l1', ten: 'Gia dụng 1: nồi cơm, nồi lẩu, áp suất, nồi chiên, bếp nướng, bếp điện đôi, hút mùi', vs: /^GIA DỤNG 1/i },
  { id: 'l2', ten: 'Gia dụng 2: bếp gas, bếp điện đơn, máy xay, máy ép, pha cà phê, bình siêu tốc, bình thuỷ điện', vs: /^GIA DỤNG 2/i },
  { id: 'l3', ten: 'Gia dụng 3: quạt, sưởi, đèn, lọc không khí, hút ẩm, hút bụi, bàn ủi, sấy tóc', vs: /^GIA DỤNG 3/i },
  { id: 'l5', ten: 'Gia dụng vách 2: lò vi sóng, lò nướng, loa kéo', vs: /^GIA DỤNG VÁCH 2/i },
  { id: 'l4', ten: 'Gia dụng vách 3: chảo, nồi, bộ nồi, bình giữ nhiệt, dụng cụ nhà bếp, bộ lau nhà', vs: /^GIA DỤNG VÁCH 3/i },
  { id: 'tp', ten: 'Tủ phone', vs: /^TỦ PHONE/i },
  { id: 'btn', ten: 'BTN: bàn trải nghiệm', vs: /^BTN/i, ca: 1 },
  { id: 'pk', ten: 'Phụ kiện 1, 2', vs: /^PHỤ KIỆN/i },
  { id: 'dh', ten: 'Đồng hồ 1, 2', vs: /^ĐỒNG HỒ/i },
  { id: 'lap', ten: 'PK/Laptop/ĐSD 2 mặt: laptop, gia dụng ĐSD và bỏ mẫu, cạo râu, cân, loa bluetooth, loa vi tính', vs: /LAPTOP/i },
  { id: 'dl', ten: 'Đầu line', vs: /^ĐẦU LINE/i, ca: 1 },
  { id: 'ps', ten: 'Trần nhà, sàn nhà: NO POSM, QR, banner, POSM ô kính', vs: /^TRẦN NHÀ/i, ca: 1 }
];
const IDS = KHU.map(k => k.id), tenKhu = id => (KHU.find(k => k.id === id) || {}).ten || id;
/** Nhóm hàng → khu. Xét từ trên xuống, dòng khớp đầu tiên thắng (nên thứ tự có ý nghĩa) */
const LUAT = [
  ['-', /^khuyến mãi/], ['lap', /^gia dụng (đsd|bỏ mẫu)|chăm sóc sức khỏe|cạo râu|cân điện tử|cân sức khỏe|loa di động|loa bluetooth|loa vi tính/], ['l4', /vệ sinh nhà cửa|lau nhà/],
  ['l3', /quạt sạc|quạt treo|đèn sạc|đèn bàn|đèn pin|ổ cắm|vợt muỗi/],
  ['vk', /quạt điều h(òa|oà)|máy làm mát|quạt cây|quạt đứng|quạt hơi nước/], ['l3', /máy sấy tóc/], ['mg', /máy giặt|rửa chén|rửa bát|máy sấy(?! thực phẩm)|tủ chăm sóc quần áo/],
  ['tl', /tủ lạnh|tủ đông|tủ mát|tủ ướp|tủ rượu/], ['mln', /lọc nước|nước nóng lạnh|cây nước|cây nóng lạnh|lõi lọc/], ['ml', /máy lạnh|điều h(òa|oà)|nước nóng|bình nóng lạnh/],
  ['tv', /tivi|ti vi|loa thanh|dàn máy|amply|dàn âm thanh/], ['l5', /lò vi sóng|lò nướng|loa kéo/], ['vk', /karaoke/],
  ['pk', /phụ kiện|ốp lưng|ốp điện|bao da|dây cáp|cáp sạc|sạc|tai nghe|thẻ nhớ|miếng dán|chuột|bàn phím|usb|camera|giá đỡ|gậy chụp|balo|túi/],
  ['dh', /đồng hồ|vòng đeo|smartwatch|smartband/], ['tp', /điện thoại|smartphone|máy tính bảng|tablet|ipad|iphone/], ['lap', /laptop|macbook|máy in|màn hình|máy tính/], ['vk', /loa/],
  ['l1', /nồi cơm|nồi chiên|hút mùi|lẩu|áp suất|nồi điện|bếp nướng|bếp điện âm|bếp (điện |từ |điện từ )?đôi/], ['l2', /bếp|máy xay|máy ép|vắt cam|bình thu[ỷy]|bình th[ủu]y|siêu tốc|bình đun|pha cà phê|làm sữa|đánh trứng/],
  ['l3', /quạt|đèn|sưởi|lọc không khí|hút bụi|robot|bàn ủi|bàn là|hút ẩm/], ['l4', /chảo|nồi|dao|thớt|hộp|bình giữ nhiệt|bình nước|chén|dụng cụ|vỉ nướng|đồ dùng/]
];
const chuan = s => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim();
const thap = s => chuan(s).toLowerCase();
/** Khu của 1 sản phẩm: theo quản lý đã xếp nhóm hàng > theo tên nhóm hàng > theo tên sản phẩm. '' = chưa rõ, '-' = không cần thay giá */
export function khuCua(nhom, ten, map) {
  const k = thap(nhom); if (k && map && map[k]) return map[k];
  if (/karaoke/.test(k) && /loa kéo/.test(thap(ten))) return 'l5';   // cùng nhóm hàng: loa kéo ở Vách 2, loa karaoke ở Vách kính
  for (const s of [k, thap(ten)]) if (s) { const r = LUAT.find(x => x[1].test(s)); if (r) return r[0]; }
  return '';
}

/**
 * Chia phần. R = mọi dòng của đợt, free = dòng cần chia, w = {tên: 1 | 0.5} (bạn bận không có trong w), uu = {khu: [tên quen khu]}.
 * Trả {ma: tên}. Ai quen khu nào nhận khu đó trước, tới khi đủ phần; còn lại cắt khối liền nhau cho người đang thiếu nhiều nhất. Không ai trống việc nếu còn chia được.
 */
export function chia(R, free, w, uu) {
  const ten = Object.keys(w).filter(n => w[n] > 0), fr = new Set(free), out = {}; if (!ten.length || !free.length) return out;
  const nang = {}; ten.forEach(n => { nang[n] = 0; }); let tong = 0;
  R.forEach(c => { if (fr.has(c)) tong += c.kl; else if (c.nv in nang) { nang[c.nv] += c.kl; tong += c.kl; } });
  const sw = ten.reduce((a, n) => a + w[n], 0), dich = {}; ten.forEach(n => { dich[n] = tong * w[n] / sw; });
  const con = n => dich[n] - nang[n], cho = (n, c) => { out[c.ma] = n; nang[n] += c.kl; };
  const nhieu = L => L.reduce((a, n) => con(n) > con(a) + 1e-9 ? n : a);
  const lay = (n, L, m) => { let s = 0; while (L.length && s + L[0].kl <= m + 1e-9) { s += L[0].kl; cho(n, L.shift()); } };   // lấy từ đầu khối tới khi đủ m
  const khoi = []; free.slice().sort((a, b) => IDS.indexOf(a.khu) - IDS.indexOf(b.khu) || a.stt - b.stt).forEach(c => { const g = khoi.find(x => x.k === c.khu) || (khoi.push({ k: c.khu, L: [] }), khoi[khoi.length - 1]); g.L.push(c); });
  // 1. người quen khu
  khoi.forEach(g => {
    const q = (uu[g.k] || []).filter(n => n in nang);
    q.forEach((n, i) => {
      if (!g.L.length) return; const s = g.L.reduce((a, c) => a + c.kl, 0);
      if (g.L[0].ca) { const m = nhieu(q); if (con(m) >= g.L[0].kl / 2) cho(m, g.L.shift()); return; }
      lay(n, g.L, Math.min(con(n) + 0.5, Math.ceil(s / (q.length - i)))); if (g.L.length && g.L.length <= 3 && con(n) > 0) lay(n, g.L, Infinity);
    });
  });
  // 2. phần còn lại, khối nặng trước
  const s = g => g.L.reduce((a, c) => a + c.kl, 0);
  khoi.filter(g => g.L.length).sort((a, b) => s(b) - s(a)).forEach(g => {
    while (g.L.length) { const n = nhieu(ten); if (g.L[0].ca || g.L.length <= 3) { lay(n, g.L, Infinity); continue; } const truoc = g.L.length; lay(n, g.L, con(n) + 0.5); if (g.L.length === truoc) cho(n, g.L.shift()); if (g.L.length && g.L.length <= 3) lay(n, g.L, Infinity); }
  });
  // 3. bạn nào còn trống thì nhận bớt của bạn đang nhiều việc nhất
  for (const n of ten) {
    if (nang[n]) continue;
    const cua = m => free.filter(c => out[c.ma] === m), d = ten.filter(m => m !== n && cua(m).length > 1).sort((a, b) => nang[b] / w[b] - nang[a] / w[a])[0]; if (!d) continue;
    const L = cua(d), nua = Math.max(1, Math.floor(L.length / 2)); L.slice(-nua).forEach(c => { nang[d] -= c.kl; cho(n, c); });
  }
  return out;
}

export function tgRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL } = H;
  const now = () => Date.now(), all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [], one = (env, q, ...a) => env.DB.prepare(q).bind(...a).first();
  const vn = ms => new Date(ms + 252e5).toISOString(), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), gio = ms => vn(ms).slice(11, 16) + ' ' + dm(vn(ms));
  const me = s => s.role === 'admin' ? '' : s.name, byOf = s => s.role === 'admin' ? 'ADMIN' : s.name, js = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
  const isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
  const hanOf = (d, t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); if (!isDay(d) || !m || +m[1] > 23 || +m[2] > 59) fail(400, 'Hạn xong chưa đúng.'); return Date.parse(d + 'T' + m[1].padStart(2, '0') + ':' + m[2] + ':00+07:00'); };
  const rows = (env, id) => all(env, 'SELECT ma,stt,khu,ten,nv,kl,ca,tick,xong FROM tg_sp WHERE dot=? ORDER BY stt', id);
  async function dotOf(env, id, mo) { const k = await one(env, 'SELECT * FROM tg_dot WHERE id=?', String(id || '')); if (!k) fail(404, 'Đợt thay giá này không còn.'); if (mo && k.dong) fail(400, 'Đợt này đã đóng.'); return k; }
  const lamLuc = '/#thaygia';

  /** Nhân viên được chia (không tính tài khoản quản lý) */
  async function doi(env) { const ql = ((await kvGet(env, 'tk_ql')) || []).map(x => x.n); return (await staffNames(env)).filter(n => ql.indexOf(n) < 0); }
  /** Lịch ngày đó: {tên: '' | 'OFF' | 'ST'}, chưa có lịch coi như đi làm */
  async function lich(env, ngay) { const D = await rosterDay(env, ngay).catch(() => ({})), o = {}; (await doi(env)).forEach(n => { o[n] = { c: D[n] && D[n].c !== 'W' ? D[n].c : '', ca: D[n] && D[n].c === 'W' ? (D[n].am && D[n].pm ? 'cả ngày' : D[n].am ? 'ca sáng' : 'ca chiều') : '' }; }); return o; }
  /** Ai quen khu nào: người giữ khu vệ sinh */
  async function quen(env) {
    const r = await one(env, "SELECT v FROM props WHERE k='VS_MAP'"), Z = (js(r && r.v, null) || {}).zones || [], o = {};
    KHU.forEach(k => { o[k.id] = [...new Set(Z.filter(z => k.vs.test(chuan(z.name))).flatMap(z => z.persons || []))]; }); return o;
  }
  /** Dòng của đợt theo khu đã chọn + file tồn gần nhất */
  async function dungSp(env, khu) {
    const T = await kvGet(env, 'tg_ton'), map = (await kvGet(env, 'tg_map')) || {}, theo = {}; (T ? T.sp : []).forEach(x => { const k = khuCua(x[2], x[1], map); (theo[k] = theo[k] || []).push(x); });
    const L = []; KHU.filter(k => khu.indexOf(k.id) >= 0).forEach(k => {
      const sp = k.ca ? [] : theo[k.id] || [];
      if (sp.length) sp.forEach(x => L.push({ ma: x[0], khu: k.id, ten: x[1], kl: 1, ca: 0 })); else L.push({ ma: 'khu:' + k.id, khu: k.id, ten: k.ten, kl: T ? W_CA : 1, ca: 1 });
    });
    return L.map((x, i) => Object.assign(x, { stt: i + 1, nv: '', tick: 0, xong: 0 }));
  }
  const ghiSp = (env, id, L) => env.DB.prepare("INSERT OR REPLACE INTO tg_sp(dot,ma,stt,khu,ten,nv,kl,ca) SELECT ?, json_extract(value,'$[0]'), json_extract(value,'$[1]'), json_extract(value,'$[2]'), json_extract(value,'$[3]'), json_extract(value,'$[4]'), json_extract(value,'$[5]'), json_extract(value,'$[6]') FROM json_each(?)").bind(id, JSON.stringify(L.map(c => [c.ma, c.stt, c.khu, c.ten, c.nv, c.kl, c.ca])));
  const ghiNv = (env, id, M) => env.DB.prepare("UPDATE tg_sp SET nv=j.n FROM (SELECT json_extract(value,'$[0]') m, json_extract(value,'$[1]') n FROM json_each(?)) j WHERE tg_sp.dot=? AND tg_sp.ma=j.m AND tg_sp.xong=0").bind(JSON.stringify(Object.entries(M)), id);
  /** Báo nhiều bạn trong 2 câu D1: cất vào ngom, lượt cron 5 phút gom mỗi bạn 1 tin (gomgui.js). L = [{n, title, body}], k = 'han' (gửi ngay lượt tới) | 'dau' (tin đầu ca), moi = việc vừa giao: bỏ dấu "thôi nhắc" cũ, tu = máy tự nhắc: bỏ bạn đã thôi nhắc */
  async function bao(env, d, L, o = {}) {
    if (!L.length) return; const lap = 'tg:' + d.id, ten = JSON.stringify(L.map(x => x.n)), v = JSON.stringify(L.map(x => [x.n, x.title, x.body.slice(0, 600)]));
    if (o.moi) await env.DB.prepare('DELETE FROM nlap WHERE lap=? AND who IN (SELECT value FROM json_each(?))').bind(lap, ten).run();
    await env.DB.prepare("INSERT INTO ngom(at,d,k,who,t,h,title,body,url,kind,lap) SELECT ?,?,?,json_extract(value,'$[0]'),?,?,json_extract(value,'$[1]'),json_extract(value,'$[2]'),?,'tg',? FROM json_each(?)" + (o.tu ? " WHERE json_extract(value,'$[0]') NOT IN (SELECT who FROM nlap WHERE lap='" + lap + "')" : ''))
      .bind(now(), vn(now()).slice(0, 10), o.k || 'han', 'Thay giá', vn(d.han).slice(11, 16), lamLuc, lap, v).run();
  }
  /** Báo bạn vừa được thêm phần (đợt đã giao) */
  async function baoThem(env, k, R0, R1) {
    if (!k.mo) return; const cu = new Map(R0.map(c => [c.ma, c.nv])), them = {}; R1.forEach(c => { if (c.nv && !c.xong && cu.get(c.ma) !== c.nv) (them[c.nv] = them[c.nv] || []).push(c); });
    await bao(env, k, Object.keys(them).map(n => ({ n, title: 'Thay giá: bạn được thêm phần', body: tomTat(them[n]) + '. Hạn ' + gio(k.han) + '.' })), { moi: 1 });
  }
  /** "Tivi, loa thanh (24 mã), Các ụ đầu line" */
  const tomTat = L => { const o = {}; L.forEach(c => { o[c.khu] = o[c.khu] || { n: 0, ca: 0 }; if (c.ca) o[c.khu].ca = 1; else o[c.khu].n++; }); return Object.keys(o).map(k => tenKhu(k) + (o[k].n ? ' (' + o[k].n + ' mã)' : '')).join('; '); };
  /** Ai đang tham gia (bỏ bạn đã nghỉ việc) */
  async function wOf(env, k) { const w = js(k.ng, {}), D = await doi(env), o = {}; Object.keys(w).forEach(n => { if (D.indexOf(n) >= 0) o[n] = w[n]; }); return o; }
  /** Chia free của đợt k rồi ghi, báo người được thêm */
  async function chiaLai(env, k, R, free, truoc) {
    const w = await wOf(env, k), M = chia(R, free, w, await quen(env)), R1 = R.map(c => c.ma in M ? Object.assign({}, c, { nv: M[c.ma] }) : c);
    if (Object.keys(M).length) await ghiNv(env, k.id, M).run(); await baoThem(env, k, truoc || R, R1); return Object.keys(M).length;
  }
  /** Tạo đợt nháp + chia luôn */
  async function taoDot(env, ngay, han, khu, ghi, by) {
    const w = {}; (await doi(env)).forEach(n => { w[n] = 1; });   // anh chốt 30/12: mọi bạn đều có phần, kể cả OFF theo lịch; ai nghỉ thay giá thì quản lý chọn
    const L = await dungSp(env, khu), M = chia(L, L, w, await quen(env)), id = 'G' + now().toString(36).toUpperCase(); L.forEach(c => { c.nv = M[c.ma] || ''; });
    await env.DB.batch([ghiSp(env, id, L), env.DB.prepare('INSERT INTO tg_dot(id,ngay,han,ghi,tao,by_,ng,khu) VALUES(?,?,?,?,?,?,?,?)').bind(id, ngay, han, ghi, now(), by, JSON.stringify(w), JSON.stringify(khu))]);
    return id;
  }
  /** File tồn / cách xếp khu vừa đổi: đợt đang mở dựng lại các khu CHƯA ai làm gì, khu đã tick hoặc đã xong giữ nguyên */
  async function dungLai(env) {
    let n = 0;
    for (const k of await all(env, 'SELECT * FROM tg_dot WHERE dong=0')) {
      const R = await rows(env, k.id), giu = new Set(R.filter(c => c.tick || c.xong).map(c => c.khu)), cu = R.filter(c => giu.has(c.khu)), coMa = new Set(cu.map(c => c.ma));
      const moi = (await dungSp(env, js(k.khu, IDS))).filter(c => !giu.has(c.khu) && !coMa.has(c.ma)); moi.forEach(c => { c.stt += 10000; });
      const w = await wOf(env, k), M = chia(cu.concat(moi), moi, w, await quen(env)); moi.forEach(c => { c.nv = M[c.ma] || ''; });
      const bo = R.filter(c => !giu.has(c.khu)).map(c => c.ma), st = [env.DB.prepare('DELETE FROM tg_sp WHERE dot=? AND tick=0 AND xong=0 AND ma IN (SELECT value FROM json_each(?))').bind(k.id, JSON.stringify(bo))];
      if (moi.length) st.push(ghiSp(env, k.id, moi)); await env.DB.batch(st);
      if (k.mo) await bao(env, k, [...new Set(moi.map(c => c.nv).filter(Boolean))].map(n => ({ n, title: 'Thay giá: đã chia lại phần của bạn', body: tomTat(moi.filter(c => c.nv === n)) + '. Hạn ' + gio(k.han) + '.' })), { moi: 1 });
      n++;
    }
    return n;
  }
  const xemTon = async env => { const T = await kvGet(env, 'tg_ton'), map = (await kvGet(env, 'tg_map')) || {}; if (!T) return null; const g = {}, dem = {}; T.sp.forEach(x => { const k = khuCua(x[2], x[1], map), t = chuan(x[2]) || '(không ghi nhóm)'; g[t] = g[t] || { t, n: 0, k: {} }; g[t].n++; g[t].k[k] = (g[t].k[k] || 0) + 1; dem[k] = (dem[k] || 0) + 1; }); return { at: T.at, by: T.by, f: T.f || '', n: T.sp.length, dem, nhom: Object.values(g).sort((a, b) => (b.k[''] || 0) - (a.k[''] || 0) || b.n - a.n) }; };
  const conLai = R => { const o = {}; R.forEach(c => { if (c.nv && !c.xong) (o[c.nv] = o[c.nv] || []).push(c); }); return o; };
  async function nhac(env, k, who, dau, tu) {
    const C = conLai(await rows(env, k.id)), L = Object.keys(C).filter(n => !who || who.indexOf(n) >= 0);
    const chua = n => { const l = C[n].filter(c => c.ca || !c.tick); return l.length ? l : C[n]; };
    await bao(env, k, L.map(n => ({ n, title: dau, body: 'Còn: ' + tomTat(chua(n)) + '. Hạn ' + gio(k.han) + '. Thay xong chụp ảnh báo trong app.' })), { tu, moi: !tu });
    return L;
  }

  /** Cron 5 phút: chiều trước ngày cuối tháng soạn sẵn đợt nháp · chưa giao thì nhắc QL · nhắc trước hạn 2 giờ · quá hạn báo */
  const dichNgay = t => { const mai = addDays_(t.date, 1), cuoi = d => addDays_(d, 1).slice(8) === '01'; return t.min >= 1020 && cuoi(mai) ? mai : cuoi(t.date) ? t.date : ''; };
  /** Hỏi trước khi chạy cron thật (1 câu D1): phần lớn các ngày không có gì */
  const can = async env => { const t = nowInfo_(); return t.min >= 420 && t.min < 1435 && (!!dichNgay(t) || !!(await one(env, 'SELECT 1 x FROM tg_dot WHERE dong=0 AND mo>0'))); };
  async function cron(env) {
    const t = nowInfo_(), dich = dichNgay(t); if (t.min < 420 || t.min >= 1435) return;
    if (dich) {
      const tu = (await kvGet(env, 'tg_tu')) || {};
      if (tu.ngay !== dich) {
        await kvSet(env, 'tg_tu', { ngay: dich, at: now() });
        if (!(await one(env, 'SELECT 1 x FROM tg_dot WHERE ngay=? AND dong=0', dich))) { await taoDot(env, dich, hanOf(dich, '23:00'), IDS, '', 'App'); await toQL(env, { kind: 'tg', title: 'Thay giá cuối tháng ' + dm(dich) + ': app đã chia sẵn', body: 'Mở xem bạn nào bận thì chọn, rồi bấm Giao việc. Nhân viên chưa thấy gì tới khi được giao.', url: lamLuc }); }
      } else if (!tu.nh && dich === t.date && t.min >= 480) {
        await kvSet(env, 'tg_tu', Object.assign(tu, { nh: 1 }));
        if (await one(env, 'SELECT 1 x FROM tg_dot WHERE ngay=? AND dong=0 AND mo=0', dich)) await toQL(env, { kind: 'tg', title: 'Thay giá hôm nay chưa giao việc', body: 'App đã chia sẵn, mở xem lại rồi bấm Giao việc.', url: lamLuc });
      }
    }
    for (const k of await all(env, 'SELECT * FROM tg_dot WHERE dong=0 AND mo>0')) {
      const left = k.han - now();
      if (!k.sang && k.ngay === t.date && t.min < 720) {   // giao từ hôm trước: nằm trong tin "Hôm nay của bạn"
        await env.DB.prepare('UPDATE tg_dot SET sang=1 WHERE id=?').bind(k.id).run();
        if (vn(k.mo).slice(0, 10) < t.date) { const C = conLai(await rows(env, k.id)); await bao(env, k, Object.keys(C).map(n => ({ n, title: 'Hôm nay thay giá', body: tomTat(C[n]) + '. Hạn ' + gio(k.han) + '.' })), { k: 'dau', tu: true }); }
      }
      if (left > 0 && left <= 72e5 && k.nhac !== k.han) { await env.DB.prepare('UPDATE tg_dot SET nhac=han WHERE id=?').bind(k.id).run(); await nhac(env, k, null, 'Thay giá sắp tới hạn', true); }
      if (left <= 0) {
        const C = conLai(await rows(env, k.id)), L = Object.keys(C);
        if (!L.length) { await env.DB.prepare('UPDATE tg_dot SET dong=1 WHERE id=?').bind(k.id).run(); continue; }
        if (k.tre !== k.han) { await env.DB.prepare('UPDATE tg_dot SET tre=han WHERE id=?').bind(k.id).run(); await nhac(env, k, null, 'Thay giá quá hạn, làm nốt ngay', true); await toQL(env, { kind: 'tg', title: 'Thay giá quá hạn: ' + L.length + ' bạn chưa xong', body: L.map(n => n + ': ' + tomTat(C[n])).join('\n'), url: lamLuc }); }
      }
    }
  }
  /** Trang Hôm nay. NV chỉ thấy đợt đã giao có phần của mình */
  async function mini(env, s) {
    const n = me(s) || '-', ql = s.level >= 2, L = await all(env, "SELECT d.id,d.ngay,d.han,d.mo, COUNT(*) t, SUM(s.xong>0) x, SUM(s.nv=?1) mt, SUM(s.nv=?1 AND s.xong>0) mx, COUNT(DISTINCT CASE WHEN s.nv=?1 AND s.xong=0 THEN s.khu END) mk, COUNT(DISTINCT CASE WHEN s.xong=0 THEN s.nv END) cn, MAX(CASE WHEN s.nv=?1 THEN s.xong END) mat FROM tg_dot d JOIN tg_sp s ON s.dot=d.id WHERE d.dong=0 GROUP BY d.id ORDER BY d.han", n);
    const o = L.filter(x => ql || x.mo && x.mt); return o.length ? o : null;
  }
  const view = (k, R, A) => ({ id: k.id, ngay: k.ngay, han: k.han, ghi: k.ghi, by: k.by_, mo: k.mo, dong: k.dong, ng: js(k.ng, {}), khu: js(k.khu, IDS), sp: R, anh: A.map(a => ({ khu: a.khu, nv: a.nv, at: a.at, files: js(a.files, []) })) });

  return {
    _cron: cron, _can: can, _mini: mini,
    'GET /api/tg': async (env, req) => {
      const s = await session(env, req), n = me(s), ql = s.level >= 2, out = { now: now(), me: n, ql, khu: KHU.map(k => ({ id: k.id, ten: k.ten, ca: k.ca || 0 })), dot: [] };
      for (const k of await all(env, 'SELECT * FROM tg_dot WHERE dong=0 ' + (ql ? '' : 'AND mo>0 ') + 'ORDER BY han')) {
        const R = await rows(env, k.id), cua = n ? R.filter(c => c.nv === n) : []; if (!ql && !cua.length) continue;
        const A = ql ? await all(env, 'SELECT * FROM tg_anh WHERE dot=? ORDER BY at', k.id) : await all(env, 'SELECT * FROM tg_anh WHERE dot=? AND nv=? ORDER BY at', k.id, n), v = view(k, ql ? R : cua, A);
        if (ql) v.lich = await lich(env, k.ngay); else delete v.ng; out.dot.push(v);
      }
      if (ql) { out.ton = await xemTon(env); out.cu = await all(env, 'SELECT d.id,d.ngay,d.han,COUNT(*) t,SUM(s.xong>0) x,SUM(s.xong>d.han) tre FROM tg_dot d JOIN tg_sp s ON s.dot=d.id WHERE d.dong=1 GROUP BY d.id ORDER BY d.han DESC LIMIT 12'); }
      return out;
    },
    'GET /api/tg/dot': async (env, req, url) => { await session(env, req, 2); const k = await dotOf(env, url.searchParams.get('id')); return Object.assign(view(k, await rows(env, k.id), await all(env, 'SELECT * FROM tg_anh WHERE dot=? ORDER BY at', k.id)), { lich: {} }); },
    /** NV: tick từng mã đã thay */
    'POST /api/tg/tick': async (env, req) => {
      const s = await session(env, req), b = await body(req), n = me(s), k = await dotOf(env, b.dot, true); if (!n || !k.mo) fail(400, 'Đợt này chưa giao cho bạn.');
      const ma = [].concat(b.ma || []).map(String).slice(0, 500); await env.DB.prepare('UPDATE tg_sp SET tick=? WHERE dot=? AND nv=? AND xong=0 AND ca=0 AND ma IN (SELECT value FROM json_each(?))').bind(b.on ? now() : 0, k.id, n, JSON.stringify(ma)).run();
      return { ok: true };
    },
    /** NV: báo xong phần của mình ở 1 khu: đủ tick, 3 ý xác nhận, ảnh */
    'POST /api/tg/xong': async (env, req) => {
      const s = await session(env, req), b = await body(req), n = me(s), k = await dotOf(env, b.dot, true); if (!n || !k.mo) fail(400, 'Đợt này chưa giao cho bạn.');
      const L = (await rows(env, k.id)).filter(c => c.nv === n && c.khu === String(b.khu) && !c.xong); if (!L.length) fail(400, 'Khu này không còn phần nào của bạn, tải lại trang.');
      const sot = L.filter(c => !c.ca && !c.tick).length; if (sot) fail(400, 'Còn ' + sot + ' mã chưa thay.');
      if ((b.tc | 0) < TC) fail(400, 'Phải tick đủ ' + TC + ' ý xác nhận.');
      const files = [...new Set((Array.isArray(b.files) ? b.files : []).map(String).filter(f => /^[\w-]{10,}$/.test(f)))].slice(0, 10); if (!files.length) fail(400, 'Chụp ít nhất 1 ảnh khu đã thay giá.');
      const at = now(), D = env.DB; await D.batch([D.prepare('UPDATE tg_sp SET xong=? WHERE dot=? AND nv=? AND khu=? AND xong=0 AND (ca=1 OR tick>0)').bind(at, k.id, n, L[0].khu), D.prepare('INSERT INTO tg_anh(dot,khu,nv,at,files) VALUES(?,?,?,?,?)').bind(k.id, L[0].khu, n, at, JSON.stringify(files))]);
      const r = await one(env, 'SELECT COUNT(*) c, SUM(nv=?) m FROM tg_sp WHERE dot=? AND xong=0', n, k.id);
      if (!r.c) await toQL(env, { kind: 'tg', title: 'Thay giá ' + dm(k.ngay) + ' đã xong cả siêu thị', body: 'Bạn báo xong cuối: ' + n + '. Mở xem ảnh từng khu.', url: lamLuc });
      return { tre: at > k.han, con: r.m || 0 };
    },

    /* ---------- quản lý ---------- */
    'POST /api/tg/tao': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), han = hanOf(b.ngay, b.gio); if (han <= now()) fail(400, 'Hạn xong đã qua, chọn lại.');
      if (await one(env, 'SELECT 1 x FROM tg_dot WHERE dong=0')) fail(400, 'Đang có 1 đợt chưa đóng. Đóng hoặc xoá đợt đó trước.');
      const khu = IDS.filter(k => [].concat(b.khu || []).indexOf(k) >= 0); if (!khu.length) fail(400, 'Chọn ít nhất 1 khu.');
      return { id: await taoDot(env, b.ngay, han, khu, chuan(b.ghi).slice(0, 300), byOf(s)) };
    },
    /** Nạp file tồn: sp = [[mã, tên, nhóm hàng, số lượng]] */
    'POST /api/tg/ton': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req), co = new Map();
      (Array.isArray(b.sp) ? b.sp : []).forEach(x => { const ma = chuan(x && x[0]).slice(0, 60), ten = chuan(x && x[1]).slice(0, 140); if (ma && ten && ma.slice(0, 4) !== 'khu:' && !co.has(ma)) co.set(ma, [ma, ten, chuan(x[2]).slice(0, 80), Math.max(0, +x[3] || 0)]); });
      if (!co.size) fail(400, 'File không có mã nào dùng được.'); if (co.size > MAX_SP) fail(400, 'File có ' + co.size + ' mã, nhiều hơn mức ' + MAX_SP + '. Lọc lại chỉ hàng trưng bày.');
      await kvSet(env, 'tg_ton', { at: now(), by: byOf(s), f: chuan(b.f).slice(0, 80), sp: [...co.values()] });
      return { n: co.size, dot: await dungLai(env) };
    },
    /** Xếp nhóm hàng vào khu: {map: {nhóm: khu | '-' | ''}} ('-' = không thay giá, '' = để app tự xếp) */
    'POST /api/tg/map': async (env, req) => {
      await session(env, req, 2); const b = await body(req), m = (await kvGet(env, 'tg_map')) || {};
      Object.keys(b.map || {}).slice(0, 300).forEach(k => { const v = String(b.map[k] || ''), t = thap(k).slice(0, 80); if (!v) delete m[t]; else if (v === '-' || IDS.indexOf(v) >= 0) m[t] = v; });
      await kvSet(env, 'tg_map', m); return { dot: await dungLai(env) };
    },
    /** Đổi mức tham gia của 1 bạn: w = 1 làm đủ · 0.5 bận một phần · 0 bận hẳn */
    'POST /api/tg/ng': async (env, req) => {
      await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot, true), n = String(b.n || ''), w = +b.w, ng = js(k.ng, {}); if ((await doi(env)).indexOf(n) < 0) fail(400, 'Không thấy nhân viên này.');
      if ([0, 0.5, 1].indexOf(w) < 0) fail(400, 'Mức chưa đúng.'); const cu = ng[n] || 0; if (w) ng[n] = w; else delete ng[n]; if (!Object.keys(ng).length) fail(400, 'Phải còn ít nhất 1 bạn làm.');
      k.ng = JSON.stringify(ng); const R = await rows(env, k.id), con = R.filter(c => !c.xong), cua = con.filter(c => c.nv === n);
      await env.DB.prepare('UPDATE tg_dot SET ng=? WHERE id=?').bind(k.ng, k.id).run();
      if (!k.mo) return { n: await chiaLai(env, k, R, con) };
      // đã giao: chỉ đụng phần CHƯA làm của bạn này, các bạn khác giữ nguyên phần đang có
      if (!w) return { n: await chiaLai(env, k, R, cua) };
      if (w < cu) { const L = cua.filter(c => !c.tick), bot = L.slice(Math.ceil(L.length / 2)); return { n: bot.length ? await giaoKhac(env, k, R, bot, n) : 0 }; }
      return { n: 0, lai: cu < w };
    },
    /** Chia lại mọi phần chưa ai tick */
    'POST /api/tg/lai': async (env, req) => { await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot, true), R = await rows(env, k.id), f = R.filter(c => !c.xong && (!c.tick || !k.mo)); if (!f.length) fail(400, 'Không còn phần nào chưa làm.'); return { n: await chiaLai(env, k, R, f) }; },
    /** Chuyển phần chưa xong của `tu` ở 1 khu sang `den` */
    'POST /api/tg/doi': async (env, req) => {
      await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot, true), tu = String(b.tu || ''), den = String(b.den || ''), R = await rows(env, k.id), L = R.filter(c => c.nv === tu && c.khu === String(b.khu) && !c.xong);
      if ((await doi(env)).indexOf(den) < 0) fail(400, 'Chọn người nhận.'); if (!L.length) fail(400, 'Phần này đã xong hoặc đã đổi người, tải lại.');
      const M = {}; L.forEach(c => { M[c.ma] = den; }); await ghiNv(env, k.id, M).run(); const ng = js(k.ng, {}); if (!ng[den]) { ng[den] = 1; await env.DB.prepare('UPDATE tg_dot SET ng=? WHERE id=?').bind(JSON.stringify(ng), k.id).run(); }
      await baoThem(env, k, R, R.map(c => M[c.ma] ? Object.assign({}, c, { nv: den }) : c)); return { n: L.length };
    },
    'POST /api/tg/giao': async (env, req) => {
      await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot, true); if (k.mo) fail(400, 'Đợt này đã giao rồi.'); if (k.han <= now()) fail(400, 'Hạn xong đã qua, sửa giờ trước khi giao.');
      const R = await rows(env, k.id); if (R.some(c => !c.nv)) fail(400, 'Còn phần chưa có người.'); const C = conLai(R);
      const r = await env.DB.prepare('UPDATE tg_dot SET mo=? WHERE id=? AND mo=0').bind(now(), k.id).run(); if (!r.meta.changes) fail(400, 'Đợt này đã giao rồi.');
      await bao(env, k, Object.keys(C).map(n => ({ n, title: 'Thay giá ' + dm(k.ngay) + ': phần của bạn', body: tomTat(C[n]) + '. Hạn ' + gio(k.han) + '. ' + (k.ghi ? k.ghi + '. ' : '') + 'Mở app xem danh sách, thay xong chụp ảnh báo.' })), { moi: 1 });
      return { n: Object.keys(C).length };
    },
    /** Ảnh chưa đạt: mở lại phần của 1 bạn ở 1 khu */
    'POST /api/tg/mo': async (env, req) => {
      await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot, true), nv = String(b.nv || ''), khu = String(b.khu || ''), ly = chuan(b.ly).slice(0, 200);
      const r = await env.DB.prepare('UPDATE tg_sp SET xong=0,tick=0 WHERE dot=? AND khu=? AND nv=? AND xong>0').bind(k.id, khu, nv).run(); if (!r.meta.changes) fail(400, 'Phần này chưa báo xong.');
      await notify(env, { kind: 'tg', title: 'Thay giá: làm lại ' + tenKhu(khu), body: (ly ? ly + '. ' : '') + 'Quản lý xem ảnh thấy chưa đạt. Thay lại rồi chụp ảnh báo lại.', url: lamLuc, admin: false, staff: [nv], force: true, lap: 'tg:' + k.id, moi: 1 }); return { ok: true };
    },
    'POST /api/tg/nhac': async (env, req) => { await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot, true); if (!k.mo) fail(400, 'Đợt này chưa giao.'); const L = await nhac(env, k, b.nv ? [String(b.nv)] : null, now() > k.han ? 'Thay giá quá hạn, làm nốt ngay' : 'Nhắc thay giá'); if (!L.length) fail(400, 'Không còn ai chưa xong.'); return { n: L.length }; },
    /** Sửa hạn, ghi chú · đóng · xoá */
    'POST /api/tg/dot': async (env, req) => {
      await session(env, req, 2); const b = await body(req), k = await dotOf(env, b.dot), D = env.DB;
      if (b.xoa) { await D.batch(['tg_dot WHERE id', 'tg_sp WHERE dot', 'tg_anh WHERE dot'].map(x => D.prepare('DELETE FROM ' + x + '=?').bind(k.id))); return { ok: true }; }
      if ('dong' in b) await D.prepare('UPDATE tg_dot SET dong=? WHERE id=?').bind(b.dong ? 1 : 0, k.id).run();
      if (b.gio) await D.prepare('UPDATE tg_dot SET han=?,ghi=? WHERE id=?').bind(hanOf(b.ngay || k.ngay, b.gio), chuan(b.ghi).slice(0, 300), k.id).run();
      return { ok: true };
    }
  };
  /** Chia `bot` cho mọi người trừ n */
  async function giaoKhac(env, k, R, bot, n) { const w = js(k.ng, {}); delete w[n]; if (!Object.keys(w).length) return 0; return chiaLai(env, Object.assign({}, k, { ng: JSON.stringify(w) }), R, bot); }
}
