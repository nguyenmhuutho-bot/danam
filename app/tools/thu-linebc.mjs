// Thử bot LINE trả lời trọn vẹn tại máy, dữ liệu giả, không mạng: node tools/thu-linebc.mjs [--xem] (4.108.0: báo cáo theo giờ, thẻ từng bạn, nhớ riêng)
// LINE và Google Drive đều giả. Kiểm cả số truy vấn D1 mỗi lượt gọi (Cloudflare miễn phí tối đa 50).
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const { dat } = await import('./hd/gio.js'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), XEM = process.argv.includes('--xem');
const db = new DatabaseSync(':memory:'); for (const f of fs.readdirSync(R + '/migrations').sort()) db.exec(fs.readFileSync(R + '/migrations/' + f, 'utf8'));
db.exec(execFileSync('node', [R + '/tools/hd/dulieu.mjs', 'sql'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }));
let dem = 0, max = 0, GUI = [], hinh = [], json = {}, sai = 0, tong = 0;
const st = (q, a = []) => ({ bind: (...b) => st(q, b.map(x => x === undefined ? null : typeof x === 'boolean' ? +x : x)), first: async () => { dem++; return db.prepare(q).get(...a) || null; }, all: async () => { dem++; return { results: db.prepare(q).all(...a) }; }, run: async () => { dem++; const r = db.prepare(q).run(...a); return { meta: { changes: Number(r.changes) } }; } });
const env = { DB: { prepare: q => st(q), batch: async L => { const o = []; for (const x of L) o.push(await x.run()); return o; } } };
const app = (await import('../src/index.js')).default, kv = (k, v) => db.prepare('INSERT OR REPLACE INTO kv(k,v) VALUES(?,?)').run(k, JSON.stringify(v)), prop = (k, v) => db.prepare('INSERT OR REPLACE INTO props(k,v) VALUES(?,?)').run(k, v);
env.TU = { fetch: async r => { const cu = dem; dem = 0; const x = await app.fetch(r, env, {}); max = Math.max(max, dem); if (dem > 50) { sai++; console.log('SAI: lượt riêng ' + dem + ' truy vấn'); } dem = cu; return x; } };
kv('line_sec', { k: 'k', token: 't' }); kv('line_cfg', { tu: '2026-12-01' }); prop('DOSO_FOLDER', 'F'); kv('google', { refresh: 'r', clientId: 'c', clientSecret: 's' }); db.prepare("UPDATE line_user SET staff='' WHERE uid NOT LIKE 'Umau%'").run();
db.prepare("INSERT OR REPLACE INTO line_user(uid,name,staff,perm,first,last) VALUES('Uql','Chủ','',1,1,1),('Utc','Tổ','Tổ',1,1,1)").run(); for (const u of ['Uql', 'Utc', 'Umau0', 'Umau1', 'Umau2', 'Umau3']) db.prepare("INSERT OR REPLACE INTO line_mem(chat,uid,inn,last) VALUES('Cmau2',?,1,1)").run(u);
globalThis.fetch = async (u, o) => {
  u = decodeURIComponent(String(u && u.url || u)); const J = x => new Response(JSON.stringify(x));
  if (/api\.line\.me/.test(u)) { if (/message\/(reply|push)/.test(u)) { const b = JSON.parse(o.body); GUI.push(...b.messages); return J({ sentMessages: b.messages.map((m, i) => ({ id: 'M' + GUI.length + i })) }); } return J({}); }
  if (/oauth2|token/.test(u)) return J({ access_token: 'x', expires_in: 3600 });
  if (/drive\/v3\/files\?/.test(u)) { const d = /contains '(\d{4}-\d\d-\d\d)'/.exec(u)[1]; return J({ files: hinh.filter(f => f.name.includes(d)) }); }
  if (/alt=media/.test(u)) return J(json[/files\/([^?]+)/.exec(u)[1]] || {}); return J({});
};
const bo = (k, d, g, n, j) => { for (let i = 1; i <= n; i++) hinh.push({ id: k + d.slice(8) + g + '_' + i, name: `doso__${k}__${d}__${g}__p${i}of${n}.jpg` }); hinh.push({ id: k + d + g, name: `doso__${k}__${d}__${g}__cards.json` }); json[k + d + g] = j || {}; };
let so = 0; const cho = [];
async function noi(t, uid = 'Uql') {
  GUI = []; dem = 0; const b = { events: [{ type: 'message', webhookEventId: 'e' + ++so, replyToken: 'r', source: { type: 'group', groupId: 'Cmau2', userId: uid }, message: { id: 'm' + so, type: 'text', text: '@Bot ' + t, mention: { mentionees: [{ index: 0, length: 4, isSelf: true, userId: 'Ubot' }] } } }] };
  const P = []; await app.fetch(new Request('https://app.test/api/line/hook?k=k', { method: 'POST', body: JSON.stringify(b) }), env, { waitUntil: p => P.push(p) }); await Promise.all(P); max = Math.max(max, dem); if (dem > 50) { sai++; console.log('SAI: "' + t + '" ' + dem + ' truy vấn'); }
  // LINE từ chối cả lượt nếu có chữ rỗng, quá 5 tin, quá 12 thẻ
  const quet = x => { if (Array.isArray(x)) return x.forEach(quet); if (x && typeof x === 'object') { if (x.type === 'text' && !String(x.text || '').trim()) { sai++; console.log('SAI "' + t + '": thẻ có chữ rỗng'); } Object.values(x).forEach(quet); } }; quet(GUI); if (GUI.length > 5 || !GUI.length) { sai++; console.log('SAI "' + t + '": ' + GUI.length + ' tin'); } GUI.forEach(m => { if (m.type === 'flex' && (JSON.stringify(m.contents).length > 5e4 || (m.contents.contents || []).length > 12)) { sai++; console.log('SAI "' + t + '": thẻ quá lớn'); } });
  const chu = m => m.type === 'image' ? '[HÌNH ' + m.originalContentUrl.split('/').pop().split('=')[0] + ']' : m.type === 'flex' ? '[THẺ] ' + m.altText : m.text.replace(/\{(\w+)\}/g, (x, k) => '@' + ((m.substitution || {})[k] ? 'tag' : k)); const r = GUI.map(chu); if (XEM) console.log('\n> ' + t + '  (' + dem + ')\n' + r.map(x => '  ' + x.replace(/\n/g, '\n  ')).join('\n')); return r.join('\n');
}
const ok = (t, r, ...M) => M.forEach(m => { tong++; const co = m instanceof RegExp ? m.test(r) : r.includes(m); if (!co) { sai++; console.log('SAI ' + t + ': thiếu ' + m + '\n   ra ' + r.slice(0, 500)); } }), hoi = async (t, ...M) => ok(t, await noi(t), ...M);
const doc = p => JSON.parse(db.prepare('SELECT d FROM dash_doc WHERE path=?').get(p).d), ghi = (p, d) => db.prepare('INSERT OR REPLACE INTO dash_doc(path,d,at,del) VALUES(?,?,1,0)').run(p, JSON.stringify(d)); 
const L = doc('meta/luyKeST'), N = doc('meta/baoCaoNgay'); L.ngayDL = '24/12/2026'; L.denHetNgay = '23/12'; ghi('meta/luyKeST', L); if (XEM) console.log('realtime', N.realtime && [N.realtime.ngay, N.realtime.gio], 'cuối ngày', N.cuoiNgay && [N.cuoiNgay.ngay, N.cuoiNgay.gio]);
const cn = N.cuoiNgay; delete N.cuoiNgay; N.realtime.gio = '12:05'; ghi('meta/baoCaoNgay', N);

