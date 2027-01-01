-- Phiếu mua hàng trong app (coupon giờ vàng). Mã chỉ nằm trong D1, không đưa vào repo.
-- st: '' còn trong kho · 'lay' đã cấp cho đơn · 'dung' bị báo đã dùng (khoá hẳn). het = 06:00 thứ 2 sau ngày của mã (ms).
CREATE TABLE IF NOT EXISTS pmh (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ma TEXT NOT NULL UNIQUE, loai TEXT NOT NULL, ngay TEXT NOT NULL, stt INTEGER NOT NULL DEFAULT 0,
  het INTEGER NOT NULL, gia INTEGER NOT NULL DEFAULT 0, st TEXT NOT NULL DEFAULT '', nv TEXT NOT NULL DEFAULT '', don TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pmh_het ON pmh(het, loai, st);
CREATE INDEX IF NOT EXISTS pmh_at ON pmh(at);
CREATE UNIQUE INDEX IF NOT EXISTS pmh_don ON pmh(don, loai) WHERE st='lay';
-- Nhật ký: viec = lay / hoan / dung
CREATE TABLE IF NOT EXISTS pmh_ls (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, pid INTEGER NOT NULL, viec TEXT NOT NULL, nv TEXT NOT NULL, by_ TEXT NOT NULL, don TEXT NOT NULL DEFAULT '', ghi TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS pmh_ls_at ON pmh_ls(at);
