-- Jobcard (4.101.0): máy khách gửi sửa phải trả lại + máy tới hạn thanh lý, đọc từ 2 Google Sheet của hệ thống (link ở kv jc_cfg, không ghi trong code).
-- id = loai_mã · loai: tra cần trả khách | tl hàng tới hạn thanh lý · st: '' cần xử lý | hen khách chưa nhận | xong | het không còn trong sheet
-- kq = đã chọn gì (tra | hen | kho | huy | khac) · nv = quản lý giao riêng cho ai ('' = ai làm cũng được) · by_, at = ai chọn, lúc nào · dau = app thấy lần đầu
CREATE TABLE IF NOT EXISTS jc (id TEXT PRIMARY KEY, loai TEXT NOT NULL, ma TEXT NOT NULL, lc TEXT NOT NULL DEFAULT '', sp TEXT NOT NULL DEFAULT '', imei TEXT NOT NULL DEFAULT '', nd TEXT NOT NULL DEFAULT '', phi INTEGER NOT NULL DEFAULT 0, lan TEXT NOT NULL DEFAULT '', st TEXT NOT NULL DEFAULT '', kq TEXT NOT NULL DEFAULT '', nv TEXT NOT NULL DEFAULT '', by_ TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, ghi TEXT NOT NULL DEFAULT '', bill TEXT NOT NULL DEFAULT '', anh TEXT NOT NULL DEFAULT '[]', dau INTEGER NOT NULL, ls TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS jc_st ON jc(st, at);
-- ảnh đã tải lên: chỉ nhận id có trong bảng này, xem qua máy chủ app
CREATE TABLE IF NOT EXISTS jc_anh (id TEXT PRIMARY KEY, by_ TEXT NOT NULL, at INTEGER NOT NULL);
