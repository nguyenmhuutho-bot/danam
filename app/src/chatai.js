// 🤖 TRẢ LỜI BẰNG AI (app 4.9.0): Gemini (miễn phí, key dùng chung với Dashboard › Cài đặt đọc ảnh: kv gemini_key)
// + thông tin lấy từ web dienmayxanh.com (chính sách, tìm sản phẩm, thông số máy).
// Luật anh chốt 20/12: KHÔNG nói giá; chỉ nói điều có căn cứ (chính sách bên dưới / thông số lấy từ web ĐMX / thông tin cửa hàng);
// không chắc hoặc khách hỏi giá → "để em kiểm tra rồi báo" + báo nhân viên trực. Khuyến mãi chỉ nói chung chung "đang chạy giá tốt".
import { plain } from './chatbot.js';

const DMX = 'https://www.dienmayxanh.com';
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite'];

/** Chính sách ĐMX (đọc từ dienmayxanh.com ngày 20/12/2026). Chỉ ghi điều chắc chắn, không ghi phí giao (để nhân viên báo). */
export const KB = `CHÍNH SÁCH ĐIỆN MÁY XANH (nguồn dienmayxanh.com):
- Giao hàng: tính từ kho xuất hàng tới nhà khách. Dưới 30 km nhận trong 6 tiếng; 30–40 km trong 12 tiếng; 40–50 km trong 72 tiếng; 50–120 km trong 120 tiếng. Mốc nhận đơn giao trong ngày: máy lạnh 18h00, sản phẩm lắp đặt khác 22h00; đặt sau mốc (dưới 30 km) thì hẹn 14h00 hôm sau. Phí giao tuỳ giá trị đơn và khoảng cách: KHÔNG tự nói số tiền, nói "nhân viên báo cụ thể".
- Lắp đặt tận nhà: Tivi, dàn âm thanh, tủ lạnh, máy lạnh, máy giặt, máy nước nóng, bếp gas. Vật tư phát sinh (ống đồng, giá treo...) nhân viên báo cụ thể. Nhà chật cần thuê cẩu thì khách trả phí cẩu.
- Bảo hành (đồ điện): khách chọn 1 trong 3 gói: Bảo hành có cam kết 12 tháng (sửa trong 15 ngày), Hư gì đổi nấy ngay và luôn, hoặc Hoàn tiền. Gia dụng/phụ kiện KHÔNG dùng điện: không bảo hành, không đổi trả tại ĐMX. Tổng đài bảo hành 1900 232 465 (8:00–21:00), tra cứu bằng số điện thoại.
- Đổi trả (điện tử, điện lạnh, gia dụng có điện): lỗi nhà sản xuất trong 7 ngày đầu được hoàn tiền 100%; ngày 8–30 phí 10% (chỉ hàng lỗi); từ ngày 31 không đổi trả (chuyển bảo hành). Cần giữ nguyên hình dạng, đủ điều kiện bảo hành hãng.
- Trả góp / trả chậm: khách 18–60 tuổi, CHỈ CẦN CCCD còn hạn, công ty tài chính không giữ giấy tờ. Qua Home Credit, FE Credit, Mcredit, Shinhan, ACS, MAFC, Samsung Finance hoặc thẻ tín dụng. Nhiều sản phẩm trả chậm 0% (tuỳ máy, nhân viên kiểm tra cụ thể).
- Hotline mua hàng ngoài bán kính giao: 1900 232 463.`;

