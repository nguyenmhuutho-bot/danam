// Bot LINE · báo cáo theo giờ trong ngày + thẻ riêng từng bạn (4.108.0, anh chốt 28/12). Không dùng AI.
//  bo: sang = lũy kế ST + NV + chi tiết (4 hình) · giua = realtime từ sáng tới giờ · toi = cuối ngày · tu = theo giờ đang hỏi · luy = lũy kế ST + NV · st · td (thi đua: chiều tối là hôm nay, còn lại lũy kế) · ct
//      nv = thẻ lũy kế 1 bạn · vp = vi phạm 1 bạn · full = gộp cả hai + hôm nay
// Mục có hình thì gửi đúng hình app tự đưa lên (dash.html › tuBotChay); hình cũ hơn số hoặc chưa có thì gửi thẻ, không gửi số cũ mà im.
import { addDays_ } from '../gas/core.js';
import { maMap } from '../dash.js';
import { timTen } from './tn.js';
import { dm, nm, norm, short, period, lh3 } from './core.js';
import { the, clsP } from './the.js';
import { batches, readBatch } from './so.js';
import { XEM, loc, soNV, tenPic, r0 } from './xem.js';
import { vpLive } from './vp.js';

const js = r => { try { return r ? JSON.parse(r.d) : null; } catch (e) { return null; } }, doc = (X, p) => X.env.DB.prepare('SELECT d FROM dash_doc WHERE path=? AND del=0').bind(p).first().then(js).catch(() => null);
const iso = s => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || ''); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };
const DEM = '(?:(?:em|e|bot|oi|gui|cho|dua|xem|lay|len|lam|dum|giup|lai|anh|chi|a|c|minh|tui|voi|di|nhe|nha|nghe|a|ha|vay|the|roi|sao|day du|full|cai|ban|cac|bang|so) )*', D2 = '(?: (?:em|e|di|nhe|nha|a|voi|cho|anh|giup|len|coi|xem|sao|roi|the|nao|vay|day du|full|luon|do|ha|cho anh|den|toi|hien|tai|gio))*';
const re = x => new RegExp('^' + DEM + '(?:' + x + ')' + D2 + '$');
const BO = [
  ['sang', re('(?:bo |tong )?bao cao (?:tong )?(?:buoi |dau )?(?:sang|ngay moi)(?: nay)?|bo sang|bao cao dau ngay')],
  ['giua', re('(?:bo )?bao cao (?:buoi |giua )?(?:trua|chieu|giua ngay|hien tai|realtime)(?: nay)?|bo (?:trua|chieu)|bao cao tu sang(?: (?:den|toi) (?:gio|hien tai|nay))?|(?:doanh thu |doanh so |so )?tu (?:sang|dau ngay) (?:den|toi) (?:gio|hien tai|nay)|so (?:trua|chieu)(?: nay)?')],
  ['toi', re('(?:bo |tong )?bao cao (?:buoi )?(?:toi|cuoi ngay|dong cua|ca ngay)(?: nay)?|bo (?:toi|cuoi ngay)|tong ket (?:(?:cuoi )?ngay(?: hom nay)?|hom nay)|chot (?:so )?(?:cuoi )?ngay')],
  ['tu', re('bao cao(?: so lieu| kinh doanh| sieu thi| st)?|(?:gui )?so lieu|(?:gui )?nhu (?:moi khi|thuong le|moi hom|moi ngay|hom qua|moi bua)')],
  ['luy', re('luy ke (?:ca )?(?:st|sieu thi) (?:va |voi )?(?:nv|nhan vien|cac ban)|luy ke (?:st |sieu thi )?(?:va |voi )(?:nv|nhan vien|cac ban)|bao cao (?:luy ke|thang)(?: nay)?')]
];
const LENH = /\b(huong dan|nhac|ghi|giao|tag|tao|thong bao|dang|phan hoi|giai trinh|deadline|han|truoc|ve sinh|tiktok|share|cuoi ca|kho|thu ngan|leader|event|tuan|hom qua|tai sao|vi sao|yeu mon|so voi|lich)\b/;
/** Câu báo cáo → {k:'bc'}. E = {staff, tagged, ctx} */
export function hieuBc(t, E) {
  if (/[:\n]/.test(t)) return null; const N = timTen(t, E.tagged, E.staff || []), ten = N.ten || []; if (N.err) return null;
  const s = norm(ten.length && !(E.tagged || []).length ? N.con : t).replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!ten.length) {
    const b = BO.find(x => x[1].test(s)); if (b) return { k: 'bc', bo: b[0], chac: 1 };
    // "cả st e" ngay sau khi hỏi môn hoặc số NV
    if (/^(va |them |gui |cho )?(ca |them |luon )(so )?(cua )?(st|sieu thi)( (nua|luon|di|nhe|nha|e|em|cho anh))*$/.test(s) && E.ctx) return { k: 'bc', bo: 'st', chac: 1 };
    if (/^(menu|danh sach lenh|menu bot|mo menu|xem menu)( (di|nhe|nha|e|em))*$/.test(s)) return { k: 'lenh', key: 'help', args: '', chac: 1 };
    // đang nói về đúng 1 bạn mà hỏi tiếp "còn vi phạm thì sao"
    if (((E.ctx || {}).ng || []).length === 1 && /^(con |the |vay )+/.test(s)) { const o = mot(s.replace(/^((con|the|vay) )+/, '').replace(/ (thi|cua ban ay|cua ban do)\b/g, ''), E.ctx.ng); if (o) return o; }
    return null;
  }
  return ten.length === 1 && !LENH.test(s) ? mot(s, ten) : null;
}
const NOI = /\b(gui|cho|xem|anh|chi|em|e|a|ban|cua|coi|voi|di|nhe|nha|giup|lai|roi|sao|the nao|the|nao|vay|ra|may|bao nhieu|lan|bi|co|da|toi|den|gio|hien tai|nay|dang|rieng|tung|so|so lieu|chua|khong|ko|gi|thi|tinh hinh)\b/g;
function mot(s, ten) {
  const g = s.replace(/\bthang nay\b/g, 'thang').replace(/\bchi tiet\b/g, 'chitiet').replace(NOI, ' ').replace(/\s+/g, ' ').trim(), o = (bo, x) => Object.assign({ k: 'bc', bo, ten: ten.slice(), chac: 1 }, x);
  if (/^(bao cao|bao cao chitiet|chitiet|bao cao day du|tong hop|tong quan|full|day du)$/.test(g)) return o('full');
  if (/^(bao cao )?((doanh (thu|so)|target|thi dua|du kien) )?(luy ke|ca thang|thang)( (doanh (thu|so)|target|thi dua|va|du kien))*$/.test(g) && !/%/.test(s)) return o('nv');
  if (/^(vi pham|loi vi pham|so vi pham|loi)( thang| tong cong| tat ca)?$/.test(g) && /vi pham|\b(may|bao nhieu) (lan|loi)\b/.test(s)) return o('vp');
  return null;
}
/** Câu hỏi số cả siêu thị đã hiểu theo kiểu cũ → đúng bộ hình; "ai trễ share sáng" → chỉ mục đó. goc = câu gốc */
export function doiBc(o, goc) {
  if (!o || o.doi || o.ten && o.ten.length) return o; const s = norm(goc || '').replace(/[^a-z0-9% ]+/g, ' ').replace(/\s+/g, ' ').trim(), bo = (b, x) => Object.assign({ k: 'bc', bo: b }, x);
  if (o.k === 'lenh' && o.key === 'anh' && !String(o.args || '').trim()) return bo({ rt: 'giua', cn: 'toi', ct: 'ct', st: 'luy' }[o.rep] || 'luy');
  if (o.k !== 'xem') return o;
  if (o.cd === 'baocao') { const M = [['sang', /share.*sang|sang.*share/], ['chieu', /share.*(chieu|toi)|(chieu|toi).*share/], ['tiktok', /tik ?tok/], ['vesinh', /ve sinh/]].filter(x => x[1].test(s)); return M.length === 1 ? Object.assign({}, o, { muc: M[0][0] }) : /\bshare\b/.test(s) && !M.length ? Object.assign({}, o, { muc: 'share' }) : o; }
  if (o.chu || o.d || o.nhom) return o;
  if (o.cd === 'ctnv' && !String(o.a || '').trim()) return bo('ct'); if (o.cd === 'realtime') return bo('giua'); if (o.cd === 'cuoingay') return bo('toi');
  if (o.cd === 'doso') return bo(/\b(st|sieu thi)\b/.test(s) && !/\b(nv|nhan vien|cac ban|tung ban)\b/.test(s) ? 'st' : 'luy');
  if (o.cd === 'tdst' && !/\b(mon|nao|duoi|tren|ai|yeu|thap|cao)\b|%/.test(s)) return bo(/luy ke|thang/.test(s) ? 'st' : /hom nay|hien tai|toi gio|den gio|realtime/.test(s) ? 'homnay' : 'td'); return o;
}

