-- 4.79.0: cài đặt + trạng thái dùng chung của các máy chạy tiện ích Chrome 58250 (m = máy ghi lần cuối)
CREATE TABLE IF NOT EXISTS cvql_kho (k TEXT PRIMARY KEY, v TEXT NOT NULL, m TEXT NOT NULL DEFAULT '', rev INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS cvql_kho_rev ON cvql_kho(rev);
