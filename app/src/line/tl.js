// Bot LINE · câu nhiều việc, câu nhiều điều kiện. o = {k: 'chuoi', ds: [việc…], chung} do doc.js / cau.js lập ra. Không dùng AI, không viết lời dài: chỉ gửi thẻ + tag bạn liên quan (anh chốt 26/12).
//  chung: 1 → tìm bạn thoả mọi điều kiện (giao tập), rồi làm việc đi kèm cho đúng các bạn đó.
//  còn lại  → làm lần lượt từng việc, gom tin gửi 1 lần. Tên 'KQ' = các bạn tìm được ở mục trước.
// Mỗi mục, mỗi việc chạy ở 1 lượt gọi riêng (X.xa → line.js › trong) vì Cloudflare miễn phí chỉ cho 50 truy vấn D1 mỗi lượt.
import { setFB, chuCua, gopChu } from './core.js';
import { XEM, loc, mon, nguoi, lichK, thuNgay } from './xem.js';

const la = x => ['xem', 'nv', 'loc', 'mon'].indexOf(x.k) >= 0 && !x.doi, KQ = 'KQ';
/** Lấy 1 mục số liệu, không gửi tin. X phải là ngữ cảnh riêng của lượt này */
export async function layK(X, o) {
  let K; if (o.k === 'loc') K = await loc(X, o); else if (o.k === 'mon') K = await mon(X, o); else if (o.k === 'nv') K = o.ten.length > 1 ? await XEM.soban(X, { ten: o.ten }) : await nguoi(X, o.ten[0]);
  else if (o.cd === 'lich') K = await lichK(X, o); else if (XEM[o.cd]) K = await XEM[o.cd](X, o); else { X.gom = []; await X.lam.lam(X, Object.assign({}, o), ''); K = { t: X.gom.map(g => chuCua(g.m)).join('\n') }; }
  K = K || { t: 'Mục này chưa có số.' }; const C = [K.the].concat(K.the2 || []).filter(Boolean);
  // hỏi riêng ai thì chỉ giữ dòng của người đó
  if (o.ten && o.ten.length && o.k === 'xem') C.forEach(c => { const R = (c.rows || []).filter(r => r.pic !== undefined); if (!R.length) return; c.rows = c.rows.filter(r => r.pic === undefined || o.ten.indexOf(r.n) >= 0); if (!c.rows.length) c.note = (c.note ? c.note + ' ' : '') + o.ten.join(', ') + ' không có trong danh sách này.'; });
  return JSON.parse(JSON.stringify({ t: K.t, the: K.the, the2: K.the2, ai: K.ai || [], tap: K.tap || null, nd: K.nd || '', loi: K.loi, cau: K.cau, chu: K.chu, them: K.them, kind: K.kind, url: K.url }));
}

/* ================== TÌM NGƯỜI THEO NHIỀU ĐIỀU KIỆN ================== */
const NGAY = (X, d) => d === 'nay' || d === X.now.date ? 'hôm nay' : d === 'qua' ? 'hôm qua' : d === 'thang' ? 'dự kiến tháng' : thuNgay(d), pcOp = o => ({ '<': 'dưới ' + o.so + '%', '>': 'từ ' + o.so + '%', bot: 'thấp nhất', top: 'cao nhất', het: '' })[o.op] || '';
const dieuKien = (X, o, K) => (o.k === 'loc' ? 'doanh thu ' + NGAY(X, o.d) + ' ' + pcOp(o) : o.k === 'mon' ? [].concat(o.mon).join(' + ') + ' ' + pcOp(o) : o.cd === 'lich' ? (o.nhom ? X.lam.TEN_CA[o.nhom] + ' ' : 'đi làm ') + NGAY(X, o.d || X.now.date) : K.nd || 'có trong mục ' + o.cd).trim();
function timChung(X, ds, KS) {
  const hong = KS.find(K => !K.the); if (hong) return { t: hong.t }; const tap = K => K.tap || K.ai || [], N = tap(KS[0]).filter(n => KS.every(K => tap(K).indexOf(n) >= 0)), dong = (K, n) => [K.the].concat(K.the2 || []).flatMap(c => c.rows || []).find(r => r.n === n) || {};
  const DK = ds.map((o, i) => dieuKien(X, o, KS[i])), so = ds.map((o, i) => i).filter(i => ds[i].k === 'loc' || ds[i].k === 'mon'), chinh = so.length ? so[so.length - 1] : 0, nhan = (o, r) => o.k === 'mon' ? [].concat(o.mon).join(' + ') + ' ' + (r.v || '') : o.k === 'loc' ? 'doanh thu ' + (r.v || '') : r.s || r.v || '';
  const rows = N.map(n => { const r = dong(KS[chinh], n); return { n, pic: X.pic[n] || '', v: r.v || '', c: r.c || 'n', p: r.p, s: ds.map((o, i) => i === chinh ? '' : nhan(o, dong(KS[i], n))).concat(ds[chinh].k === 'mon' && so.length > 1 ? [[].concat(ds[chinh].mon).join(' + ') + ' ' + (r.v || '')] : []).filter(Boolean).join(' · ') }; });
  return { the: { t: 'TÌM THEO ĐIỀU KIỆN', big: N.length ? N.length + ' bạn' : 'Không có ai', sub: DK.join(' · '), canh: (KS.map(K => K.the.canh).filter(Boolean))[0] || '', xanh: !N.length, rows, trong: 'Không bạn nào thoả cả ' + ds.length + ' điều kiện.' }, ai: N, tap: N, nd: DK.join(', ') };
}

