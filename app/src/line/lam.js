// Bot LINE · trả lời câu nói tự nhiên + ra lệnh (ghi lỗi, giao, nhắc, gửi, gán, duyệt, huỷ). Không còn lệnh dấu # (4.70.0).
// Bot làm luôn, không hỏi lại; chỉ hỏi khi thiếu tên / nội dung. Nhóm thử (X.test): không gửi thông báo app, không gán đơn, không duyệt thật.
import { nm, textMsg, sendMsgs, norm, short, dueTxt, parseMany } from './core.js';
import { the } from './the.js';
import { XEM, loc, mon, nguoi, soNV, lichK, choDuyet, thuNgay } from './xem.js';
import { PTCD } from './pt.js';
import * as GT from './gt.js';
import * as VP from './vp.js';
import * as TB from './tb.js';
import * as SO from './so.js';
import { MO, HU } from './phu.js';
import { huongDan } from './hd.js';
import { guiBc, doiBc } from './bc.js';
import { chuoi } from './tl.js';
import { VIEC as VAPP, lamViec, go, hanMac, theoMoi } from './vapp.js';
import { lePhep, loiDan } from './le.js';
import { rosterDay, pickGroup } from '../roster.js';
import { maMap } from '../dash.js';
import { addDays_ } from '../gas/core.js';
import { huyBb } from '../bienban.js';

const TAG_MAX = 20, NHOMLENH = { quy: 'cv', don: 'cv', maycu: 'cv', cong: 'cv', cvql: 'cv', doso: 'so', realtime: 'so', cuoingay: 'so', ctnv: 'so', lich: 'lich', vipham: 'vp', tuongtac: 'tt', danam: 'tb', viec: 'giao' },
  LENHNHOM = { giao: 'giao', xong: 'giao', trienkhai: 'tb', xoatb: 'tb', xemtb: 'tb', chay: 'cv', anh: 'so', fbthem: 'fb', fbxem: 'fb', fbxoa: 'fb', xoaloi: 'vp', loi: 'vp', nhac: 'vp', tre: 'vp', xlkl: 'vp' };
PTCD.forEach(k => { NHOMLENH[k] = 'so'; });
export const TEN_CA = { all: 'cả siêu thị', now: 'các bạn đang trong ca', sang: 'ca sáng', toi: 'ca tối', nv: 'nhân viên', pg: 'PG', ca1: 'Ca 1', ca2: 'Ca 2', ca3: 'Ca 3', ca4: 'Ca 4', ca5: 'Ca 5', ca6: 'Ca 6' };

