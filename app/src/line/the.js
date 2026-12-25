// Bot LINE · thẻ Flex kiểu mới (anh chốt mẫu 24/12): đầu thẻ navy chuyển màu, số to, nhân vật theo mức đạt, dòng từng người có thanh tiến độ, 2 nút.
// Khổ gọn (4.74.1, anh yêu cầu): rộng 260, mỗi người 1 dòng ~34px, chữ nhỏ dưới tên chỉ xuống dòng khi không đủ chỗ.
// the({t, big, sub, mood: 'gian'|'lo'|'tim', xanh, seg:[đỏ,vàng,xanh], ring:{p,c}, rows, more, o, btns, note}) → tin Flex kèm bản chữ dự phòng.
import { setFB } from './core.js';

export const MAU = { d: ['#D92D20', '#FDECEA'], v: ['#B7791F', '#FDF4DF'], x: ['#12805C', '#E3F5EC'], n: ['#0B1B3F', '#EEF1F7'], m: ['#5B6577', '#EEF1F7'] };
const RC = { d: '#FF6B5E', v: '#F0CF7A', x: '#4ADE9C' }, HANG = ['#F4C542', '#C9D1DC', '#D9985F'], MUT = '#5B6577', INK = '#1B2333', PH = '#C9D5EA';
/** Màu theo % (đỏ < 80, vàng 80–99, xanh ≥ 100) */
export const clsP = p => p == null ? 'm' : p >= 100 ? 'x' : p >= 80 ? 'v' : 'd';
/** Nhân vật theo % thấp nhất cần nói tới */
export const moodP = p => p == null ? '' : p >= 100 ? 'tim' : p >= 80 ? 'lo' : 'gian';
const T = (s, o) => Object.assign({ type: 'text', text: String(s == null || s === '' ? ' ' : s).slice(0, 1000), size: '14px', color: INK, wrap: true }, o);
const B = (contents, o) => Object.assign({ type: 'box', layout: 'vertical', contents }, o);
const px = n => n + 'px';
const tron = (w, x) => B([{ type: 'filler' }], Object.assign({ position: 'absolute', width: px(w), height: px(w), cornerRadius: px(w / 2), backgroundColor: '#FFFFFF0D' }, x));