/* ================== CHẠY CẢ CHUỖI ================== */
const coKQ = o => [o.ten, o.to, o.tg].some(a => Array.isArray(a) && a.indexOf(KQ) >= 0), thay = (o, N) => { const r = Object.assign({}, o); ['ten', 'to', 'tg'].forEach(k => { if (Array.isArray(r[k]) && r[k].indexOf(KQ) >= 0) r[k] = N; }); return r; };
/** "ai dưới 100% Sim" + "các bạn đó giải trình" → 1 việc, 1 thẻ */
const gopDoi = ds => ds.reduce((L, o) => { const t = L[L.length - 1]; if (t && la(t) && t.k !== 'nv' && o.k === 'doi' && coKQ(o)) L[L.length - 1] = Object.assign({}, t, { doi: 1, due: o.due }, o.phat ? { phat: 1 } : {}, o.bao ? { bao: 1 } : {}); else L.push(o); return L; }, []);
/** Tin gom được → tối đa 5 tin, câu "Dạ, em" chỉ giữ ở tin đầu */
function xepTin(G) {
  const M = G.map((g, i) => { if (!i || !/^text/.test(g.m.type)) return { m: g.m, id: [g.id] }; const s = t => t.replace(/^(\[Thử\] )?Dạ, (em )?/, (x, a, b) => (a || '') + (b ? 'Em ' : '')).replace(/^(\[Thử\] )?(\p{Ll})/u, (x, a, c) => (a || '') + c.toUpperCase()), fb = chuCua(g.m), m = Object.assign({}, g.m, { text: s(g.m.text) }); if (m.type === 'textV2') setFB(m, { type: 'text', text: s(fb) }); return { m, id: [g.id] }; });
  while (M.length > 5) {
    let i = M.findIndex((x, k) => k && /^text/.test(x.m.type) && /^text/.test(M[k - 1].m.type) && gopChu(M[k - 1].m, x.m)); if (i > 0) { M.splice(i - 1, 2, { m: gopChu(M[i - 1].m, Object.assign(M[i].m, {})), id: M[i - 1].id.concat(M[i].id) }); continue; }
    i = M.findIndex((x, k) => k && x.m.type === 'flex' && M[k - 1].m.type === 'flex'); if (i < 1) break; const bb = m => m.contents.type === 'carousel' ? m.contents.contents : [m.contents], a = M[i - 1].m, b = M[i].m; M.splice(i - 1, 2, { m: setFB({ type: 'flex', altText: (a.altText + ' · ' + b.altText).slice(0, 380), contents: { type: 'carousel', contents: bb(a).concat(bb(b)).slice(0, 12) } }, { type: 'text', text: (chuCua(a) + '\n\n' + chuCua(b)).slice(0, 4900) }), id: M[i - 1].id.concat(M[i].id) });
  }
  return M.slice(0, 5);
}
/** Mã tin tạm (lúc gom) → mã tin thật của LINE, để NV bấm Trả lời vào đúng tin vẫn nhận ra */
async function doiMa(X, M, mids) {
  const lech = mids.length - M.length, Đ = {}; M.forEach((x, i) => x.id.forEach(t => { if (mids[i + lech]) Đ[t] = mids[i + lech]; })); const T = Object.keys(Đ), D = X.env.DB; if (!T.length) return;
  const G = (await D.prepare("SELECT id,mids FROM line_gt WHERE st=0 AND at>? AND mids LIKE '%\"T~%'").bind(Date.now() - 3 * 864e5).all()).results || [], K = (await D.prepare('SELECT k,v,het FROM line_tam WHERE k IN (' + T.map(() => '?').join(',') + ')').bind(...T.map(t => 'mid:' + t)).all()).results || [], L = [];
  G.forEach(g => L.push(D.prepare('UPDATE line_gt SET mids=? WHERE id=?').bind(JSON.stringify([...new Set(JSON.parse(g.mids || '[]').map(t => Đ[t] || t).filter(t => !/^T~/.test(t)))]), g.id)));
  const R = {}; K.forEach(k => { const r = 'mid:' + Đ[k.k.slice(4)]; R[r] = { v: Object.assign((R[r] || {}).v || {}, JSON.parse(k.v)), het: k.het }; L.push(D.prepare('DELETE FROM line_tam WHERE k=?').bind(k.k)); }); Object.keys(R).forEach(k => L.push(D.prepare('INSERT INTO line_tam(k,v,het) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, het=excluded.het').bind(k, JSON.stringify(R[k].v), R[k].het)));
  if (L.length) await D.batch(L);
}
export async function chuoi(X, o) {
  const V = []; X.gom = []; let ds = o.chung ? o.ds.slice(0, 5) : gopDoi(o.ds.slice(0, 5)), kq = null;
  if (o.chung) {
    const xem = ds.filter(la), KS = (await Promise.all(xem.map(x => X.xa('k', x)))).map((K, i) => ({ o: xem[i], K })); ds = ds.filter(x => !la(x));
    // chưa có số hôm nay (sáng sớm, chưa up ảnh) mà đang tìm theo điều kiện thì lấy số dự kiến tháng, không trả lời trống
    for (const x of KS) if (x.K && !x.K.the && x.o.k === 'loc' && x.o.d === 'nay') { x.o = Object.assign({}, x.o, { d: 'thang' }); x.K = await X.xa('k', x.o); }
    const K = !KS.every(x => x.K) ? { t: 'Chưa lấy đủ số, thử lại giúp bot sau ít phút.' } : xem.length > 1 ? timChung(X, KS.map(x => x.o), KS.map(x => x.K)) : KS[0].K;
    kq = (K.tap && K.tap.length ? K.tap : K.ai) || []; X.chiXem = 1; X.loi = 'Dạ, em tìm rồi ạ.'; if (ds.some(coKQ)) K.ai = []; await X.tra(K); await X.nho({ ng: kq, k: 'loc', cd: '', d: 'nay', op: 'het', so: 0 }); if (!K.the) ds = ds.filter(x => !coKQ(x));
  }
  let trong = 0;
  for (const x of ds) {
    if (x.k === 'hoilai') { X.chiXem = 1; await X.say(x.t); const r = x.r || {}; X.ctxMoi = Object.assign(X.ctxMoi || {}, { hoi: { q: [({ giao: 'giao', loi: 'ghi lỗi', tag: 'tag', nhac: 'nhắc', hen: 'hẹn nhắc', giaitrinh: 'yêu cầu giải trình' })[r.viec] || r.viec, r.nd, r.han ? 'trước ' + r.han : ''].filter(Boolean).join(' '), h: x.t, r: x.r || null, at: Date.now() } }); continue; }
    if (coKQ(x) && !(kq && kq.length)) { if (!trong++) { X.chiXem = 1; await X.say('Không có bạn nào khớp nên bot chưa nhắn ai.'); } continue; }
    const y = coKQ(x) ? thay(x, kq) : x, m = ['loi', 'tre', 'xlkl'].indexOf(y.key) >= 0 ? 2 : 4 /* ghi lỗi kèm lập biên bản nên tốn truy vấn hơn */, chia = y.k === 'lenh' && y.tg && y.tg.length > m ? Array.from({ length: Math.ceil(y.tg.length / m) }, (a, i) => Object.assign({}, y, { tg: y.tg.slice(i * m, i * m + m) })) : [y];
    for (const z of chia) { const r = await X.xa('lam', z); if (!(r.msgs || []).length) { X.chiXem = 1; await X.say('Có 1 việc vừa làm rồi nên bot không làm lại.'); } (r.msgs || []).forEach(g => X.gom.push({ m: g.fb ? setFB(g.m, { type: 'text', text: g.fb }) : g.m, id: g.id })); if (r.vua) V.push(r.vua); if (r.tap) kq = r.tap; if (r.ctx) { const c = Object.assign({}, r.ctx); delete c.q; delete c.hoi; delete c.cho; await X.nho(c); } if (!X.loi1 && r.loi) X.loi1 = r.loi; }
  }
  const G = X.gom; X.gom = null; X.sent = 0; X.chiXem = 1; if (V.length) X.vua = V.length > 1 ? { ds: V } : V[0]; if (!G.length) return X.say('Việc này vừa làm rồi, bot không làm lại.');
  const M = xepTin(G); X.loi = o.chung ? X.loi : ds.length > 1 && ds.every(la) ? 'Dạ, em gửi {a} các số này ạ.' : X.loi1 || 'Dạ, em làm xong rồi ạ.'; const r = await X.reply(M.map(x => x.m)); if (r && r.mids && r.mids.length && V.length) await doiMa(X, M, r.mids).catch(e => console.warn('line doiMa', e && e.message)); return r;
}
