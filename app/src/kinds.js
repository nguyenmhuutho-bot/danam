// Các loại thông báo (quy chuẩn 21/12: app/QUY_CHUAN_THONG_BAO.md).
// staff = mặc định nhân viên được nhận (ADMIN đổi trong Cài đặt) · admin = chỉ ADMIN được nhận.
// g = nhóm (7 nhóm + Tin chung) · lv = mức mặc định: khan (Khẩn) | lam (Cần làm) | bc (Báo cáo) | tt (Thông tin)
// ack = mặc định NV phải bấm "Đã nắm".
export const GROUPS = { hn: 'Việc hằng ngày', dk: 'Việc định kỳ', tien: 'Tiền & đơn', ns: 'Nhân sự', kh: 'Khách hàng', bc: 'Báo cáo', ht: 'Hệ thống', chung: 'Tin chung' };
export const LEVELS = { khan: 'Khẩn', lam: 'Cần làm', bc: 'Báo cáo', tt: 'Thông tin' };
export const KINDS = {
  msg:     { name: 'Tin ADMIN gửi',                     icon: '', g: 'chung', lv: 'tt',  staff: true, ack: true },
  tb:      { name: 'Tin ADMIN gửi có hạn',              icon: '', g: 'chung', lv: 'lam', staff: true, ack: true },
  dangbai: { name: 'Bài mới cho NV share',              icon: '', g: 'chung', lv: 'tt',  staff: true },
  sang:    { name: 'Share ca sáng',                     icon: '', g: 'hn',    lv: 'lam', staff: true },
  chieu:   { name: 'Share ca chiều',                    icon: '', g: 'hn',    lv: 'lam', staff: true },
  tiktok:  { name: 'TikTok',                            icon: '', g: 'hn',    lv: 'lam', staff: true },
  vesinh:  { name: 'Vệ sinh',                           icon: '', g: 'hn',    lv: 'lam', staff: true },
  rem:     { name: 'Nhắc việc hằng ngày',               icon: '', g: 'hn',    lv: 'lam', staff: true },
  nhac:    { name: 'Nhắc việc sắp tới hạn',             icon: '', g: 'hn',    lv: 'lam', staff: true },
  pgs:     { name: 'PG chưa có đơn',                    icon: '', g: 'hn',    lv: 'lam', staff: true },
  dk:      { name: 'Việc định kỳ',                      icon: '', g: 'dk',    lv: 'lam', staff: true },
  quy:     { name: 'Kiểm quỹ / nộp tiền',               icon: '', g: 'tien',  lv: 'lam', staff: true },
  cvql:    { name: 'Đơn giao / CVQL',                   icon: '', g: 'tien',  lv: 'lam', staff: false },
  lich:    { name: 'Lịch làm việc, phân công',          icon: '', g: 'ns',    lv: 'tt',  staff: true },
  nghi:    { name: 'NV báo nghỉ đột xuất',              icon: '', g: 'ns',    lv: 'khan', staff: false },
  vp:      { name: 'Vi phạm, khiếu nại',                icon: '', g: 'ns',    lv: 'lam', staff: false },
  gn:      { name: 'Ghi nhận nhắc nhở / vi phạm',       icon: '', g: 'ns',    lv: 'lam', staff: true, ack: true },
  chat:    { name: 'Tin nhắn khách (Facebook, Zalo)',   icon: '', g: 'kh',    lv: 'lam', staff: true },
  summary: { name: 'Tổng kết cuối ngày',                icon: '', g: 'bc',    lv: 'bc',  staff: false },
  bc4:     { name: 'Báo cáo quản lý (ngày, tuần, tháng)', icon: '', g: 'bc',  lv: 'bc',  staff: false, admin: true },
  tt:      { name: 'Báo cáo tương tác room',            icon: '', g: 'bc',    lv: 'bc',  staff: false },
  bc:      { name: 'NV gửi báo cáo công việc',          icon: '', g: 'bc',    lv: 'lam', staff: false },
  err:     { name: 'Hệ thống lỗi',                      icon: '', g: 'ht',    lv: 'khan', staff: false, admin: true },
  watch:   { name: 'Kiểm tra buổi sáng',                icon: '', g: 'ht',    lv: 'bc',  staff: false, admin: true },
  test:    { name: 'Tin thử',                           icon: '', g: 'ht',    lv: 'tt',  staff: false }
};
/** Loại tin giữ 12 tháng (còn lại 30 ngày) */
export const KEEP_LONG = ['summary', 'bc4', 'tt', 'bc', 'vp', 'gn'];
