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
    seen.add(href); out.push({ name, url: DMX + href });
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
const ALIAS = [[/\bdieu hoa\b/, 'may lanh'], [/\bnoi (thuong|nap gai|co|dien)\b|\bnoi com\b/, 'noi com'], [/\bnoi ap suat\b/, 'noi ap suat'], [/\bloc nuoc\b/, 'may loc nuoc'], [/\bnuoc nong\b/, 'may nuoc nong'], [/\bti vi\b|\btivi\b|\btv\b/, 'tivi']];
const kindOf = p => { for (const [re, k] of ALIAS) if (re.test(p)) return k; return KINDS.find(x => p.includes(' ' + x + ' ')) || ''; };
/** texts: tin khách (cũ → mới); outs: tin cửa hàng (để biết đang nói loại hàng gì). Gộp loại + hãng + dung tích từ nhiều tin. */
export function productQuery(texts, outs) {
  let k = '', b = '', extra = '';
  for (const t of [...texts].reverse()) {
    const code = /\b(?=[A-Za-z0-9/-]*\d)(?=[A-Za-z0-9/-]*[A-Za-z])[A-Za-z0-9][A-Za-z0-9/-]{4,24}\b/.exec(t);
    if (!k && !b && code && !/^\d+([.,]\d+)?(k|tr|m2|m|kg|l|lit|inch|in|hp|w|btu)?$/i.test(code[0]) && !/^\d{1,2}[hg:]\d{0,2}$/i.test(code[0]) && !/^0\d{9}$/.test(code[0])) return { q: code[0], code: true };
    const p = ' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    k = k || kindOf(p); b = b || BRANDS.find(x => p.includes(' ' + x + ' ')) || '';
    extra = extra || (/(\d{2,3})\s*(inch|in|lit|lít|l)\b|\b(\d(?:[.,]\d)?)\s*(hp|ngựa|ngua|kg)\b|\b\d{4,5}\s*btu\b/i.exec(t) || [])[0] || '';
  }
  if (!k) for (const t of [...(outs || [])].reverse()) { k = kindOf(' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' '); if (k) break; }
  if (!k && !b) return null;
  return { q: [k, b, extra].filter(Boolean).join(' ').trim(), code: false };
}
/* ---------------- Gemini ---------------- */
async function gemini(key, pick, prompt) {
  const models = [pick].concat(MODELS).filter((m, i, a) => m && a.indexOf(m) === i);
  let last = '';
  for (const model of models) {
    const gc = { temperature: 0.4, responseMimeType: 'application/json' };
    if (!/2\.5/.test(model)) gc.thinkingConfig = { thinkingLevel: 'minimal' }; else if (!/lite/.test(model)) gc.thinkingConfig = { thinkingBudget: 0 };
    let r;
    try {
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: gc }), signal: AbortSignal.timeout(15000)
      });
    } catch (e) { last = model + ' chậm'; continue; }
    const t = await r.text();
    if (r.status === 400 && /thinking/i.test(t)) {   // model không nhận cài đặt suy nghĩ → gọi lại không kèm
      delete gc.thinkingConfig;
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: gc }), signal: AbortSignal.timeout(15000) }).catch(() => null);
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

/**
 * Câu trả lời AI cho khách.
 * o: { key, model, hist:[{dir,text,by}], x:'anh'|'chi'|'', nick, phone (đã có SĐT), open, close, closed }
 * → { msgs:[..], handoff:bool, note, src:[url] }
 */
