// Bot LINE · hiểu câu nói tự nhiên bằng từ khoá (không đọc ghi dữ liệu, không gọi AI). Thử: node app/tools/thu-line.mjs
// hieu(câu, {staff, tagged, now, ctx, gt}) → {k: 'xem'|'loc'|'mon'|'nv'|'doi'|'gt'|'lenh'|'gui'|'tag'|'gan'|'duyet'|'nhac'|'huy'|'hoilai', …} hoặc null (cau.js so với kho câu mẫu).
import { fold, norm, parseStaff, parseDue, findDay } from './core.js';
import { hieuHd } from './hd.js';
import { hieuSo } from './pt.js';
import { addDays_ } from '../gas/core.js';

const GTW = '(?:giai trinh|phan hoi|tra loi|giai thich|bao cao lai|bao lai|rep)';
/** Câu đòi trả lời */
const DOI = new RegExp('(?:(?:va|thi|hay|phai|can|nho)\\s+)?(?:yeu cau\\s+)?(?:giai trinh|giai thich|trinh bay|phan hoi|bao cao lai|bao lai|tra loi|rep)(?:\\s+(?:lai|ly do|ro|ro rang|ngay|gap|giup|cho|voi|anh|chi|em|quan ly|xong))*|(?:noi|bao|cho)\\s+(?:cho\\s+)?(?:anh|chi|em|quan ly)\\s+(?:nghe|biet|ro)(?:\\s+(?:ly do|nguyen nhan))?|(?:cho\\s+)?(?:biet\\s+)?(?:ly do|nguyen nhan)(?:\\s+(?:gi|sao))?|(?:huong|cach) (?:xu ly|khac phuc)|tinh sao|(?:se\\s+)?lam (?:gi|sao) de dat|cam ket voi (?:anh|chi|em)|yeu cau$', 'g');
const SAO = /\b(vi sao|tai sao|sao (lai|ma|vay|the|thap|it|chua|yeu|kem|khong|ko|k|te)|(thap|it|yeu|kem|te|tre) (the|vay|qua)( vay)?$|\bsao (?!roi|the nao|nay|hom)\S.* (vay|the)$)/;
const DAU = /^(noi|cho|bao)\s+(cho\s+)?(anh|chi|em|toi)\s+(nghe|biet|xem|ro|hoi)(\s+(la|ve|thu|coi|xem|biet))*\s+/;
const DEM = /^(?:(?:bot|em|e|ban)\s+(?:oi\s*)?[,:]?\s*)+|^(?:hey|alo|ê)\s+/;
const DUOI = /(?:\s+(?:giup|dum|gium|ho)(?:\s+(?:anh|chi|em|a|e))?|\s+cho\s+(?:anh|chi|em)|\s+(?:nhe|nha|nhi|voi|di em|em oi|em|a|ạ|di))+$/;
/** Chữ dễ nhầm với tên người khi gõ không dấu / trùng chữ */
const NHAM = /^(ly do|danh sach|danh gia\b|thu ngan|thu may|thu [2-7]\b|thu (hai|ba|tu|nam|sau|bay)\b|thu tien|thu no|lan (nay|truoc|sau|dau)|an toan|nhi dong|hoa don|vinh danh|hien (tai|nay|dang|gio)|ha gia|minh (la|hoi|can)|phuc vu|chi (tiet|tieu)|binh (luan|thuong)|hanh (dong|chinh)|chau a|ngan hang|tu van|hong biet|linh kien|linh dong|linh hoat)/;

/** Tên nhân viên nằm ở bất kỳ đâu trong câu → {ten: [], con: phần chữ còn lại, err} */
export function timTen(text, tagged, staff) {
  const W = String(text || '').split(/\s+/).filter(Boolean), dau = /[\u0300-\u036f]|đ/i.test(text.normalize('NFD')), ten = [], con = []; let err = '';
  if (tagged && tagged.length) return { ten: [...new Set(tagged)], con: W.join(' '), err };
  for (let i = 0; i < W.length;) {
    const sub = W.slice(i).join(' '), w = W[i].replace(/^[,(]+|[,.?!:)]+$/g, '');
    let p = null;
    if (/^\p{L}/u.test(w) && !(i && /^(xu|quan|ho tro|dai|dia|vat)$/.test(norm(W[i - 1]))) && !NHAM.test(norm(sub)) && (dau || /^\p{Lu}/u.test(w) || W.length <= 6)) p = parseStaff(sub.replace(/^([^\s?!.]+(?:\s+\(?\d+\)?)?)[?!.]+/, '$1'), null, staff);
    // "bạn/em/anh Vũ": parseStaff tự bỏ chữ xưng; ở đây chỉ nhận khi chữ hiện tại đúng là tên
    if (p && !p.err && !norm(p.staff.replace(/\s*\(.*\)\s*$/, '')).startsWith(norm(w).split(' ')[0])) p = null;
    if (p && p.err && /trùng tên/.test(p.err)) { err = p.err; p = null; }
    if (p && !p.err) {
      if (ten.indexOf(p.staff) < 0) ten.push(p.staff);
      let n = norm(p.staff.replace(/\s*\(.*\)\s*$/, '')).split(' ').length; const so = /\((\d+)\)/.exec(p.staff);
      if (so && W[i + n] && W[i + n].replace(/\D/g, '') === so[1]) n++;
      i += n; if (/,$/.test(W[i - 1])) con.push(','); continue;
    }
    con.push(W[i]); i++;
  }
  return { ten, con: con.join(' ').replace(/(^|\s)(,|và|va)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim(), err };
}
/** Tách phần đòi giải trình + hạn khỏi câu → {doi, due, rest} (rest giữ dấu) */
export function catDoi(text, now, chat) {
  let t = String(text || '').normalize('NFC'), due = '', doi = false; const re = new RegExp(DOI.source, 'g'); let f = fold(t);
  const M = [...f.matchAll(re)].filter(m => (!m.index || /[\s,.;:?!]/.test(f[m.index - 1])) && !/^\p{L}/u.test(f.slice(m.index + m[0].length)));
  if (M.length) {
    doi = true;
    const d = parseDue(t, now, '22:00') || (/\b\d{1,2}\s*(h|g|gio|:\d\d)/.test(f) && parseDue(t.replace(/(\d{1,2}\s*(?:h|g|giờ|:\d\d))/i, 'trước $1'), now, '22:00')); if (d) { due = d.due; t = d.rest; f = fold(t); }
    [...f.matchAll(new RegExp(DOI.source, 'g'))].reverse().forEach(m => { if ((!m.index || /[\s,.;:?!]/.test(f[m.index - 1])) && !/^\p{L}/u.test(f.slice(m.index + m[0].length))) t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); });
  } else if (!chat && SAO.test(norm(t).replace(/[?!.]+$/, ''))) doi = true;
  return { doi, due, rest: t.replace(/\s+/g, ' ').replace(/^[\s,.;:?!\-–]+|[\s,.;:\-–]+$/g, '').replace(/,\s*(và|va|thì|thi)?$/i, '').trim() };
}

