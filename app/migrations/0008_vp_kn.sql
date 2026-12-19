-- Khiếu nại vi phạm (20/12): NV ghi lý do → ADMIN chấp nhận (huỷ vi phạm) / từ chối kèm trả lời
CREATE TABLE IF NOT EXISTS vp_kn (
  id INTEGER PRIMARY KEY AUTOINCREMENT, vid INTEGER NOT NULL, row_id INTEGER NOT NULL, name TEXT NOT NULL,
  reason TEXT NOT NULL, img TEXT, at INTEGER NOT NULL, st TEXT NOT NULL DEFAULT 'cho', reply TEXT, reply_at INTEGER
);
CREATE INDEX IF NOT EXISTS vp_kn_name ON vp_kn(name);
CREATE INDEX IF NOT EXISTS vp_kn_st ON vp_kn(st);
