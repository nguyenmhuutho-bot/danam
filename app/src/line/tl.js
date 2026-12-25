// Bot LINE · trợ lý (4.89.0): câu phải suy nghĩ từ số liệu, câu nhiều điều kiện, câu nhiều việc. o = {k: 'chuoi', ds: [việc…], tl, chung} do doc.js / ai.js lập ra.
//  tl: 1    → lấy các mục số liệu cùng lúc, AI viết câu trả lời, app DÒ LẠI TỪNG CON SỐ: số không có trong dữ liệu (hoặc gán nhầm người) thì bỏ cả câu đó.
//  chung: 1 → tìm bạn thoả mọi điều kiện, giao tập bằng code, không nhờ AI.
//  còn lại  → làm lần lượt từng việc, gom tin gửi 1 lần. Tên 'KQ' = các bạn tìm được ở mục trước.
// Dữ liệu gửi AI: tên nhân viên đổi thành NV1, NV2…, số dài (mã đơn, SĐT) che hết, không có tên khách (anh cho phép 25/12).
// Mỗi mục, mỗi việc chạy ở 1 lượt gọi riêng (X.xa → line.js › trong) vì Cloudflare miễn phí chỉ cho 50 truy vấn D1 mỗi lượt.
import { nm, dm, short, setFB, chuCua, gopChu } from './core.js';
import { the } from './the.js';
import { XEM, loc, mon, nguoi, lichK, thuNgay } from './xem.js';
import { che, docAi } from './ai.js';

const la = x => ['xem', 'nv', 'loc', 'mon'].indexOf(x.k) >= 0 && !x.doi, KQ = 'KQ', HET = 25000;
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
  const yeu = ds.some(o => (o.k === 'loc' || o.k === 'mon') && (o.op === '<' || o.op === 'bot')) || KS.some(K => K.ai.length && !K.tap);
  return { the: { t: 'TÌM THEO ĐIỀU KIỆN', big: N.length ? N.length + ' bạn' : 'Không có ai', sub: DK.join(' · '), canh: (KS.map(K => K.the.canh).filter(Boolean))[0] || '', xanh: !N.length, rows, trong: 'Không bạn nào thoả cả ' + ds.length + ' điều kiện.' }, ai: yeu ? N : [], tap: N, nd: DK.join(', ') };
}

