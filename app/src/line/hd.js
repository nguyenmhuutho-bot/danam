// Bot LINE · "hướng dẫn lại Vũ cách làm Báo giá" → 1 hình đủ các bước + tag tên bạn đó. Chỉ quản lý dùng.
// Hình dựng sẵn từ bài hướng dẫn trong app (public/hd-bai.js) bằng app/tools/hd/anh.mjs, nằm ở bảng D1 hd_anh. Thêm bài mới trong hd-bai.js thì thêm dòng ở đây.
import { nm, norm } from './core.js';

/** khoá bài: [tên, vai có bài (nv, pg, ld), từ khoá không dấu]. Từ khoá khớp dài nhất thắng. */
export const HD = {
  nut: ['Các nút trên màn hình', 'nv pg', 'cac nut|man hinh chinh|dung app|su dung app|xai app|thao tac app'],
  cai: ['Cài app, bật thông báo, đổi mật khẩu', 'nv pg', 'cai app|cai dat app|cai dat|tai app|bat thong bao|mo thong bao|doi mat khau|mat khau|dang nhap'],
  viec: ['Danh sách việc hôm nay', 'nv pg', 'viec hom nay|danh sach viec|xem viec|trang hom nay|viec hang ngay'],
  share: ['Nộp ảnh share bài', 'nv pg', 'share|chia se bai|truyen thong|nop anh share|bao cao share'],
  tiktok: ['Gửi link TikTok', 'nv pg', 'tiktok|tik tok|link tiktok'],
  vs: ['Báo cáo vệ sinh', 'nv pg', 've sinh|bao cao ve sinh'],
  cca: ['Báo cáo Cuối ca', 'nv', 'cuoi ca|chot ca|ban giao ca|bao cao cuoi ca|bao cao kho|bao cao thu ngan'],
  dk: ['Việc định kỳ', 'nv pg', 'dinh ky|viec dinh ky|tong ve sinh|lau kinh'],
  nghi: ['Báo nghỉ đột xuất', 'nv pg', 'nghi dot xuat|bao nghi|xin nghi|bao nghi dot xuat|nghi om|bao om'],
  tb: ['Đọc và hoàn tất thông báo', 'nv pg', 'thong bao|xem thong bao|doc thong bao|hoan tat thong bao'],
  q_bg: ['Lập báo giá gửi khách', 'nv', 'bao gia|lap bao gia|lam bao gia|gui bao gia'],
  q_pbh: ['Gửi thông tin bảo hành cho khách', 'nv', 'bao hanh|thong tin bao hanh|phieu bao hanh|gui bao hanh'],
  q_pop: ['In popup giá', 'nv pg', 'popup|pop up|in gia|in popup|bang gia|tem gia|in bang gia'],
  q_pmh: ['Lấy phiếu mua hàng', 'nv pg', 'phieu mua hang|pmh|lay phieu|voucher'],
  q_snv: ['Sổ nhắc việc', 'nv', 'so nhac|so nhac viec|nhac viec|no khuyen mai|khach hen'],
  q_cn: ['Công nợ: thu tiền, nộp bill', 'nv', 'cong no|nop bill|thu no|thu cong no'],
  ck: ['Cam kết doanh thu, thi đua', 'nv', 'cam ket|chot so'],
  kem: ['Đang được kèm: xem tiến bộ', 'nv', 'kem cap|dang hoc|xem tien bo|phieu kem'],
  tr: ['Phát tờ rơi', 'nv pg', 'to roi|phat to roi|phat to|roadshow|tuyen phat'],
  q_kk: ['Kiểm kê', 'nv', 'kiem ke'],
  q_qst: ['Quỹ siêu thị', 'nv pg', 'quy|quy sieu thi|quy st|tam ung|hoa don|nhap khoan chi|nop thuong|nhan thuong'],
  q_jc: ['Jobcard: trả máy bảo hành, thanh lý', 'nv', 'jobcard|job card|tra jobcard|thanh ly jobcard'],
  q_vpp: ['Đặt văn phòng phẩm', 'nv', 'vpp|van phong pham|dat vpp'],
  lich: ['Xem ca làm', 'nv pg', 'xem ca|xem lich|ca lam|lich lam|lich lam viec|ca cua toi'],
  phep: ['Đăng ký ngày phép', 'nv', 'dang ky phep|dang ky ngay phep|ngay phep|phep nam|chon ngay phep|dk phep'],
  off: ['Đăng ký ngày OFF', 'nv', 'off|dang ky off|dang ky lich|dang ky nghi|ngay nghi'],
  pgca: ['PG chọn ca tuần tới', 'pg', 'chon ca|dang ky ca|dang ky lich|dang ky off|off|pg chon ca'],
  bh: ['Nhập đơn bán hàng', 'pg', 'nhap don|ban hang|don hang|nhap don ban hang|bao don'],
  db: ['Xem số liệu của bạn', 'nv', 'so lieu|doanh so|doanh thu|xem so|dashboard|thi dua|xep hang'],
  vp: ['Xem vi phạm, gửi khiếu nại', 'nv pg', 'vi pham|khieu nai|xem loi'],
  gn: ['Khắc phục lời nhắc nhở', 'nv', 'khac phuc|nhac nho|loi nhac nho'],
  tim: ['Tìm trong app', 'nv pg', 'tim trong app|tim kiem|tim khach|tim don'],
  gy: ['Góp ý cho Quản lý', 'nv pg', 'gop y'],
  ld_vc: ['Việc của Leader trong ngày', 'ld', 'viec leader|leader|lead|viec cua lead|bcnb|mxh|truc mxh|8nttt|leader ngay|leader hinh anh|bao cao leader'],
  ld_nhac: ['Leader: nhắc nhân viên chưa làm', 'ld', 'nhac nhan vien|nhac nguoi chua lam|leader nhac'],
  ld_giao: ['Leader: giao việc cho nhân viên', 'ld', 'giao viec|leader giao viec'],
  ld_bai: ['Leader: thêm bài cho nhân viên share', 'ld', 'them bai|them bai share|len bai share']
};
const co = (k, v) => HD[k][1].split(' ').indexOf(v) >= 0;
/** Chữ không dấu → khoá bài khớp dài nhất; pg = 1 thì ưu tiên bài PG có */
export function timBai(s, pg) {
  s = ' ' + s + ' '; let k = '', d = 0;
  Object.keys(HD).forEach(x => HD[x][2].split('|').forEach(w => { if (s.indexOf(' ' + w + ' ') < 0) return; const n = w.length + ((pg ? co(x, 'pg') : !co(x, 'pg') || co(x, 'nv')) ? .5 : 0); if (n > d) { d = n; k = x; } })); return k;
}
export const DSHD = () => 'Nói "hướng dẫn" + tên bạn + mục, VD: "hướng dẫn lại Vũ cách làm Báo giá". Có ' + Object.keys(HD).length + ' mục:\n' + Object.keys(HD).map(k => HD[k][0]).join(' · ');