function dau(k, c) {
  const mood = k.mood && c.origin, chu = [T(k.t, { size: '10.5px', weight: 'bold', color: '#F0CF7A' }), T(k.big, { size: String(k.big).length > 12 ? '17px' : '24px', weight: 'bold', color: '#FFFFFF', margin: '2px', adjustMode: 'shrink-to-fit', wrap: String(k.big).length > 18 })];
  if (k.sub) chu.push(T(k.sub, { size: '11px', color: k.xanh ? '#D5F2E6' : PH, margin: '1px' }));
  const L = [tron(104, { offsetEnd: '-28px', offsetTop: '-34px' }), tron(38, { offsetEnd: '56px', offsetTop: '24px' })];
  if (k.ring && c.origin) {
    L.push(B([
      B([{ type: 'image', url: c.origin + '/api/line/vong?p=' + Math.max(0, Math.min(100, Math.round(k.ring.p))) + '&c=' + k.ring.c, size: 'full', aspectRatio: '1:1' }, B([T(k.ring.p + '%', { size: '13px', weight: 'bold', color: '#FFFFFF', align: 'center', wrap: false })], { position: 'absolute', offsetTop: '0px', offsetStart: '0px', width: '60px', height: '60px', justifyContent: 'center' })], { width: '60px', height: '60px', flex: 0 }),
      B(chu, { justifyContent: 'center' })], { layout: 'horizontal', spacing: '10px', alignItems: 'center' }));
  } else L.push(B(chu, mood ? { paddingEnd: '66px' } : {}));
  if (mood && !k.ring) L.push(B([{ type: 'image', url: c.origin + '/bot-' + k.mood + '.png', size: 'full', aspectRatio: '1:1', aspectMode: 'fit', animated: true }], { position: 'absolute', offsetEnd: '6px', offsetTop: '5px', width: '70px', height: '70px' }));
  if (k.seg && k.seg.reduce((a, b) => a + b, 0)) {
    const s = k.seg.map((n, i) => ({ n, c: Object.values(RC)[i], l: (k.segT || ['dưới 80%', 'gần đạt', 'đã đạt'])[i] }));
    L.push(B(s.filter(x => x.n).map(x => B([{ type: 'filler' }], { flex: x.n, height: '5px', cornerRadius: '3px', backgroundColor: x.c })), { layout: 'horizontal', spacing: '3px', margin: '9px' }),
      B(s.map((x, i) => B([B([{ type: 'filler' }], { width: '6px', height: '6px', cornerRadius: '3px', backgroundColor: x.c, flex: 0 }), T(x.n + ' ' + x.l, { size: '10.5px', color: '#FFFFFF', flex: 0, wrap: false })], { layout: 'horizontal', spacing: '4px', alignItems: 'center', flex: 0 })), { layout: 'horizontal', justifyContent: 'space-between', margin: '4px' }));
  }
  return B(L, { paddingAll: '12px', paddingTop: '10px', paddingBottom: '10px', background: { type: 'linearGradient', angle: '135deg', startColor: k.xanh ? '#0A4A38' : '#0B1B3F', endColor: k.xanh ? '#159067' : '#1F4080' } });
}
/** 1 dòng: {n tên, s dòng nhỏ, v chữ trong viên, c màu, p thanh tiến độ %, hang 1-3, pic, i chữ trong vòng tròn}. Thẻ KHÔNG có nút ra lệnh, bấm dòng cũng không chạy gì (anh yêu cầu 25/12: sợ NV bấm nhầm) */
function dong(r) {
  const c = MAU[r.c || 'n'], g = r.hang && r.hang <= 3, chu = r.hang ? String(r.hang) : r.i || (String(r.n).replace(/^[^\p{L}\p{N}]+/u, '')[0] || '•').toUpperCase();
  const av = B([r.pic && !r.hang ? { type: 'image', url: r.pic, size: 'full', aspectRatio: '1:1', aspectMode: 'cover' } : T(chu, { size: '11px', weight: 'bold', align: 'center', color: g ? '#3A2A05' : c[0], wrap: false })], { width: '26px', height: '26px', cornerRadius: '13px', flex: 0, justifyContent: 'center', backgroundColor: g ? HANG[r.hang - 1] : c[1] });
  // đủ chỗ thì chữ nhỏ nằm cùng dòng với tên (ước theo số chữ, tổng rộng 203px)
  const v = r.v != null && r.v !== '' ? String(r.v) : '', ngan = r.s && String(r.n).length * 6.7 + String(r.s).length * 5.2 + (v ? v.length * 6.6 + 24 : 6) <= 203;
  const tren = [T(r.n, { size: '13px', weight: 'bold', flex: ngan ? 0 : 1, gravity: 'center', wrap: !ngan })];
  if (ngan) tren.push(T(r.s, { size: '10.5px', color: MUT, flex: 1, gravity: 'center', align: v ? 'end' : 'start', wrap: false }));
  if (v) tren.push(B([T(v, { size: '11.5px', weight: 'bold', color: c[0], wrap: false, align: 'center' })], { flex: 0, cornerRadius: '10px', backgroundColor: c[1], paddingStart: '7px', paddingEnd: '7px', paddingTop: '1px', paddingBottom: '1px' }));
  const G = [B(tren, { layout: 'horizontal', alignItems: 'center', spacing: '5px' })];
  if (r.p != null) { const w = Math.max(0, Math.min(100, Math.round(r.p))); G.push(B(w ? [B([{ type: 'filler' }], { width: w + '%', height: '4px', cornerRadius: '2px', backgroundColor: c[0] })] : [{ type: 'filler' }], { height: '4px', cornerRadius: '2px', backgroundColor: '#E8ECF2', margin: '3px' })); }
  if (r.s && !ngan) G.push(T(r.s, { size: '10.5px', color: MUT, margin: r.p != null ? '2px' : '1px' }));
  return B((r.tron === false ? [] : [av]).concat(B(G, { flex: 1, justifyContent: 'center' })), Object.assign({ layout: 'horizontal', spacing: '8px', alignItems: 'center', paddingTop: '5px', paddingBottom: '5px' }));
}