/* ================== DỮ LIỆU ĐƯA CHO AI ================== */
const GHEP = '(?! (?:sách|sach|kiện|kien|do|Nội|noi|nghĩa)(?!\\p{L}))';
/** Mục có chữ người ta tự gõ (có thể có tên khách): chỉ gửi AI con số, bỏ hết phần chữ */
const KIN = ['vipham', 'quyst', 'gopy', 'don', 'vtb', 'viec', 'duyet', 'danam', 'maycu', 'cong', 'hoso', 'tuongtac'];
/** Đổi tên → NV1… và giữ sổ số liệu để dò lại. KS = [{o, K}] */
export function soLieu(X, KS, hoi) {
  const rows = K => [K.the].concat(K.the2 || []).filter(Boolean).flatMap(c => c.rows || []), T = [...new Set(X.staff.concat(X.qlTen || [], KS.flatMap(x => rows(x.K).filter(r => r.pic !== undefined).map(r => r.n))))], ma = {}, ten = {}; T.forEach((n, i) => { ma[n] = 'NV' + (i + 1); ten['NV' + (i + 1)] = n; });
  const bi = []; T.forEach(n => { bi.push([n, ma[n]], [n.toUpperCase(), ma[n]]); }); T.forEach(n => { const g = n.replace(/\s*\(.*$/, ''); if (g !== n && T.indexOf(g) < 0) { const c = T.filter(y => y.replace(/\s*\(.*$/, '') === g).map(y => ma[y]).join(' và '); bi.push([g, c], [g.toUpperCase(), c]); } });
  bi.sort((a, b) => b[0].length - a[0].length); const RX = bi.map(([k, v]) => [new RegExp('(?<![\\p{L}\\d])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\d])' + GHEP, 'gu'), v]), S = []; const an = s => { let r = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); RX.forEach(([rx, v]) => { r = r.replace(rx, v); }); return r.replace(/(?<![\d.,\/:])\d{5,}(?![\d.,])/g, x => { let i = S.indexOf(x); if (i < 0) i = S.push(x) - 1; return 'mã' + String.fromCharCode(97 + i % 26); }); };
  const chung = [], ng = {};
  KS.forEach(({ o, K }, i) => {
    const kin = o && KIN.indexOf(o.cd) >= 0;
    const h = '[' + (i + 1) + '] '; if (!K.the) { chung.push(h + an(short(kin ? String(K.t || '').split('\n')[0] : K.t || '', kin ? 80 : 1500))); return; }
    [K.the].concat(K.the2 || []).forEach(c => {
      chung.push(h + an([c.t + ': ' + c.big, c.sub, c.canh, c.note, c.ring && c.ring.p != null ? 'hôm nay ' + c.ring.p + '%' : ''].filter(Boolean).join('. '))); (c.o || []).forEach(x => chung.push('- ' + an(x[1] + ': ' + x[0])));
      (c.rows || []).slice(0, 40).forEach((r, k) => { const s = an([r.hang ? 'hạng ' + r.hang : '', r.v, kin ? '' : r.s].filter(Boolean).join(', ')); if (r.pic !== undefined && ma[r.n]) (ng[ma[r.n]] = ng[ma[r.n]] || []).push(h + s); else if (k < 25 && !(kin && r.pic === undefined && o.cd === 'gopy')) chung.push('- ' + an(r.n) + ': ' + s); });
    });
  });
  const P = Object.keys(ng).slice(0, 45); return { ten, ma, an: s => an(che(s).s), hoi: an(che(hoi).s), txt: chung.join('\n') + (P.length ? '\nTỪNG NHÂN VIÊN (số trong [] là mục):\n' + P.map(k => k + ': ' + ng[k].join(' | ')).join('\n') : ''), chung, ng };
}

/* ================== DÒ SỐ ================== */
const SOX = /(?<![\p{L}\d])\d+(?:[.,:\/]\d+)*%?/gu;
const giaTri = x => { x = x.replace('%', ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, ''); return parseFloat(x.replace(',', '.')); };
const khoa = x => /[:\/]/.test(x) ? x.replace('%', '').split(/(?=[:\/])/).map(y => y.replace(/(^|[:\/])0+(?=\d)/, '$1')).join('') : giaTri(x) + (/%$/.test(x) ? '%' : '');
const sach = s => String(s).replace(/NV\d+|\[\d+\]|8NTTT/g, ' ').replace(/(\d{1,2})\s?(?:h|giờ)\s?(\d{2})(?!\d)/g, '$1:$2').replace(/(\d)\s+%/g, '$1%');
const laySo = s => sach(s).match(SOX) || [];
const tapSo = L => { const T = new Set(); L.forEach(s => laySo(s).forEach(x => { T.add(khoa(x)); if (/^\d+\/\d+$/.test(x)) x.split('/').forEach(y => T.add(khoa(y))); else if (/^\d{1,2}:\d{2}$/.test(x)) T.add(khoa(x.split(':')[0])); else if (/[,]/.test(x)) T.add(Math.round(giaTri(x)) + (/%$/.test(x) ? '%' : '')); })); return T; };
/** Phép tính AI viết trong {=…}: chỉ + - * / và ngoặc; mọi số phải có thật. → số hoặc null */
export function tinh(b, co) {
  const L = String(b).replace(/\s|%|tr/g, '').replace(/[−–]/g, '-').replace(/[x×]/gi, '*').replace(/:/g, '/').match(/\d+(?:[.,]\d+)*|[-+*/()]|./g) || []; let i = 0, hong = false;
  const nt = () => { const t = L[i++]; if (t === '(') { const v = cong(); if (L[i++] !== ')') hong = true; return v; } if (t === '-') return -nt(); if (!t || !/^\d/.test(t)) { hong = true; return 0; } if (!co(t)) hong = true; return giaTri(t); };
  const nhan = () => { let v = nt(); while (L[i] === '*' || L[i] === '/') { const p = L[i++], w = nt(); v = p === '*' ? v * w : v / w; } return v; }, cong = () => { let v = nhan(); while (L[i] === '+' || L[i] === '-') { const p = L[i++], w = nhan(); v = p === '+' ? v + w : v - w; } return v; };
  const v = cong(); return hong || i < L.length || !isFinite(v) ? null : v;
}
const viet = v => { const a = Math.abs(v), r = a < 20 ? Math.round(a * 10) / 10 : Math.round(a); return (v < 0 && r ? '-' : '') + r.toLocaleString('de-DE'); };
/** Bỏ câu có số không khớp dữ liệu. D = soLieu(). → [câu còn lại] (vẫn mang NV1…) */
export function doSo(tra, D, them) {
  const G = tapSo(D.chung.concat(D.hoi || '', them || [])), P = {}; Object.keys(D.ng).forEach(k => { P[k] = tapSo(D.ng[k]); }); let cuoi = [];
  return (Array.isArray(tra) ? tra : String(tra || '').split('\n')).map(s => String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/^\s*(?:[-•*]\s*|\d+[.)]\s+)+/u, '').trim()).filter(Boolean).slice(0, 7).map(s => {
    const N = [...new Set(s.match(/NV\d+/g) || [])]; if (N.some(n => !D.ten[n])) return ''; const ai = N.length ? N : cuoi, co = x => { const k = khoa(x), t = k.replace('%', ''); return [G].concat(ai.map(n => P[n] || new Set())).some(S => S.has(k) || S.has(t) && !/%/.test(x) || S.has(t + '%') && !/%/.test(x)); }, coDung = x => [G].concat(ai.map(n => P[n] || new Set())).some(S => S.has(khoa(x)));
    let hong = false; const moi = new Set(); s = s.replace(/\{=([^{}]*)\}/g, (m, b) => { const v = tinh(b, co); if (v == null) { hong = true; return ''; } const t = viet(v); moi.add(khoa(t.replace('-', ''))); return t; }); if (hong || /[{}]/.test(s)) return '';
    const c = sach(s); for (const m of c.matchAll(SOX)) {
      const x = m[0], truoc = c.slice(Math.max(0, m.index - 14), m.index).toLowerCase(), sau = c.slice(m.index + x.length, m.index + x.length + 8).toLowerCase(), k = khoa(x);
      if (coDung(x) || moi.has(k.replace('%', '')) || k === '1' || /^(100|80)%$/.test(k) && /(dưới|trên|đủ|mốc|từ|chưa (đạt|tới|được)|để (đạt|lên|tới)) $/.test(truoc) || +k === N.length && /^ ?(bạn|người|nhân)/.test(sau)) continue; return '';
    }
    if (N.length) cuoi = N; return s;
  }).filter(Boolean);
}

