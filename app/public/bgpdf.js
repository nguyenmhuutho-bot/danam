/* Báo giá (4.45.0): dựng trang A4 báo giá ngay trên máy, không thư viện. Máy khác không cần cài gì.
   BGPDF.trang({cfg,sp:[],vt,bang:1,ngay}) → chỉ bảng giá vật tư.
   BGPDF.trang(q) → các trang (danh sách nét vẽ, đơn vị mm) · .hinh(trang, rộng) → canvas xem thử / gửi ảnh · .pdf(trang, tên) → Blob PDF chữ thật (copy được số tài khoản, bấm gọi được).
   Chữ: Be Vietnam Pro cắt gọn (bvn400/600/700/800.ttf, giấy phép OFL). Mã QR: VietQR (EMVCo), tự mã hoá. */
(function () {
  const PT = .352778, W = 210, H = 297, L = 14, R = 196, DAY = 285;
  const I = '#16222E', DAM = '#0A2A43', XANH = '#009FE3', LAM = '#00629B', MO = '#3B4C5A', DO = '#C81E1E';
  const dot = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
  const sdtT = s => String(s || '').replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
  const ngayT = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';

  /* ================= Số tiền bằng chữ ================= */
  const SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function ba(n, du) {
    const a = Math.floor(n / 100), b = Math.floor(n / 10) % 10, c = n % 10, r = [];
    if (du || a) r.push(SO[a], 'trăm');
    if (b > 1) { r.push(SO[b], 'mươi'); if (c) r.push(c === 1 ? 'mốt' : c === 5 ? 'lăm' : SO[c]); }
    else if (b) { r.push('mười'); if (c) r.push(c === 5 ? 'lăm' : SO[c]); }
    else if (c) { if (du || a) r.push('lẻ'); r.push(SO[c]); }
    return r.join(' ');
  }
  function chu(n) {
    n = Math.round(+n || 0); if (!n) return 'Không đồng'; const g = [], u = ['', ' ngàn', ' triệu', ' tỷ', ' ngàn tỷ']; while (n) { g.push(n % 1000); n = Math.floor(n / 1000); }
    let s = ''; for (let i = g.length - 1; i >= 0; i--) if (g[i]) s += (s ? ' ' : '') + ba(g[i], i < g.length - 1) + u[i];
    return s[0].toUpperCase() + s.slice(1) + ' đồng';
  }

  /* ================= Mã QR (byte, mức M, cỡ 1–10) ================= */
  const EC = [0, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1]];   // [mã sửa lỗi / khối, số khối, dữ liệu / khối, số khối dài hơn 1]
  const CAN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; } const nhan = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  function rs(d, n) {
    let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= nhan(c, EXP[i]); }); g = h; }
    const r = d.concat(Array(n).fill(0)); for (let i = 0; i < d.length; i++) { const k = r[i]; if (k) g.forEach((c, j) => { r[i + j] ^= nhan(c, k); }); } return r.slice(d.length);
  }
  function qr(s) {
    const B = [...new TextEncoder().encode(s)]; let v = 1; for (; v <= 10; v++) { const [, n, k, m] = EC[v]; if (B.length <= n * k + (m || 0) * (k + 1) - (v < 10 ? 2 : 3)) break; } if (v > 10) throw new Error('Nội dung mã QR quá dài.');
    const [ec, n1, k1, n2] = EC[v], tong = n1 * k1 + (n2 || 0) * (k1 + 1), N = 17 + v * 4, bit = []; const dua = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push(x >> i & 1); };
    dua(4, 4); dua(B.length, v < 10 ? 8 : 16); B.forEach(b => dua(b, 8)); for (let i = 0; i < 4 && bit.length < tong * 8; i++) bit.push(0); while (bit.length % 8) bit.push(0);
    const D = []; for (let i = 0; i < bit.length; i += 8) D.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (let i = 0; D.length < tong; i++) D.push(i % 2 ? 17 : 236);
    const K = []; let at = 0; for (let i = 0; i < n1 + (n2 || 0); i++) { const k = k1 + (i >= n1 ? 1 : 0), d = D.slice(at, at + k); at += k; K.push([d, rs(d, ec)]); }
    const ra = []; for (let i = 0; i <= k1; i++) K.forEach(x => { if (i < x[0].length) ra.push(x[0][i]); }); for (let i = 0; i < ec; i++) K.forEach(x => ra.push(x[1][i]));
    const M = Array.from({ length: N }, () => Array(N).fill(null)), dat = (y, x, b) => { if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = b ? 1 : 0; };
    [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([y, x]) => { for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const o = i >= 0 && i < 7 && j >= 0 && j < 7; dat(y + i, x + j, o && (i % 6 === 0 || j % 6 === 0 || i > 1 && i < 5 && j > 1 && j < 5)); } });
    CAN[v].forEach(y => CAN[v].forEach(x => { if (M[y][x] != null) return; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) dat(y + i, x + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); }));
    for (let i = 8; i < N - 8; i++) { if (M[6][i] == null) dat(6, i, i % 2 === 0); if (M[i][6] == null) dat(i, 6, i % 2 === 0); }
    const bch = (x, g, n) => { let r = x << n; const l = 32 - Math.clz32(g); while (32 - Math.clz32(r) >= l) r ^= g << (32 - Math.clz32(r) - l); return x << n | r; };
    const dd = (m, X) => { const f = bch(m, 1335, 10) ^ 21522; for (let i = 0; i < 15; i++) { const b = f >> i & 1, p = i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, q = i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i; X[p][8] = b; X[8][q] = b; } X[N - 8][8] = 1; };   // mức M = 00
    dd(0, M); if (v > 6) { const f = bch(v, 7973, 12); for (let i = 0; i < 18; i++) { const b = f >> i & 1, a = Math.floor(i / 3), c = i % 3 + N - 11; M[a][c] = b; M[c][a] = b; } }
    const co = M.map(r => r.map(x => x != null)); let p = 0, len = true, y = N - 1;
    for (let x = N - 1; x > 0; x -= 2) { if (x === 6) x--; for (; ;) { for (let j = 0; j < 2; j++) if (!co[y][x - j]) { M[y][x - j] = p < ra.length * 8 ? ra[p >> 3] >> (7 - p % 8) & 1 : 0; p++; } y += len ? -1 : 1; if (y < 0 || y >= N) { y -= len ? -1 : 1; len = !len; break; } } }
    const MK = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2];
    let tot = null, diem = 1e9;
    MK.forEach((f, m) => {
      const X = M.map((r, y) => r.map((b, x) => co[y][x] ? b : b ^ (f(y, x) ? 0 : 1))); dd(m, X); let d = 0, den = 0;
      for (let k = 0; k < 2; k++) for (let y = 0; y < N; y++) { let c = 0, cu = -1, s = ''; for (let x = 0; x < N; x++) { const b = k ? X[x][y] : X[y][x]; s += b; if (!k) den += b; if (b === cu) { c++; if (c === 5) d += 3; else if (c > 5) d++; } else { cu = b; c = 1; } } for (const h of ['10111010000', '00001011101']) for (let i = s.indexOf(h); i >= 0; i = s.indexOf(h, i + 1)) d += 40; }
      for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) if (X[y][x] === X[y - 1][x] && X[y][x] === X[y][x - 1] && X[y][x] === X[y - 1][x - 1]) d += 3;
      d += Math.floor(Math.abs(den / N / N * 20 - 10)) * 10; if (d < diem) { diem = d; tot = X; }
    });
    return tot;
  }
  const tlv = (i, v) => i + String(v.length).padStart(2, '0') + v;
  /** Chuỗi VietQR tĩnh: chỉ có mã BIN ngân hàng + số tài khoản; khách tự nhập số tiền và nội dung (anh chốt 4.45.3) */
  function vietqr(bin, stk) {
    const s = tlv('00', '01') + tlv('01', '11') + tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', stk)) + tlv('02', 'QRIBFTTA')) + tlv('53', '704') + tlv('58', 'VN') + '6304';
    let c = 65535; for (const h of s) { c ^= h.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = (c & 32768 ? c << 1 ^ 4129 : c << 1) & 65535; } return s + c.toString(16).toUpperCase().padStart(4, '0');
  }

  /* ================= Chữ ================= */
  const F = {}, IMG = {}; let P = null;
  function docTtf(buf) {
    const d = new DataView(buf), T = {}; for (let i = 0; i < d.getUint16(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(...new Uint8Array(buf, o, 4))] = d.getUint32(o + 8); }
    const cm = {}, c = T.cmap; let s = 0; for (let i = 0; i < d.getUint16(c + 2); i++) { const o = c + d.getUint32(c + 8 + i * 8); if (d.getUint16(o) === 4) s = o; }
    const n = d.getUint16(s + 6) / 2;
    for (let i = 0; i < n; i++) { const e = d.getUint16(s + 14 + i * 2), a = d.getUint16(s + 16 + n * 2 + i * 2), k = d.getInt16(s + 16 + n * 4 + i * 2), ro = s + 16 + n * 6 + i * 2, r = d.getUint16(ro); for (let u = a; u <= e && u < 65535; u++) { const g = r ? d.getUint16(ro + r + (u - a) * 2) : u; if (g) cm[u] = r ? g + k & 65535 : u + k & 65535; } }
    const m = d.getUint16(T.hhea + 34), num = d.getUint16(T.maxp + 4), adv = []; for (let g = 0; g < num; g++) adv.push(d.getUint16(T.hmtx + Math.min(g, m - 1) * 4));
    const h = T.head; return { b: new Uint8Array(buf), cm, adv, box: [36, 38, 40, 42].map(o => d.getInt16(h + o)), asc: d.getInt16(T.hhea + 4), desc: d.getInt16(T.hhea + 6) };
  }
  /** Tải chữ + logo 1 lần (máy nhớ lại, lần sau mở tức thì) */
  const nap = () => P = P || (async () => {
    const lay = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Mạng yếu, chưa tải được mẫu báo giá. Thử lại nhé.'); return r; };
    await Promise.all([400, 600, 700, 800].map(async w => { const b = await (await lay('/bvn' + w + '.ttf')).arrayBuffer(); F[w] = docTtf(b.slice(0)); const f = new FontFace('BVN', b, { weight: String(w) }); await f.load(); document.fonts.add(f); }).concat(['dmx', 'tgdd'].map(async k => {
      const u = URL.createObjectURL(await (await lay('/logo-' + k + '.webp')).blob()), im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); URL.revokeObjectURL(u); IMG[k] = c;
    })));
  })().catch(e => { P = null; throw e; });
  /** Chỉ giữ ký tự có trong bộ chữ (bỏ emoji…) */
  const sach = s => [...String(s == null ? '' : s).normalize('NFC').replace(/[\t\r\n]+/g, ' ').replace(/TP\.? (Đà Nẵng|HCM|Hồ Chí Minh|Hà Nội)|\d+ km\b/g, m => m.replace(/ /g, '\u00a0'))].filter(c => F[400].cm[c.codePointAt(0)]).join('');
  const rong = (s, w, z) => { let t = 0; for (const c of s) t += F[w].adv[F[w].cm[c.codePointAt(0)] || 0]; return t / 1000 * z * PT; };
  /** Ngắt dòng: runs = [[chữ, đậm?, màu?]] → [[{s,w,c,x}]] */
  function ngat(runs, max, z, w0) {
    const T = []; runs.forEach(([s, w, c]) => (sach(s).match(/[^ ]+ *| +/g) || []).forEach(t => { if (t) T.push({ s: t, w: w || w0 || 400, c }); }));
    const D = [[]]; let x = 0; const them = t => { const l = D[D.length - 1], c = l[l.length - 1]; if (c && c.w === t.w && c.c === t.c) c.s += t.s; else l.push(Object.assign({ x }, t)); x += rong(t.s, t.w, z); };
    T.forEach(t => {
      if (x && x + rong(t.s.trimEnd(), t.w, z) > max + .01) { D.push([]); x = 0; }
      if (rong(t.s.trimEnd(), t.w, z) <= max) return them(t);
      let s = ''; for (const c of t.s) { if (rong(s + c, t.w, z) > max) { them(Object.assign({}, t, { s })); D.push([]); x = 0; s = ''; } s += c; } them(Object.assign({}, t, { s }));   // 1 chữ dài hơn cả dòng
    });
    return D;
  }

  /* ================= Bố cục ================= */
  function trang(q) {
    const TR = []; let O, y; const moi = () => { TR.push(O = []); y = 12; };
    const chuV = (x, yy, s, z, w, c, al) => { s = sach(s); O.push({ k: 't', x: al === 'r' ? x - rong(s, w, z) : al === 'c' ? x - rong(s, w, z) / 2 : x, y: yy, s, z, w, c: c || I }); };
    const doan = (x, runs, max, z, o) => { o = o || {}; const lh = z * PT * (o.lh || 1.5); ngat(runs, max, z, o.w).forEach(l => { const day = y + lh * .5 + z * PT * .35; l.forEach(r => O.push({ k: 't', x: x + r.x, y: day, s: r.s, z, w: r.w, c: r.c || o.c || I })); y += lh; }); };
    const cao = (runs, max, z, lh, w) => ngat(runs, max, z, w).length * z * PT * (lh || 1.5);
    const o4 = (x, yy, w, h, f, r, s, lw) => O.push({ k: 'r', x, y: yy, w, h, f, r: r || 0, s, lw });
    const C = q.cfg, sp = q.sp, giam = sp.some(s => s.giam), ts = sp.reduce((a, s) => a + s.gia * s.sl, 0), tt = sp.reduce((a, s) => a + (s.giam || s.gia) * s.sl, 0), VT = (q.vt || []).filter(v => v.d.length);
    moi();
    // đầu trang
    const y0 = y, sub = q.bang ? [[(q.sua ? 'Giá ngày ' : 'Theo dienmayxanh.com, giá ngày ')], [q.ngay, 600]] : [['Số '], [q.so, 600], [', ngày ' + ngayT(q.ngay)]], wS = sub.reduce((a, r) => a + rong(sach(r[0]), r[1] || 400, 10.4), 0), hd = q.lan ? 25.6 : 18.4;
    chuV(R, y0 + 7.6, q.bang ? 'GIÁ VẬT TƯ' : 'BÁO GIÁ', q.bang ? 22 : 25, 800, DAM, 'r'); { let x = R - wS; sub.forEach(r => { chuV(x, y0 + 14.6, r[0], 10.4, r[1] || 400); x += rong(sach(r[0]), r[1] || 400, 10.4); }); }
    if (q.lan) { const s = 'Bản sửa lần ' + q.lan + ', thay cho bản trước', w = rong(s, 600, 10.4) + 4; o4(R - w, y0 + 17.2, w, 5.8, '#FFE45C', 1); chuV(R - w + 2, y0 + 21.4, s, 10.4, 600); }
    ['dmx', 'tgdd'].forEach((n, i) => O.push({ k: 'i', n, x: L + i * 46.4, y: y0 + (hd - 10.6) / 2 - 1.2, w: 44, h: 10.6 }));
    o4(L, y0 + hd, 182, 1.1, XANH); y = y0 + hd + 6;
    // khách | người báo giá (q.bang = chỉ in bảng giá vật tư, bỏ qua phần này)
    if (!q.bang) {
    const K = q.kh, yK = y; doan(L, [['Kính gửi']], 90, 10.6, { w: 700, c: LAM, lh: 1.7 }); doan(L, [[K.ten]], 92, 12.6, { w: 700, lh: 1.4 }); doan(L, [['Điện thoại: ' + sdtT(K.sdt)]], 92, 10.6);
    if (K.cty) { y += .8; doan(L, [[K.cty]], 92, 10.6, { w: 600 }); } if (K.mst) doan(L, [['Mã số thuế: ' + K.mst]], 92, 10.6); if (K.dc) doan(L, [[K.dc]], 92, 10.6);
    const yA = y, xN = 114.4; y = yK; doan(xN, [['Người báo giá']], 80, 10.6, { w: 700, c: LAM, lh: 1.7 }); doan(xN, [[q.nv.ten]], 81, 12.6, { w: 700, lh: 1.4 });
    O.push({ k: 'a', x: xN, y, w: 62, h: 5.8, u: 'tel:' + q.nv.sdt }); doan(xN, [['Điện thoại, Zalo: ' + sdtT(q.nv.sdt)]], 81, 10.6); y += .8; doan(xN, [[C.cty]], 81, 10.6, { w: 600 }); doan(xN, [['Mã số thuế: ' + C.mst]], 81, 10.6); doan(xN, [[C.dc]], 81, 10.6);
    y = Math.max(y, yA) + 5;
    // bảng sản phẩm
    const so1 = Math.max(rong('Thành tiền', 600, 10), ...sp.map(s => rong(dot((s.giam || s.gia) * s.sl), 700, 11.4))), gR = Math.max(rong('Giá bán lẻ', 600, 10), ...sp.map(s => rong(dot(s.gia), 400, 11.4))), xTT = R - 3, xSL = xTT - so1 - 5, xG2 = xSL - Math.max(5, ...sp.map(s => rong(String(s.sl), 400, 11.4))) - 5, xG1 = giam ? xG2 - Math.max(rong('Giá giảm', 600, 10), ...sp.map(s => rong(dot(s.giam), 400, 11.4))) - 5 : xG2, xT = 27.4, wT = xG1 - gR - 5 - xT;
    const dauBang = () => { o4(L, y, 182, 9.4, '#E3F4FC'); const b = y + 6; chuV(L + 5.4, b, 'STT', 10, 600, DAM, 'c'); chuV(xT, b, 'Sản phẩm', 10, 600, DAM); chuV(xG1, b, 'Giá bán lẻ', 10, 600, DAM, 'r'); if (giam) chuV(xG2, b, 'Giá giảm', 10, 600, DAM, 'r'); chuV(xSL, b, 'SL', 10, 600, DAM, 'r'); chuV(xTT, b, 'Thành tiền', 10, 600, DAM, 'r'); y += 9.4; };
    dauBang();
    sp.forEach((s, i) => {
      const km = (s.km || []).map(k => sach(k).replace(/\.+$/, '')).filter(Boolean).join('. ') + ((s.km || []).length ? '.' : ''), h = 6.4 + cao([[s.ten]], wT, 12, 1.4, 700) + (km ? cao([[km]], wT, 10, 1.55) + .6 : 0);
      if (y + h > DAY) { moi(); dauBang(); }
      const t0 = y, b = y + 3.2 + 4.3; chuV(L + 5.4, b, String(i + 1), 11.4, 400, '#5A6B79', 'c'); chuV(xG1, b, dot(s.gia), 11.4, 400, s.giam ? '#6A7A87' : I, 'r'); if (s.giam) { const w = rong(dot(s.gia), 400, 11.4); O.push({ k: 'l', x: xG1 - w - .4, y: b - 1.35, x2: xG1 + .4, y2: b - 1.35, lw: .28, c: '#6A7A87' }); chuV(xG2, b, dot(s.giam), 11.4, 400, I, 'r'); }
      chuV(xSL, b, String(s.sl), 11.4, 400, I, 'r'); chuV(xTT, b, dot((s.giam || s.gia) * s.sl), 11.4, 700, I, 'r');
      y += 3.2; doan(xT, [[s.ten]], wT, 12, { w: 700, lh: 1.4 }); if (km) { y += .6; doan(xT, [[km]], wT, 10, { c: MO, lh: 1.55 }); }
      y = t0 + h; O.push({ k: 'l', x: L, y, x2: R, y2: y, lw: .25, c: '#CBD8E1' });
    });
    // tổng tiền
    const words = [['Bằng chữ: '], [chu(tt) + '.', 600]]; if (y + (ts > tt ? 32 : 24) > DAY) moi(); y += 4;
    if (ts > tt) { chuV(xTT - 40, y + 4, 'Tổng giá bán lẻ', 10.6, 400, I, 'r'); chuV(xTT, y + 4, dot(ts) + ' đ', 10.6, 400, I, 'r'); chuV(xTT - 40, y + 10.6, 'Quý khách tiết kiệm', 10.6, 600, DO, 'r'); chuV(xTT, y + 10.6, dot(ts - tt) + ' đ', 10.6, 600, DO, 'r'); y += 14; }
    o4(L, y, 182, 14, DAM, 2); chuV(L + 4, y + 8.6, 'Tổng thanh toán (đã gồm VAT)', 12, 600, '#FFFFFF'); chuV(xTT, y + 9.8, dot(tt) + ' đ', 21, 800, '#FFE000', 'r'); y += 15;
    { const l = ngat(words, 176, 10.6); l.forEach(r => { const e = r[r.length - 1], w = e.x + rong(e.s.trimEnd(), e.w, 10.6), b = y + 4.6; r.forEach(t => O.push({ k: 't', x: xTT - w + t.x, y: b, s: t.s, z: 10.6, w: t.w, c: I })); y += 5.6; }); }
    // ghi chú | chuyển khoản
    const note = [[['Giá đã bao gồm VAT.']], [['Giá áp dụng đến khi hết chương trình khuyến mãi của công ty, có thể thay đổi mà không báo trước. '], ['Quý khách vui lòng liên hệ xác nhận giá trước khi thanh toán.', 600]], [['Hàng mới 100%, nguyên đai nguyên kiện. ' + (C.giao || '')]], [[K.mst || K.cty ? 'Thanh toán bằng chuyển khoản. Giao hàng ngay trong ngày sau khi nhận được tiền.' : 'Thanh toán bằng chuyển khoản (giao ngay trong ngày) hoặc tiền mặt khi nhận hàng.']]].concat(VT.length ? [[[(VT.length > 1 ? 'Giá trên chưa gồm vật tư lắp đặt phát sinh' : 'Giá trên chưa gồm vật tư phát sinh khi lắp ' + VT[0].t.toLowerCase()) + ', xem bảng giá ở trang sau.', 600]]] : []);
    const wN = 89, ck = C.stk && C.bin, hN = 7 + note.reduce((a, n) => a + cao(n, wN - 5.2, 10, 1.55) + 1.1, 0), hC = ck ? 7 + 38 + 6 : 0; if (y + 4 + Math.max(hN, hC) > DAY) moi(); else y += 4;
    const yG = y; doan(L, [['Ghi chú']], wN, 10.6, { w: 700, c: LAM }); note.forEach((n, i) => { chuV(L + 3.8, y + 10 * PT * (1.55 * .5 + .35), i + 1 + '.', 10, 400, I, 'r'); doan(L + 5.2, n, wN - 5.2, 10, { lh: 1.55 }); y += 1.1; }); const yN = y;
    if (ck) {
      y = yG; const x = 117; doan(x, [['Thông tin chuyển khoản']], 79, 10.6, { w: 700, c: LAM }); y += .6; const yB = y; o4(x, y, 79, 38, null, 2, '#B9CBD7', .3); O.push({ k: 'q', x: x + 3.4, y: y + 3.5, w: 31, m: qr(vietqr(C.bin, C.stk)) });
      const xc = x + 38.4, D1 = [[[C.stk]], [[C.nh]], [[C.cn]], [[C.chu || C.cty, 600]]], hh = 16 * PT * 1.25 + [1, 2, 3].reduce((a, i) => a + (D1[i][0][0] ? cao(D1[i], 38, 9.6, 1.42) : 0), 0) + .8; y = yB + Math.max(2, (38 - hh) / 2);
      doan(xc, D1[0], 39, 16, { w: 800, c: DAM, lh: 1.25 }); [1, 2, 3].forEach(i => { if (i === 3) y += .8; if (D1[i][0][0]) doan(xc, D1[i], 38, 9.6, { lh: 1.42 }); }); y = yB + 39.2; doan(x, [['Quét mã rồi nhập số tiền và nội dung.']], 79, 9.6, { c: MO });
    }
    y = Math.max(y, yN) + 5;
    }
    // vật tư lắp đặt: trang riêng, chỉ khi báo giá có món liên quan
    VT.forEach((v, vi) => {
      if (vi) y += 6; else if (!q.bang) moi();
      const xG = R - 3, dau = tiep => { doan(L, [['Vật tư, công lắp đặt ' + v.t.toLowerCase() + (tiep ? ' (tiếp theo)' : '')]], 182, 14, { w: 800, c: DAM, lh: 1.5 }); if (!tiep) doan(L, [['Chỉ tính khi có phát sinh, theo số lượng dùng thực tế.' + (v.vat ? ' Giá đã gồm VAT.' : '')]], 182, 10.2, { c: MO }); y += 2; o4(L, y, 182, 8.6, '#E3F4FC'); chuV(L + 3, y + 5.6, 'Danh mục', 10, 600, DAM); chuV(xG, y + 5.6, 'Đơn giá', 10, 600, DAM, 'r'); y += 8.6; };
      if (y + 40 > DAY) moi(); dau();
      v.d.forEach(d => {
        const wG = Math.max(30, Math.min(62, rong(sach(d.g), 700, 10.6))), w = 182 - 3 - 3 - wG - 5, h = 2.5 + Math.max(cao([[d.n]], w, 10.6, 1.4, 600) + (d.gc ? cao([[d.gc]], w, 9.4, 1.45) + .3 : 0), cao([[d.g]], wG + .1, 10.6, 1.4, 700)); if (y + h > DAY) { moi(); dau(1); }
        const t0 = y; y += 1.25; doan(L + 3, [[d.n]], w, 10.6, { w: 600, lh: 1.4 }); if (d.gc) { y += .3; doan(L + 3, [[d.gc]], w, 9.4, { c: MO, lh: 1.45 }); }
        let b = t0 + 1.25; ngat([[d.g]], wG + .1, 10.6, 700).forEach(l => { chuV(xG, b + 10.6 * PT * 1.05, l.map(r => r.s).join('').trimEnd(), 10.6, 700, I, 'r'); b += 10.6 * PT * 1.4; });
        y = t0 + h; O.push({ k: 'l', x: L, y, x2: R, y2: y, lw: .2, c: '#D5DFE6' });
      });
      if (v.gc && v.gc.length) { y += 2.4; v.gc.forEach(g => { const h = cao([[g]], 182, 9.8, 1.5); if (y + h > DAY) moi(); doan(L, [[g]], 182, 9.8, { c: MO }); y += .6; }); }
    });
    // chân trang
    TR.forEach((o, i) => { O = o; chuV(L, 289.5, 'Cảm ơn Quý khách đã chọn Thế Giới Di Động và Điện Máy XANH.', 9.6, 400, MO); if (TR.length > 1) chuV(R, 289.5, (q.so ? q.so + ' · ' : '') + 'Trang ' + (i + 1) + '/' + TR.length, 9.6, 400, MO, 'r'); });
    return TR;
  }

  /* ================= Ảnh xem thử / gửi ảnh ================= */
  const tron = (c, o) => { const r = Math.min(o.r, o.w / 2, o.h / 2); c.beginPath(); c.moveTo(o.x + r, o.y); c.arcTo(o.x + o.w, o.y, o.x + o.w, o.y + o.h, r); c.arcTo(o.x + o.w, o.y + o.h, o.x, o.y + o.h, r); c.arcTo(o.x, o.y + o.h, o.x, o.y, r); c.arcTo(o.x, o.y, o.x + o.w, o.y, r); c.closePath(); };
  function hinh(t, px) {
    const k = px / W, cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(H * k); const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';
    t.forEach(o => {
      if (o.k === 't') { c.fillStyle = o.c; c.font = o.w + ' ' + o.z * PT * 10 + 'px BVN'; c.save(); c.translate(o.x, o.y); c.scale(.1, .1); c.fillText(o.s, 0, 0); c.restore(); }
      else if (o.k === 'r') { tron(c, o); if (o.f) { c.fillStyle = o.f; c.fill(); } if (o.s) { c.strokeStyle = o.s; c.lineWidth = o.lw; c.stroke(); } }
      else if (o.k === 'l') { c.strokeStyle = o.c; c.lineWidth = o.lw; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x2, o.y2); c.stroke(); }
      else if (o.k === 'i') c.drawImage(IMG[o.n], o.x, o.y, o.w, o.h);
      else if (o.k === 'q') { const n = o.m.length, a = o.w / n; c.fillStyle = '#000'; o.m.forEach((r, i) => r.forEach((b, j) => { if (b) c.fillRect(o.x + j * a, o.y + i * a, a + .02, a + .02); })); }
    });
    return cv;
  }

  /* ================= PDF chữ thật ================= */
  const nen = async b => window.CompressionStream ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()) : null;
  const n2 = v => String(+v.toFixed(3)), mau = h => [1, 3, 5].map(i => n2(parseInt(h.slice(i, i + 2), 16) / 255)).join(' '), hex4 = n => n.toString(16).toUpperCase().padStart(4, '0');
  const utf16 = s => '<FEFF' + [...Array(s.length)].map((_, i) => hex4(s.charCodeAt(i))).join('') + '>';
  function noi(t) {   // nét vẽ → lệnh PDF (gốc toạ độ góc dưới trái, điểm)
    const U = v => n2(v / PT), Y = v => n2((H - v) / PT), S = [];
    t.forEach(o => {
      if (o.k === 't') { const f = F[o.w]; S.push('BT ' + mau(o.c) + ' rg /F' + o.w + ' ' + n2(o.z) + ' Tf ' + U(o.x) + ' ' + Y(o.y) + ' Td <' + [...o.s].map(c => hex4(f.cm[c.codePointAt(0)] || 0)).join('') + '> Tj ET'); }
      else if (o.k === 'r') {
        const x = o.x, y = o.y, w = o.w, h = o.h, r = o.r, q = r * .4477, p = (a, b) => U(a) + ' ' + Y(b), d = !r ? U(x) + ' ' + Y(y + h) + ' ' + U(w) + ' ' + U(h) + ' re' : p(x + r, y) + ' m ' + p(x + w - r, y) + ' l ' + [p(x + w - q, y), p(x + w, y + q), p(x + w, y + r)].join(' ') + ' c ' + p(x + w, y + h - r) + ' l ' + [p(x + w, y + h - q), p(x + w - q, y + h), p(x + w - r, y + h)].join(' ') + ' c ' + p(x + r, y + h) + ' l ' + [p(x + q, y + h), p(x, y + h - q), p(x, y + h - r)].join(' ') + ' c ' + p(x, y + r) + ' l ' + [p(x, y + q), p(x + q, y), p(x + r, y)].join(' ') + ' c h';
        S.push((o.f ? mau(o.f) + ' rg ' : '') + (o.s ? mau(o.s) + ' RG ' + U(o.lw) + ' w ' : '') + d + (o.f && o.s ? ' B' : o.f ? ' f' : ' S'));
      } else if (o.k === 'l') S.push(mau(o.c) + ' RG ' + U(o.lw) + ' w ' + U(o.x) + ' ' + Y(o.y) + ' m ' + U(o.x2) + ' ' + Y(o.y2) + ' l S');
      else if (o.k === 'i') S.push('q ' + U(o.w) + ' 0 0 ' + U(o.h) + ' ' + U(o.x) + ' ' + Y(o.y + o.h) + ' cm /I' + o.n + ' Do Q');
      else if (o.k === 'q') { const a = o.w / o.m.length, d = []; o.m.forEach((r, i) => { for (let j = 0; j < r.length; j++) if (r[j]) { let e = j; while (r[e + 1]) e++; d.push(U(o.x + j * a) + ' ' + Y(o.y + (i + 1) * a) + ' ' + U((e - j + 1) * a) + ' ' + U(a) + ' re'); j = e; } }); S.push('0 0 0 rg ' + d.join(' ') + ' f'); }
    });
    return S.join('\n');
  }
  async function pdf(T, ten) {
    const en = new TextEncoder(), P = [], off = []; let len = 0, n = 0; const so = () => ++n, them = x => { const b = typeof x === 'string' ? en.encode(x) : x; P.push(b); len += b.length; }, obj = (i, s) => { off[i] = len; them(i + ' 0 obj\n' + s + '\nendobj\n'); };
    const luong = async (i, d, b, giu) => { b = typeof b === 'string' ? en.encode(b) : b; const z = giu ? null : await nen(b), r = z || b; off[i] = len; them(i + ' 0 obj\n<<' + d + (z ? '/Filter/FlateDecode' : '') + '/Length ' + r.length + '>>stream\n'); them(r); them('\nendstream\nendobj\n'); };
    them('%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n'); const goc = so(), cay = so(), tin = so(), fo = [], hi = [];
    for (const w of [400, 600, 700, 800]) {
      const f = F[w], a = so(), b = so(), c = so(), d = so(), e = so(), t = 'BGIAPD+BeVietnamPro' + w, U = Object.keys(f.cm).map(u => [+u, f.cm[u]]), khoi = []; for (let i = 0; i < U.length; i += 100) { const g = U.slice(i, i + 100); khoi.push(g.length + ' beginbfchar\n' + g.map(x => '<' + hex4(x[1]) + '> <' + hex4(x[0]) + '>').join('\n') + '\nendbfchar'); }
      obj(a, '<</Type/Font/Subtype/Type0/BaseFont/' + t + '/Encoding/Identity-H/DescendantFonts[' + b + ' 0 R]/ToUnicode ' + e + ' 0 R>>');
      obj(b, '<</Type/Font/Subtype/CIDFontType2/BaseFont/' + t + '/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ' + c + ' 0 R/CIDToGIDMap/Identity/DW 500/W[0[' + f.adv.join(' ') + ']]>>');
      obj(c, '<</Type/FontDescriptor/FontName/' + t + '/Flags 4/FontBBox[' + f.box.join(' ') + ']/ItalicAngle 0/Ascent ' + f.asc + '/Descent ' + f.desc + '/CapHeight 700/StemV ' + (w / 5) + '/FontFile2 ' + d + ' 0 R>>');
      await luong(d, '/Length1 ' + f.b.length, f.b); await luong(e, '', '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry(Adobe)/Ordering(UCS)/Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n' + khoi.join('\n') + '\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'); fo.push('/F' + w + ' ' + a + ' 0 R');
    }
    for (const k of Object.keys(IMG)) { const c = IMG[k], i = so(), b = atob(c.toDataURL('image/jpeg', .93).split(',')[1]), u = new Uint8Array(b.length); for (let j = 0; j < b.length; j++) u[j] = b.charCodeAt(j); await luong(i, '/Type/XObject/Subtype/Image/Width ' + c.width + '/Height ' + c.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode', u, 1); hi.push('/I' + k + ' ' + i + ' 0 R'); }
    const kids = []; for (const t of T) { const p = so(), s = so(), A = t.filter(o => o.k === 'a').map(o => '<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[' + [o.x, H - o.y - o.h, o.x + o.w, H - o.y].map(v => n2(v / PT)).join(' ') + ']/A<</S/URI/URI(' + o.u.replace(/[^\w:+]/g, '') + ')>>>>'); obj(p, '<</Type/Page/Parent ' + cay + ' 0 R/MediaBox[0 0 595.28 841.89]/Resources<</Font<<' + fo.join('') + '>>/XObject<<' + hi.join('') + '>>>>/Contents ' + s + ' 0 R' + (A.length ? '/Annots[' + A.join('') + ']' : '') + '>>'); await luong(s, '', noi(t)); kids.push(p + ' 0 R'); }
    obj(cay, '<</Type/Pages/Count ' + kids.length + '/Kids[' + kids.join(' ') + ']>>'); obj(goc, '<</Type/Catalog/Pages ' + cay + ' 0 R/Lang(vi-VN)/ViewerPreferences<</DisplayDocTitle true>>>>'); obj(tin, '<</Title ' + utf16(ten) + '>>');
    const x = len; them('xref\n0 ' + (n + 1) + '\n0000000000 65535 f \n' + off.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + (n + 1) + '/Root ' + goc + ' 0 R/Info ' + tin + ' 0 R>>\nstartxref\n' + x + '\n%%EOF'); return new Blob(P, { type: 'application/pdf' });
  }
  window.BGPDF = { nap, trang, hinh, pdf, chu, _t: { qr, vietqr, rong, F, IMG, sach } };
})();
