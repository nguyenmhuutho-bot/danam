-- Tờ rơi chạy riêng trong app (4.64.0)
-- Dữ liệu bản đồ (đường, mái nhà, tuyến): nén brotli rồi base64, cắt khúc; nạp bằng app/tools/toroi-bando.mjs, máy đọc qua GET /api/trmap
CREATE TABLE IF NOT EXISTS tr_map (f TEXT NOT NULL, i INTEGER NOT NULL, b TEXT NOT NULL, PRIMARY KEY (f, i)) WITHOUT ROWID;
-- Dấu vân tay ảnh, để dò ảnh trùng mà không đọc hết ảnh cũ. k: 0..6 + khúc dHash (7 khúc, ảnh lệch ≤ 6 bit luôn trùng ít nhất 1 khúc) · m + md5 · q + mã hàng đợi
CREATE TABLE IF NOT EXISTS tr_fp (k TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY (k, id)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS tr_lead_phone ON tr_doc(json_extract(d,'$.phone')) WHERE col='lead';
CREATE INDEX IF NOT EXISTS tr_lead_staff ON tr_doc(json_extract(d,'$.staffId')) WHERE col='lead';
-- Các khoá vân tay tính từ dữ liệu ảnh (cùng cách với fpKeys trong src/toroi.js); dùng 1 lần cho ảnh cũ + ảnh chép từ Sheet
CREATE VIEW IF NOT EXISTS tr_fp_nguon AS
  SELECT c.key || substr(json_extract(p.d,'$.h'), json_extract(c.value,'$[0]'), json_extract(c.value,'$[1]')) k, p.id FROM tr_doc p, json_each('[[1,2],[3,2],[5,2],[7,2],[9,2],[11,3],[14,3]]') c
    WHERE p.col='photos' AND p.d IS NOT NULL AND length(json_extract(p.d,'$.h'))=16
  UNION ALL SELECT 'm' || json_extract(d,'$.md5'), id FROM tr_doc WHERE col='photos' AND d IS NOT NULL AND json_extract(d,'$.md5')<>''
  UNION ALL SELECT 'q' || json_extract(d,'$.qid'), id FROM tr_doc WHERE col='photos' AND d IS NOT NULL AND json_extract(d,'$.qid')<>'';
INSERT OR IGNORE INTO tr_fp(k,id) SELECT k,id FROM tr_fp_nguon;