/* ================== TRẢ LỜI BẰNG LỜI ================== */
const MUCTHEM = 'conthieu (hôm nay hoặc tháng còn thiếu bao nhiêu), monday (môn cần đẩy, thêm ten nếu của 1 người), nganh (ngành hàng), dien (doanh thu từng ngày 7 ngày qua, thêm ten nếu của 1 người), sosanh (hôm nay so hôm qua), nhieungay (cộng doanh thu từng người trong tuần), tdst (thi đua cả siêu thị), lich (ai đi làm), vipham (vi phạm tháng), chuyencan, khach (khách chờ trả lời), congno, quy, camket, event';
function deBai(X, D, ctx, cuoi) {
  const t = X.now, gio = Math.max(0, Math.min(100, Math.round((t.min - 450) / 870 * 100))), th = thuNgay(t.date);
  return `Bạn là trợ lý số liệu của 1 siêu thị điện máy, đang trả lời quản lý trong nhóm chat. Bây giờ ${t.hm} ${th}. Siêu thị bán 7:30 đến 22:00, giờ bán hôm nay đã qua ${gio}%. tr = triệu đồng. Dưới 80% là yếu, 80 đến 99% là gần đạt, từ 100% là đạt.
SỐ LIỆU LẤY TỪ APP:
${D.txt}

${ctx && ctx.q && ctx.q.length ? 'Mấy câu quản lý hỏi trước đó: ' + ctx.q.map(q => '"' + D.an(short(q, 150)) + '"').join(', ') + '\n' : ''}Câu quản lý hỏi: "${D.hoi}"

Trả đúng 1 JSON: {"tra":["câu 1","câu 2"]${cuoi ? '' : ',"them":[]'}}
Luật:
- "tra" có 2 đến 5 câu ngắn, mỗi câu 1 ý, dưới 30 chữ, nêu nhiều nhất 3 bạn hoặc 3 môn. Câu đầu trả lời thẳng vào câu hỏi, các câu sau dẫn số làm căn cứ, câu cuối nói 1 việc nên làm ngay.
- CHỈ dùng số có trong SỐ LIỆU, chép y nguyên. Cần cộng trừ nhân chia thì viết phép tính trong ngoặc như {=45-12}, đừng tự tính.
- Số của ai thì nói đúng người đó, gọi bằng mã NV như trong số liệu.
- Nguyên nhân chỉ được nói điều thấy trong số liệu (ngành nào giảm, bạn nào thấp, môn nào yếu, ít người đi làm). Không thấy thì nói thẳng là số trong app chưa cho thấy lý do. Không đoán thời tiết, khách vắng, thái độ nhân viên.
- Giờ bán chưa qua hết thì đừng chê số hôm nay thấp so với cả ngày, hãy so với phần giờ đã qua.
- Nói tiếng Việt tự nhiên, gọn, xưng "em", gọi quản lý là "${X.a}". Không chào, không "dạ", không hỏi lại, không emoji, không gạch đầu dòng, không nhắc tới số mục trong [].${cuoi ? '' : `
- Thiếu số liệu mới trả lời được thì để "tra" rỗng và xin tối đa 2 mục trong "them", dạng {"muc":"","ten":[],"ngay":""}. Mục xin được: ${MUCTHEM}.`}`;
}
const goi2 = (X, p, ms) => Promise.race([X.H.DASH._gemini(X.env, p, '', '', 2).then(x => x.r), new Promise((a, b) => setTimeout(() => b(new Error('quá giờ')), Math.max(3000, ms)))]);
/** KS = [{o, K}] → {cau: [câu], D} hoặc null (AI lỗi, hết lượt, không câu nào đúng số) */
export async function vietLoi(X, KS, hoi, ctx) {
  for (let lan = 0; lan < 2; lan++) {
    const D = soLieu(X, KS, hoi), con = HET - (Date.now() - X.t0); if (con < 3500 || X.luotAi && !await X.luotAi()) return null; let r; const cuoi = lan > 0 || con < 13000;
    try { r = await goi2(X, deBai(X, D, ctx, cuoi), Math.min(con, cuoi ? 11000 : 9000)); } catch (e) { console.warn('line tl', e && e.message); return null; }
    if (Array.isArray(r)) r = { tra: r }; r = r || {}; const cau = doSo(r.tra, D, [X.now.hm, dm(X.now.date), String(Math.round((X.now.min - 450) / 870 * 100)) + '%']); X.boCau = (Array.isArray(r.tra) ? r.tra.length : 0) - cau.length; if (cau.length) return { cau, D };
    const xin = cuoi ? [] : [].concat(r.them || []).filter(x => x && x.muc).slice(0, 2).map(x => docAi({ viec: 'xem', muc: String(x.muc), ten: [].concat(x.ten || []).map(n => D.ten[n] || n), ngay: x.ngay || '' }, hoi + ' ' + [].concat(x.ten || []).map(n => D.ten[n] || n).join(' '), { staff: X.staff, tagged: [], now: X.now, mons: X.mons })).filter(o => o && la(o) && !KS.some(y => JSON.stringify(y.o) === JSON.stringify(o)));
    if (!xin.length) return null; const T = await Promise.all(xin.map(o => X.xa('k', o))); T.forEach((K, i) => { if (K) KS.push({ o: xin[i], K }); });
  }
  return null;
}
async function traLoi(X, KS, hoi) {
  const co = KS.filter(x => x.K); if (!co.length) return X.say('Chưa lấy được số, thử lại giúp bot sau ít phút.'); X.chiXem = 1; const V = co.some(x => x.K.the) ? await vietLoi(X, co, hoi, X.ctxCu) : null;
  if (!V) { const C = co.filter(x => x.K.the).slice(0, 3).map(x => the(x.K.the, X)); X.loi = 'Dạ, em gửi {a} các số liên quan ạ.'; return C.length ? X.reply(C) : X.say(co.map(x => x.K.t).join('\n')); }
  const da = new Set(), goiAnh = s => X.a === 'Anh' ? s.replace(/(?<!\p{L})anh(?!\p{L}|\s+(?:em|chị)(?!\p{L}))/gu, 'Anh') : s, ra = V.cau.map((s, i) => goiAnh(i ? s : s.replace(/^((dạ( vâng)?( anh)?|vâng( anh)?|anh ơi|chào anh|anh\/chị ơi)[,.!]+\s*|dạ\s+)+(?=\S)/iu, ''))).map(s => s.replace(/NV\d+/g, k => { const n = V.D.ten[k]; if (da.has(n)) return n; da.add(n); return nm(n); }));
  const cu = [...new Set(co.map(x => x.K.the && x.K.the.canh).filter(Boolean))].slice(0, 1), luc = cu.length ? cu : [...new Set(co.flatMap(x => x.K.the ? (String(x.K.the.sub || '').match(/Số (?:lúc|cuối ngày|đến hết|đến)[^·\n,.()]*/g) || []) : []).map(s => s.trim()))].slice(0, 2);
  const d = ra[0], c1 = d[0] === '\u0001' || /^(\p{Lu}{2}|Anh|Chị|\p{Lu}\S* \+)/u.test(d) ? d : d[0].toLowerCase() + d.slice(1); await X.nho({ k: 'tl', cd: '', tl: 1, ng: [...da], nd: '', mon: [...new Set(co.flatMap(x => x.o.k === 'mon' ? [].concat(x.o.mon) : []))] });
  return X.tag('Dạ, ' + c1 + (/[.!?]$/.test(c1) ? '' : '.') + ra.slice(1).map(s => '\n' + s[0].toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? '' : '.')).join('') + (luc.length ? '\n(' + luc.join(' · ').replace(/[().]/g, '') + ')' : ''));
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
export async function chuoi(X, o, goc) {
  const V = [], hoi = String(goc || '').slice(0, 600); X.gom = []; let ds = o.chung ? o.ds.slice(0, 5) : gopDoi(o.ds.slice(0, 5)), kq = null;
  if (o.tl || o.chung) {
    const xem = ds.filter(la), KS = (await Promise.all(xem.map(x => X.xa('k', x)))).map((K, i) => ({ o: xem[i], K })); ds = ds.filter(x => !la(x));
    // chưa có số hôm nay (sáng sớm, chưa up ảnh) mà đang tìm theo điều kiện thì lấy số dự kiến tháng, không trả lời trống
    if (o.chung) for (const x of KS) if (x.K && !x.K.the && x.o.k === 'loc' && x.o.d === 'nay') { x.o = Object.assign({}, x.o, { d: 'thang' }); x.K = await X.xa('k', x.o); }
    if (o.chung && xem.length > 1) { const K = KS.every(x => x.K) ? timChung(X, KS.map(x => x.o), KS.map(x => x.K)) : { t: 'Chưa lấy đủ số, thử lại giúp bot sau ít phút.' }; kq = K.tap || []; X.chiXem = 1; X.loi = 'Dạ, em tìm rồi ạ.'; if (ds.some(coKQ)) K.ai = []; await X.tra(K); await X.nho({ ng: kq, k: 'tl', tl: 1, cd: '' }); if (!K.the) ds = ds.filter(x => !coKQ(x)); }
    else { const c = KS.filter(x => x.K && (x.K.tap || x.K.ai.length)).pop(); kq = c ? c.K.tap || c.K.ai : []; await traLoi(X, KS, hoi); }
  }
  let trong = 0;
  for (const x of ds) {
    if (x.k === 'hoilai') { X.chiXem = 1; await X.say(x.t); const r = x.r || {}; X.ctxMoi = Object.assign(X.ctxMoi || {}, { hoi: { q: [({ giao: 'giao', loi: 'ghi lỗi', tag: 'tag', nhac: 'nhắc', hen: 'hẹn nhắc', giaitrinh: 'yêu cầu giải trình' })[r.viec] || r.viec, r.nd, r.han ? 'trước ' + r.han : ''].filter(Boolean).join(' '), h: x.t, r: x.r || null, at: Date.now() } }); continue; }
    if (coKQ(x) && !(kq && kq.length)) { if (!trong++) { X.chiXem = 1; await X.say('Không có bạn nào khớp nên bot chưa nhắn ai.'); } continue; }
    const y = coKQ(x) ? thay(x, kq) : x, chia = y.k === 'lenh' && y.tg && y.tg.length > 4 ? Array.from({ length: Math.ceil(y.tg.length / 4) }, (a, i) => Object.assign({}, y, { tg: y.tg.slice(i * 4, i * 4 + 4) })) : [y];
    for (const z of chia) { const r = await X.xa('lam', z); if (!(r.msgs || []).length) { X.chiXem = 1; await X.say('Có 1 việc vừa làm rồi nên bot không làm lại.'); } (r.msgs || []).forEach(g => X.gom.push({ m: g.fb ? setFB(g.m, { type: 'text', text: g.fb }) : g.m, id: g.id })); if (r.vua) V.push(r.vua); if (r.tap) kq = r.tap; if (r.ctx) { const c = Object.assign({}, r.ctx); delete c.q; delete c.hoi; delete c.cho; await X.nho(c); } if (!X.loi1 && r.loi) X.loi1 = r.loi; }
  }
  const G = X.gom; X.gom = null; X.sent = 0; X.chiXem = 1; if (V.length) X.vua = V.length > 1 ? { ds: V } : V[0]; if (!G.length) return X.say('Việc này vừa làm rồi, bot không làm lại.');
  const M = xepTin(G); X.loi = o.tl || o.chung ? X.loi : ds.length > 1 && ds.every(la) ? 'Dạ, em gửi {a} các số này ạ.' : X.loi1 || 'Dạ, em làm xong rồi ạ.'; const r = await X.reply(M.map(x => x.m)); if (r && r.mids && r.mids.length && V.length) await doiMa(X, M, r.mids).catch(e => console.warn('line doiMa', e && e.message)); return r;
}
