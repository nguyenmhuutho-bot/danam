// 🤖 TRẢ LỜI BẰNG AI (app 4.9.0): Gemini (miễn phí, key dùng chung với Dashboard › Cài đặt đọc ảnh: kv gemini_key)
// + thông tin lấy từ web dienmayxanh.com (chính sách, tìm sản phẩm, thông số máy).
// Luật anh chốt 20/12: KHÔNG nói giá; chỉ nói điều có căn cứ (chính sách bên dưới / thông số lấy từ web ĐMX / thông tin cửa hàng);
// không chắc hoặc khách hỏi giá → "để em kiểm tra rồi báo" + báo nhân viên trực. Khuyến mãi chỉ nói chung chung "đang chạy giá tốt".
// 4.36.0 (anh chốt 23/12): bước 1 AI đọc cả đoạn chat hiểu khách cần gì (aiNeed) → bước 2 tìm web theo ý đó → bước 3 AI trả lời → bước 4 tự soát (soat),
// 4.37.0 (anh chốt 23/12 "bịa không ổn"): mẫu, tên máy, mã, hãng, link CHỈ lấy từ web ĐMX (timMau → locMau đúng hãng + cỡ → moTrang mở thử link). AI không được tự viết.
// lỗi thì viết lại 1 lần, vẫn lỗi thì bỏ câu sai. HỎI GIÁ = LUÔN chuyển nhân viên (giá web khác giá siêu thị, không được báo).
import { plain, toks, hasKw, boTv } from './chatbot.js';

const DMX = 'https://www.dienmayxanh.com';
export const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
/** Tăng số này mỗi khi sửa cách trả lời (file này, chatbot.js, chatde.js) → app tự chấm lại bộ đề (chatde.js) */
export const BOT_VER = 5;
// Lượt miễn phí tính riêng từng model: gemini-flash-latest chỉ 20 lượt/ngày và Dashboard cần để đọc ảnh → chat dùng bản lite trước, flash để cuối (23/12)
const MODELS = ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-latest'];

/** Chính sách ĐMX (đọc từ dienmayxanh.com ngày 20/12/2026). Chỉ ghi điều chắc chắn, không ghi phí giao (để nhân viên báo). */
export const KB = `CHÍNH SÁCH ĐIỆN MÁY XANH (nguồn dienmayxanh.com):
- Giao hàng: tính từ kho xuất hàng tới nhà khách. Dưới 30 km nhận trong 6 tiếng; 30–40 km trong 12 tiếng; 40–50 km trong 72 tiếng; 50–120 km trong 120 tiếng. Mốc nhận đơn giao trong ngày: máy lạnh 18h00, sản phẩm lắp đặt khác 22h00; đặt sau mốc (dưới 30 km) thì hẹn 14h00 hôm sau. Phí giao: đơn từ 500 nghìn trở lên giao MIỄN PHÍ, đơn dưới 500 nghìn tính phí tuỳ xa gần, số tiền phí thì nhân viên báo.
- Lắp đặt tận nhà: Tivi, dàn âm thanh, tủ lạnh, máy lạnh, máy giặt, máy nước nóng, bếp gas. Vật tư phát sinh (ống đồng, giá treo...) nhân viên báo cụ thể. Nhà chật cần thuê cẩu thì khách trả phí cẩu.
- Bảo hành, đổi trả HÀNG MỚI (đồ điện): 30 ngày đầu lỗi nhà sản xuất thì đổi mới 1-1. Bảo hành 2 năm, món nào DỮ LIỆU WEB ghi khác thì nói theo DỮ LIỆU WEB. Bảo hành theo số điện thoại mua hàng. Khách muốn đổi sau 30 ngày, trả hàng, hoàn tiền thì nhân viên báo cụ thể. Tổng đài bảo hành 1900 232 465 (8:00–21:00).
- HÀNG TRƯNG BÀY, BỎ MẪU, ĐÃ QUA SỬ DỤNG (chỉ nói khi khách hỏi đúng loại hàng này, KHÔNG dùng cho hàng mới): lỗi nhà sản xuất trong 7 ngày đầu hoàn tiền 100%; ngày 8–30 trả hàng lỗi mất phí 10%; từ ngày 31 không đổi trả, chỉ bảo hành hãng.
- Gia dụng, phụ kiện KHÔNG dùng điện: không bảo hành, không đổi trả tại ĐMX.
- Trả góp / trả chậm: khách 18–60 tuổi, CHỈ CẦN CCCD còn hạn, công ty tài chính không giữ giấy tờ. Qua Home Credit, FE Credit, Mcredit, Shinhan, ACS, MAFC, Samsung Finance hoặc thẻ tín dụng. Nhiều sản phẩm trả chậm 0% (tuỳ máy, nhân viên kiểm tra cụ thể).
- Hotline mua hàng ngoài bán kính giao: 1900 232 463.`;

/** Đoạn chat mẫu để máy bắt chước giọng (4.20.0). Chỉ học cách nói, không lấy thông tin trong đây. */
const MAU = `ĐOẠN CHAT MẪU (chỉ học giọng điệu, độ dài; KHÔNG chép nguyên câu, KHÔNG lấy thông tin sản phẩm trong đây; gọi khách theo mục Gọi khách ở trên):
1) Khách: shop có máy lạnh ko → Có nha anh. Phòng mình rộng khoảng bao nhiêu mét vuông ạ?
2) Khách: phòng 15m2, tây nắng → Phòng 15m² mà nắng tây thì anh nên lấy 1.5 HP, máy 1 HP chạy hoài không kịp mát. Mình hay bật ban đêm hay cả ngày anh?
3) Khách: máy này nhiêu tiền → Em báo nhân viên bán hàng nhắn giá cho anh liền nha.
4) Khách: mua trả góp cần giấy tờ gì → Chị chỉ cần CCCD còn hạn thôi, giấy tờ mình vẫn giữ. Chị đang xem máy nào ạ?
5) Khách: 3h chiều anh qua coi máy → 3 giờ bên em mở cửa, anh cứ qua nha.
6) Khách: máy giặt mới mua kêu to quá → Vậy là không ổn rồi, em xin lỗi chị. Em báo nhân viên xem ngay, chị quay giúp em đoạn video lúc máy kêu nha.
7) Khách: ok cảm ơn em → Dạ không có gì, cần gì anh cứ nhắn em nha.
8) Khách: để chị coi lại đã → Chị cứ xem thoải mái ạ. Phân vân giữa mẫu nào thì nhắn em so giúp.
9) Khách: nhà 4 người xài tủ lạnh nào → 4 người thì tủ tầm 250–350 lít là vừa. Nhà mình có hay trữ đồ đông nhiều không chị?`;

/* ---------------- web ĐMX ---------------- */
export const strip = h => String(h || '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/(p|li|div|h\d|tr|td|span)>/gi, '\n')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/[ \t\r]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const noPrice = s => String(s || '').split('\n').filter(l => !/\d[\d.,]*\s*(đ|₫|vnđ|vnd)\b|giá (tại|gốc|bán)|trả trước \d|%\s*$/i.test(l)).join('\n');
async function get(url, ms) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(ms || 6000) });
  if (!r.ok) throw new Error('ĐMX ' + r.status);
  return r.text();
}
/** Ảnh sản phẩm: ĐMX bọc link dạng img.tgdd.vn/…f_webp…/https://cdn.tgdd.vn/….jpg → lấy link gốc jpg/png (Facebook không nhận webp) */
export function rawImg(html, last) {
  let out = '';
  for (const m of String(html || '').matchAll(/(?:data-src|data-original|srcset|src)="([^"]+)"/gi)) {
    let u = m[1].replace(/&amp;/g, '&').split(/\s/)[0]; try { u = decodeURIComponent(u); } catch (e) {}
    u = u.slice(Math.max(u.lastIndexOf('https://'), u.lastIndexOf('http://'), 0));
    if (u.startsWith('//')) u = 'https:' + u;
    if (/^https:\/\/[^/]*(tgdd|dienmayxanh)[^?]*\.(jpg|jpeg|png)(\?.*)?$/i.test(u) && !/icon|logo|label|frame|khung|sticker/i.test(u)) { out = u; if (!last) return u; }
  }
  return out;
}
/** Tìm sản phẩm trên web ĐMX → [{ name, url }] (tối đa n) – không lấy giá. url: đọc thẳng 1 trang ngành hàng thay vì tìm */
export async function dmxSearch(q, n, url) {
  const h = await get(url || DMX + '/tim-kiem?key=' + encodeURIComponent(q), 5000);
  const out = [], seen = new Set(), imgs = {};
  const re = /<a\b[^>]*href="(\/[a-z0-9-]+\/[a-z0-9-]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;
  // 23/12: đầu trang tìm kiếm là lưới khuyến mãi đủ mọi hãng, kết quả thật nằm dưới chữ "Danh sách sản phẩm" → đọc hết trang, xếp phần dưới lên trước
  // 23/12 (4.49.0): tìm theo mã hoặc theo hãng thì ĐMX trả kiểu thẻ khác: <a href='…' data-name="…" data-price="…" class="main-contain">, tên ở <p class="product-title">. Có kiểu này thì đó chính là kết quả tìm
  const the = [];
  const giai = t => t.replace(/&#(x[0-9a-f]+|\d+);/gi, (_, c) => { const v = /^x/i.test(c) ? parseInt(c.slice(1), 16) : +c; return v > 0 && v < 0x110000 ? String.fromCodePoint(v) : ' '; });   // tên trong thẻ viết dạng M&#xE1;y
  for (const x of h.matchAll(/<a\b([^>]*\bclass="main-contain[^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = (/\bhref=['"](\/[a-z0-9-]+\/[a-z0-9-]+)/i.exec(x[1]) || [])[1], name = strip(giai((/\bdata-name="([^"]*)"/i.exec(x[1]) || /class="product-title[^>]*>([\s\S]*?)<\/p>/i.exec(x[2]) || [])[1] || '')).replace(/\s+/g, ' ').trim();
    if (!href || name.length < 8 || seen.has(href) || /^\/may-doi-tra\//.test(href)) continue;
    seen.add(href); the.push({ name, url: DMX + href, img: rawImg(x[2]), ban: +(/\bdata-price="([\d.]+)"/i.exec(x[1]) || [])[1] > 0 });
  }
  if (the.length) { const co = the.filter(p => p.ban); return (co.length ? co : the).slice(0, 40); }
  const moc = h.search(/>\s*Danh sách sản phẩm/i), tren = [], max = n || 5;
  let m, prev = 0;
  while ((m = re.exec(h)) && out.length < (moc < 0 ? max : 40)) {
    const href = m[1], inner = m[2];
    if (!imgs[href]) imgs[href] = rawImg(inner);   // 23/12: ảnh nằm ở 1 thẻ a riêng (cùng link) đứng trước thẻ a có tên
    if (seen.has(href) || /^\/(kinh-nghiem-hay|tin-tuc|khuyen-mai|tra-gop|bao-hanh|lich-su-mua-hang|he-thong|tim-kiem|sim-so)/.test(href)) continue;
    const t = /<h3[^>]*>([\s\S]*?)<\/h3>/i.exec(inner) || /title="([^"]{8,160})"/i.exec(m[0]);
    const name = strip(t ? t[1] : '').replace(/\s+/g, ' ').replace(/\s*Mẫu mới$/i, '').trim(), ban = /\d{1,3}(\.\d{3})+\s*(₫|đ|&#8363;)/.test(inner);
    if (!name || name.length < 8 || /\d[\d.]*\s*₫|\d[\d.]{4,}đ/.test(name)) continue;
    const seg = h.slice(Math.max(prev, m.index - 6000), m.index), img = imgs[href] || rawImg(seg, true); prev = re.lastIndex;
    seen.add(href); (moc >= 0 && m.index < moc ? tren : out).push(img ? { name, url: DMX + href, img, ban } : { name, url: DMX + href, img: '', ban, raw: (seg.match(/<img\b[^>]*>/gi) || []).join(' ').slice(-600) || seg.slice(-400) });
  }
  const L = out.concat(tren), coGia = L.filter(p => p.ban);   // thẻ không có giá = web ngừng bán → bỏ (giá chỉ dùng để lọc, không đưa cho AI)
  return (coGia.length ? coGia : L).slice(0, 40);
}
const slug = s => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GIO = 3600e3;
/** Tìm mẫu theo các từ khoá qs: bản lưu < 6 giờ → web → trang ngành hàng → bản lưu cũ hơn. Không ra thì trả rỗng, KHÔNG đoán.
 * cache: { get(k), set(k, v) } (kv dmx:<k>), v = { at, l } */