/** "sơ đồ vệ sinh" = hình; "Vũ vệ sinh khu nào", "phân công vệ sinh", "khu nào chưa có người" = thẻ ai giữ khu nào */
function khuVeSinh(s, co, goc) {
  if (/\b(to roi|roadshow|khach|phat|cong no|kiem ke|dinh ky)\b/.test(s)) return null;
  if (/\b(khu|ai|ban|may ban) .*\bchua (co|duoc) (nguoi|ai|khu|ban nao|chia|giao|phan)\b|\bkhu (nao |gi )?(con |dang )*(trong|chua co)\b/.test(s) && /\bkhu\b/.test(s)) return { k: 'xem', cd: 'khuvs', a: '', trong: 1 };
  if (/\bso do\b/.test(s) && !co && (/sơ đồ/i.test(goc) || /\bso do .*(ve sinh|\bvs\b|\bkhu\b|sieu thi)/.test(s)) || /\b(ban do|layout|mat bang) (khu )?ve sinh\b/.test(s)) return { k: 'xem', cd: 'sodo', a: '' };
  if (/\b(tre|xong|nop|lam chua|chua (lam|ve sinh|nop|xong)|anh|hinh)\b/.test(s)) return null;
  if (/ve sinh/.test(s) && /\b(khu|cho|phan cong|phan chia|chia|phu trach|giu)\b/.test(s) || /\bkhu\b/.test(s) && /\b(phu trach|giu|cua ai|cua ban|khu nao|khu gi)\b/.test(s)) return { k: 'xem', cd: 'khuvs', a: s };
  return null;
}
const CHUDE = [
  ['jobcard', /\bjob ?card\b|\bjc\b/], ['phep', /(dang ky|chon|gui|xin) (ngay )?phep|ngay phep|phep nam|\bdk phep/], ['kem', /kem cap|\b(dang duoc|ai duoc|phieu) kem\b|\bkem (toi|den) dau/],
  ['chamcong', /cham cong/], ['doctin', /(doc|xem) (het )?(tin|thong bao)( app| trong app| cua app)?\b(?! nhan)/], ['baohanh', /(phieu|thong tin|so) bao hanh|bao hanh khach|^bao hanh$/],
  ['gopy', /gop y/], ['snv', /so nhac|nhac viec|khach hen|hen khach/], ['dk', /dinh ky/], ['kehoach', /ke hoach/], ['vtb', /\bvtb\b|don (nho )?vung|vung (tra loi|chua|da|rep)|nho vung/],
  ['phancong', /phan cong|8 ?nttt|\bmxh\b|\bbcnb\b|ai (la |lam )?leader/], ['tuan', /(so sanh|so voi).*tuan|\bso (voi )?(2 |hai )?tuan|tuan nay (so|ban|doanh|tang|giam)|tuan truoc (ban|doanh)|tang truong/],
  ['homnay', /can xu ly|tinh hinh|co gi (moi|can|khong|ko|k|chua|gap)|^co gi$|hom nay co gi|tong hop|tong quan|viec gi (dang|can)/],
  ['quyst', /quy (sieu thi|st)\b|so du|khoan chi|thu quy/], ['quy', /giu tien|cam tien|tien mat|kiem quy|nop tien|tien (nv|nhan vien)|giu bao nhieu/],
  ['congno', /cong no|chua thu|con no(?! viec)|don no|no tien|no bill|nop bill/], ['don', /chua gan|don giao|don (hang )?chua|gan don/],
  ['event', /\bevent\b/], ['khach', /khach.*(cho|nhan|hoi|inbox|tra loi|rep|phan hoi)|(tra loi|rep|phan hoi) khach|tin nhan|inbox|hop thu/],
  ['bg', /bao gia/], ['cuoica', /cuoi ca|thu ngan|leader|ban giao ca|bao cao kho|\bkho\b/], ['kiemke', /kiem ke/], ['toroi', /to roi|roadshow|phat to\b/], ['vpp', /\bvpp\b|van phong pham/],
  ['camket', /cam ket/], ['chuyencan', /chuyen can/], ['tuongtac', /tuong tac|im lang|im re|nhan nhieu/],
  ['vipham', /vi pham|^(xem )?loi cua|bi (ghi )?loi|bi phat|so loi|(co|may|bao nhieu|bi) loi|loi (gi|nao|thang|tuan)|danh sach loi|ai loi/],
  ['viec', /bien ban|viec (da |duoc )?giao|viec (dang |con )?cho|giao viec/], ['danam', /(da|chua) nam( thong bao)?/],
  ['baocao', /\bshare\b|ve sinh|tiktok|truyen thong|viec hang ngay|tre viec|chua lam|bao cao hom nay/], ['duyet', /cho duyet|can duyet|duyet|xin off|khieu nai/],
  ['pg', /\bpg\b/], ['maycu', /may cu/], ['cong', /xac nhan cong/], ['cvql', /\bcvql\b/],
  ['lich', /ai (di )?lam|ai truc|lich|\bca (sang|toi|chieu|may|nao|[1-6])\b|\bnghi\b|\boff\b|di lam|lam ca/], ['cuoingay', /cuoi ngay/], ['ctnv', /thi dua|chi tiet (nv|nhan vien)|\bmon\b/],
  ['doso', /(thang nay|luy ke|ca thang|thang).*(ban|doanh|target|dat|sao|the nao|bao nhieu|roi)|(ban|doanh|target|dat|du kien).*(thang|luy ke)|^(thang nay|luy ke|target|du kien)/],
  ['realtime', /ban (duoc|bao nhieu|toi dau|sao|the nao)|doanh (thu|so)|realtime|\b(dt|ds)\b|bao nhieu tien|bao nhieu phan tram|xep hang/], ['hoiquy', /\bquy\b/], ['viec', /^viec/]
];
/** Chữ đi kèm "thi đua" / "môn" mà không phải tên môn: "thi đua chi tiết nv" = xem cả bảng */
const PHUMON = /\b(chi tiet|bang|ket qua|so lieu|danh sach|tong( hop| ket)?|tung( ban| nguoi| nv| mon)?|(cac|may|moi) (ban|nguoi|mon|nv)|ca (nhom|team|st)|ca nhan|nv|st|team|nhom|cua|nhat|nhieu|it|hien (tai|nay)|dang|di|em|anh|e|a|nao|gi|roi|ra sao|vay|nhe|nha|luy ke|day du|het)\b/g;
export const chuDe = s => (CHUDE.find(x => x[1].test(s)) || [''])[0];
// nói rõ "hôm nay" / realtime thì luôn là số Realtime, kể cả có chữ "dự kiến" (anh chốt 25/12); luỹ kế, tháng mới là số tháng
const NAY = s => /hom nay|realtime|bua nay/.test(s) && !/thang|luy ke/.test(s);
const ngayOf = (s, today) => /hom qua/.test(s) ? 'qua' : NAY(s) ? 'nay' : /thang|luy ke|du kien/.test(s) ? 'thang' : 'nay';

/** Lọc theo %: {op:'<'|'>'|'bot'|'top', so} */
function phanTram(s) {
  let m;
  if ((m = /\b(duoi|thap hon|chua (?:toi|duoc|dat)|nho hon|kem|khong (?:toi|dat))\s*(\d{1,3})\s*(%|phan tram)?(?!\s*(tr|trieu|h|gio|:|\/|\d|k\b))/.exec(s))) return { op: '<', so: +m[2] };
  if ((m = /\b(tren|hon|vuot|tu|dat)\s*(\d{2,3})\s*(%|phan tram)(?!\d)/.exec(s))) return { op: '>', so: +m[2] };
  if ((m = /(?:(\d{1,2})\s*)?(?:ban|nguoi|nv|nhan vien|dua)?\s*(?:ban\s+|co\s+|dang\s+|doanh (?:so|thu)\s+)*(thap|yeu|kem|it|cuoi) (?:nhat|bang)/.exec(s))) return { op: 'bot', so: +m[1] || (/\bai\b/.test(s) ? 1 : 3) };
  if ((m = /(?:(\d{1,2})\s*)?(?:ban|nguoi|nv|nhan vien|dua)?\s*(?:ban\s+|co\s+|dang\s+|doanh (?:so|thu)\s+)*(cao|gioi|tot|nhieu|dung) (?:nhat|dau)/.exec(s)) && !/loi|tien|tin/.test(s)) return { op: 'top', so: +m[1] || (/\bai\b/.test(s) ? 1 : 3) };
  if ((m = /\btop\s*(\d{1,2})/.exec(s))) return { op: 'top', so: +m[1] };
  if (/\b(ai|may ban|cac ban|nhung ban|ban nao|nguoi nao|nhung ai|bao nhieu ban|may nguoi)\b/.test(s)) {
    if (/chua (dat|du|ve dich|ve target)|khong dat|ko dat|k dat|\bhut\b|rot target|thieu (doanh|target|chi tieu)/.test(s)) return { op: '<', so: 100 };
    if (/(da |dang )?(dat|du|vuot|ve) (target|chi tieu|dich|muc tieu|doanh)|\bdat (chua|roi)$|ve dich/.test(s)) return { op: '>', so: 100 };
  }
  return null;
}