/** o = {bai, ten[], nhom, s: câu không dấu} */
export async function huongDan(X, o) {
  X.chiXem = 1; if (!o.bai || !HD[o.bai]) { await X.nho({ k: 'hd', ng: o.ten || [] }); return X.say(o.la ? 'Chưa có hình hướng dẫn mục này.\n' + DSHD() : (o.ten && o.ten.length ? 'Hướng dẫn ' + o.ten.join(', ') + ' mục nào?\n' : '') + DSHD()); }
  const pgs = new Set(Object.keys((await X.H.kvGet(X.env, 'pg_cfg')) || {})), P = {}, thieu = [], ten = o.ten || [];
  // mỗi người nhận đúng bản của mình: PG và NV thấy màn khác nhau, bài Leader chỉ có 1 bản
  const ban = v => { const k = co(o.bai, v) || HD[o.bai][1] === 'ld' && v === 'nv' ? o.bai : timBai(o.s || '', v === 'pg'); return k && co(k, v) ? [v, k] : k && HD[k][1] === 'ld' && v === 'nv' ? ['ld', k] : null; };
  const them = (b, n) => { const q = b.join(':'); (P[q] = P[q] || { v: b[0], k: b[1], ten: [] }).ten.push(...n); };
  ten.forEach(n => { const b = ban(pgs.has(n) ? 'pg' : 'nv'); if (b) them(b, [n]); else thieu.push(n); });
  if (!ten.length) them(o.nhom === 'pg' ? ban('pg') || ['', ''] : ban('nv') || ban('pg'), []);
  const L = Object.values(P).filter(x => x.v).slice(0, 4), khong = 'Trong app ' + (ten.length ? thieu.join(', ') : 'PG') + ' không có mục ' + HD[o.bai][0] + '.';
  if (!L.length) return X.say(khong + ' Bot chưa gửi hình.');
  const R = (await X.env.DB.prepare('SELECT k, v, ma, buoc FROM hd_anh WHERE ' + L.map(() => '(k=? AND v=?)').join(' OR ')).bind(...L.flatMap(x => [x.k, x.v])).all()).results || [], hinh = [], cau = [];
  for (const x of L) {
    const r = R.find(y => y.k === x.k && y.v === x.v); if (!r) return X.say('Hình hướng dẫn ' + HD[x.k][0] + ' chưa có trong app.');
    const u = X.origin + '/api/line/hd?ma=' + r.ma; hinh.push({ type: 'image', originalContentUrl: u, previewImageUrl: u });
    cau.push((x.ten.length ? x.ten.map(nm).join(' ') + '\n' : '') + 'Hướng dẫn ' + HD[x.k][0].replace(/^Leader: /, '') + (x.v === 'pg' && L.length > 1 ? ' (PG)' : '') + ', ' + r.buoc + ' bước.');
  }
  const ch = ten.filter(n => !X.map[n]); await X.nho({ ng: ten, nd: 'cách làm ' + HD[L[0].k][0] });
  return X.tag(cau.join('\n') + '\nBấm vào hình để phóng to, làm theo số thứ tự.' + (thieu.length ? '\n' + khong : '') + (X.rieng && ten.length ? '\nĐây là nhắn riêng nên các bạn chưa thấy, chuyển tiếp hình này hoặc nói lại trong nhóm.' : ch.length ? '\n(Chưa ghép LINE: ' + ch.join(', ') + ')' : ''), hinh);
}

