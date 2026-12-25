-- Bot LINE 4.89: "trễ thì ghi lỗi" đi kèm yêu cầu giải trình / việc giao. phat: 0 không · 1 tới hạn mà chưa xong thì tự ghi lỗi · 2 đã ghi
ALTER TABLE line_gt ADD COLUMN phat INTEGER NOT NULL DEFAULT 0;
ALTER TABLE line_viec ADD COLUMN phat INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS i_line_gt_phat ON line_gt (due) WHERE phat=1;
CREATE INDEX IF NOT EXISTS i_line_viec_phat ON line_viec (due) WHERE phat=1;
