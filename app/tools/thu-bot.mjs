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
const cho = []; let bom = false;   // hàng chờ theo giờ ảo: việc chạy song song vẫn đúng thứ tự thời gian
const chay = () => { bom = false; if (!cho.length) return; cho.sort((a, b) => a.at - b.at || a.i - b.i); const x = cho.shift(); clock = Math.max(clock, x.at); x.f(); if (cho.length && !bom) { bom = true; setImmediate(chay); } };
let soCho = 0; globalThis.setTimeout = (f, ms) => { cho.push({ at: clock + Math.max(0, ms || 0), i: soCho++, f }); if (!bom) { bom = true; setImmediate(chay); } return 0; };
AbortSignal.timeout = () => undefined;

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chatRoutes, isAuto } = await import('../src/chat.js');
const AI = await import('../src/chatai.js');
const CB = await import('../src/chatbot.js');
const { DE } = await import('../src/chatde.js');
const NV = await import('../src/chatnv.js');
const CH = await import('../src/chatcho.js');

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
  const R = chatRoutes({ session: async () => ({ level: 2, role: 'admin', name: '' }), body: async r => r && r.headers ? (r.json ? r.json() : {}) : r || {}, kvGet, kvSet, notify: async (e, o) => { W.notes.push(o); }, staffNames: async () => [], fail: (c, m) => { throw new Error(m); }, ADMIN_SHOW: 'QL', PC: { _duties: async () => [{ k: 'mxh', n: W.duty || 'Hiền (12)' }], _today: async () => ({ items: [{ k: 'mxh', n: 'Hiền (12)' }] }) } });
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
const need = o => Object.assign({ nho: [], hen: '', mau: false, sl: 0, hieu: '', sp: '', hang: '', ma: '', co: '', tim: '', gia: false, nsach: '', kho: false, ts: false, khongso: false, nv: false, xong: false }, o);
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
/* 10. số tiền nhân viên gõ, câu báo giá, giờ hỏi lại (4.38.0) */
{
  const G = { '5990': 5990000, '5.990': 5990000, '5.990.000': 5990000, '5990000': 5990000, '5tr99': 5990000, '5tr9': 5900000, '5,99': 5990000, '5.99tr': 5990000, '12tr': 12000000, '12': 12000000, '12.5': 12500000, '990k': 990000, '990': 990000, '1.290k': 1290000, '5.990.000đ': 5990000, 'abc': 0, '5..9': 0, '': 0 };
  for (const k in G) ok(NV.docGia(k) === G[k], 'đọc giá ' + k, NV.docGia(k));
  ok(NV.giaTxt(5990000) === '5.990.000đ', 'viết giá');
  for (const t of ['Dạ 990k ạ', 'máy này 5.990.000 chị ơi', '5tr9 anh nha', 'giảm còn 7.490 thôi ạ']) ok(NV.coSoTien(t), 'có số tiền: ' + t);
  for (const t of ['Dạ đang chạy giá tốt ạ', 'máy 9 kg nha chị', 'gọi em 0905 123 456 nha', 'Phòng 20m2 lấy 1.5 HP ạ', 'nhà 4 người ạ', 'https://www.dienmayxanh.com/may-lanh/abc-12.345']) ok(!NV.coSoTien(t), 'không phải tiền: ' + t);
  const c1 = NV.cauGia({ items: [{ ten: 'Máy sấy LG 9 Kg RH90V9', gia: 9990000 }], ghi: 'đã gồm công lắp', x: 'chi', nick: 'Lan', v: 0 });
  ok(c1 === 'Dạ máy sấy LG 9 Kg RH90V9 bên em đang chạy giá tốt 9.990.000đ nha chị. Đã gồm công lắp. Chị ưng thì nhắn em, hoặc ghé 07 Lê Văn Hiến xem máy trực tiếp nha.', 'câu 1 mẫu', c1);
  const c2 = NV.cauGia({ items: [{ ten: 'Máy sấy A', gia: 5e6 }, { ten: 'Máy sấy B', gia: 6e6 }], x: '', v: 1 }); ok(/:\nMáy sấy A: 5\.000\.000đ\nMáy sấy B: 6\.000\.000đ\nMình ưng mẫu nào/.test(c2) && !/quà|\{/.test(c2), 'câu nhiều mẫu', c2);
  const T = (a, l, s) => { const g = NV.gioHoi({ at: RD.parse('2026-12-28T' + a + ':00+07:00'), lastIn: RD.parse('2026-12-28T' + l + ':00+07:00'), src: s || 'fb', open: 480, close: 1320 }); return g ? new RD(g + 7 * 36e5).toISOString().slice(8, 16) : 0; };
  ok(T('10:10', '10:00') === '29T09:00' && T('20:40', '20:30') === '29T09:00' && T('08:10', '08:05') === '28T19:00' && T('08:10', '08:05', 'zl') === '29T09:00' && T('21:50', '08:20') === 0, 'giờ hỏi lại', [T('10:10', '10:00'), T('08:10', '08:05'), T('21:50', '08:20')]);
  ok(NV.thoiHoi(['ok chốt nhé em']) && NV.thoiHoi(['chị mua rồi em']) && NV.thoiHoi(['thôi ko mua nữa']) && !NV.thoiHoi(['để chị suy nghĩ', 'chị xem đã', 'mẫu này có inverter ko']), 'khách đã chốt / từ chối');
  ok(['ok em', 'Dạ cảm ơn shop', '[Nhãn dán]', '', '👍'].every(NV.khoiDap) && !['ok giao mấy giờ', '[Ảnh]', 'còn hàng k'].some(NV.khoiDap), 'tin không cần đáp', [NV.khoiDap('[Ảnh]'), NV.khoiDap('[Nhãn dán]')]);
  ok(['Dạ, nhân viên trực đã liên hệ rồi ak', 'nv bên em vừa gọi chị rồi', 'có bạn mới nhắn zalo rồi'].every(NV.daLienHe) && !['nhân viên đã gọi chưa em', 'sao chưa ai liên hệ', 'chị gọi rồi mà không ai nghe', 'mẫu này còn không'].some(NV.daLienHe), 'nhân viên đã liên hệ rồi', ['Dạ, nhân viên trực đã liên hệ rồi ak', 'nv bên em vừa gọi chị rồi', 'có bạn mới nhắn zalo rồi', 'nhân viên đã gọi chưa em', 'sao chưa ai liên hệ', 'chị gọi rồi mà không ai nghe'].map(NV.daLienHe));
  { const D = 'Vật tư → combo\nNoel → giá tốt (hết 27/12)\nBốc thăm → xếp hàng (hết 16h30 26/12)\nTết → mở cửa mùng 4 (hết 05/01)', n = t => NV.dayCon(D, RD.parse(t + ':00+07:00')).split('\n').map(l => l.split(' ')[0]).join();
    ok(n('2026-12-23T18:00') === 'Vật,Noel,Bốc,Tết' && n('2026-12-26T16:29') === 'Vật,Noel,Bốc,Tết' && n('2026-12-26T16:31') === 'Vật,Noel,Tết' && n('2026-12-27T23:59') === 'Vật,Noel,Tết' && n('2026-12-28T00:01') === 'Vật,Tết' && n('2027-01-06T08:00') === 'Vật' && NV.dayCon('', clock) === '' && NV.dayCon(undefined, clock) === '', 'dòng dạy máy hết hạn thì bỏ', ['2026-12-23T18:00', '2026-12-26T16:31', '2026-12-28T00:01', '2027-01-06T08:00'].map(n)); }
  ok(['Đơn từ 500k trở lên bên em giao miễn phí, dưới 500k thì phí tuỳ xa gần ạ.', 'Dạ đơn dưới 500 nghìn bên em tính phí giao nha chị.', 'Đơn trên 500.000đ là giao miễn phí ạ.'].every(t => !AI.hasPrice(t) && !NV.coSoTien(t)) && ['Nồi chiên giá từ 500k, giao miễn phí nha.', 'Đơn từ 500k giao miễn phí, máy này 5.990.000đ ạ.', 'Phí giao đơn này 30k ạ.', 'Máy này 500k ạ', 'Đơn này 500k, giao miễn phí ạ'].every(t => AI.hasPrice(t)), 'mốc phí giao 500k được nói, giá máy thì không', ['Đơn từ 500k trở lên bên em giao miễn phí, dưới 500k thì phí tuỳ xa gần ạ.', 'Đơn trên 500.000đ là giao miễn phí ạ.', 'Nồi chiên giá từ 500k, giao miễn phí nha.'].map(t => [AI.hasPrice(t), NV.coSoTien(t)]));
  ok(!AI.askPrice('cho hỏi phí ship bao nhiu') && !AI.askPrice('tiền giao hàng bao nhiêu tiền e') && AI.askPrice('giá tủ này với phí ship bao nhiêu') && AI.askPrice('cái này bao nhiêu tiền') && AI.askPrice('máy này bnh'), 'hỏi phí giao khác hỏi giá');
  ok(/HÀNG MỚI[^\n]*30 ngày[^\n]*1-1/.test(AI.KB) && !/HÀNG MỚI[^\n]*(10%|7 ngày)/.test(AI.KB) && /500 nghìn/.test(AI.KB), 'chính sách đổi trả, phí giao theo anh chốt');
  ok(NV.docHen('2026-12-29 17:00', clock).t === '17:00' && NV.docHen('2026-12-01', clock) === null && NV.docHen('mai', clock) === null && NV.henTxt({ d: '2026-12-29', t: '17:00' }) === '17:00 thứ Ba 29/12', 'lịch hẹn');
  ok(AI.soat(['Bên em có mẫu lấy nước ngoài đó chị.'], { src: 'fb', mau: false }).some(x => x.k === 'hua') && AI.soat(['Bên em có hỗ trợ trả góp nha, chị cần CCCD thôi.'], { src: 'fb', mau: false }).length === 0 && !AI.soat(['Bên em có nhiều mẫu lắm, nhà mình mấy người ạ?'], { src: 'fb', mau: false }).some(x => x.k === 'hua'), 'soát: khoe có mẫu mà không gửi');
  const st = { cards: ['Máy sấy Casper 7 kg', 'Máy sấy LG 9 kg', 'Máy sấy Aqua 8 kg'] };
  ok(NV.mauHoi(st, { sp: 'máy sấy quần áo', text: 'mẫu 2 giá sao em' }).join() === 'Máy sấy LG 9 kg' && NV.mauHoi(st, { sp: 'máy sấy quần áo', hang: 'Aqua', text: 'aqua nhiêu' }).join() === 'Máy sấy Aqua 8 kg' && NV.mauHoi(st, { sp: 'máy sấy quần áo', text: 'giá sao' }).length === 3 && NV.mauHoi(st, { sp: 'tivi', hang: 'LG', co: '55 inch' }).join() === 'Tivi LG 55 inch', 'mẫu khách đang hỏi giá', NV.mauHoi(st, { sp: 'tivi', hang: 'LG', co: '55 inch' }));
}
const vnT = s => RD.parse(s + ':00+07:00');
/* 11. báo giá 1 chạm: ô chờ giá → nhân viên gõ số → gửi, máy tư vấn tiếp; hôm sau hỏi lại đúng 1 lần */
{
  clock = vnT('2026-12-29T10:00');
  const W = world(); await W.init(); W.html = q => /sấy/.test(q) ? SAY : [];
  const conv = async id => (await W.R['GET /api/chat/m'](W.env, null, new URL('http://x/?id=fb:' + id))).conv;
  W.need = [need({ sp: 'máy sấy quần áo', tim: 'máy sấy quần áo', nho: ['nhà 4 người'] })]; W.reply = [rep(['Chị xem mấy mẫu này nha.'], { pick: [1, 2] })];
  W.say('A', 'nhà c 4 người cần máy sấy'); await W.cron(); clock += 60000; W.say('A', 'Báo giá mẫu 2'); await W.cron();
  let c = await conv('A'); ok(c.bg && c.bg.m.length === 1 && /LG 9 Kg/.test(c.bg.m[0]) && c.bot === 'off', 'ô chờ báo giá đúng mẫu', c.bg); ok(/máy sấy quần áo · nhà 4 người · đã xem 2 mẫu/.test(c.hs), 'hồ sơ khách', c.hs);
  const P = (b, k) => W.R['POST /api/chat/' + (k || 'bg')](W.env, Object.assign({ id: 'fb:A' }, b));
  let x = await P({ items: [{ ten: c.bg.m[0], gia: '9990' }], xem: 1, cu: 1 }); ok(/9\.990\.000đ/.test(x.text) && !Object.keys(x.cu).length, 'xem trước', x);
  x = await P({ items: [{ ten: c.bg.m[0], gia: '99x' }], xem: 1 }); ok(!x.text && /chưa đúng/.test(x.sai), 'giá gõ sai', x);
  let er = ''; try { await P({ items: [{ ten: c.bg.m[0], gia: '' }] }); } catch (e) { er = e.message; } ok(/Nhập giá/.test(er) && !W.texts('A').some(t => /9\.990/.test(t)), 'chưa có giá thì không gửi', er);
  clock += 60000; await P({ items: [{ ten: c.bg.m[0], gia: '9990' }], ghi: 'đã gồm công lắp' });
  c = await conv('A'); ok(/9\.990\.000đ/.test(W.texts('A').pop()) && !c.bg && c.bot === 'on' && !c.wait && c.who === 'QL', 'gửi giá, máy tư vấn tiếp', [W.texts('A').pop(), c]);
  x = await P({ items: [{ ten: 'Máy sấy bơm nhiệt LG 9 Kg RH90V9PV8N' }], xem: 1, cu: 1 }); ok(Object.values(x.cu)[0] && Object.values(x.cu)[0].gia === '9.990.000đ', 'nhớ giá đã báo', x.cu);
  W.prompts = []; W.need = [need({ sp: 'máy sấy quần áo' })]; W.reply = [rep(['Dạ chị cứ xem thêm nha.'])]; clock += 60000; W.say('A', 'để c suy nghĩ đã'); await W.cron();
  ok(W.texts('A').pop() === 'Chị cứ xem thêm nha.' && W.prompts.every(p => /HỒ SƠ KHÁCH/.test(p) && /nhà 4 người/.test(p) && /Nhân viên đã báo giá: Máy sấy bơm nhiệt LG/.test(p)), 'máy đọc hồ sơ', W.texts('A'));
  // khách B: nhân viên tự gõ giá trong khung chat · khách C: đã chốt · khách D: nhân viên gõ giá trên Fanpage
  W.say('B', 'máy sấy giá sao'); W.say('C', 'máy sấy giá sao'); W.say('D', 'máy sấy giá sao'); W.need = [need({ sp: 'máy sấy quần áo', gia: true })]; W.reply = [rep(['Em báo nhân viên bán hàng nhắn giá nha.'])]; await W.cron();
  ok((await conv('B')).bg, 'hỏi giá bằng chữ cũng có ô báo giá'); await P({ id: 'fb:B', text: 'Dạ 5tr9 anh nha' }, 'send'); await P({ id: 'fb:C', text: 'Dạ 5tr9 anh nha' }, 'send'); await P({ id: 'fb:C', text: 'Dạ đợi em xíu' }, 'send');
  ok(!(await conv('B')).bg && W.bot('B').qt && W.bot('B').why === 'staff', 'nhân viên tự gõ giá', W.bot('B')); clock += 120000; W.say('C', 'ok chốt nhé'); W.say('D', '5tr9 anh ơi', 'NV', 8000); await W.cron(); await P({ id: 'fb:C', text: 'Dạ em lên đơn nha' }, 'send');
  ok(W.bot('D').qt && !W.bot('D').bg, 'giá gõ trên Fanpage cũng tính', W.bot('D'));
  const n = {}; for (const k of 'ABCD') n[k] = W.texts(k).length;
  for (const h of ['12:00', '14:00', '18:00', '21:00']) { clock = vnT('2026-12-29T' + h); await W.cron(); } ok([...'ABCD'].every(k => W.texts(k).length === n[k]), 'cùng ngày chưa hỏi lại', [...'ABCD'].map(k => W.texts(k).slice(n[k])));
  clock = vnT('2026-12-30T08:30'); await W.kvSet(0, 'chat_care', '2026-12-30'); await W.cron(); ok(W.texts('A').length === n.A, 'chưa tới 9 giờ');
  for (const h of ['09:00', '09:05', '12:00', '18:00']) { clock = vnT('2026-12-30T' + h); await W.cron(); }
  ok(['A', 'B', 'D'].every(k => W.texts(k).length === n[k] + 1 && /07 Lê Văn Hiến/.test(W.texts(k).pop()) && /hôm qua/.test(W.texts(k).pop())), 'hôm sau hỏi lại đúng 1 lần', ['A', 'B', 'D'].map(k => W.texts(k).slice(n[k]))); ok(W.texts('C').length === n.C, 'khách đã chốt thì không hỏi', W.texts('C').slice(n.C));
}
/* 12. trực thay: nhân viên đã vào rồi quên */
{
  clock = vnT('2026-12-28T20:00');
  const W = world(); await W.init(); W.html = () => SAY; W.need = [need({ sp: 'máy sấy quần áo', tim: 'máy sấy' })]; W.reply = [rep(['Em xin lỗi để chị chờ. Máy 9 kg hợp nhà 5 người nha.'])];
  for (const [k, a, b] of [['A', 'máy sấy nào hợp nhà 5 người', 'máy 9kg đủ ko e'], ['B', 'máy sấy nào tốt', 'ok cảm ơn em'], ['C', 'máy sấy', 'làm ăn kiểu gì vậy, bực mình quá']]) { W.say(k, a); await W.cron(); W.say(k, 'Dạ chị đợi em xem', 'NV'); clock += 60000; await W.cron(); W.say(k, b); await W.cron(); }
  const n = {}; for (const k of 'ABC') n[k] = W.texts(k).length; ok(W.bot('A').why === 'staff', 'nhân viên đang giữ khách');
  clock = vnT('2026-12-29T08:01'); await W.kvSet(0, 'chat_care', '2026-12-29'); await W.kvSet(0, 'chat_poll', { t: clock - 60000 }); await W.cron(); ok(W.texts('A').length === n.A, 'chưa đủ 12 giờ', W.texts('A').slice(n.A));
  W.prompts = []; clock = vnT('2026-12-29T08:30'); await W.cron();
  ok(W.texts('A').length === n.A + 1 && W.bot('A').why !== 'staff' && W.prompts.some(p => /KHÁCH ĐÃ CHỜ LÂU/.test(p)), 'máy trả lời thay', [W.texts('A').slice(n.A), W.bot('A')]);
  ok(W.texts('B').length === n.B && W.texts('C').length === n.C && W.bot('C').why === 'staff', 'cảm ơn / phàn nàn: máy không chen', [W.texts('B').slice(n.B), W.texts('C').slice(n.C)]);
  clock += 60000; await W.cron(); ok(W.texts('A').length === n.A + 1, 'chỉ trả lời 1 lần'); clock += 60000; W.say('A', 'nhà 5 người thì sao'); await W.cron(); ok(W.texts('A').length === n.A + 2, 'khách nhắn tiếp thì máy tư vấn tiếp', W.texts('A').slice(n.A));
  {
    const Z = world(); clock = vnT('2026-12-28T20:00'); await Z.init(); Z.need = W.need; Z.reply = W.reply; Z.html = () => SAY; for (const [k, b] of [['A', 'nhân viên trực đã liên hệ rồi ak'], ['B', 'FPT rẻ hơn e']]) { Z.say(k, 'máy sấy'); await Z.cron(); Z.say(k, 'đợi em', 'NV'); clock += 60000; await Z.cron(); Z.say(k, b); await Z.cron(); }
    await Z.env.DB.raw.exec("UPDATE chat_conv SET src='zl'"); const q = ['A', 'B'].map(k => Z.texts(k).length); clock = vnT('2026-12-30T08:30'); await Z.kvSet(0, 'chat_care', '2026-12-30'); await Z.kvSet(0, 'chat_poll', { t: clock - 60000 }); await Z.cron();
    ok(['A', 'B'].every((k, i) => Z.texts(k).length === q[i]) && Z.bot('B').why === 'staff', 'đã liên hệ rồi / chờ quá 36 giờ: máy không nhắn');
  }
  const V = world(); clock = vnT('2026-12-28T20:00'); await V.init({ thay: 0 }); V.need = W.need; V.reply = W.reply; V.html = () => SAY; V.say('A', 'máy sấy'); await V.cron(); V.say('A', 'đợi em', 'NV'); clock += 60000; await V.cron(); V.say('A', '9kg đủ ko'); await V.cron(); const m = V.texts('A').length;
  clock = vnT('2026-12-29T09:30'); await V.cron(); ok(V.texts('A').length === m, 'đặt 0 giờ = tắt trực thay');
}
/* 13. nhớ khách: đổi món, lịch hẹn, xoá trí nhớ */
{
  clock = vnT('2026-12-28T10:00'); const t = clock; let m = NV.nhoKhach(null, need({ sp: 'máy lạnh', hang: 'Daikin', co: '1.5 HP', nho: ['phòng 20 m2', 'giá 5 triệu'], hen: '2026-12-29 17:00' }), [{ name: 'Máy lạnh Daikin 1.5 HP FTKB35' }], t);
  m = NV.nhoKhach(m, need({ sp: 'máy lạnh', nho: ['Phòng 20 m2'] }), [], t); ok(m.co === '1.5 HP' && m.ct.length === 1 && m.xem.length === 1, 'giữ điều đã biết, không nhớ giá', m);
  const h1 = NV.hoSo({ mem: m }, null, t, true); ok(h1 === 'tìm máy lạnh Daikin 1.5 HP · phòng 20 m2 · hẹn 17:00 thứ Ba 29/12 · đã xem 1 mẫu', 'dòng ghim', h1);
  m = NV.nhoKhach(m, need({ sp: 'tủ lạnh' }), [], t); ok(m.sp === 'tủ lạnh' && !m.co && !m.xem.length && /Daikin 1\.5 HP/.test(m.cu[0]) && !/hẹn/.test(NV.hoSo({ mem: m }, null, t + 3 * 864e5, true)), 'đổi món; hẹn đã qua thì bỏ', m);
  const W = world(); await W.init(); W.html = () => SAY; W.need = [need({ sp: 'máy sấy quần áo', hen: '2026-12-31 15:00' })]; W.reply = [rep(['Dạ em chờ chị 15 giờ thứ Năm nha.'], { tag: 'tv' })]; W.say('A', '3h chiều thứ 5 c qua xem máy sấy'); await W.cron();
  const row = () => W.env.DB.raw.prepare("SELECT tag, bot FROM chat_conv WHERE id='fb:A'").get(); ok(row().tag === 'hen' && /15:00/.test(JSON.stringify(W.bot('A').mem.hen)), 'có lịch hẹn thì gắn nhãn hẹn', row());
  W.notes = []; for (const d of ['29', '30', '31']) { clock = vnT('2026-12-' + d + 'T09:40'); await W.kvSet(0, 'chat_poll', { t: clock - 60000 }); await W.cron(); } ok(!W.notes.some(n => /hẹn qua xem/.test(n.title)), 'chưa tới ngày hẹn thì không nhắc gọi lại', W.notes.map(n => n.title));
  clock = vnT('2027-01-01T09:40'); await W.cron(); ok(W.notes.some(n => /hẹn qua xem/.test(n.title)), 'hôm sau ngày hẹn mới nhắc', W.notes.map(n => n.title));
  await W.R['POST /api/chat/act'](W.env, { id: 'fb:A', a: 'quen' }); ok(!W.bot('A').mem, 'xoá điều máy nhớ');
}
/* 14. tự học tối Chủ nhật: gom, kiểm, duyệt mới vào Dạy máy */
{
  clock = vnT('2027-01-02T15:00'); const W = world(); await W.init({ teach: 'Máy lạnh phòng 15m² → 1.5 HP' }); W.html = () => SAY; W.need = [need({ sp: 'máy lạnh' })]; W.reply = [rep(['Em nhờ nhân viên bán hàng trả lời chị nha.'], { handoff: true, note: 'Khách hỏi vật tư ống đồng' })];
  W.say('A', 'lắp máy lạnh có kèm ống đồng ko e'); await W.cron(); await W.R['POST /api/chat/send'](W.env, { id: 'fb:A', text: 'Dạ bên em kèm sẵn 3 mét ống đồng khi lắp máy lạnh nha chị' });
  W.say('B', 'có nhận lắp máy cũ ko'); await W.cron(); W.say('C', 'máy lạnh giá sao'); await W.cron(); await W.R['POST /api/chat/send'](W.env, { id: 'fb:C', text: 'Dạ máy này 7.990.000đ nha chị, giá đang tốt lắm ạ' });
  ok((await W.kvGet(0, 'chat_bi')).length === 2, 'ghi câu máy bí, câu hỏi giá thì không', await W.kvGet(0, 'chat_bi'));
  const of = globalThis.fetch; let hp = ''; globalThis.fetch = async (u, o) => { const p = o && o.body && String(u).includes('generativelanguage') ? JSON.parse(o.body).contents[0].parts[0].text : ''; if (!p.startsWith('Bạn giúp cửa hàng')) return of(u, o); hp = p;
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ hoc: [{ q: 'Lắp máy lạnh có kèm ống đồng không', a: 'Dạ bên em kèm sẵn 3 mét ống đồng nha.', tu: [1] }, { q: 'Bảo hành mấy năm', a: 'Dạ bảo hành 5 năm nha.', tu: [1] }, { q: 'Giá máy', a: 'Dạ 7.990.000đ nha.', tu: [1] }], bi: [{ q: 'Có nhận lắp máy cũ không', n: 1 }] }) }] } }] })); };
  W.notes = []; clock = vnT('2027-01-03T19:59'); await W.kvSet(0, 'chat_poll', { t: clock - 60000 }); await W.kvSet(0, 'chat_care', '2027-01-03'); await W.cron(); ok(!hp, 'chưa tới 20 giờ'); clock = vnT('2027-01-03T20:01'); await W.cron();
  ok(hp && /ống đồng/.test(hp) && !/7\.990/.test(hp) && /lắp máy cũ/.test(hp), 'không đưa câu có giá đi học', hp.slice(120, 600)); const g = await W.R['GET /api/chat/hoc'](W.env); ok(g.items.length === 2 && g.items[0].a && !g.items[1].a, 'bỏ câu có giá, câu có số lạ', g.items);
  ok(W.notes.filter(n => /xin học 2 câu/.test(n.title) && n.url === '/#chathoc').length === 1, 'báo ADMIN'); hp = ''; clock += 60000; await W.cron(); ok(!hp, 'mỗi tuần 1 lần');
  const H = b => W.R['POST /api/chat/hoc'](W.env, b); let er = ''; try { await H({ a: 'ok', id: g.items[1].id, q: g.items[1].q, tl: '' }); } catch (e) { er = e.message; } ok(/Nhập câu/.test(er), 'chưa có câu trả lời thì không duyệt', er);
  await H({ a: 'ok', id: g.items[0].id, q: g.items[0].q, tl: g.items[0].a }); const L = await H({ a: 'bo', id: g.items[1].id }); const tc = (await W.kvGet(0, 'chat_cfg')).teach; ok(!L.items.length && tc.split('\n').length === 2 && /ống đồng không" → Dạ bên em kèm sẵn 3 mét/.test(tc), 'duyệt mới vào Dạy máy', tc); globalThis.fetch = of;
}
/* 8. bộ đề tự chạy khi đổi bản máy */
{
  const W = world(); await W.init(); await W.kvSet(0, 'chat_de', { ver: AI.BOT_VER - 1, st: 'done', res: [] }); W.need = [need({ sp: 'tủ lạnh' })]; W.reply = [rep(['Nhà mình mấy người ạ?'])];
  for (let i = 0; i < 20; i++) { clock += 60000; await W.cron(); }
  const d = await W.R['GET /api/chat/de'](W.env); ok(d.st === 'done' && d.i === DE.length && d.res.length === DE.length, 'chấm đủ câu', [d.st, d.i]); ok(W.sent.length === 0, 'chấm không gửi cho ai'); ok(W.notes.filter(n => /Chấm máy/.test(n.title)).length === 1, 'báo kết quả 1 lần');
}
/* 15. khách nào thật sự đang chờ (4.95.0) */
{
  for (const t of ['A đặt cái này nhé', 'k cần . mình mún mua mẫu này', 'Vậy mình mua bên bạn giá đó', 'Mua 3 cái, 3 thẻ nhớ 64gb', 'chốt đơn giúp chị', 'Lấy luôn em', 'ok chốt', 'giao cho anh số 12 Lê Văn Hiến', 'lên đơn cho chị nha', 'đặt hàng giúp anh']) ok(CH.chotDon(t), 'đặt hàng: ' + t);
  for (const t of ['có áp dụng đặt hàng onl không ạ', 'Nếu như đặt hàng thì có liền k ạ', 'Có thể ship tới cho c dc ko', 'mình có thể giao sớm giúp mình dc k b. vì 5h30 mình đi làm', 'Mình cần mua máy giặt', 'em muốn mua tivi 43’ có 4k giá tầm 5-7tr', 'chưa mua cái này đâu', 'Cần mua loa bluetooth', 'mẫu này giá sao', 'Bao công lắp đặt']) ok(!CH.chotDon(t), 'không phải đặt hàng: ' + t);
  ok(!CH.khongCho('Chào shop', '', '') && !CH.khongCho('Alo', '', '') && CH.khongCho('Cảm ơn nha', '', 'Dạ 990k ạ') && CH.khongCho('Ok em', '', 'Dạ em gửi địa chỉ rồi nha') && !CH.khongCho('Ok', '', 'Dạ còn 580k ạ') && !CH.khongCho('Ok', '', 'Dạ còn 580 ạ') && !CH.khongCho('Dạ', '', 'Chị lấy mẫu này nha?') && CH.khongCho('#mua_hang', '', '') && !CH.khongCho('#ho_tro', '', ''), 'tin không cần trả lời');
  const t0 = clock, I = (text, at, att) => ({ dir: 'in', text, at, att }), O = (text, at, by_) => ({ dir: 'out', text, at, by_ });
  ok(CH.lyDoCho({ ms: [I('Có mẫu nào khác ko', t0), O('Em xin lỗi', t0 + 1, 'Tự động'), I('Ko sao em. Anh mua Chợ Lớn rồi', t0 + 2), O('Dạ không sao', t0 + 3, 'Tự động')], tu: t0, why: 'ai' }) === null, 'khách mua chỗ khác');
  ok(CH.lyDoCho({ ms: [I('0905 000 222', t0), O('Dạ em lưu số', t0 + 1, 'Tự động')], tu: t0 }) === 'goi', 'để lại số = cần gọi');

  clock = vnT('2026-12-28T10:00'); const W = world(); await W.init(); W.html = () => SAY; const q = id => W.env.DB.raw.prepare('SELECT * FROM chat_conv WHERE id=?').get('fb:' + id), badge = () => W.R['GET /api/chat/badge'](W.env), ds = async f => (await W.R['GET /api/chat'](W.env, {}, new URL('https://x/?f=' + (f || 'wait')))).items;
  W.need = [need({ sp: 'tủ lạnh' })]; W.reply = [rep(['Nhà mình mấy người ạ?'])];
  W.say('A', 'Mình muốn mua tủ lạnh'); await W.cron(); ok(!q('A').wait_since && (await badge()).wait === 0, 'máy trả lời trọn thì ra khỏi tab Chờ', q('A'));
  W.need = [need({ sp: 'tủ lạnh', gia: true })]; W.reply = [rep(['Dạ em báo nhân viên nhắn giá nha.'])];
  clock += 60000; W.say('B', 'tủ lạnh giá sao'); await W.cron(); ok(q('B').cho === 'gia' && q('B').wait_since, 'hỏi giá vẫn chờ', q('B').cho); await W.cron(); ok(q('B').assignee === 'Hiền (12)' && q('B').giao === 1 && !q('B').nhan, 'giao cho người trực', q('B'));
  // đặt hàng: báo khẩn, nhắc lại, bấm Nhận thì thôi
  W.need = [need({ sp: 'tủ lạnh' })]; W.reply = [rep(['Dạ em ghi nhận, nhân viên sẽ liên hệ ạ.'], { handoff: true, note: 'Khách đặt hàng' })]; W.notes = [];
  clock += 60000; W.say('C', 'A đặt cái này nhé'); await W.cron(); const dat = () => W.notes.filter(n => /^Khách đặt hàng: /.test(n.title));
  ok(q('C').cho === 'dat' && dat().length === 1 && dat()[0].urgent && dat()[0].admin && dat()[0].staff.includes('Hiền (12)') && !W.notes.some(n => /cần nhân viên/.test(n.title)), 'đặt hàng báo khẩn 1 tin', W.notes.map(n => n.title));
  const d1 = q('C').cho_n; for (let i = 0; i < 9; i++) { clock = d1 + (i + 1) * 60000; await W.cron(); } ok(dat().length === 1, 'chưa tới 10 phút thì chưa nhắc', dat().length); clock = d1 + 600000; await W.cron(); ok(dat().length === 2 && /nhắc lần 2/.test(dat()[1].title) && !W.notes.some(n => /Khách C chờ/.test(n.title)), 'nhắc lại sau 10 phút', W.notes.map(n => n.title));
  ok((await ds())[0].id === 'fb:C' && (await ds()).map(x => x.cho).join() === 'dat,gia' && (await badge()).dat === 1, 'đặt hàng lên đầu', (await ds()).map(x => x.cho));
  await W.R['POST /api/chat/act'](W.env, { id: 'fb:C', a: 'take' }); for (let i = 0; i < 15; i++) { clock += 60000; await W.cron(); } ok(dat().length === 2 && q('C').wait_since, 'đã Nhận thì thôi nhắc, khách vẫn ở tab Chờ', dat().length);
  await W.R['POST /api/chat/send'](W.env, { id: 'fb:C', text: 'Dạ em lên đơn cho anh rồi ạ' }); ok(!q('C').wait_since && !q('C').cho, 'trả lời xong thì hết chờ');
  // qua ngày: người trực mới nhận khách còn lại, khách quản lý giữ thì để nguyên
  W.say('D', 'tủ lạnh giá sao'); W.need = [need({ sp: 'tủ lạnh', gia: true })]; W.reply = [rep(['Dạ em báo nhân viên nhắn giá nha.'])]; await W.cron(); await W.R['POST /api/chat/act'](W.env, { id: 'fb:D', a: 'take' });
  W.duty = 'Vũ (15)'; clock = vnT('2026-12-29T09:00'); await W.kvSet(0, 'chat_poll', { t: clock - 60000 }); W.notes = []; await W.cron(); ok(q('B').assignee === 'Vũ (15)' && q('D').assignee === 'QL', 'chuyển người trực kế tiếp', [q('B').assignee, q('D').assignee]); ok(W.notes.some(n => /khách đang chờ từ hôm trước/.test(n.title)), 'báo khách còn lại', W.notes.map(n => n.title));
  // tin nhân viên đọc về trễ không xoá tin mới của khách
  W.say('E', 'mẫu này sao em'); await W.cron(); const tE = clock; W.env.DB.raw.exec("UPDATE chat_conv SET wait_since=" + (tE - 20000) + ', last_in=' + tE + " WHERE id='fb:E'"); W.env.DB.raw.exec("INSERT INTO chat_msg(conv,mid,dir,text,att,at) VALUES('fb:E','x1','in','còn màu trắng không em','[]'," + tE + ')');
  W.say('E', 'Dạ mẫu này 990k ạ', 'NV', 7000); W.conv.E[W.conv.E.length - 1].updated = 1; await W.R._cron(W.env);
  ok(q('E').wait_since, 'khách nhắn sau tin nhân viên thì vẫn chờ', q('E'));
  // quá 7 ngày: hỏi giá thì thôi, đặt hàng thì còn
  ok(CH.xepCho([{ cho: 'gia', last_in: 9 * 864e5, src: 'zl' }, { cho: 'cho', last_in: 3.5 * 864e5, src: 'zl' }], true, 10 * 864e5)[0].cho === 'cho', 'sắp hết hạn thì lên trước'); clock += 8 * 864e5; ok(!(await ds()).some(x => x.id === 'fb:B'), 'quá hạn trả lời thì ra khỏi tab Chờ');
}
/* 16. tốc độ: khách nhắn qua lại được trả lời trong cùng 1 phút; đang nghĩ mà khách nhắn thêm thì chỉ trả lời 1 lần */
{
  clock = vnT('2026-12-28T10:00'); const W = world(); await W.init(); W.html = () => SAY; await W.kvSet(0, 'line_sec', { k: 'x' }); let goi = 0;
  W.env.TU = { fetch: async r => { goi++; const x = await W.R['POST /api/chat/trong'](W.env, r); return new Response(JSON.stringify(x)); } };
  W.need = [need({ sp: 'tủ lạnh' })]; W.reply = [rep(['Nhà mình mấy người ạ?'])]; W.say('A', 'Mình muốn mua tủ lạnh', '', 4000); const t0 = clock, st = globalThis.setTimeout; let da = 0;
  globalThis.setTimeout = (f, ms) => st(() => { if (!da && W.texts('A').length === 1) { da = clock; W.say('A', 'nhà 4 người'); } f(); }, ms);
  await W.cron(); globalThis.setTimeout = st; const T = W.sent.filter(s => s.uid === 'A'); ok(T.length === 2 && T[1].at - t0 < 60000, 'trả lời 2 lượt trong 1 phút', T.map(s => s.at - t0)); ok(goi >= 2, 'mỗi lượt đọc chạy riêng', goi);
  for (const u of ['P', 'Q', 'R']) W.say(u, 'cần mua tủ lạnh'); clock += 60000; goi = 0; await W.cron(); ok(['P', 'Q', 'R'].every(u => W.texts(u).length === 1) && goi >= 3, '3 khách nhắn cùng lúc đều được trả lời', [goi, W.sent.length]);
  let er = ''; try { await W.R['POST /api/chat/trong'](W.env, { headers: new Headers() }); } catch (e) { er = e.message; } ok(er === 'Sai mã.', 'người ngoài không gọi được');
}
console.log((fails ? 'CÒN ' + fails + ' LỖI / ' : 'ĐẠT HẾT ') + cnt + ' mục');
process.exit(fails ? 1 : 0);