/* ================== HÌNH ================== */
/** Hình mới nhất của các bộ. st, ds, ct lấy lùi tối đa 3 ngày (sáng chưa đổ số thì xem số hôm qua); rt, cn chỉ của hôm nay */
async function hinh(X, keys) {
  const kq = {}, t = X.now.date, lay = async i => { const d = addDays_(t, -i), B = await batches(X.G, d).catch(e => { console.warn('bc hinh', e && e.message); return {}; }); return keys.filter(k => B[k] && (!i || k !== 'rt' && k !== 'cn')).map(k => [k, Object.assign({ d }, B[k])]); };
  (await lay(0)).forEach(x => { kq[x[0]] = x[1]; });
  if (keys.some(k => !kq[k] && k !== 'rt' && k !== 'cn')) for (const L of await Promise.all([1, 2, 3].map(lay))) L.forEach(x => { if (!kq[x[0]]) kq[x[0]] = x[1]; });
  return kq;
}
const anh = b => (b.imgs || []).filter(Boolean).map(id => ({ type: 'image', originalContentUrl: lh3(id, 2000), previewImageUrl: lh3(id, 600) }));

/* ================== GỬI ================== */
export async function guiBc(X, o) {
  if (o.ten && o.ten.length) return rieng(X, o);
  const h = X.now.min; let bo = o.bo; const B = await doc(X, 'meta/baoCaoNgay') || {}, coNay = x => x && iso(x.ngay) === X.now.date, rt = coNay(B.realtime) ? B.realtime : null, cn = coNay(B.cuoiNgay) ? B.cuoiNgay : null;
  if (bo === 'tu') bo = h < 660 || !rt && !cn ? 'sang' : cn || h >= 1260 ? 'toi' : 'giua';
  if (bo === 'homnay') bo = cn ? 'toi' : 'giua'; if (bo === 'td') bo = h >= 1020 && (rt || cn) ? (cn ? 'toi' : 'giua') : 'st';
  await X.nho({ k: 'xem', cd: bo === 'giua' || bo === 'toi' ? 'realtime' : 'doso' });
  if (bo === 'giua' || bo === 'toi') return ngay(X, bo, rt, cn, o.the);
  const keys = { sang: ['st', 'ds', 'ct'], luy: ['st', 'ds'], st: ['st'], ct: ['ct'] }[bo] || ['st'], L = await doc(X, 'meta/luyKeST') || {}, so = iso(L.ngayDL), H = o.the ? {} : await hinh(X, keys), den = L.denHetNgay ? ', số đến hết ' + L.denHetNgay : '';
  const M = [], thieu = []; keys.forEach(k => { const b = H[k]; if (b && b.d >= so && b.imgs.length) M.push(...anh(b)); else thieu.push(k); });
  X.loi = 'Dạ, em gửi {a} ' + ({ sang: 'báo cáo sáng', luy: 'lũy kế siêu thị và nhân viên', st: 'lũy kế và thi đua siêu thị', ct: 'chi tiết thi đua nhân viên' }[bo] || 'lũy kế') + den + ' ạ.';
  // thiếu từ 2 bộ thì lấy số ở lượt gọi riêng, khỏi vượt 50 truy vấn D1
  const lay = v => thieu.length > 1 && !X.gom ? X.xa('k', v) : v.k === 'loc' ? loc(X, v) : XEM.tdst(X, {});
  (await Promise.all(thieu.map(k => (k === 'st' ? lay({ k: 'xem', cd: 'tdst' }) : k === 'ds' ? lay({ k: 'loc', d: 'thang', op: 'het', so: 0 }) : ctThe(X)).catch(e => { console.warn('bc the', e && e.message); return null; })))).forEach(x => { if (x && x.the) M.push(the(x.the, X)); });
  if (!M.length) return X.say('Chưa có số lũy kế trong app. Up ảnh lũy kế ở Số liệu rồi hỏi lại.');
  return X.reply(M.slice(0, 4));
}
/** Số trong ngày: 1 hình đủ doanh thu, NV, ngành, thi đua + tag bạn thấp */
async function ngay(X, bo, rt, cn, chiThe) {
  const D = bo === 'toi' ? cn || rt : cn && !rt ? cn : cn && String(cn.gio || '') > String((rt || {}).gio || '') ? cn : rt || cn;
  if (!D) return X.say('Hôm nay chưa có số. Up ảnh Realtime ở Số liệu trong app rồi hỏi lại.');
  const la = D === cn ? 'cn' : 'rt', K = await loc(X, { d: 'nay', op: 'het' }), H = chiThe ? {} : await hinh(X, [la]), b = H[la]; X.tapK = K.ai || [];
  X.loi = 'Dạ, em gửi {a} ' + (la === 'cn' ? 'báo cáo cuối ngày' : bo === 'toi' ? 'số tới lúc ' + (D.gio || X.now.hm) + ', chưa có số cuối ngày' : 'số từ sáng tới ' + (D.gio || 'giờ')) + ' ạ.';
  let R = null; if (b && b.imgs.length) { R = await readBatch(X.G, b).catch(() => null); if (R && R.gio && D.gio && R.gio !== D.gio) R = null; }
  if (!R) return X.tra(K);   // chưa có hình của đúng số này: gửi thẻ
  const V = (await X.G.jsonProp('DOSO_VIEW_' + la, null)) || {}, g = V.tag || {}, ai = g.on === false ? [] : K.ai || [], canh = K.the && K.the.canh || ''; await X.nho({ ng: ai, nd: K.nd || '' });
  if (!ai.length || X.rieng) return X.reply(anh(b).concat(canh ? [{ type: 'text', text: canh }] : []));
  const dau = la === 'cn' ? 'Chưa đạt target hôm nay:' : 'Dự kiến chưa đạt target hôm nay' + (D.gio ? ' (tới ' + D.gio + ')' : '') + ':', ch = ai.filter(n => !X.map[n]);
  return X.tag((canh ? canh + '\n' : '') + dau + '\n' + ai.map(nm).join(' ') + '\n' + String(g.foot || 'Cố lên nhé.').trim() + (ch.length ? '\n(Chưa ghép LINE: ' + ch.join(', ') + ')' : ''), anh(b).slice(0, 3));
}
/** Thẻ dự phòng cho chi tiết thi đua: mỗi bạn đạt mấy môn */
async function ctThe(X) {
  const C = await doc(X, 'meta/chiTietNV'); if (!C || !(C.nv || []).length) return null; const M = await maMap(X.env, X.H.staffNames, X.H.kvGet), n = (C.mons || []).length;
  const L = C.nv.map(v => ({ n: M[String(v.ma)] || String(v.ten || '').split(/\s+/).pop(), d: v.monDat != null ? +v.monDat : (v.dk || []).filter(x => x != null && x >= 100).length })).sort((a, b) => b.d - a.d);
  return { the: { t: 'THI ĐUA TỪNG BẠN', big: n + ' môn', sub: 'Số đến ' + (C.denHetNgay || ''), max: 20, rows: L.map(x => Object.assign(tenPic(X, x.n), { v: x.d + '/' + n, c: x.d / n >= .5 ? 'x' : x.d / n >= .33 ? 'v' : 'd', p: x.d / n * 100, s: 'môn đạt' })) } };
}

