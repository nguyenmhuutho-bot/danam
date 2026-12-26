// Bot LINE · nhận ra TÊN MÔN THI ĐUA trong câu ("ai chưa về Điện Tử", "luỹ kế Sim", "Vivo và Realme bạn nào dưới 100%").
// Tên môn lấy từ bảng thi đua đang lưu (meta/chiTietNV) nên sang tháng đổi môn thì bot tự biết, không phải sửa code.
// Chỉ nhận khi MỌI chữ còn lại trong câu là chữ của câu hỏi số; còn chữ lạ ("lau máy lạnh") thì để cau.js đọc.
import { fold, norm } from './core.js';
import { addDays_ } from '../gas/core.js';
import { timTen } from './tn.js';

const tu = s => fold(String(s || '')).replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').filter(w => w && ['va', 'voi', 'cung'].indexOf(w) < 0);
/** Chữ 1 mình không đủ chỉ ra môn nào ("máy", "điện", "đến" giống "đèn") */
const LE = new Set('may dien bao tra mo the vay hut tu ce tong loc dong tao den khong tinh nuoc nang mat tien am rua say cham lanh giat vi sau kk'.split(' '));
/** Hãng, chữ riêng đứng giữa tên môn mà nói 1 mình vẫn rõ */
const HANG = new Set('home oppo vivo realme tcl samsung ncc nlmt android smartwatch tablet hc fecredit shinhan vpbank tpbank xiaomi honor daikin panasonic lg sony toshiba'.split(' '));
const NOI = new Set(('ai anh chi em e a oi ban nao nhung cac may moi dua nguoi nhan vien nv ca team nhom st sieu thi shop cua minh con chua khong ko k da dang duoc dat ve so dich target roi sao the nhu ra gi vay thi dua mon hang nganh xem coi gui cho giup dum ho voi them lai luy ke thang nay hien tai gio hom qua chi tiet bang ket qua lieu tinh hinh ' +
  'duoi duoi tren tu den hon thap cao yeu kem it nhieu nhat tot gan thieu bao nhieu may phan tram ban o cai la thi co het tat tung danh sach nhe nha nhi di a ah ha u nua nhanh luon toi dau muc du kien doanh thu ti le bi liet bang top bot em lay tong').split(' '));
const DOI = new Set('yeu cau phan hoi giai trinh thich tra loi ly do vi tai noi nghe biet ro nguyen nhan truoc luc han tag ten khac phuc cach huong xu'.split(' '));

