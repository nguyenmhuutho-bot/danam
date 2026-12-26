-- Kèm cặp (4.98.0): thay các mức phạt của Cam kết. Mỗi phiếu = 1 bạn học 1 môn trong 14 ngày, 3 buổi.
-- mon = tên môn thi đua ('@don' = cách mời khách, đo bằng số đơn) · sl 1 = đếm cái · so = mục tiêu 14 ngày · kem = người dạy ('' = quản lý)
-- st: dang đang kèm | cho hết 14 ngày, chưa đạt, chờ quản lý quyết | dat đạt mục tiêu | tiep chưa đạt, đã mở vòng sau | thoi quản lý kết thúc | huy
-- goc = nhịp bán trước khi kèm · buoi = [{ngay, at, by, diem[5], ly[], day, luyen}] · kq = số đo thay đổi (kem.js doThayDoi), tính lại mỗi khi có ảnh cá nhân mới
CREATE TABLE IF NOT EXISTS kem (id TEXT PRIMARY KEY, nv TEXT NOT NULL, ma TEXT NOT NULL, mon TEXT NOT NULL, n TEXT NOT NULL, sl INTEGER NOT NULL DEFAULT 0, tu TEXT NOT NULL, den TEXT NOT NULL, kem TEXT NOT NULL DEFAULT '', so REAL NOT NULL, vong INTEGER NOT NULL DEFAULT 1, st TEXT NOT NULL DEFAULT 'dang', goc TEXT NOT NULL DEFAULT '{}', buoi TEXT NOT NULL DEFAULT '[]', kq TEXT NOT NULL DEFAULT '{}', at INTEGER NOT NULL, ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS kem_st ON kem(st, den);
CREATE INDEX IF NOT EXISTS kem_nv ON kem(nv, at);
