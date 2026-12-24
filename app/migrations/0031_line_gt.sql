-- Bot LINE 4.66.0: yêu cầu giải trình / phản hồi. gt = 1 lần yêu cầu, gtn = từng người phải trả lời.
-- line_gt.st: 0 đang mở, 1 đã đóng · line_gtn.st: 0 chưa trả lời, 1 đã trả lời, 2 bỏ qua, 3 đã ghi lỗi · due rỗng = không đặt hạn
CREATE TABLE IF NOT EXISTS line_gt (id INTEGER PRIMARY KEY AUTOINCREMENT, chat TEXT NOT NULL, by TEXT NOT NULL DEFAULT '', byid TEXT NOT NULL DEFAULT '', nd TEXT NOT NULL, due TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, st INTEGER NOT NULL DEFAULT 0, mids TEXT NOT NULL DEFAULT '[]');
CREATE INDEX IF NOT EXISTS i_line_gt ON line_gt (chat, st);
CREATE TABLE IF NOT EXISTS line_gtn (gt INTEGER NOT NULL, staff TEXT NOT NULL, st INTEGER NOT NULL DEFAULT 0, txt TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gt, staff)) WITHOUT ROWID;
