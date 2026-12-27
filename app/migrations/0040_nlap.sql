-- 4.99.7: nhân viên bấm Hoàn tất 1 tin nhắc thì các lượt nhắc sau của đúng việc đó không gửi cho bạn ấy nữa (src/lap.js).
-- notifs.lap = khoá việc, nhiều khoá cách nhau bằng dấu | (VD 'phep:2026-12', 'cv:sang:2027-01-05'). nlap = ai đã bấm Hoàn tất việc nào (giữ riêng vì tin cũ hay bị gỡ).
ALTER TABLE notifs ADD COLUMN lap TEXT;
CREATE TABLE IF NOT EXISTS nlap (lap TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (lap, who)) WITHOUT ROWID;