/* ================== RIÊNG TỪNG BẠN ================== */
async function rieng(X, o) {
  const n = o.ten[0]; await X.nho({ ng: [n], k: 'nv', cd: '' });
  const K = o.bo === 'vp' ? await vpNv(X, n, o.tu, o.ky) : await luyNv(X, n); if (K.t && !K.the) return X.say(K.t); if (o.im) K.ai = [];
  X.loi = 'Dạ, em gửi {a} ' + (o.bo === 'vp' ? 'vi phạm' : 'lũy kế') + ' của ' + n + ' ạ.'; X.tapK = [n]; return X.tra(K, o.im ? undefined : K.cau);
}
/** Lũy kế 1 bạn: doanh thu, target, dự kiến, cần mỗi ngày, hạng, môn đạt, từng môn từ yếu tới mạnh */
export async function luyNv(X, n) {
  const S = await soNV(X, 'thang'), x = (S.ds || []).find(y => y.app === n); if (!x) return { t: S.none || n + ' chưa có số lũy kế tháng này.' };
  const [K, C] = await Promise.all([X.H.B4._nv(X.env, n).catch(() => null), doc(X, 'meta/chiTietNV')]), v = C && (C.nv || []).find(y => String(y.ma) === String(x.ma)), ten = ((C || {}).mons || []).map(m => typeof m === 'string' ? m : m.ten || '');
  const M = v ? ten.map((t, i) => ({ t, p: v.dk && v.dk[i] != null ? Math.floor(+v.dk[i]) : 0, b: (v.kq || [])[i], g: (v.tgm || [])[i] })).sort((a, b) => a.p - b.p) : [], dat = M.filter(m => m.p >= 100).length, f = z => String(Math.round(+z * 10) / 10).replace('.', ',');
  const td = M.length ? [dat, M.length] : K && K.td ? [K.td.dat, K.td.n] : null;
  return { the: { t: 'LŨY KẾ THÁNG ' + +X.now.date.slice(5, 7), big: n, sub: S.gio, ring: { p: x.p == null ? 0 : x.p, c: clsP(x.p) }, max: 20,
    o: [[r0(x.dt) + ' tr', 'Đã bán', 'n'], [x.tg == null ? '–' : r0(x.tg) + ' tr', 'Target tháng', 'n'], [r0(x.dk) + ' tr', 'Dự kiến tháng', clsP(x.p)], [K && K.can != null ? r0(K.can) + ' tr' : '–', 'Cần mỗi ngày', K && K.can ? 'v' : 'x'], [K && K.hang ? K.hang + '/' + K.n : '–', 'Xếp hạng', 'n'], [td ? td[0] + '/' + td[1] : '–', 'Môn thi đua đạt', td ? (td[0] / td[1] >= .5 ? 'x' : td[0] / td[1] >= .33 ? 'v' : 'd') : 'm']],
    note: M.length ? 'Thi đua từng môn, % là dự kiến tháng:' : '', rows: M.map(m => ({ n: m.t, tron: false, v: m.p + '%', c: clsP(m.p), p: m.p, s: m.g ? 'Đã bán ' + f(m.b || 0) + '/' + f(m.g) : '' })), dv: 'môn' },
    ai: [n], nd: 'số lũy kế tháng', cau: x.p != null && x.p < 100 ? 'Dự kiến tháng ' + x.p + '%' + (K && K.can ? ', mỗi ngày cần ' + r0(K.can) + ' tr' : '') + '.' : 'Dự kiến đạt target tháng, giữ nhịp nhé.' };
}
const LOAI = [['đi trễ', /\b(di )?(tre|muon)\b(?! (share|han|viec|deadline|ve sinh|tiktok))/], ['share', /share|truyen thong/], ['vệ sinh', /ve sinh/], ['TikTok', /tik ?tok/], ['chấm công', /cham cong/], ['giải trình', /giai trinh|phan hoi/], ['đồng phục', /dong phuc|the ten/]];
/** Vi phạm 1 bạn: tháng này mấy lần, loại gì, từng lần ngày nào, lỗi nào lặp lại, cộng dồn */
export async function vpNv(X, n, tu, ky) {
  const P = period(ky || 'thang', X.now.date, 'thang') || period('thang', X.now.date), w = norm(tu || '').split(' ').filter(x => x && !/^(di|lam)$/.test(x)), co = (c, x) => /^(tre|muon)$/.test(x) ? /\b(tre|muon)\b/.test(c) : (' ' + c).indexOf(' ' + x) >= 0;
  const A = (await vpLive(X)).filter(v => v.staff === n && w.every(x => co(norm(v.content + ' ' + v.label), x))), T = A.filter(v => v.date >= P.from && v.date <= P.to), loi = T.filter(v => v.type !== 'nhac').length, G = {};
  T.forEach(v => { const c = norm(v.content + ' ' + v.label), l = LOAI.find(x => x[1].test(c)), k = l ? l[0] : short(String(v.content || '').trim(), 40); G[k] = (G[k] || 0) + 1; }); const lap = Object.keys(G).filter(k => G[k] > 1).sort((a, b) => G[b] - G[a]).slice(0, 3);
  return { the: { t: 'VI PHẠM · ' + P.label.toUpperCase(), big: T.length ? n + ': ' + T.length + ' lần' : n + ' chưa có lần nào', sub: tu ? 'Lọc theo: ' + tu : '', xanh: !T.length, mood: loi > 2 ? 'gian' : T.length ? 'lo' : 'tim',
    o: [[String(loi), 'Lỗi', loi ? 'd' : 'x'], [String(T.length - loi), 'Nhắc nhở', T.length - loi ? 'v' : 'm'], [String(A.length), 'Cộng dồn', 'n'], [T.length ? dm(T[T.length - 1].date) : '–', 'Gần nhất', 'n']], note: lap.length ? 'Lặp lại: ' + lap.map(k => k + ' ' + G[k] + ' lần').join(', ') + '.' : '',
    rows: T.slice().reverse().map(v => ({ n: dm(v.date) + (v.time ? ' ' + v.time : ''), tron: false, v: v.label || (v.type === 'nhac' ? 'Nhắc nhở' : 'Lỗi'), c: v.type === 'nhac' ? 'v' : 'd', s: short(v.content, 110) })), dv: 'lần', trong: 'Chưa bị ghi nhận lần nào.' },
    ai: X.staff.indexOf(n) >= 0 ? [n] : [], nd: 'vi phạm đã ghi nhận', cau: T.length ? P.label[0].toUpperCase() + P.label.slice(1) + ' có ' + T.length + ' lần ghi nhận, xem lại giúp nhé.' : 'Chưa có lỗi nào, giữ vậy nhé.' };
}

