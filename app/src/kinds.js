// Các loại thông báo. staff = mặc định nhân viên được nhận (ADMIN đổi trong Cài đặt).
// admin = chỉ ADMIN được nhận, không thể bật cho nhân viên.
export const KINDS = {
  msg:     { name: 'Tin ADMIN gửi',                    icon: '📣', staff: true },
  sang:    { name: 'Nhắc / báo trễ Share ca sáng',     icon: '🌤', staff: true },
  chieu:   { name: 'Nhắc / báo trễ Share ca chiều',    icon: '🌇', staff: true },
  vesinh:  { name: 'Tổng kết Vệ sinh',                 icon: '🧹', staff: true },
  summary: { name: 'Tổng kết cuối ngày',               icon: '📋', staff: true },
  rem:     { name: 'Lời nhắc việc',                    icon: '⏰', staff: true },
  tb:      { name: 'Thông báo cần "Đã nắm"',           icon: '📢', staff: true },
  dangbai: { name: 'Bài mới cho NV share',             icon: '📘', staff: true },
  tt:      { name: 'Báo cáo tương tác room',           icon: '💬', staff: false },
  vp:      { name: 'Ghi nhận lỗi / nhắc nhở',          icon: '⚠️', staff: false },
  bc:      { name: 'Nhân viên gửi báo cáo công việc',  icon: '🤖', staff: false },
  cvql:    { name: 'CVQL',                             icon: '🗂', staff: false },
  err:     { name: 'Hệ thống lỗi',                     icon: '🚨', staff: false, admin: true },
  watch:   { name: 'Kiểm tra buổi sáng',               icon: '🩺', staff: false, admin: true },
  lich:    { name: 'Lịch làm việc (nhắc đăng ký, lịch mới)', icon: '📅', staff: true },
  nghi:    { name: 'NV báo nghỉ đột xuất',             icon: '😴', staff: false, admin: true },
  pgs:     { name: 'Nhắc PG chưa có đơn (15h, 19h)',   icon: '🛒', staff: true },
  test:    { name: 'Tin thử',                          icon: '🔔', staff: false }
};
