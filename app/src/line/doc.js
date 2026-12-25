// Bot LINE · đọc 1 câu của quản lý (anh chốt 25/12: đọc và làm luôn, không hỏi lại).
// Câu mà MỌI chữ đều quen với câu xem số, hoặc lệnh mở đầu rõ ràng ("ghi lỗi Vũ…") thì từ khoá làm ngay. Còn chữ lạ thì AI đọc cả câu, từ khoá chỉ bổ sung chi tiết (ngày, %) và thay khi AI lỗi.
import { norm } from './core.js';
import { timTen } from './tn.js';
import { ngo, hieuAi } from './ai.js';
import { nhanMon } from './mon.js';
import { hieu } from './tn.js';

const TU = 'ai anh ảnh bao báo bảng biên bán bản bạn bị bot bài ca các cái cam cao cần chi chị cho chuyên chuyện chưa chờ chi tiết còn có coi con công của cua cuối danh danh sách doanh số duyệt dưới dụng dự event em e a gia giao giá giúp giữ gán gì góp gửi hàng hình hôm hẹn hồ sơ im lặng kho khách không ko k kiến kiểm kê kiểm quỹ quỹ kế hoạch kết quả kỳ loa lũy luỹ kế lý làm lạnh lịch lỗi mai mxh máy móc món môn mấy mỗi mới nay này ngày nghe nghỉ ngành nhiều nhiêu nhân nhất nhỉ nhé nha nv nào nữa nên nói nắm nộp nợ pg phân phần qua quản realtime rơi rồi sao sau share sim siêu so sách sánh sổ target thi thiếu thu tháng thông thấp thế thị tiết tiền top tivi tủ trên trăm trước trễ trả lời trực trong tuần tương tác tình hình từ từng tử tối sáng chiều tốt tới tờ team cả vas và viên việc vpp vùng về với vẫn xem xong xử yếu ý đang điện đua đâu đã đích đơn được đạt đẩy đến để định ơi hồi đi ạ ra bao nhiêu hiện giờ nhóm st 8nttt bcnb % off lũy yêu phản quá hạn giải thích đủ gửi';
const DU = new Set(TU.split(/\s+/)), KD = new Set([...DU].map(norm).filter(w => ['don', 'bao', 'gui', 'goi', 'tra', 'nop', 'noi'].indexOf(w) < 0));
/** Mọi chữ trong câu (bỏ tên người, số) đều là chữ quen của câu xem số */
export function quenHet(t, tagged, staff) {
  const s = String((tagged && tagged.length ? t : timTen(t, [], staff).con) || '').normalize('NFC').toLowerCase(), dau = /[\u0300-\u036f]|đ/.test(s.normalize('NFD')), W = s.replace(/[^\p{L}\p{N}%]+/gu, ' ').trim().split(' ').filter(w => w && !/\d/.test(w));
  return W.length <= 12 && W.every(w => (dau ? DU.has(w) : KD.has(norm(w))));
}
const XEM = ['xem', 'nv', 'loc', 'mon'];
/** Từ khoá hiểu chắc thì khỏi hỏi AI */
export const chac = (t, o, tagged, staff) => !!o && !!o.chac || !!o && o.k !== 'hoilai' && !ngo(t, o) && (XEM.indexOf(o.k) < 0 || quenHet(t, tagged, staff));
/** Đọc bằng từ khoá, có nhận tên môn thi đua. E = {staff, tagged, now, ctx, gt, mons} */
export function hieuCau(t, E) { const o = hieu(t || 'thế nào', E), m = t ? nhanMon(t, o, E) : null; return m || o; }
/** o = từ khoá hiểu, a = AI hiểu → việc sẽ làm */
export function gop(o, a, r) {
  if (!o || o.k === 'hoilai') return a || o; if (!a || a.k === 'hoilai') return a && r && XEM.indexOf(o.k) >= 0 && ['xem', 'loc', 'ngoai', 'mo', 'hoi'].indexOf(r.viec) < 0 ? a : o;   // AI thấy là lệnh nhưng thiếu ý: đừng đem số liệu ra trả lời
  if (o.k === a.k && (o.k !== 'xem' || o.cd === a.cd) && !!o.doi === !!a.doi) return o;   // cùng 1 việc: từ khoá tách ngày, % kỹ hơn
  return a;
}
/** Hỏi AI rồi gộp với từ khoá → {o, ai: 1 nếu AI đọc được}. AI vừa hỏng thì 10 phút sau mới hỏi lại (khi từ khoá đã có ý) */
export async function docCau(X, cau, o, ctx, gt, cho) {
  const du = o && o.k !== 'hoilai'; if (du && await X.tamGet('aihong')) return { o };
  const A = await hieuAi(X, cau, ctx, gt, cho, du ? 9000 : 20000); if (A.loi) { await X.tamSet('aihong', 1, 600); return { o, loi: 1 }; }
  return { o: cho ? A.o || o : gop(o, A.o, A.r), ai: 1, r: A.r };
}
