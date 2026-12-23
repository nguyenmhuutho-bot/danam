-- Trạm in (4.43.0): máy tính nối máy in mở trang /tram, nhận lệnh in popup từ app.
-- khoa = SHA-256 của mã giữ trong máy trạm · ma = mã 6 số chờ ghép ('' = đã ghép) · td = 1 tự in, 0 phải bấm In ở máy tính
CREATE TABLE IF NOT EXISTS in_tram (id INTEGER PRIMARY KEY AUTOINCREMENT, ten TEXT NOT NULL DEFAULT '', khoa TEXT NOT NULL UNIQUE, ma TEXT NOT NULL DEFAULT '', td INTEGER NOT NULL DEFAULT 0, by TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS i_in_tram_ma ON in_tram (ma);
-- st: 0 chờ · 1 máy tính đã nhận · 2 đã đưa ra máy in · 3 lỗi · 4 quá hạn. d = nội dung in {o, ds}
CREATE TABLE IF NOT EXISTS in_lenh (id INTEGER PRIMARY KEY AUTOINCREMENT, tram INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, up INTEGER NOT NULL DEFAULT 0, st INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL, t INTEGER NOT NULL, ten TEXT NOT NULL DEFAULT '', d TEXT NOT NULL, err TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS i_in_lenh ON in_lenh (tram, st, id);