/** Gắn các hàm trả lời vào ngữ cảnh: X.tag(chữ có nm()), X.tra(kết quả XEM, câu tag) */
export function gan1(X) {
  X.lam = { lam, TEN_CA }; X.pic = {}; Object.values(X.book.users).forEach(u => { if (u.staff && /^https:\/\//.test(u.pic || '')) X.pic[u.staff] = u.pic; });
  X.quyen = X.staff.indexOf(X.me.staff) < 0 ? X.me.staff && X.qlTen.indexOf(X.me.staff) >= 0 ? X.me.staff : '' : '';
  X.goi = (k, o) => X.H.goi(X.env, k, o); X.rieng = X.chat === X.uid;
  X.mem = async () => X._mem || (X._mem = new Set(((await X.env.DB.prepare('SELECT uid FROM line_mem WHERE chat=? AND inn=1').bind(X.chat).all()).results || []).map(r => r.uid)));
  X.tag = async (t, truoc, rieng) => {
    const map = X.kotag || X.rieng ? {} : rieng || X.map, T = []; let cur = String(t), n = 0;
    // LINE tối đa 20 tag / tin: tên thứ 21 trở đi sang tin sau
    const P = cur.split(/(\u0001[^\u0001\u0002]*\u0002)/); cur = ''; P.forEach(p => { if (p[0] === '\u0001' && ++n > TAG_MAX) { T.push(cur); cur = ''; n = 1; } cur += p; }); T.push(cur);
    const mem = Object.keys(map).length && t.indexOf('\u0001') >= 0 ? await X.mem() : null; return X.reply((truoc || []).concat(T.slice(0, 3).map((x, i) => { const dau = !i && !(truoc || []).length; return textMsg((X.test && !X.chiXem && dau ? '[Thử] ' : '') + (dau && X.noiQL ? lePhep(x, X.a, X.staff, X.loi, 1) : x), map, mem); })));
  };
  /** Thẻ + tin tag ngay dưới. cau = câu nói kèm tag; không có thì dùng nd */
  X.tra = async (K, cau) => {
    if (K.t && !K.the) return X.say(K.t);
    const cards = [K.the].concat(K.the2 || []).map(x => the(x, X)), ai = [...new Set(K.ai || [])]; await X.nho({ ng: ai, nd: K.nd || '' });
    if (!ai.length || (X.kotag || X.rieng) && !cau || cau === '') return X.reply(cards.concat(K.them ? [textMsg(K.them, {})] : []));
    const ch = ai.filter(n => !X.map[n]), noi = cau || K.cau || (K.nd ? K.nd[0].toUpperCase() + K.nd.slice(1) + '.' : '');   // số từng bạn đã có trên thẻ: phần tag chỉ có tên + 1 câu ngắn (anh chốt 26/12)
    return X.tag(ai.map(nm).join(' ') + (noi ? '\n' + noi : '') + (ch.length && !X.rieng ? '\n(Chưa ghép LINE: ' + ch.join(', ') + ')' : ''), cards);
  };
  /** Nhớ câu vừa hỏi 30 phút để hiểu câu nối tiếp */
  X.nho = async o => { X.ctxMoi = Object.assign(X.ctxMoi || {}, o); };
  return X;
}
export const docCtx = X => X.tamGet('ctx:' + X.chat + ':' + X.uid);
export async function luuCtx(X) { if (X.ctxMoi) await X.tamSet('ctx:' + X.chat + ':' + X.uid, Object.assign({}, X.ctxCu || {}, X.ctxMoi), 1800); if (X.vua) await X.tamSet('vua:' + X.chat + ':' + X.uid, Object.assign({ q: ((X.ctxMoi && X.ctxMoi.q) || []).slice(-1)[0] || '' }, X.vua), 7200); }

/** Đòi giải trình: gửi tin tag rồi lưu yêu cầu */
async function doi(X, ten, nd, due, K) {
  if (X.rieng) return X.say('Nhắn riêng thì các bạn không thấy. Tag bot trong nhóm rồi nói lại câu này.');
  nd = String(nd || '').replace(/^(giải trình|phản hồi|trả lời)( cho (anh|quản lý))?( về| việc)?[\s:,]+(?=\S{2})/iu, ''); ten = [...new Set(ten)].slice(0, 40); const cau = 'Quản lý cần ' + (ten.length > 1 ? 'các bạn' : 'bạn') + ' giải trình: ' + nd + '.\n' + GT.loiMoi(due, X) + (X.phat ? ' Trễ hạn sẽ ghi lỗi.' : '');
  const giu = X.kotag; X.kotag = false; const ch = ten.filter(n => !X.map[n]), r = K && K.the ? await X.tra(Object.assign({}, K, { ai: ten }), cau) : await X.tag(ten.map(n => nm(n)).join(' ') + '\n' + cau + (ch.length ? '\n(Chưa ghép LINE: ' + ch.join(', ') + ')' : '')); X.kotag = giu;
  if (r && r.ok) X.vua = Object.assign(X.vua || {}, { gt: await GT.tao(X, ten, nd, due, r.mids, X.phat), ten }); if (r && r.ok && X.baoLai) X.vua.theo = await theoMoi(X, 'gt:' + X.vua.gt, ten, 'giải trình ' + nd); await X.nho({ ng: ten, nd }); return r;
}
const nhomNguoi = async (X, g) => pickGroup(g, await rosterDay(X.env, X.now.date), X.staff, new Set(Object.keys((await X.H.kvGet(X.env, 'pg_cfg')) || {})), X.now.min);

/** o = kết quả hieu(); goc = câu gốc. Chỉ quản lý đi tới đây */
export async function lam(X, o, goc) {
  o = doiBc(o, goc || o.goc); if (o.k === 'bc' && o.bo === 'full') o = { k: 'chuoi', ds: [{ k: 'bc', bo: 'nv', ten: o.ten, im: 1 }, { k: 'bc', bo: 'vp', ten: o.ten, im: 1 }, { k: 'nv', ten: o.ten, day: 0 }] };
  if (o.k === 'dem' && o.ten && o.ten.length === 1) o = { k: 'bc', bo: 'vp', ten: o.ten, tu: o.tu, ky: o.ky };   // "Vũ vi phạm mấy lần rồi" = thẻ, không phải câu chữ (28/12)
  X.loi = loiDan(o); if (o.k === 'chuoi') return chuoi(X, o, goc);
  // "trễ thì ghi lỗi", "xong báo lại anh" chỉ theo dõi được với giải trình, việc giao và mục có số trong app; lời nhắc thường thì đổi thành giao việc để NV bấm xong
  if ((o.phat || o.bao) && (o.k === 'nhac' && !o.cd || o.k === 'tag')) { const g = o.k === 'nhac' ? o.ten : Array.isArray(o.to) ? o.to : await nhomNguoi(X, o.to), nd = String(o.nd || '').trim(); if (g.length && g.length <= 12 && nd.length > 1) o = { k: 'lenh', key: 'giao', args: nd, tg: g, phat: o.phat, bao: o.bao }; X.loi = loiDan(o); }
  if (o.phat && (o.k === 'doi' || o.doi) && !o.due) o.due = hanMac(X); X.phat = o.phat ? 1 : 0; X.baoLai = o.bao ? 1 : 0;
  const tat = o.k === 'bc' ? (o.bo === 'vp' ? 'vp' : 'so') : o.k === 'dem' ? 'vp' : o.k === 'xem' ? NHOMLENH[o.cd] : o.k === 'lenh' ? LENHNHOM[o.key] : ''; if (tat && !X.cfg.nhom[tat]) return X.say('Phần này đang tắt trong cài đặt Bot LINE.');
  if (['xem', 'loc', 'mon', 'nv', 'dem', 'bc', 'hoilai', 'ngoai', 'mo', 'sosai'].indexOf(o.k) >= 0 || o.k === 'lenh' && ['anh', 'fbxem', 'xemtb', 'trethang', 'anhvs', 'sovp', 'bangviec'].indexOf(o.key) >= 0 || o.k === 'gt' && ['chua', 'roi', 'ai', 'tre', 'tong'].indexOf(o.act) >= 0) X.chiXem = 1;   // chỉ xem thì không cần chữ [Thử]
  if (o.k === 'hoilai') return X.say(o.t); if (o.k === 'bc') return guiBc(X, o);
  if (o.k === 'ngoai') return X.say(HU);
  if (o.k === 'sosai') return soTu(X, o);
  if (o.k === 'hd') return huongDan(X, o);
  if (o.k === 'mo') return X.reply([the({ t: 'LÀM TRONG APP', big: MO[o.m][0], sub: 'Việc này bot không làm trong LINE được', trong: 'Bấm nút dưới để mở đúng màn trong app.', btns: [{ l: 'Mở app', u: MO[o.m][1] }] }, X)]);
  if (o.k === 'gt') { if (o.act === 'ghi') return ghiLoi(X); return GT.hoi(X, o); }
  if (o.k === 'dem') { await X.nho({ k: 'xem', cd: 'vipham', ng: o.ten }); return VP.dem(X, o); }
  if (o.k === 'loc' || o.k === 'mon') {
    const K = o.k === 'mon' ? await mon(X, o) : await loc(X, o); X.tapK = K.tap || K.ai || []; await X.nho({ k: o.k, cd: 'realtime', d: o.d, op: o.op, so: o.so, ve: o.ve ? 1 : 0, mon: o.k === 'mon' ? [].concat(o.mon) : [] });
    return o.doi && K.ai && K.ai.length ? doi(X, K.ai, K.nd, o.due, K) : X.tra(K);
  }
  if (o.k === 'nv') { if (o.day) return VP.hoso(X, o.ten[0]); if (o.ten.length > 1) { const S = await loc(X, { d: 'nay', op: 'het' }); if (S.the) { S.the.rows = S.the.rows.filter(r => o.ten.indexOf(r.n) >= 0); S.the.big = o.ten.length + ' bạn'; S.ai = o.ten; S.cau = S.nd = ''; } return X.tra(S); } await X.nho({ k: 'nv', cd: '' }); const K = await nguoi(X, o.ten[0]); return X.tra(K); }
  if (o.k === 'doi') {
    const ten = o.nhom ? await nhomNguoi(X, o.nhom) : o.ten; if (!ten.length) return X.say('Hôm nay không có bạn nào thuộc nhóm này.');
    const K = o.so && ten.length === 1 ? await nguoi(X, ten[0]).catch(() => null) : null; return doi(X, ten, chuan(o.nd), o.due, K && !/chưa có/i.test(K.the.sub) ? K : null);
  }
  if (o.k === 'xem') return xem(X, o);
  if (o.k === 'lenh') {
    if (o.tg) X.tagged = o.tg;
    // trên 4 bạn thì chia nhóm, mỗi nhóm 1 lượt gọi (tl.js › chuoi)
    if (!X.gom && ['giao', 'loi', 'nhac', 'tre', 'xlkl'].indexOf(o.key) >= 0) { const p = parseMany(o.args || '', X.tagged, X.staff); if (!p.err && p.content && p.staff.length > (['giao', 'nhac'].indexOf(o.key) >= 0 ? 4 : 2)) return chuoi(X, { k: 'chuoi', ds: [Object.assign({}, o, { args: p.content, tg: p.staff })] }, goc); }
    return lenh(X, o);
  }
  if (o.k === 'nhac') return nhac(X, o);
  if (o.k === 'tag' && !X.rieng) return tagNhom(X, o);
  if (o.k === 'gui' || o.k === 'tag') return gui(X, o);
  if (o.k === 'gan') return ganDon(X, o);
  if (o.k === 'duyet') return duyet(X, o);
  if (o.k === 'huy') return huy(X);
  if (VAPP.indexOf(o.k) >= 0) return lamViec(X, o);
}
/** "số sai rồi", "up số chưa", "số này lúc mấy giờ": nói rõ số đang lấy từ ảnh nào, lúc nào */
async function soTu(X, o) {
  const [A, B] = await Promise.all([soNV(X, 'nay'), soNV(X, 'thang')].map(p => p.catch(() => ({})))), g = S => String(S.gio || '').replace(/^Dự kiến tháng, /, ''), L = [A.none ? 'Hôm nay chưa có ảnh Realtime' : 'Số hôm nay: ' + g(A).replace(/^Số /, 'ảnh '), B.none ? '' : 'Số tháng: ' + g(B).replace(/^Số /i, 'ảnh lũy kế ')].filter(Boolean);
  return X.say((o.hoi ? '' : 'Dạ, em xin lỗi {a} ạ. ') + L.join('.\n') + '.\nUp ảnh mới ở Số liệu là em có số mới ngay.');
}
/** Câu hỏi thành nội dung yêu cầu gọn: bỏ chữ đòi trả lời ở cuối */
const chuan = s => { const t = String(s || '').replace(/^[\s,.:]+|[\s,.:!]+$/g, '').replace(/^(yêu cầu|phản hồi|giải trình|trả lời)(\s+(cho|giúp|với))?(\s+(anh|chị|em|quản lý))?$/i, '').trim(); return short(t || 'việc quản lý vừa hỏi', 160); };

/** Mục đọc nhiều bảng: lấy số ở lượt gọi riêng để lượt chính không vượt 50 truy vấn D1 */
const NANG = ['cuoica', 'event', 'khach', 'homnay', 'quyst', 'sosanh', 'tuan', 'dk', 'chuyencan'];
async function xem(X, o) {
  const a = o.a || ''; await X.nho({ k: 'xem', cd: o.cd });
  if (o.cd === 'duyet') return theDuyet(X);
  if (o.cd === 'vipham' && o.ten) return VP.vipham(X, a);
  if (o.cd === 'lich' && (o.nhom || o.d)) { X.tagged = []; return X.tra(await lichK(X, o)); }   // "ca sáng hôm nay gồm những ai": chỉ các bạn của ca đó
  const cu = { lich: () => SO.lich(X, a), viec: () => VP.viecList(X), tuongtac: () => TB.tuongtac(X, a), danam: () => TB.danam(X, a), ctnv: () => SO.doso(X, 'ct', a), maycu: () => SO.cvql(X, 'maycu', ''), cong: () => SO.cvql(X, 'cong', ''), cvql: () => SO.cvql(X, 'xem', '') }[o.cd]; X.tagged = [];
  if (cu) return cu();
  const K = !X.gom && NANG.indexOf(o.cd) >= 0 ? (await X.xa('k', o)) || { t: 'Chưa lấy được số, thử lại giúp bot sau ít phút.' } : await XEM[o.cd](X, o); X.tapK = K.tap || K.ai || []; if (K.hinh) return X.reply([{ type: 'image', originalContentUrl: K.hinh, previewImageUrl: K.hinh }].concat(K.them ? [textMsg(K.them, {})] : [])); if (K.t && !K.the) return X.say(K.t);
  if (o.chu && K.chu && !o.doi) return X.say(K.chu);
  if (o.doi) return K.ai && K.ai.length ? doi(X, K.ai, K.nd, o.due, K) : X.tra(K);
  return X.tra(K);
}
async function lenh(X, o) {
  if (o.key === 'help') return X.help(); if (o.key === 'toi') return X.toi();
  if (o.key === 'xong') return VP.xong(X, o.args, o.bb ? 'bb' : '');
  if (o.key === 'xoatb') return TB.xoa(X, o.args); if (o.key === 'xemtb') return TB.one(X, o.n, o.args);
  if (o.key === 'anh') return SO.doso(X, o.rep, o.args); if (o.key === 'trethang') return SO.viec(X, { flex: 'tre' }); if (o.key === 'anhvs') return SO.viec(X, { flex: 'vesinh', img: 'vesinh' });
  if (o.key === 'sovp') { X.tagged = []; return VP.vipham(X, o.args); } if (o.key === 'bangviec') return SO.viec(X, { flex: 'summary', tag: true });
  if (o.key === 'fbxem') return SO.fbList(X); if (o.key === 'fbthem') return SO.fbAdd(X, o.ca, o.args); if (o.key === 'fbxoa') return SO.fbDel(X, o.args);
  if (o.key === 'giao') { const r = await VP.giao(X, o.args); if (r && r.ok && X.baoLai && X.vua && X.vua.viec) X.vua.theo = await theoMoi(X, 'viec:' + X.vua.viec.join(), X.vua.ten || [], 'xong việc được giao'); return r; } if (o.key === 'trienkhai') return TB.post(X, o.args); if (o.key === 'xoaloi') return VP.del(X, o.args); if (o.key === 'chay') return SO.cvql(X, 'chay', o.args);
  const m = { loi: t => t.id === 'loi' || (t.id !== 'nhac' && /^lỗi/i.test(t.label)), nhac: t => t.id === 'nhac' || /nhắc nhở/i.test(t.label), tre: t => /trễ|muộn/i.test(t.label) || t.keys.some(k => /tre/i.test(k)), xlkl: t => /xlkl|kỷ luật/i.test(t.label) || t.keys.some(k => /xlkl/i.test(k)) }[o.key];
  const type = X.types.find(m) || X.types.find(t => t.id === 'loi') || X.types[0]; if (!type) return X.say('Chưa bật loại ghi nhận nào.');
  if (o.dem != null) X.dem = o.dem; if (o.doi) X.doi = { due: o.due }; const r = await VP.record(X, type, o.args);
  if (o.doi && r && r.ok && X.vua && X.vua.vp) X.vua.gt = await GT.tao(X, X.vua.ten, short(X.vua.nd, 160), o.due, r.mids); return r;
}
/** "ai chưa giải trình thì ghi lỗi" */
async function ghiLoi(X) {
  const L = await GT.mo(X), t = X.now.date + ' ' + X.now.hm, A = L.flatMap(g => g.n.filter(x => x.st === 0).map(x => Object.assign({ g }, x))); if (!A.length) return X.say('Không còn bạn nào chưa giải trình.');
  const chua = A.filter(x => x.g.due && x.g.due > t); const T = A.filter(x => chua.indexOf(x) < 0); if (!T.length) return X.say('Chưa tới hạn giải trình (' + dueTxt(chua[0].g.due, X.now.date) + '), chưa ghi lỗi ai. Còn thiếu: ' + [...new Set(chua.map(x => x.staff))].join(', ') + '.');
  const ten = [...new Set(T.map(x => x.staff))].slice(0, 10), type = X.types.find(y => y.id === 'loi') || X.types[0]; X.tagged = ten; const r = await VP.record(X, type, 'Không giải trình: ' + short([...new Set(T.map(x => x.g.nd))].join('; '), 200)); if (r && r.ok) await GT.daGhi(X, T.filter(x => ten.indexOf(x.staff) >= 0)); return r;
}

/** Báo trong app cho nhiều bạn. L = [{n, title, body, kind, url}]: ai cùng nội dung thì gộp 1 tin; quá 4 tin khác nhau thì chia ra nhiều lượt gọi (mỗi tin ~7 truy vấn D1, 1 lượt chỉ được 50) */
async function guiApp(X, L) {
  if (X.test) return; const G = {}; L.forEach(x => { const k = x.title + '\n' + x.body; (G[k] = G[k] || Object.assign({}, x, { staff: [] })).staff.push(x.n); });
  const T = Object.values(G).map(x => ({ kind: x.kind, title: x.title, body: x.body, url: x.url, staff: x.staff, admin: false, force: true })); if (T.length <= 3) { for (const x of T) await X.notify(x); return; }
  for (let i = 0; i < T.length; i += 5) await X.xa('bao', T.slice(i, i + 5));
}
/** nhắc công nợ · nhắc nộp tiền · nhắc Vũ mang thẻ tên */
async function nhac(X, o) {
  if (!o.cd || ['homnay', 'realtime', 'doso', 'lich', 'ctnv', 'cuoingay', 'tuongtac', 'cvql', 'maycu', 'cong', 'don', 'hoiquy', 'vipham', 'chuyencan', 'duyet', 'danam', 'toroi', 'vpp', 'event', 'bg', 'phancong', 'kehoach', 'vtb', 'tuan', 'gopy', 'hoso', 'nv', 'kem'].indexOf(o.cd) >= 0 || (o.cd === 'viec' && !o.ten.length)) {
    const nd = String(o.nd || '').trim(); if (!o.ten.length) return X.say('Nhắc ai, việc gì? Ví dụ: "nhắc nộp tiền", "nhắc công nợ", "nhắc Vũ mang thẻ tên".'); if (nd.length < 2) return X.say('Nhắc ' + o.ten.join(', ') + ' việc gì? Ví dụ: "nhắc ' + o.ten[0] + ' mang thẻ tên".');
    await guiApp(X, o.ten.map(n => ({ n, title: 'Quản lý nhắc', body: nd, kind: 'msg', url: '/#tb' }))); X.vua = { gui: 1 };
    return X.tag(o.ten.map(nm).join(' ') + '\nQuản lý nhắc: ' + nd);
  }
  if (o.cd === 'viec') o.cd = 'baocao';
  const K = await XEM[o.cd](X, { ten: null }); if (K.t && !K.the) return X.say(K.t);
  let ai = (K.ai || []).slice(), loi = K.loi || {}, nd = K.nd; if (!ai.length && K.sau && K.sau.ds.length) { ai = K.sau.ds; nd = 'làm ' + K.sau.l; }
  if (o.ten.length) { const co = o.ten.filter(n => ai.indexOf(n) >= 0); if (!co.length) return X.say(o.ten.join(', ') + ' không có gì cần nhắc ở phần này.'); ai = co; } if (!ai.length) return X.say('Lúc này không ai cần nhắc (' + nd + '): đã xong hoặc chưa tới giờ.');
  if (await X.once('nhac:' + X.test + ':' + o.cd + ':' + ai.join(), 300)) return X.say('Vừa nhắc các bạn này chưa tới 5 phút.');
  if (K.api && !X.test) await K.api(ai).catch(e => console.warn('nhac', e && e.message)); else await guiApp(X, ai.slice(0, 40).map(n => ({ n, title: 'Quản lý nhắc: ' + nd, body: loi[n] ? 'Bạn ' + loi[n] + '.' : 'Vào app làm giúp nhé.', kind: K.kind || 'rem', url: K.url || '/' })));
  X.vua = { gui: 1 }; if (X.baoLai) X.vua.theo = await theoMoi(X, o.cd, ai, nd);
  return X.tag('Đã nhắc qua app. Các bạn ' + nd + ' giúp nhé:\n' + ai.map(n => nm(n) + (loi[n] ? ': ' + loi[n] : '')).join('\n') + (X.baoLai ? '\nKhi các bạn xong hết, bot báo lại quản lý trong app.' : '') + (X.phat ? '\n(Tự ghi lỗi khi trễ chỉ dùng được cho giải trình và việc giao.)' : ''));
}
/** tag ca chiều dọn rạp: gọi tên trong nhóm kèm lời nhắn, không gửi thông báo app */
async function tagNhom(X, o) {
  const nhom = !Array.isArray(o.to), ai = nhom ? await nhomNguoi(X, o.to) : o.to, nd = String(o.nd || '').trim(); if (!ai.length) return X.say('Hôm nay không có ai thuộc ' + TEN_CA[o.to] + '.');
  if (await X.once('tag:' + X.uid + ':' + norm(nd) + ':' + ai.join(), 60)) { X.chiXem = 1; return X.say('Vừa nhắn các bạn câu này rồi.'); } X.chiXem = 1; X.kotag = false; const ch = ai.filter(n => !X.map[n]); await X.nho({ k: 'tag', cd: '', ng: ai, nd });
  return X.tag(ai.map(nm).join(' ') + '\n' + (nd ? 'Quản lý nhắn: ' + nd : 'Quản lý gọi các bạn.') + (ch.length ? '\n(Chưa ghép LINE: ' + ch.join(', ') + ')' : ''));
}
/** gửi ca tối: … · gửi Vũ, Linh: … */
async function gui(X, o) {
  const nd = String(o.nd || '').trim(), nhom = !Array.isArray(o.to), ai = nhom ? await nhomNguoi(X, o.to) : o.to; if (!nd) return X.say('Gửi nội dung gì? Ví dụ: "gửi ca tối: 21h họp nhanh ở quầy".'); if (!ai.length) return X.say('Hôm nay không có ai thuộc ' + TEN_CA[o.to] + '.');
  if (await X.once('gui:' + X.uid + ':' + norm(nd) + ':' + ai.join(), 120)) return X.say('Tin này vừa gửi rồi, em không gửi thêm.');
  if (!X.test) await X.goi('POST /api/nsend', { body: { title: 'Quản lý nhắn', body: nd, to: nhom && o.to === 'all' ? 'all' : ai }, who: X.quyen }); X.vua = { gui: 1 };
  return X.tag('Đã gửi thông báo app cho ' + (nhom ? TEN_CA[o.to] + ' (' + ai.length + ' bạn)' : ai.length + ' bạn') + '.\n' + nd + (nhom && (o.to === 'all' || ai.length > TAG_MAX) ? '' : '\n' + ai.map(nm).join(' ')));
}
/** gán 688575 cho Vũ */
async function ganDon(X, o) {
  if (o.err) return X.say(o.err); if (o.ten.length !== 1) return X.say(o.ten.length ? 'Mỗi lần gán cho 1 bạn thôi.' : 'Gán cho ai? Ví dụ: "gán ' + (o.ma[0] || '688575') + ' cho Vũ".');
  const D = await X.H.kvGet(X.env, 'cvql_don'), L = (D && D.list) || [], S = [], ko = []; o.ma.forEach(m => { const h = L.filter(d => d.code.endsWith(m) || d.code === m); if (h.length === 1) S.push(h[0].code); else ko.push('…' + m + (h.length ? ' trùng ' + h.length + ' đơn, gõ thêm số' : ' không có trong đơn chưa gán')); });
  if (!S.length) return X.say('Chưa gán được: ' + ko.join('; ') + '.\n' + (L.length ? 'Đơn đang chờ: ' + L.slice(0, 8).map(d => '…' + d.code.slice(-6)).join(', ') : 'Hiện không có đơn nào chưa gán.'));
  const M = await maMap(X.env, X.H.staffNames, X.H.kvGet), n = o.ten[0], ma = Object.keys(M).find(k => M[k] === n); if (!ma) return X.say('Không thấy mã nhân viên của ' + n + '.');
  let id = ''; if (!X.test) { const r = await X.goi('POST /api/cvql/gan', { body: { codes: S, staff: ma }, who: X.quyen }); id = ((r.q || [])[0] || {}).id || ''; }
  X.vua = { cvql: id, gan: S }; return X.tag('Đã gửi lệnh gán ' + S.map(c => '…' + c.slice(-6)).join(', ') + ' cho ' + nm(n) + '.\nMáy CVQL làm trong khoảng 1 phút, xong thì app báo.' + (ko.length ? '\nBỏ qua: ' + ko.join('; ') : ''));
}
async function theDuyet(X) {
  const L = await choDuyet(X); if (!L.length) return X.say('Không có đơn nào chờ duyệt.');
  const c = L.slice(0, 10).map(x => the({ t: x.t.toUpperCase(), big: x.n, sub: x.loai === 'off' ? 'Chưa đạt 100% nên cần duyệt' : '', note: x.s || 'Duyệt thì bạn được nghỉ ngày này, từ chối thì đi làm bình thường.', rows: [], trong: 'Tag bot ghi: "duyệt ' + x.h + '" hoặc "từ chối ' + x.h + (x.loai === 'off' ? '"' : ': lý do"') + '.' }, X));
  if (c.length === 1) return X.reply(c); return X.reply([Object.assign({}, c[0], { altText: L.length + ' đơn chờ duyệt', contents: { type: 'carousel', contents: c.map(m => m.contents) } })]);
}
async function duyet(X, o) {
  let L = await choDuyet(X); if (!L.length) return X.say('Không có đơn nào chờ duyệt.');
  if (o.loai) L = L.filter(x => x.loai === o.loai); if (o.ten.length) L = L.filter(x => o.ten.indexOf(x.n) >= 0); if (o.so && o.loai !== 'off') L = L.filter(x => x.id === o.so);
  if (!L.length) return X.say('Không thấy đơn khớp. Gõ "đơn chờ duyệt" để xem danh sách.'); if (L.length > 1 && !o.het) return theDuyet(X);
  if (!o.ok && !o.ly && L.some(x => x.loai === 'kn')) return X.say('Từ chối khiếu nại phải có lý do. Ví dụ: "từ chối khiếu nại ' + L.find(x => x.loai === 'kn').id + ': camera ghi rõ".');
  const loi = [], xong = []; for (const x of L) { try { if (!X.test) await (x.loai === 'off' ? X.goi('POST /api/lich/offok', { body: { week: x.week, name: x.n, ok: o.ok }, who: X.quyen }) : X.goi('POST /api/vp/kn/ok', { body: { id: x.id, ok: o.ok, reply: o.ly }, who: X.quyen })); xong.push(x); } catch (e) { loi.push(x.n + ': ' + (e && e.message)); } }
  X.vua = { gui: 1 }; return X.tag((xong.length ? (o.ok ? 'Đã duyệt' : 'Đã từ chối') + '.\n' + xong.map(x => nm(x.n) + ' · ' + x.t[0].toLowerCase() + x.t.slice(1)).join('\n') + (o.ly ? '\nLý do: ' + o.ly : '') : '') + (loi.length ? '\nChưa làm được: ' + loi.join('; ') : ''));
}
/** Gỡ việc vừa ra lệnh trong 2 giờ */
async function huy(X, im) {
  const k = 'vua:' + X.chat + ':' + X.uid, V = await X.tamGet(k); if (!V) return im ? '' : X.say('Không có việc nào vừa làm để huỷ.');
  const t = X.now.date + ' ' + X.now.hm, D = X.env.DB, L = [];
  for (const v of V.ds || [V]) await huy1(X, v, L, t, D); await X.tamDel(k);
  await D.batch(['tb', 'vp', 'giao', 'tag'].map(p => D.prepare('DELETE FROM line_tam WHERE k>=? AND k<?').bind(p + ':' + X.uid + ':', p + ':' + X.uid + ';')));   // huỷ xong nói lại y câu đó thì làm lại được
  return im ? [...new Set(L)].join('. ') + '.' : X.say([...new Set(L)].join('.\n') + '.');
}
async function huy1(X, v, L, t, D) {
  const g = await go(X, v); if (g) L.push(g);
  if (v.vp) { const R = await X.vpRows({ from: addDays_(X.now.date, -1) }); for (const i of v.vp) { const h = R.find(x => x.id === i && !x.deleted); if (h) await VP.vpMark(X.G, h._row, 'Xoá bởi ' + (X.me.staff || X.me.name || 'LINE') + ' · ' + X.now.hm + ' ' + X.now.date); } if (!X.test) await huyBb(X.env, v.vp, 'xoá lỗi'); L.push('Đã xoá ghi nhận ' + v.vp.map(i => '#' + i).join(', ') + ' của ' + (v.ten || []).join(', ')); }
  if (v.viec) { await D.batch(v.viec.map(i => D.prepare('UPDATE line_viec SET done=2, donet=? WHERE id=? AND done=0').bind(t, i))); L.push('Đã huỷ việc giao ' + v.viec.map(i => '#' + i).join(', ')); }
  if (v.gt) { await GT.dong(X, [v.gt]); L.push('Đã đóng yêu cầu giải trình'); }
  if (v.gan) { const q = (await X.H.kvGet(X.env, 'cvql_q')) || [], h = q.find(c => c.id === v.cvql); if (X.test) L.push('Đã gỡ lệnh gán đơn'); else if (h && h.st === 'cho') { await X.H.kvSet(X.env, 'cvql_q', q.filter(c => c !== h)); L.push('Đã gỡ lệnh gán đơn, máy chưa chạy'); } else L.push('Máy CVQL đã nhận lệnh gán, không gỡ được. Gán lại cho bạn khác nếu cần'); }
  if (v.tbid) { await D.prepare("UPDATE line_tb SET del=? WHERE id=? AND (del IS NULL OR del='')").bind(X.now.hm + ' ' + X.now.date + ' · ' + (X.me.staff || X.me.name || ''), v.tbid).run(); L.push('Đã gỡ thông báo ' + v.tb + ', tin trong nhóm vẫn còn'); }
  if (v.gui) L.push('Thông báo hoặc kết quả duyệt đã gửi đi rồi, không rút lại được');
}
export { doi, theDuyet, thuNgay, huy };
