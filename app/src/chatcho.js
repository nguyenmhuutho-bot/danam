// KHÁCH NÀO THẬT SỰ ĐANG CHỜ NGƯỜI (4.95.0, anh duyệt 26/12). Chỉ có hàm tính toán, chat.js gọi vào. Thử: node app/tools/thu-bot.mjs
import { plain, detectFlow } from './chatbot.js';
import { askPrice } from './chatai.js';
import { khoiDap, daLienHe, coSoTien } from './chatnv.js';

const DAY = 864e5;
/** Thứ tự ưu tiên trong tab Chờ (số nhỏ lên trước); "sắp hết hạn trả lời" xếp ngay sau phàn nàn */
const UU = { dat: 0, kn: 1, gia: 3, goi: 4, nv: 5, cho: 6 };

const chu = t => ' ' + plain(String(t || '')).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const HOI = / (khong|ko|k|kh|hong|hok|hk|chua|dc k|duoc k)( (a|ah|b|ban|c|chi|anh|em|e|shop|vay|v|z|nhi|ta|ha|nhe|nha|dc|duoc))* $| (bao nhieu|bao nhiu|nhiu|nhieu tien|the nao|lam sao|lam cach nao|khi nao|bao gio|ntn|sao a|dau a) /;
const CHE = / (chua|khong|ko|k|dung|khoi|thoi|chang) (co )?(muon |can |tinh |dinh )?(mua|dat|lay|chot) /;
const CAI = '(cai|con|mau|may|bo|em|chiec|loai|san pham|sp|hang)';
const CHOT = [
  new RegExp(' (dat|chot|lay|mua) (them |giup |cho (anh|chi|em|minh|a|c|e|m) |luon |truoc )?(\\d+ |mot )?' + CAI + ' (nay|do|kia|tren|so \\d+|mau \\d+) '),
  / (dat|chot|lay|mua) (cai |con |mau |may )?luon /, / chot (don|nhe|nha|nhen|di|em|e|cho|mau|cai|con|may) /, /^ (ok |vay |the |u |uh |roi )*chot $/,
  / dat (hang|mua|don|may) (nhe|nha|nhen|di|luon|giup|cho|dum) /, / (len|tao|lam) don (giup|cho|nhe|nha|luon|di|dum|em|e) /,
  / (mua|lay|dat) \d+ (cai|con|chiec|bo|may) /, / (mua|dat|lay) (ben|cua) (ban|em|e|shop|minh|b) (gia|luon|nhe|nha|di) /,
  / giao (som )?(giup |luon |ngay |hang )?(cho |qua |toi |den |ve |giup )(anh|chi|minh|a|c|m|nha|dia chi|so \d+) /, / (chuyen khoan|ck|coc) (roi|xong) /
];
/** Khách chốt mua / đặt hàng thật (không phải hỏi "có đặt online được không", "giao cho chị được không") */
export function chotDon(t) {
  return String(t || '').normalize('NFC').split(/(?<=[.!?\n])\s*/).some(cau => {
    const p = chu(cau); return !/\?/.test(cau) && !HOI.test(p) && !CHE.test(p) && CHOT.some(r => r.test(p));
  });
}
/** Khách đã mua rồi, mua chỗ khác, thôi không mua → không cần ai trả lời gấp */
export const thoiMua = t => { const p = chu(t); return !/\?/.test(t || '') && (/ mua (\w+ ){0,4}(roi|r)( (em|e|nha|nhe|a|shop|ban|ah))* $/.test(p) || / (chua|khong|ko|k|khoi|thoi) (mua|can|lay)( (nua|nha|nhe|dau|em|e|a|shop|ban|luc nay|bay gio))* $/.test(p)); };

/**
 * Tin này không cần ai trả lời? cuoi = câu cuối cửa hàng đã nói.
 * "ok", "dạ" sau câu hỏi hoặc sau khi báo giá có thể là đồng ý mua → vẫn tính là chờ. "Cảm ơn" thì không.
 */
