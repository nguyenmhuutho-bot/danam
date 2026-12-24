-- Cam kết doanh thu, thi đua (4.53.0, chạy từ 01/01/2027). Mỗi tuần 2 kỳ: thứ 2 → thứ 5, thứ 6 → chủ nhật. ky = ngày đầu kỳ, den = ngày cuối kỳ.
-- yeu: dt yếu doanh thu | td yếu thi đua | ca cả hai · goi = gợi ý + mức thấp nhất lúc mở kỳ (JSON) · han = hạn gửi (ms)
-- st: cho chưa gửi | ql chờ quản lý đặt số | gui đã chốt số | dat | truot | mien · dt = triệu cam kết (NULL = không cam kết doanh thu) · mon = [{t,sl,so}] · auto = 1 app chốt thay vì quá hạn, 2 quản lý đặt
-- kq = kết quả lúc chấm (JSON) · lan = số lần chưa đạt trong tháng sau khi chấm (đạt thì bớt 1) · ls = lịch sử
CREATE TABLE IF NOT EXISTS ck (ky TEXT NOT NULL, nv TEXT NOT NULL, ma TEXT NOT NULL, den TEXT NOT NULL, yeu TEXT NOT NULL, goi TEXT NOT NULL DEFAULT '{}', han INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT 'cho', dt REAL, mon TEXT NOT NULL DEFAULT '[]', viec TEXT NOT NULL DEFAULT '[]', ly TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, auto INTEGER NOT NULL DEFAULT 0, kq TEXT NOT NULL DEFAULT '{}', lan INTEGER NOT NULL DEFAULT 0, ls TEXT NOT NULL DEFAULT '', PRIMARY KEY (ky, nv)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ck_nv ON ck(nv, ky);
CREATE INDEX IF NOT EXISTS ck_st ON ck(st, den);
-- Việc xử lý khi chưa đạt. muc: 1 gặp quản lý | 2 roadshow độc lập tìm khách | 3 tăng ca quan sát
-- st: mo chờ quản lý | lai chờ gặp lại giữa kỳ | giao NV đang làm | goi NV gọi lại khách | nop chờ quản lý xác nhận | xong | huy · d = nội dung (JSON) · ngay = ngày phải làm
CREATE TABLE IF NOT EXISTS ck_xl (id TEXT PRIMARY KEY, ky TEXT NOT NULL, nv TEXT NOT NULL, muc INTEGER NOT NULL, lan INTEGER NOT NULL, st TEXT NOT NULL DEFAULT 'mo', ngay TEXT NOT NULL DEFAULT '', d TEXT NOT NULL DEFAULT '{}', at INTEGER NOT NULL, ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS ck_xl_nv ON ck_xl(nv, at);
CREATE INDEX IF NOT EXISTS ck_xl_st ON ck_xl(st, ngay);
-- NV chốt số trước khi về: dt tự khai (triệu), moi = số khách đã mời, ly = vì sao thiếu
CREATE TABLE IF NOT EXISTS ck_ngay (nv TEXT NOT NULL, day TEXT NOT NULL, dt REAL NOT NULL DEFAULT 0, moi INTEGER NOT NULL DEFAULT 0, ly TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, PRIMARY KEY (nv, day)) WITHOUT ROWID;
-- Lũy kế từng NV "đến hết ngày" (chép từ Dashboard mỗi lần up ảnh cá nhân) để biết bán được bao nhiêu trong kỳ. ma = '' là số siêu thị. Giữ 100 ngày.
CREATE TABLE IF NOT EXISTS ck_luy (ma TEXT NOT NULL, day TEXT NOT NULL, d TEXT NOT NULL, PRIMARY KEY (ma, day)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ck_luy_d ON ck_luy(day);
CREATE TABLE IF NOT EXISTS ck_anh (id TEXT PRIMARY KEY, by_ TEXT NOT NULL, at INTEGER NOT NULL);