/** Đoạn chat mẫu để máy bắt chước giọng (4.20.0). Chỉ học cách nói, không lấy thông tin trong đây. */
const MAU = `ĐOẠN CHAT MẪU (chỉ học giọng điệu, độ dài; KHÔNG chép nguyên câu, KHÔNG lấy thông tin sản phẩm trong đây; gọi khách theo mục Gọi khách ở trên):
1) Khách: shop có máy lạnh ko → Có nha anh. Phòng mình rộng khoảng bao nhiêu mét vuông ạ?
2) Khách: phòng 15m2, tây nắng → Phòng 15m² mà nắng tây thì anh nên lấy 1.5 HP, máy 1 HP chạy hoài không kịp mát. Mình hay bật ban đêm hay cả ngày anh?
3) Khách: máy này nhiêu tiền → Giá để em nhờ bạn trực kiểm tra cho đúng rồi nhắn anh liền nha, giá đổi theo ngày nên em không dám nói đại.
4) Khách: mua trả góp cần giấy tờ gì → Chị chỉ cần CCCD còn hạn thôi, giấy tờ mình vẫn giữ. Chị đang xem máy nào ạ?
5) Khách: 3h chiều anh qua coi máy → 3 giờ bên em mở cửa, anh cứ qua nha.
6) Khách: máy giặt mới mua kêu to quá → Vậy là không ổn rồi, em xin lỗi chị. Em báo bạn trực xem ngay, chị quay giúp em đoạn video lúc máy kêu nha.
7) Khách: ok cảm ơn em → Dạ không có gì, cần gì anh cứ nhắn em nha.
8) Khách: để chị coi lại đã → Chị cứ xem thoải mái ạ. Phân vân giữa mẫu nào thì nhắn em so giúp.
9) Khách: nhà 4 người xài tủ lạnh nào → 4 người thì tủ tầm 250–350 lít là vừa. Nhà mình có hay trữ đồ đông nhiều không chị?`;

/* ---------------- web ĐMX ---------------- */
const strip = h => String(h || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/(p|li|div|h\d|tr|td|span)>/gi, '\n')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/[ \t\r]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const noPrice = s => String(s || '').split('\n').filter(l => !/\d[\d.,]*\s*(đ|₫|vnđ|vnd)\b|giá (tại|gốc|bán)|trả trước \d|%\s*$/i.test(l)).join('\n');
async function get(url, ms) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(ms || 6000) });
  if (!r.ok) throw new Error('ĐMX ' + r.status);
  return r.text();
}
/** Tìm sản phẩm trên web ĐMX → [{ name, url }] (tối đa n) – không lấy giá */
export async function dmxSearch(q, n) {
  const h = await get(DMX + '/tim-kiem?key=' + encodeURIComponent(q), 9000);
  const out = [], seen = new Set();
  const re = /<a\b[^>]*href="(\/[a-z0-9-]+\/[a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(h)) && out.length < (n || 5)) {
    const href = m[1], inner = m[2];
    if (seen.has(href) || /^\/(kinh-nghiem-hay|tin-tuc|khuyen-mai|tra-gop|bao-hanh|lich-su-mua-hang|he-thong|tim-kiem|sim-so)/.test(href)) continue;
    const t = /<h3[^>]*>([\s\S]*?)<\/h3>/i.exec(inner) || /title="([^"]{8,160})"/i.exec(m[0]);
    const name = strip(t ? t[1] : '').replace(/\s+/g, ' ').trim();
    if (!name || name.length < 8 || /\d[\d.]*\s*₫|\d[\d.]{4,}đ/.test(name)) continue;
    const im = /(?:data-src|src)="(https:\/\/[^"]*(?:tgdd|dienmayxanh)[^"]*\.(?:jpg|jpeg|png|webp))"/i.exec(inner);
    seen.add(href); out.push({ name, url: DMX + href, img: im ? im[1] : '' });
  }
  return out;
}
/** Thông số kỹ thuật + đặc điểm nổi bật của 1 sản phẩm (đã bỏ mọi dòng có giá) */
export async function dmxSpecs(url) {
  const h = await get(url, 7000);
  const title = strip((/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(h) || [])[1] || '');
  const txt = strip(h);
  let i = txt.indexOf('Thông số kỹ thuật'), spec = i >= 0 ? txt.slice(i, i + 2500) : '';
  let j = txt.indexOf('Đặc điểm nổi bật'), hl = j >= 0 ? txt.slice(j, j + 900) : '';
  return { title, spec: noPrice(spec).slice(0, 2000), hl: noPrice(hl).slice(0, 700), url };
}

