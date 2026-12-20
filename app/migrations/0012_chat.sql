-- Tin nhắn khách (20/12, app 4.3.0): Fanpage Facebook (Messenger) + Zalo OA chung 1 hộp thư.
-- chat_conv: 1 khách = 1 dòng (id = 'fb:<PSID>' | 'zl:<user_id>'). wait_since = lúc khách bắt đầu chờ (NULL = đã trả lời).
CREATE TABLE IF NOT EXISTS chat_conv (
  id TEXT PRIMARY KEY, src TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, avatar TEXT,
  last_at INTEGER, last_text TEXT, last_dir TEXT, last_in INTEGER, wait_since INTEGER,
  unread INTEGER NOT NULL DEFAULT 0, assignee TEXT, st TEXT NOT NULL DEFAULT 'open',
  r1 INTEGER NOT NULL DEFAULT 0, r2 INTEGER NOT NULL DEFAULT 0, pushed INTEGER NOT NULL DEFAULT 0, away_at INTEGER NOT NULL DEFAULT 0,
  note TEXT, phone TEXT, created INTEGER
);
CREATE INDEX IF NOT EXISTS chat_conv_last ON chat_conv(last_at);
CREATE INDEX IF NOT EXISTS chat_conv_wait ON chat_conv(wait_since);
-- chat_msg: từng tin. dir in = khách gửi, out = cửa hàng gửi (by = tên NV; 'Fanpage' / 'Zalo OA' = trả lời từ nơi khác; 'Tự động').
CREATE TABLE IF NOT EXISTS chat_msg (
  id INTEGER PRIMARY KEY AUTOINCREMENT, conv TEXT NOT NULL, mid TEXT UNIQUE, dir TEXT NOT NULL,
  text TEXT, att TEXT, at INTEGER NOT NULL, by_ TEXT
);
CREATE INDEX IF NOT EXISTS chat_msg_conv ON chat_msg(conv, id);