export function the(k, c) {
  const rows = (k.rows || []).slice(0, k.max || 14), du = (k.rows || []).length - rows.length, L = [];
  if (k.canh) L.push(B([T(k.canh, { size: '11px', weight: 'bold', color: MAU.v[0] })], { backgroundColor: MAU.v[1], cornerRadius: '7px', paddingAll: '5px', paddingStart: '8px', margin: '7px' }));
  if (k.note) L.push(T(k.note, { size: '11px', color: MUT, margin: '6px' }));
  if (k.o) for (let i = 0; i < k.o.length; i += 2) L.push(B(k.o.slice(i, i + 2).map(x => B([T(x[0], { size: '15px', weight: 'bold', color: MAU[x[2] || 'n'][0], adjustMode: 'shrink-to-fit', wrap: false }), T(x[1], { size: '10.5px', color: '#4A5468' })], { flex: 1, cornerRadius: '9px', paddingAll: '6px', paddingStart: '9px', backgroundColor: MAU[x[2] || 'n'][1] })), { layout: 'horizontal', spacing: '6px', margin: i ? '6px' : '7px' }));
  rows.forEach((r, i) => { if (i || k.o) L.push({ type: 'separator', color: '#EEF1F5', margin: i ? 'none' : '7px' }); L.push(dong(r)); });
  if (du > 0 || k.more) L.push({ type: 'separator', color: '#EEF1F5' }, T(k.more || 'và ' + du + ' ' + (k.dv || 'bạn') + ' nữa', { size: '10.5px', color: MUT, align: 'center', margin: '5px' }));
  if (!L.length || k.trong && k.rows && !k.rows.length) L.push(T(k.trong || 'Không có gì cần xử lý.', { size: '12px', color: MUT, margin: '6px' }));
  const bt = c.origin ? (k.btns || []).filter(x => x.u) : [], b = { type: 'bubble', size: 'kilo', header: dau(k, c), body: B(L, { paddingStart: '12px', paddingEnd: '12px', paddingTop: '2px', paddingBottom: bt.length ? '4px' : '9px', backgroundColor: '#FFFFFF' }) };
  if (bt.length) b.footer = B(bt.map((x, i) => B([T(x.l, { size: '11.5px', weight: 'bold', align: 'center', color: i ? '#0B1B3F' : '#FFFFFF', wrap: false })], { flex: 1, cornerRadius: '8px', paddingAll: '7px', backgroundColor: i ? '#EEF1F7' : '#0B1B3F', action: { type: 'uri', label: x.l.slice(0, 20), uri: c.origin + x.u } })), { layout: 'horizontal', spacing: '6px', paddingStart: '12px', paddingEnd: '12px', paddingTop: '3px', paddingBottom: '10px', backgroundColor: '#FFFFFF' });
  const alt = k.t + ': ' + k.big + (k.sub ? ' (' + k.sub + ')' : '');
  return setFB({ type: 'flex', altText: alt.slice(0, 380), contents: b }, { type: 'text', text: [alt].concat(k.canh || [], k.note || [], (k.o || []).map(x => x[1] + ': ' + x[0]), rows.map(r => '• ' + r.n + (r.v ? ': ' + r.v : '') + (r.s ? ' (' + r.s + ')' : '')), du > 0 ? 'và ' + du + ' nữa' : []).join('\n').slice(0, 4900) });
}

/** Thẻ thông báo cả nhóm (4.78.0): đầu đỏ cam nổi bật (4.78.1) + loa vàng, nội dung, người đăng, nút Đã nắm. Nội dung nhiều dòng mà dòng đầu ngắn thì dòng đầu in đậm.
 * o = {n, han, text, by, pic, luc, rieng: số bạn được tag, action} */
