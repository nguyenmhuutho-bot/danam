// Thử máy trả lời khách tại chỗ: node app/tools/thu-bot.mjs   (không mạng, không dữ liệu thật; Gemini / Facebook / web ĐMX đều giả)
// Chạy lại mỗi khi sửa app/src/chat.js, chatai.js, chatbot.js, chatde.js. Câu chữ của Gemini thật thì chấm bằng bộ đề trong app (chatde.js).
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* đồng hồ ảo: sleep() chạy ngay, chỉ cộng giờ */
let clock = Date.parse('2026-12-28T10:00:00+07:00');
const RD = Date;
globalThis.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(clock); } static now() { return clock; } };
globalThis.setTimeout = (f, ms) => { clock += Math.max(0, ms || 0); queueMicrotask(f); return 0; };
AbortSignal.timeout = () => undefined;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chatRoutes, isAuto } = await import('../src/chat.js');
const AI = await import('../src/chatai.js');
const CB = await import('../src/chatbot.js');
const { DE } = await import('../src/chatde.js');

function d1() {
  const db = new DatabaseSync(':memory:');
  for (const f of ['0001_init.sql', '0012_chat.sql', '0013_chat_bot.sql']) for (const q of fs.readFileSync(path.join(root, 'migrations', f), 'utf8').split(/;\s*\n/)) { try { if (q.trim()) db.exec(q); } catch (e) {} }
  for (const q of ["CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)", 'CREATE TABLE IF NOT EXISTS acct(name TEXT, role INTEGER)', 'CREATE TABLE IF NOT EXISTS nstat(nid INTEGER)', 'ALTER TABLE notifs ADD COLUMN urgent INTEGER DEFAULT 0']) { try { db.exec(q); } catch (e) {} }
  const st = (sql, a = []) => ({ bind: (...b) => st(sql, b.map(x => x === undefined ? null : x)), first: async () => db.prepare(sql).get(...a) || null, all: async () => ({ results: db.prepare(sql).all(...a) }), run: async () => { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; } });
  return { prepare: sql => st(sql), batch: async L => { for (const x of L) await x.run(); }, raw: db };
}

let fails = 0, cnt = 0;
const ok = (c, t, x) => { cnt++; if (!c) { fails++; console.log('  SAI  ' + t + (x !== undefined ? ' → ' + JSON.stringify(x) : '')); } };

