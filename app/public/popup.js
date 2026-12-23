/* In popup giá (4.39.0, 4.40.0 thêm khổ A4, 4.42.0 chọn máy in): nhập sản phẩm từ ảnh / Excel / gõ dán → popup ĐEN TRẮNG (anh in trên giấy vàng) khổ A4 A5 A6 A7 A8 xếp trên giấy A4 hoặc A5 → PDF 600 dpi.
   Mọi người dùng được. Danh sách chỉ lưu trên máy (localStorage pop5). Máy chủ app/src/popup.js chỉ đọc ảnh, app/src/tramin.js chuyển lệnh in tới Trạm in (máy tính nối máy in mở trang /tram). Lớp CSS bắt đầu bằng pop5- + dùng chung lớp qs- của quyst.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const dot = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.'), num = s => +String(s || '').replace(/\D/g, '') || 0;
  const khoa = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  const phone = () => /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const ST = 'Điện Máy Xanh 07 Lê Văn Hiến', VANG = '#FFE34D';
  const homNay = () => { const d = new Date(Date.now() + 7 * 3600e3).toISOString(); return d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4); };

  /* ================= Vẽ popup (canvas, mm). Chỉ 2 màu: mực đen và màu giấy o.giay (in ra = để trống, giấy vàng lộ lên) ================= */
  const F = { t: '900 100px "Montserrat","Be Vietnam Pro",sans-serif', n: '400 100px "Anton","Be Vietnam Pro",sans-serif', b: '800 100px "Be Vietnam Pro",sans-serif' };
  const FURL = 'https://fonts.googleapis.com/css2?family=Anton&family=Be+Vietnam+Pro:wght@800&family=Montserrat:wght@900&display=swap';
  let fontP = null;
  /** Nạp đủ font rồi mới vẽ: thiếu font thì chữ in ra sai kiểu */
  function napFont() {
    return fontP = fontP || (async () => {
      if (!document.querySelector('link[data-pop5]')) await new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FURL; l.dataset.pop5 = 1; l.onload = ok; l.onerror = () => { l.remove(); no(new Error('font')); }; document.head.appendChild(l); });
      const r = await Promise.all(Object.keys(F).map(k => document.fonts.load(F[k].split(',')[0], 'GIÁ SỐC CUỐI TUẦN Ưu đãi 0123456789đ%')));
      if (r.some(x => !x.length)) throw new Error('font');
    })().catch(() => { fontP = null; throw new Error('Mạng yếu, chưa tải được font chữ. Thử lại nhé.'); });
  }
  const DO = {};
  /** Khung chữ thật (theo cỡ 1): rộng, lề trái, cao trên / dưới chân chữ */
  function doc(c, s, f) {
    const k = f + s; if (DO[k]) return DO[k];
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = F[f]; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const m = c.measureText(s); c.restore();
    return DO[k] = { w: Math.max(.01, (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) / 100), l: m.actualBoundingBoxLeft / 100, a: m.actualBoundingBoxAscent / 100, d: Math.max(0, m.actualBoundingBoxDescent / 100), b: m.width / 100 };
  }
  /** Vẽ chữ tại chân chữ (x,y), cỡ z, kéo giãn kx/ky. Luôn vẽ ở cỡ 100 rồi thu phóng: chữ nhỏ không bị trình duyệt làm tròn */
  function chu(c, s, x, y, z, f, col, kx, ky) { c.save(); c.translate(x, y); c.scale(z / 100 * (kx || 1), z / 100 * (ky || 1)); c.font = F[f]; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); }
  /** Đặt chữ vừa khít ô (x,y,w,h): to hết cỡ, giãn thêm tối đa sx ngang / sy dọc; al: l | c | r */
  function khung(c, s, x, y, w, h, f, col, o) {
    o = o || {}; const m = doc(c, s, f), z = Math.min(w / m.w, h / (m.a + m.d), o.max || 1e9), kx = Math.min(o.sx || 1, w / (m.w * z)), ky = Math.min(o.sy || 1, h / ((m.a + m.d) * z)), W = m.w * z * kx, H = (m.a + m.d) * z * ky;
    chu(c, s, (o.al === 'l' ? x : o.al === 'r' ? x + w - W : x + (w - W) / 2) + m.l * z * kx, y + (h - H) / 2 + m.a * z * ky, z, f, col, kx, ky); return { w: W, h: H, z };
  }
  /** Chia tối đa n dòng ở cỡ lớn nhất ≤ max */
  function dong(c, s, w, max, n, f) {
    const T = String(s).trim().split(/\s+/), W = t => doc(c, t, f).b;
    for (let z = max; ; z *= .97) {
      const L = []; let d = '', ok = true;
      T.forEach(t => { const k = d ? d + ' ' + t : t; if (W(k) * z <= w) d = k; else { if (d) L.push(d); d = t; if (W(t) * z > w) ok = false; } }); L.push(d);
      if ((ok && L.length <= n) || z < max * .3) {
        // 2 dòng: dời chữ xuống cho hai dòng cân nhau, tránh dòng cuối còn 1 chữ
        if (L.length === 2) { const a = L[0].split(' '), b = L[1].split(' '); while (a.length > 1) { const t = a[a.length - 1], nb = [t].concat(b).join(' '); if (W(nb) * z > w || W(nb) > W(a.slice(0, -1).join(' '))) break; a.pop(); b.unshift(t); } L[0] = a.join(' '); L[1] = b.join(' '); }
        return { z, L: L.slice(0, n) };
      }
    }
  }
  const CAO = 1.16;   // khoảng dòng
  function khoi(c, r, x, y, w, f, col, al) { r.L.forEach((l, i) => { const m = doc(c, l, f), b = m.b * r.z; chu(c, l, al === 'l' ? x : x + (w - b) / 2, y + r.z * (.86 + i * CAO), r.z, f, col); }); }
  const khoiH = r => r.z * (1.02 + (r.L.length - 1) * CAO);
  /** Giá to: số + chữ đ nhỏ ở góc trên. do_ = chỉ tính cỡ */
  function gia(c, v, x, y, w, h, col, do_, sx, sy) {
    const s = dot(v), m = doc(c, s, 'n'), q = doc(c, 'đ', 't'), k = .3, B = m.w + .05 + q.w * k, z = Math.min(w / B, h / m.a), kx = Math.min(sx || 1.1, w / (B * z)), ky = Math.min(sy || 1.12, h / (m.a * z)), W = B * z * kx, H = m.a * z * ky;
    if (do_) return { w: W, h: H };
    const x0 = x + (w - W) / 2, y0 = y + (h - H) / 2; chu(c, s, x0 + m.l * z * kx, y0 + H, z, 'n', col, kx, ky);
    const dx = x0 + (m.w + .05) * z * kx, dz = z * k; chu(c, 'đ', dx + q.l * dz * kx, y0 + q.a * dz, dz, 't', col, kx, 1); c.fillStyle = col; c.fillRect(dx, y0 + (q.a + .13) * dz, q.w * dz * kx, dz * .11); return { w: W, h: H };
  }
  /** Giá cũ gạch chéo nhẹ, có viền trống quanh nét gạch: vẫn đọc rõ từng số */
  function giaCu(c, v, x, y, h, ink, giay, do_) {
    const s = dot(v) + 'đ', m = doc(c, s, 'b'), z = h / m.a, W = m.w * z; if (do_) return W;
    chu(c, s, x + m.l * z, y + h, z, 'b', ink); const e = h * .22; c.save(); c.lineCap = 'butt'; [[h * .22, giay], [h * .1, ink]].forEach(([b, m2]) => { c.strokeStyle = m2; c.lineWidth = b; c.beginPath(); c.moveTo(x - e, y + h * .8); c.lineTo(x + W + e, y + h * .2); c.stroke(); }); c.restore(); return W;
  }
  const hop = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
  function vien(c, s, x, y, w, h, ink, giay, f) { hop(c, x, y, w, h, h * .16, ink); khung(c, s, x + h * .22, y + h * .17, w - h * .44, h * .66, f || 'n', giay); }

  const tinh = p => { const cu = +p.cu || 0, moi = +p.moi || 0, tk = cu > moi && moi ? cu - moi : 0; return { cu, moi, tk, pt: tk ? Math.round(tk / cu * 100) : 0 }; };
  /** Góp mỗi tháng: để trống thì chia đều (0% lãi), làm tròn lên nghìn */
  const thang = p => +p.th || (+p.ky && +p.moi > (+p.tr || 0) ? Math.ceil((p.moi - (+p.tr || 0)) / p.ky / 1000) * 1000 : 0);

  /** Vẽ 1 popup vào khung W × H (đơn vị riêng, ngang W = 200, dọc W = 140). t = hệ số chữ nhỏ (khổ càng bé chữ phụ càng phải to) */
  function ve(c, p, o, W, H, t) {
    const I = '#000', G = o.giay, d = H > W, g = tinh(p), D = o.dang, X = d ? 6 : 7, BW = W - 2 * X, ten = String(p.ten || 'Tên sản phẩm').toUpperCase();
    c.fillStyle = I; c.fillRect(0, 0, W, H); const hd = d ? 38 : t > 1.4 ? 27 : t > 1.2 ? 29 : 32, ft = d ? 9.4 * t + 4.6 : 6.4 * t + 3.6, v = 1.9; c.fillStyle = G; c.fillRect(v, hd, W - 2 * v, H - hd - ft);
    // băng tiêu đề
    const td = String(o.td || '').toUpperCase().trim() || ' ';
    if (d) { const r = dong(c, td, BW - 2, 19, 2, 't'); if (r.L.length > 1) { const h = hd / 2 - 3; r.L.forEach((l, i) => khung(c, l, X, 3 + i * h, BW, h - .6, 't', G, { sx: 1.05 })); } else khung(c, td, X, 5, BW, hd - 10, 't', G, { sx: 1.05, sy: 1.25 }); }
    else khung(c, td, X, 3.8, BW, hd - 7.4, 't', G, { sx: 1.08, sy: 1.22 });
    // chân: tên siêu thị + thời gian
    const tg = o.tg ? 'Áp dụng ' + o.tg : 'Ngày in ' + (o.ngay || homNay()), y = H - ft;
    if (d) { khung(c, ST, X, y + 1.8, BW, ft * .44, 'b', G, { max: 6.4 * t }); khung(c, tg, X, y + ft * .54, BW, ft * .34, 'b', G, { max: 5 * t }); }
    else { const w = BW * .59, k = khung(c, ST, X, y + 1.2, w, ft - 3, 'b', G, { al: 'l', max: 6 * t }).z; khung(c, tg, X + w + 4, y + 1.2, BW - w - 4, ft - 3, 'b', G, { al: 'r', max: k * .9 }); }
    // thân: xếp các khối từ trên xuống, khối giá lấy hết chỗ còn lại
    const B = [], them = (h, f) => B.push({ h, f }), lon = (f, tl) => B.push({ co: tl || 1, f });
    const gc = String(p.gc || '').trim() || String(o.gc || '').trim(), N = dong(c, ten, BW, d ? 11.6 : 9.4 + 1.2 * t, d ? 3 : 2, 'b');
    them(khoiH(N), yy => khoi(c, N, X, yy, BW, 'b', I));
    const hang = (h, trai, phai) => them(h, yy => { const w1 = trai ? trai(0, 0, h, 1) : 0, gap = trai && phai ? h * .75 : 0, w2 = phai ? phai(0, 0, h, 1) : 0, k = Math.min(1, BW / (w1 + gap + w2 + h * .5)); let x = X + (BW - (w1 + gap + w2) * k) / 2; const y1 = yy + h * (1 - k) / 2; if (trai) { trai(x, y1, h * k); x += (w1 + gap) * k; } if (phai) phai(x, y1, h * k); });
    const cu = (x, yy, h, do_) => giaCu(c, g.cu, x, yy, h, I, G, do_), pill = s => (x, yy, h, do_) => { const H1 = h * 1.22, w = doc(c, s, 'n').w / (doc(c, s, 'n').a + doc(c, s, 'n').d) * H1 * .66 + H1 * .5; if (!do_) vien(c, s, x, yy - (H1 - h) / 2, w, H1, I, G); return w; };
    const con = (h, nh) => them(h, yy => { const s1 = nh || 'GIÁ CÒN', s2 = dot(g.moi) + 'đ', m1 = doc(c, s1, 'b'), m2 = doc(c, s2, 'n'), z1 = h * .62 / m1.a, z2 = h / m2.a, w = m1.w * z1 + h * .4 + m2.w * z2, k = Math.min(1, BW / w); let x = X + (BW - w * k) / 2; chu(c, s1, x, yy + h, z1 * k, 'b', I); x += (m1.w * z1 + h * .4) * k; chu(c, s2, x, yy + h, z2 * k, 'n', I); });
    if (D === 'pt') { if (d) them(19, yy => khung(c, 'GIẢM', X, yy, BW, 19, 't', I, { sx: 1.05 })); lon((x, yy, w, h, q) => { if (!d) { if (!q) khung(c, 'GIẢM', x, yy, w * .37, h, 't', I); x += w * .4; w *= .6; } const s = g.pt + '%', m = doc(c, s, 'n'), z = Math.min(w / m.w, h / (m.a + m.d)), ky = Math.min(1.1, h / ((m.a + m.d) * z)), kx = Math.min(1.12, w / (m.w * z)); if (q) return { h: (m.a + m.d) * z * ky }; khung(c, s, x, yy, w, h, 'n', I, { sx: kx, sy: ky }); }); con(d ? 13 : 10.5 + t); }
    else if (D === 'tc') {
      // 2 ô: trả trước · góp mỗi tháng (ngang: cạnh nhau, dọc: chồng nhau)
      const o2 = (x, yy, w, h, lb, so) => { const nh = d ? 12 : 10.5; c.strokeStyle = I; c.lineWidth = 1.6; c.strokeRect(x + .8, yy + .8, w - 1.6, h - 1.6); c.fillStyle = I; c.fillRect(x, yy, w, nh); khung(c, lb, x + 3, yy + 1.7, w - 6, nh - 3.6, 'b', G); gia(c, so, x + 4, yy + nh + 2.6, w - 8, h - nh - 5.6, I, 0, 1.12, 1.4); };
      const l1 = 'TRẢ TRƯỚC CHỈ', l2 = 'GÓP ' + (+p.ky || 0) + ' THÁNG, MỖI THÁNG';
      lon((x, yy, w, h, q) => { if (q) return { h: Math.min(h, d ? 84 : 46) }; if (d) { const k = (h - 4) / 2; o2(x, yy, w, k, l1, p.tr); o2(x, yy + k + 4, w, k, l2, thang(p)); } else { const k = w * .4; o2(x, yy, k - 2, h, l1, p.tr); o2(x + k + 2, yy, w - k - 2, h, l2, thang(p)); } });
      con(d ? 13 : 11 + t, 'GIÁ BÁN');
    } else {
      if (g.tk && d) { hang(14, cu); them(21, yy => vien(c, 'GIẢM ' + g.pt + '%', X + BW * .14, yy, BW * .72, 21, I, G)); } else if (g.tk) hang(10.6 + t * 1.2, cu, pill('-' + g.pt + '%')); else them(d ? 15 : 12, yy => khung(c, 'GIÁ CHỈ', X, yy, BW, d ? 15 : 12, 't', I));
      lon((x, yy, w, h, q) => gia(c, g.moi, x, yy, w, h, I, q, 1.12, d ? 1.35 : 1.12));
    }
    if (gc && D !== 'tc') { const r = dong(c, gc.toUpperCase(), BW, d ? 9 : 6 + 1.6 * t, d ? 2 : 1, 'b'); them(khoiH(r), yy => khoi(c, r, X, yy, BW, 'b', I)); }
    const top = hd, cao = H - hd - ft, g0 = d ? 4.6 : 3, codinh = B.reduce((a, b) => a + (b.co ? 0 : b.h), 0), du = cao - codinh - g0 * (B.length + 1);
    B.forEach(b => { if (b.co) b.h = b.f(X, 0, BW, Math.max(8, du), 1).h; });
    let gap = (cao - B.reduce((a, b) => a + b.h, 0)) / (B.length + 1), yy = top + gap; B.forEach(b => { if (b.co) b.f(X, yy, BW, b.h); else b.f(yy); yy += b.h + gap; });
  }

  /* ================= Khổ giấy ================= */
  // w × h khi nằm ngang · t = hệ số chữ nhỏ · d = dáng mặc định khi chọn khổ này
  const KHO = { a4: { w: 297, h: 210, t: 1.15, n: 'A4', d: 'doc' }, a5: { w: 210, h: 148.5, t: 1, n: 'A5', d: 'ngang' }, a6: { w: 148.5, h: 105, t: 1.12, n: 'A6', d: 'ngang' }, a7: { w: 105, h: 74.25, t: 1.35, n: 'A7', d: 'doc' }, a8: { w: 74.25, h: 52.5, t: 1.7, n: 'A8', d: 'doc' } }, GIAY = { a4: [210, 297], a5: [148.5, 210] };
  const LE = 4.4;   // mm trống quanh khung: máy in không in được sát mép giấy
  /** Xếp popup lên tờ giấy: tự chọn tờ đứng / nằm cho khít */
  function xep(o) {
    const K = KHO[o.kho], w = o.dang2 === 'doc' ? K.h : K.w, h = o.dang2 === 'doc' ? K.w : K.h; let r = null;
    [[0, 1], [1, 0]].forEach(([i, j]) => { const P = GIAY[o.giayIn], pw = P[i], ph = P[j], cot = Math.floor(pw / w + .02), hg = Math.floor(ph / h + .02); if (cot * hg && (!r || cot * hg > r.n)) r = { pw, ph, cot, hang: hg, n: cot * hg, w: pw / cot, h: ph / hg, t: K.t }; });
    return r;
  }
  function o1(c, x, y, w, h, p, o, t) { const W = w - 2 * LE, H = h - 2 * LE, U = h > w ? 140 : 200, s = W / U; c.save(); c.translate(x + LE, y + LE); c.scale(s, s); ve(c, p, o, U, H / s, t); c.restore(); }
  /** Vẽ cả tờ vào ngữ cảnh đã đặt tỉ lệ mm; [y0,y1] = chỉ vẽ phần này (dựng PDF từng dải) */
  function veTo(c, L, o, X, y0, y1) {
    c.fillStyle = o.giay; c.fillRect(0, 0, X.pw, X.ph);
    L.forEach((p, i) => { const x = i % X.cot * X.w, y = Math.floor(i / X.cot) * X.h; if (y0 == null || (y < y1 && y + X.h > y0)) o1(c, x, y, X.w, X.h, p, o, X.t); });
    c.save(); c.strokeStyle = '#000'; c.lineWidth = .18; c.setLineDash([1.6, 2.4]); c.beginPath(); for (let i = 1; i < X.cot; i++) { c.moveTo(i * X.w, 0); c.lineTo(i * X.w, X.ph); } for (let i = 1; i < X.hang; i++) { c.moveTo(0, i * X.h); c.lineTo(X.pw, i * X.h); } c.stroke(); c.restore();
  }
  function anhTo(L, o, X, rong) { const k = rong / X.pw, cv = document.createElement('canvas'); cv.width = Math.round(rong); cv.height = Math.round(X.ph * k); const c = cv.getContext('2d'); c.scale(k, k); veTo(c, L, o, X); return cv; }
  function anh1(p, o, X, rong) { const k = rong / X.w, cv = document.createElement('canvas'); cv.width = Math.round(rong); cv.height = Math.round(X.h * k); const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = o.giay; c.fillRect(0, 0, X.w, X.h); o1(c, 0, 0, X.w, X.h, p, o, X.t); return cv; }

  /* ================= PDF: mỗi trang 1 ảnh đen trắng 1 bit, 600 dpi (nét như chữ in, file nhẹ) ================= */
  const nen = async b => window.CompressionStream ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()) : null;
  /** Nhường máy giữa các dải. Không dùng setTimeout: cửa sổ Trạm in thu nhỏ thì Chrome hãm hẹn giờ tới 1 phút/lần */
  const nhuong = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); r(); }; m.port2.postMessage(0); });
  /** Dựng từng dải vì iPhone giới hạn cỡ canvas ~16 triệu điểm */
  async function trangBit(L, o, X, dpi) {
    const k = dpi / 25.4, w = Math.round(X.pw * k), h = Math.round(X.ph * k), rb = Math.ceil(w / 8), out = new Uint8Array(rb * h), bh = Math.floor(8e6 / w), cv = document.createElement('canvas'); cv.width = w; cv.height = Math.min(bh, h); const c = cv.getContext('2d', { willReadFrequently: true });
    for (let y = 0; y < h; y += bh) {
      const n = Math.min(bh, h - y); c.setTransform(k, 0, 0, k, 0, -y); veTo(c, L, o, X, y / k, (y + n) / k);
      const D = c.getImageData(0, 0, w, n).data;
      for (let r = 0, q = 0; r < n; r++) { let at = (y + r) * rb; for (let x = 0; x < w; x += 8, at++) { let b = 0; for (let i = 0; i < 8; i++) { b <<= 1; if (x + i >= w) b |= 1; else { if (D[q] > 127) b |= 1; q += 4; } } out[at] = b; } }
      await nhuong();
    }
    cv.width = cv.height = 0; const z = await nen(out); return { w, h, pw: X.pw, ph: X.ph, z: !!z, d: z || out };
  }
  function pdf(T) {
    const en = new TextEncoder(), P = [], off = []; let len = 0; const add = x => { const b = typeof x === 'string' ? en.encode(x) : x; P.push(b); len += b.length; }, obj = (i, f) => { off[i] = len; add(i + ' 0 obj\n'); f(); add('\nendobj\n'); }, mm = v => (v * 72 / 25.4).toFixed(2);
    add('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    obj(1, () => add('<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>')); obj(2, () => add('<</Type/Pages/Count ' + T.length + '/Kids[' + T.map((_, i) => 3 + i * 3 + ' 0 R').join(' ') + ']>>'));
    T.forEach((t, i) => {
      const n = 3 + i * 3, s = 'q ' + mm(t.pw) + ' 0 0 ' + mm(t.ph) + ' 0 0 cm /I Do Q';
      obj(n, () => add('<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + mm(t.pw) + ' ' + mm(t.ph) + ']/Resources<</XObject<</I ' + (n + 2) + ' 0 R>>>>/Contents ' + (n + 1) + ' 0 R>>'));
      obj(n + 1, () => add('<</Length ' + s.length + '>>stream\n' + s + '\nendstream'));
      obj(n + 2, () => { add('<</Type/XObject/Subtype/Image/Width ' + t.w + '/Height ' + t.h + '/ColorSpace/DeviceGray/BitsPerComponent 1' + (t.z ? '/Filter/FlateDecode' : '') + '/Length ' + t.d.length + '>>stream\n'); add(t.d); add('\nendstream'); });
    });
    const x = len, n = off.length; add('xref\n0 ' + n + '\n0000000000 65535 f \n' + off.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + n + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF'); return new Blob(P, { type: 'application/pdf' });
  }

  /** Danh sách popup đã trải phẳng → file PDF. noi(i, t) = đang dựng tờ i/t. Trạm in (tram.html) dùng chung */
  async function dung(L, o, noi) {
    await napFont(); const X = xep(o), t = Math.ceil(L.length / X.n), T = [], O = Object.assign({}, o, { giay: '#fff' });
    for (let i = 0; i < t; i++) { if (noi) noi(i + 1, t); T.push(await trangBit(L.slice(i * X.n, (i + 1) * X.n), O, X, 600)); } return pdf(T);
  }

  /* ================= Đọc bảng: Excel, dán chữ ================= */
  /** "1.690.000đ", "990k", "5tr490", "5,49 triệu" → số tiền */
  function tien(v) {
    if (typeof v === 'number') return v > 0 ? Math.round(v) : 0; const s = khoa(v).replace(/(vnd|dong|d)$/, '').replace(/\s/g, ''); let m;
    if ((m = /^(\d+)(?:[.,](\d+))?(?:tr|trieu)(\d{0,3})$/.exec(s))) return Math.round((+(m[1] + '.' + (m[2] || m[3] || '0'))) * 1e6);
    if ((m = /^(\d+)(?:[.,](\d+))?k$/.exec(s))) return Math.round(+(m[1] + '.' + (m[2] || 0)) * 1e3);
    if (/^\d{1,3}([.,]\d{3})+([.,]0{1,2})?$/.test(s)) return +s.replace(/[.,]0{1,2}$/, '').replace(/[.,]/g, ''); if (/^\d+([.,]\d{1,2})?$/.test(s)) return Math.round(+s.replace(',', '.')); return 0;
  }
  const xepGia = (p, a, b) => { a = +a || 0; b = +b || 0; if (a && b) { p.cu = Math.max(a, b); p.moi = Math.min(a, b); if (a === b) p.cu = 0; } else { p.cu = 0; p.moi = a || b; } return p; };
  const CU = /chua giam|goc|gia cu|niem yet|truoc|thi truong|gia web|n\.?y/, MOI = /sau giam|gia giam|khuyen mai|\bkm\b|gia con|con lai|giam con|chi con|gia soc|gia ban|gia moi|uu dai|cuoi cung|gia/, GIAM = /(tien|muc|so) giam|giam tien|giam gia|^giam$/, QUA = /qua|ghi chu|tang/, TEN = /^ten|san pham|model|mat hang|ten hang/, KTEN = /^ma\b|nhom|nganh|barcode/;
  /** Bảng (mảng dòng) → sản phẩm. Có dòng tiêu đề thì theo tên cột, không thì đoán: cột chữ dài nhất = tên, 2 cột tiền = giá */
  function tuBang(R) {
    R = R.map(r => Array.from(r, x => x == null ? '' : x)).filter(r => r.some(x => String(x).trim())); let C = null, dau = -1;
    for (let i = 0; i < Math.min(R.length, 15) && !C; i++) {
      const k = R[i].map(x => typeof x === 'number' ? '' : khoa(x)), t = k.findIndex(x => TEN.test(x) && !KTEN.test(x) && !/gia/.test(x)); if (t < 0) continue; const o = { ten: t, cu: -1, moi: -1, giam: -1, gc: -1, to: -1 };
      k.forEach((x, j) => { if (!x || j === t || x.length > 40) return; if (/so to|so popup/.test(x)) { if (o.to < 0) o.to = j; } else if (CU.test(x)) { if (o.cu < 0) o.cu = j; } else if (GIAM.test(x) && !/gia (giam|sau)/.test(x.replace('giam gia', ''))) { if (o.giam < 0) o.giam = j; } else if (QUA.test(x)) { if (o.gc < 0) o.gc = j; } else if (MOI.test(x)) { if (o.moi < 0 || (/^gia$|gia ban/.test(k[o.moi]) && /giam|km|khuyen mai|con|soc/.test(x))) { if (o.moi >= 0 && o.cu < 0) o.cu = o.moi; o.moi = j; } } });
      if (o.cu >= 0 || o.moi >= 0) { C = o; dau = i; }
    }
    const out = [];
    if (C) R.slice(dau + 1).forEach(r => { const ten = String(r[C.ten] || '').replace(/\s+/g, ' ').trim(), a = tien(r[C.cu]), b = tien(r[C.moi]), g = tien(r[C.giam]); if (!ten || !(a || b)) return; const p = xepGia({ ten }, a, b || (a > g && g ? a - g : 0)); if (C.gc >= 0) p.gc = String(r[C.gc] || '').trim(); if (C.to >= 0) p.n = Math.min(99, Math.max(1, Math.round(+r[C.to]) || 1)); out.push(p); });
    else R.forEach(r => { const chuD = r.filter(x => typeof x !== 'number' && !tien(x) && /\p{L}/u.test(String(x))).map(x => String(x).replace(/\s+/g, ' ').trim()).sort((a, b) => b.length - a.length)[0], S = r.map(tien).filter(v => v >= 10000); if (chuD && S.length) out.push(xepGia({ ten: chuD }, S[0], S[1])); });
    return out;
  }
  /** Chữ gõ / dán: dòng có dấu Tab = bảng chép từ Excel; dòng thường = "Tên giá_cũ giá_mới" */
  function tuChu(s) {
    const L = String(s || '').split(/\r?\n/).map(x => x.trimEnd()).filter(x => x.trim()); if (L.some(x => x.includes('\t'))) return tuBang(L.map(x => x.split('\t')));
    const re = /(?<![\p{L}\d.,])(?:\d{1,3}(?:[.,]\d{3})+|\d{5,9}|\d+(?:[.,]\d+)?\s?(?:tr|triệu|trieu)\d{0,3}|\d{2,4}\s?k)\s?(?:đ|vnđ|vnd|đồng|d)?(?![\p{L}\d])/giu;
    return L.map(l => { const T = [...l.matchAll(re)].map(m => ({ s: m[0], v: tien(m[0]) })).filter(x => x.v >= 10000).slice(-2); let ten = l; T.forEach(x => { const i = ten.lastIndexOf(x.s); if (i >= 0) ten = ten.slice(0, i) + ' ' + ten.slice(i + x.s.length); }); for (let t = ''; t !== ten;) { t = ten; ten = ten.replace(/\s+(giá|gia)?\s*(gốc|cũ|km|khuyến mãi|giảm còn|chỉ còn|còn|chỉ)?\s*[:=>\-–→|,;]*\s*$/iu, ''); } ten = ten.replace(/\s*[=>→|;]+\s*/g, ' ').replace(/^\s*(\d{1,2}[.)]|[-•*+])\s+/, '').replace(/\s+/g, ' ').replace(/[\s:,\-–]+$/, '').trim(); return ten ? xepGia({ ten }, T[0] && T[0].v, T[1] && T[1].v) : null; }).filter(Boolean);
  }
  /** Đọc file .xlsx ngay trên máy (ZIP + XML), trả các sheet dạng mảng dòng */
  async function docXlsx(buf) {
    const V = new DataView(buf), U = new Uint8Array(buf), de = new TextDecoder(); let e = buf.byteLength - 22; while (e >= 0 && V.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('File này không phải .xlsx. Mở bằng Excel, chọn Lưu thành .xlsx rồi thử lại.'); const Z = {}; let q = V.getUint32(e + 16, true);
    for (let i = V.getUint16(e + 10, true); i > 0; i--) { const nl = V.getUint16(q + 28, true); Z[de.decode(U.subarray(q + 46, q + 46 + nl))] = { m: V.getUint16(q + 10, true), s: V.getUint32(q + 20, true), o: V.getUint32(q + 42, true) }; q += 46 + nl + V.getUint16(q + 30, true) + V.getUint16(q + 32, true); }
    const xml = async n => { const f = Z[n]; if (!f) return null; const a = f.o + 30 + V.getUint16(f.o + 26, true) + V.getUint16(f.o + 28, true), b = U.subarray(a, a + f.s); let t; if (!f.m) t = de.decode(b); else { if (!window.DecompressionStream) throw new Error('Máy này chưa đọc được file Excel. Anh/chị chép bảng rồi dùng mục Gõ / Dán.'); t = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } return new DOMParser().parseFromString(t, 'application/xml'); };
    const el = (d, n) => d ? [...d.getElementsByTagNameNS('*', n)] : [], chuT = d => el(d, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''), SS = el(await xml('xl/sharedStrings.xml'), 'si').map(chuT), rel = {};
    el(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(r => { rel[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); });
    const S = el(await xml('xl/workbook.xml'), 'sheet').filter(s => !/hidden/i.test(s.getAttribute('state') || '')).map(s => rel[s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')]).filter(n => Z[n]), out = [];
    for (const n of S.length ? S : Object.keys(Z).filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k))) out.push(el(await xml(n), 'row').map(r => { const a = []; el(r, 'c').forEach((c, i) => { const m = /^[A-Z]+/.exec(c.getAttribute('r') || ''), j = m ? [...m[0]].reduce((x, y) => x * 26 + y.charCodeAt(0) - 64, 0) - 1 : i, t = c.getAttribute('t'), v = (el(c, 'v')[0] || {}).textContent; a[j] = t === 's' ? SS[+v] || '' : t === 'inlineStr' ? chuT(c) : v == null || t === 'e' ? '' : t === 'str' || t === 'b' ? v : +v; }); return a; }));
    return out;
  }
  async function docFile(f) {
    if (/\.(csv|txt|tsv)$/i.test(f.name)) { const s = (await f.text()).replace(/^\ufeff/, ''), k = s.includes('\t') ? '\t' : (s.split('\n')[0].match(/;/g) || []).length ? ';' : ','; return tuBang(s.split(/\r?\n/).map(l => { const a = []; l.replace(new RegExp('("(?:[^"]|"")*"|[^' + k + ']*)(' + k + '|$)', 'g'), (m, x, z) => { if (m || a.length) a.push(x.replace(/^"|"$/g, '').replace(/""/g, '"')); return ''; }); return a; })); }
    for (const R of await docXlsx(await f.arrayBuffer())) { const l = tuBang(R); if (l.length) return l; } return [];
  }

  /* ================= Màn hình ================= */
  const TD = ['Giá sốc cuối tuần', 'Giá rẻ quá', 'Giờ vàng giá sốc', 'Xả kho', 'Mega sale', 'Khai trương giảm lớn', 'Thu cũ đổi mới', 'Ưu đãi Tết', 'Trả chậm 0%'];
  const DANG = [['gach', 'Gạch giá'], ['pt', 'Giảm %'], ['tc', 'Trả chậm 0%']];
  const MD = () => ({ o: { td: 'GIÁ SỐC CUỐI TUẦN', dang: 'gach', kho: 'a5', giayIn: 'a4', dang2: 'ngang', gc: '', tg: '', v: 2 }, ds: [] });
  let S = MD(), tr = 0, tab = 'anh', FILE = null;
  const luu = () => { FILE = null; try { localStorage.setItem('pop5', JSON.stringify(S)); } catch (e) {} };
  const nap = () => { try { const x = JSON.parse(localStorage.getItem('pop5')); if (x && x.o && Array.isArray(x.ds)) { S = { o: Object.assign(MD().o, x.o), ds: x.ds }; if (!KHO[S.o.kho]) S.o.kho = 'a5'; if (!GIAY[S.o.giayIn] || S.o.kho === 'a4') S.o.giayIn = 'a4'; if (!DANG.some(y => y[0] === S.o.dang)) S.o.dang = 'gach'; if (x.o.v !== 2) { S.o.v = 2; S.o.dang2 = KHO[S.o.kho].d; } } } catch (e) {} };
  const CSS = '<style data-keep id="pop5css">.pop5-up{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px;border-radius:16px;border:2px dashed var(--a-mut);background:var(--a-bg);color:var(--a-ink)}.pop5-up .w{flex:0 0 46px;height:46px;border-radius:14px;background:#0B1B3F;color:#fff;display:grid;place-items:center}html[data-theme=dark] .pop5-up .w{background:#F5C330;color:#0B1B3F}.pop5-up .w .ic{width:24px;height:24px}.pop5-up b{display:block;font-size:15.5px}.pop5-up small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px;line-height:1.35}.pop5-up:disabled{opacity:.6}' +
    '.pop5-ch{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:8px -14px 0;padding:0 14px}.pop5-ch::-webkit-scrollbar{display:none}.pop5-ch button{flex:none;min-height:44px;padding:0 14px;border-radius:22px;box-shadow:inset 0 0 0 1px var(--a-line);font-weight:700;font-size:13.5px;white-space:nowrap;color:var(--a-ink)}.pop5-ch .on,.pop5-k .on{background:#0B1B3F;color:#fff;box-shadow:none}html[data-theme=dark] .pop5-ch .on,html[data-theme=dark] .pop5-k .on{background:#F5C330;color:#0B1B3F}' +
    '.pop5-k{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.pop5-k button{min-height:58px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--a-line);font-weight:800;font-size:17px;line-height:1.2;color:var(--a-ink)}.pop5-k small{display:block;font-size:12px;font-weight:600;opacity:.8;margin-top:2px}.pop5-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pop5-2 .a3-seg{position:static;margin:0}.pop5-lb{display:block;margin:14px 0 8px;font-size:13px;font-weight:700;color:var(--a-mut)}.pop5-lb:first-child{margin-top:0}' +
    '.pop5-r{padding:12px 14px}.pop5-r+.pop5-r{border-top:1px solid var(--a-line)}.pop5-r .a3-in{min-height:46px;padding:6px 10px;font-weight:700;font-size:16px;min-width:0}.pop5-r .t{display:flex;gap:6px;align-items:center}.pop5-r .t .a3-in{flex:1}.pop5-r .xx{flex:none;width:44px;height:44px;margin-right:-10px;display:grid;place-items:center;color:var(--a-mut)}.pop5-r .xx .ic{width:18px;height:18px}.pop5-r .l{display:block;font-size:12px;font-weight:700;color:var(--a-mut);margin:8px 2px 4px}.pop5-r .d{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pop5-r .d3{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}.pop5-r [data-tien]{text-align:right}' +
    '.pop5-st{display:flex;align-items:center;background:var(--a-bsoft);border-radius:14px}.pop5-st button{width:44px;height:46px;font-weight:800;font-size:20px;color:var(--a-ink)}.pop5-st b{min-width:24px;text-align:center;font-size:16px}.pop5-w{display:flex;align-items:center;gap:8px;margin-top:8px;padding:6px 6px 6px 12px;min-height:40px;border-radius:12px;background:#FEF3C7;color:#78350F;font-size:13px;font-weight:700;line-height:1.35}.pop5-w span{flex:1}.pop5-w button{min-height:40px;padding:0 12px;border-radius:10px;background:#78350F;color:#fff;font-weight:800;font-size:13px}.pop5-w.r{background:var(--a-rsoft);color:var(--a-red)}html[data-theme=dark] .pop5-w:not(.r){background:rgba(245,183,10,.18);color:#FCD34D}' +
    '.pop5-pv{background:#0B1B3F;border-radius:20px;padding:12px;margin-bottom:12px;color:#fff}html[data-theme=dark] .pop5-pv{background:#1B2233}.pop5-pv canvas{display:block;width:100%;height:auto;border-radius:3px;cursor:zoom-in}.pop5-pv .h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px;font-size:13px;font-weight:700;min-height:28px}.pop5-pv .h div{display:flex;gap:6px}.pop5-pv .h button{width:44px;height:44px;margin:-6px 0;border-radius:14px;background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center}.pop5-pv .h button:disabled{opacity:.3}.pop5-pv .h .ic{width:20px;height:20px}.pop5-pv .h button:first-child .ic{transform:rotate(180deg)}.pop5-pv p{margin:10px 2px 0;font-size:12.5px;line-height:1.45;opacity:.85}' +
    '.pop5-m{display:flex;align-items:center;min-height:60px}.pop5-m+.pop5-m{border-top:1px solid var(--a-line)}.pop5-m>button:first-child{flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 4px 8px 14px;text-align:left;color:var(--a-ink)}.pop5-m .w{flex:0 0 40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--a-bsoft);color:var(--a-ink)}.pop5-m .w .ic{width:21px;height:21px}.pop5-m .on .w{background:#0B1B3F;color:#fff}html[data-theme=dark] .pop5-m .on .w{background:#F5C330;color:#0B1B3F}.pop5-m .c{flex:1;min-width:0}.pop5-m b{display:block;font-size:15px;font-weight:800;overflow-wrap:anywhere}.pop5-m small{display:block;font-size:12.5px;line-height:1.35;color:var(--a-mut);margin-top:1px}.pop5-m small.g{color:var(--a-green);font-weight:700}.pop5-m small.r{color:var(--a-red);font-weight:700}.pop5-m .ok{flex:none;width:24px;height:24px;color:var(--a-green);opacity:0}.pop5-m .on .ok{opacity:1}.pop5-m .xx{flex:none;width:48px;height:48px;display:grid;place-items:center;color:var(--a-mut)}.pop5-m .xx .ic{width:20px;height:20px}' +
    '.pop5-s{display:flex;align-items:center;gap:10px;padding:12px 14px;margin:0 0 12px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);color:var(--a-ink);font-size:14px;font-weight:700;line-height:1.4}.pop5-s i{flex:none;width:10px;height:10px;border-radius:50%;background:#F5B70A;animation:pop5n 1.2s infinite}.pop5-s.g i{background:#16A34A;animation:none}.pop5-s.r i{background:#E11D48;animation:none}@keyframes pop5n{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.pop5-s i{animation:none}}.pop5-l{display:flex;align-items:center;gap:10px;padding:10px 14px}.pop5-l+.pop5-l{border-top:1px solid var(--a-line)}.pop5-l div{flex:1;min-width:0}.pop5-l b{display:block;font-size:14px;overflow-wrap:anywhere}.pop5-l small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:1px}.pop5-ol{margin:0;padding:0 0 0 20px;font-size:14.5px;line-height:1.5}.pop5-ol li+li{margin-top:10px}.pop5-ad{display:flex;align-items:center;gap:8px;margin-top:6px;padding:4px 4px 4px 12px;border-radius:12px;background:var(--a-bsoft);font-weight:800;font-size:14px;overflow-wrap:anywhere}.pop5-ad span{flex:1;min-width:0}' +
    '.pop5-ft{display:flex;gap:8px;position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));padding:14px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 24%);z-index:2}.pop5-ft .a3-btn:first-child{flex:1}.pop5-ft .a3-btn+.a3-btn,html[data-theme] .pop5-ft .a3-btn+.a3-btn{flex:0 0 84px;padding:0 6px;background:var(--a-card);color:var(--a-ink);box-shadow:inset 0 0 0 1.5px var(--a-line)}.pop5-ft [hidden]{display:none}</style>';
  const css = () => { if (window.QST) QST.css(); if (!document.getElementById('pop5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const tong = () => S.ds.reduce((a, p) => a + p.n, 0);
  /** Lỗi khiến không in được; '' = được */
  function loi(p, D) {
    const g = tinh(p); if (!String(p.ten || '').trim()) return 'Chưa có tên sản phẩm'; if (!g.moi) return D === 'tc' ? 'Chưa có giá bán' : 'Chưa có giá giảm';
    if (D === 'tc') return !+p.ky ? 'Chưa có số tháng góp' : (+p.tr || 0) >= g.moi ? 'Trả trước phải nhỏ hơn giá bán' : ''; if (g.cu && g.cu <= g.moi) return 'Giá giảm phải nhỏ hơn giá chưa giảm'; if (D === 'pt' && !g.cu) return 'Dạng này cần giá chưa giảm'; return D === 'pt' && !g.pt ? 'Giảm chưa tới 1%, chọn dạng khác' : '';
  }
  const nghi = p => { const g = tinh(p); return g.pt >= 60 ? 'Giảm tới ' + g.pt + '%, so lại giá nhé' : g.moi && g.moi < 10000 ? 'Giá chỉ ' + dot(g.moi) + 'đ, so lại nhé' : ''; };
  const canh = (p, D) => { const e = loi(p, D), w = !e && nghi(p); return p.xem ? '<div class="pop5-w"><span>' + (e || w ? esc(e || w) + '. ' : '') + 'Máy đọc từ ảnh, so lại tên và giá</span><button type="button" data-x="dung">Đúng rồi</button></div>' : e ? (p.moi || p.cu || p.ten ? '<div class="pop5-w r"><span>' + esc(e) + '</span></div>' : '') : w ? '<div class="pop5-w"><span>' + esc(w) + '</span></div>' : ''; };

  /* ================= Máy in: trạm in ở siêu thị (máy tính mở /tram) hoặc chính máy đang cầm ================= */
  const MK = 'pop5m'; let MAY = []; try { MAY = JSON.parse(localStorage.getItem(MK)) || []; } catch (e) {}
  const taiMay = async () => { MAY = (await J('/api/in')).tram; try { localStorage.setItem(MK, JSON.stringify(MAY)); } catch (e) {} return MAY; };
  /** Máy in đang chọn; null = máy đang cầm. Điện thoại chưa chọn gì thì lấy trạm đầu tiên */
  const mayIn = () => MAY.find(m => m.id === S.o.may) || (S.o.may == null && phone() ? MAY.find(m => m.on) || MAY[0] : null) || null;
  const gio = t => { const d = new Date(t + 7 * 3600e3).toISOString(), h = homNay(); return (d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) === h ? '' : d.slice(8, 10) + '/' + d.slice(5, 7) + ' ') + d.slice(11, 16); };
  const ql = () => (window.ME || {}).level >= 2, ttMay = m => m.on ? ['g', m.td ? 'Sẵn sàng, tự in' : 'Sẵn sàng, phải ra máy tính bấm In'] : ['r', 'Máy tính đang tắt hoặc chưa mở Trạm in'];
  const LST = ['Chờ máy in nhận', 'Đang in', 'Đã đưa ra máy in', 'Lỗi', 'Quá hạn, chưa in'];
  /** 1 máy in: lệnh gần đây, in lại; cấp 2: in thử, đổi tên, gỡ */
  async function xemMay(id, xong) {
    const s = A().sheet({ title: 'Máy in', html: '<div class="sk" style="height:120px"></div>' }); let D, hen = 0;
    const lai = () => { if (!s.el.isConnected) return; if (document.activeElement && document.activeElement.id === 'pmT') hen = setTimeout(lai, 3000); else ve(); };   // đang gõ tên thì khoan vẽ lại
    const ve = async () => {
      try { D = await J('/api/in/may?id=' + id); } catch (e) { s.body.innerHTML = '<p class="a3-empty">' + esc(e.message) + '</p>'; return; } const m = D.may, t = ttMay(m); s.title(m.ten); clearTimeout(hen); if (D.lenh.some(l => l.st < 2)) hen = setTimeout(lai, 3000);
      
      s.body.innerHTML = '<div class="pop5-s ' + t[0] + '"><i></i><span>' + t[1] + (m.on ? '' : '. Lần cuối lúc ' + gio(m.seen)) + '</span></div>' + (ql() ? '<button type="button" class="a3-btn" data-x="thu"' + (m.on ? '' : ' disabled') + '>' + ic('print') + 'In thử 1 tờ A4</button>' : '') +
        '<div class="qs-h"><h3>Lệnh in gần đây</h3></div><div class="qs-c">' + (D.lenh.length ? D.lenh.map(l => '<div class="pop5-l"><div><b>' + esc(l.ten) + '</b><small>' + gio(l.at) + ' · ' + esc(l.by) + ' · ' + l.n + ' popup, ' + l.t + ' tờ · ' + (l.st === 3 && l.err ? 'Lỗi: ' + esc(l.err) : LST[l.st]) + '</small></div><button type="button" class="a3-btn sec sm" data-lai="' + l.id + '">In lại</button></div>').join('') : '<div class="a3-empty">Chưa có lệnh in nào.</div>') + '</div>' +
        (ql() ? '<div class="a3c"><label class="pop5-lb" for="pmT">Tên máy in</label><input class="a3-in" id="pmT" maxlength="40" value="' + esc(m.ten) + '"><button type="button" class="a3-btn sec" data-x="ten" style="margin-top:8px">Lưu tên</button></div><button type="button" class="a3-btn sec" data-x="go" style="color:var(--a-red);margin-bottom:16px">Gỡ máy in này</button>' : '');
    };
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const x = b.dataset.x; b.disabled = true;
      try {
        if (b.dataset.lai) { if (await window.ask({ t: 'In lại lệnh này?', d: 'Nhớ xem giá còn đúng không và đã có giấy vàng trong máy in chưa.', ok: 'In lại' })) { await J('/api/in/lai', { id: +b.dataset.lai }); toast('Đã gửi in lại'); await ve(); } }
        if (x === 'thu') { await J('/api/in/gui', { tram: id, o: { td: 'IN THỬ MÁY IN', dang: 'gach', kho: 'a6', giayIn: 'a4', dang2: 'ngang', gc: 'Đo giữa 2 nét đứt: 14,8 × 10,5 cm' }, ds: [{ ten: 'Tủ lạnh mẫu 208 lít', cu: 7290000, moi: 5490000, n: 4 }] }); toast('Đã gửi tờ in thử'); await ve(); }
        if (x === 'ten') { await J('/api/in/ten', { id, ten: s.body.querySelector('#pmT').value }); toast('Đã lưu'); xong(); await ve(); }
        if (x === 'go' && await window.ask({ t: 'Gỡ máy in này?', d: 'Mọi người không gửi in tới máy này được nữa. Muốn dùng lại thì kết nối từ đầu.', ok: 'Gỡ' })) { await J('/api/in/go', { id }); s.close(); return xong(); }
      } catch (er) { toast(er.message, 'err'); } b.disabled = false;
    });
    ve();
  }
  /** Kết nối máy in mới (cấp 2): máy tính mở /tram hiện mã 6 số, nhập mã ở đây */
  function ketNoi(xong) {
    const u = location.host + '/tram', s = A().sheet({ title: 'Kết nối máy in', html: '<div class="a3c"><ol class="pop5-ol"><li>Ra máy tính đang nối máy in, mở Chrome, vào địa chỉ:<div class="pop5-ad"><span>' + esc(u) + '</span><button type="button" class="a3-btn sm" data-x="chep">Chép</button></div></li><li>Bấm <b>Tải file cài</b> rồi mở file vừa tải. Cửa sổ Trạm in hiện ra cùng <b>mã 6 số</b>.</li><li>Nhập mã đó vào đây.</li></ol></div><div class="a3c"><label class="pop5-lb" for="pkM">Mã 6 số</label><input class="a3-in" id="pkM" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000 000" style="font-weight:800;font-size:24px;letter-spacing:.12em;text-align:center"><label class="pop5-lb" for="pkT">Tên máy in</label><input class="a3-in" id="pkT" maxlength="40" value="Máy in ' + (MAY.length ? MAY.length + 1 : 'siêu thị') + '"></div><button type="button" class="a3-btn" data-x="ghep">Kết nối</button><p class="qs-sm" style="margin-top:12px">Máy tính cần bật và để mở cửa sổ Trạm in (thu nhỏ được). Máy in phải là máy in mặc định của Windows, khổ giấy A4.</p>' });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.x === 'chep') { try { await navigator.clipboard.writeText('https://' + u); toast('Đã chép địa chỉ'); } catch (er) { toast('Chưa chép được, gõ tay địa chỉ nhé', 'err'); } return; }
      b.disabled = true; try { const m = await J('/api/in/ghep', { ma: s.body.querySelector('#pkM').value, ten: s.body.querySelector('#pkT').value }); toast('Đã kết nối ' + m.ten); S.o.may = m.id; s.close(); await xong(); setTimeout(() => xemMay(m.id, xong), 250); } catch (er) { toast(er.message, 'err'); b.disabled = false; }
    });
  }

  function dongHtml(p, i) {
    const D = S.o.dang, I = (k, lb, v, ph) => '<label><span class="l">' + lb + '</span><input class="a3-in" data-tien data-k="' + k + '" inputmode="numeric" autocomplete="off" placeholder="' + (ph || '0') + '" value="' + (v || v === 0 ? dot(v) : '') + '"></label>';
    const to = '<div><span class="l">Số tờ</span><div class="pop5-st"><button type="button" data-x="tru" aria-label="Bớt 1 tờ">−</button><b>' + p.n + '</b><button type="button" data-x="cong" aria-label="Thêm 1 tờ">+</button></div></div>';
    const giaH = '<div class="d">' + I('cu', 'Giá chưa giảm', p.cu) + I('moi', D === 'tc' ? 'Giá bán' : 'Giá giảm', p.moi) + '</div>', gc = '<label><span class="l">Quà / ghi chú riêng</span><input class="a3-in" data-k="gc" maxlength="80" placeholder="Để trống thì theo ghi chú chung" value="' + esc(p.gc) + '" style="font-weight:600"></label>';
    return '<div class="pop5-r" data-i="' + i + '"><div class="t"><input class="a3-in" data-k="ten" maxlength="120" placeholder="Tên sản phẩm" aria-label="Tên sản phẩm" value="' + esc(p.ten) + '"><button type="button" class="xx" data-x="xoa" aria-label="Xoá dòng">' + ic('x') + '</button></div>' +
      (D === 'tc' ? '<div class="d">' + I('moi', 'Giá bán', p.moi) + I('tr', 'Trả trước', p.tr) + '</div><div class="d"><label><span class="l">Số tháng</span><input class="a3-in" data-k="ky" inputmode="numeric" maxlength="2" placeholder="VD: 6" value="' + (p.ky || '') + '" style="text-align:right"></label>' + I('th', 'Mỗi tháng (trống = tự chia)', p.th, dot(thang(Object.assign({}, p, { th: 0 })))) + '</div>' : giaH) +
      '<div class="d3">' + (D === 'tc' ? '<span></span>' : gc) + to + '</div><div data-canh>' + canh(p, D) + '</div></div>';
  }
  async function open() {
    nap(); css(); tr = 0; tab = 'anh';
    const s = A().sheet({ title: 'In popup giá', html: '' }), q = x => s.body.querySelector(x); let hen = 0;
    const L0 = () => S.ds.filter(p => p.n > 0 && !loi(p, S.o.dang)).flatMap(p => Array(p.n).fill(p));
    const cho = () => tab === 'chu' ? '<textarea class="a3-ta" id="ppT" placeholder="Mỗi dòng 1 sản phẩm, VD:\nNồi cơm Toshiba 1.8L 1.890.000 1.290.000\nHoặc chép bảng từ Excel rồi dán vào đây"></textarea><button type="button" class="a3-btn" data-x="chu" style="margin-top:8px">Đưa vào danh sách</button>'
      : '<button type="button" class="pop5-up" data-x="' + tab + '"><span class="w">' + ic(tab === 'anh' ? 'cam' : 'clip') + '</span><span>' + (tab === 'anh' ? '<b>Chụp / chọn ảnh bảng giá</b><small>Máy đọc tên, giá chưa giảm, giá giảm. Chọn được nhiều ảnh</small>' : '<b>Chọn file Excel (.xlsx, .csv)</b><small>Có cột tên và cột giá là được, máy tự nhận cột</small>') + '</span></button>';
    const seg = (n, v, L) => '<div class="a3-seg">' + L.map(x => '<button type="button" data-o="' + n + '" data-v="' + x[0] + '" class="' + (v === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>', chip = (n, v, L) => '<div class="pop5-ch" data-g="' + n + '">' + L.map(x => '<button type="button" data-o="' + n + '" data-v="' + esc(x[0]) + '" class="' + (v === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>').join('') + '</div>';
    const nhap = () => { q('#ppN').innerHTML = '<div class="a3-seg" style="position:static">' + [['anh', 'Từ hình ảnh'], ['xls', 'Từ Excel'], ['chu', 'Gõ / Dán']].map(x => '<button type="button" data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' + cho(); };
    const kho = () => { q('#ppK').innerHTML = '<span class="pop5-lb">Khổ popup · số popup trên 1 tờ giấy</span><div class="pop5-k">' + Object.keys(KHO).map(k => '<button type="button" data-o="kho" data-v="' + k + '" class="' + (S.o.kho === k ? 'on' : '') + '">' + KHO[k].n + '<small>' + xep(Object.assign({}, S.o, { kho: k, dang2: KHO[k].d }, k === 'a4' ? { giayIn: 'a4' } : {})).n + '/tờ</small></button>').join('') + '</div><div class="pop5-2" style="margin-top:14px"><div><span class="pop5-lb">Giấy bỏ vào máy in</span>' + seg('giayIn', S.o.giayIn, [['a4', 'A4'], ['a5', 'A5']]) + '</div><div><span class="pop5-lb">Dáng popup</span>' + seg('dang2', S.o.dang2, [['ngang', 'Ngang'], ['doc', 'Đứng']]) + '</div></div>'; };
    const ds = () => { q('#ppL').innerHTML = S.ds.length ? S.ds.map(dongHtml).join('') : '<div class="a3-empty">Chưa có sản phẩm. Chụp ảnh bảng giá, chọn file Excel hoặc bấm Thêm dòng.</div>'; q('#ppX').hidden = !S.ds.length; dem(); };
    const dem = () => { const n = L0().length, X = xep(S.o), t = Math.ceil(n / X.n); q('#ppD').textContent = S.ds.length ? S.ds.length + ' sản phẩm · ' + n + ' popup' : ''; const b = q('[data-x=chinh]'), m = mayIn(), k = n ? ' · ' + n + ' popup · ' + t + ' tờ ' + S.o.giayIn.toUpperCase() : ''; if (b.dataset.ban) return; b.innerHTML = ic('print') + '<span>' + (m ? 'In' : phone() ? (FILE ? 'Gửi / In file PDF' : 'In / gửi PDF') : 'In ngay') + (!m && phone() && FILE ? '' : k) + '</span>'; b.disabled = !n; const p2 = q('[data-x=tep]'); p2.hidden = !m && phone(); p2.disabled = !n; };
    const xem = async () => {
      clearTimeout(hen); const X = xep(S.o), L = L0(), t = Math.max(1, Math.ceil(L.length / X.n)); tr = Math.min(tr, t - 1); const mau = !L.length, tg = mau ? [{ ten: 'Tên sản phẩm', cu: 1690000, moi: 930000, tr: 0, ky: 6, n: 1 }] : L.slice(tr * X.n, (tr + 1) * X.n), du = mau ? 0 : t * X.n - L.length;
      try { await napFont(); } catch (e) { q('#ppV').innerHTML = '<p>' + esc(e.message) + '</p>'; return; } if (!q('#ppV')) return;
      const cv = anhTo(tg, Object.assign({}, S.o, { giay: VANG }), X, Math.min(1500, Math.max(900, (q('#ppV').clientWidth || 380) * 2.6))); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Bản in thử');
      q('#ppV').innerHTML = '<div class="h"><span>' + (mau ? 'Hình mẫu' : 'Tờ ' + (tr + 1) + ' / ' + t) + ' · ' + X.n + ' popup ' + KHO[S.o.kho].n + ' trên giấy ' + S.o.giayIn.toUpperCase() + '</span>' + (t > 1 ? '<div><button type="button" data-tr="-1" aria-label="Tờ trước"' + (tr ? '' : ' disabled') + '>' + ic('chev') + '</button><button type="button" data-tr="1" aria-label="Tờ sau"' + (tr < t - 1 ? '' : ' disabled') + '>' + ic('chev') + '</button></div>' : '') + '</div>'; q('#ppV').appendChild(cv);
      q('#ppV').insertAdjacentHTML('beforeend', '<p>Chạm vào popup để xem to.' + (du ? ' Tờ cuối còn trống ' + du + ' ô, tăng số tờ để đỡ phí giấy.' : '') + '</p>');
      cv.onclick = e => { const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * X.cot) + Math.floor((e.clientY - r.top) / r.height * X.hang) * X.cot; if (!tg[i]) return; const z = A().sheet({ title: 'Popup ' + KHO[S.o.kho].n, full: false, html: '<div style="padding-bottom:12px"></div>' }), v = anh1(tg[i], Object.assign({}, S.o, { giay: VANG }), X, 1400); v.style.cssText = 'display:block;max-width:100%;max-height:66vh;margin:0 auto;border-radius:4px'; z.body.firstChild.appendChild(v); };
    };
    const doi = () => { luu(); dem(); clearTimeout(hen); hen = setTimeout(xem, 250); };
    const them = (l, x) => { l.forEach(p => S.ds.push(Object.assign({ ten: '', cu: 0, moi: 0, gc: '', tr: 0, th: 0, ky: 6, n: 1 }, p, x ? { xem: 1 } : {}))); luu(); ds(); xem(); };
    s.body.innerHTML = '<div class="qs-h" style="margin-top:4px"><h3>1 · Nhập sản phẩm</h3></div><div class="a3c" id="ppN"></div><div class="qs-h"><h3>2 · Thiết lập</h3></div><div class="a3c"><label class="pop5-lb" for="ppTd">Tiêu đề</label><input class="a3-in" id="ppTd" maxlength="40" style="font-weight:800;text-transform:uppercase" value="' + esc(S.o.td) + '">' + chip('td', S.o.td, TD.map(x => [x.toUpperCase(), x])) + '<span class="pop5-lb">Dạng popup</span>' + chip('dang', S.o.dang, DANG) + '<div id="ppK" style="margin-top:14px"></div>' +
      '<label class="pop5-lb" for="ppGc">Ghi chú chung (trống thì không in)</label><input class="a3-in" id="ppGc" maxlength="80" placeholder="VD: Trả chậm 0% · Số lượng có hạn" value="' + esc(S.o.gc) + '"><label class="pop5-lb" for="ppTg">Thời gian áp dụng (trống thì in ngày in)</label><input class="a3-in" id="ppTg" maxlength="40" placeholder="VD: 24/12 – 27/12/2026" value="' + esc(S.o.tg) + '"></div>' +
      '<div class="qs-h"><h3>3 · Danh sách</h3><span class="a3-mu" id="ppD"></span></div><div class="qs-c" id="ppL"></div><div class="qs-2"><button type="button" class="a3-btn sec" data-x="them">' + ic('plus') + 'Thêm dòng</button><button type="button" class="a3-btn sec" data-x="het" id="ppX" style="color:var(--a-red)">Xoá hết</button></div>' +
      '<div class="qs-h"><h3>4 · Bản in thử</h3></div><div class="pop5-pv" id="ppV"><div class="sk" style="height:220px"></div></div>' + '<div class="qs-h"><h3>5 · Máy in</h3></div><div class="qs-c" id="ppM"></div><div id="ppS"></div><p class="qs-sm" id="ppH"></p><div class="pop5-ft"><button type="button" class="a3-btn" data-x="chinh"></button><button type="button" class="a3-btn" data-x="tep"><span>PDF</span></button></div>';
    const may = () => {
      if (!q('#ppM')) return; const c = mayIn(), hang = (id, on, ten, cl, sub, nut) => '<div class="pop5-m"><button type="button" data-may="' + id + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"><span class="w">' + ic('print') + '</span><span class="c"><b>' + esc(ten) + '</b><small class="' + cl + '">' + esc(sub) + '</small></span>' + '<span class="ok">' + ic('check') + '</span></button>' + (nut ? '<button type="button" class="xx" data-mx="' + id + '" aria-label="Lệnh in của ' + esc(ten) + '">' + ic('chev') + '</button>' : '') + '</div>';
      q('#ppM').innerHTML = MAY.map(m => hang(m.id, c === m, m.ten, ...ttMay(m), 1)).join('') + (phone() ? hang(0, !c, 'In từ điện thoại này', '', 'Máy in Wi‑Fi có AirPrint, hoặc gửi file PDF') : hang(0, !c, 'Máy in của máy tính này', '', 'Mở hộp thoại in của trình duyệt')) + (ql() ? '<div class="pop5-m"><button type="button" data-x="noi"><span class="w">' + ic('plus') + '</span><span class="c"><b>Kết nối máy in ở siêu thị</b><small>Mọi người bấm In trên điện thoại là máy in tự ra giấy</small></span></button></div>' : '');
      q('#ppH').textContent = (c ? 'Bỏ giấy vàng A4 vào máy in trước khi bấm In.' : phone() ? 'Bấm In, kéo xuống chọn In rồi chọn máy in cùng Wi‑Fi.' : 'Bỏ giấy vàng vào máy in, chọn đúng khổ giấy, tỉ lệ 100%.') + ' Tờ có nhiều popup thì cắt theo nét đứt.'; dem();
    };
    const lamMoi = async () => { try { await taiMay(); } catch (e) {} may(); };
    nhap(); kho(); ds(); may(); xem(); lamMoi(); const nhip = setInterval(() => { if (!s.el.isConnected) return clearInterval(nhip); if (!document.hidden) lamMoi(); }, 20000);

    s.body.addEventListener('input', e => {
      const t = e.target, r = t.closest('[data-i]'); if (t.id === 'ppTd') { S.o.td = t.value.toUpperCase(); q('[data-g=td]').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S.o.td)); return doi(); } if (t.id === 'ppGc') { S.o.gc = t.value; return doi(); } if (t.id === 'ppTg') { S.o.tg = t.value; return doi(); }
      if (!r || !t.dataset.k) return; const p = S.ds[+r.dataset.i], k = t.dataset.k; p[k] = /^(ten|gc)$/.test(k) ? t.value : num(t.value); if (/^(cu|moi|tr|ky)$/.test(k)) { const th = r.querySelector('[data-k=th]'); if (th) th.placeholder = dot(thang(Object.assign({}, p, { th: 0 }))); } r.querySelector('[data-canh]').innerHTML = canh(p, S.o.dang); doi();
    });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const r = b.closest('[data-i]'), i = r ? +r.dataset.i : -1, p = S.ds[i], x = b.dataset.x;
      if (b.dataset.tab) { tab = b.dataset.tab; return nhap(); } if (b.dataset.tr) { tr += +b.dataset.tr; return xem(); }
      if (b.dataset.o) { const k = b.dataset.o, v = b.dataset.v; S.o[k] = v; if (k === 'td') q('#ppTd').value = v; if (k === 'dang') { const m = TD.map(y => y.toUpperCase()); if (v === 'tc' && m.includes(S.o.td)) S.o.td = 'TRẢ CHẬM 0%'; else if (v !== 'tc' && S.o.td === 'TRẢ CHẬM 0%') S.o.td = m[0]; q('#ppTd').value = S.o.td; ds(); } ['td', 'dang'].forEach(g => q('[data-g=' + g + ']').querySelectorAll('button').forEach(y => y.classList.toggle('on', y.dataset.v === S.o[g]))); if (k === 'kho') { S.o.dang2 = KHO[v].d; if (v === 'a4') S.o.giayIn = 'a4'; } if (k === 'giayIn' && v === 'a5' && S.o.kho === 'a4') { S.o.kho = 'a5'; S.o.dang2 = KHO.a5.d; toast('Giấy A5 không in được popup A4, đã chuyển sang popup A5'); } if (/kho|giayIn|dang2/.test(k)) { tr = 0; kho(); } luu(); dem(); return xem(); }
      if (x === 'cong' || x === 'tru') { p.n = Math.max(1, Math.min(99, p.n + (x === 'cong' ? 1 : -1))); r.querySelector('.pop5-st b').textContent = p.n; return doi(); } if (x === 'dung') { delete p.xem; r.querySelector('[data-canh]').innerHTML = canh(p, S.o.dang); return luu(); } if (x === 'xoa') { S.ds.splice(i, 1); luu(); ds(); return xem(); }
      if (x === 'them') { them([{}]); const l = q('#ppL').querySelectorAll('[data-k=ten]'); if (l.length) l[l.length - 1].focus(); return; } if (x === 'het') { if (await window.ask({ t: 'Xoá hết danh sách?', d: S.ds.length + ' sản phẩm đang có sẽ bị xoá khỏi máy này.', ok: 'Xoá hết' })) { S.ds = []; luu(); ds(); xem(); } return; }
      if (x === 'chu') { const l = tuChu(q('#ppT').value), g = l.filter(y => y.moi).length; if (!l.length) return toast('Chưa có dòng nào', 'err'); q('#ppT').value = ''; them(l); return toast('Đã thêm ' + l.length + ' sản phẩm' + (g < l.length ? ', ' + (l.length - g) + ' dòng chưa thấy giá' : '')); }
      if (x === 'anh' || x === 'xls') return chon(x, b); if (x === 'chinh') return xuat(mayIn() ? 'tram' : phone() ? 'pdf' : 'in', b); if (x === 'tep') return xuat('pdf', b); if (x === 'noi') return ketNoi(lamMoi); if (b.dataset.mx) return xemMay(+b.dataset.mx, lamMoi); if (b.dataset.may) { S.o.may = +b.dataset.may; try { localStorage.setItem('pop5', JSON.stringify(S)); } catch (er) {} return may(); }
    });
    function chon(k, b) {
      const f = document.createElement('input'); f.type = 'file'; f.hidden = true; f.accept = k === 'anh' ? 'image/*' : '.xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv'; f.multiple = k === 'anh'; document.body.appendChild(f);   // iPhone: ô chọn phải nằm trong trang
      f.onchange = async () => {
        const F0 = [...f.files]; f.remove(); if (!F0.length) return; const sm = b.querySelector('small'), cu = sm.textContent; b.disabled = true; let n = 0, er = '';
        try {
          if (k === 'xls') { sm.textContent = 'Đang đọc ' + F0[0].name; const l = await docFile(F0[0]); if (!l.length) throw new Error('Không thấy dòng nào có tên và giá trong file này.'); n = l.length; them(l); }
          else { if (F0.length > 8) toast('Mỗi lần đọc tối đa 8 ảnh'); const l = F0.slice(0, 8); for (let i = 0; i < l.length; i++) { sm.textContent = 'Đang đọc ảnh ' + (i + 1) + '/' + l.length + ', chờ chút'; try { const o = await J('/api/popup/doc', { img: await window.compress(l[i], 2000, .85) }); if (o.sp.length) { n += o.sp.length; them(o.sp, true); } } catch (x) { er = x.message; } } if (!n) throw new Error(er || 'Không thấy sản phẩm có giá trong ảnh. Chụp gần và rõ hơn nhé.'); if (er) toast('Có ảnh chưa đọc được: ' + er, 'err'); }
          toast('Đã thêm ' + n + ' sản phẩm' + (k === 'anh' ? ', nhớ so lại giá' : ''));
        } catch (x) { toast(x.message, 'err'); } finally { b.disabled = false; sm.textContent = cu; }
      };
      f.click();
    }
    async function guiFile(f) {
      if (phone() && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e && e.name === 'NotAllowedError') toast('File đã xong, bấm lại nút vừa rồi để gửi'); else if (!e || e.name !== 'AbortError') throw e; } return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Đã tải file PDF');
    }
    function inFile(f) {
      const u = URL.createObjectURL(f), mo = () => { if (!window.open(u)) toast('Trình duyệt chặn cửa sổ mới, dùng nút Tải PDF nhé', 'err'); }; if (!window.chrome) return mo();
      const old = document.getElementById('pop5in'); if (old) old.remove(); const g = document.createElement('iframe'); g.id = 'pop5in'; g.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; let xong = 0; setTimeout(() => { if (!xong) mo(); }, 5000);   // trình duyệt tắt xem PDF thì khung không bao giờ tải xong
      g.onload = () => setTimeout(() => { xong = 1; try { g.contentWindow.focus(); g.contentWindow.print(); } catch (e) { mo(); } }, 300); g.src = u; document.body.appendChild(g);
    }
    async function xuat(x, b) {
      if (b.dataset.ban) return; const D = S.o.dang, xau = S.ds.map((p, i) => [i, loi(p, D)]).filter(y => y[1]), chua = S.ds.filter(p => p.xem && !loi(p, D)).length;
      if (!FILE || x === 'tram') {
        if (chua) { if (!await window.ask({ t: 'Đã so lại giá chưa?', d: chua + ' sản phẩm máy đọc từ ảnh chưa được xác nhận. So lại với bảng giá gốc kẻo dán nhầm giá.', ok: 'Đã so đúng' })) return; S.ds.forEach(p => { if (!loi(p, D)) delete p.xem; }); luu(); ds(); }
        if (xau.length && !await window.ask({ t: xau.length + ' dòng chưa in được', d: xau.slice(0, 4).map(y => 'Dòng ' + (y[0] + 1) + ': ' + y[1]).join('. ') + '. Bỏ qua các dòng này và in phần còn lại?', ok: 'In phần còn lại' })) return;
      }
      const m = mayIn(), L = L0(), X = xep(S.o), t = Math.ceil(L.length / X.n); if (!L.length) return; if (t > 40) return toast('Mỗi lần tối đa 40 tờ, bớt số tờ nhé', 'err');
      b.dataset.ban = 1; b.disabled = true; const sp = b.querySelector('span'), noi = m => { if (sp) sp.textContent = m; };
      try {
        if (x === 'tram') { noi('Đang gửi lệnh in'); const r = await J('/api/in/gui', { tram: m.id, o: S.o, ds: S.ds.filter(p => p.n > 0 && !loi(p, D)) }); return theoDoi(r.id, m, L.length + ' popup, ' + t + ' tờ'); }
        if (!FILE) { const luc = JSON.stringify(S), f = new File([await dung(L, S.o, (i, k) => noi(b.dataset.x === 'tep' ? i + '/' + k : 'Đang dựng tờ ' + i + '/' + k))], 'Popup ' + KHO[S.o.kho].n + ' ' + homNay().slice(0, 5).replace('/', '-') + ' (' + L.length + ').pdf', { type: 'application/pdf' }); if (luc !== JSON.stringify(S)) return toast('Danh sách vừa đổi, bấm lại để dựng file mới'); FILE = f; }
        if (x === 'in') inFile(FILE); else await guiFile(FILE);
      } catch (e) { toast(e.message || 'Chưa dựng được file PDF', 'err'); } finally { delete b.dataset.ban; b.disabled = false; if (b.dataset.x === 'tep') noi('PDF'); if (x === 'tram') lamMoi(); dem(); }
    }
    let td = 0;
    /** Theo dõi lệnh in tới khi máy in nhận xong */
    async function theoDoi(id, m, k) {
      const n = ++td, t0 = Date.now(), hien = (cl, x) => { const h = q('#ppS'); if (h) h.innerHTML = '<div class="pop5-s ' + cl + '" role="status"><i></i><span>' + esc(x) + '</span></div>'; }; hien('', k + ': đang gửi tới ' + m.ten); q('#ppS').scrollIntoView({ block: 'center', behavior: 'smooth' });
      while (n === td && s.el.isConnected && Date.now() - t0 < 12 * 60e3) {
        await new Promise(r => setTimeout(r, 2000)); let l; try { l = await J('/api/in/lenh?id=' + id); } catch (e) { continue; } if (n !== td) return;
        if (l.st === 2) return hien('g', k + ': đã đưa ra ' + m.ten + ' lúc ' + gio(l.up)); if (l.st === 3) return hien('r', k + ': máy tính báo lỗi. ' + l.err); if (l.st === 4) return hien('r', k + ': quá 10 phút máy tính không nhận, lệnh đã huỷ');
        hien('', k + ': ' + (l.st === 1 ? (m.td ? 'máy tính đã nhận, đang in' : 'ra máy tính bấm In trong hộp thoại đang mở') : Date.now() - t0 > 25000 ? 'máy tính chưa nhận, xem Trạm in có đang mở không' : 'đang gửi tới ' + m.ten));
      }
    }
  }
  window.POP5 = { open, _t: { tien, tuBang, tuChu, docFile, xep, anhTo, anh1, trangBit, pdf, dung, napFont, VANG } };
})();