async function timMau(qs, sp, cache) {
  const t0 = Date.now(), doc = async k => { try { return cache ? await cache.get(k) : null; } catch (e) { return null; } };
  const luu = async (k, l) => { try { if (cache) await cache.set(k, { at: Date.now(), l: l.map(p => ({ name: p.name, url: p.url, img: p.img })) }); } catch (e) {} };
  let loi = '', cu = [];
  for (const [i, q] of qs.entries()) {
    const c = await doc('s:' + slug(q));
    if (c && c.l && c.l.length) { if (Date.now() - c.at < 6 * GIO) return { list: c.l, loi: '', i }; if (!cu.length) cu = c.l; }
    if (Date.now() - t0 > 9000) break;
    try { const l = await dmxSearch(q, 12); loi = ''; if (l.length) { await luu('s:' + slug(q), l); return { list: l, loi, i }; } } catch (e) { loi = q + ': ' + e.message; }
  }
  if (loi && sp && Date.now() - t0 < 11000) { try { const l = await dmxSearch('', 12, DMX + '/' + slug(sp)); if (l.length) { await luu('s:' + slug(sp), l); return { list: l, loi: '', i: 9 }; } } catch (e) {} }
  return { list: cu, loi, i: 9 };
}

/** Cỡ máy trong 1 câu / tên máy → { u, lo, hi } */
const SO1 = '(\\d+(?:[.,]\\d+)?)(?:\\s*(?:-|–|đến|tới)\\s*(\\d+(?:[.,]\\d+)?))?\\s*';
const CO = [['lít', 'lít|lit|l', v => v < 50 ? 0.15 : 0.2], ['kg', 'kg|ký|kí|ky|cân', () => 0.16], ['inch', 'inch|inh|in|"', () => 0.08], ['HP', 'hp|ngựa|ngua', () => 0.06]]
  .map(([u, w, e]) => ({ u, e, re: new RegExp(SO1 + '(?:' + w + ')(?![\\p{L}\\d])', 'iu') }));
export function docCo(t, u) {
  for (const c of CO) { if (u && c.u !== u) continue; const m = c.re.exec(String(t || '').normalize('NFC')); if (m) { const a = +m[1].replace(',', '.'), b = m[2] ? +m[2].replace(',', '.') : a; if (a > 0) return { u: c.u, lo: Math.min(a, b), hi: Math.max(a, b), e: c.e(a) }; } }
  return null;
}
const HANG2 = { apple: ['iphone', 'ipad', 'macbook', 'imac', 'airpods', 'apple'] };
/** Lọc mẫu tìm được: đúng loại hàng, đúng mã, đúng hãng, đúng cỡ khách nói. Không khớp thì bỏ hết (thà nhờ nhân viên còn hơn gửi sai).
 * → { list, vi: lý do trống, lech: { v, u, alt } khi web không có cỡ đó (alt = cỡ khách có thể gõ thiếu dấu chấm: 12 → 1.2) } */
