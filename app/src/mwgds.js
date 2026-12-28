// Danh sách người theo lịch MWG, gom sẵn vào kv mwg_ds (28/12): trước đó mỗi lần cần tên là quét cả bảng llv_mwg, tốn khoảng 1/4 lượt đọc D1 miễn phí mỗi ngày.
// llv_mwg chỉ đổi ở POST /api/lich/import, chỗ đó gọi dungLai. Chỗ khác ghi llv_mwg thì cũng phải gọi. Quá 6 giờ tự gom lại cho chắc.
const HAN = 6 * 36e5, NHO = new WeakMap();   // NHO: nhớ 60 giây trong máy chủ
const goc = env => (env.goc || env).DB;   // env.goc: bản gộp câu hỏi của b4.js
/** Gom lại: [{user, name, ht (tên lớn nhất, như MAX cũ), d (ngày cuối có lịch), full, dept (theo ngày cuối), th: {'2026-12': [name, full, dept]} 3 tháng gần nhất}] */
export async function dungLai(env) {
  const D = goc(env), R = (await D.prepare("SELECT user,substr(day,1,7) th,MAX(day) d,name,full,dept FROM llv_mwg GROUP BY user,substr(day,1,7) ORDER BY user,th").all()).results || [], M = new Map();
  for (const r of R) {
    const u = String(r.user), x = M.get(u) || { user: u, name: '', ht: '', th: {} }; M.set(u, x);
    if (String(r.name || '') > x.name) x.name = String(r.name || ''); if (String(r.full || '') > x.ht) x.ht = String(r.full || '');
    x.d = r.d; x.full = r.full; x.dept = r.dept; x.th[r.th] = [r.name, r.full, r.dept]; const K = Object.keys(x.th); if (K.length > 3) delete x.th[K[0]];
  }
  const c = { at: Date.now(), ds: [...M.values()] };
  await D.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind('mwg_ds', JSON.stringify(c)).run();
  NHO.set(D, { luc: Date.now(), ds: c.ds }); return c.ds;
}
export async function dsMwg(env) {
  const D = goc(env), m = NHO.get(D); if (m && Date.now() - m.luc < 60000) return m.ds;
  let c = null; try { c = JSON.parse((await D.prepare('SELECT v FROM kv WHERE k=?').bind('mwg_ds').first()).v); } catch (e) {}
  if (!c || !Array.isArray(c.ds) || !c.ds.length || Date.now() - c.at > HAN) return dungLai(env);
  NHO.set(D, { luc: Date.now(), ds: c.ds }); return c.ds;
}
/** Người có lịch từ ngày `tu` trở đi */
export const tuNgay = async (env, tu) => (await dsMwg(env)).filter(x => x.d >= tu);
/** Người có lịch trong tháng th (YYYY-MM), tên + bộ phận theo dòng cuối của tháng đó */
export const trongThang = async (env, th) => (await dsMwg(env)).filter(x => x.th[th]).map(x => ({ user: x.user, name: x.th[th][0], full: x.th[th][1], dept: x.th[th][2] }));
