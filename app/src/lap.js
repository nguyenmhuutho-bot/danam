// Nhắc lặp lại (4.99.7, anh yêu cầu): bạn nào đã bấm Hoàn tất tin nhắc của 1 việc thì thôi nhắc bạn đó, chỉ nhắc tiếp bạn chưa bấm.
// Tin nhắc mới: thêm lap: '<việc>:<mã hoặc ngày>' vào notify(). moi: 1 = vừa giao việc mới, tính lại từ đầu. Bảng nlap + cột notifs.lap (migration 0040).
// KHÔNG gắn lap cho: tiền đang giữ, công nợ, Quỹ ST, tin nhắn khách, tin quản lý bấm Nhắc bằng tay.
/** Các cặp 'tên|khoá' đã bấm Hoàn tất. Lỗi thì coi như chưa ai bấm (thà nhắc dư) */
export async function lapDa(db, keys) {
  if (!keys.length) return new Set();
  try { return new Set(((await db.prepare('SELECT lap,who FROM nlap WHERE lap IN (SELECT value FROM json_each(?))').bind(JSON.stringify(keys)).all()).results || []).map(r => r.who + '|' + r.lap)); } catch (e) { console.warn('lap', e && e.message); return new Set(); }
}
/** Ghi / bỏ dấu Hoàn tất khi bấm ở hộp Thông báo */
export async function lapGhi(db, lap, who, undo) {
  const K = JSON.stringify(String(lap || '').split('|').filter(Boolean)); if (K === '[]') return;
  if (undo) await db.prepare('DELETE FROM nlap WHERE who=? AND lap IN (SELECT value FROM json_each(?))').bind(who, K).run();
  else await db.prepare('INSERT OR REPLACE INTO nlap(lap,who,at) SELECT value,?,? FROM json_each(?)').bind(who, Date.now(), K).run();
}