/* ================== MENU ================== */
const MENU = [
  ['BÁO CÁO', 'Có hình thì gửi đúng hình', ['báo cáo sáng', 'báo cáo trưa', 'báo cáo cuối ngày', 'luỹ kế siêu thị', 'chi tiết nhân viên', 'như mọi khi']],
  ['TỪNG BẠN', 'Thay Vũ bằng tên bạn cần xem', ['luỹ kế Vũ', 'Vũ hôm nay sao rồi', 'Vũ vi phạm mấy lần rồi', 'báo cáo Vũ', 'Vũ yếu môn nào', 'so Vũ với Linh']],
  ['TÌM BẠN CHƯA ĐẠT', 'Kèm "phản hồi cho anh" là đòi giải trình', ['ai dưới 100%', 'ca sáng ai dự kiến dưới 100%', 'Sim ai dưới 100%', 'ai chưa về Vivo', 'ai chưa phản hồi', 'ai chưa phản hồi thì ghi lỗi']],
  ['VIỆC HẰNG NGÀY', 'Xem ai trễ, ai chưa làm', ['ai trễ share sáng', 'ai trễ TikTok', 'ai trễ vệ sinh', 'cuối ca sao rồi', 'có gì cần xử lý', 'sơ đồ vệ sinh']],
  ['TIỀN, ĐƠN, KHÁCH', 'Số mới nhất trong app', ['ai giữ tiền', 'công nợ', 'đơn chưa gán', 'jobcard', 'khách chờ trả lời', 'quỹ siêu thị']],
  ['LỊCH, NHÂN SỰ', '', ['hôm nay ai off', 'ca sáng gồm những ai', 'ai chưa đăng ký phép', 'ai đang được kèm', 'chuyên cần', 'đơn chờ duyệt']],
  ['RA LỆNH', 'Nói là bot làm luôn', ['ghi lỗi Vũ quên lau quầy', 'giao Linh dọn kho trước 20h', 'nhắc nộp tiền', 'tạo thông báo: 21h họp nhanh', 'hướng dẫn Vũ làm báo giá', 'huỷ']],
  ['DẠY BOT', 'Bot nhớ riêng cho người dạy', ['nhớ nhé, chốt sổ là kiểm quỹ', 'sai rồi, ý anh là báo cáo sáng', 'nhớ nhé, báo cáo thì gửi thẻ', 'em nhớ gì về anh', 'quên câu 3']]
];
export function menu(X) {
  const c = MENU.map(m => the({ t: 'TAG BOT RỒI NÓI', big: m[0], sub: m[1], rows: m[2].map(x => ({ n: '"' + x + '"', tron: false })) }, X)), fb = MENU.map(m => m[0] + '\n' + m[2].map(x => '· ' + x).join('\n')).join('\n\n');
  return { msg: { type: 'flex', altText: 'Menu của bot: ' + MENU.map(m => m[0].toLowerCase()).join(', '), contents: { type: 'carousel', contents: c.map(m => m.contents) } }, fb };
}
export { MENU };
