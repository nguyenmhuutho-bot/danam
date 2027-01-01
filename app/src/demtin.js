// Số đỏ thông báo nhớ sẵn (4.113.0, 30/12, anh duyệt để giảm lượt đọc D1): bảng ndem + trigger ở migrations/0045.
// Trigger tự xoá số cũ khi có tin mới, tin bị xoá, người đó xem tin, nên chỗ nào ghi notifs / nstat cũng KHÔNG phải làm gì thêm. Thử: node app/tools/thu-demtin.mjs
export const SONG = 10 * 60e3, HAN = 7 * 864e5;   // 4.122.1: chỉ đếm tin 7 ngày, bằng đúng phần hộp thư mở sẵn
/** Mã tin ngay trước mốc giờ (?): dò tin từ mã này trở lên, không quét cả bảng */
export const MOC = '(SELECT id FROM notifs WHERE at<=? ORDER BY at DESC LIMIT 1)';
/** v = {where, args} (visibleSql) → {n: số đỏ, m: tin chưa xem kể cả tin chỉ nằm trong app, at: lúc đếm = số bản của hộp thư, còn nguyên là chưa có gì đổi} */
export async function demTin(db, v, who, rid, t = Date.now()) {
  rid = Number(rid) || 0;
  const DEM = 'COALESCE(SUM(im IS NULL),0) n, COUNT(*) m FROM notifs WHERE id>MAX(?,IFNULL(' + MOC + ',0)) AND at>? AND ' + v.where + ' AND id NOT IN (SELECT nid FROM nstat WHERE who=? AND seen IS NOT NULL)', A = [rid, t - HAN, t - HAN, ...v.args, who];
  try {
    const c = await db.prepare('SELECT n,m,at FROM ndem WHERE who=? AND rid=? AND at>?').bind(who, rid, t - SONG).first(); if (c) return c;
    // đếm và cất trong CÙNG 1 câu: không có khe hở để tin mới chen vào giữa
    const r = await db.prepare('INSERT OR REPLACE INTO ndem(who,rid,at,n,m) SELECT ?,?,?,' + DEM + ' RETURNING n,m,at').bind(who, rid, t, ...A).first(); if (r) return r;
  } catch (e) { console.error('ndem', e && e.message); }
  return (await db.prepare('SELECT ' + DEM).bind(...A).first()) || { n: 0, m: 0 };
}
