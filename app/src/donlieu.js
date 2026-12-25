// 4.71.0 (25/12/2026): xoá dữ liệu làm thử của việc báo cáo, bắt đầu tính lại từ 0. Mỗi đợt chạy đúng 1 lần (kv `don:<đợt>`).
// Luôn chép toàn bộ dòng sắp xoá thành 1 tệp JSON riêng tư trên Drive và so lại dung lượng TRƯỚC, lưu không được thì không xoá.
// Không đụng: tờ rơi, khách, tin nhắn, số liệu, công nợ, báo giá, quỹ, VPP, đơn PG, tài khoản, lịch làm việc (ca, OFF, PG, phân công, báo nghỉ đột xuất).
import { Ctx, nowInfo_ } from './gas/core.js';
import { NAM_MOI } from './gas/staff.js';

const DOT = [
  { k: 'dot1', luc: '2026-12-25', min: 0, cut: '2026-12-26' },          // anh duyệt 25/12: xoá dữ liệu cũ, mở làm từ 28/12 (MO_VIEC)
  { k: 'dot2', luc: NAM_MOI, min: 310, cut: NAM_MOI }                   // 05:10 ngày 01/01/2027: xoá phần làm thử 28–31/12 (Cuối ca đêm 31/12 gửi được tới 05:00)
];
const SHEETS = ['Log', 'ViPham', 'BaoCaoCV', 'ThongBao', 'DaNam', 'TuongTac'];
/** Bảng, điều kiện (? = ngày cắt hoặc mốc giờ cắt). nstat đứng trước notifs vì dựa vào notifs. */
const BANG = [
  ['rows', "sheet IN ('" + SHEETS.join("','") + "') AND d<>'' AND d<? AND NOT (sheet='Log' AND IFNULL(json_extract(c,'$[2]'),'')='nghi')", 'd'],   // giữ báo nghỉ đột xuất (thuộc lịch làm việc, anh dặn 25/12)
  ['vp_kn', 'at<?', 't'], ['gn', 'at<?', 't'], ['dk_do', 'day<?', 'd'],
  ['cca_viec', 'day<?', 'd'], ['cca_bang', 'day<?', 'd'], ['cca_anh', 'day<?', 'd'],
  ['nstat', 'nid IN (SELECT id FROM notifs WHERE at<?)', 't'], ['notifs', 'at<?', 't'], ['ntheo', 'at<?', 't']
];
const XONG = {};

export async function donCron(env, { kvGet, kvSet, google, notify }) {
  const t = nowInfo_();
  for (const D of DOT) {
    if (XONG[D.k] || t.date < D.luc || (t.date === D.luc && t.min < D.min)) continue;
    const key = 'don:' + D.k, cu = await kvGet(env, key);
    if (cu && cu.xong) { XONG[D.k] = 1; continue; }
    if (cu && Date.now() - cu.at < 10 * 60000) continue;   // đang chạy hoặc vừa lỗi: 10 phút thử lại
    await kvSet(env, key, { at: Date.now(), loi: (cu && cu.loi) || '' });
    try {
      const ms = Date.parse(D.cut + 'T00:00:00+07:00'), v = x => x === 'd' ? D.cut : ms, luu = {}, so = {};
      for (const [b, w, x] of BANG) { luu[b] = (await env.DB.prepare(`SELECT * FROM ${b} WHERE ${w}`).bind(v(x)).all()).results || []; so[b] = luu[b].length; }
      const G = new Ctx(env), by = new TextEncoder().encode(JSON.stringify({ luc: t.date + ' ' + t.hm, truoc: D.cut, so, bang: luu }));
      const fo = await google.findOrCreateFolder(G, 'root', '58250 - Bản lưu dữ liệu');
      const id = await google.upload(G, fo, 'Bản lưu trước ' + D.cut + '.json', 'application/json', by, false);
      const f = await (await google.gfetch(G, 'https://www.googleapis.com/drive/v3/files/' + id + '?fields=size')).json();
      if (+f.size !== by.length) throw new Error('Bản lưu trên Drive không đủ (' + f.size + '/' + by.length + ')');
      const c = (await kvGet(env, 'cca_cfg')) || {}, tu = D.k === 'dot1' ? '2026-12-28' : NAM_MOI;
      await env.DB.batch(BANG.map(([b, w, x]) => env.DB.prepare(`DELETE FROM ${b} WHERE ${w}`).bind(v(x))).concat(
        env.DB.prepare("DELETE FROM kv WHERE (k>='b4_cc:' AND k<'b4_cc;') OR k='streak_cache'"),
        env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind('cca_cfg', JSON.stringify(Object.assign(c, { tu }))),
        env.DB.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(key, JSON.stringify({ at: Date.now(), xong: 1, so, tep: id, kb: Math.round(by.length / 1024) }))));
      XONG[D.k] = 1;
      if (D.k === 'dot2') await notify(env, { kind: 'bc4', title: 'Bắt đầu tính dữ liệu năm 2027', body: 'Đã xoá dữ liệu làm thử tới hết 31/12. Bản lưu nằm trong Drive, thư mục "58250 - Bản lưu dữ liệu".', url: '/', admin: true, staff: false });
    } catch (e) {
      console.error('don', D.k, e);
      await kvSet(env, key, { at: Date.now(), loi: String(e && e.message).slice(0, 200) });
      if (!(cu && cu.loi)) await notify(env, { kind: 'err', title: 'Chưa xoá được dữ liệu làm thử', body: 'Lỗi: ' + (e && e.message) + '. App tự thử lại sau 10 phút, chưa xoá dòng nào.', url: '/', admin: true, staff: false });
    }
    return true;
  }
  return false;
}
