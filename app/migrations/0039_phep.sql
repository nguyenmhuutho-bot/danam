-- Đăng ký phép hộ (4.99.0). Mỗi dòng = 1 ngày phép của 1 người.
-- th = tháng YYYY-MM · u = mã NV · ten = tên hiện trong app · ngay YYYY-MM-DD
-- st: cho chờ duyệt | duyet đã duyệt, chờ máy gửi | chay máy đang gửi | xong MWG đã nhận | xem đã bấm Cập nhật nhưng chưa chắc, quản lý xem trên MWG | loi chưa gửi được | tc từ chối | huy
-- b = máy đã bấm Cập nhật chưa (1 = rồi, không bao giờ tự gửi lại) · ghi = chữ trang MWG báo · tab = tab máy đang làm
CREATE TABLE IF NOT EXISTS phep (id TEXT PRIMARY KEY, th TEXT NOT NULL, u TEXT NOT NULL, ten TEXT NOT NULL, ngay TEXT NOT NULL, st TEXT NOT NULL DEFAULT 'cho', by TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, dby TEXT NOT NULL DEFAULT '', dat INTEGER NOT NULL DEFAULT 0, ly TEXT NOT NULL DEFAULT '', b INTEGER NOT NULL DEFAULT 0, ghi TEXT NOT NULL DEFAULT '', tab TEXT NOT NULL DEFAULT '', up INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS phep_1 ON phep(u, ngay) WHERE st NOT IN ('tc', 'huy');
CREATE INDEX IF NOT EXISTS phep_th ON phep(th, st);