/** Câu nói → {k:'hd'…} hoặc null. G = {s0, N (timTen), nhom} */
export function hieuHd(s0, N, nhom) {
  if (/huong dan (nhung |cac |may |bao nhieu |co )*(muc|bai|gi|phan)( nao| gi)?$|(danh sach|cac bai|cac muc|(nhung|cac|may) (bai|muc)) huong dan/.test(s0)) return { k: 'hd', bai: '', ten: [] };
  const dau = /^(?:(?:gui|cho|xem|dua|tim)(?: lai)?(?: cho)? )?(?:(?:anh|hinh|hinh anh|bai|cai) )?huong dan\b/.test(s0) || /^(?:chi|day|bay)(?: lai| giup| dum| cho| cac ban| ban| em| moi nguoi)* .*\b(cach|lam|dung|su dung|nop|gui|lap)\b/.test(s0) && !/^chi (co|con|so|tieu)\b/.test(s0), cuoi = N.ten.length && /\b(huong dan|chi)( lai)?( giup| dum| cho)?( ban| em| no| cac ban)?( ay| do)?( anh| nhe| nha| di| voi| cach lam)*$/.test(s0) && !/^(ghi|phat|giao|nhac|gui|loi|thong bao|xoa)\b/.test(s0);
  if (!dau && !cuoi || N.err) return N.err && dau ? { k: 'hoilai', t: N.err } : null;
  if (/^huong dan( su dung)?( bot)?$/.test(s0) && !N.ten.length) return null;   // = "em làm được gì"
  const s = norm(N.con).replace(/[^a-z0-9 ]+/g, ' ').replace(/\b(huong dan|cach|lai|giup|dum)\b/g, ' ').replace(/\s+/g, ' ').trim(), g = N.ten.length ? '' : /\bpg\b/.test(s) ? 'pg' : nhom, bai = timBai(s, g === 'pg');
  if (!bai && s.replace(/\b(cho|cac|ban|em|anh|nhe|nha|di|voi|su dung|dung|lam|app|ca nhom|moi nguoi|muc|viec|cai|nay|do|pg)\b/g, '').trim()) return null;   // có nói mục mà không khớp → để AI chọn
  return { k: 'hd', bai, ten: N.ten, nhom: g, s };
}
