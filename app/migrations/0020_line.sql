-- Bot LINE trong app (4.32.0). Chỉ mang sang phần ghép tên / nhóm; không chép tin, thông báo, tương tác cũ.
CREATE TABLE IF NOT EXISTS line_user (uid TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', pic TEXT NOT NULL DEFAULT '', staff TEXT NOT NULL DEFAULT '', perm INTEGER NOT NULL DEFAULT 0, first INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS line_chat (id TEXT PRIMARY KEY, type TEXT NOT NULL DEFAULT 'group', name TEXT NOT NULL DEFAULT '', last INTEGER NOT NULL DEFAULT 0, block INTEGER NOT NULL DEFAULT 0, test INTEGER NOT NULL DEFAULT 0, tt INTEGER NOT NULL DEFAULT 0, ttrep INTEGER NOT NULL DEFAULT 0, tbrep INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS line_mem (chat TEXT NOT NULL, uid TEXT NOT NULL, inn INTEGER NOT NULL DEFAULT 1, ex INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (chat, uid)) WITHOUT ROWID;
-- Tương tác: chỉ đếm số tin theo ngày, không lưu nội dung
CREATE TABLE IF NOT EXISTS line_tt (day TEXT NOT NULL, chat TEXT NOT NULL, uid TEXT NOT NULL, ty TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, chat, uid, ty)) WITHOUT ROWID;
-- Thông báo có nút "Đã nắm"
CREATE TABLE IF NOT EXISTS line_tb (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, n INTEGER NOT NULL, hm TEXT NOT NULL, chat TEXT NOT NULL, by TEXT NOT NULL DEFAULT '', byid TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, need TEXT NOT NULL DEFAULT '[]', due TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'all', del TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS i_line_tb_day ON line_tb (day);
CREATE INDEX IF NOT EXISTS i_line_tb_due ON line_tb (due);
CREATE TABLE IF NOT EXISTS line_dn (tb INTEGER NOT NULL, uid TEXT NOT NULL, day TEXT NOT NULL, hm TEXT NOT NULL, st TEXT NOT NULL, PRIMARY KEY (tb, uid)) WITHOUT ROWID;
-- Báo cáo công việc (#leadngay, #hinhanh, #kho, #thungan…)
CREATE TABLE IF NOT EXISTS line_bc (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, hm TEXT NOT NULL, ty TEXT NOT NULL, label TEXT NOT NULL, staff TEXT NOT NULL DEFAULT '', line TEXT NOT NULL DEFAULT '', uid TEXT NOT NULL, chat TEXT NOT NULL, text TEXT NOT NULL, del TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS i_line_bc_day ON line_bc (day);
-- Việc theo dõi: 'bb' nộp biên bản XLKL · 'giao' việc giao bằng #giao. done: 0 đang chờ, 1 xong, 2 huỷ. nh: 1 đã nhắc, 2 đã báo quá hạn
CREATE TABLE IF NOT EXISTS line_viec (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, staff TEXT NOT NULL, by TEXT NOT NULL DEFAULT '', byid TEXT NOT NULL DEFAULT '', chat TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, due TEXT NOT NULL, at INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, donet TEXT NOT NULL DEFAULT '', files TEXT NOT NULL DEFAULT '[]', nid INTEGER NOT NULL DEFAULT 0, nh INTEGER NOT NULL DEFAULT 0, vp INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS i_line_viec ON line_viec (done, due);
-- Nhớ tạm: chống trùng tin, chờ ảnh, giãn cách lệnh (het = hết hạn, ms)
CREATE TABLE IF NOT EXISTS line_tam (k TEXT PRIMARY KEY, v TEXT NOT NULL DEFAULT '', het INTEGER NOT NULL) WITHOUT ROWID;

-- Ghép tài khoản LINE ↔ nhân viên, quyền ra lệnh
INSERT OR IGNORE INTO line_user (uid, name, pic, staff, perm)
  SELECT json_extract(c,'$[0]'), COALESCE(json_extract(c,'$[1]'),''), COALESCE(json_extract(c,'$[2]'),''), COALESCE(json_extract(c,'$[3]'),''),
    CASE WHEN lower(CAST(COALESCE(json_extract(c,'$[4]'),'') AS TEXT)) IN ('1','true','x') THEN 1 ELSE 0 END
  FROM rows WHERE sheet='LineUsers' AND json_extract(c,'$[0]') LIKE 'U%';
-- Nhóm
INSERT OR IGNORE INTO line_chat (id, type, name)
  SELECT json_extract(e.value,'$.id'), COALESCE(json_extract(e.value,'$.type'),'group'), COALESCE(json_extract(e.value,'$.name'),'')
  FROM props p, json_each(p.v) e WHERE p.k='LINE_CHATS';
UPDATE line_chat SET
  tt = COALESCE((SELECT json_extract(e.value,'$.tt') FROM props p, json_each(p.v) e WHERE p.k='TB_ROOMS' AND e.key=line_chat.id), 0),
  ttrep = COALESCE((SELECT json_extract(e.value,'$.tt') AND json_extract(e.value,'$.ttRep.on') FROM props p, json_each(p.v) e WHERE p.k='TB_ROOMS' AND e.key=line_chat.id), 0),
  tbrep = COALESCE((SELECT json_extract(e.value,'$.tb')<>'off' FROM props p, json_each(p.v) e WHERE p.k='TB_ROOMS' AND e.key=line_chat.id), 0)
  WHERE type<>'user';
-- Thành viên từng nhóm
INSERT OR IGNORE INTO line_mem (chat, uid, inn, ex)
  SELECT json_extract(c,'$[0]'), json_extract(c,'$[1]'),
    CASE WHEN lower(CAST(COALESCE(json_extract(c,'$[4]'),'true') AS TEXT)) IN ('0','false') THEN 0 ELSE 1 END,
    CASE WHEN lower(CAST(COALESCE(json_extract(c,'$[5]'),'') AS TEXT)) IN ('1','true','x') OR lower(CAST(COALESCE(json_extract(c,'$[6]'),'') AS TEXT)) IN ('1','true','x') THEN 1 ELSE 0 END
  FROM rows WHERE sheet='ThanhVienRoom' AND json_extract(c,'$[1]') LIKE 'U%';