/* sáng: chưa có hình → thẻ; hình hôm qua cũ hơn số → vẫn thẻ; có hình hôm nay → 4 hình */
dat('2026-12-24T07:50'); await hoi('báo cáo sáng', /báo cáo sáng/, '[THẺ]'); bo('st', '2026-12-23', '075000', 1); ok('hình cũ', await noi('luỹ kế siêu thị'), /^(?![\s\S]*HÌNH)/);
bo('st', '2026-12-24', '075000', 1); bo('ds', '2026-12-24', '075010', 1); bo('ct', '2026-12-24', '075020', 3);
{ const r = await noi('báo cáo sáng'); ok('sáng', r, 'HÌNH st24', 'HÌNH ds24', 'HÌNH ct24', /^Dạ, em gửi Anh báo cáo sáng/); ok('sáng 4 hình', String((r.match(/HÌNH/g) || []).length), '4'); }
await hoi('gửi luỹ kế', 'HÌNH st24', 'HÌNH ds24'); await hoi('thi đua', 'HÌNH st24'); await hoi('thi đua', 'HÌNH st24', '1. Thi đua hôm nay'); await hoi('3', /nhớ rồi/); await hoi('chi tiết nhân viên', 'HÌNH ct24');
/* trưa: hình realtime đúng giờ + tag bạn thấp; hình khác giờ thì gửi thẻ */
dat('2026-12-24T12:10'); await hoi('doanh thu hiện tại', '[THẺ]'); bo('rt', '2026-12-24', '120500', 1, { gio: N.realtime.gio }); await hoi('báo cáo trưa', 'HÌNH rt24', /Dự kiến chưa đạt target/, 'Giang'); await hoi('báo cáo', 'HÌNH rt24'); await hoi('ai trễ share sáng', /SHARE SÁNG|Share sáng/i); await hoi('ai trễ tiktok', /TIKTOK/i);
/* tối */
dat('2026-12-24T21:35'); await hoi('báo cáo cuối ngày', 'chưa có số cuối ngày'); N.cuoiNgay = Object.assign({}, cn || N.realtime, { ngay: '24/12/2026', gio: '21:30' }); ghi('meta/baoCaoNgay', N); bo('cn', '2026-12-24', '213100', 1, { gio: '21:30' }); await hoi('doanh thu cuối ngày', 'HÌNH cn24', 'báo cáo cuối ngày'); await hoi('thi đua hôm nay', 'HÌNH cn24'); await hoi('thi đua siêu thị', 'HÌNH cn24'); await hoi('thi đua siêu thị luỹ kế', 'HÌNH st24');
/* từng bạn */
await hoi('luỹ kế An', '[THẺ] LŨY KẾ THÁNG 12: An', '@tag'); await hoi('An vi phạm mấy lần rồi', /VI PHẠM · THÁNG 12/); await hoi('báo cáo An', 'LŨY KẾ THÁNG 12', 'VI PHẠM', 'HÔM NAY'); await hoi('An hôm nay sao rồi', 'HÔM NAY'); await hoi('còn vi phạm thì sao', 'VI PHẠM'); await hoi('luỹ kế Phúc', 'Phúc');
await hoi('jobcard', /JOBCARD/); await hoi('ai chưa đăng ký phép', /phép|PHÉP/); await hoi('ai đang được kèm', /KÈM CẶP/); await hoi('menu', '[THẺ] Menu của bot');
/* ai chưa nắm: thẻ + tag từng thông báo */
for (const [id, n, t, c] of [[2, 2, 'Khuyến mãi Noel', ['Umau0', 'Umau1', 'Umau2', 'Umau3']], [90, 3, 'Thay giá tối 31/12', ['Umau2', 'Umau3']]]) db.prepare("INSERT OR REPLACE INTO line_tb(id,day,n,hm,chat,by,byid,text,need,due,kind,del,at) VALUES(?,'2026-12-24',?,'09:00','Cmau2','Anh','Uql',?,?,'2026-12-24 22:00','all','',1)").run(id, n, t, JSON.stringify(c));
db.prepare('DELETE FROM line_dn WHERE tb=2').run(); db.prepare("INSERT INTO line_dn(tb,uid,day,hm,st) VALUES(2,'Umau0','2026-12-24','10:00','ok')").run();
await hoi('ai chưa nắm', '[THẺ]', /Thông báo 2: @tag @tag @tag (chưa|không) nắm\nThông báo 3: @tag @tag (chưa|không) nắm$/); await hoi('thông báo 3', '[THẺ]', /Thông báo 3: @tag @tag (chưa|không) nắm$/);
db.prepare("INSERT INTO line_dn(tb,uid,day,hm,st) VALUES(90,'Umau2','2026-12-24','10:00','ok'),(90,'Umau3','2026-12-24','10:00','ok')").run(); await hoi('thông báo 3', /^(?![\s\S]*Thông báo 3:)/);
/* dạy riêng */
await hoi('nhớ nhé, báo cáo thì gửi thẻ', /nhớ/); await hoi('báo cáo cuối ngày', /^(?![\s\S]*HÌNH)[\s\S]*THẺ/); ok('người khác không bị ảnh hưởng', await noi('báo cáo cuối ngày', 'Utc'), 'HÌNH cn24');
await hoi('em nhớ gì về anh', 'gửi thẻ'); await hoi('nhớ nhé, báo cáo thì gửi hình', /nhớ/); await hoi('nhớ nhé, báo cáo cuối ngày thì gửi kèm ngành hàng', /nhớ/); await hoi('báo cáo cuối ngày', 'HÌNH cn24', /THẺ|ngành/i);
await hoi('lôi thôi lếch thếch quá', '1. '); await hoi('1', /nhớ rồi/); await hoi('lôi thôi lếch thếch quá', /^(?![\s\S]*chưa học)/); await hoi('em nhớ gì về anh', 'lôi thôi'); await hoi('em đã học gì', 'lôi thôi');
console.log(sai ? sai + ' chỗ sai' : 'Đạt cả ' + tong + ' mục, nhiều nhất ' + max + ' truy vấn D1 mỗi lượt'); process.exit(sai ? 1 : 0);
