-- 4.106: thông báo gọn. im = 1: tin chỉ nằm trong app, điện thoại không reo. ngom = hàng chờ gom tin nhắc của từng người (src/gomgui.js)
ALTER TABLE notifs ADD COLUMN im INTEGER;
CREATE TABLE IF NOT EXISTS ngom (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, d TEXT NOT NULL, k TEXT NOT NULL, who TEXT NOT NULL, t TEXT NOT NULL, h TEXT, title TEXT, body TEXT, url TEXT, kind TEXT, lap TEXT);
CREATE INDEX IF NOT EXISTS ngom_d ON ngom(d);