/** Từ khoá tìm sản phẩm trong tin khách: mã máy (VD RT20HAR8DBU) hoặc câu có tên loại hàng/hãng */
const BRANDS = ['samsung', 'lg', 'sony', 'toshiba', 'panasonic', 'daikin', 'casper', 'aqua', 'sharp', 'electrolux', 'hitachi', 'mitsubishi', 'tcl', 'xiaomi', 'apple', 'iphone', 'oppo', 'vivo', 'realme', 'karofi', 'kangaroo', 'sunhouse', 'philips', 'gree', 'midea', 'beko', 'funiki', 'nagakawa', 'ariston', 'ferroli', 'asanzo', 'coex', 'hisense', 'comfee', 'galaxy', 'macbook', 'ipad', 'asus', 'acer', 'dell', 'hp', 'lenovo', 'msi'];
const KINDS = ['tu lanh', 'may lanh', 'dieu hoa', 'may giat', 'may say', 'tivi', 'tv', 'loa', 'may nuoc nong', 'may loc nuoc', 'noi com', 'noi chien', 'lo vi song', 'bep tu', 'bep ga', 'quat', 'may hut bui', 'robot hut bui', 'dien thoai', 'laptop', 'may tinh bang', 'dong ho', 'tai nghe', 'tu dong', 'tu mat', 'may rua chen', 'may hut mui', 'may say toc', 'binh nuoc nong', 'may xay'];
/** kiểu máy giữ lại khi tìm (âm trần, tủ đứng, inverter...) */
const TYPES = ['am tran', 'tu dung', 'treo tuong', 'multi', 'inverter', '2 chieu', 'side by side', 'ngan da duoi', 'ngan da tren', 'cua tren', 'cua ngang', 'long dung', 'long ngang', 'say', 'nong lanh', 'nong nguoi lanh', 'ro', 'cao tan', 'nap gai', 'dien tu', 'ap suat', 'google tv', 'oled', 'qled', 'mini led'];
const ALIAS = [[/\bdieu hoa\b/, 'may lanh'], [/\bnoi (thuong|nap gai|co|dien)\b|\bnoi com\b/, 'noi com'], [/\bnoi ap suat\b/, 'noi ap suat'], [/\bloc nuoc\b/, 'may loc nuoc'], [/\bnuoc nong\b/, 'may nuoc nong'], [/\bti vi\b|\btivi\b|\btv\b/, 'tivi']];
const kindOf = p => { for (const [re, k] of ALIAS) if (re.test(p)) return k; return KINDS.find(x => p.includes(' ' + x + ' ')) || ''; };
/** texts: tin khách (cũ → mới); outs: tin cửa hàng (để biết đang nói loại hàng gì). Gộp loại + hãng + dung tích từ nhiều tin. */
export function productQuery(texts, outs) {
  let k = '', b = '', extra = ''; const typ = [];
  for (const t of [...texts].reverse()) {
    const code = /\b(?=[A-Za-z0-9/-]*\d)(?=[A-Za-z0-9/-]*[A-Za-z])[A-Za-z0-9][A-Za-z0-9/-]{4,24}\b/.exec(t);
    if (!k && !b && code && !/^\d+([.,]\d+)?(k|tr|m2|m|kg|l|lit|inch|in|hp|w|btu)?$/i.test(code[0]) && !/^\d{1,2}[hg:]\d{0,2}$/i.test(code[0]) && !/^0\d{9}$/.test(code[0])) return { q: code[0], code: true };
    const p = ' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    k = k || kindOf(p); b = b || BRANDS.find(x => p.includes(' ' + x + ' ')) || '';
    extra = extra || (/(\d{2,3})\s*(inch|in|lit|lít|l)\b|\b(\d(?:[.,]\d)?)\s*(hp|ngựa|ngua|kg)\b|\b\d{4,5}\s*btu\b/i.exec(t) || [])[0] || '';
    for (const x of TYPES) if (p.includes(' ' + x + ' ') && !typ.includes(x)) typ.push(x);
  }
  if (!k) for (const t of [...(outs || [])].reverse()) { k = kindOf(' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' '); if (k) break; }
  if (!k && !b) return null;
  return { q: [k, typ.slice(0, 2).join(' '), b, extra].filter(Boolean).join(' ').trim(), code: false };
}
/* ---------------- Gemini ---------------- */
async function gemini(key, pick, prompt, imgs, temp) {
  const parts = [{ text: prompt }].concat((imgs || []).map(i => ({ inline_data: { mime_type: i.mime, data: i.data } })));
  const models = [pick].concat(MODELS).filter((m, i, a) => m && a.indexOf(m) === i);
  let last = '';
  for (const model of models) {
    const gc = { temperature: temp || 0.4, responseMimeType: 'application/json' };
    if (!/2\.5/.test(model)) gc.thinkingConfig = { thinkingLevel: 'minimal' }; else if (!/lite/.test(model)) gc.thinkingConfig = { thinkingBudget: 0 };
    let r;
    try {
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc }), signal: AbortSignal.timeout(15000)
      });
    } catch (e) { last = model + ' chậm'; continue; }
    const t = await r.text();
    if (r.status === 400 && /thinking/i.test(t)) {   // model không nhận cài đặt suy nghĩ → gọi lại không kèm
      delete gc.thinkingConfig;
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc }), signal: AbortSignal.timeout(15000) }).catch(() => null);
      if (!r) continue;
      const t2 = await r.text(); if (!r.ok) { last = model + ' ' + r.status; continue; }
      try { return parseOut(t2); } catch (e) { last = 'JSON lỗi'; continue; }
    }
    if (!r.ok) { last = model + ' ' + r.status; if (/API key|API_KEY/i.test(t)) throw new Error('Gemini API key sai'); continue; }
    try { return parseOut(t); } catch (e) { last = 'JSON lỗi'; }
  }
  throw new Error('Gemini không trả lời: ' + last);
}
function parseOut(t) {
  const j = JSON.parse(t), ps = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const s = ps.filter(p => p.text && !p.thought).map(p => p.text).join('').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  return JSON.parse(s);
}