export function theTb(o, c) {
  const x = String(o.text).trim(), i = x.indexOf('\n'), dau1 = i > 0 && i <= 60 ? x.slice(0, i).trim() : '', con = dau1 ? x.slice(i + 1).trim() : x, L = [];
  if (dau1) L.push(T(dau1, { size: '15px', weight: 'bold', color: '#0B1B3F' }));
  L.push(T(con, { size: '14px', margin: dau1 ? '4px' : 'none' }));
  const co = /^https:\/\//.test(o.pic || '');
  L.push({ type: 'separator', color: '#EEF1F5', margin: '12px' }, B([
    B([co ? { type: 'image', url: o.pic, size: 'full', aspectRatio: '1:1', aspectMode: 'cover' } : T((String(o.by)[0] || '•').toUpperCase(), { size: '12px', weight: 'bold', align: 'center', color: '#0B1B3F', wrap: false })], { width: '28px', height: '28px', cornerRadius: '14px', flex: 0, justifyContent: 'center', backgroundColor: '#EEF1F7' }),
    B([T(o.by, { size: '12.5px', weight: 'bold', wrap: false }), T(o.luc, { size: '10.5px', color: MUT, wrap: false })], { flex: 1, justifyContent: 'center' })], { layout: 'horizontal', spacing: '9px', alignItems: 'center', margin: '9px' }));
  const loa = c.origin ? [B([{ type: 'image', url: c.origin + '/bot-loa.png', size: 'full', aspectRatio: '1:1', aspectMode: 'fit' }], { position: 'absolute', offsetEnd: '10px', offsetTop: '9px', width: '70px', height: '70px' })] : [];
  const nut = B([B([
    { type: 'filler' }, B([T('✓', { size: '13px', weight: 'bold', color: '#12805C', align: 'center', wrap: false })], { width: '22px', height: '22px', cornerRadius: '11px', backgroundColor: '#FFFFFF', flex: 0, justifyContent: 'center' }),
    T('Đã nắm', { size: '16px', weight: 'bold', color: '#FFFFFF', flex: 0, wrap: false, gravity: 'center' }), { type: 'filler' }], { layout: 'horizontal', spacing: '9px', alignItems: 'center', justifyContent: 'center', cornerRadius: '23px', paddingTop: '11px', paddingBottom: '11px', background: { type: 'linearGradient', angle: '180deg', startColor: '#22B981', endColor: '#138A62' } })],
  { cornerRadius: '24px', backgroundColor: '#0B5E43', paddingBottom: '3px', action: o.action });
  return { type: 'flex', altText: ('Thông báo #' + o.n + ': ' + x).slice(0, 380), contents: { type: 'bubble', size: 'mega',
    header: B([tron(110, { offsetEnd: '-26px', offsetTop: '-26px' }), tron(40, { offsetEnd: '74px', offsetTop: '40px' }),
      B([B([T('THÔNG BÁO #' + o.n, { size: '11.5px', weight: 'bold', color: '#B3101C', wrap: false, align: 'center' })], { backgroundColor: '#FFE08A', cornerRadius: '10px', paddingStart: '9px', paddingEnd: '9px', paddingTop: '2px', paddingBottom: '2px', width: (116 + String(o.n).length * 9) + 'px' }), T('Nắm trước ' + o.han, { size: String(o.han).length > 6 ? '18px' : '22px', weight: 'bold', color: '#FFFFFF', margin: '5px', adjustMode: 'shrink-to-fit', wrap: false }), T(o.rieng ? 'Dành cho ' + o.rieng + ' bạn được tag' : 'Đọc xong bấm nút bên dưới', { size: '11.5px', color: '#FFE9DF', margin: '1px' })], c.origin ? { paddingEnd: '72px' } : {})].concat(loa),
    { paddingAll: '14px', paddingTop: '11px', paddingBottom: '12px', background: { type: 'linearGradient', angle: '135deg', startColor: '#C4121F', endColor: '#FF5A36' } }),
    body: B(L, { paddingAll: '14px', paddingBottom: '8px', backgroundColor: '#FFFFFF' }),
    footer: B([nut], { paddingStart: '14px', paddingEnd: '14px', paddingTop: '4px', paddingBottom: '14px', backgroundColor: '#FFFFFF' }) } };
}

/* ---------- hình vòng tròn % (PNG dựng tại chỗ, máy LINE tải về) ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (ty, d) => { const o = new Uint8Array(12 + d.length), v = new DataView(o.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) o[4 + i] = ty.charCodeAt(i); o.set(d, 8); v.setUint32(8 + d.length, crc(o.subarray(4, 8 + d.length))); return o; };
export async function vong(p, mau) {
  const S = 208, R = 85, W = 11.5, C0 = S / 2, col = RC[mau] || RC.v, rgb = [1, 3, 5].map(i => parseInt(col.substr(i, 2), 16)), end = Math.max(0, Math.min(100, +p || 0)) / 100 * 2 * Math.PI, raw = new Uint8Array((S * 4 + 1) * S);
  const phu = d => Math.max(0, Math.min(1, W - d + 0.5)), dau2 = [[C0, C0 - R], [C0 + R * Math.sin(end), C0 - R * Math.cos(end)]];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - C0, dy = y + 0.5 - C0, r = Math.hypot(dx, dy), nen = phu(Math.abs(r - R)) * 0.15; let a = Math.atan2(dx, -dy); if (a < 0) a += 2 * Math.PI;
    let c = end > 0 && a <= end ? phu(Math.abs(r - R)) : 0; if (end > 0) dau2.forEach(q => { c = Math.max(c, phu(Math.hypot(x + 0.5 - q[0], y + 0.5 - q[1]))); });
    const A = c + nen * (1 - c), i = y * (S * 4 + 1) + 1 + x * 4; for (let k = 0; k < 3; k++) raw[i + k] = A ? Math.round((rgb[k] * c + 255 * nen * (1 - c)) / A) : 0; raw[i + 3] = Math.round(A * 255);
  }
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()), h = new Uint8Array(13), v = new DataView(h.buffer); v.setUint32(0, S); v.setUint32(4, S); h[8] = 8; h[9] = 6;
  const P = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))], o = new Uint8Array(P.reduce((s, x) => s + x.length, 0)); let i = 0; P.forEach(x => { o.set(x, i); i += x.length; }); return o;
}
