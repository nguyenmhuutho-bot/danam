// Quy trình (01/01/2027, app 4.127.0): tài liệu quy trình công ty, tra nhanh theo tình huống. Giao diện public/quytrinh.js.
// Bảng D1 (migration 0050): qt, qt_nam, qt_hoi, qt_tep. kv: qt_cfg {token, mk} link chia sẻ + mật khẩu (KHÔNG ghi vào repo) · qt_st lần đọc link gần nhất.
// Máy chủ app không mở được link công ty nên nhờ tiện ích Chrome ở siêu thị (ti-nen.js docLink): app giao từng yêu cầu, tiện ích gọi rồi trả nguyên kết quả về đây.
// Tiện ích chỉ là người chạy thay: đổi cách đọc link thì sửa ở đây, không phải cập nhật tiện ích.
// Anh chốt 01/01: PG không có mục này; tài liệu ql=1 chỉ quản lý xem; có bản mới thì báo quản lý trước, quản lý bấm gửi NV mới thấy. Không dùng AI.

const GOC = 'https://cloud.tgdd.vn', GIO = 3600e3, NGAY = 864e5, LAI = 4 * GIO, TO = 12e6;   // LAI: đọc hỏng thì bao lâu sau thử lại · TO: tệp to hơn thì không lấy về
const DAV = [() => '/public.php/webdav/', t => '/public.php/dav/files/' + t + '/'];
const XIN = '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:getlastmodified/><d:getcontentlength/><d:getetag/><d:resourcetype/></d:prop></d:propfind>';
const now = () => Date.now(), nfc = s => String(s == null ? '' : s).normalize('NFC'), clean = (s, n) => nfc(s).replace(/\s+/g, ' ').trim().slice(0, n || 200);
const fold = s => nfc(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const tenTep = p => p.split('/').pop(), js = (s, d) => { try { return JSON.parse(s) || d; } catch { return d; } };
const xml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
const giai = s => { try { return decodeURIComponent(s); } catch { return s; } };

/** Trả lời PROPFIND của Nextcloud → [{p đường dẫn tính từ gốc link, thu thư mục, size, etag, ngay}], bỏ chính thư mục đang hỏi. Không phải danh sách thì null */
export function docXml(t, goc) {
  if (!/<[a-z]*:?multistatus/i.test(t || '')) return null;
  const tim = (s, k) => { const m = new RegExp('<(?:\\w+:)?' + k + '(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?' + k + '>', 'i').exec(s); return m ? xml(m[1].trim()) : ''; };
  return [...t.matchAll(/<(?:\w+:)?response(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?response>/gi)].map(m => {
    const s = m[1], h = nfc(giai(tim(s, 'href').replace(/^https?:\/\/[^/]+/, ''))), i = h.indexOf(goc), d = Date.parse(tim(s, 'getlastmodified'));
    return { p: (i >= 0 ? h.slice(i + goc.length) : h).replace(/^\/+|\/+$/g, ''), thu: /<(?:\w+:)?collection\b/i.test(s), size: +tim(s, 'getcontentlength') || 0, etag: tim(s, 'getetag').replace(/^W\/|"/g, ''), ngay: d ? new Date(d + 7 * GIO).toISOString().slice(0, 10) : '' };
  });
}
/** Nhóm theo thư mục trên link */
export const nhomOf = p => { const d = fold(p.split('/').slice(0, -1).join(' ')); return /chinh sach/.test(d) ? 'Chính sách' : /ban hang|avakids/.test(d) ? 'Bán hàng' : /doi tra/.test(d) ? 'Đổi trả' : 'Vận hành khác'; };
/** Tên tệp viết hoa hết → tên đọc được. Viết tóm tắt xong thì thay bằng tên gọn */
export function tenGon(p) {
  const s = clean(tenTep(p).replace(/\.\w{2,5}$/, '').replace(/_/g, ' ').replace(/^(BÁN HÀNG|ĐỔI TRẢ|KHÁC)\s*-\s*/i, ''), 160); if (s !== s.toUpperCase()) return s;
  const t = s.toLowerCase().replace(/\b(pmh|otp|pos|app|mwg|cccd|imei|ict|hssv|po|co|cs\d+|hd\d+|v\d+|t\d+\.\d+)\b/g, x => x.toUpperCase()).replace(/tgdđ\.đmx-/g, '').replace(/đmx/g, 'ĐMX').replace(/apple/g, 'Apple').replace(/iphone/g, 'iPhone');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/** 0 giờ thứ 2 tuần này, giờ VN. Anh chốt 01/01: link chỉ đọc 1 tuần 1 lần vào thứ 2 */
export const thu2 = t => { const d = Math.floor((t + 7 * GIO) / NGAY); return (d - (d + 3) % 7) * NGAY - 7 * GIO; };
const LA_TEP = /\.(pdf|docx?|xlsx?|pptx?|mp4|mov|jpe?g|png)$/i;

/** So danh sách trên link với bảng qt. Lần đầu bảng chưa có etag thì chỉ so dung lượng */
export function soSanh(link, D) {
  const con = new Map(D.map(d => [d.id, d])), moi = [], doi = [], lai = [], du = [];
  const nhan = (f, d) => { con.delete(d.id); const khac = d.etag ? d.etag !== f.etag && d.size !== f.size || d.etag !== f.etag && !!f.ngay && f.ngay > d.ngay : !!d.size && d.size !== f.size; if (khac) doi.push([d, f]); else if (d.etag !== f.etag || d.path !== f.p || d.mat) lai.push([d, f]); };
  const tim = k => f => { const d = [...con.values()].find(x => k(x, f)); if (d) nhan(f, d); else du.push(f); };
  link.forEach(tim((d, f) => d.path === f.p));
  const c2 = du.splice(0); c2.forEach(tim((d, f) => tenTep(d.path) === tenTep(f.p)));   // tệp bị dời thư mục
  const c3 = du.splice(0); c3.forEach(tim((d, f) => !!d.etag && d.etag === f.etag));   // tệp bị đổi tên
  moi.push(...du);
  return { moi, doi, lai, mat: [...con.values()].filter(d => !d.mat) };
}

export function qtRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail, toQL } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first(), run = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).run();
  const pgOf = async env => (await kvGet(env, 'pg_cfg')) || {};
  async function ctx(env, req, lv) {
    const s = await session(env, req, lv), P = { me: s.role === 'admin' ? '' : s.name, by: s.role === 'admin' ? 'ADMIN' : s.name, ql: s.level >= 2 };
    if (!P.ql && (await pgOf(env))[P.me]) fail(403, 'Mục Quy trình dành cho nhân viên siêu thị.');
    return P;
  }
  /** NV phải bấm Đã nắm: nhân viên siêu thị, trừ PG và quản lý */
  const nvOf = async env => { const pg = await pgOf(env), ql = ((await kvGet(env, 'tk_ql')) || []).map(x => String(x.n)); return (await staffNames(env)).filter(n => !pg[n] && ql.indexOf(n) < 0); };
  const XEM = P => P.ql ? "st<>'an'" : "st='ok' AND ql=0";
  const docOf = async (env, id) => (await one(env, 'SELECT id,ten,st,ql,doi,cu,gui,ct IS NOT NULL co FROM qt WHERE id=?', clean(id, 40))) || fail(404, 'Không thấy quy trình này.');
  const linkOf = async env => { const c = await kvGet(env, 'qt_cfg'); return c && c.token ? { url: GOC + '/index.php/s/' + c.token, mk: c.mk || '' } : null; };

  /* ---------- đọc link công ty qua tiện ích Chrome ---------- */
  // qt_st: { at lần giao gần nhất, ok lần đọc trọn gần nhất, may, id lượt, kieu 0|1 cách gọi, cho [thư mục còn phải hỏi], ds [tệp đã thấy], tep [mã tài liệu chờ lấy tệp], loi, n }
  const yeuCau = (c, S) => {
    const h = { Authorization: 'Basic ' + btoa(c.token + ':' + (c.mk || '')), 'X-Requested-With': 'XMLHttpRequest' }, goc = DAV[S.kieu](c.token), u = p => GOC + goc + p.split('/').map(encodeURIComponent).join('/');
    if (S.cho.length) return { id: S.id, b: 'd', url: u(S.cho[0]) + (S.cho[0] ? '/' : ''), method: 'PROPFIND', headers: { ...h, Depth: '1', 'Content-Type': 'application/xml' }, body: XIN };
    if (S.tep.length) return { id: S.id, b: S.tep[0].id, url: u(S.tep[0].p), method: 'GET', headers: h, tep: 1 };
    return null;
  };
  /** Kèm theo nhịp 30 giây của tiện ích: thứ 2 giao 1 lượt đọc; hôm đó không máy nào mở hoặc đọc hỏng thì làm bù, đọc được rồi thì thôi tới thứ 2 sau */
  let NGU = 0;   // tiện ích hỏi 30 giây 1 lần: còn lâu mới tới giờ thì 5 phút mới đọc D1 lại
  async function giao(env, may) {
    if (now() < NGU) return null; const S = (await kvGet(env, 'qt_st')) || {}, t = now(); if (S.at && !S.ep && (S.ok >= thu2(t) || t - S.at < LAI)) { NGU = t + 3e5; return null; }
    const c = await kvGet(env, 'qt_cfg'); if (!c || !c.token) { NGU = t + 3e5; return null; }
    const M = { at: t, ok: S.ok || 0, dau: S.dau || t, bao: S.bao || 0, may, id: t.toString(36), kieu: S.kieu || 0, thu: 0, cho: [''], ds: [], tep: [], loi: '', n: S.n || 0 };
    await kvSet(env, 'qt_st', M); return yeuCau(c, M);
  }
  async function hong(env, S, loi) {
    S.loi = clean(loi, 400); S.cho = []; S.tep = []; S.ds = [];
    if (now() - Math.max(S.dau, thu2(now())) > NGAY && !S.bao) { S.bao = 1; await toQL(env, { kind: 'qt', title: 'Tuần này chưa đọc được link quy trình', body: 'Quy trình mới có thể chưa vào app. ' + S.loi, url: '/#qt' }).catch(() => 0); }
    await kvSet(env, 'qt_st', S); return { ok: true, qt: null };
  }
  /** Tiện ích trả kết quả 1 yêu cầu → ghi lại, giao yêu cầu kế. b: {id, b, st, txt} | {id, b, st, manh, tong, du} | {id, b, loi} */
  async function nhan(env, b) {
    const S = (await kvGet(env, 'qt_st')) || {}, c = await kvGet(env, 'qt_cfg'); if (!c || !S.id || b.id !== S.id) return { ok: true, qt: null };
    if (S.cho.length) {
      if (b.b !== 'd') return { ok: true, qt: yeuCau(c, S) };
      const L = +b.st === 207 ? docXml(b.txt, DAV[S.kieu](c.token)) : null;
      if (!L) {
        const vi = b.loi ? 'Máy siêu thị không mở được link: ' + b.loi : +b.st === 401 ? 'Link đổi mật khẩu hoặc hết hạn (401).' : 'Link trả về ' + b.st + '. ' + clean(String(b.txt || '').replace(/<[^>]+>/g, ' '), 200);
        if (S.cho[0] === '' && !S.thu) { S.thu = 1; S.kieu = S.kieu ? 0 : 1; S.vi = vi; await kvSet(env, 'qt_st', S); return { ok: true, qt: yeuCau(c, S) }; }   // thử kiểu địa chỉ còn lại 1 lần
        return hong(env, S, (S.vi && S.vi !== vi ? S.vi + ' ' : '') + vi);
      }
      const o = S.cho.shift(); S.thu = 1;
      L.filter(x => x.p !== o).forEach(x => { if (x.thu) { if (S.cho.length < 60 && x.p.split('/').length < 8) S.cho.push(x.p); } else if (LA_TEP.test(x.p) && S.ds.length < 400) S.ds.push({ p: x.p, size: x.size, etag: x.etag, ngay: x.ngay }); });
      if (!S.cho.length) await chot(env, S);
    } else if (S.tep.length && b.b === S.tep[0].id) {
      const i = b.manh | 0, n = b.tong | 0;
      if (+b.st === 200 && typeof b.du === 'string' && b.du.length < 9e5 && n > 0 && n <= 30 && i < n) {
        if (!i) await run(env, 'DELETE FROM qt_tep WHERE id=?', b.b);
        await run(env, 'INSERT OR REPLACE INTO qt_tep(id,manh,tong,du,at) VALUES(?,?,?,?,?)', b.b, i, n, b.du, now());
        if (i + 1 < n) return { ok: true, qt: null, tiep: 1 };
      }
      S.tep.shift();   // xong, hoặc tải lỗi thì bỏ qua: vẫn báo quản lý và mở được bản gốc
    }
    await kvSet(env, 'qt_st', S); return { ok: true, qt: yeuCau(c, S) };
  }
  /** Đã có đủ danh sách: ghi bản mới, bản đổi, bản bị gỡ; báo quản lý 1 tin */
  async function chot(env, S) {
    const D = await all(env, 'SELECT id,path,ten,nhom,ngay,etag,size,st,doi,mat FROM qt'), K = soSanh(S.ds, D), t = now(), co = new Set(D.map(d => d.id)), L = [], tep = [];
    if (D.length && S.ds.length < D.filter(d => !d.mat).length / 2) return hong(env, S, 'Link chỉ thấy ' + S.ds.length + ' tệp, ít bất thường nên app chưa đổi gì.');
    K.lai.forEach(([d, f]) => L.push(env.DB.prepare('UPDATE qt SET path=?, etag=?, size=?, mat=0 WHERE id=?').bind(f.p, f.etag, f.size, d.id)));
    K.doi.forEach(([d, f]) => { L.push(env.DB.prepare('UPDATE qt SET path=?, etag=?, size=?, ngay=?, mat=0, cu=1, at=?, ver=?, doi=CASE WHEN st=\'ok\' THEN 1 ELSE doi END WHERE id=?').bind(f.p, f.etag, f.size, f.ngay, t, t, d.id)); tep.push({ id: d.id, p: f.p, size: f.size }); });
    K.moi.forEach((f, i) => { let id = 'n' + (t + i).toString(36); while (co.has(id)) id += 'x'; co.add(id); f.ten = tenGon(f.p); L.push(env.DB.prepare("INSERT INTO qt(id,path,ten,nhom,ngay,etag,size,st,at,ver) VALUES(?,?,?,?,?,?,?,'cho',?,?)").bind(id, f.p, f.ten, nhomOf(f.p), f.ngay, f.etag, f.size, t, t)); tep.push({ id, p: f.p, size: f.size }); });
    K.mat.forEach(d => L.push(env.DB.prepare('UPDATE qt SET mat=1, at=? WHERE id=?').bind(t, d.id)));
    for (let i = 0; i < L.length; i += 40) await env.DB.batch(L.slice(i, i + 40));
    S.ok = t; S.bao = 0; S.loi = ''; S.n = S.ds.length; S.ds = []; S.ep = 0; S.tep = tep.filter(x => /\.pdf$/i.test(x.p) && x.size > 0 && x.size < TO).slice(0, 12).map(x => ({ id: x.id, p: x.p }));
    await dem(env);
    const an = d => d.st !== 'an'; K.doi = K.doi.filter(x => an(x[0])); K.mat = K.mat.filter(an);
    const T = [[K.moi.map(f => f.ten), 'Mới'], [K.doi.map(x => x[0].ten), 'Vừa sửa'], [K.mat.map(d => d.ten), 'Không còn trên link']].filter(x => x[0].length), tong = T.reduce((a, x) => a + x[0].length, 0);
    if (tong) await toQL(env, { kind: 'qt', title: tong === 1 ? (K.moi.length ? 'Có quy trình mới: ' : K.doi.length ? 'Quy trình vừa sửa: ' : 'Quy trình bị gỡ: ') + T[0][0][0] : tong + ' quy trình có thay đổi', body: (tong > 1 ? T.map(x => x[1] + ': ' + x[0].slice(0, 6).join('; ') + (x[0].length > 6 ? ' và ' + (x[0].length - 6) + ' mục nữa' : '')).join('\n') + '\n' : '') + (K.moi.length + K.doi.length ? 'NV chưa thấy. Nhờ Claude viết tóm tắt, rồi mở app bấm Gửi cho NV.' : 'Mở app để gỡ hoặc giữ lại.'), url: '/#qt' });
  }

  /** kv qt_dem {n việc chờ quản lý, L quy trình đã gửi NV 30 ngày nay}: tính lại khi có gì đổi. Trang chủ mỗi máy hỏi 3 phút 1 lần nên chỉ đọc đúng dòng này, không dò bảng (hạn mức D1) */
  async function dem(env) {
    const n = ((await one(env, "SELECT (SELECT COUNT(*) FROM qt WHERE st='cho' OR (st='ok' AND (doi=1 OR mat=1)))+(SELECT COUNT(*) FROM qt_hoi WHERE tl='') n")) || {}).n || 0;
    const d = { n, L: await all(env, "SELECT id,ten,gui FROM qt WHERE st='ok' AND ql=0 AND gui>? ORDER BY gui LIMIT 20", now() - 30 * NGAY) }; await kvSet(env, 'qt_dem', d); return d;
  }
  /** Trang chủ: NV = quy trình chưa bấm Đã nắm; quản lý = số mục chờ xử lý */
  async function mini(env, s) {
    const d = (await kvGet(env, 'qt_dem')) || await dem(env); if (s.level >= 2) return { n: d.n };
    const L = d.L.filter(x => x.gui > now() - 30 * NGAY); if (!L.length) return { n: 0, ds: [] }; if ((await pgOf(env))[s.name]) return null;
    const x = new Set((await all(env, 'SELECT m.id FROM json_each(?) j JOIN qt_nam m ON m.id=json_extract(j.value,\'$.id\') AND m.gui=json_extract(j.value,\'$.gui\') AND m.nv=?', JSON.stringify(L), s.name)).map(r => r.id)), ds = L.filter(r => !x.has(r.id));
    return { n: ds.length, ds };
  }

  return {
    _mini: mini, _giao: giao, _nhan: nhan,

    'GET /api/qt': async (env, req) => {
      const P = await ctx(env, req), t = now();
      const ds = await all(env, 'SELECT id,path,ten,nhom,trang,ngay,ql,sc,st,doi,mat,cu,gui,ver,ct IS NOT NULL co FROM qt WHERE ' + XEM(P)), moi = ds.filter(d => d.gui);
      const nam = moi.length ? await all(env, 'SELECT m.id,m.nv FROM qt_nam m JOIN qt ON qt.id=m.id AND qt.gui=m.gui WHERE qt.gui>?' + (P.ql ? '' : ' AND m.nv=?'), ...[t - 60 * NGAY].concat(P.ql ? [] : [P.me])) : [], N = P.ql ? await nvOf(env) : [];
      ds.forEach(d => {
        d.tep = tenTep(d.path); d.thu = d.path.split('/').slice(0, -1).join('/'); delete d.path; if (!P.ql) { delete d.st; delete d.doi; delete d.mat; }
        if (!d.gui || t - d.gui > 60 * NGAY) { d.gui = 0; return; } const x = nam.filter(m => m.id === d.id).map(m => m.nv);
        if (P.ql) { d.chua = N.filter(n => x.indexOf(n) < 0); d.nam = N.length - d.chua.length; } else d.nam = x.length ? 1 : 0;
      });
      const hoi = await all(env, 'SELECT id,q,nv,at,tl,tl_at,doc FROM qt_hoi WHERE ' + (P.ql ? '1=1' : "(tl<>'' OR nv=?)") + ' ORDER BY id DESC LIMIT 300', ...(P.ql ? [] : [P.me]));
      hoi.forEach(h => { if (!P.ql && h.nv !== P.me) delete h.nv; });
      const S = P.ql ? (await kvGet(env, 'qt_st')) || {} : null;
      return { v: ds.reduce((a, d) => Math.max(a, d.ver), 0) + '-' + ds.length + '-' + +P.ql, ql: P.ql, me: P.me, now: t, nv: N.length, ds: ds.map(d => { delete d.ver; return d; }), hoi, link: P.ql ? await linkOf(env) : null, st: S && { ok: S.ok || 0, loi: S.loi || '', dang: !!((S.cho || []).length || (S.tep || []).length) && t - S.at < 10 * 6e4 } };
    },
    /** Tóm tắt + chữ trong tài liệu: nặng, máy giữ lại theo số bản v */
    'GET /api/qt/chu': async (env, req) => {
      const P = await ctx(env, req);
      return { ds: (await all(env, 'SELECT id,tk,ct,chu FROM qt WHERE ' + XEM(P))).map(d => ({ id: d.id, tk: d.tk, ct: js(d.ct, null), chu: js(d.chu, []) })) };
    },
    'POST /api/qt/nam': async (env, req) => {
      const P = await ctx(env, req), d = await docOf(env, (await body(req)).id); if (P.ql) return { ok: 1 };
      if (d.st !== 'ok' || d.ql || !d.gui) fail(409, 'Quy trình này vừa thay đổi, mở lại giúp.');
      await run(env, 'INSERT OR IGNORE INTO qt_nam(id,gui,nv,at) VALUES(?,?,?,?)', d.id, d.gui, P.me, now()); return { ok: 1 };
    },
    /** Quản lý: gui gửi cho NV · rieng chỉ quản lý xem · go gỡ khỏi app · giu bản bị gỡ trên link nhưng vẫn giữ · doc đọc lại link ngay */
    'POST /api/qt/act': async (env, req) => {
      await ctx(env, req, 2); const b = await body(req), t = now();
      if (b.a === 'doc') { if (!(await kvGet(env, 'qt_cfg'))) fail(409, 'Chưa gắn link quy trình.'); const S = (await kvGet(env, 'qt_st')) || {}; S.ep = 1; NGU = 0; await kvSet(env, 'qt_st', S); const M = Object.values((await kvGet(env, 'cvql_may')) || {}).some(m => m.qt && m.mo && t - m.at < 150000); return { ok: 1, may: M }; }
      const d = await docOf(env, b.id);
      if (b.a === 'gui') {
        if (d.st === 'ok' && !d.doi && d.gui && t - d.gui < 6e4) return { ok: 1 };   // bấm 2 lần
        if (!d.co || d.cu) fail(409, d.co ? 'Tóm tắt còn theo bản cũ. Nhờ Claude viết lại rồi hãy gửi NV.' : 'Chưa có tóm tắt nên NV chưa đọc được gì. Nhờ Claude viết rồi hãy gửi NV.');   // NV không mở được bản gốc
        await run(env, "UPDATE qt SET st='ok', ql=0, doi=0, gui=?, at=?, ver=? WHERE id=?", t, t, t, d.id); await dem(env);
        const N = await nvOf(env); if (N.length) await notify(env, { kind: 'qt', title: (d.st === 'cho' ? 'Quy trình mới: ' : 'Quy trình vừa sửa: ') + d.ten, body: 'Mở đọc rồi bấm Đã nắm.', url: '/#qt=' + d.id, admin: false, staff: N, replace: true });
        return { ok: 1, n: N.length };
      }
      if (b.a === 'rieng') await run(env, "UPDATE qt SET st='ok', ql=1, doi=0, gui=0, at=?, ver=? WHERE id=?", t, t, d.id);
      else if (b.a === 'go') await run(env, "UPDATE qt SET st='an', doi=0, gui=0, at=?, ver=? WHERE id=?", t, t, d.id);
      else if (b.a === 'giu') await run(env, 'UPDATE qt SET mat=2, at=? WHERE id=?', t, d.id);
      else fail(400, 'Không rõ việc cần làm.');
      await dem(env);
      return { ok: 1 };
    },
    'POST /api/qt/hoi': async (env, req) => {
      const P = await ctx(env, req), q = clean((await body(req)).q, 200); if (q.length < 4) fail(400, 'Gõ câu hỏi dài hơn chút.');
      const x = await one(env, "SELECT id FROM qt_hoi WHERE tl='' AND q=? AND nv=?", q, P.me); if (x) return { ok: 1 };
      if (((await one(env, 'SELECT COUNT(*) n FROM qt_hoi WHERE nv=? AND at>?', P.me, now() - NGAY)) || {}).n >= 15) fail(429, 'Hôm nay bạn hỏi nhiều câu rồi, đợi quản lý trả lời nhé.');
      await run(env, 'INSERT INTO qt_hoi(q,nv,at) VALUES(?,?,?)', q, P.me, now()); await dem(env);
      await toQL(env, { kind: 'qt', title: (P.me || 'Quản lý') + ' hỏi quy trình', body: q, url: '/#qt=hoi' }); return { ok: 1 };
    },
    /** Quản lý trả lời (sửa được), tl rỗng + xoa = xoá câu hỏi */
    'POST /api/qt/tl': async (env, req) => {
      const P = await ctx(env, req, 2), b = await body(req), h = (await one(env, 'SELECT * FROM qt_hoi WHERE id=?', b.id | 0)) || fail(404, 'Không thấy câu hỏi này.');
      if (b.xoa) { await run(env, 'DELETE FROM qt_hoi WHERE id=?', h.id); await dem(env); return { ok: 1 }; }
      const tl = nfc(b.tl).replace(/[ \t]+/g, ' ').trim().slice(0, 1000), q = clean(b.q, 200) || h.q; if (tl.length < 2) fail(400, 'Ghi câu trả lời.');
      await run(env, 'UPDATE qt_hoi SET q=?, tl=?, tl_by=?, tl_at=?, doc=? WHERE id=?', q, tl, P.by, now(), clean(b.doc, 40), h.id); await dem(env);
      if (!h.tl && h.nv) await notify(env, { kind: 'qt', title: 'Đã trả lời: ' + q, body: tl, url: '/#qt=h' + h.id, admin: false, staff: [h.nv] });
      return { ok: 1 };
    }
  };
}
