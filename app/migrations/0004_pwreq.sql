-- Yêu cầu đặt lại mật khẩu (NV bấm "Quên mật khẩu? Báo Quản lý", ADMIN duyệt)
CREATE TABLE IF NOT EXISTS pwreq (
  name TEXT PRIMARY KEY,      -- tên NV
  at INTEGER NOT NULL,        -- lúc gửi (ms)
  st INTEGER NOT NULL DEFAULT 0,  -- 0 chờ · 1 đã duyệt · 2 từ chối
  tok TEXT,                   -- mã máy gửi (để máy đó xem kết quả)
  done_at INTEGER
);
