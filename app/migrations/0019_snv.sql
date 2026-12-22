-- Sổ nhắc việc (4.31.0): NV tự tạo việc phải nhớ với khách, app nhắc theo ca. PG không dùng. Khác "Việc định kỳ" (dk, quản lý giao).
-- loai: km nợ khuyến mãi | gia bao giá | hen khách hẹn mua | hang chờ hàng về | bh bảo hành, đổi trả | khac
-- ngay = hạn YYYY-MM-DD (không dời được), tu = ngày xuất của bao giá · st: mo | xong | huy · kq (bao giá): khong | giam, tien = số tiền đã hoàn khách
-- nhac = đã nhắc các mốc tới hết ngày này · anh = id ảnh hoàn tất (Drive, không chia sẻ công khai) · ls = lịch sử
CREATE TABLE IF NOT EXISTS snv (id TEXT PRIMARY KEY, loai TEXT NOT NULL, nv TEXT NOT NULL, mdh TEXT NOT NULL DEFAULT '', ten TEXT NOT NULL DEFAULT '', sdt TEXT NOT NULL DEFAULT '', nd TEXT NOT NULL DEFAULT '', ghi TEXT NOT NULL DEFAULT '', ngay TEXT NOT NULL, tu TEXT NOT NULL DEFAULT '', st TEXT NOT NULL DEFAULT 'mo', kq TEXT NOT NULL DEFAULT '', tien INTEGER NOT NULL DEFAULT 0, anh TEXT NOT NULL DEFAULT '[]', tao INTEGER NOT NULL, by_ TEXT NOT NULL, xong INTEGER NOT NULL DEFAULT 0, nhac TEXT NOT NULL DEFAULT '', ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS snv_st ON snv(st, xong);
CREATE INDEX IF NOT EXISTS snv_nv ON snv(nv, st, xong);
CREATE INDEX IF NOT EXISTS snv_mdh ON snv(mdh);
-- ảnh đã tải lên: chỉ nhận id có trong bảng này, xem ảnh qua máy chủ app
CREATE TABLE IF NOT EXISTS snv_anh (id TEXT PRIMARY KEY, by_ TEXT NOT NULL, at INTEGER NOT NULL);
