// Lớp nền thay cho các dịch vụ của GAS: Script Properties → bảng props, các tab Sheet → bảng rows.
export const APP_TITLE = '58250 - AI';
export const TZ = 'Asia/Ho_Chi_Minh';
export const KEEP_DAYS = 7;
export const CLEAN_MAX_IMAGES = 5;
export const SHARE_MAX_IMAGES = 60;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const TASK_KEYS = ['sang', 'chieu', 'vesinh', 'tiktok'];
export const PHOTO_TASKS = ['sang', 'chieu', 'vesinh'];
export const SHIFT_KEYS = ['sang', 'chieu'];
export const POST_HIDE_MIN = 23 * 60;
export const DEFAULT_TASKS = {
  sang:   { label: 'Share ca sáng',  open: '09:00', deadline: '12:00' },
  chieu:  { label: 'Share ca chiều', open: '13:30', deadline: '17:00' },
  vesinh: { label: 'Vệ sinh',        open: '07:30', deadline: '22:00' },
  tiktok: { label: 'Báo cáo TikTok', open: '07:30', deadline: '22:00' }
};
export const STK_FREE_ = ['vesinh', 'tiktok'];   // 🏬 PG làm ST khác: chỉ share sáng/chiều, miễn vệ sinh + TikTok
/** Bạn này được miễn việc k hôm đó: làm ST khác (stk), hoặc được miễn riêng (props MIEN {tên: ['tiktok']}, gắn vào r.mien). */
export const mienViec_ = (r, k) => !!r && ((!!r.stk && STK_FREE_.indexOf(k) >= 0) || (r.mien || []).indexOf(k) >= 0);

export class UserErr extends Error {}
export const fail = msg => { throw new UserErr(msg); };

/** Ngữ cảnh 1 lượt gọi: đọc cấu hình 1 lần, ghi thẳng vào D1. */
export class Ctx {
  constructor(env, sess) { this.env = env; this.db = env.DB; this.sess = sess || null; this._p = null; this.after = []; }

  async props() {
    if (!this._p) {
      const r = await this.db.prepare("SELECT k,v FROM props WHERE k NOT LIKE 'HEAD:%'").all();
      this._p = {};
      (r.results || []).forEach(x => { this._p[x.k] = x.v; });
    }
    return this._p;
  }
  async prop(k) { const p = await this.props(); return k in p ? p[k] : null; }
  async jsonProp(k, def) {
    const v = await this.prop(k);
    if (!v) return def;
    try { return JSON.parse(v); } catch (e) { return def; }
  }
  async setProp(k, v) {
    const p = await this.props(); p[k] = String(v);
    await this.db.prepare('INSERT INTO props(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, String(v)).run();
  }
  async delProp(k) {
    const p = await this.props(); delete p[k];
    await this.db.prepare('DELETE FROM props WHERE k=?').bind(k).run();
  }

  /** Các hàng của 1 tab. o: { d: ngày, from, to (theo cột d), order: 'id' } → [{id, c:[...]}] */
  async rows(sheet, o = {}) {
    let sql = 'SELECT id,c FROM rows WHERE sheet=?';
    const a = [sheet];
    if (o.d) { sql += ' AND d=?'; a.push(o.d); }
    if (o.from) { sql += ' AND d>=?'; a.push(o.from); }
    if (o.to) { sql += ' AND d<=?'; a.push(o.to); }
    sql += ' ORDER BY id';
    const r = await this.db.prepare(sql).bind(...a).all();
    return (r.results || []).map(x => ({ id: x.id, c: JSON.parse(x.c) }));
  }
  async append(sheet, c, d) {
    const r = await this.db.prepare('INSERT INTO rows(sheet,d,c) VALUES(?,?,?)').bind(sheet, d || '', JSON.stringify(c)).run();
    return r.meta.last_row_id;
  }
  async update(id, c, d) {
    if (d === undefined) await this.db.prepare('UPDATE rows SET c=? WHERE id=?').bind(JSON.stringify(c), id).run();
    else await this.db.prepare('UPDATE rows SET c=?, d=? WHERE id=?').bind(JSON.stringify(c), d, id).run();
  }
  async del(id) { await this.db.prepare('DELETE FROM rows WHERE id=?').bind(id).run(); }
}

/* ================== tiện ích (giống GAS) ================== */
const pad = n => String(n).padStart(2, '0');
export function nowInfo_(d) {
  d = d || new Date();
  const p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach(x => { p[x.type] = x.value; });
  const hm = p.hour + ':' + p.minute;
  return { date: p.year + '-' + p.month + '-' + p.day, hm, min: toMin_(hm), stamp: p.hour + p.minute + p.second };
}
export function toMin_(hm) { const p = String(hm).split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); }
export function dateLabel_(date) {
  const p = date.split('-').map(Number);
  const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  const names = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return names[dow] + ', ' + pad(p[2]) + '/' + pad(p[1]) + '/' + p[0];
}
export function isoDow_(date) {
  const p = date.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return d === 0 ? 7 : d;
}
export function addDays_(date, n) {
  const p = date.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
}
export const uuid8 = () => crypto.randomUUID().slice(0, 8);
export const str = v => v == null ? '' : String(v);

/** Bỏ dấu tiếng Việt, chữ thường */
export function noAccent(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}
/** Mật khẩu mặc định: tên không dấu, chỉ chữ + số, viết thường + 1896 (Thọ → tho1896) */
export const defaultPw = name => noAccent(name).replace(/[^a-z0-9]/g, '') + '1896';
