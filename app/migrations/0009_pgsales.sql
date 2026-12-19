-- Báo cáo bán hàng PG trong app (20/12, thay GAS "DATA PG"): mỗi dòng 1 sản phẩm của đơn
CREATE TABLE IF NOT EXISTS pg_don (
  ma TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, day TEXT NOT NULL, pg TEXT NOT NULL, nv TEXT, loai TEXT NOT NULL,
  nhom TEXT, ten TEXT, gia INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ma, n)
);
CREATE INDEX IF NOT EXISTS pg_don_day ON pg_don(day);
CREATE INDEX IF NOT EXISTS pg_don_pg ON pg_don(pg, day);
