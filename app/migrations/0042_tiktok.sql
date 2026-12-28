-- TikTok nhân viên nộp (src/tiktok.js): kênh, nội dung, giờ đăng gốc của từng link + ảnh bìa thu nhỏ
CREATE TABLE IF NOT EXISTS tt_nop (
  day TEXT NOT NULL, name TEXT NOT NULL, link TEXT NOT NULL, vid TEXT, acc TEXT, nick TEXT, kieu TEXT, luc INTEGER, mota TEXT,
  at INTEGER NOT NULL, lan INTEGER NOT NULL DEFAULT 0, loi TEXT, PRIMARY KEY (day, name)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS tt_nop_vid ON tt_nop(vid) WHERE vid IS NOT NULL;
CREATE TABLE IF NOT EXISTS tt_anh (vid TEXT PRIMARY KEY, d TEXT NOT NULL, at INTEGER NOT NULL);