export function khongCho(t, att, cuoi) {
  t = String(t || ''); att = String(att || '');
  if (/"t":"(image|video|audio|voice|file)"/.test(att)) return false;
  if (/^#(?!ho_tro|gap|nhan_vien|lien_he|tu_van)\S+$/i.test(t.trim())) return true;   // bấm menu Zalo (#mua_hang): Zalo OA đã tự hỏi lại
  if (daLienHe(t) || thoiMua(t)) return true;
  if (!t.trim()) return /sticker/.test(att);
  if (!khoiDap(t)) return false;
  if (/ (cam on|thank|thanks|tks|bye) /.test(chu(t))) return true;
  if (/ (chao|hi|hello|alo) /.test(chu(t)) || /^ (ban|shop|em|e|a|c|anh|chi)( (oi|ah|e))* $/.test(chu(t))) return false;   // khách mới gọi, chưa kịp nói gì
  return !(/\?/.test(cuoi || '') || coSoTien(cuoi || '') || / (con|gia|la|giam|chi) (\w+ ){0,2}\d{2,}/.test(chu(cuoi)));   // "còn 580 ạ" cũng là báo giá
}

/**
 * Vì sao khách đang chờ. o: { ms: các tin gần nhất (cũ → mới, có dir, text, att, at, by_), tu: wait_since, why, bg }
 * → 'dat' | 'kn' | 'gia' | 'goi' | 'nv' | 'cho' | null (không cần người)
 */
export function lyDoCho(o) {
  const ms = o.ms || []; let i0 = ms.findIndex(m => m.dir === 'in' && m.at >= (o.tu || 0));
  if (i0 < 0) { i0 = ms.length - 1; while (i0 >= 0 && ms[i0].dir !== 'in') i0--; }
  if (i0 < 0) return null;
  const ins = ms.slice(i0).filter(m => m.dir === 'in'), cuoiIn = ms.lastIndexOf(ins[ins.length - 1]);
  const truoc = ms.slice(0, i0).filter(m => m.dir === 'out').pop();
  if (thoiMua(ins[ins.length - 1].text) && !chotDon(ins[ins.length - 1].text)) return null;   // đổi ý, mua chỗ khác
  if (ins.some(m => chotDon(m.text))) return 'dat';
  if (ins.some(m => detectFlow(m.text || '') === 'khieunai')) return 'kn';
  if (ins.every(m => khongCho(m.text, m.att, truoc && truoc.text)) || daLienHe(ins[ins.length - 1].text || '')) return null;
  const ai = o.why === 'ai';   // máy đã chuyển cho nhân viên
  if (ai && o.bg) return 'gia';
  if (ins.some(m => coSdt(m.text))) return 'goi';
  if (ai) return 'nv';
  if (ms.slice(cuoiIn + 1).some(m => m.dir === 'out' && m.by_ === 'Tự động')) return null;   // máy trả lời xong
  return ins.some(m => askPrice(m.text)) ? 'gia' : 'cho';
}
const coSdt = t => /(?:(?<![\d+])\+?84|(?<!\d)0)[35789]\d{8}(?!\d)/.test(String(t || '').replace(/(\d)[\s.\-]+(?=\d)/g, '$1'));

/** Điều kiện SQL "khách đang chờ": quá 7 ngày thì Facebook, Zalo không cho nhắn nữa nên thôi, trừ khách đặt hàng / để lại số (vẫn gọi được, giữ 30 ngày) */
export const choSql = t => `wait_since>${Math.floor(t - 30 * DAY)} AND st='open' AND (last_in>${Math.floor(t - 7 * DAY)} OR cho IN ('dat','goi'))`;
/** Hạn trả lời còn lại (ms) và có sắp hết không */
export function conHan(c, fbTag, t) {
  const lim = c.src === 'fb' && !fbTag ? DAY : 7 * DAY, con = c.last_in ? c.last_in + lim - t : 0;
  return { con, gap: con > 0 && con < (lim > DAY ? DAY : 3 * 3600e3) };
}
/** Xếp tab Chờ: Đặt hàng → Phàn nàn → sắp hết hạn → Hỏi giá → Cần gọi → Cần nhân viên → còn lại; cùng loại thì khách vừa nhắn lên trước */
export function xepCho(L, fbTag, t) {
  const d = c => { const u = UU[c.cho || 'cho']; return u > 1 && conHan(c, fbTag, t).gap ? 2 : u; };
  return L.map(c => [d(c), c]).sort((a, b) => a[0] - b[0] || (b[1].last_in || 0) - (a[1].last_in || 0)).map(x => x[1]);
}
export const TEN_CHO = { dat: 'Đặt hàng', kn: 'Phàn nàn', gia: 'Hỏi giá', goi: 'Cần gọi', nv: 'Cần nhân viên', cho: 'Chờ' };