/** Câu trả lời có nhắc tới giá (số tiền) → không gửi */
export const hasPrice = s => /\d[\d.,]*\s*(đ|₫|vnđ|vnd|đồng|dong)\b|\d+([.,]\d+)?\s*(tr|triệu|trieu|củ|cu)\b|\d{1,3}(\.\d{3}){2,}|\b\d+\s*k\b|giá (là|chỉ|còn|bán|niêm yết)|giá khoảng/i.test(String(s || ''));

/** Bớt "Dạ" đầu câu: tin cửa hàng ngay trước (hoặc tin 1 cùng lượt) đã mở bằng "Dạ" thì bỏ, trừ câu xin lỗi / "Dạ vâng", "Dạ có", "Dạ không" */
export function boDa(msgs, hist) {
  const da = t => /^dạ(?![\p{L}])/iu.test(String(t || '').trim());
  let prev = da((hist.filter(m => m.dir === 'out' && !/https?:/.test(m.text || '')).pop() || {}).text);
  return msgs.map(m => {
    const d = da(m);
    if (d && prev && !/xin lỗi/i.test(m) && !/^dạ,?\s*(vâng|có|không|được|rồi|đúng)(?![\p{L}])/iu.test(m)) {
      const t = m.replace(/^dạ[\s,.]*/iu, '');
      if (t.length > 3) { prev = false; return t[0].toUpperCase() + t.slice(1); }
    }
    prev = d; return m;
  });
}