export function locMau(list, N) {
  let L = list, lech = null, vi = '';
  const nz = s => plain(s).replace(/[^a-z0-9]/g, ''), sp = slug(N.sp || ''), cat = p => (/\.com\/([^/]+)\//.exec(p.url) || [])[1] || '';
  if (sp) { const h = L.filter(p => cat(p) === sp || slug(p.name).includes(sp)); if (h.length) L = h; }
  if (N.ma && nz(N.ma).length > 2) { L = L.filter(p => nz(p.name + ' ' + p.url).includes(nz(N.ma))); if (!L.length) vi = 'không thấy mã ' + N.ma; }
  if (N.hang && L.length) {
    const H = plain(N.hang).split(/\s*(?:,|\/| va | hoac )\s*/).filter(Boolean).flatMap(h => HANG2[h] || [h].concat(h.split(' ')[0].length > 3 ? h.split(' ')[0] : []));
    L = L.filter(p => H.some(h => (' ' + slug(p.name).replace(/-/g, ' ') + ' ').includes(' ' + h + ' '))); if (!L.length) vi = 'không thấy hãng ' + N.hang;
  }
  const co = docCo(N.co) || docCo(N.tim);
  if (co && L.length) {
    const S = L.map(p => ({ p, c: docCo(p.name, co.u) || (co.u === 'inch' ? docCo(p.url.replace(/-/g, ' '), 'inch') : null) })).filter(x => x.c);
    if (S.length) {
      const h = S.filter(x => x.c.hi >= co.lo * (1 - co.e) && x.c.lo <= co.hi * (1 + co.e)).map(x => x.p);
      if (h.length) L = h;
      else {
        const a = Math.min(...S.map(x => x.c.lo)), b = Math.max(...S.map(x => x.c.hi)), d = [co.lo / 10, co.lo * 10].find(v => v >= a * 0.8 && v <= b * 1.2);
        L = []; vi = 'không thấy cỡ ' + co.lo + ' ' + co.u; lech = { v: co.lo, u: co.u, alt: co.lo === co.hi && d ? Math.round(d * 100) / 100 : 0 };
      }
    }
  }
  return { list: L, vi, lech };
}

/** Ảnh sạch: không dính khung khuyến mãi của web (ảnh lưới của ĐMX hay ghép "Tặng … trị giá …đ", trái luật giá) */
const sach = u => /plain|\/Products\/Images\//i.test(u || '') ? u : '';
/** Mở thử trang sản phẩm ngay trước khi gửi: trang không tồn tại → null (không gửi mẫu này); còn thì lấy ảnh sạch trong bộ ảnh của máy */
export async function moTrang(p, cache) {
  const k = 'p:' + slug(p.url.slice(DMX.length)).slice(0, 120);
  if (!p.url.startsWith(DMX + '/')) return null;
  try { const c = cache && await cache.get(k); if (c && Date.now() - c.at < 24 * GIO) return Object.assign({}, p, { img: c.img || sach(p.img) }); } catch (e) {}
  let img = '';
  try {
    const r = await fetch(p.url, { headers: { 'User-Agent': UA, 'Accept-Language': 'vi-VN,vi;q=0.9', Accept: 'text/html' }, signal: AbortSignal.timeout(4500) });
    if (r.status === 404 || r.status === 410) return null;
    if (!r.ok) return Object.assign({}, p, { img: sach(p.img) });
    if (sach(p.img)) img = p.img;
    else {
      const T = p.url.split('/').pop().split('-'), so = T.filter(x => /\d/.test(x)), ma = (so.length ? so : T).sort((a, b) => b.length - a.length)[0] || '', L = [];
      const rd = r.body.getReader(), td = new TextDecoder(); let duoi = '', n = 0;
      while (n < 700000 && L.length < 6) {
        const { done, value } = await rd.read(); if (done) break;
        n += value.length; const h = duoi + td.decode(value, { stream: true }); duoi = h.slice(-400);
        for (const m of h.matchAll(/https:\/\/cdn[a-z0-9]*\.tgdd\.vn\/[^"'\s?]{0,80}(?:Products\/Images\/\d+\/\d+|pim\/cdn\/images\/\d+)\/[^"'\s?/]+\.(?:jpe?g|png|webp)/gi)) if (m[0].toLowerCase().includes(ma) && !/icon|logo|frame|khung|sticker|video|kich-thuoc|note/i.test(m[0]) && !L.includes(m[0])) L.push(m[0]);
        if (L.some(u => /-0?2(-?\d{6,})?\.\w+$/.test(u))) break;
      }
      rd.cancel().catch(() => {});
      const jpg = u => /\.webp$/i.test(u) ? 'https://img.tgdd.vn/imgt/ecom/f_jpg%2Cfit_outside%2Cquality_100%2Cs_600x600/' + u : u;   // Facebook, Zalo không nhận webp
      img = L.find(u => /-0?2(-?\d{6,})?\.\w+$/.test(u)) || L[0] || ''; img = img && jpg(img);   // ảnh 2 thường là máy trên nền trắng, ảnh 1 là ảnh đặt trong nhà
    }
    try { if (cache) await cache.set(k, { at: Date.now(), img }); } catch (e) {}
  } catch (e) { img = sach(p.img); }   // web chậm: link lấy thẳng từ web nên vẫn dùng
  return Object.assign({}, p, { img });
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

/* ---------------- từ khoá dự phòng (khi AI bước 1 lỗi) ----------------
   4.36.0: so có dấu (hasKw), "tv giúp c" = tư vấn, "1-4tr" = tầm giá chứ không phải mã máy, bỏ qua "số điện thoại", "bao quát". */
const BRANDS = ['samsung', 'lg', 'sony', 'toshiba', 'panasonic', 'daikin', 'casper', 'aqua', 'sharp', 'electrolux', 'hitachi', 'mitsubishi', 'tcl', 'xiaomi', 'apple', 'iphone', 'oppo', 'vivo', 'realme', 'karofi', 'kangaroo', 'sunhouse', 'philips', 'gree', 'midea', 'beko', 'funiki', 'nagakawa', 'ariston', 'ferroli', 'asanzo', 'coex', 'hisense', 'comfee', 'galaxy', 'macbook', 'ipad', 'asus', 'acer', 'dell', 'hp', 'lenovo', 'msi',
  'hoà phát', 'imou', 'ezviz', 'tefal', 'bluestone', 'hawonkoo', 'mutosi', 'whirlpool', 'candy', 'bosch', 'nokia', 'honor', 'tecno', 'canon', 'jbl'];
const BR2 = { ss: 'samsung', 'sam sung': 'samsung', media: 'midea', ip: 'iphone', tosiba: 'toshiba', pana: 'panasonic', sunhause: 'sunhouse' };
/** [tên tìm, từ khoá có dấu…] – loại cụ thể đứng trước loại chung */
const KINDS = [
  ['máy sấy tóc', 'sấy tóc'], ['máy giặt sấy', 'giặt sấy'], ['máy sấy quần áo', 'sấy quần áo', 'sấy đồ', 'máy sấy'], ['máy giặt', 'mg'],
  ['tủ đông'], ['tủ mát'], ['tủ lạnh', 'tl'], ['máy nước nóng', 'nước nóng', 'bình nóng lạnh'], ['máy lạnh', 'điều hoà', 'ml'], ['máy lọc không khí', 'lọc không khí'], ['máy lọc nước', 'lọc nước'],
  ['tivi', 'ti vi', 'tv'], ['nồi cơm điện', 'nồi cơm'], ['nồi áp suất'], ['nồi chiên không dầu', 'nồi chiên'], ['lò vi sóng', 'lò viba'], ['lò nướng'], ['bếp từ'], ['bếp hồng ngoại'], ['bếp gas', 'bếp ga'],
  ['quạt điều hoà', 'quạt hơi nước'], ['quạt'], ['robot hút bụi', 'robot lau nhà'], ['máy hút bụi'], ['máy hút mùi', 'hút mùi'], ['máy hút ẩm'], ['máy rửa chén', 'máy rửa bát'], ['máy xay'], ['máy ép'], ['ấm siêu tốc'], ['bàn ủi', 'bàn là'],
  ['camera'], ['loa'], ['tai nghe'], ['đồng hồ thông minh', 'đồng hồ'], ['laptop', 'lap top'], ['máy tính bảng', 'ipad', 'tablet'], ['máy in'], ['điện thoại', 'smartphone', 'đt']
];
/** kiểu máy giữ lại khi tìm (âm trần, tủ đứng, inverter...) */
const TYPES = ['âm trần', 'tủ đứng', 'treo tường', 'inverter', '2 chiều', 'side by side', 'ngăn đá dưới', 'ngăn đá trên', 'cửa trên', 'cửa ngang', 'nóng lạnh', 'nóng nguội lạnh', 'cao tần', 'nắp gài', 'google tv', 'oled', 'qled', 'mini led'];
const NOISE = /số điện thoại|so dien thoai|số đt|sđt|gọi điện thoại|goi dien thoai|bao quat/gi;
const clean = t => boTv(String(t || '')).replace(NOISE, ' ').replace(/https?:\S+/g, ' ');
/** các loại hàng nhắc trong 1 câu */
export const kindsIn = t => { let T = toks(clean(t)); return KINDS.filter(k => { const h = (k.length > 1 ? k.slice(1).concat(k[0]) : k).some(w => hasKw(T, w)); return h; }).map(k => k[0]); };
const kindOf = t => kindsIn(t)[0] || '';
const brandOf = t => { const T = toks(t); const b = BRANDS.find(x => hasKw(T, x)); if (b) return b; const a = Object.keys(BR2).find(x => hasKw(T, x)); return a ? BR2[a] : ''; };
/** mã máy thật (RT20HAR8DBU, SJ-FX420VG-BK, 43UR8050): ≥ 2 chữ + ≥ 2 số, không phải tầm giá / cỡ / giờ / địa chỉ */
export function modelCode(t) {
  for (const w of String(t || '').match(/[A-Za-z0-9][A-Za-z0-9/-]{4,24}/g) || []) {
    if ((w.match(/[A-Za-z]/g) || []).length < 2 || (w.match(/\d/g) || []).length < 2) continue;
    if (/^\d+([.,/-]\d+)*(k|tr|trieu|cu|m2|m|kg|l|lit|inch|inh|in|hp|w|btu|h|p|mp|gb|tb)?(\d+)?$/i.test(w) || /^ip\d/i.test(w)) continue;
    return w;
  }
  return '';
}
/** texts: tin khách (cũ → mới); outs: tin cửa hàng (để biết đang nói loại hàng gì). Gộp loại + hãng + cỡ từ nhiều tin. */
export function productQuery(texts, outs) {
  let k = '', b = '', extra = ''; const typ = [];
  for (const t0 of [...texts].reverse()) {
    const t = clean(t0), code = modelCode(t);
    if (!k && !b && code) return { q: code, code: true };
    if (!k) k = kindOf(t);
    b = b || brandOf(t);
    extra = extra || (/\b(\d{2,3})\s*(inch|inh|in|lit|lít|l)\b|\b(\d(?:[.,]\d)?)\s*(hp|ngựa|ngua|kg)\b|\b\d{4,5}\s*btu\b/i.exec(t) || [])[0] || '';
    const T = toks(t); for (const x of TYPES) if (hasKw(T, x) && !typ.includes(x)) typ.push(x);
  }
  if (!k) for (const t of [...(outs || [])].reverse()) { const L = kindsIn(t); if (L.length === 1) { k = L[0]; break; } }
  if (!k && !b) return null;
  return { q: [k, typ.slice(0, 2).join(' '), b, extra.replace(/\binh\b/i, 'inch')].filter(Boolean).join(' ').trim(), code: false, k };
}
/* ---------------- Gemini ---------------- */
/** o: { temp, think: 'minimal'|'low', models, ms } → { out, model } */
export async function gemini(key, pick, prompt, imgs, o) {
  o = o || {};
  const parts = [{ text: prompt }].concat((imgs || []).map(i => ({ inline_data: { mime_type: i.mime, data: i.data } })));
  const models = (o.models || MODELS).concat(pick).filter((m, i, a) => m && a.indexOf(m) === i);
  const call = (model, gc) => fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc }), signal: AbortSignal.timeout(o.ms || 15000)
  });
  const errs = [];
  for (const model of models) {
    const gc = { temperature: o.temp || 0.4, responseMimeType: 'application/json' };
    if (!/2\.5/.test(model)) gc.thinkingConfig = { thinkingLevel: o.think || 'minimal' }; else if (!/lite/.test(model)) gc.thinkingConfig = { thinkingBudget: o.think ? 512 : 0 };
    let r, t;
    try {
      r = await call(model, gc); t = await r.text();
      if (r.status === 400 && /thinking/i.test(t)) { delete gc.thinkingConfig; r = await call(model, gc); t = await r.text(); }   // model không nhận cài đặt suy nghĩ → gọi lại không kèm
    } catch (e) { errs.push(model + ' chậm'); continue; }
    if (!r.ok) {
      if (/API key|API_KEY/i.test(t)) throw new Error('Gemini API key sai');
      const q = /"quotaValue"\s*:\s*"(\d+)"/.exec(t), per = /PerDay/.test(t) ? '/ngày' : '/phút';
      errs.push(model + ' ' + r.status + (q ? ' (hết lượt ' + q[1] + per + ')' : '')); continue;
    }
    try { return { out: parseOut(t), model, errs }; } catch (e) { errs.push(model + ' JSON lỗi'); }
  }
  throw new Error('Gemini không trả lời: ' + errs.join(', '));
}
function parseOut(t) {
  const j = JSON.parse(t), ps = (((j.candidates || [])[0] || {}).content || {}).parts || [];
  const s = ps.filter(p => p.text && !p.thought).map(p => p.text).join('').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  const o = JSON.parse(s);
  return Array.isArray(o) ? o[0] || {} : o;
}

/** Mốc phí giao "đơn từ / dưới 500k" không phải giá máy → bỏ ra trước khi soi giá (4.47.1) */
export const boMocGiao = s => { const t = String(s || '').normalize('NFC'); return /đơn/i.test(t) && /giao|ship/i.test(t) ? t.replace(/(từ|dưới|trên|hơn) 500 ?(k|nghìn|ngàn|\.000 ?(đồng|vnđ|đ|₫)?)(?![\p{L}\d])/giu, '$1 mốc') : t; };
/** Câu trả lời có nhắc tới giá (số tiền) → không gửi */
export const hasPrice = s => /\d[\d.,]*\s*(đ|₫|vnđ|vnd|đồng|dong)\b|\d+([.,]\d+)?\s*(tr|triệu|trieu|củ|cu)\b|\d{1,3}(\.\d{3}){2,}|\b\d+\s*k\b|giá (là|chỉ|còn|bán|niêm yết)|giá khoảng/i.test(boMocGiao(s));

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

/** Khách hỏi giá? (dự phòng khi AI bước 1 lỗi; "giá treo", "giá đỡ", "gia đình", "bao nhiêu lít" không tính) */
export const askPrice = t => {
  const raw = ' ' + String(t || '').toLowerCase().normalize('NFC') + ' ', p = ' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  if (/ (phi|tien|cuoc) (ship|giao|van chuyen)| ship (bao nhieu|nhieu|bn|bnh|nhiu|bao nhiu) /.test(p) && !/[^\p{L}]giá(?=[^\p{L}])/u.test(raw)) return false;   // hỏi phí giao, không phải giá máy
  return /[^\p{L}]giá(?! (treo|đỡ|phơi|trị|để|sách))(?=[^\p{L}])/u.test(raw) || / (xin|bao|hoi|cho|xem) gia | gia (bao nhieu|bn|bnh|nhiu|sao|ca|re|nhieu|may) | (nhieu|bao|bn|nhiu) tien (?!dien)| (bnh|bnhieu) |giam bao nhieu/.test(p);
};
/** Khách không muốn cho số điện thoại */
export const tuChoiSo = t => / (khong|k|ko|kh|hok|dung|khoi|thoi) (can|muon|cho|tien|thich|xin)?( ?(lay|gui|de lai))? ?(so|sdt|dt|goi|dien thoai|zalo) /.test(' ' + plain(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ')
  || /(nhắn|trao đổi|nói|tư vấn|gửi) (ở |tại |trên |qua )?(đây|này|luôn) (đi|được|dc|luôn|cũng)/i.test(String(t || ''));
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const stripPrice = t => String(t || '').replace(/(chỉ (từ|còn)|còn|giá|từ|giảm|sale)?[ :]*\d[\d.,]*\s*(tr(iệu)?|k|đ|₫|vnđ|đồng|%)(\d+)?(?![\p{L}\p{N}])/giu, ' ').replace(/\s+/g, ' ').trim();
const gonThe = t => /dienmayxanh\.com\//.test(t) ? '[hệ thống đã gửi hình mẫu: ' + t.split('\n').filter(l => l.trim() && !/https?:/.test(l)).map(l => l.replace(/^Mẫu \d+:\s*/i, '').trim()).join('; ') + ']' : t;
const chat = o => o.hist.slice(-(o.dai ? 26 : 14)).map(m => (m.dir === 'in' ? 'KHÁCH: ' : 'CỬA HÀNG: ') + (m.dir === 'in' ? m.text : gonThe(m.text || '')) || '[ảnh/tệp]').join('\n');
const postTxt = o => (o.posts || []).slice(0, 8).map((p, i) => 'Bài ' + (i + 1) + ' (' + (p.d || '') + '): ' + stripPrice(p.t).slice(0, 220)).join('\n');

/** BƯỚC 1: đọc cả đoạn chat → khách cần gì. Chỉ hiểu, không trả lời. */
export async function aiNeed(o) {
  const prompt = `Đọc đoạn chat giữa KHÁCH và CỬA HÀNG điện máy (Điện Máy Xanh, Đà Nẵng). Việc của bạn: hiểu khách đang cần gì ở tin CUỐI, xét cả các tin trước. Không trả lời khách.
Khách hay viết tắt, sai chính tả, gõ Telex lỗi:
- "tv" = TƯ VẤN khi đi với giúp/cho/em/chị ("tv giúp c", "tv e với"); = tivi khi nói về hàng ("mua tv 55in"). Khách đã nói món hàng ở tin trước mà nhắn "tv giúp c" thì là tư vấn món đó.
- a/c/e = anh/chị/em, k/ko/hok/kh/hong = không, dc/đc = được, r = rồi, b/shop = cửa hàng.
- bn, bnh, bnhiu, nhiu, "gi", "ib" = hỏi giá. "15-20tr", "1-4tr", "tầm 7 củ" = TẦM GIÁ khách muốn, không phải mã máy.
- ss = Samsung, ip = iPhone, media = Midea, đt = điện thoại, ml = máy lạnh, tl = tủ lạnh, mg = máy giặt, đều hoa = điều hoà, lap/laptop hong sốp = "không shop", in/inh = inch.
- CỠ, SỐ LƯỢNG: chép ĐÚNG số khách ghi, không tự sửa ("12L" là 12 lít, không đổi thành 1.2 lít).
${o.posts && o.posts.length ? 'BÀI CỬA HÀNG ĐANG ĐĂNG TRÊN FANPAGE (khách có thể nói "mẫu trong bài", "sản phẩm này"):\n' + postTxt(o) + '\n' : ''}${o.ad ? 'KHÁCH BẤM VÀO TỪ QUẢNG CÁO: ' + stripPrice(o.ad).slice(0, 300) + '\n' : ''}${o.hs ? 'HỒ SƠ KHÁCH (biết từ các lần trước; khách nhắn tiếp mà không nêu món thì hiểu theo đây, khách nói món khác thì theo tin mới):\n' + o.hs + '\n' : ''}${o.imgs && o.imgs.length ? 'Khách vừa gửi ảnh (đính kèm): nhìn ảnh để biết máy gì, hãng, mã.\n' : ''}ĐOẠN CHAT (cũ → mới):
${chat(o)}
${o.nay ? 'HÔM NAY: ' + o.nay + '\n' : ''}Trả về JSON:
{"hieu":"1 câu ngắn: khách đang cần gì","sp":"loại hàng khách đang nói tới, tên đầy đủ có dấu (máy sấy quần áo, tivi, tủ lạnh...); chưa rõ thì rỗng","hang":"hãng, viết đúng tên","ma":"mã máy nếu khách nêu","co":"cỡ khách cần (55 inch, 9 kg, 1.5 HP, 4 người...)","tim":"từ khoá tìm trên dienmayxanh.com, tối đa 7 chữ: loại hàng + hãng + cỡ hoặc mã máy, KHÔNG kèm giá; chưa rõ món thì rỗng","gia":true/false (tin cuối, hoặc tin trước chưa ai trả lời, có hỏi giá máy / hỏi giảm bao nhiêu / xin báo giá; chỉ hỏi phí giao, phí ship thì false),"nsach":"tầm giá khách nói, không có thì rỗng","kho":true/false (hỏi còn hàng không),"mau":true/false (khách muốn xem mẫu, xin hình, hỏi có những loại nào, có mẫu nào khác, hoặc vừa nêu hãng muốn xem),"sl":số mẫu khách xin xem (VD "gửi 5 mẫu" → 5; không nói thì 0),"ts":true/false (hỏi thông số, tính năng, so sánh),"khongso":true/false (khách nói không muốn cho số điện thoại / không cần gọi),"nv":true/false (khách đòi gặp người, nhân viên),"xong":true/false (tin cuối chỉ là cảm ơn, ok, chào, không cần đáp thêm thông tin),"nho":["điều khách KỂ về nhà cửa, nhu cầu, cần nhớ lâu, mỗi ý tối đa 8 chữ: nhà 4 người, phòng 20 m2, lầu 3 không thang máy, thích màu trắng; không ghi món hàng, hãng, giá, số điện thoại, địa chỉ; không có thì []"],"hen":"khách nói sẽ ghé cửa hàng hoặc hẹn nhận máy lúc nào thì ghi YYYY-MM-DD HH:MM (không rõ giờ thì chỉ ghi ngày), không có thì rỗng"}`;
  const g = await gemini(o.key, '', prompt, o.imgs, { temp: 0.1, think: 'low', models: ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'], ms: 9000 });
  const x = g.out || {}, t = (k, n) => String(x[k] == null || x[k] === 'rỗng' ? '' : x[k]).trim().slice(0, n);
  return { hieu: t('hieu', 200), sp: t('sp', 50), hang: t('hang', 30), ma: t('ma', 30), co: t('co', 40), tim: t('tim', 70), nsach: t('nsach', 40),
    gia: x.gia === true, kho: x.kho === true, ts: x.ts === true, khongso: x.khongso === true, nv: x.nv === true, xong: x.xong === true, mau: x.mau === true, sl: Math.max(0, Math.min(10, parseInt(x.sl, 10) || 0)), nho: (Array.isArray(x.nho) ? x.nho : []).map(v => String(v || '').trim().slice(0, 60)).filter(v => v && v !== 'rỗng').slice(0, 4), hen: t('hen', 20), model: g.model, errs: g.errs };
}

/** câu xin số điện thoại */
const askNo = s => /(xin|cho em|gửi|để lại|nhắn)[^.?!]{0,40}(số điện thoại|sđt|số zalo|số đt|số máy)|(số điện thoại|sđt|số zalo)[^.?!]{0,30}(để|giúp|nha|nhé|ạ)/i.test(s);
const cau = m => String(m || '').split(/(?<=[.!?…])\s+/).filter(Boolean);
const codesIn = t => (String(t || '').match(/[A-Za-z0-9][A-Za-z0-9/-]{4,24}/g) || []).filter(w => modelCode(w));
const brandsIn = t => { const T = toks(t); return BRANDS.filter(b => b !== 'hp' && hasKw(T, b)); };
/** chữ riêng không phải hãng */
const RIENG = /^(inverter|google|smart|android|wifi|zalo|facebook|messenger|fanpage|noel|online|video|bluetooth|internet|tivi|laptop|camera|cccd|anh|chung|cho|khi|trong|theo|xanh|thanh|ship|size|combo|hotline|mail|email|side|serum|robot|remote|karaoke|loa|qled|oled|mini|full|ultra)$/;
/** Hứa gửi mẫu / hình trong câu (dùng khi KHÔNG có mẫu nào để gửi) */
/** "Bên em có mẫu lấy nước ngoài": khoe có mẫu mà không đưa mẫu nào (23/12) */
const KHOE = s => /(bên em|cửa hàng|bên shop|shop)[^.?!,]{0,12} (có|còn) (?!(nhiều|đủ|đa dạng))[^.?!]{0,18}(mẫu|dòng|loại)(?!\p{L})/iu.test(s) && !/nhân viên|(có|còn) (mẫu|dòng|loại)[^.?!]{0,30}(không|ko) ạ/iu.test(s);
const HUA = s => KHOE(s) || !/\?|bạn |nhân viên/i.test(s) && /(mấy|những|các|vài|\d+) (mẫu|máy|dòng|loại) (này|sau|dưới|đây)|(^|[^\p{L}])em (xin )?(gửi|gởi)[^.?!]{0,30}(mẫu|hình|ảnh|link)|(xem|tham khảo) (qua |thử |trước )*(mấy|những|các|vài|\d+) mẫu|mẫu (sau|dưới) đây/iu.test(s);
/** Câu có tên máy, mã, hãng, số đo gắn với máy mà không có trong dữ liệu thật (biet) = bịa */
function bia(s0, biet) {
  const s = s0.replace(/samsung finance/gi, ' ').replace(/https?:\S+/g, ' '), B = biet.toLowerCase(), nz = t => plain(t).replace(/[^a-z0-9]/g, ''), K = nz(biet), W = ' ' + plain(biet).replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (codesIn(s).some(w => !K.includes(nz(w)))) return true;
  const br = brandsIn(s); if (br.some(b => !W.includes(' ' + plain(b) + ' '))) return true;
  if ((s.match(/(?<=[\p{L}\d,;:]\s+)[A-Z][A-Za-z]{3,}(?![\p{L}])/gu) || []).some(w => !RIENG.test(w.toLowerCase()) && !W.includes(' ' + w.toLowerCase() + ' '))) return true;   // chữ viết hoa lạ giữa câu: tên hãng bịa ("Tiffani")
  if (br.length || codesIn(s).length) { const n = new Set((B.match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(',', '.'))); for (const m of s.matchAll(/(\d+(?:[.,]\d+)?)\s*(lít|kg|inch|hp|w|btu|cm|mm)(?![\p{L}\d])/giu)) if (!n.has(m[1].replace(',', '.'))) return true; }
  return false;
}
/** BƯỚC 4: soát câu trả lời. → [{ k, e: lý do, re: hàm báo câu nào sai }] (rỗng = đạt)
 * c: { sp, said (chữ khách + cửa hàng đã nói), src:'fb'|'zl', phone, np (khách không cho số), biet (toàn bộ dữ liệu thật: hội thoại, web, chính sách…), mau: false = không có mẫu nào để gửi, maps (link được phép) } */
export function soat(msgs, c) {
  const L = [], all = msgs.join(' '), add = (k, e, f) => { if (msgs.some(m => cau(m).some(f))) L.push({ k, e, f }); };
  add('gia', 'có nói giá / số tiền', s => hasPrice(s));
  add('link', 'tự viết link hoặc danh sách "Mẫu 1: …" (cấm: hệ thống tự gửi hình + link từng mẫu theo "pick")', s => { const t = c.maps ? s.split(c.maps).join(' ') : s; return /https?:|www\.|\.(com|vn)(?![a-z])/i.test(t) || /mẫu \d+\s*:|\[hệ thống/i.test(t); });
  if (c.biet) add('bia', 'nêu tên máy, mã, hãng hoặc thông số KHÔNG có trong dữ liệu (bịa)', s => bia(s, c.biet));
  if (c.mau === false) add('hua', 'nói gửi mẫu trong khi KHÔNG có mẫu nào để gửi; hãy nói nhờ nhân viên gửi mẫu', HUA);
  if (c.np || c.phone) add('so', c.phone ? 'khách đã để số rồi mà còn xin số' : 'khách không muốn cho số mà vẫn xin số', askNo);
  if (!c.phone && !msgs.some(m => cau(m).some(askNo))) add('zalo', 'nói gửi qua Zalo trong khi chưa có số Zalo của khách', s => /(qua|bằng|lên) zalo|zalo cho/i.test(s));
  if (c.src === 'zl') add('zalo2', 'khách đang nhắn trên Zalo rồi, đừng nói gửi qua Zalo', s => /(gửi|nhắn)[^.?!]{0,25}qua zalo/i.test(s));
  add('kho', 'khẳng định còn / hết hàng hoặc nói không có mẫu (em không biết kho, tìm web không ra không có nghĩa là không có)',
    s => !/\?|xem kho|kiểm tra|xem giúp/i.test(s) && /(còn hàng|có sẵn|sẵn hàng|hết hàng|(chưa|không|ko) (có|kinh doanh|bán) (sẵn |các |những |dòng |loại )*(mẫu|máy|hàng|sản phẩm|dòng|loại)|(bên em|cửa hàng)[^.?!]{0,20}(chưa|không) có|(mẫu|máy|món) (này|đó|đấy)[^.?!]{0,20}có (bán|kinh doanh|hàng|nha|ạ))/i.test(s));
  add('khen', 'tự khen máy / hãng khi không có căn cứ', s => /(bền|mượt|êm|tốt|xịn|mát|sạch|chất lượng) (mà )?(lắm|cực|vô cùng|nhất)|rất (bền|mượt|tốt|êm)|mượt mà|siêu bền|dùng bền/i.test(s) && !/giá tốt/i.test(s));
  if (c.sp) {   // nói sang loại hàng khác (lỗi "Tv giúp c" 23/12)
    const ok = new Set(kindsIn(c.sp).concat(kindsIn(c.said || '')));
    if (ok.size) add('sai', 'khách đang hỏi ' + c.sp + ' mà lại nói sang loại hàng khác', s => kindsIn(s).some(k => !ok.has(k) && ![...ok].some(o => o.includes(k) || k.includes(o))));
  }
  // cả tin không có dấu tiếng Việt (gặp ở bộ đề 23/12) → bắt viết lại có dấu
  add('dau', 'viết tiếng Việt KHÔNG DẤU, phải viết có dấu đầy đủ', s => { const t = s.replace(/https?:\S+/g, ''); return (t.match(/(?<![\p{L}\d])[a-z]{2,}(?![\p{L}\d])/gu) || []).length >= 5 && !/[À-ỹĐđ]/.test(t.normalize('NFC')); });
  if (!all.trim()) L.push({ k: 'trong', e: 'không có nội dung', f: () => false });
  return L;
}
/** Bỏ các câu sai còn lại sau khi đã cho viết lại */
export const boCau = (msgs, L) => msgs.map(m => cau(m).filter(s => !L.some(x => x.f(s))).join(' ')).filter(s => s.replace(/^dạ[\s,.]*/i, '').length > 3);

/** Chưa biết khách là anh hay chị mà AI lỡ gọi 1 bên → nói trống / "mình" */
export const boXung = (m, nick) => { const t = boX(m); return nick && typeof nick === 'string' ? t.replace(new RegExp('(mình) ' + nick.replace(/[^\p{L}\s]/gu, '') + '(?!\\p{L})', 'giu'), '$1') : t; };   // "mình Oanh" nghe kỳ → "mình"
const boX = m => m.replace(/(anh|chị)( chị| anh|\/chị|\/anh)(?!\p{L})/giu, x => x.replace(/n/gi, c => c + '\u0001').replace(/ị/gi, c => c + '\u0001'))
  .replace(/(^|[^\p{L}/])(nha|nhé|nghen|ạ) (anh|chị|mình)(?=\s*([.,!?…]|$))/giu, '$1$2')
  .replace(/(không|chưa|thế|vậy|nào|gì) (anh|chị|mình)(?=\s*\?)/giu, '$1 ạ')
  .replace(/(^|[^\p{L}/])(anh|chị)(?![\p{L}\u0001])/giu, (x, a, b) => a + (/^[AC]/.test(b) ? 'Mình' : 'mình')).replace(/\u0001/g, '');

/** "bạn Thọ", "bạn trực", "anh Huy" (ten = người trực) → "nhân viên bán hàng": không nêu tên nhân viên với khách */
export const boTen = (m, ten) => {
  const NV = '$1nhân viên bán hàng';
  let t = String(m || '').replace(/(^|[^\p{L}])(?:các )?[Bb]ạn (?:nhân viên|trực(?! tiếp))(?: bán hàng| trực| tư vấn)?(?: \p{Lu}\p{Ll}+)*(?!\p{L})/gu, NV).replace(/(^|[^\p{L}])[Bb]ạn(?: \p{Lu}\p{L}*)+/gu, NV)
    .replace(/(^|[^\p{L}])nhân viên(?: bán hàng| trực| tư vấn)?(?: \p{Lu}\p{Ll}+)+/gu, NV);
  if (ten && /^\p{L}{2,}$/u.test(ten)) t = t.replace(new RegExp('(báo|nhờ|nhắn|chuyển|gặp|nhắc) (?:cho )?(?:anh |chị |em )?' + ten + '(?!\\p{L}| \\p{Lu})', 'gu'), '$1 nhân viên bán hàng');
  t = t.replace(/([Nn]hân viên)(?: tư vấn| trực)?(?! (?:bán hàng|giao|lắp|kỹ thuật|bảo hành|thu ngân))(?!\p{L})/gu, '$1 bán hàng');
  return t.replace(/(^|[.!?…]\s+)nhân viên/gu, '$1Nhân viên');
};

/** Chọn câu nhân viên đã trả lời gần giống tình huống này nhất */
export function exFor(ex, need, lastIn) {
  const W = new Set(toks([need && need.sp, need && need.hang, lastIn].filter(Boolean).join(' ')).map(t => t.p).filter(w => w.length > 2));
  return (ex || []).filter(e => e.q && e.a && !hasPrice(e.a) && !/\d{8,}|https?:/.test(e.a.replace(/[\s.-]/g, '')))
    .map((e, i) => ({ e, s: toks(e.q + ' ' + e.a).filter(t => W.has(t.p)).length * 10 - i })).sort((a, b) => b.s - a.s).slice(0, 6).map(x => x.e);
}

/**
 * Câu trả lời AI cho khách.
 * o: { key, model, src:'fb'|'zl', hist:[{dir,text,by}], x:'anh'|'chi'|'', nick, phone (đã có SĐT), np (khách không muốn cho số), open, close, closed, teach,
 *      ex:[{q,a}] câu nhân viên đã trả lời, posts:[{t,d}] bài Fanpage gần đây, ad: quảng cáo khách bấm vào, shown:[url] mẫu đã gửi, more: khách bấm "Xem mẫu khác", cache: bản lưu kết quả tìm web (kv dmx:),
 *      hs (hồ sơ khách, chữ – chatnv.hoSo), dai (khách quay lại / trực thay: đọc 26 tin thay vì 14), thay (máy trực thay vì nhân viên quên), nay (chuỗi ngày giờ hôm nay),
 *      min (phút trong ngày), back (khách quen quay lại, tin đầu phiên), ot (số câu ngoài lề liên tiếp), chk (số lần đã hẹn "kiểm tra rồi báo"),
 *      staff (tên người trực: chỉ để lọc tên khỏi câu trả lời), maps, hotline, imgs:[{mime,data}] ảnh khách vừa gửi }
 * → { msgs:[..], prods:[{name,url,img}], handoff, note, sum, tag, offtopic, src, pq, err, need, gia, np, fix, model }
 */
export async function aiReply(o) {
  const ins = o.hist.filter(m => m.dir === 'in').map(m => m.text || '').filter(Boolean).slice(-6);
  const lastIn = ins[ins.length - 1] || '';
  const outs = o.hist.filter(m => m.dir === 'out').map(m => m.text || '');
  const pq = productQuery(ins, outs.slice(-4));
  const errL = [];
  let need = null;
  try { need = await aiNeed(o); if (need.errs.length) errL.push(...need.errs); } catch (e) { errL.push('hiểu ý: ' + e.message); }
  const N = need || { hieu: '', sp: (pq && pq.k) || '', hang: '', ma: pq && pq.code ? pq.q : '', co: '', tim: '', nsach: '', gia: false, kho: false, ts: false, khongso: false, nv: false, xong: false };
  const tim = N.tim || N.ma || [N.sp, N.hang].filter(Boolean).join(' ') || (need ? '' : pq ? pq.q : '');
  const gia = N.gia || askPrice(lastIn), np = !!(o.np || N.khongso || tuChoiSo(lastIn) || (askNo(outs[outs.length - 1] || '') && /^(khong|k|ko|kh|hok|khoi|thoi)( can| dau| a| em)?( |$)/.test(plain(lastIn).replace(/[^a-z0-9 ]/g, ' ').trim())));
  let ctx = '', src = [], list = [], loc = { list: [], vi: '', lech: null };
  const xx = o.x === 'chi' ? 'chị' : o.x === 'anh' ? 'anh' : '', call = xx || 'mình', shown = new Set(o.shown || []);
  if (!N.ma && pq && pq.code && ins.length && lastIn.includes(pq.q)) N.ma = pq.q;
  if (tim && !N.xong) {
    if (/^(may )?dieu hoa/.test(plain(N.sp))) N.sp = 'máy lạnh';   // web xếp vào ngành máy lạnh
    const qs = [tim, [N.sp, N.hang].filter(Boolean).join(' '), N.sp].filter((q, i, a) => q && a.findIndex(x => x && x.toLowerCase() === q.toLowerCase()) === i);
    const t = await timMau(qs, N.sp, o.cache);
    if (t.loi) errL.push('web ĐMX: ' + t.loi);
    loc = locMau(t.list, N);
    if (!loc.list.length && t.list.length && t.i < qs.length - 1) { const t2 = await timMau(qs.slice(t.i + 1), '', o.cache), l2 = locMau(t2.list, N); if (l2.list.length) loc = l2; }   // từ khoá đủ mà không khớp → thử từ khoá rộng hơn
    list = loc.list; src = list.map(p => p.url);
    if (loc.vi) errL.push('lọc: ' + loc.vi);
    // 23/12 "nồi cơm 12L": web chỉ có 1–2.8 lít → hỏi lại cho chắc 12 hay 1.2, không gửi mẫu sai cỡ, không tự đoán
    const L = loc.lech;
    if (L && L.alt && !gia && !N.nsach && !outs.slice(-4).some(x => x.includes(L.v + ' ' + L.u + ' hay '))) {
      const cau1 = 'Dạ ' + call + ' cần ' + (N.sp || 'máy') + ' cỡ ' + L.v + ' ' + L.u + ' hay ' + L.alt + ' ' + L.u + ' ạ? Em hỏi cho chắc để tìm đúng mẫu.';
      return { msgs: boDa([cau1], o.hist), prods: [], handoff: false, note: '', sum: (N.hieu || '').slice(0, 160), tag: 'tv', offtopic: false, src, pq: tim, err: errL.join(' · ').slice(0, 300), need: N, gia, np, fix: ['co'], model: '' };
    }
    list = list.filter(p => !shown.has(p.url)).slice(0, 12);
    if (list.length) {
      ctx += 'SẢN PHẨM TÌM THẤY TRÊN DIENMAYXANH.COM với từ khoá "' + tim + '" (số thứ tự dùng cho trường "pick"):\n' + list.map((p, i) => (i + 1) + '. ' + p.name).join('\n') + '\n' + (N.mau || o.more ? 'Khách muốn xem mẫu mà ĐÃ CÓ mẫu ở trên: gửi luôn bằng "pick", KHÔNG nói nhờ nhân viên tìm.\n' : '');
      const code = N.ma, want = code || N.ts || /thong so|co (inverter|say|lam da|wifi)|tiet kiem dien|kich thuoc|cong suat|ngang|cao|rong|so sanh|khac (gi|nhau)/.test(plain(lastIn));
      if (want) {
        const sp = await dmxSpecs(list[0].url).catch(() => null);
        if (sp && (sp.spec || sp.hl)) ctx += '\nTHÔNG SỐ "' + (sp.title || list[0].name) + '":\n' + sp.spec + '\n' + sp.hl + '\n';
      }
    } else ctx += 'Tìm "' + tim + '": KHÔNG CÓ MẪU NÀO để gửi' + (loc.vi ? ' (' + loc.vi + ')' : '') + '. Không có nghĩa là cửa hàng không bán. CẤM nêu tên mẫu, mã máy, hãng, link; CẤM nói "mấy mẫu này", "em gửi mẫu"; nói em nhờ nhân viên gửi mẫu giúp.\n';
  }
  const coMau = list.length > 0 && !N.nsach, toiDa = o.src === 'fb' ? Math.min(5, N.sl || 3) : Math.min(3, N.sl || 2);
  const staff = 'nhân viên bán hàng', khi = o.closed ? 'sáng mai' : 'ít phút nữa';
  const ex = exFor(o.ex, N, lastIn).map(e => 'Khách: ' + e.q.slice(0, 160) + '\nNhân viên: ' + e.a.slice(0, 240)).join('\n---\n');
  const min = o.min != null ? o.min : 600, buoi = min < 660 ? 'buổi sáng' : min < 780 ? 'buổi trưa' : min < 1080 ? 'buổi chiều' : 'buổi tối';
  const hieu = [N.hieu && 'Khách đang cần: ' + N.hieu, N.sp && 'Món hàng: ' + N.sp, N.hang && 'Hãng: ' + N.hang, N.ma && 'Mã: ' + N.ma, N.co && 'Cỡ: ' + N.co, N.nsach && 'Tầm giá khách muốn: ' + N.nsach,
    gia && 'KHÁCH HỎI GIÁ', N.kho && 'Khách hỏi còn hàng', N.mau && 'Khách muốn xem mẫu' + (N.sl ? ' (' + N.sl + ' mẫu)' : ''), np && 'Khách KHÔNG muốn cho số điện thoại', N.nv && 'Khách muốn gặp nhân viên', o.more && 'Khách bấm "Xem mẫu khác": gợi ý mẫu chưa gửi'].filter(Boolean).join('. ');
  const prompt = `Bạn là trợ lý tư vấn của cửa hàng Điện Máy Xanh 07 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng (mở cửa ${o.open || '08:00'}–${o.close || '22:00'} mỗi ngày), đang nhắn tin với khách qua ${o.src === 'zl' ? 'ZALO' : 'FACEBOOK MESSENGER'}. Bây giờ là ${hhmm(min)} (${buoi}).
CÁCH NÓI (như nhân viên bán hàng lâu năm nhắn tin: lịch sự, gần gũi, gọn):
- Xưng "em". Tối đa 2 tin, mỗi tin tối đa 2 câu. Khách nhắn ngắn thì trả lời ngắn, có khi 1 câu là đủ. Đúng chính tả, không teen code, không tiếng lóng ("xịn sò", "cười xỉu"...), số viết bằng chữ số (9 kg, 30 km, không viết "chín ký"), không gạch đầu dòng, không in đậm, hầu như không dùng emoji.
- TRẢ LỜI THẲNG vào điều khách hỏi ngay câu đầu. Không nhắc lại câu hỏi của khách, không khen câu hỏi, không giải thích dài dòng.
- "Dạ" và "ạ" dùng khi hợp (trả lời câu hỏi, xin lỗi, nhận lời), KHÔNG mở đầu tin nào cũng "Dạ". Xem tin CỬA HÀNG gần nhất: đã mở đầu bằng "Dạ" thì lần này mở kiểu khác. Mỗi câu tối đa 1 từ đệm cuối câu ("ạ", "nha", "nhé").
- Khách nói mốc giờ, ngày nào (tối nay, mai, 9h...) thì đáp ĐÚNG mốc đó.
- Không lặp lại câu, cụm từ hay kiểu mở đầu đã dùng trong các tin CỬA HÀNG trước. Không hỏi lại điều khách đã nói.
- Chỉ hỏi khi cần biết thêm để tư vấn, mỗi lượt đúng 1 câu hỏi. Khách cảm ơn, đồng ý, chào tạm biệt hoặc đã được trả lời đủ thì KHÔNG hỏi thêm.
- KHÔNG dùng câu máy móc: "rất hân hạnh", "cảm ơn anh/chị đã quan tâm", "em có thể giúp gì cho", "đừng ngần ngại", "hy vọng", "xin lỗi vì sự bất tiện này", "để được hỗ trợ tốt nhất", "phù hợp", "không biết mình đang quan tâm", "tiến hành", "không chỉ... mà còn". Nói như lời nói thường ngày: "Phòng mình rộng cỡ nào ${call}?" thay cho "cho em xin diện tích phòng để tư vấn phù hợp".
- Khách hỏi đang nói chuyện với máy hay người: nói thật là trợ lý tự động của cửa hàng, cần gặp nhân viên thì em báo ngay. Không tự nhận là người thật.
- Gọi khách: ${xx ? '"' + xx + '"' + (o.nick ? ' (tên gọi: ' + xx + ' ' + o.nick + ')' : '') : 'chưa rõ anh hay chị: lần đầu gọi "anh/chị' + (o.nick ? ' ' + o.nick : '') + '", sau đó nói trống hoặc dùng "mình"'}. Khách tự xưng anh/chị thì gọi theo.
- HIỂU ĐÚNG XƯNG HÔ: trong tin của khách, "anh"/"chị"/"a"/"c" là KHÁCH tự nói về mình; "em"/"e" là nói về cửa hàng (người đang trả lời). VD "Anh đẹp zai ko" = khách hỏi bản thân khách có đẹp trai không.
${o.back ? '- Đây là KHÁCH QUEN quay lại nhắn: chào "Dạ em chào ' + call + (o.nick ? ' ' + o.nick : '') + ' quay lại ạ".\n' : ''}${o.hs ? '- Đã có HỒ SƠ KHÁCH bên dưới: KHÔNG hỏi lại điều đã ghi trong đó, nói tiếp luôn từ chỗ đang dở. Không đọc lại hồ sơ cho khách nghe.\n' : ''}${o.thay ? '- KHÁCH ĐÃ CHỜ LÂU chưa ai trả lời: mở đầu bằng 1 câu xin lỗi ngắn vì để khách chờ, rồi trả lời thẳng điều khách hỏi. Không giải thích lý do.\n' : ''}- Chỉ ở tin đầu của cuộc trò chuyện mới chào theo buổi ("chào ${buoi}"), các tin sau không chào lại.
- Chưa rõ nhu cầu thì hỏi 1 câu sát món khách cần (máy lạnh: phòng bao nhiêu m²; tủ lạnh, máy giặt, máy sấy: nhà mấy người; tivi: phòng nào, mấy inch). ${o.phone ? 'Khách ĐÃ để số điện thoại, không xin nữa.' : np ? 'Khách KHÔNG muốn cho số điện thoại: tuyệt đối không xin số, không đòi gọi; tư vấn tiếp ngay tại đây.' : 'Sau 2–3 lượt hỏi đáp mới xin số điện thoại, kèm lý do (nhân viên gọi tư vấn kỹ, giữ lịch giao). Khách chưa cho số thì KHÔNG nói "gửi qua Zalo".'}
- Không dùng chữ "quà". Khuyến mãi chỉ nói chung chung "đang chạy giá tốt". Không khen máy hay hãng (bền, mượt, tốt lắm...) khi THÔNG SỐ không ghi.
- Khách nói đùa, hỏi ngoài lề: đáp vui, lịch sự 1 câu (khách tự khen mình thì khen lại khách), rồi khéo quay lại nhu cầu mua sắm. Đặt "offtopic": true.${(o.ot || 0) >= 3 ? ' KHÁCH ĐÃ ĐÙA NGOÀI LỀ NHIỀU LẦN: chỉ trả lời 1 câu lịch sự, mời khách nhắn khi cần tư vấn, không đùa thêm.' : ''}
- Khách hỏi đường / vị trí: BẮT BUỘC gửi địa chỉ, giờ mở cửa và link bản đồ ${o.maps || ''}${o.hotline ? ' + số cửa hàng ' + o.hotline : ''}.
${o.closed ? '- Đang ngoài giờ mở cửa: nói nhân viên sẽ liên hệ sớm vào sáng mai. Khách hẹn ghé ngoài giờ thì nói rõ giờ mở cửa, mời ghé trong giờ.\n' : ''}
LUẬT BẮT BUỘC:
1. TUYỆT ĐỐI KHÔNG nói giá, số tiền, mức giảm, số tiền phí giao (chỉ được nói mốc: đơn từ 500 nghìn giao miễn phí, dưới 500 nghìn có tính phí). Khách hỏi giá → handoff=true, nói gọn 1 câu là ${staff} sẽ nhắn giá cho ${call} ${khi}. Chưa rõ mẫu / cỡ thì hỏi thêm đúng 1 câu để nhân viên báo cho đúng. Không giải thích vì sao em không nói giá.
2. CẤM BỊA. CHỈ nói điều có trong CHÍNH SÁCH, DỮ LIỆU WEB, KINH NGHIỆM CỬA HÀNG hoặc thông tin cửa hàng. Tên máy, mã máy, hãng, dung tích, thông số nào KHÔNG có trong đó và khách cũng chưa nhắc thì KHÔNG được nêu, kể cả khi em nhớ là có. Không biết thì nói thật là em nhờ ${staff} trả lời, handoff=true. Câu hỏi bảo hành, đổi trả, giao lắp, trả góp → trả lời theo CHÍNH SÁCH, không handoff. Trả góp: chỉ nói điều kiện, không hứa chắc được duyệt (công ty tài chính xét).
3. KHÔNG NÊU TÊN NHÂN VIÊN nào, kể cả khi thấy tên trong hội thoại hay khách nhắc tên: luôn gọi là "${staff}". Không biết nhân viên đang làm gì, có đi làm không, ở đâu, chức vụ gì. Không hứa số phút cụ thể hay "xử lý dứt điểm". Khách muốn gặp / nhắn cho 1 người cụ thể → chỉ nói "Dạ em báo ${staff} liên hệ ${call} liền nha", handoff=true, note ghi rõ "Khách muốn gặp/nhắn [tên]: [lời nhắn]".
4. KHÔNG HỨA việc máy không tự làm được (gọi điện, giữ hàng, chuyển lời trực tiếp, giao ngay...). Những việc đó → handoff=true và nói đã báo ${staff}.
5. Gợi ý sản phẩm: CHỈ bằng cách ghi số thứ tự trong danh sách TÌM THẤY vào "pick" (VD [1,3]), đúng loại hàng, đúng hãng, đúng cỡ khách cần, tối đa ${toiDa} mẫu. Hệ thống tự gửi hình + tên + link từng mẫu ngay sau tin của em: trong msgs CẤM viết link, CẤM viết "Mẫu 1: …", không chép tên dài. Nói "em gửi mấy mẫu tham khảo", không nói "bên em có mấy mẫu này" (em không biết kho). Danh sách trống thì không nói gửi mẫu. Đã rõ loại và cỡ mà danh sách có mẫu hợp thì gợi ý luôn. Khách nói tầm giá → em không biết giá từng mẫu: KHÔNG pick, handoff=true, nói ${staff} lọc mẫu đúng tầm giá rồi gửi.
6. Em KHÔNG biết tồn kho. Cấm nói "còn hàng", "có sẵn", "hết hàng", "chưa có mẫu", "bên em không có", kể cả khi không tìm thấy trên web. Khách hỏi còn hàng hay không, có bán mẫu này không → nói để nhờ ${staff} xem kho, handoff=true.
7. Câu "để em kiểm tra rồi báo": ${(o.chk || 0) >= 1 ? 'ĐÃ NÓI RỒI, KHÔNG nói lại.' : 'chỉ dùng khi thật cần.'}
8. Khi handoff=true: phải cho khách biết em đã báo ${staff} và ${khi} sẽ có người trả lời, nói gọn trong 1 câu, tự đổi cách nói theo tình huống, không chép y câu đã nói trước đó. Nói "nhắn lại", "liên hệ", không nói nhân viên "qua" hay "tới" chỗ khách.
9. Khách phàn nàn, bực bội, khiếu nại → xin lỗi chân thành, handoff=true.
${o.imgs && o.imgs.length ? '10. Khách vừa gửi ẢNH (đính kèm): đọc ảnh (máy gì, hãng/mẫu, tem, lỗi hiển thị, chỗ hỏng) rồi trả lời theo đó. Không chắc thì hỏi lại khách.\n' : ''}${o.teach ? 'KINH NGHIỆM CỦA CỬA HÀNG (ưu tiên làm theo, trừ luật 1 về giá):\n' + o.teach + '\n' : ''}${ex ? 'CÁCH NHÂN VIÊN CỬA HÀNG ĐÃ TRẢ LỜI (chỉ học cách tư vấn và giọng nói; KHÔNG chép giá, hàng hoá, lời hứa, KHÔNG học viết tắt):\n' + ex + '\n' : ''}${KB}
${MAU}
${o.posts && o.posts.length ? 'BÀI CỬA HÀNG ĐANG ĐĂNG TRÊN FANPAGE (đã bỏ giá; khách hỏi trống không "sản phẩm này giảm bao nhiêu" thì hỏi khách xem mẫu nào, kể 2–3 món đang chạy trong các bài này):\n' + postTxt(o) + '\n' : ''}${o.ad ? 'KHÁCH BẤM VÀO TỪ QUẢNG CÁO: ' + stripPrice(o.ad).slice(0, 300) + '\n' : ''}${o.hs ? 'HỒ SƠ KHÁCH (đã biết từ trước):\n' + o.hs + '\n' : ''}DỮ LIỆU WEB:
${ctx || '(không có)'}
HỘI THOẠI GẦN ĐÂY (cũ → mới):
${chat(o)}
${hieu ? 'EM ĐÃ HIỂU: ' + hieu + '.\n' : ''}Viết tin trả lời cho tin cuối của KHÁCH. Trước khi trả về, tự soát: đúng món khách cần chưa, có lỡ nói giá / còn hàng / khen không căn cứ không, câu nào nghe như tổng đài thì viết lại như lời nói thường. Trả về JSON đúng dạng:
{"y":"khách cần gì và em sẽ đáp gì, tối đa 25 chữ","msgs":["tin 1","tin 2 (nếu cần)"],"pick":[],"handoff":false,"note":"ghi chú cho nhân viên nếu handoff","sum":"tóm tắt nhu cầu khách ≤ 120 ký tự (loại máy, hãng, cỡ, ngân sách, hẹn gì, đã gợi ý mẫu nào)","tag":"tv nếu khách đang hỏi mua / hen nếu khách hẹn ghé cửa hàng / rỗng","offtopic":false}`;
  /* anh chốt 23/12: không nêu tên nhân viên với khách, chỉ nói "nhân viên bán hàng" */
  const lay = g => (Array.isArray(g.out.msgs) ? g.out.msgs : [g.out.msgs]).map(s => String(s || '').trim().replace(/(bên em|cửa hàng|bên shop) (hiện )?(đang )?(có|còn) (sẵn )?(mấy|những|các|vài|\d+) mẫu (này|sau đây|sau)/gi, 'em gửi $6 mẫu này tham khảo')).map(t => boTen(t, o.staff !== o.nick ? o.staff : '')).filter(Boolean).slice(0, 2);
  const cx = { sp: N.sp, said: o.hist.slice(-26).map(m => m.text || '').concat(o.hs || '').join(' . '), src: o.src, phone: !!o.phone, np, mau: coMau, maps: o.maps || '',
    biet: [o.hist.map(m => m.text || '').join('\n'), o.hs, ctx, KB, o.teach, (o.posts || []).map(p => p.t).join('\n'), o.ad, o.nick, N.hang, N.ma, N.sp, N.co, N.tim, o.imgs && o.imgs.length ? N.hieu : '', 'Điện Máy Xanh 07 Lê Văn Hiến Ngũ Hành Sơn Đà Nẵng'].filter(Boolean).join('\n') };
  let g = await gemini(o.key, o.model, prompt, o.imgs, { temp: 0.8, think: 'medium', ms: 20000 });
  errL.push(...g.errs);
  let msgs = lay(g), bad = soat(msgs, cx), fix = bad.map(b => b.k);
  if (bad.length) {   // soát thấy lỗi → cho viết lại 1 lần, vẫn lỗi thì bỏ câu sai
    try {
      const g2 = await gemini(o.key, o.model, prompt + '\n\nBẢN VỪA VIẾT BỊ LỖI: ' + JSON.stringify(msgs) + '\nLỗi: ' + bad.map(b => b.e).join('; ') + '. Viết lại cho đúng, vẫn trả về JSON như trên.', o.imgs, { temp: 0.5, think: 'low' });
      const m2 = lay(g2), b2 = soat(m2, cx);
      if (m2.length && b2.length <= bad.length) { g = g2; msgs = m2; bad = b2; }
    } catch (e) { errL.push('viết lại: ' + e.message); }
    if (bad.length) msgs = boCau(msgs, bad);
  }
  const out = g.out;
  let handoff = !!out.handoff, note = String(out.note || '').slice(0, 200);
  const mon = [N.ma || [N.sp, N.hang, N.co].filter(Boolean).join(' '), N.nsach && 'tầm ' + N.nsach].filter(Boolean).join(', ');
  const daBao = () => msgs.some(m => /(báo|nhờ|nhắn|chuyển|nhắc)[^.?!]{0,30}(bạn|nhân viên)|(bạn|nhân viên) [^.?!]{0,25}(nhắn|gọi|báo|gửi|liên hệ|trả lời)/i.test(m));
  if (gia || N.nsach) {   // anh chốt 23/12: cứ giá là chuyển nhân viên
    handoff = true;
    note = (gia ? 'Khách hỏi giá' : 'Khách cần mẫu đúng tầm giá') + (mon ? ': ' + mon : '');
    if (!daBao()) msgs = msgs.slice(0, 1).concat('Em báo ' + staff + ' ' + (gia ? 'nhắn giá' : 'lọc mẫu đúng tầm giá gửi') + ' cho ' + call + ' ' + khi + ' nha.');
  } else if (N.nv || N.kho) { handoff = true; note = note || (N.nv ? 'Khách muốn gặp nhân viên' : 'Khách hỏi còn hàng' + (mon ? ': ' + mon : '')); if (!daBao()) msgs = msgs.slice(0, 1).concat('Em báo ' + staff + ' ' + (N.nv ? 'nhắn lại' : 'xem kho rồi nhắn') + ' ' + call + ' ' + khi + ' nha.'); }
  /* mẫu gửi kèm: chỉ từ danh sách tìm thấy thật; mở thử từng link, trang không tồn tại thì bỏ và lấy mẫu kế tiếp */
  let prods = coMau ? (Array.isArray(out.pick) ? out.pick : []).map(n => list[+n - 1]).filter(Boolean).filter((p, i, a) => a.indexOf(p) === i).slice(0, toiDa) : [];
  if (coMau) {
    const can = prods.length ? (N.sl ? toiDa : prods.length) : msgs.some(m => cau(m).some(HUA)) || N.mau || o.more || N.kho ? toiDa : 0;
    const thu = prods.concat(list.filter(p => !prods.includes(p))); prods = [];
    for (let i = 0; i < thu.length && prods.length < can && i < can + 3;) { const lo = thu.slice(i, i + can - prods.length); i += lo.length; prods.push(...(await Promise.all(lo.map(p => moTrang(p, o.cache)))).filter(Boolean)); }
    prods = prods.map(p => slug(N.sp) && p.url.includes('.com/' + slug(N.sp) + '/') && !slug(p.name).includes(slug(N.sp)) ? Object.assign(p, { name: N.sp[0].toUpperCase() + N.sp.slice(1) + ' ' + p.name }) : p);   // web ghi "Hitachi Inverter 529 lít…" → thêm "Tủ lạnh"
  }
  if (prods.length && N.mau && !gia && !N.nsach && !N.nv && !N.kho && daBao()) {   // đã có mẫu thật để gửi thì không hẹn nhân viên tìm giúp nữa
    msgs = msgs.map(m => cau(m).filter(s => !/nhân viên/i.test(s)).join(' ')).filter(s => s.length > 3); handoff = false; note = '';
  }
  if (!prods.length) {
    msgs = boCau(msgs, soat(msgs, Object.assign({}, cx, { mau: false })).filter(x => x.k === 'hua'));
    if (!gia && !N.nsach && !N.nv && (N.mau || o.more || fix.includes('hua') || fix.includes('link'))) {   // khách cần mẫu mà không có mẫu thật → nhân viên gửi
      handoff = true; note = 'Khách cần xem mẫu' + (mon ? ': ' + mon : '') + (loc.vi ? ' (' + loc.vi + ' trên web)' : ' (máy chưa tìm ra)');
      if (!daBao()) msgs = msgs.slice(0, 1).concat('Em nhờ ' + staff + ' gửi mẫu cho ' + call + ' ' + khi + ' nha.');
    }
  } else {
    msgs = msgs.map(m => m.replace(/(gửi[^.?!]{0,25}?)(\d+) mẫu/gi, (x, a) => a + prods.length + ' mẫu'));
    if (!msgs.length) msgs = ['Em gửi ' + call + ' ' + prods.length + ' mẫu tham khảo nha.'];
  }
  if (!msgs.length) {   // bỏ hết câu sai mà không còn gì
    msgs = ['Dạ em báo ' + staff + ' nhắn lại ' + call + ' ' + khi + ' nha.'];
    handoff = true; note = note || 'Máy chưa chắc câu trả lời' + (mon ? ' (' + mon + ')' : '');
  }
  msgs = boDa(xx ? msgs : msgs.map(m => boXung(m, o.nick)), o.hist);
  return { msgs, prods, handoff, note, sum: String(out.sum || '').slice(0, 160), tag: out.tag === 'tv' || out.tag === 'hen' ? out.tag : '', offtopic: !!out.offtopic, src, pq: tim, err: errL.join(' · ').slice(0, 300),
    need: N, gia, np, fix, model: g.model };
}