/* ---- thế giới giả ---- */
function world() {
  const W = { need: [], reply: [], prompts: [], search: [], sent: [], pages: [], notes: [], conv: {}, calls: 0, cardFail: false, html: null };
  const PG = 'PAGE';
  const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200 });
  const gem = o => J({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] });
  const page = names => names.map((n, i) => '<li><a href="/' + (W.cat || 'nhom') + '/' + CB.plain(n).replace(/[^a-z0-9]+/g, '-') + '" class="main"><img data-src="https://img.tgdd.vn/imgt/ecom/f_webp%2Cs_448x448/https://cdn.tgdd.vn/Products/' + i + '-600x600.jpg"><h3>' + n + '</h3></a></li>').join('');
  globalThis.fetch = async (u, o) => {
    W.calls++; u = String(u);
    if (u.includes('generativelanguage')) {
      const b = JSON.parse(o.body), p = b.contents[0].parts[0].text, isNeed = p.startsWith('Đọc đoạn chat giữa');
      W.prompts.push(p);
      const L = isNeed ? W.need : W.reply, x = L.length > 1 ? L.shift() : L[0];
      if (x === 'err' || !x) return J({ error: { message: 'quota', details: [{ quotaId: 'PerDay', quotaValue: '20' }] } }, 429);
      return gem(typeof x === 'function' ? x(p) : x);
    }
    if (u.includes('dienmayxanh.com/tim-kiem') && !W.webErr) { const q = decodeURIComponent(u.split('key=')[1]); W.search.push(q); return new Response(W.html ? page(W.html(q)) : ''); }
    if (W.webErr && u.includes('dienmayxanh.com')) throw new Error('timeout');
    if (u.includes('dienmayxanh.com')) { const k = u.split('/').pop(); W.pages.push(k); if (W.dead && W.dead.test(k)) return new Response('404', { status: 404 }); return new Response('<h1>SP</h1><img src="https://img.tgdd.vn/imgt/x/https://cdnv2.tgdd.vn/mwg-static/dmx/Products/Images/1/2/' + k + '-1-639146937095248614.jpg"><img src="https://cdnv2.tgdd.vn/mwg-static/dmx/Products/Images/1/2/' + k + '-2-639146937021555588.jpg">Thông số kỹ thuật Khối lượng: 8 kg'); }
    if (u.includes('/me/messages')) {
      const b = JSON.parse(o.body); if (b.sender_action) return J({});
      if (W.cardFail && b.message.quick_replies) return J({ error: { message: 'bad' } });
      const mid = 'm_out' + (W.sent.length + 1); W.sent.push({ uid: b.recipient.id, text: b.message.text || '', msg: b.message, at: clock });
      (W.conv[b.recipient.id] = W.conv[b.recipient.id] || []).push({ id: mid, message: b.message.text || '', from: { id: PG }, created_time: new Date(clock).toISOString() });
      return J({ message_id: mid });
    }
    const conv = uid => (W.conv[uid] || []);
    if (u.includes('/conversations?') && u.includes('user_id=')) { const uid = /user_id=(\w+)/.exec(u)[1]; return J({ data: [{ messages: { data: conv(uid).slice().reverse().slice(0, 6) } }] }); }
    if (u.includes('/conversations?')) return J({ data: Object.keys(W.conv).map(k => ({ id: 't_' + k, updated_time: conv(k)[conv(k).length - 1].created_time, participants: { data: [{ id: PG }, { id: k, name: 'Khách ' + k }] } })).sort((a, b) => Date.parse(b.updated_time) - Date.parse(a.updated_time)) });
    if (/\/t_\w+\/messages/.test(u)) return J({ data: conv(/\/t_(\w+)\/messages/.exec(u)[1]).slice().reverse() });
    if (u.includes('/posts?')) return J({ data: [{ id: 'p1', message: 'Máy sấy Casper giảm còn 5.990.000đ, lắp đặt trong ngày', created_time: new Date(clock - 864e5).toISOString() }] });
    return J({});
  };
  const env = { DB: d1() }, kv = env.DB.raw;
  const kvGet = async (e, k) => { const r = kv.prepare('SELECT v FROM kv WHERE k=?').get(k); return r ? JSON.parse(r.v) : null; };
  const kvSet = async (e, k, v) => { kv.prepare('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v)); };
  const R = chatRoutes({ session: async () => ({ level: 2, role: 'admin', name: '' }), body: async r => r || {}, kvGet, kvSet, notify: async (e, o) => { W.notes.push(o); }, staffNames: async () => [], fail: (c, m) => { throw new Error(m); }, ADMIN_SHOW: 'QL', PC: { _today: async () => ({ items: [{ k: 'mxh', n: 'Hiền (12)' }] }) } });
  Object.assign(W, { env, R, kvGet, kvSet });
  W.init = async cfg => {
    await kvSet(env, 'chat_sec', { fb: { pageId: PG, pageToken: 'T', appSecret: 'S', appId: '1' }, zl: {} });
    await kvSet(env, 'gemini_key', 'K'); await kvSet(env, 'chat_de', { ver: AI.BOT_VER, st: 'done', i: 0, res: [] });
    await kvSet(env, 'chat_cfg', Object.assign({ botOn: true, aiOn: true }, cfg || {})); await kvSet(env, 'chat_poll', { t: clock - 60000 }); await kvSet(env, 'chat_care', new Date(clock + 7 * 36e5).toISOString().slice(0, 10));
  };
  let n = 0;
  W.say = (uid, text, who, ago) => { (W.conv[uid] = W.conv[uid] || []).push({ id: 'm_' + uid + '_' + (++n), message: text, from: { id: who === 'NV' ? PG : uid }, created_time: new Date(clock - (ago || 0)).toISOString() }); };
  W.cron = () => R._cron(env);
  W.bot = uid => JSON.parse((kv.prepare('SELECT bot FROM chat_conv WHERE id=?').get('fb:' + uid) || {}).bot || '{}');
  W.texts = uid => W.sent.filter(s => s.uid === uid).map(s => s.text || '[thẻ]');
  return W;
}
const need = o => Object.assign({ mau: false, sl: 0, hieu: '', sp: '', hang: '', ma: '', co: '', tim: '', gia: false, nsach: '', kho: false, ts: false, khongso: false, nv: false, xong: false }, o);
const rep = (msgs, o) => Object.assign({ msgs, pick: [], handoff: false, note: '', sum: 's', tag: 'tv', offtopic: false }, o || {});
const SAY = ['Máy sấy thông hơi Casper 7.2 Kg TD-72VWD', 'Máy sấy bơm nhiệt LG 9 Kg RH90V9PV8N', 'Máy sấy Aqua 8 Kg AQH-V800H', 'Máy sấy Toshiba 7 Kg TD-H80SEV'];

/* 1. từ khoá, tầm giá, hỏi giá */
{
  ok(CB.boTv('Tv giúp c') === 'tư vấn giúp c', 'tv giúp c');
  ok(CB.boTv('mua tv 55in') === 'mua tv 55in', 'mua tv'); ok(CB.boTv('tv cho phòng khách') === 'tv cho phòng khách', 'tv cho phòng khách');
  ok((AI.productQuery(['C đang cần tìm máy sấy quần áo', 'Tv giúp c'], []) || {}).q === 'máy sấy quần áo', 'dự phòng máy sấy');
  ok((AI.productQuery(['Bep tu doi', 'Gia tuwf 1-4tr'], []) || {}).q === 'bếp từ', 'tầm giá không phải mã máy');
  ok(AI.productQuery(['mình mún mua mẫu này'], ['Anh cho em xin số điện thoại']) === null, 'số điện thoại không phải món hàng');
  ok((AI.productQuery(['tủ lạnh RT20HAR8DBU'], []) || {}).q !== undefined && AI.modelCode('SJ-FX420VG-BK') && !AI.modelCode('42/18A') && !AI.modelCode('15-20tr'), 'mã máy');
  for (const t of ['giá bnh ạ', 'Xin gi giá', 'Bao nhiêu tiền', 'máy này giá sao b', 'Giá của sản phẩm giảm bao nhiêu?', 'báo giá giúp chị']) ok(AI.askPrice(t), 'hỏi giá: ' + t);
  for (const t of ['nhà có gia đình 4 người', 'giá treo tivi có không', 'tủ này bề ngang bao nhiêu cm', 'tốn nhiều tiền điện không', 'mấy giờ đóng cửa']) ok(!AI.askPrice(t), 'không phải hỏi giá: ' + t);
  ok(isAuto('Chào Lan! Chúng tôi có thể giúp gì cho bạn?') && !isAuto('Dạ 990k ạ'), 'câu chào tự động');
  ok(AI.rawImg('<img data-src="https://img.tgdd.vn/imgt/ecom/f_webp%2Cs_448/https://cdn.tgdd.vn/a/b-600x600.jpg">') === 'https://cdn.tgdd.vn/a/b-600x600.jpg', 'ảnh gốc');
  const S = (m, c) => AI.soat([m], Object.assign({ src: 'fb' }, c || {})).map(x => x.k).join();
  ok(S('Dạ chị muốn tìm tivi bao nhiêu inch ạ?', { sp: 'máy sấy quần áo' }).includes('sai'), 'soát: sai món');
  ok(S('Em gửi mẫu qua Zalo cho mình dễ xem nha.') === 'zalo', 'soát: Zalo khi chưa có số');
  ok(S('Tầm đó bên em chưa có mẫu bếp từ đôi ạ.').includes('kho'), 'soát: chưa có mẫu'); ok(S('Máy hãng này dùng bền lắm ạ.') === 'khen', 'soát: khen');
  ok(S('Máy đó 5.990.000đ nha chị.') === 'gia', 'soát: giá'); ok(S('Anh cho em xin số điện thoại nha.', { np: true }) === 'so', 'soát: xin số');
  ok(S('Em gui chi may mau quat dieu hoa cho phong khach nha.') === 'dau', 'soát: không dấu'); ok(S('Dạ 1 HP nha.') === '' && S('Ok anh. Samsung Inverter RT20HAR8DBU nha.') === '', 'soát: câu ngắn, tên máy không tính là không dấu');
  ok(AI.boXung('Tầm bao nhiêu lít vậy mình?') === 'Tầm bao nhiêu lít vậy ạ?' && AI.boXung('Mời anh chị ghé, em gửi anh mẫu này nha anh.') === 'Mời anh chị ghé, em gửi mình mẫu này nha.', 'xưng hô khi chưa biết anh hay chị');
  for (const m of ['Dạ không có gì, cần gì chị cứ nhắn em nha.', 'Nhà mình mấy người để em chọn cỡ máy cho vừa ạ?', 'Mẫu này đang chạy giá tốt lắm chị.', 'Chị chỉ cần CCCD còn hạn thôi ạ.', 'Em báo bạn Hiền xem kho rồi nhắn chị nha.']) ok(S(m, { sp: 'máy sấy quần áo' }) === '', 'soát: câu tốt không bị bắt: ' + m, S(m, { sp: 'máy sấy quần áo' }));
}
/* 2. ca "Tv giúp c": hiểu đúng máy sấy, bản nháp sai (tivi) bị bắt viết lại, gửi thẻ có nút */
{
  const W = world(); await W.init(); W.html = q => /sấy/.test(q) ? SAY : [];
  W.need = [need({ hieu: 'cần tư vấn máy sấy quần áo', sp: 'máy sấy quần áo', tim: 'máy sấy quần áo' })];
  W.reply = [rep(['Dạ chị muốn tìm tivi màn hình khoảng bao nhiêu inch ạ?', 'Em gửi mẫu qua Zalo cho mình dễ xem nha.']), rep(['Nhà mình mấy người để em chọn cỡ cho vừa ạ? Chị xem trước 2 mẫu này nha.'], { pick: [1, 2] })];
  W.say('A', 'C đang cần tìm máy sấy quần áo'); W.say('A', 'Tv giúp c'); await W.cron();
  const T = W.texts('A');
  ok(W.search[0] === 'máy sấy quần áo', 'tìm đúng món', W.search); ok(T.length === 2 && !/tivi|zalo/i.test(T.join()), 'câu gửi khách', T);
  const card = W.sent.find(s => s.msg.quick_replies); ok(card && card.msg.attachment.payload.elements.length === 2 && card.msg.quick_replies.map(q => q.title).join() === 'Báo giá mẫu 1,Báo giá mẫu 2,Xem mẫu khác,Gặp nhân viên', 'thẻ + nút');
  ok(card && card.msg.attachment.payload.elements[0].image_url.endsWith('/Products/Images/1/2/may-say-thong-hoi-casper-7-2-kg-td-72vwd-2-639146937021555588.jpg'), 'ảnh sạch lấy từ trang sản phẩm'); ok(card && card.msg.attachment.payload.elements.every(e => e.title.length <= 80) && card.msg.quick_replies.every(q => q.title.length <= 20), 'giới hạn chữ của Facebook');
  ok(W.bot('A').why !== 'staff', 'máy không tự tưởng tin mình là nhân viên', W.bot('A'));
  clock += 60000; await W.cron(); ok(W.bot('A').why !== 'staff' && W.texts('A').length === 2, 'phút sau vẫn vậy', W.bot('A'));
  // khách bấm nút
  W.need = [need({ sp: 'máy sấy quần áo', tim: 'máy sấy quần áo' })]; W.reply = [rep(['Chị xem thêm mẫu này nha.'], { pick: [1] })];
  clock += 60000; W.say('A', 'Xem mẫu khác'); await W.cron();
  const c2 = W.sent.filter(s => s.msg.quick_replies)[1]; ok(c2 && /Aqua/.test(c2.msg.attachment.payload.elements[0].title), 'mẫu khác chưa gửi', c2 && c2.msg.attachment.payload.elements[0].title);
  clock += 60000; W.notes = []; W.say('A', 'Báo giá mẫu này'); await W.cron();
  ok(/nhân viên bán hàng nhắn giá/.test(W.texts('A').pop()), 'bấm báo giá', W.texts('A').pop()); ok(W.notes.some(n => /hỏi giá: Máy sấy Aqua/i.test(n.title)), 'báo nhân viên kèm tên mẫu', W.notes.map(n => n.title));
}
/* 3. hỏi giá: luôn chuyển nhân viên, lần 3 không lặp */
{
  const W = world(); await W.init(); W.html = () => SAY;
  W.need = [need({ sp: 'máy lạnh', hang: 'Midea', co: '1 HP', tim: 'máy lạnh Midea 1 HP', gia: true })]; W.reply = [rep(['Máy lạnh Midea 1 HP bên em đang chạy giá tốt ạ.'])];
  W.say('B', 'Đều hoa 1hp hàng media Bao nhiêu'); await W.cron();
  ok(W.notes.some(n => /Khách hỏi giá: máy lạnh Midea 1 HP/.test(n.title)), 'báo nhân viên', W.notes.map(n => n.title)); ok(/nhân viên bán hàng/.test(W.texts('B').join()) && !/Hiền/.test(W.texts('B').join()), 'nói đã báo nhân viên, không nêu tên', W.texts('B'));
  for (const t of ['giá sao e', 'giá nhiêu']) { clock += 60000; W.say('B', t); await W.cron(); }
  const n = W.texts('B').length; clock += 60000; W.say('B', 'giá'); await W.cron(); ok(W.texts('B').length === n, 'không lặp câu hẹn báo giá', W.texts('B'));
  // tầm giá: không gửi mẫu
  W.need = [need({ sp: 'bếp từ', nsach: '1–4 triệu', tim: 'bếp từ đôi' })]; W.reply = [rep(['Tầm đó bên em chưa có mẫu bếp từ đôi phù hợp ạ.'], { pick: [1] })];
  W.say('C', 'Bep tu doi'); W.say('C', 'Gia tuwf 1-4tr'); await W.cron();
  ok(!/chưa có/.test(W.texts('C').join()) && !W.sent.some(s => s.uid === 'C' && s.msg.quick_replies) && W.notes.some(n => /1–4 triệu/.test(n.title)), 'tầm giá', W.texts('C'));
}
/* 4. nhân viên trả lời thẳng trên Fanpage → máy im, kể cả khi trả lời đúng lúc máy đang nghĩ */
{
  const W = world(); await W.init(); W.html = () => SAY; W.need = [need({ sp: 'nồi chiên không dầu', gia: true, tim: 'nồi chiên' })]; W.reply = [rep(['Em báo bạn Hiền nhắn giá nha.'])];
  W.say('D', 'Còn nồi chiên không dầu giá 890k k ạ', '', 9000); W.say('D', 'Dạ có sunhouse đang giảm còn 990k ạ', 'NV', 8000); W.say('D', 'À 990', '', 1000); await W.cron();
  ok(W.texts('D').length === 0 && W.bot('D').why === 'staff', 'nhân viên vào trước', [W.texts('D'), W.bot('D')]);
  W.reply = [() => { W.say('E', 'Dạ 990k chị ơi', 'NV'); clock += 6000; return rep(['Em báo bạn Hiền nhắn giá nha.']); }];
  W.say('E', 'nồi chiên giá sao'); await W.cron(); ok(W.texts('E').length === 0 && W.bot('E').why === 'staff', 'nhân viên vào lúc máy đang nghĩ', [W.texts('E'), W.bot('E')]);
  W.reply = [rep(['Em báo bạn Hiền nhắn giá nha.'])]; W.say('F', 'Chào Lan! Chúng tôi có thể giúp gì cho bạn?', 'NV', 6000); W.say('F', 'nồi chiên giá sao', '', 5900); await W.cron(); ok(W.texts('F').length === 1, 'câu chào tự động không làm máy im', W.texts('F'));
}
/* 5. AI lỗi: bước 1 lỗi vẫn hiểu đúng món; AI lỗi hẳn thì dùng kịch bản, không hỏi tivi */
{
  const W = world(); await W.init(); W.html = q => /sấy/.test(q) ? SAY : []; W.need = ['err']; W.reply = [rep(['Nhà mình mấy người ạ?'])];
  W.say('G', 'C đang cần tìm máy sấy quần áo'); W.say('G', 'Tv giúp c'); await W.cron(); ok(W.search[0] === 'máy sấy quần áo' && W.texts('G').length === 1, 'bước 1 lỗi', [W.search, W.texts('G')]);
  W.reply = ['err']; W.say('H', 'C đang cần tìm máy sấy quần áo, tv giúp c'); await W.cron(); ok(W.texts('H').length && !/tivi|inch/i.test(W.texts('H').join()), 'kịch bản dự phòng', W.texts('H'));
  W.cardFail = true; W.need = [need({ sp: 'máy sấy quần áo', tim: 'máy sấy quần áo' })]; W.reply = [rep(['Chị xem mẫu này nha.'], { pick: [1] })]; W.say('I', 'gửi mẫu máy sấy'); await W.cron();
  ok(W.texts('I').some(t => /casper/i.test(t)), 'thẻ lỗi thì gửi link như cũ', W.texts('I'));
}
/* 6. khách im 3 giờ → nhắn lại đúng 1 lần; đang chờ báo giá / nhân viên đã vào thì không */
{
  const W = world(); await W.init(); W.html = () => SAY; W.need = [need({ sp: 'máy giặt', tim: 'máy giặt' })]; W.reply = [rep(['Nhà mình mấy người ạ?'])];
  W.say('K', 'cần mua máy giặt'); await W.cron(); W.need = [need({ sp: 'tivi', gia: true, tim: 'tivi' })]; W.say('L', 'tivi giá sao'); await W.cron();
  const a = W.texts('K').length, b = W.texts('L').length; clock = Date.parse('2026-12-28T12:00:00+07:00'); await W.cron(); ok(W.texts('K').length === a, 'chưa đủ 3 giờ');
  clock = Date.parse('2026-12-28T14:00:00+07:00'); await W.cron(); ok(W.texts('K').length === a + 1 && /máy giặt/.test(W.texts('K').pop()), 'nhắn lại', W.texts('K'));
  clock = Date.parse('2026-12-28T17:30:00+07:00'); await W.cron(); ok(W.texts('K').length === a + 1, 'chỉ 1 lần'); ok(!W.texts('L').some(t => /còn tìm|chọn được/.test(t)), 'chờ báo giá thì không nhắn lại', W.texts('L'));
}
/* 7. xem hộp thư nhiều lần trong 1 phút: khách nhắn ở giây 20 được trả lời trong phút đó */
{
  const W = world(); await W.init(); W.html = () => SAY; W.need = [need({ sp: 'máy giặt', tim: 'máy giặt' })]; W.reply = [rep(['Nhà mình mấy người ạ?'])];
  W.say('Z', 'cũ', '', 3 * 3600e3); const of = globalThis.fetch, t0 = clock; let put = false;
  globalThis.fetch = (u, o) => { if (!put && clock - t0 >= 15000) { put = true; W.say('M', 'cần mua máy giặt'); } return of(u, o); };
  await W.cron(); const s = W.sent.find(x => x.uid === 'M'); ok(s && s.at - t0 < 50000, 'trả lời trong phút', s && (s.at - t0) / 1000); ok(W.calls < 45, 'số lần gọi mạng / phút', W.calls);
  ok((await W.kvGet(0, 'chat_posts')).items.length === 1, 'đọc bài Fanpage'); 
  W.say('N', 'Giá của sản phẩm giảm bao nhiêu?'); W.need = [need({ gia: true })]; W.prompts = []; await W.cron(); const p = W.prompts.find(x => x.startsWith('Bạn là trợ lý')) || '';
  ok(/Máy sấy Casper/.test(p) && !/5\.990/.test(p), 'bài Fanpage vào lời nhắc, đã bỏ giá');
}
/* 9. CẤM BỊA (23/12): web treo → không tên, không link, chuyển nhân viên; đúng cỡ, đúng hãng, đủ số mẫu, link chết thì bỏ */
{
  const NOI = ['Nồi cơm điện tử Bear 1 lít RC-4H30U', 'Nồi cơm nắp gài Delites 1.8 lít NCG1805', 'Nồi cơm điện tử Sunhouse 1.8 lít SHD8911', 'Nồi cơm nắp rời Bluestone 1.8 lít CRB-5419', 'Nồi cơm điện tử Toshiba 1.8 lít RC-18DR2PV', 'Nồi cơm nắp gài Sharp 1.8 lít KS-191ETV', 'Nồi cơm điện Cuckoo 1.2 lít CR-0675'];
  const BIA = rep(['Dạ nồi cơm điện dung tích nhỏ bên em hiện có những mẫu này nha anh.', 'Mẫu 1: Tiffani Inverter 1 lít RC-10JH2FGV\nhttps://www.dienmayxanh.com/noi-com-dien/toshiba-rc-10jh2fgv\nMẫu 2: Sunhouse 1.2 lít SHD8602\nhttps://www.dienmayxanh.com/noi-com-dien/sunhouse-shd8602'], { pick: [1, 2, 3] });
  const W = world(); await W.init(); W.webErr = true; W.cat = 'noi-com-dien'; W.need = [need({ sp: 'nồi cơm điện', tim: 'nồi cơm điện', mau: true, sl: 5 })]; W.reply = [BIA];
  W.say('P', 'Gửi anh 5 mẫu a xem thử'); await W.cron(); const T = W.texts('P').join(' | ');
  ok(!/https?:|Mẫu \d|Tiffani|Sunhouse|những mẫu này/i.test(T) && !W.sent.some(s => s.msg.quick_replies), 'web treo: không bịa mẫu', T); ok(/nhân viên bán hàng/.test(T) && W.notes.some(n => /cần xem mẫu: nồi cơm điện/.test(n.title)), 'web treo: nhờ nhân viên gửi mẫu', [T, W.notes.map(n => n.title)]);
  W.webErr = false; W.html = () => NOI; W.dead = /ncg1805/; W.reply = [rep(['Em gửi anh 5 mẫu tham khảo nha.'], { pick: [2, 3] })]; clock += 60000; W.say('Q', 'Gửi anh 5 mẫu nồi cơm'); await W.cron();
  const c = W.sent.find(s => s.uid === 'Q' && s.msg.quick_replies), E = c ? c.msg.attachment.payload.elements : []; ok(E.length === 5 && !E.some(e => /Delites/.test(e.title)) && E.every(e => NOI.some(n => e.title.includes(n.slice(0, 40)))), 'xin 5 gửi đủ 5, link chết bị bỏ', E.map(e => e.title));
  W.prompts = []; W.reply = [rep(['Nhà mình mấy người ạ?'])]; W.need = [need({ sp: 'nồi cơm điện', tim: 'nồi cơm điện' })]; clock += 60000; W.say('Q', 'loại nào dễ rửa em'); await W.cron();
  ok(W.prompts.length > 1 && W.prompts.every(p => !/dienmayxanh\.com\/noi/.test(p) && /hệ thống đã gửi hình mẫu: Nồi cơm/.test(p)), 'link mẫu cũ không đưa cho AI');
  W.need = [need({ sp: 'nồi cơm điện', co: '12 lít', tim: 'nồi cơm 12 lít', kho: true })]; W.reply = [BIA]; clock += 60000; W.say('R', 'Có nồi cơm 12L ko e'); await W.cron(); ok(/12 lít hay 1\.2 lít/.test(W.texts('R').join()) && W.texts('R').length === 1, 'cỡ lạ: hỏi lại', W.texts('R'));
  W.reply = [rep(['Em gửi anh mấy mẫu này nha.'], { pick: [1] })]; clock += 60000; W.say('R', '12 lít em, nấu cho quán'); await W.cron(); ok(!W.sent.some(s => s.uid === 'R' && s.msg.quick_replies) && /nhân viên bán hàng/.test(W.texts('R').pop()), 'khách chắc cỡ 12 lít: nhờ nhân viên, không gửi sai cỡ', W.texts('R'));
  W.need = [need({ sp: 'nồi cơm điện', co: '1.2 lít', tim: 'nồi cơm 1.2 lít', mau: true })]; W.reply = [rep(['Em gửi anh 3 mẫu tham khảo nha.'], { pick: [1] })]; clock += 60000; W.say('S', 'nồi 1.2 lít'); await W.cron();
  const c2 = W.sent.find(s => s.uid === 'S' && s.msg.quick_replies); ok(c2 && c2.msg.attachment.payload.elements.length === 1 && /1\.2 lít/.test(c2.msg.attachment.payload.elements[0].title), 'chỉ gửi mẫu đúng cỡ', c2 && c2.msg.attachment.payload.elements.map(e => e.title)); ok(/Em gửi (anh|mình) 1 mẫu/.test(W.texts('S').join()), 'số mẫu trong câu đúng số thẻ', W.texts('S'));
  W.need = [need({ sp: 'nồi cơm điện', hang: 'Sunhouse', tim: 'nồi cơm điện Sunhouse', mau: true })]; W.reply = [rep(['Dạ để em nhờ nhân viên tìm thêm mẫu rồi nhắn anh nha.'], { handoff: true })]; W.notes = []; clock += 60000; W.say('T', 'Có mẫu nào của sunhouse ko'); await W.cron();
  ok(W.sent.some(s => s.uid === 'T' && s.msg.quick_replies) && !/nhân viên/.test(W.texts('T').join()) && !W.notes.some(n => /cần nhân viên/.test(n.title)), 'có mẫu thật thì gửi luôn, không hẹn nhân viên tìm', [W.texts('T'), W.notes]);
  {   // trang tìm: lưới khuyến mãi mọi hãng ở trên, kết quả thật dưới "Danh sách sản phẩm"
    const of = globalThis.fetch, li = n => '<a href="/may-lanh/' + CB.plain(n).replace(/[^a-z0-9]+/g, '-') + '"><h3>' + n + '</h3></a>';
    globalThis.fetch = async () => new Response(['Livotec Inverter 1 HP DHV09J', 'Samsung Inverter 1 HP AR40'].map(li).join('') + '<h2> Danh sách sản phẩm</h2>' + ['Daikin Inverter 1.5 HP FTKB35', 'Daikin Inverter 1 HP ATKB25 Mẫu mới'].map(li).join(''));
    const L = await AI.dmxSearch('máy lạnh daikin', 12); globalThis.fetch = of; ok(L.length === 4 && /^Daikin/.test(L[0].name) && /Livotec/.test(L[2].name), 'đọc đúng danh sách kết quả', L.map(x => x.name));
    ok(AI.locMau(L, need({ sp: 'máy lạnh', hang: 'Daikin', co: '1.5 HP' })).list.map(x => x.name).join() === 'Daikin Inverter 1.5 HP FTKB35', 'Daikin 1.5 HP');
    ok(AI.locMau([{ name: 'LG Smart TV 65QNED70BSA', url: 'https://www.dienmayxanh.com/tivi/smart-tivi-lg-4k-65-inch-65qned70bsa' }, { name: 'TCL Google TV 55T6D', url: 'https://www.dienmayxanh.com/tivi/google-tivi-tcl-4k-55-inch-55t6d' }], need({ sp: 'tivi', co: '55 inch' })).list.length === 1, 'cỡ tivi lấy từ link');
  }
  { const of = globalThis.fetch; globalThis.fetch = async () => new Response('<a href="/noi-com-dien/a-b1"><h3>Nồi cơm Sharp A1</h3><strong>990.000₫</strong></a><a href="/noi-com-dien/a-b2"><h3>Nồi cơm Sharp A2</h3>Ngừng kinh doanh</a>');
    const L = await AI.dmxSearch('nồi', 12); globalThis.fetch = of; ok(L.length === 1 && L[0].name === 'Nồi cơm Sharp A1' && !JSON.stringify(L).includes('990'), 'bỏ mẫu web ngừng bán, không giữ giá', L); }
  const F = (n, l) => AI.locMau((l || NOI).map(x => ({ name: x, url: 'https://www.dienmayxanh.com/noi-com-dien/' + CB.plain(x).replace(/[^a-z0-9]+/g, '-') })), need(n)).list.length;
  ok(F({ sp: 'nồi cơm điện', hang: 'Sharp' }) === 1 && F({ sp: 'nồi cơm điện', hang: 'Zanobu' }) === 0, 'lọc hãng'); ok(F({ sp: 'nồi cơm điện', ma: 'SHD8911' }) === 1 && F({ sp: 'nồi cơm điện', ma: 'SHD8602' }) === 0, 'lọc mã');
  ok(F({ sp: 'tivi', co: '55 inch' }, ['Smart Tivi Samsung 4K 55 inch UA55', 'Smart Tivi LG 65 inch 65UR']) === 1 && F({ sp: 'tủ lạnh', co: '4 người' }, ['Samsung Inverter 300 lít RT29']) === 1 && F({ sp: 'máy lạnh', co: '1.5 HP' }, ['Máy lạnh Daikin 1 HP', 'Máy lạnh Daikin 1.5 HP']) === 1, 'lọc cỡ');
  const B = (m, biet) => AI.soat([m], { src: 'fb', biet: biet || 'khách hỏi nồi cơm sharp 1.8 lít', mau: true, maps: 'https://maps.app.goo.gl/x' }).map(x => x.k).join();
  ok(B('Dạ có nồi Tiffani 1 lít nha.').includes('bia') && B('Anh xem SHD8602 nha.').includes('bia') && B('Nồi Toshiba nấu ngon ạ.').includes('bia') && B('Nồi Sharp 2.2 lít nha.').includes('bia'), 'soát: bịa hãng, mã, cỡ');
  ok(B('Nồi Sharp 1.8 lít hợp nhà 4 người nha.') === '' && B('Dạ shop ở 07 Lê Văn Hiến, Ngũ Hành Sơn, bản đồ https://maps.app.goo.gl/x nha.') === '' && B('Trả góp qua Home Credit, FE Credit, chỉ cần CCCD ạ.', AI.KB) === '', 'soát: câu thật không bị bắt', [B('Nồi Sharp 1.8 lít hợp nhà 4 người nha.'), B('Trả góp qua Home Credit, FE Credit, chỉ cần CCCD ạ.', AI.KB)]);
  ok(AI.boTen('Dạ em báo bạn Thọ nhắn anh nha.') === 'Dạ em báo nhân viên bán hàng nhắn anh nha.' && AI.boTen('Em báo nhân viên kiểm tra nha, nhân viên giao hàng sẽ gọi.') === 'Em báo nhân viên bán hàng kiểm tra nha, nhân viên giao hàng sẽ gọi.' && AI.boTen('Bạn trực sẽ nhắn ạ.') === 'Nhân viên bán hàng sẽ nhắn ạ.' && AI.boTen('Em nhờ Huy xem kho nha.', 'Huy') === 'Em nhờ nhân viên bán hàng xem kho nha.' && AI.boTen('Anh ghé trực tiếp xem máy nha.') === 'Anh ghé trực tiếp xem máy nha.' && AI.boTen('Em báo nhân viên bán hàng Thọ nha.') === 'Em báo nhân viên bán hàng nha.', 'không nêu tên nhân viên', AI.boTen('Em báo nhân viên bán hàng Thọ nha.'));
  ok(AI.boXung('Dạ anh Oanh tham khảo mẫu này nha.', 'Oanh') === 'Dạ mình tham khảo mẫu này nha.', 'bỏ "mình Oanh"', AI.boXung('Dạ anh Oanh tham khảo mẫu này nha.', 'Oanh'));
}
/* 8. bộ đề tự chạy khi đổi bản máy */
{
  const W = world(); await W.init(); await W.kvSet(0, 'chat_de', { ver: AI.BOT_VER - 1, st: 'done', res: [] }); W.need = [need({ sp: 'tủ lạnh' })]; W.reply = [rep(['Nhà mình mấy người ạ?'])];
  for (let i = 0; i < 12; i++) { clock += 60000; await W.cron(); }
  const d = await W.R['GET /api/chat/de'](W.env); ok(d.st === 'done' && d.i === DE.length && d.res.length === DE.length, 'chấm đủ câu', [d.st, d.i]); ok(W.sent.length === 0, 'chấm không gửi cho ai'); ok(W.notes.filter(n => /Chấm máy/.test(n.title)).length === 1, 'báo kết quả 1 lần');
}
console.log((fails ? 'CÒN ' + fails + ' LỖI / ' : 'ĐẠT HẾT ') + cnt + ' mục');
process.exit(fails ? 1 : 0);
