// Bot LINE · mấy phần dùng chung khi hiểu câu: màn phải mở app, che số, ghép tên vào câu bot vừa hỏi lại. Không dùng AI.
import { norm, fold } from './core.js';
import { timTen } from './tn.js';

/** Màn chỉ làm được trong app: bot gửi nút mở đúng màn */
export const MO = { popup: ['In popup giá', '/#popup'], xepca: ['Xếp ca tự động', '/#xepca'], bg: ['Lập báo giá', '/#bg'], kiemke: ['Kiểm kê', '/#kk'], vpp: ['Đặt VPP', '/#vpp'], quyst: ['Quỹ siêu thị', '/#qst'], lich: ['Lịch làm việc', '/#lich'], phancong: ['Phân công', '/#pc'], baohanh: ['Bảo hành khách', '/#pbh'], toroi: ['Tờ rơi', '/#tr=ks'], cuoica: ['Cuối ca', '/#chotca'], camket: ['Cam kết', '/#camket'], snv: ['Sổ nhắc việc', '/#snv'], congno: ['Công nợ', '/#cn'], khach: ['Tin nhắn khách', '/#chat'], kehoach: ['Kế hoạch tháng', '/#kehoach'], vtb: ['VTB - CV QL', '/#vtb'], solieu: ['Số liệu', '/#db'], line: ['Cài đặt Bot LINE', '/#line'] };

/** Che SĐT, mã đơn, số dài */
export function che(t) {
  const S = []; const s = String(t).replace(/\b0\d{4}SO\d+\b|(?:\+84|\b0)(?:[\s.\-]?\d){8,10}\b|\d{5,}/gi, x => { S.push(x); return '[SO' + S.length + ']'; });
  return { s, S, mo: v => String(v == null ? '' : v).replace(/\[SO(\d+)\]/g, (a, i) => S[i - 1] || '') };
}
/** Câu chỉ có tên người ("Vũ em", "cho Vũ với Linh nhé") → danh sách tên, còn lại → [] */
export function chiTen(t, tagged, staff) {
  const T = timTen(t, tagged, staff); return !T.err && T.ten.length && !norm(T.con).replace(/@\S*/g, ' ').replace(/\b(giao|gui|cho|ban|em|anh|chi|nhe|nha|di|a|va|voi|giup|do|la)\b|[,.!&+]/g, ' ').trim() ? T.ten : [];
}
/** Bot vừa hỏi lại ("Giao cho bạn nào?", "Huy nào?"), câu sau chỉ có tên → câu đầy đủ để hiểu lại. hoi = {q, h, r} */
export function ghepTen(hoi, ten) {
  const r = hoi.r || {}, T = ten.join(', '); if (r.viec === 'giao' && r.nd) return 'giao ' + T + ' ' + r.nd;
  let q = String(hoi.q || ''), co = 0; ten.forEach(n => { const g = fold(n.replace(/\s*\(.*$/, '')), m = new RegExp('(?<![a-z0-9])' + g + '(?![a-z0-9])(?!\\s*\\()').exec(fold(q)); if (m) { co = 1; q = q.slice(0, m.index) + n + q.slice(m.index + m[0].length); } });
  return co ? q : /^(ghi lỗi|ghi loi|nhắc|nhac|gửi|gui|tag|giao)\b/i.test(q.trim()) ? q.trim().replace(/^(\S+(?:\s+l[ỗo]i)?)\s*/i, '$1 ' + T + ' ') : T + ' ' + q;
}

/** Câu có chữ ra lệnh mà từ khoá lại hiểu thành câu xem số → chưa chắc */
export function ngo(t, o) {
  if (!o || ['xem', 'nv', 'loc'].indexOf(o.k) < 0) return false; const s = norm(t).replace(/tin nhan|nhan vien|khach nhan|nhan nhieu|nhan tin (cho|chua)/g, ' ');
  return /\b(nhan|gui|dan|keu|nhac|bao|hoi|giuc|thuc) (giup |ho |dum |lai )?(anh |em |chi )?(cho |voi )?(may (dua|ban|em)|cac|ca|moi|tui|nhung|team|dua|ban|anh em)\b/.test(s) && !/gui (kiem quy|bao cao|so|lich|doanh)/.test(s) || /\b(tao|soan|dang|viet) (giup |cho )?(anh |chi )?(1 |mot |cai )*(tin|thong bao|bai)\b/.test(s) || /\b(pho bien|truyen dat|nhan nhu|loan bao|noi lai (cho|voi))\b/.test(s) || /\b(huong dan|(chi|bay|day) (lai|cho|giup|dum))\b/.test(s) || /^(em |bot |nho |nho em )*giao (giup|ho|dum)\b/.test(s) || s.split(' ').length > 22;
}
export const HU = 'Việc này ngoài app, bot không làm được. Bot chỉ xem số, nhắc, giao việc, thông báo trong app của siêu thị. Nói "em làm được gì" để xem hết.';
