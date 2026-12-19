-- Bản 4 (20/12): việc định kỳ (dk = mẫu, dk_do = NV nộp), ghi nhận NV (gn = theo dõi khắc phục), báo cáo chờ gửi khi vào ca (b4_hold).
CREATE TABLE IF NOT EXISTS dk (id INTEGER PRIMARY KEY AUTOINCREMENT, d TEXT NOT NULL DEFAULT '{}', on_ INTEGER NOT NULL DEFAULT 1, at INTEGER);
CREATE TABLE IF NOT EXISTS dk_do (tid INTEGER NOT NULL, day TEXT NOT NULL, name TEXT NOT NULL, at INTEGER, note TEXT, files TEXT, PRIMARY KEY (tid, day, name));
CREATE TABLE IF NOT EXISTS gn (id INTEGER PRIMARY KEY AUTOINCREMENT, vid INTEGER, name TEXT NOT NULL, loi TEXT, muc TEXT, note TEXT, due TEXT, need_img INTEGER DEFAULT 0, st TEXT DEFAULT '', fix_note TEXT, fix_files TEXT, fix_at INTEGER, by_ TEXT, at INTEGER);
CREATE INDEX IF NOT EXISTS gn_name ON gn(name);
CREATE TABLE IF NOT EXISTS b4_hold (id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, kind TEXT, title TEXT, body TEXT, url TEXT, at INTEGER);