// "tạo giúp anh 1 thông báo. <nội dung>" = thẻ Đã nắm trong nhóm, giữ xuống dòng gốc. Nói rõ ca / tên người nhận thì là tin gửi như "gửi ca tối: …"
const TB_TAO = /^(?:(?:em|bot|nho em|giup anh|giup)\s+)*(?:(tao|soan|dang|lam|viet|len|ra|gui|phat|trien khai)\s+(?:(?:giup|cho|ho|dum|anh|chi|em|minh|1|mot|cai|the|tin|bai|mau|moi|len|nhom)\s+)*)?thong bao(?![a-z])/;
function taoTb(raw, o) {
  const t = String(raw || '').normalize('NFC').replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').trim(), m = TB_TAO.exec(fold(t)); if (!m) return null;
  let r = t.slice(m[0].length); if (!m[1] && !/^\s*(?:[:.\n]|moi\s*[:.\n])/.test(fold(r))) return null;   // không có chữ "tạo" thì phải có dấu : hoặc xuống dòng
  const bot = re => { const x = re.exec(fold(r)); if (x) r = r.slice(x[0].length); };
  bot(/^( (giup|cho|ho|dum) (anh|chi|em|minh)(?= *[:.,\n]| *$| (voi|nhe|nha|di)(?![a-z])))?( (moi|nay|sau|voi|nhe|nha|di|noi dung|len nhom|trong nhom|vao nhom))*(?![a-z])/);
  bot(/^[\s:.,\-–]*(cho|toi|den)? *(ca nhom|nhom|ca team|ca nha|ca shop|toan bo( nhan vien| sieu thi)?|toan sieu thi|moi nguoi|cac ban|may ban|anh em|nhan vien|tat ca( moi nguoi| nhan vien| cac ban)?|ca st|ca sieu thi)(?= *[:.,\n]) */);
  bot(/^[\s:.,\-–]+/); bot(/^(voi )?noi dung( la)?\s*[:.\n]\s*/); r = r.trim();
  if (/^(chua|gi|nao|roi|khong|ko|duoc khong|duoc ko)?[\s?.!]*$/.test(fold(r))) return m[1] && !r ? { k: 'hoilai', t: 'Anh ghi luôn nội dung sau chữ thông báo. Ví dụ: "tạo thông báo: 21h họp nhanh ở quầy, hạn 20h".' } : null;
  if (/^(cho|toi|den) |^(ca (toi|chieu|sang|[1-6])|trong ca|dang trong ca)(?![a-z])/.test(fold(r)) || (o.tagged || []).length) { const g = hieu('gửi ' + r, o); if (g && (g.k === 'gui' || g.k === 'hoilai')) return g; }
  return { k: 'lenh', key: 'trienkhai', args: r };
}
export function hieu(raw, o) {
  o = o || {}; const staff = o.staff || [], tagged = o.tagged || [], ctx = o.ctx || null, now = o.now, coGt = !!o.gt;
  let t = String(raw || '').normalize('NFC').replace(/\s+/g, ' ').trim(), f = fold(t);
  const tb = taoTb(raw, o); if (tb) return tb;
  const cat = re => { const m = re.exec(f); if (m && m[0].length < f.length) { t = m.index ? t.slice(0, m.index) : t.slice(m[0].length); f = fold(t); } };
  t = t.replace(/[\s?!.,…]+$/, ''); f = fold(t); cat(DEM); { const u = /\sNhi$/.test(t) || /\snhi$/.test(t) && /[\u0300-\u036f]|đ/i.test(t.normalize('NFD')) ? staff.indexOf('Nhi') >= 0 : false; if (u) { t += '\u0003'; f = fold(t); } cat(DUOI); t = t.replace('\u0003', ''); f = fold(t); } t = t.trim();   // bạn Nhi ở cuối câu không phải chữ "nhỉ"
  const bai = baiShare(raw); if (bai) return bai;
  const goc = t, s0 = norm(t).replace(/[,;!?]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!s0) return null;
  const N = timTen(t, tagged, staff), co = N.ten.length > 0, doi1 = new RegExp(GTW).test(s0);
  const nhom = () => { const m = /\b(ca toi|ca chieu|ca sang|ca [1-6]|tat ca|ca (?:st|sieu thi|nhom|team)|moi nguoi|(?:dang )?trong ca)\b/.exec(s0); if (!m) return ''; const x = m[1]; return x === 'ca toi' || x === 'ca chieu' ? 'toi' : x === 'ca sang' ? 'sang' : /ca [1-6]/.test(x) ? 'ca' + x.slice(3) : /trong ca/.test(x) ? 'now' : 'all'; };

  /* ---------- hướng dẫn cách làm (gửi hình từng bước) ---------- */
  const hd = hieuHd(s0, N, nhom()); if (hd) return hd; if (ctx && ctx.k === 'hd' && s0.split(' ').length < 6) { const b = hieuHd('huong dan ' + s0, { ten: N.ten, con: N.con }, ''); if (b && b.bai) return Object.assign(b, { ten: N.ten.length ? N.ten : ctx.ng || [] }); }

  /* ---------- thông báo theo số, môn theo số, tài khoản ---------- */
  let tm;
  if ((tm = /^(?:xoa|huy|go|bo|thu hoi)(?: cai| the)? thong bao(?: so)?\s*#?(\d{1,3})?$/.exec(s0))) return { k: 'lenh', key: 'xoatb', args: tm[1] || '' };
  if ((tm = /^(?:xem |coi |chi tiet )*thong bao (?:so )?#?(\d{1,3})(?:\s+((?:ai|chua|da|bao nhieu|may|toi dau|sao|the nao|hom|ngay)\b.*|\d{1,2}\/\d{1,2}.*))?$/.exec(s0))) { const d = now ? findDay(tm[2] || '', now.date) : null; return { k: 'lenh', key: 'xemtb', n: +tm[1], args: d ? d.date.slice(8) + '/' + d.date.slice(5, 7) : '' }; }
  if ((tm = /^thi dua mon so (\d{1,2})$/.exec(s0))) return { k: 'xem', cd: 'ctnv', a: tm[1] }; if (/^(xem )?(danh sach|menu|chon|cac) mon( thi dua)?$/.test(s0)) return { k: 'xem', cd: 'ctnv', a: 'menu' };
  if ((tm = /^(?:xem )?(?:so vi pham|so loi)(?: day du)?(.*)$/.exec(s0)) && !co) return { k: 'lenh', key: 'sovp', args: tm[1].trim().replace(/ nay$/, '') }; if (/^bang viec hang ngay$/.test(s0)) return { k: 'lenh', key: 'bangviec', args: '' };
  if (/^(anh|toi|minh|em) la ai$|^tai khoan( line)?( cua)?( anh| toi| minh)?$/.test(s0)) return { k: 'lenh', key: 'toi', args: '' };

  /* ---------- gỡ việc vừa rồi ---------- */
  if (/^(huy|hoan tac|go|thu hoi|rut lai)( bo| lai| lenh| viec| cai| tin)*( vua (roi|nay|xong))?$/.test(s0)) return { k: 'huy' };

  /* ---------- nối tiếp chuyện giải trình ---------- */
  const veKhach = /khach|\bvung\b/.test(s0) && !/giai trinh/.test(s0);
  if (doi1 && !veKhach) {
    if (/\b(ai|ban nao|nhung ai|may ban|con ai|nguoi nao)\b.*\b(chua|khong|ko)\b.*\b(giai trinh|phan hoi|tra loi|giai thich|bao lai|rep)/.test(s0) && !/\bchua (dat|ban|du|toi|co so)\b/.test(s0)) return /ghi (nhan )?loi|phat/.test(s0) ? { k: 'gt', act: 'ghi' } : { k: 'gt', act: 'chua', nhac: /nhac/.test(s0) ? 1 : 0 };
    if (/\b(ai|ban nao|nhung ai)\b.*\btre\b/.test(s0) && /giai trinh/.test(s0)) return { k: 'gt', act: 'tre' };
    if (/\b(ai|ban nao|nhung ai|may ban)\b.*\b(giai trinh|phan hoi|tra loi|giai thich)( anh| lai)?( roi| xong| sao| gi| the nao)*$/.test(s0) && /\b(roi|xong|gi|sao|the nao|da)\b/.test(s0)) return { k: 'gt', act: 'roi' };
    if (co && /(giai trinh|phan hoi|tra loi|giai thich)( anh| lai| cho anh)?( la)? (sao|gi|the nao|chua|nhu nao|ra sao)( roi)?$/.test(s0)) return { k: 'gt', act: 'ai', ten: N.ten };
    if (/^(xem|danh sach|cac|tinh hinh) .*giai trinh/.test(s0) || /^giai trinh( hom nay| sao roi| toi dau)?$/.test(s0) && coGt) return { k: 'gt', act: 'tong' };
    if (/^(dong|xong|ket thuc|dung|thoi)\b/.test(s0)) return { k: 'gt', act: 'dong' };
    if (/^nhac\b/.test(s0) && !co) return { k: 'gt', act: 'chua', nhac: 1 };
  }
  if (coGt) {
    if (/^(xong( roi| het)?|dong( lai| yeu cau)?|ket thuc|du roi|thoi du roi)$/.test(s0)) return { k: 'gt', act: 'dong' };
    if (/^((con )?ai (con )?(chua|thieu)|con ai|thieu ai)( nua| khong| ko)?$/.test(s0)) return { k: 'gt', act: 'chua' };
    if (/^ai (da |tra loi |xong )?(roi|xong)$/.test(s0)) return { k: 'gt', act: 'roi' };
    if (/^(ai chua|chua ai)\b.*ghi (nhan )?loi/.test(s0)) return { k: 'gt', act: 'ghi' };
    if (co && /^(bo qua|mien|khoi|tha|bo)\b/.test(s0) && !/loi/.test(s0)) return { k: 'gt', act: 'bo', ten: N.ten };
  }

  /* ---------- ra lệnh ---------- */
  let m;
  const D = () => catDoi(t, now, true), sau = re => { const x = re.exec(fold(t)); return x ? t.slice(x[0].length).trim() : null; };
  const lenh = (key, args) => { const d = catDoi(args, now, true); return { k: 'lenh', key, args: d.rest, doi: d.doi, due: d.due }; };
  if ((m = sau(/^(xoa|huy|go|bo)\s+(ghi nhan\s+)?(loi|vi pham|bien ban)(\s+(cua|cho|so))?\s*/)) !== null) return { k: 'lenh', key: 'xoaloi', args: m.replace(/[\s,]+(?:vừa|mới|lúc|hồi)\s+(?:ghi|nãy|rồi)(?:\s+(?:nãy|xong))?[\s.]*$/iu, '') };
  if ((m = sau(/^(ghi nhan|ghi|phat|bat)\s+(xlkl|xu ly ky luat)(\s+cho)?\s*/)) !== null) return lenh('xlkl', m);
  // "tag giúp anh ca chiều dọn rạp" · "gọi Vũ, Linh ra quầy": tag tên trong nhóm kèm lời nhắn
  if (!doi1 && (m = sau(/^(tag|goi|keu)(\s+(ten|giup|ho|dum|anh|chi|em|cho|cac ban|may ban|may dua|nhung ban|tat ca(?= ca )|nhan vien|nguoi))*\s+/)) !== null) {
    const g = /^(ca toi|ca chieu|ca sang|ca [1-6]|tat ca( moi nguoi| nhan vien)?|ca (st|sieu thi|nhom|team|nha)|moi nguoi|(dang )?trong ca|pg)(?![a-z])( (hom nay|nay))?\s*[:,\-–]?\s*/.exec(fold(m)), nd = x => x.replace(/^[\s:,\-–]+/, '').replace(/^(là|nói|nhắc|bảo|rằng|để|vào|lại)(\s+là)?\s+/i, '').trim();
    if (g) { const x = g[1], to = x === 'ca toi' || x === 'ca chieu' ? 'toi' : x === 'ca sang' ? 'sang' : /^ca [1-6]$/.test(x) ? 'ca' + x.slice(3) : /trong ca/.test(x) ? 'now' : x === 'pg' ? 'pg' : 'all'; return { k: 'tag', to, nd: nd(m.slice(g[0].length)) }; }
    if (tagged.length) return { k: 'tag', to: N.ten, nd: nd(m) };
    const p = co ? tenDau(m, staff) : null; if (p) return { k: 'tag', to: p.ten, nd: nd(p.con) };
  }
  if ((m = sau(/^(ghi nhan nhac nho|ghi nhac nho|nhac nho)(\s+cho)?\s*/)) !== null && (co || !m)) return lenh('nhac', m);
  if ((m = sau(/^(ghi nhan|ghi|phat|bat)\s+(loi|vi pham|bien ban)(\s+cho)?\s*:?\s*/)) !== null && !/^(gi|nao)\b/.test(norm(m))) return lenh('loi', m);
  if (co && (m = sau(/^(ghi nhan|ghi|phat)(\s+cho)?(?:\s*:\s*|\s+)/)) !== null) return lenh(/\b(tre|muon)\b/.test(s0) ? 'tre' : 'loi', m.replace(/\s+lỗi\s+/i, ' '));
  if (co && (m = /[\s,]+(ghi (nhan )?loi|phat)( di| luon)*$/.exec(fold(t)))) return lenh('loi', t.slice(0, m.index).trim());
  const LL = co ? loiTen(t, N, tagged, staff) : null;
  if (LL) { const r = lenh('loi', LL.args); if (LL.dem != null) r.dem = LL.dem; return r; }
  if (co && !doi1) { const d = demLan(s0, N); if (d) return d; }
  if (/\bgan\b/.test(s0) && /\d{4,}/.test(s0) && !/chua gan/.test(s0)) return { k: 'gan', ma: s0.match(/\d{4,}/g), ten: N.ten, err: N.err };
  if (!co && /^giao viec\b.*\b(chua|sao|sao roi)$/.test(s0)) return { k: 'xem', cd: 'viec', a: '' };
  if (!co && !N.err && /^giao việc\s/i.test(t) && (m = sau(/^giao viec(\s+cho)?\s+/)) && m.trim().length > 1 && !/^(đơn|hàng|điện)/i.test(m) && !/\b(chua|sao|gi|khong|ko)$|^(hom|tuan|thang|dang|con)\b/.test(norm(m))) return { k: 'hoilai', t: 'Giao cho bạn nào?', r: { viec: 'giao', ten: [], nd: m.trim() } };
  if ((m = sau(/^(giao viec|giao|phan cong)(\s+cho)?\s+/)) !== null && !/^(đơn|hàng|điện|(hang|don|dien)(?![a-z]))/i.test(m) && (co || N.err || /^giao viec/.test(s0))) return { k: 'lenh', key: 'giao', args: m };
  if (/^trien khai\b/.test(s0)) { const r = String(raw).normalize('NFC').replace(/\r/g, ''), i = /trien khai\s*:?\s*/.exec(fold(r)); return { k: 'lenh', key: 'trienkhai', args: (i ? r.slice(i.index + i[0].length) : '').trim() }; }
  if ((m = sau(/^(gui( tin| thong bao)?|thong bao|nhan tin|nhan(?=\s+(cho|voi|ca|tat))|dan)(\s+(cho|toi|den))?\s+/)) !== null) {
    const g = /^(ca toi|ca chieu|ca sang|ca [1-6]|tat ca( moi nguoi| nhan vien)?|ca (st|sieu thi|nhom|team)|moi nguoi|(moi nguoi |cac ban )?(dang )?trong ca|nv(?=\s*:)|pg(?=\s*:))\s*[:,\-–]?\s*/.exec(fold(m));
    if (g) { const x = g[1], to = x === 'ca toi' || x === 'ca chieu' ? 'toi' : x === 'ca sang' ? 'sang' : /^ca [1-6]$/.test(x) ? 'ca' + x.slice(3) : /trong ca/.test(x) ? 'now' : x === 'nv' || x === 'pg' ? x : 'all'; return { k: 'gui', to, nd: m.slice(g[0].length).trim() }; }
    if (tagged.length) return { k: 'gui', to: N.ten, nd: m.replace(/^[\s:,\-–]+/, '') };
    // có dấu hai chấm: người nhận CHỈ nằm trước dấu đó ("gửi An, Chi: mai đi sớm"), còn chữ lạ thì hỏi lại, không gửi nhầm người
    const h = /^([^:\n]{1,80}):\s*([\s\S]*)$/.exec(m); if (h) { const Q = timTen(h[1], [], staff), du = norm(Q.con).replace(/\b(va|cho|ban|cac|em|nhe|giup)\b|[,.&+]/g, ' ').trim(); if (Q.err) return { k: 'hoilai', t: Q.err }; if (Q.ten.length) return du ? { k: 'hoilai', t: 'Chưa rõ "' + du + '" là ai nên chưa gửi. Gõ lại tên hoặc tag thẳng các bạn.' } : { k: 'gui', to: Q.ten, nd: h[2].trim() }; }
    const p = co ? tenDau(m, staff) : null; if (p) return { k: 'gui', to: p.ten, nd: p.con };
  }
  if ((m = /^(khong duyet|ko duyet|tu choi|duyet|dong y|chap nhan)\b\s*/.exec(s0)) && !/\b(gi|ai|may|bao nhieu)\b/.test(s0)) {
    const ly = /[:]\s*(.+)$/.exec(t) || /\b(?:vì|lý do)\s+(.+)$/i.exec(t);
    return { k: 'duyet', ok: !/khong|ko|tu choi/.test(m[1]), loai: /khieu nai|\bkn\b/.test(s0) ? 'kn' : /\boff\b|nghi/.test(s0) ? 'off' : '', ten: N.ten, so: +(/#?\b(\d{1,6})\b/.exec(s0.replace(/\d+\/\d+/g, '')) || [])[1] || 0, het: /\b(het|tat ca)\b/.test(s0), ly: ly ? ly[1].trim() : '' };
  }
  if (/^(quet|chay)\b|\b(quet|chay) lai\b/.test(s0)) return { k: 'lenh', key: 'chay', args: /tien|quy/.test(s0) ? 'quỹ' : /don|giao/.test(s0) ? 'đơn' : /may cu/.test(s0) ? 'máy cũ' : /cong\b/.test(s0) ? 'công' : '' };
  if (/^nhac( nho| viec| giup)?$/.test(s0) && !co) return { k: 'hoilai', t: 'Nhắc ai, việc gì? Ví dụ: "nhắc nộp tiền", "nhắc công nợ", "nhắc Vũ mang thẻ tên".' };
  if ((m = sau(/^nhac(\s+(lai|nho|cho|may ban|cac ban|nhung ban|moi nguoi|ai))*\s+/)) !== null) return { k: 'nhac', cd: chuDe(norm(m)) || chuDe(s0), ten: N.ten, nd: tagged.length ? m : co ? (tenDau(m, staff) || {}).con || N.con.replace(/^nhắc\s*/i, '') : m };

  /* ---------- đóng việc giúp ---------- */
  const xg = dongViec(s0, N, coGt); if (xg) return xg; if (co && /\b(xong|lam|nop)( viec| bien ban| xong)* chua( vay| nhi)?$/.test(s0) && !/kiem ke|cuoi ca|ve sinh|share|tiktok/.test(s0)) return { k: 'xem', cd: 'viec', a: '' };

  /* ---------- sơ đồ vệ sinh, ai giữ khu nào (khác "vệ sinh hôm nay ai chưa làm") ---------- */
  const ks = khuVeSinh(s0, co, goc); if (ks) return Object.assign(ks, co && ks.cd === 'khuvs' ? { ten: N.ten } : {});

  /* ---------- ảnh báo cáo, bảng trễ tháng ---------- */
  if (/(^|\s)(ảnh|hình)(\s|$)/i.test(goc) && !/tinh hinh/.test(s0)) {
    if (/ve sinh/.test(s0)) return { k: 'lenh', key: 'anhvs', args: '' };
    const rep = /realtime/.test(s0) ? 'rt' : /cuoi ngay/.test(s0) ? 'cn' : /thi dua|chi tiet/.test(s0) ? 'ct' : /luy ke|doanh (so|thu)|thang/.test(s0) ? 'st' : ''; if (rep) return { k: 'lenh', key: 'anh', rep, args: rep === 'st' && co ? N.ten[0] : '' };
  }
  if (!co && /(tre|muon) (viec )?(nhieu )?.*thang|xep hang tre|thang.*\btre\b/.test(s0) && !/thi dua|khach|don\b|to roi/.test(s0)) return { k: 'lenh', key: 'trethang', args: '' };

  /* ---------- đòi giải trình ---------- */
  let doi = false, due = '', s = s0;
  const mem = DAU.exec(s0);
  if (mem && !new RegExp('giai trinh|vi sao|tai sao|ly do').test(s0)) { s = s0.slice(mem[0].length); t = t.slice(mem[0].length > t.length ? 0 : mem[0].length); }
  else if (!veKhach) { const d = catDoi(goc, now); if (d.doi) { doi = true; due = d.due; t = d.rest; s = norm(t).replace(/[,;!?]+/g, ' ').replace(/\s+/g, ' ').trim(); } }
  const ng = ngayOf(s, now && now.date), fd = now ? findDay(t, now.date) : null, P = /bao gia|so nhac|nhac viec|dinh ky|ke hoach|gop y/.test(s) ? null : phanTram(s), kq = r => Object.assign(r, doi ? { doi: 1, due, nd: r.nd || t } : {});
  // câu phân tích: ngành hàng, còn thiếu, dự kiến tối nay, môn cần đẩy, so 2 ngày / 2 bạn, nhiều ngày
  const pt = doi && co ? null : hieuSo(s, N, P, now); if (pt && (!doi || pt.cd === 'conthieu' || pt.cd === 'nhieungay')) return kq(pt);
  // thi đua 1 môn: "thi đua máy lạnh ai còn 0%"
const sm = s.replace(/\b(sieu thi|nhan vien)\b/g, 'nv');
  if ((m = /(?:thi dua|\bmon)\s+(.+?)(?=\s*[.:](?:\s|$)|\s+(?:yeu cau|nhac|bao|goi|ai|ban nao|nhung ai|con|duoi|tren|chua|hom|thang|thi)\b|$)/.exec(sm)) && (m[1] = m[1].replace(PHUMON, ' ').replace(/\s+/g, ' ').trim()) && !/^(ai|con|duoi|tren|chua|hom|thang|nhan vien|nv|sao|the nao|cua|toi dau|dat)\b/.test(m[1]) && !co) { const z = /(\d{1,3})\s*%/.exec(s); return kq({ k: 'mon', mon: m[1], op: /tren|hon|dat\b/.test(s) && !/chua|duoi/.test(s) ? '>' : '<', so: z ? (+z[1] || 1) : /chua ban|bang 0|con 0/.test(s) ? 1 : 100 }); }
  const dkN = P && !co && /\bdu kien\b/.test(s) && !/\b(thang|luy ke|hom qua)\b/.test(s) && !fd && /\bca (sang|chieu|toi)\b/.exec(s);   // "ca sáng ai dự kiến dưới 100%" = dự kiến hết ngày của các bạn ca sáng
  if (dkN || P && !co && NAY(s) && /\bdu kien\b/.test(s)) return kq(Object.assign({ k: 'loc', d: 'nay', dk: 1, op: P.op, so: P.so }, /\bca sang\b/.test(s) ? { ca: 'sang' } : /\bca (chieu|toi)\b/.test(s) ? { ca: 'toi' } : {}));
  if (P && !co) return kq({ k: 'loc', d: fd && ng === 'nay' && fd.date !== now.date ? fd.date : ng, op: P.op, so: P.so });
  let cd = chuDe(s); if (cd === 'doso' && NAY(s)) cd = 'realtime';
  if (co) {
    if (doi) return { k: 'doi', ten: N.ten, due, nd: cauDoi(goc, tagged, staff), so: /thap|yeu|kem|it|doanh|ban|target|%|so\b/.test(s0) };
    if (cd === 'lich') return { k: 'xem', cd: 'lich', a: N.ten[0] + (/sau/.test(s) ? ' tuần sau' : ''), ten: N.ten };
    if (cd === 'vipham') return { k: 'xem', cd, a: N.ten[0] + (/tuan/.test(s) ? ' tuan' : ''), ten: N.ten };
    if (['quy', 'congno', 'khach', 'kiemke', 'camket', 'chuyencan', 'don', 'snv', 'bg', 'dk'].indexOf(cd) >= 0) return { k: 'xem', cd, ten: N.ten };
    if (!cd || ['realtime', 'doso', 'homnay', 'ctnv', 'viec', 'baocao', 'cuoingay'].indexOf(cd) >= 0) { const c = norm(N.con).replace(/[?!.,]/g, ''); if (cd || !c || /the nao|sao|ho so|hom nay|thang|ban|bao nhieu|roi|dau|con|xem|cua|thong tin/.test(c)) return { k: 'nv', ten: N.ten, day: /ho so/.test(s) ? 1 : 0 }; }
  } else if (N.err && !cd) return { k: 'hoilai', t: N.err };
  if (doi) {
    if (cd && cd !== 'hoiquy' && cd !== 'lich') return kq({ k: 'xem', cd, a: '' });
    const g = nhom(); if (g) return { k: 'doi', nhom: g, due, nd: goc };
    if (coGt && due && !s.replace(/\b(truoc|han|luc|den|phai|yeu cau|xong)\b/g, '').trim()) return { k: 'gt', act: 'han', due };
    if (ctx && ctx.ng && ctx.ng.length) return { k: 'doi', ten: ctx.ng, due, nd: ctx.nd || goc };
    if (coGt && due) return { k: 'gt', act: 'han', due };
    return { k: 'hoilai', t: 'Cần bạn nào trả lời? Ví dụ: "ai dưới 80% phản hồi cho anh" hoặc "Vũ giải trình giúp anh".' };
  }
  if (coGt && /^(han|truoc|den|doi han|gia han|cho toi|toi)\b.*\d/.test(s0)) { const d = parseDue(/^(han|truoc|den)/.test(s0) ? t : 'trước ' + s0.replace(/^\D+/, ''), now, '22:00'); if (d) return { k: 'gt', act: 'han', due: d.due }; }

  /* ---------- hỏi tiếp câu trước ---------- */
  if (ctx && (m = /^(?:the\s+)?con\s+(.+)$|^(hom qua|thang nay|hom nay|mai|ngay mai)(?: thi sao| sao)?$/.exec(s))) {
    const x = (m[1] || m[2]).replace(/\s*(thi sao|sao|the nao)$/, ''), g = ngayOf(x);
    if (ctx.k === 'loc' && (!chuDe(x) || /^(thang nay|hom nay|luy ke)$/.test(x))) return { k: 'loc', d: fd && g === 'nay' ? fd.date : g, op: ctx.op, so: ctx.so };
    if (ctx.cd === 'nganh' && !hieuSo(x, { ten: [] }, null, now)) return { k: 'xem', cd: 'nganh', a: '', d: g === 'thang' ? 'thang' : g === 'qua' ? addDays_(now.date, -1) : fd && fd.date < now.date ? fd.date : now.date };
    if (ctx.cd === 'conthieu' && /^(thang nay|hom nay)$/.test(x)) return { k: 'xem', cd: 'conthieu', a: '', ky: g === 'thang' ? 'thang' : 'nay' };
    if (ctx.cd === 'lich') return { k: 'xem', cd: 'lich', a: x };
    if (/^hom qua$/.test(x) && (ctx.cd === 'realtime' || ctx.cd === 'cuoingay')) return { k: 'loc', d: 'qua', op: 'het', so: 0 };
    if (/^thang/.test(x) && ctx.cd === 'realtime') return { k: 'xem', cd: 'doso', a: '' };
    if (['vipham', 'tuongtac'].indexOf(ctx.cd) >= 0) return { k: 'xem', cd: ctx.cd, a: x };
  }

  /* ---------- việc phải mở app ---------- */
  if (/\b(in|lam|tao|soan)\b.*\bpopup\b|^popup\b|\bin (tem|bang)? ?gia\b/.test(s)) return { k: 'mo', m: 'popup' }; if (/^(xep|chia) (ca|lich)\b/.test(s)) return { k: 'mo', m: 'xepca' };
  if (/^(lap|lam|tao|soan|viet|len) .*bao gia|^bao gia (cho )?khach/.test(s)) return { k: 'mo', m: 'bg' }; if (/^(tao|chia|len|mo) .*kiem ke/.test(s)) return { k: 'mo', m: 'kiemke' };

  /* ---------- xem số ---------- */
  if (cd === 'danam') return { k: 'xem', cd, a: /thang/.test(s) ? (/thang \d+/.exec(s) || ['thang'])[0] : fd ? fd.date.slice(8) + '/' + fd.date.slice(5, 7) : '' };
  if (cd === 'phancong') return { k: 'xem', cd, a: /tuan sau/.test(s) ? 'sau' : fd && !/tuan/.test(s) ? fd.date : '' };
  if (cd === 'tuan') return { k: 'xem', cd, a: /^tuan truoc|cua tuan truoc/.test(s) ? 'truoc' : '' };
  if (cd === 'hoiquy') return { k: 'chuoi', ds: [{ k: 'xem', cd: 'quyst', a: '' }, { k: 'xem', cd: 'quy', a: '' }], chac: 1 };   // nói trống "quỹ còn bao nhiêu": gửi cả 2 thẻ, không hỏi lại
  if (cd === 'lich') return { k: 'xem', cd, a: /tuan sau/.test(s) ? 'tuan sau' : /tuan truoc/.test(s) ? 'tuan truoc' : /tuan/.test(s) ? 'tuan' : fd ? fd.date.slice(8) + '/' + fd.date.slice(5, 7) : '' };
  if (cd === 'vipham' || cd === 'tuongtac') return { k: 'xem', cd, a: /tuan truoc/.test(s) ? 'tuan truoc' : /tuan/.test(s) ? 'tuan' : (m = /thang \d+/.exec(s)) ? m[0] : /thang truoc/.test(s) ? 'thang truoc' : /hom qua/.test(s) ? 'homqua' : /hom nay/.test(s) ? 'homnay' : cd === 'tuongtac' && /\bthang\b/.test(s) ? 'thang' : '' };
  if ((cd === 'realtime' || cd === 'cuoingay') && (ng === 'qua' || fd && fd.date < now.date)) return { k: 'loc', d: ng === 'qua' ? 'qua' : fd.date, op: 'het', so: 0 };
  if (cd) return { k: 'xem', cd, a: '', chu: /bao nhieu|duoc nhieu|toi dau|may phan tram/.test(s) && !/\bai\b|\bban nao\b/.test(s) ? 1 : 0 };
  if (/^(help|lenh|huong dan|tro giup|lam duoc gi|biet lam gi|bot lam duoc gi)$/.test(s)) return { k: 'lenh', key: 'help', args: '' };
  return null;
}
/** "Vinh xong rồi" · "việc 12 xong" · "đóng việc của Linh" · "Vũ nộp biên bản rồi" = quản lý đóng việc giúp; câu hỏi ("Vinh xong chưa") thì không */
function dongViec(s, N, coGt) {
  if (/\b(chua|may|ai|khong|ko|gi|nao|bao nhieu|giai trinh|khach|don|thi dua|kiem ke)\b/.test(s)) return null;
  const bb = /bien ban/.test(s) ? 1 : 0, ra = (args, tg) => Object.assign({ k: 'lenh', key: 'xong', args, bb }, tg ? { tg } : {}), so = /(?:viec|bien ban|^xong|^dong)(?: so)? #?(\d{1,6})\b/.exec(s), xong = /\b(xong|hoan thanh|hoan tat|lam roi|nop (bien ban )?roi|da nop|da lam)\b/.test(s), dong = /^(dong|ket thuc)( giup)? (viec|bien ban)\b/.test(s);
  if (!xong && !dong || s.split(' ').length > 10) return null;
  if (so) return ra(so[1]); if (N.ten.length === 1) return ra('', N.ten);
  return !coGt && !N.ten.length && /^((anh|em|toi|minh|viec|lam|da|roi) )*(xong|hoan thanh)( (viec|roi|het|em|nhe))*$/.test(s) ? ra('') : null;
}
/** Bài cần share: "thêm bài share ca sáng <link> tên bài" · "gỡ bài share sáng 2" · "bài share hôm nay". Giữ xuống dòng để dán nhiều link 1 lần */
function baiShare(raw) {
  const r = String(raw || '').normalize('NFC').replace(/\r/g, '').trim(), f = fold(r), u = f.search(/https?:\/\//), dau = u < 0 ? f : f.slice(0, u), d = /^(?:(?:bot|em|oi|giup|anh)[\s,]+)*/.exec(dau)[0].length, c = dau.slice(d); if (!/\b(share|bai|link)\b/.test(c)) return null;
  const ca = /\bsang\b/.test(c) ? 'sang' : /\b(chieu|toi)\b/.test(c) ? 'chieu' : '';
  if (/^(xoa|go|bo)\s+((cai|link|bai)\s+)+/.test(c) || /^(xoa|go|bo)\s+share\b/.test(c)) { const n = /\b(\d{1,2})\b/.exec(c); return { k: 'lenh', key: 'fbxoa', args: u >= 0 ? r.slice(u) : ca && n ? ca + ' ' + n[1] : '' }; }
  if (u >= 0) { if (!/^(them|dang|cap nhat|nhap|bai|share|link)\b/.test(c) || !/\b(share|bai)\b/.test(c)) return null; const m = /^(?:(?:them|dang|cap nhat|nhap|share|cac|bai|link|can|fb|facebook|fanpage|cho|ca|sang|chieu|toi|hom nay|nay|moi|nhe)(?![a-z])[\s:,\-–]*)+/.exec(c); return { k: 'lenh', key: 'fbthem', ca, args: r.slice(d + m[0].length) }; }
  if (/^them\s.*\b(bai|link)\b/.test(c) && /share/.test(c)) return { k: 'lenh', key: 'fbthem', ca, args: '' };
  return /\b(bai|link)\b.*\bshare\b/.test(c) && !/\b(ai|chua|roi|tre|nhac|giao|gui|thong bao|loi|phat)\b/.test(c) && c.split(/\s+/).length <= 9 ? { k: 'lenh', key: 'fbxem', args: '' } : null;
}
/** Câu của nhân viên (tag bot, nhắn riêng hoặc Trả lời tin bot): chỉ việc của chính mình → {k: 'xong'|'bb'|'viec'|'toi', so} hoặc null */
export function hieuNv(raw) {
  const s = norm(raw).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), W = s.split(' ').length, hoi = /\b(chua|gi|nao|may|bao nhieu|khong|ko|vi|tai|do|nen)\b/.test(s), so = (/(?:viec|bien ban|xong|so) (\d{1,6})\b/.exec(s) || [])[1] || '';
  if (/^((bot|cho) )*(em|toi|minh) la ai\b|tai khoan( line)?( cua)? (em|toi|minh)/.test(s)) return { k: 'toi' };
  if (W <= 12 && !hoi) { if (/bien ban/.test(s)) return { k: 'bb', so }; if (/\b(xong|hoan thanh|hoan tat|lam roi|da lam|da nop)\b/.test(s)) return { k: 'xong', so }; }
  return W <= 10 && /\bviec\b/.test(s) && !/\b(vi|tai|do|nen)\b/.test(s) ? { k: 'viec' } : null;
}
/** "Vũ trễ mấy lần rồi" → đếm trong sổ vi phạm theo chữ {tu}, '' = mọi lỗi */
const demLan = (s, N) => {
  if (!/\b(may|bao nhieu) lan\b/.test(s) || /\b(share|to roi|khach|don)\b/.test(s)) return null;
  const c = norm(N.con).replace(/[^a-z0-9 ]/g, ' ').replace(/\b(thang|tuan) (nay|truoc|\d+)|hom (nay|qua)|(may|bao nhieu) lan|(tinh )?(toi|den) (nay|gio)\b/g, ' ').replace(/\b(roi|bi|da|co|vay|e|em|anh|a|ban|loi|vi pham|trong|ghi|nhan|nhe|nha|nhi|cua|xem|cho|la|tong|het|qua|thi)\b/g, ' ').replace(/\s+/g, ' ').trim().replace(/(^|\s)the$/, '');
  return { k: 'dem', ten: N.ten, tu: c, ky: /tuan truoc/.test(s) ? 'tuan truoc' : /tuan/.test(s) ? 'tuan' : /thang truoc/.test(s) ? 'thang truoc' : (/thang \d+/.exec(s) || ['thang'])[0] };
};
/** "Vũ lỗi đi trễ" · "lỗi Vũ quên lau quầy" · "Vũ, Linh bị lỗi không chào khách" = ghi lỗi. Câu hỏi ("Vũ có lỗi gì") thì không.
 *  Câu sau dấu chấm hỏi số lần thì trả kèm {dem} */
function loiTen(t, N, tagged, staff) {
  let r = t, m = /^(loi|ghi)\s+(?!cua\b)/.exec(fold(r)); const dau = !!m; if (m) r = r.slice(m[0].length).trim();
  const p = tagged.length ? { ten: tagged, con: N.con || r } : tenDau(r, staff); if (!p) return null; r = p.con.trim();
  if (!dau || tagged.length) { m = /^(hom nay\s+|nay\s+|vua\s+|lai\s+)*(bi\s+|mac\s+|pham\s+)?loi\s*:?\s+/.exec(fold(r)); if (!m && !dau) return null; if (m) r = r.slice(m[0].length); }
  let dem = null; const k = /[.;\n]\s+/.exec(r); if (k) { const sau = r.slice(k.index + k[0].length); if (/\b(may|bao nhieu) lan\b/.test(norm(sau))) { const N2 = timTen(sau, tagged, staff); if (N2.ten.some(n => p.ten.indexOf(n) < 0)) return null; dem = (demLan(norm(sau), N2) || {}).tu; r = r.slice(0, k.index); } }
  r = r.trim().replace(/\s+(e|em|nhé|nha|ạ|a|giúp anh|cho anh)$/i, '');
  const c = norm(r).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!c || /^(gi|nao|khong|ko|k|chua|sao|may|bao nhieu|roi|thang|tuan|hom (nay|qua)|vay|the nao|nhieu|it|cu|nay|do)$/.test(c) || /^(gi|nao|may|bao nhieu|thang|tuan|nhieu (qua|nhat|khong)|the nao|trong (thang|tuan))\b/.test(c) || /\b(gi|nao|khong|ko|chua|may lan|bao nhieu( lan)?|may loi|the nao|ra sao|phai k)$/.test(c)) return null;
  return { args: (tagged.length ? '' : p.ten.join(', ') + ' ') + r.trim(), dem };
}
/** "Vũ vi phạm đồng phục, Linh bỏ quầy" → mỗi bạn 1 lỗi riêng. Chỉ tách khi vế sau mở đầu bằng tên và có nội dung; vế kể người chứng kiến, người báo thì để nguyên */
function tachLoi(r, staff) {
  const P = r.split(/(?:[,;.]\s+|\s*\n\s*|\s+(?:và|còn)\s+)/u).map(x => x.trim().replace(/^(?:và|còn|[-+•]|\d+[.)])\s+/u, '')).filter(Boolean), V = []; let cho = [], hoa = null;
  for (const p of P) {
    const g = p.replace(/^(?:ghi nhận|ghi lỗi|ghi|lập biên bản|yêu cầu)\s+/iu, ''), T = tenDau(g, staff), vp = /\b(vi pham|bien ban|loi)\b/.test(fold(g));
    if (T && hoa === null) hoa = /^\p{Lu}/u.test(g);
    const moi = T && (vp || !hoa || /^\p{Lu}/u.test(g)) && !/^(chung kien|thay|bao|noi|nhac|gop y|phat hien|xac nhan|lam chung|bi anh huong)\b/.test(norm(T.con));
    if (moi && !norm(T.con)) { cho = cho.concat(T.ten); continue; }
    if (moi) { V.push({ ten: [...new Set(cho.concat(T.ten))], nd: [T.con.replace(/^(?:(?:bị|đã|có|lại|mắc)\s+)*(?:vi phạm|viết biên bản|biên bản|lỗi)\s*:?\s+(?:(?:vì|về|lỗi)\s+)?/iu, '')] }); cho = []; continue; }
    if (!V.length || cho.length) return null; V[V.length - 1].nd.push(p);
  }
  if (cho.length) return null; const G = []; V.forEach(v => { const c = G.find(x => x.ten.join() === v.ten.join()); if (c) c.nd.push(...v.nd); else G.push(v); });
  return G.length > 1 && G.every(v => norm(v.nd.join(' ')).length > 2) ? G.map(v => ({ k: 'lenh', key: 'loi', args: v.ten.join(', ') + ' ' + v.nd.join(', '), doi: false, due: '' })) : null;
}
/** "@Vũ vi phạm đồng phục, em ghi nhận và yêu cầu viết biên bản" · "lập biên bản Vũ nghe điện thoại" → ghi lỗi. Câu hỏi, câu xem sổ thì bỏ qua */
const DANDO = new Set('em bot giup anh chi nhe nha a e ghi nhan lai loi va roi yeu cau lap viet lam nop bien ban cac ay do nay no cho truoc ngay mai hom sau luon di voi dum xu ly theo quy dinh 22h'.split(' '));
export function viPham(t, tagged, staff) {
  t = String(t || '').normalize('NFC'); const f = fold(t); if (!/\b(vi pham|bien ban)\b/.test(f) || /^(em |bot |giup |anh )*(xoa|huy|go|bo|xem|so|gui|nhac|giao|thong bao|tao|trien khai)\b|khieu nai|giai trinh|phan hoi|\b(nop|xong|dong)( viec)? bien ban\b|\?\s*$|\b(chua|khong|ko|gi|nao|sao|may lan|bao nhieu( lan)?|the nao|roi)\s*$/.test(f.trim())) return null;
  let r = t.trim(), m;
  // đuôi chỉ là lời dặn: ", em ghi nhận và yêu cầu viết biên bản nhé"
  for (const k of [...fold(r).matchAll(/[,.;\n]\s*|\s(?=(?:em |bot )?(?:ghi nhan|yeu cau))/g)]) { const sau = norm(r.slice(k.index)).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean); if (k.index > 3 && sau.length && sau.every(w => DANDO.has(w))) { r = r.slice(0, k.index); break; } }
  if (!tagged.length) { const D = tachLoi(r.replace(/^(?:(?:hôm|sáng|chiều|tối) nay|nay)[\s,]+/iu, ''), staff); if (D) return D.length > 5 ? { k: 'hoilai', t: 'Mỗi tin ghi tối đa 5 bạn khác lỗi, chia ra 2 tin giúp bot.' } : { k: 'chuoi', ds: D, chac: 1 }; }
  const NAY = /^(?:(?:sang|chieu|toi|hom) nay|nay|hoi nay|vua nay)[\s,]+/, MO = /^(?:em |bot |giup anh |anh )*(?:(?:ghi nhan|ghi|lap|viet|lam|yeu cau|bat|cho)\s+)+/, cat = x => { const k = x.exec(fold(r)); if (k) r = r.slice(k[0].length).trim(); return !!k; };
  let ten = tagged, co = false; const layTen = () => { if (ten.length) return; const p = tenDau(r, staff); if (p) { ten = p.ten; r = p.con.trim(); } };
  for (let i = 0; i < 3; i++) { cat(NAY); layTen(); const mo = MO.exec(fold(r)); if (mo && /^(?:bien ban|vi pham|loi)\b/.test(fold(r).slice(mo[0].length)) || mo && !ten.length) cat(MO); layTen(); if (cat(/^(?:(?:bi|da|co|lai|mac|ve|vi|vu|cho|viet|lam)\s+)*(?:vi pham|bien ban)\s*:?\s*/)) co = true; if (co) cat(/^(?:vi|ve|vu|cho|do|loi|voi)(?:\s+(?:vi|loi|viec|toi))*\s*:?\s+/); }
  layTen(); const c = norm(r).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!co || !ten.length || c.split(' ').length < 2 || /^(thang|tuan|hom (nay|qua)|trong (thang|tuan)|cua|nhieu|may|gi|nao)\b|\b(vi pham|bien ban|giao|nhac)\b/.test(c)) return null;
  return { k: 'lenh', key: 'loi', args: (tagged.length ? '' : ten.join(', ') + ' ') + r.replace(/\s+(e|em|nhé|nha|ạ|a)$/i, ''), doi: false, due: '', chac: 1 };
}
/** Tên ở đầu câu (1 hoặc nhiều, cách nhau dấu phẩy / và) → {ten, con} */
export function tenDau(t, staff) {
  const ten = []; let r = t;
  for (let i = 0; i < 15; i++) { const p = parseStaff(r.replace(/^([^\s:]+(?:\s+\(?\d+\)?)?):/, '$1 '), null, staff); if (p.err) break; ten.push(p.staff); r = p.content; const m = /^(,|\+|&|và\s|va\s|với\s|voi\s)\s*/i.exec(r); if (!m || parseStaff(r.slice(m[0].length).replace(/^([^\s:]+):/, '$1 '), null, staff).err) break; r = r.slice(m[0].length); }
  return ten.length ? { ten: [...new Set(ten)], con: r.replace(/^[\s:,\-–]+/, '') } : null;
}
/** Câu hỏi gốc bỏ tên ở đầu: "Vũ sao thấp vậy" → "sao thấp vậy" */
function cauDoi(goc, tagged, staff) { if (tagged.length) return goc; const p = tenDau(goc, staff); return p && p.con ? p.con : goc; }
/** NV trả lời kiểu "dạ", "ok", icon: chưa tính là giải trình */
export const traLoiNgan = t => { const s = norm(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); return s.replace(/\s/g, '').length < 6 || /^((da|vang|ok|oke|okie|okay|oki|uh|u|um|em|anh|chi|a|c|e|roi|nhan|biet|hieu|ro|se|co gang|xin loi|sorry|ghi nhan|thong tin|ạ|nha|nhe|voi|de|luon|cam on|dang|lam)\s*)+$/.test(s); };