/** Các môn được nhắc trong câu → {mon: [tên], con: [chữ còn lại]} */
export function tachMon(cau, mons) {
  const W = tu(String(cau).normalize('NFC').replace(/(?:đèn\s+)?năng lượng(?:\s+mặt trời)?|(?:den\s+)?nang luong(?:\s+mat troi)?/giu, 'đèn nlmt')), M = mons.map(t => { const P = String(t).split(/[,/&()+]/).map(tu).filter(p => p.length), F = P.flat(), dau = new Set(); let n = 0; P.forEach(p => { dau.add(n); n += p.length; }); return { t, F, dau }; }), nhom = [], con = [];
  for (let i = 0; i < W.length;) {
    let hit = null; for (let n = Math.min(8, W.length - i); n > 0 && !hit; n--) {
      const r = W.slice(i, i + n); if (n === 1 && LE.has(r[0]) || r[0].length < 2 && n === 1) continue;
      const L = M.filter(m => m.F.some((x, j) => (m.dau.has(j) || HANG.has(r[0])) && r.every((w, k) => m.F[j + k] === w))); if (L.length) hit = { n, L: L.map(m => m.t) };
    }
    if (hit) { nhom.push(hit.L); i += hit.n; } else con.push(W[i++]);
  }
  const dung = [...new Set(nhom.filter(L => L.length === 1).flat())];
  // "điện thoại oppo với realme", "sim vas": cụm trùng nhiều môn chỉ tính khi chưa có môn nào rõ hơn nằm trong đó
  nhom.filter(L => L.length > 1).forEach(L => { if (!L.some(t => dung.indexOf(t) >= 0)) L.forEach(t => dung.push(t)); });
  return { mon: [...new Set(dung)].slice(0, 3), con };
}
/** o = việc từ khoá đã hiểu (có thể null) → việc xem môn thi đua, hoặc null nếu câu không hỏi môn */
export function nhanMon(cau, o, E) {
  const mons = E.mons || []; if (!mons.length || String(cau).length > 160 || /\n/.test(cau)) return null;
  if (o && !(o.cd === 'quy' && /vay tien mat/.test(norm(cau))) && !(['mon', 'loc', 'nv', 'doi', 'hoilai'].indexOf(o.k) >= 0 || o.k === 'xem' && ['nganh', 'ctnv', 'realtime', 'doso', 'tdst', 'monday', 'cuoingay', 'conthieu', 'nhieungay'].indexOf(o.cd) >= 0)) return null;
  const N = timTen(cau, E.tagged, E.staff), T = tachMon(N.con, mons); if (!T.mon.length) return null;
  const doi = !!(o && (o.doi || o.k === 'doi')), s = ' ' + tu(cau).join(' ') + ' ', la = T.con.filter(w => !/^\d+%?$/.test(w) && !NOI.has(w) && !(doi && (DOI.has(w) || /^\d+h\d*$/.test(w)))); if (la.length) return null;
  if (doi && N.ten.length || N.ten.length && / gui /.test(s)) return null;
  const nguoi = N.ten.length > 0 || / (ai|ban nao|nhung ban|cac ban|may ban|moi ban|tung ban|dua nao|may dua|nhan vien|nv|nguoi nao|ca team|ca nhom) /.test(s), ro = / (thi dua|mon|luy ke) /.test(s);
  // nói ngành hàng ("điện tử hôm nay bán bao nhiêu"): môn trùng tên ngành thì xem ngành, hãng riêng (OPPO…) vẫn là môn
  if (!nguoi && !ro && !doi && (/ (nganh|hom nay|hom qua|nay ban|doanh thu) /.test(s) || o && o.cd === 'nganh' && o.d !== 'thang' && / (ban|bao nhieu) /.test(s)) || / nganh /.test(s) && !nguoi) {
    if (!/ (dien tu|may lanh|may giat|tu lanh|tu dong|laptop|dong ho|phu kien|may say) /.test(s)) { if (/ nganh /.test(s)) return null; }
    else return o && o.cd === 'nganh' || !E.now ? null : { k: 'xem', cd: 'nganh', a: norm(cau), d: / hom qua /.test(s) ? addDays_(E.now.date, -1) : / (thang|luy ke) /.test(s) ? 'thang' : E.now.date, chac: 1 };
  }
  if (/^ ban .* di $/.test(s)) return null;
  const z = /(\d{1,3}) ?%/.exec(String(cau)), r = { k: 'mon', mon: T.mon, op: 'het', so: 100, chac: 1 }, chua = / (chua|duoi|khong dat|ko dat|chua dat|yeu|kem|thieu|liet) /.test(s), da = / (tren|hon|da|dat|ve) /.test(s);
  if (N.ten.length) r.ten = N.ten;
  if (/ ve /.test(s) && !/ ve so lieu /.test(s) && (nguoi || chua)) r.ve = 1;
  if (z) { r.so = +z[1] || 1; r.op = / (tren|hon) /.test(s) || / tu \d/.test(s) && !/ duoi /.test(s) || / (da )?dat \d/.test(s) && !chua ? '>' : '<'; r.ve = 0; }
  else if (/ (thap|it|kem|yeu) nhat /.test(s)) { r.op = 'bot'; r.so = 3; } else if (/ (cao|nhieu|tot) nhat /.test(s)) { r.op = 'top'; r.so = 3; }
  else if (/ (chua ban|chua ai ban|bang 0|liet) /.test(s)) { r.op = '<'; r.so = 1; }
  else if (chua && (nguoi || doi)) r.op = '<'; else if (da && nguoi && !r.ten && / (ai|ban nao|nhung ban|dua nao|nguoi nao|may ban) /.test(s) && !/ dang /.test(s)) r.op = '>';
  else if (/^ (con|the|vay) /.test(s) && E.ctx && E.ctx.k === 'mon' && E.ctx.op) { r.op = E.ctx.op; r.so = E.ctx.so; if (E.ctx.ve) r.ve = 1; }
  if (/ hom nay /.test(s)) r.nay = 1; if (r.ten && r.op !== 'het') { r.op = 'het'; }
  if (doi) { if (r.op === 'het') r.op = '<'; r.doi = 1; r.due = o.due; }
  if (!r.ve) delete r.ve; return r;
}