export async function aiReply(o) {
  const ins = o.hist.filter(m => m.dir === 'in').map(m => m.text || '').filter(Boolean).slice(-6);
  const pq = productQuery(ins, o.hist.filter(m => m.dir === 'out').map(m => m.text || '').slice(-4));
  let ctx = '', src = [], err = '';
  if (pq) {
    try {
      const list = await dmxSearch(pq.q, 5);
      if (list.length) {
        ctx += 'SẢN PHẨM TÌM THẤY TRÊN DIENMAYXANH.COM với từ khoá "' + pq.q + '" (đang bán):\n' + list.map((p, i) => (i + 1) + '. ' + p.name + ' – ' + p.url).join('\n') + '\n';
        src = list.map(p => p.url);
        // có mã máy hoặc khách hỏi thông số → đọc thông số của sản phẩm khớp nhất
        const want = pq.code || /thong so|bao nhieu (lit|kg|inch|w)|co (inverter|say|lam da|wifi)|tiet kiem dien|kich thuoc|cong suat|ngang|cao|rong|so sanh|khac (gi|nhau)/.test(plain(ins.join(' ')));
        if (want) {
          const pick = pq.code ? (list.find(p => plain(p.name).replace(/[^a-z0-9]/g, '').includes(plain(pq.q).replace(/[^a-z0-9]/g, ''))) || list[0]) : list[0];
          const sp = await dmxSpecs(pick.url).catch(() => null);
          if (sp && (sp.spec || sp.hl)) ctx += '\nTHÔNG SỐ "' + (sp.title || pick.name) + '" (' + pick.url + '):\n' + sp.spec + '\n' + sp.hl + '\n';
        }
      } else ctx += 'Tìm "' + pq.q + '" trên dienmayxanh.com: không thấy sản phẩm nào.\n';
    } catch (e) { err = 'web ĐMX: ' + e.message; ctx += '(Không đọc được web Điện Máy Xanh lúc này)\n'; }
  }
  const xx = o.x === 'chi' ? 'chị' : o.x === 'anh' ? 'anh' : '';
  const hist = o.hist.slice(-14).map(m => (m.dir === 'in' ? 'KHÁCH: ' : 'CỬA HÀNG: ') + (m.text || '[ảnh/tệp]')).join('\n');
  const prompt = `Bạn là nhân viên tư vấn lâu năm của cửa hàng Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng (mở cửa ${o.open || '08:00'}–${o.close || '22:00'} mỗi ngày), đang nhắn tin với khách qua Facebook/Zalo.

CÁCH NÓI:
- Tự nhiên như người thật nhắn tin, ngắn gọn (mỗi tin 1–2 câu), bắt đầu bằng "Dạ". Xưng "em".
- Gọi khách: ${xx ? '"' + xx + '"' + (o.nick ? ' (tên gọi: ' + xx + ' ' + o.nick + ')' : '') : 'chưa rõ anh hay chị: lần đầu gọi "anh/chị' + (o.nick ? ' ' + o.nick : '') + '", sau đó nói trống hoặc dùng "mình"'}. Khách tự xưng anh/chị thì gọi theo.
- Hỏi thêm 1 câu để hiểu nhu cầu (số người, diện tích phòng, kích thước, tầm ngân sách...) trước khi gợi ý. ${o.phone ? 'Khách ĐÃ để số điện thoại, không xin nữa.' : 'Sau 2–3 lượt hỏi đáp, xin số điện thoại kèm lý do (để gửi ảnh máy thật, báo giá chính xác, giữ hàng).'}
- Khách nói đùa, hỏi ngoài lề: đáp vui, lịch sự 1 câu rồi khéo quay lại nhu cầu mua sắm. Khách hẹn ghé ngoài giờ mở cửa: nói rõ giờ mở cửa, mời ghé trong giờ.
- Không dùng chữ "quà". Khuyến mãi chỉ nói chung chung "đang chạy giá tốt".
${o.closed ? '- Đang ngoài giờ mở cửa: nói nhân viên sẽ liên hệ sớm vào sáng mai.\n' : ''}
LUẬT BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG nói giá, số tiền, mức giảm, phí giao cụ thể. Khách hỏi giá → nói "để em kiểm tra giá chính xác tại cửa hàng rồi báo" và đặt handoff=true (có thể xin số điện thoại để báo giá).
2. CHỈ nói điều có trong CHÍNH SÁCH, DỮ LIỆU WEB bên dưới hoặc thông tin cửa hàng. Không bịa thông số, không bịa tồn kho, không hứa điều không có. Không chắc → nói "để em kiểm tra chính xác rồi báo" và handoff=true. Nhưng nếu DỮ LIỆU WEB có sản phẩm hợp nhu cầu thì PHẢI gợi ý luôn (đừng hẹn kiểm tra); câu hỏi về bảo hành, đổi trả, giao lắp, trả góp thì trả lời theo CHÍNH SÁCH, không handoff.
3. Gợi ý sản phẩm: chỉ được nêu tên các sản phẩm trong danh sách tìm thấy (tối đa 3), không nêu giá. Có thể gửi kèm link sản phẩm.
4. Còn hàng ở cửa hàng hay không: không biết → "em kiểm tra kho rồi báo", handoff=true.
5. Khách phàn nàn, bực bội, khiếu nại → xin lỗi chân thành, handoff=true.

${o.teach ? 'KINH NGHIỆM CỦA CỬA HÀNG (ưu tiên làm theo, trừ luật 1 về giá):\n' + o.teach + '\n' : ''}${KB}

DỮ LIỆU WEB:
${ctx || '(không có)'}

HỘI THOẠI GẦN ĐÂY (cũ → mới):
${hist}

Viết tin trả lời cho tin cuối của KHÁCH. Trả về JSON đúng dạng: {"msgs":["tin 1","tin 2 (nếu cần)"],"handoff":false,"note":"ghi chú ngắn cho nhân viên nếu handoff"}`;
  const out = await gemini(o.key, o.model, prompt);
  let msgs = (Array.isArray(out.msgs) ? out.msgs : [out.msgs]).map(s => String(s || '').trim()).filter(Boolean).slice(0, 3);
  let handoff = !!out.handoff, note = String(out.note || '').slice(0, 200);
  if (msgs.some(hasPrice)) {   // lọt giá → không gửi, chuyển nhân viên
    msgs = [(xx ? 'Dạ ' + xx : 'Dạ') + ' đợi em xíu, em kiểm tra giá chính xác tại cửa hàng rồi báo ' + (xx || 'mình') + ' liền nha.'];
    handoff = true; note = 'Khách hỏi giá';
  }
  return { msgs, handoff, note, src, pq: pq ? pq.q : '', err };
}