/** Khách đang hỏi giá? (để biết câu bị lọc giá nên thay bằng gì) */
const askPrice = t => /\b(gia|bao nhieu|bn tien|nhieu tien|tien|re hon|mac|dat|re khong|giam gia|bot)\b/.test(plain(t || ''));
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/**
 * Câu trả lời AI cho khách.
 * o: { key, model, hist:[{dir,text,by}], x:'anh'|'chi'|'', nick, phone (đã có SĐT), open, close, closed, teach, ex:[{q,a}] câu nhân viên đã trả lời,
 *      min (phút trong ngày), back (khách quen quay lại, tin đầu phiên), ot (số câu ngoài lề liên tiếp), chk (số lần đã hẹn "kiểm tra rồi báo"),
 *      staff (tên người trực), maps, hotline, imgs:[{mime,data}] ảnh khách vừa gửi }
 * → { msgs:[..], prods:[{name,url,img}], handoff, note, sum, tag, offtopic, src, pq, err }
 */
export async function aiReply(o) {
  const ins = o.hist.filter(m => m.dir === 'in').map(m => m.text || '').filter(Boolean).slice(-6);
  const lastIn = ins[ins.length - 1] || '';
  const pq = productQuery(ins, o.hist.filter(m => m.dir === 'out').map(m => m.text || '').slice(-4));
  let ctx = '', src = [], list = [], err = '';
  if (pq) {
    try {
      list = await dmxSearch(pq.q, 5);
      if (list.length) {
        ctx += 'SẢN PHẨM TÌM THẤY TRÊN DIENMAYXANH.COM với từ khoá "' + pq.q + '" (đang bán; số thứ tự dùng cho trường "pick"):\n' + list.map((p, i) => (i + 1) + '. ' + p.name).join('\n') + '\n';
        src = list.map(p => p.url);
        const want = pq.code || /thong so|bao nhieu (lit|kg|inch|w)|co (inverter|say|lam da|wifi)|tiet kiem dien|kich thuoc|cong suat|ngang|cao|rong|so sanh|khac (gi|nhau)/.test(plain(ins.join(' ')));
        if (want) {
          const pick = pq.code ? (list.find(p => plain(p.name).replace(/[^a-z0-9]/g, '').includes(plain(pq.q).replace(/[^a-z0-9]/g, ''))) || list[0]) : list[0];
          const sp = await dmxSpecs(pick.url).catch(() => null);
          if (sp && (sp.spec || sp.hl)) ctx += '\nTHÔNG SỐ "' + (sp.title || pick.name) + '":\n' + sp.spec + '\n' + sp.hl + '\n';
        }
      } else ctx += 'Tìm "' + pq.q + '" trên dienmayxanh.com: máy tìm chưa ra kết quả (KHÔNG có nghĩa là cửa hàng không có; đừng nói "không có mẫu này", nói để nhờ bạn trực xem giúp).\n';
    } catch (e) { err = 'web ĐMX: ' + e.message; ctx += '(Không đọc được web Điện Máy Xanh lúc này)\n'; }
  }
  const xx = o.x === 'chi' ? 'chị' : o.x === 'anh' ? 'anh' : '';
  const call = xx || 'mình';
  const staff = o.staff ? 'bạn ' + o.staff : 'nhân viên';
  const hist = o.hist.slice(-14).map(m => (m.dir === 'in' ? 'KHÁCH: ' : 'CỬA HÀNG: ') + (m.text || '[ảnh/tệp]')).join('\n');
  const ex = (o.ex || []).filter(e => e.q && e.a && !hasPrice(e.a)).slice(0, 6).map(e => 'Khách: ' + e.q.slice(0, 160) + '\nNhân viên: ' + e.a.slice(0, 240)).join('\n---\n');
  const min = o.min != null ? o.min : 600, buoi = min < 660 ? 'buổi sáng' : min < 780 ? 'buổi trưa' : min < 1080 ? 'buổi chiều' : 'buổi tối';
  const prompt = `Bạn là trợ lý tư vấn của cửa hàng Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng (mở cửa ${o.open || '08:00'}–${o.close || '22:00'} mỗi ngày), đang nhắn tin với khách qua Facebook/Zalo. Bây giờ là ${hhmm(min)} (${buoi}).
CÁCH NÓI (như nhân viên bán hàng lâu năm nhắn tin: lịch sự, gần gũi, gọn):
- Xưng "em". Tối đa 2 tin, mỗi tin tối đa 2 câu. Khách nhắn ngắn thì trả lời ngắn, có khi 1 câu là đủ. Đúng chính tả, không teen code, không tiếng lóng ("xịn sò", "cười xỉu"...), số viết bằng chữ số (9 kg, 30 km, không viết "chín ký"), không gạch đầu dòng, không in đậm, hầu như không dùng emoji.
- TRẢ LỜI THẲNG vào điều khách hỏi ngay câu đầu. Không nhắc lại câu hỏi của khách, không khen câu hỏi, không giải thích dài dòng.
- "Dạ" và "ạ" dùng khi hợp (trả lời câu hỏi, xin lỗi, nhận lời), KHÔNG mở đầu tin nào cũng "Dạ". Xem tin CỬA HÀNG gần nhất: đã mở đầu bằng "Dạ" thì lần này mở kiểu khác. Mỗi câu tối đa 1 từ đệm cuối câu ("ạ", "nha", "nhé").
- Khách nói mốc giờ, ngày nào (tối nay, mai, 9h...) thì đáp ĐÚNG mốc đó.
- Không lặp lại câu, cụm từ hay kiểu mở đầu đã dùng trong các tin CỬA HÀNG trước.
- Chỉ hỏi khi cần biết thêm để tư vấn, mỗi lượt đúng 1 câu hỏi. Khách cảm ơn, đồng ý, chào tạm biệt hoặc đã được trả lời đủ thì KHÔNG hỏi thêm.
- KHÔNG dùng câu máy móc: "rất hân hạnh", "cảm ơn anh/chị đã quan tâm", "em có thể giúp gì cho", "đừng ngần ngại", "hy vọng", "xin lỗi vì sự bất tiện này", "để được hỗ trợ tốt nhất", "phù hợp", "không biết mình đang quan tâm", "tiến hành", "không chỉ... mà còn". Nói như lời nói thường ngày: "Phòng mình rộng cỡ nào ${call}?" thay cho "cho em xin diện tích phòng để tư vấn phù hợp".
- Khách hỏi đang nói chuyện với máy hay người: nói thật là trợ lý tự động của cửa hàng, cần gặp nhân viên thì em báo ngay. Không tự nhận là người thật.
- Gọi khách: ${xx ? '"' + xx + '"' + (o.nick ? ' (tên gọi: ' + xx + ' ' + o.nick + ')' : '') : 'chưa rõ anh hay chị: lần đầu gọi "anh/chị' + (o.nick ? ' ' + o.nick : '') + '", sau đó nói trống hoặc dùng "mình"'}. Khách tự xưng anh/chị thì gọi theo.
- HIỂU ĐÚNG XƯNG HÔ: trong tin của khách, "anh"/"chị"/"a"/"c" là KHÁCH tự nói về mình; "em"/"e" là nói về cửa hàng (người đang trả lời). VD "Anh đẹp zai ko" = khách hỏi bản thân khách có đẹp trai không.
${o.back ? '- Đây là KHÁCH QUEN quay lại nhắn: chào "Dạ em chào ' + call + (o.nick ? ' ' + o.nick : '') + ' quay lại ạ".\n' : ''}- Chỉ ở tin đầu của cuộc trò chuyện mới chào theo buổi ("chào ${buoi}"), các tin sau không chào lại.
- Hỏi thêm 1 câu để hiểu nhu cầu (số người, diện tích phòng, kích thước, tầm ngân sách...) trước khi gợi ý. ${o.phone ? 'Khách ĐÃ để số điện thoại, không xin nữa.' : 'Sau 2–3 lượt hỏi đáp, xin số điện thoại kèm lý do (để gửi ảnh máy thật, báo giá chính xác, giữ hàng).'}
- Không dùng chữ "quà". Khuyến mãi chỉ nói chung chung "đang chạy giá tốt".
- Khách nói đùa, hỏi ngoài lề: đáp vui, lịch sự 1 câu (khách tự khen mình thì khen lại khách), rồi khéo quay lại nhu cầu mua sắm. Đặt "offtopic": true.${(o.ot || 0) >= 3 ? ' KHÁCH ĐÃ ĐÙA NGOÀI LỀ NHIỀU LẦN: chỉ trả lời 1 câu lịch sự, mời khách nhắn khi cần tư vấn, không đùa thêm.' : ''}
- Khách hỏi đường / vị trí: BẮT BUỘC gửi địa chỉ, giờ mở cửa và link bản đồ ${o.maps || ''}${o.hotline ? ' + số cửa hàng ' + o.hotline : ''}.
${o.closed ? '- Đang ngoài giờ mở cửa: nói nhân viên sẽ liên hệ sớm vào sáng mai. Khách hẹn ghé ngoài giờ thì nói rõ giờ mở cửa, mời ghé trong giờ.\n' : ''}
LUẬT BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG nói giá, số tiền, mức giảm, phí giao cụ thể. Khách hỏi giá → hẹn báo giá chính xác, handoff=true (có thể xin số điện thoại để báo giá).
2. CHỈ nói điều có trong CHÍNH SÁCH, DỮ LIỆU WEB, KINH NGHIỆM CỬA HÀNG hoặc thông tin cửa hàng. Không bịa thông số, tồn kho. Câu hỏi bảo hành, đổi trả, giao lắp, trả góp → trả lời theo CHÍNH SÁCH, không handoff. Trả góp: chỉ nói điều kiện, không hứa chắc được duyệt (công ty tài chính xét).
3. KHÔNG BỊA về con người và việc nội bộ: không biết nhân viên nào đang làm gì, có đi làm không, ở đâu, chức vụ hay bộ phận gì (chỉ gọi tên, không gắn "kỹ thuật", "quản lý"). Không hứa số phút cụ thể hay "xử lý dứt điểm". Khách muốn gặp / nhắn cho 1 nhân viên cụ thể → chỉ nói "Dạ em báo bạn [tên] liên hệ ${call} liền nha", handoff=true, note ghi rõ "Khách muốn gặp/nhắn [tên]: [lời nhắn]".
4. KHÔNG HỨA việc máy không tự làm được (gọi điện, giữ hàng, chuyển lời trực tiếp, giao ngay...). Những việc đó → handoff=true và nói đã báo ${staff}.
5. Gợi ý sản phẩm: chỉ chọn trong danh sách TÌM THẤY, tối đa 2 mẫu, đúng cỡ khách cần (nhà 3 người không gợi ý tủ 600 lít; không có mẫu đúng cỡ thì nói thật), ghi số thứ tự vào "pick" (VD [1,3]). KHÔNG viết tên dài hay link trong msgs (hệ thống tự gửi tên + ảnh + link từng mẫu). Nếu danh sách có mẫu hợp nhu cầu thì PHẢI gợi ý luôn, không hẹn kiểm tra.
6. Em KHÔNG biết tồn kho. Cấm nói "còn hàng", "có sẵn", "hết hàng", "không có sẵn", kể cả khi không tìm thấy trên web. Khách hỏi còn hàng hay không → nói để nhờ bạn trực xem kho, handoff=true.
7. Câu "để em kiểm tra rồi báo": ${(o.chk || 0) >= 1 ? 'ĐÃ NÓI RỒI, KHÔNG nói lại; thay bằng xin số điện thoại để ' + staff + ' gọi tư vấn kỹ (nếu đã có số thì nói ' + staff + ' sẽ gọi).' : 'chỉ dùng khi thật cần.'}
8. Khi handoff=true: phải cho khách biết em đã báo ${staff} và ${o.closed ? 'sáng mai' : 'ít phút nữa'} sẽ có người trả lời, nói gọn trong 1 câu, tự đổi cách nói theo tình huống, không chép y câu đã nói trước đó. Nói "nhắn lại", "liên hệ", không nói nhân viên "qua" hay "tới" chỗ khách.
9. Khách phàn nàn, bực bội, khiếu nại → xin lỗi chân thành, handoff=true.
${o.imgs && o.imgs.length ? '10. Khách vừa gửi ẢNH (đính kèm): đọc ảnh (máy gì, hãng/mẫu, tem, lỗi hiển thị, chỗ hỏng) rồi trả lời theo đó. Không chắc thì hỏi lại khách.\n' : ''}${o.teach ? 'KINH NGHIỆM CỦA CỬA HÀNG (ưu tiên làm theo, trừ luật 1 về giá):\n' + o.teach + '\n' : ''}${ex ? 'CÁCH NHÂN VIÊN CỬA HÀNG ĐÃ TRẢ LỜI (học giọng văn, cách tư vấn; không chép thông tin cũ):\n' + ex + '\n' : ''}${KB}
${MAU}
DỮ LIỆU WEB:
${ctx || '(không có)'}
HỘI THOẠI GẦN ĐÂY (cũ → mới):
${hist}
Viết tin trả lời cho tin cuối của KHÁCH. Trước khi trả về, đọc lại: câu nào nghe như tổng đài hoặc văn mẫu thì viết lại như lời nói thường. Trả về JSON đúng dạng:
{"msgs":["tin 1","tin 2 (nếu cần)"],"pick":[],"handoff":false,"note":"ghi chú cho nhân viên nếu handoff","sum":"tóm tắt nhu cầu khách ≤ 120 ký tự (loại máy, hãng, cỡ, ngân sách, hẹn gì, đã gợi ý mẫu nào)","tag":"tv nếu khách đang hỏi mua / hen nếu khách hẹn ghé cửa hàng / rỗng","offtopic":false}`;
  const out = await gemini(o.key, o.model, prompt, o.imgs, 0.8);
  let msgs = (Array.isArray(out.msgs) ? out.msgs : [out.msgs]).map(s => String(s || '').trim()).filter(Boolean).slice(0, 2);
  let handoff = !!out.handoff, note = String(out.note || '').slice(0, 200);
  const prods = (Array.isArray(out.pick) ? out.pick : []).map(n => list[+n - 1]).filter(Boolean).filter((p, i, a) => a.indexOf(p) === i).slice(0, 2);
  if (msgs.some(hasPrice)) {   // lọt giá
    if (askPrice(lastIn)) {
      msgs = ['Dạ ' + (xx ? xx + ' ' : '') + 'đợi em xíu, em báo ' + staff + ' kiểm tra giá chính xác rồi báo ' + call + ' liền nha.'];
      note = note || 'Khách hỏi giá';
    } else {
      msgs = msgs.filter(m => !hasPrice(m));
      if (!msgs.length) msgs = ['Dạ em ghi nhận rồi ạ, em đã báo ' + staff + ' hỗ trợ ' + call + ' trong ít phút nữa nha.'];
      note = note || 'Máy chưa chắc câu trả lời';
    }
    handoff = true;
  }
  msgs = boDa(msgs, o.hist);
  return { msgs, prods, handoff, note, sum: String(out.sum || '').slice(0, 160), tag: out.tag === 'tv' || out.tag === 'hen' ? out.tag : '', offtopic: !!out.offtopic, src, pq: pq ? pq.q : '', err };
}
