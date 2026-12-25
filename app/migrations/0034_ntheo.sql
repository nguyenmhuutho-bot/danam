-- Theo dõi tin (4.81): mỗi dòng = 1 tin gửi cho 1 nhân viên. Không phụ thuộc notifs (thẻ tin có thể bị xoá, gộp).
-- gui: NULL không rõ (tin cũ) · 0 máy chưa bật thông báo · 1 đã gửi tới điện thoại · -1 gửi lỗi | hien = điện thoại báo đã hiện | xem = đã đọc
CREATE TABLE IF NOT EXISTS ntheo (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nid INTEGER NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL,
  kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT, r TEXT, gui INTEGER, hien INTEGER, xem INTEGER, xong INTEGER,
  lan INTEGER NOT NULL DEFAULT 1, cuoi INTEGER
);
CREATE INDEX IF NOT EXISTS ntheo_who ON ntheo(who, at);
CREATE INDEX IF NOT EXISTS ntheo_nid ON ntheo(nid, who);
CREATE INDEX IF NOT EXISTS ntheo_kind ON ntheo(kind, at);
CREATE INDEX IF NOT EXISTS ntheo_at ON ntheo(at);
CREATE UNIQUE INDEX IF NOT EXISTS ntheo_r ON ntheo(r);
CREATE TRIGGER IF NOT EXISTS ntheo_i AFTER INSERT ON nstat WHEN NEW.who<>'@admin' BEGIN UPDATE ntheo SET xem=COALESCE(xem,NEW.seen,NEW.done), xong=NEW.done WHERE nid=NEW.nid AND who=NEW.who AND nid>0; END;
CREATE TRIGGER IF NOT EXISTS ntheo_u AFTER UPDATE ON nstat WHEN NEW.who<>'@admin' BEGIN UPDATE ntheo SET xem=COALESCE(xem,NEW.seen,NEW.done), xong=NEW.done WHERE nid=NEW.nid AND who=NEW.who AND nid>0; END;
-- Tin còn trong hộp thư: chép lại cho có lịch sử
INSERT INTO ntheo(nid,who,at,kind,title,body,xem,xong)
SELECT n.id,p.name,n.at,n.kind,n.title,substr(n.body,1,600),COALESCE(st.seen,st.done),st.done
FROM notifs n JOIN (SELECT DISTINCT name FROM sessions WHERE role='staff' AND name IS NOT NULL
  AND name NOT IN (SELECT json_extract(j.value,'$.n') FROM kv, json_each(kv.v) j WHERE kv.k='tk_ql')) p
  ON (n.to_staff='*' OR n.to_staff LIKE '%|' || p.name || '|%')
LEFT JOIN nstat st ON st.nid=n.id AND st.who=p.name
WHERE NOT EXISTS (SELECT 1 FROM ntheo);
