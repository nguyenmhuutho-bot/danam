/* In popup giá (4.39.0, 4.40.0 thêm khổ A4, 4.44.0 popup EVENT số 3D, 4.99.2 bỏ Trạm in, điện thoại mở thẳng bảng in): nhập sản phẩm từ ảnh / Excel / gõ dán → popup ĐEN TRẮNG (anh in trên giấy vàng) khổ A4 A5 A6 A7 A8 xếp trên giấy A4 hoặc A5 → PDF 600 dpi.
   Mọi người dùng được. Danh sách KHÔNG ghi vào máy: đóng màn mở lại vẫn còn, tắt hẳn app mới hết (4.69.2); máy (localStorage pop5) chỉ nhớ thiết lập: khổ, dạng, tiêu đề. Máy chủ app/src/popup.js đọc ảnh + giữ tên, mật khẩu Wi‑Fi để in. Lớp CSS bắt đầu bằng pop5- + dùng chung lớp qs- của quyst.js. */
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
  function giaCu(c, v, x, y, h, ink, giay, do_, manh) {
    const s = dot(v) + 'đ', m = doc(c, s, 'b'), z = h / m.a, W = m.w * z; if (do_) return W;
    chu(c, s, x + m.l * z, y + h, z, 'b', ink); const e = h * .22; c.save(); c.lineCap = 'butt'; (manh ? [[h * .15, giay], [h * .085, ink]] : [[h * .22, giay], [h * .1, ink]]).forEach(([b, m2]) => { c.strokeStyle = m2; c.lineWidth = b; c.beginPath(); c.moveTo(x - e, y + h * (manh ? .92 : .8)); c.lineTo(x + W + e, y + h * (manh ? .08 : .2)); c.stroke(); }); c.restore(); return W;
  }
  const hop = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill(); };
  function vien(c, s, x, y, w, h, ink, giay, f) { hop(c, x, y, w, h, h * .16, ink); khung(c, s, x + h * .22, y + h * .17, w - h * .44, h * .66, f || 'n', giay); }

  const tinh = p => { const cu = +p.cu || 0, moi = +p.moi || 0, tk = cu > moi && moi ? cu - moi : 0; return { cu, moi, tk, pt: tk ? Math.round(tk / cu * 100) : 0 }; };
  /** Góp mỗi tháng: để trống thì chia đều (0% lãi), làm tròn lên nghìn */
  const thang = p => +p.th || (+p.ky && +p.moi > (+p.tr || 0) ? Math.ceil((p.moi - (+p.tr || 0)) / p.ky / 1000) * 1000 : 0);

  /** Mã hình theo nhóm hàng: p.h người dùng chọn ('-' = không hình); trống thì tự nhận: theo chữ trong tên, không thấy thì theo nhóm AI đọc từ ảnh (p.nh). o.hinh = '0' là tắt cả */
  const hinhTu = p => window.POPH ? POPH.nhan(p.ten) || (POPH.DS.some(x => x[0] === p.nh) ? p.nh : '') : '', hinhO = (p, o) => !window.POPH || o.hinh === '0' || p.h === '-' ? '' : p.h || hinhTu(p);
  const tuNhan = p => { const k = hinhTu(p), x = k && POPH.DS.find(y => y[0] === k); return 'Tự nhận: ' + (x ? x[1] : 'chưa rõ nhóm, không hình'); };
  /** Vẽ 1 popup vào khung W × H (đơn vị riêng, ngang W = 200, dọc W = 140). t = hệ số chữ nhỏ (khổ càng bé chữ phụ càng phải to) */
  function ve(c, p, o, W, H, t) {
    const I = '#000', G = o.giay, d = H > W, g = tinh(p), D = o.dang, X = d ? 6 : 7, BW = W - 2 * X, ten = String(p.ten || 'Tên sản phẩm').toUpperCase();
    c.fillStyle = I; c.fillRect(0, 0, W, H); const hd = d ? 38 : t > 1.4 ? 27 : t > 1.2 ? 29 : 32, ft = d ? 9.4 * t + 4.6 : 6.4 * t + 3.6, v = 1.9; c.fillStyle = G; c.fillRect(v, hd, W - 2 * v, H - hd - ft);
    // băng tiêu đề
    const td = String(o.td || '').toUpperCase().trim() || ' ';
    // hình nhóm hàng đứng bên trái tiêu đề
    const hi = hinhO(p, o), hz = hi ? hd - (d ? 7 : 5.4) : 0, TX = X + (hz ? hz + 4 : 0), TW = BW - (TX - X); if (hz) POPH.ve(c, hi, X, (hd - hz) / 2 + .4, hz, G, I);
    if (d) { const r = dong(c, td, TW - 2, 19, 2, 't'); if (r.L.length > 1) { const h = hd / 2 - 3; r.L.forEach((l, i) => khung(c, l, TX, 3 + i * h, TW, h - .6, 't', G, { sx: 1.05 })); } else khung(c, td, TX, 5, TW, hd - 10, 't', G, { sx: 1.05, sy: 1.25 }); }
    else khung(c, td, TX, 3.8, TW, hd - 7.4, 't', G, { sx: 1.08, sy: 1.22 });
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

  /* ================= Popup EVENT (nằm ngang): số 3D to hết cỡ để khách đi ngang thấy giá. o.kieu: den = nền đen số vàng · tia = nổ tia ================= */
  // Nét chữ số (Barlow Condensed Black Italic, đ của Montserrat Black, giấy phép OFL), 1000 = cỡ chữ: có nét thật mới dựng được khối 3D liền, không răng cưa
  const NET = {"0":"M19 171Q19 182 21 206L57 494Q65 559 96 608Q128 658 178 685Q229 712 290 712Q374 712 424 662Q473 613 473 529Q473 518 471 494L436 206Q428 141 396 92Q364 42 314 15Q263 -12 201 -12Q117 -12 68 38Q19 87 19 171ZM252 195L290 505L291 517Q291 551 270 551Q259 551 251 538Q243 526 240 505L202 195L201 183Q201 167 206 158Q211 149 221 149Q233 149 241 162Q249 174 252 195Z","1":"M167 700L327 700Q333 700 336 696Q340 692 339 685L257 15Q256 8 252 4Q247 0 241 0L87 0Q81 0 78 4Q74 8 75 15L137 524Q137 529 133 529L68 529Q61 529 58 533Q54 537 55 544L69 660Q71 672 83 677L150 697Q159 700 167 700Z","2":"M244 161L425 161Q432 161 436 157Q439 153 438 146L422 15Q421 8 416 4Q412 0 405 0L13 0Q6 0 2 4Q-1 8 0 15L16 150Q18 161 26 169L100 244Q193 337 232 385Q262 423 278 455Q293 487 293 517Q293 532 288 540Q282 547 272 547Q260 547 252 538Q243 528 241 512L236 470Q235 463 231 459Q227 455 220 455L65 455Q58 455 54 459Q51 463 52 470L58 520Q74 605 141 656Q208 708 300 708Q382 708 430 661Q478 614 478 536Q478 526 476 504Q469 448 448 404Q428 361 386 312Q343 262 260 185L242 167Q239 165 240 163Q241 161 244 161Z","3":"M489 685L472 551Q470 539 463 532L349 423Q346 421 346 419Q347 417 350 417Q390 414 415 381Q440 348 440 300Q440 292 438 276L426 172Q420 120 389 79Q358 38 310 15Q261 -8 203 -8Q118 -8 66 36Q14 79 14 149Q14 164 15 172L21 217Q22 224 26 228Q30 232 37 232L190 232Q197 232 200 228Q204 224 203 217L200 190Q198 174 204 164Q210 153 222 153Q235 153 244 163Q253 173 255 190L269 303Q271 319 264 330Q258 340 245 340Q229 340 209 323Q202 318 198 318Q194 318 189 323L122 406Q119 411 119 415Q119 423 125 427L247 534Q249 536 248 538Q248 540 245 540L91 540Q84 540 80 544Q77 548 78 555L94 685Q95 692 99 696Q103 700 110 700L476 700Q483 700 486 696Q490 692 489 685Z","4":"M526 322L509 182Q508 175 504 171Q500 167 493 167L463 167Q459 167 457 162L439 15Q438 8 434 4Q430 0 423 0L270 0Q263 0 260 4Q256 8 257 15L275 162Q275 167 271 167L23 167Q17 167 14 171Q10 175 11 182L24 293Q25 299 29 311L193 688Q198 700 211 700L375 700Q383 700 386 696Q389 691 386 683L244 343Q241 337 247 337L292 337Q297 337 297 342L306 411Q307 418 311 422Q315 426 322 426L475 426Q482 426 486 422Q489 418 488 411L479 342Q479 337 484 337L514 337Q520 337 524 333Q527 329 526 322Z","5":"M446 297Q446 273 444 260L433 171Q423 87 361 40Q299 -8 204 -8Q117 -8 68 34Q20 77 20 162L21 189Q23 204 38 204L191 204Q206 204 204 192L204 180Q205 152 223 152Q235 152 242 161Q250 170 252 184L261 250Q263 264 257 273Q251 282 239 282Q232 282 226 278Q219 275 216 270Q212 263 208 260Q204 257 198 257L43 257Q36 257 32 261Q29 265 30 272L81 685Q82 692 86 696Q91 700 98 700L482 700Q488 700 492 696Q495 692 494 685L478 554Q477 547 473 543Q469 539 462 539L250 539Q248 539 246 538Q245 536 245 534L231 417Q230 414 232 413Q234 412 236 414Q254 428 275 436Q296 444 317 444Q378 444 412 405Q446 366 446 297Z","6":"M447 297Q447 273 445 260L434 171Q424 87 362 40Q300 -8 205 -8Q116 -8 66 35Q17 78 21 164Q22 171 22 181Q22 191 24 204L61 524Q71 609 134 658Q196 708 290 708Q372 708 422 666Q471 624 471 551Q471 542 469 524L464 485Q463 478 458 474Q454 470 448 470L294 470Q288 470 284 474Q281 478 282 485L285 511Q286 525 281 534Q276 543 269 543Q259 543 252 534Q244 525 243 511L232 417Q231 414 233 413Q235 412 237 414Q255 428 276 436Q297 444 318 444Q379 444 413 405Q447 366 447 297ZM243 312Q232 312 224 303Q217 294 215 280L203 184Q201 170 207 161Q213 152 223 152Q233 152 241 161Q249 170 251 184L262 280Q264 294 259 303Q254 312 243 312Z","7":"M52 17L268 533Q271 539 265 539L204 539Q200 539 198 534L195 505Q194 498 190 494Q185 490 179 490L61 490Q54 490 50 494Q47 498 48 505L71 685Q74 700 88 700L468 700Q475 700 478 696Q482 692 481 685L464 548Q462 536 459 530L240 12Q236 0 222 0L62 0Q54 0 51 4Q48 9 52 17Z","8":"M383 358Q414 336 424 298Q431 273 431 240Q431 229 429 207Q424 161 401 117Q372 60 318 26Q264 -8 199 -8Q134 -8 88 26Q41 59 26 117Q20 143 20 171Q20 195 22 207Q28 260 48 298Q67 336 103 357Q108 360 105 364Q76 387 64 427Q57 452 57 483Q57 493 59 513Q65 563 85 600Q114 653 168 684Q222 715 288 715Q352 715 398 686Q445 656 461 600Q468 575 468 541Q468 481 439 427Q418 388 383 365Q379 361 383 358ZM252 429Q263 429 272 440Q280 451 282 469L287 515Q289 532 284 543Q279 554 268 554Q257 554 249 544Q241 533 239 515L233 469Q231 451 236 440Q241 429 252 429ZM235 288Q224 288 216 277Q208 266 206 248L199 192Q197 175 202 164Q208 153 219 153Q230 153 238 164Q246 175 248 192L255 248Q257 266 252 277Q246 288 235 288Z","9":"M200 -8Q118 -8 68 34Q19 76 19 149Q19 158 21 176L25 215Q28 230 42 230L195 230Q202 230 206 226Q209 222 208 215L205 189L204 182Q204 171 209 164Q214 157 220 157Q230 157 237 166Q244 175 246 189L258 283Q258 289 252 286Q234 272 213 264Q192 256 171 256Q110 256 76 295Q42 334 42 403Q42 427 44 440L55 529Q65 613 128 660Q190 708 285 708Q373 708 422 665Q472 622 468 536Q468 517 465 496L428 176Q418 91 356 42Q293 -8 200 -8ZM275 420L286 516Q288 530 282 539Q277 548 266 548Q256 548 248 539Q240 530 239 516L227 420Q226 406 231 397Q236 388 246 388Q257 388 265 397Q273 406 275 420Z",".":"M18 72Q18 119 48 150Q78 180 122 180Q158 180 180 158Q202 136 202 101Q202 55 172 24Q142 -8 99 -8Q62 -8 40 14Q18 37 18 72Z","K":"M8 15L90 685Q91 692 96 696Q100 700 106 700L260 700Q266 700 270 696Q273 692 272 685L248 484Q247 480 249 480Q251 480 253 483L361 688Q367 700 380 700L540 700Q552 700 552 691Q552 687 549 682L376 386Q375 382 375 380L472 17L472 13Q472 0 458 0L297 0Q284 0 281 12L230 218Q230 221 228 222Q226 222 225 218L213 196L212 190L190 15Q189 8 184 4Q180 0 174 0L20 0Q14 0 10 4Q7 8 8 15Z","%":"M71 519Q71 569 96 612Q122 656 164 682Q207 708 254 708Q314 708 354 666Q394 625 394 563Q394 512 369 468Q344 423 302 397Q260 371 212 371Q151 371 111 414Q71 456 71 519ZM107 9Q107 14 110 18L542 689Q549 700 561 700L658 700Q669 700 669 691Q669 687 666 682L233 11Q226 0 214 0L117 0Q107 0 107 9ZM301 550Q301 577 284 596Q267 614 242 614Q211 614 188 589Q164 564 164 530Q164 502 181 484Q198 465 224 465Q255 465 278 490Q301 515 301 550ZM386 140Q386 190 412 234Q437 277 480 303Q522 329 569 329Q629 329 669 288Q709 246 709 184Q709 133 684 88Q659 44 617 18Q575 -8 528 -8Q466 -8 426 34Q386 77 386 140ZM616 171Q616 198 600 216Q583 235 558 235Q527 235 504 210Q480 184 480 149Q480 122 497 104Q514 86 539 86Q570 86 593 111Q616 136 616 171Z","-":"M25 220L41 350Q42 357 46 361Q51 365 57 365L326 365Q333 365 336 361Q340 357 339 350L323 220Q322 213 318 209Q313 205 306 205L38 205Q31 205 28 209Q24 213 25 220Z","đ":"M290 -10Q219 -10 158 24Q98 59 62 122Q26 186 26 274Q26 362 62 426Q98 489 158 523Q219 557 290 557Q362 557 408 526Q454 496 476 434Q498 371 498 274Q498 176 478 113Q457 50 412 20Q366 -10 290 -10ZM344 166Q369 166 389 178Q409 190 421 214Q433 239 433 274Q433 310 421 334Q409 357 389 369Q369 381 344 381Q319 381 299 369Q279 357 267 334Q255 310 255 274Q255 239 267 214Q279 190 299 178Q319 166 344 166ZM440 0L440 74L439 274L429 474L429 742L655 742L655 0ZM278 585L278 695L706 695L706 585Z"};
  /** Khe hẹp của số 2 3 5 6 9 (cùng toạ độ với NET): bịt đen để mẩu nét khối không lọt vào thành vết bẩn */
  const KHE = { 2: [225, 440, 240, 545, 295, 545, 290, 470, 262, 425], 3: [35, 225, 60, 420, 130, 420, 200, 330, 260, 345, 255, 150, 200, 150, 200, 225], 5: [30, 195, 34, 265, 262, 290, 250, 150, 200, 150, 200, 195], 6: [232, 405, 243, 545, 290, 545, 290, 480, 464, 480, 455, 400, 330, 430], 9: [45, 225, 40, 330, 255, 330, 250, 150, 200, 150, 200, 225] };
  const NC = {};
  /** Nét 1 chữ: lệnh vẽ + các vòng điểm đã chia nhỏ + khung bao */
  function net(ch) {
    if (NC[ch]) return NC[ch]; const L = [], V = []; let v = null, a = null;
    NET[ch].replace(/([MLQZ])([^MLQZ]*)/g, (m, k, d) => { const n = d.trim().split(/ +/).map(Number); L.push([k, n]); if (k === 'M') V.push(v = [a = n]); else if (k === 'L') v.push(a = n); else if (k === 'Q') { for (let i = 1; i <= 14; i++) { const t = i / 14, u = 1 - t; v.push([u * u * a[0] + 2 * u * t * n[0] + t * t * n[2], u * u * a[1] + 2 * u * t * n[1] + t * t * n[3]]); } a = [n[2], n[3]]; } });
    const X = V.flat().map(p => p[0]), Yy = V.flat().map(p => p[1]), l = Math.min(...X); return NC[ch] = { L, V, l, w: Math.max(...X) - l, a: Math.max(...Yy) };
  }
  /** Tách giá: 11.990.000 → 11.990 + .000đ nhỏ · 390.000 → 390K · 99.500 → 99 + .500đ nhỏ */
  function tachGia(v) { const du = String(v % 1000).padStart(3, '0'), k = Math.floor(v / 1000); return !k ? [String(v), 'đ'] : v < 1e6 && du === '000' ? [k + 'K', ''] : [dot(k), '.' + du + 'đ']; }
  /** Xếp chữ số: số đầu to v1, nhỏ dần tới v2, đuôi ".000" + đ nằm góc phải. Đơn vị: 1 = cỡ chữ */
  function xepSo(s, duoi, v1, v2) {
    const G = [], a0 = net('0').a / 1000, dat = (ch, x, y, k) => { const m = net(ch); G.push({ ch, x: x - m.l * k / 1000, y, k }); return m.w * k / 1000; }; let x = 0;
    [...s].forEach((ch, i) => { const k = s.length > 1 ? v1 + (v2 - v1) * i / (s.length - 1) : v1; x += dat(ch, x, -(v1 - k) * a0 / 2, k) + .02 * k; });
    if (duoi) {
      const z = .34 * v2, x0 = x + .02, giua = -a0 * v1 / 2, n = duoi.slice(0, -1); let x1 = x0; [...n].forEach(ch => { x1 += dat(ch, x1, giua - a0 * v2 / 2 + a0 * z, z) + .035 * z; });
      const k = .36 * v2, w = net('đ').w * k / 1000, xd = n ? x0 + (x1 - x0 - w) / 2 - .01 : x0, y = giua + a0 * v2 / 2 - .1 * v2; dat('đ', xd, y, k); G.push({ gach: 1, x: xd, y: y + .07, w, h: .045 }); x = Math.max(x1, xd + w);
    }
    return { G, w: x, a: a0 * Math.max(v1, v2) };
  }
  /** Số 3D vừa khít ô: mặt số màu giấy, viền + khối đen. b: dx, dy = độ sâu khối · vien = viền đen quanh mặt · bien = viền đen quanh khối · day = viền giấy ngoài cùng */
  function so3D(c, S, x, y, w, h, I, G, b) {
    const W = w - b.dx - 2 * b.bien, H = h - b.dy - 2 * b.bien, z = Math.min(W / S.w, H / S.a), kx = z * Math.min(1.5, W / (S.w * z)), ky = z * Math.min(2.1, H / (S.a * z)), rw = S.w * kx, rh = S.a * ky, x0 = x + (w - rw - b.dx) / 2, y0 = y + (h - rh - b.dy) / 2 + rh;
    const mat = (P, ox, oy) => S.G.forEach(g => { if (g.gach) return P.rect(x0 + ox + g.x * kx, y0 + oy + g.y * ky, g.w * kx, g.h * ky); const q = g.k / 1000, X = v => x0 + ox + (g.x + v * q) * kx, Yy = v => y0 + oy + (g.y - v * q) * ky; net(g.ch).L.forEach(([k, n]) => k === 'M' ? P.moveTo(X(n[0]), Yy(n[1])) : k === 'L' ? P.lineTo(X(n[0]), Yy(n[1])) : k === 'Q' ? P.quadraticCurveTo(X(n[0]), Yy(n[1]), X(n[2]), Yy(n[3])) : P.closePath()); });
    // khối = mặt trước + mặt sau + vệt quét của từng cạnh (mọi ô cùng chiều để không khoét lỗ nhau)
    const M = new Path2D(), Q = new Path2D(); mat(M, 0, 0); mat(Q, 0, 0); const Q2 = new Path2D(); mat(Q2, b.dx, b.dy); const E = new Path2D();
    const canhQ = (p, q) => { if ((q[0] - p[0]) * b.dy - (q[1] - p[1]) * b.dx < 0) { const t = p; p = q; q = t; } E.moveTo(p[0], p[1]); E.lineTo(q[0], q[1]); E.lineTo(q[0] + b.dx, q[1] + b.dy); E.lineTo(p[0] + b.dx, p[1] + b.dy); E.closePath(); };
    S.G.forEach(g => { const V = g.gach ? [[[0, 0], [g.w, 0], [g.w, -g.h], [0, -g.h]]] : net(g.ch).V, q = g.gach ? 1 : g.k / 1000; V.forEach(v => { const P = v.map(p => [x0 + (g.x + p[0] * q) * kx, y0 + (g.y - p[1] * q) * ky]); P.forEach((p, i) => canhQ(p, P[(i + 1) % P.length])); }); });
    c.save(); c.lineJoin = 'round'; const lop = (m, r) => [Q, Q2, E].forEach(P => { c.fillStyle = c.strokeStyle = m; c.lineWidth = r; c.fill(P); c.stroke(P); }); lop(G, 2 * (b.bien + b.day)); lop(I, 2 * b.bien + .06); S.G.forEach(g => { const K = KHE[g.ch], q = g.k / 1000; if (K) da(c, K.reduce((P, v, i) => i % 2 ? P : P.concat([[x0 + (g.x + v * q) * kx, y0 + (g.y - K[i + 1] * q) * ky]]), []), I); }); c.strokeStyle = I; c.lineWidth = 2 * b.vien; c.stroke(M); c.fillStyle = G; c.fill(M); c.restore(); return rh;
  }
  const da = (c, P, m) => { c.fillStyle = m; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
  /** Logo người chạy trong vòng tròn */
  function nguoiChay(c, x, y, r, nen, muc) { c.save(); c.translate(x, y); c.scale(r / 145, r / 145); c.fillStyle = nen; c.beginPath(); c.arc(0, 0, 145, 0, 7); c.fill(); c.fillStyle = muc; c.beginPath(); c.arc(24, -66, 21, 0, 7); c.fill(); [[84, -46], [47, -22], [14, -20], [-18, -21], [-53, 6], [6, 14], [34, 41], [-33, 43], [-69, 75], [49, 76]].forEach(([a, b]) => da(c, [[a - 6, b - 15], [a + 15, b - 15], [a + 6, b + 15], [a - 15, b + 15]], muc)); c.restore(); }
  /** Vẽ 1 popup EVENT, khung ngang W = 200 */
  function veEv(c, p, o, W, H, t) {
    const I = '#000', G = o.giay, g = tinh(p), D = o.evDang, X = 6, hd = 25, ft = 5.4 * t + 3, day = H - ft, mo = o.kieu !== 'tia', cu = D === 'gach' && g.tk, no = cu && g.pt, w = W - 2 * X - (no ? 46 : 0), ten = String(p.ten || 'Tên sản phẩm').toUpperCase();
    c.fillStyle = G; c.fillRect(0, 0, W, H);
    // tên sản phẩm: 1 dòng, dài quá thì 2 dòng nhỏ hơn
    const z = 8.4 + 1.3 * t; let N = dong(c, ten, w, z, 1, 'b'); if (N.z < z * .66) N = dong(c, ten, w, z * .66, 2, 'b'); const yT = hd + 3.4, hc = 8.6 + 1.6 * t; let y = yT + khoiH(N) + 2; const yC = y; if (cu) y += hc + 2.6;
    if (mo) da(c, [[0, y + 3], [W, y - 3], [W, H], [0, H]], I);
    else { c.save(); c.beginPath(); c.rect(0, y - 1, W, day - y + 1.2); c.clip(); const cy = (y + day) / 2 + 2, n = 44; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .03, b = a + Math.PI / n; da(c, [[W / 2, cy], [W / 2 + 300 * Math.cos(a), cy + 300 * Math.sin(a)], [W / 2 + 300 * Math.cos(b), cy + 300 * Math.sin(b)]], I); } c.restore(); da(c, [[0, 0], [W, 0], [W, hd - 3], [0, hd + 1.5]], I); c.fillStyle = I; c.fillRect(0, day, W, ft); }
    // tên event chữ nghiêng
    const m = mo ? I : G, yE = mo ? 4.4 : 3.6; const hi = hinhO(p, o), hx = hi ? 24 : 0; nguoiChay(c, X + 9.5, hd / 2 + (mo ? 1 : 0), 10, m, mo ? G : I); if (hi) POPH.ve(c, hi, X + 23, hd / 2 - 10.5 + (mo ? 1 : 0), 21, m, mo ? G : I); c.save(); c.transform(1, 0, -.21, 1, .21 * hd / 2, 0); khung(c, String(o.evTd || '').toUpperCase().trim() || ' ', X + 24 + hx, yE, W - 2 * X - 20 - hx - (no ? 50 : 0) - (no ? 0 : 6), hd - (mo ? 6.4 : 7.4), 't', m, { al: 'l', sx: 1.1, sy: 1.5 }); c.restore();
    khoi(c, N, X, yT - .6, w, 'b', I, 'l'); if (cu) giaCu(c, g.cu, X, yC + hc * .1, hc * .8, I, G, 0, 1);
    const w1 = (W - 2 * X) * .56, zc = khung(c, ST, X, day + 1.4, w1, ft - 3.4, 'b', G, { al: 'l', max: 5.6 * t }).z; khung(c, o.tg ? 'Áp dụng ' + o.tg : 'Ngày in ' + (o.ngay || homNay()), X + w1 + 3, day + 1.4, W - 2 * X - w1 - 3, ft - 3.4, 'b', G, { al: 'r', max: zc * .95 });
    const S = D === 'pt' ? xepSo('-' + g.pt + '%', '', 1, 1) : xepSo(...tachGia(g.moi), 1.09, .93);
    if (mo) so3D(c, S, 2.5, y + 2.5, W - 5, day - y - 3.6, I, G, { dx: 4.2, dy: 4.8, vien: 1.1, bien: 0, day: .75 }); else so3D(c, S, 3, y + 1, W - 5, day - y - 2.4, I, G, { dx: 4, dy: 4.8, vien: 1.5, bien: 1.5, day: 1.7 });
    if (no) { const cx = W - 25, cy = hd + 2.5, sao = (r, q) => Array.from({ length: 32 }, (_, i) => { const a = i / 16 * Math.PI, k = i % 2 ? r * q : r; return [cx + k * Math.cos(a), cy + k * Math.sin(a)]; }); da(c, sao(26, .86), G); da(c, sao(24.5, .85), I); c.save(); c.translate(cx, cy); c.rotate(-.14); khung(c, '-' + g.pt + '%', -17.2, -10.3, 34.4, 20.6, 'n', G, { sx: 1.1, sy: 1.2 }); c.restore(); }
  }

  /* ================= Khổ giấy ================= */
  // w × h khi nằm ngang · t = hệ số chữ nhỏ (e = riêng popup EVENT) · d = dáng mặc định khi chọn khổ này
  const KHO = { a4: { w: 297, h: 210, t: 1.15, e: 1, n: 'A4', d: 'doc' }, a5: { w: 210, h: 148.5, t: 1, n: 'A5', d: 'ngang' }, a6: { w: 148.5, h: 105, t: 1.12, n: 'A6', d: 'ngang' }, a7: { w: 105, h: 74.25, t: 1.35, n: 'A7', d: 'doc' }, a8: { w: 74.25, h: 52.5, t: 1.7, n: 'A8', d: 'doc' } }, GIAY = { a4: [210, 297], a5: [148.5, 210] };
  const laEv = o => o.loai === 'ev', dangO = o => laEv(o) ? o.evDang : o.dang, KEV = ['a4', 'a5', 'a7'];
  const LE = 4.4;   // mm trống quanh khung: máy in không in được sát mép giấy
  /** Xếp popup lên tờ giấy: tự chọn tờ đứng / nằm cho khít */
  function xep(o) {
    const K = KHO[o.kho], doc2 = o.dang2 === 'doc' && !laEv(o), w = doc2 ? K.h : K.w, h = doc2 ? K.w : K.h; let r = null;
    [[0, 1], [1, 0]].forEach(([i, j]) => { const P = GIAY[o.giayIn], pw = P[i], ph = P[j], cot = Math.floor(pw / w + .02), hg = Math.floor(ph / h + .02); if (cot * hg && (!r || cot * hg > r.n)) r = { pw, ph, cot, hang: hg, n: cot * hg, w: pw / cot, h: ph / hg, t: laEv(o) && K.e || K.t }; });
    return r;
  }
  function o1(c, x, y, w, h, p, o, t) { const W = w - 2 * LE, H = h - 2 * LE, U = h > w ? 140 : 200, s = W / U; c.save(); c.translate(x + LE, y + LE); c.scale(s, s); (laEv(o) ? veEv : ve)(c, p, o, U, H / s, t); c.restore(); }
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
  /** Nhường máy giữa các dải. Không dùng setTimeout: trang chạy nền thì trình duyệt hãm hẹn giờ */
  const nhuong = () => new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); r(); }; m.port2.postMessage(0); });
  /** Dựng từng dải vì iPhone giới hạn cỡ canvas ~16 triệu điểm */
  async function trangBit(L, o, X, dpi, png) {
    const k = dpi / 25.4, xoay = png && X.pw > X.ph, w = Math.round((xoay ? X.ph : X.pw) * k), h = Math.round((xoay ? X.pw : X.ph) * k), f0 = png ? 1 : 0, rb = Math.ceil(w / 8) + f0, out = new Uint8Array(rb * h), bh = Math.floor(8e6 / w), cv = document.createElement('canvas'); cv.width = w; cv.height = Math.min(bh, h); const c = cv.getContext('2d', { willReadFrequently: true });
    for (let y = 0; y < h; y += bh) {
      const n = Math.min(bh, h - y); if (xoay) { c.setTransform(0, k, -k, 0, w, -y); veTo(c, L, o, X); } else { c.setTransform(k, 0, 0, k, 0, -y); veTo(c, L, o, X, y / k, (y + n) / k); }
      const D = c.getImageData(0, 0, w, n).data;
      for (let r = 0, q = 0; r < n; r++) { let at = (y + r) * rb + f0; for (let x = 0; x < w; x += 8, at++) { let b = 0; for (let i = 0; i < 8; i++) { b <<= 1; if (x + i >= w) b |= 1; else { if (D[q] > 127) b |= 1; q += 4; } } out[at] = b; } }
      await nhuong();
    }
    cv.width = cv.height = 0; const z = await nen(out); return { w, h, pw: X.pw, ph: X.ph, z: !!z, d: z || out };
  }
  /** Trang đã dựng (trangBit có png) → ảnh PNG đen trắng 1 bit */
  function anhPng(t) {
    const en = new TextEncoder(), khuc = (ten, d) => { const b = new Uint8Array(12 + d.length), v = new DataView(b.buffer); v.setUint32(0, d.length); b.set(en.encode(ten), 4); b.set(d, 8); let c = -1; for (let i = 4; i < 8 + d.length; i++) { c ^= b[i]; for (let j = 0; j < 8; j++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } v.setUint32(8 + d.length, ~c >>> 0); return b; };
    const h = new Uint8Array(13), v = new DataView(h.buffer); v.setUint32(0, t.w); v.setUint32(4, t.h); h[8] = 1;
    return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), khuc('IHDR', h), khuc('IDAT', t.d), khuc('IEND', new Uint8Array(0))], { type: 'image/png' });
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

  /** Danh sách popup đã trải phẳng → file PDF. noi(i, t) = đang dựng tờ i/t */
  async function dung(L, o, noi) {
    await napFont(); const X = xep(o), t = Math.ceil(L.length / X.n), T = [], O = Object.assign({}, o, { giay: '#fff' });
    for (let i = 0; i < t; i++) { if (noi) noi(i + 1, t); T.push(await trangBit(L.slice(i * X.n, (i + 1) * X.n), O, X, 600)); } return pdf(T);
  }
  /** Danh sách → ảnh từng tờ cho bảng in của điện thoại. Tờ nằm ngang được xoay đứng sẵn để khỏi phải chỉnh hướng giấy. null = máy cũ, không nén được thì đi đường file PDF */
  async function dungAnh(L, o, noi) {
    if (!window.CompressionStream) return null; await napFont(); const X = xep(o), t = Math.ceil(L.length / X.n), T = [], O = Object.assign({}, o, { giay: '#fff' });
    for (let i = 0; i < t; i++) { noi(i + 1, t); T.push(anhPng(await trangBit(L.slice(i * X.n, (i + 1) * X.n), O, X, t > 4 ? 300 : 400, 1))); } return T;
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
  const TDE = ['Khai trương giảm sốc', 'Khai trương', 'Giảm sốc', 'Giá sốc', 'Sale cuối năm', 'Cuối tuần giá sốc', 'Mừng Giáng sinh', 'Chào năm mới', 'Sale Tết', 'Sinh nhật siêu thị'], DANGE = [['gach', 'Gạch giá'], ['pt', 'Giảm %'], ['soc', 'Giá sốc']], KIEU = [['den', 'Nền đen, số vàng'], ['tia', 'Nổ tia']];
  const MD = () => ({ o: { td: 'GIÁ SỐC CUỐI TUẦN', dang: 'gach', kho: 'a5', giayIn: 'a4', dang2: 'ngang', hinh: '1', gc: '', tg: '', loai: 'thuong', evTd: 'KHAI TRƯƠNG GIẢM SỐC', evDang: 'gach', kieu: 'den', v: 2 }, ds: [] });
  let S = MD(), tr = 0, tab = 'anh', FILE = null, DANAP = 0, DAIN = '', LUC = 0, VE = null;   // DAIN: danh sách (JSON) của lần in gần nhất · LUC: lúc sửa gần nhất · VE: vẽ lại danh sách của màn đang mở
  /** Chỉ ghi thiết lập; danh sách, ghi chú chung, thời gian áp dụng là của riêng lần in này nên không ghi */
  const ghi = () => { try { localStorage.setItem('pop5', JSON.stringify({ o: Object.assign({}, S.o, { gc: '', tg: '' }), ds: [] })); } catch (e) {} };
  const luu = () => { FILE = null; LUC = Date.now(); ghi(); };
  /** Còn món chưa in, mới sửa trong 30 phút: app3 khoan tự tải lại để cập nhật bản mới, kẻo mất danh sách */
  const con = () => Date.now() - LUC < 18e5 && S.ds.some(p => p.ten || p.moi) && JSON.stringify(S.ds) !== DAIN;
  /* iPhone thiếu bộ nhớ có thể tự tải lại trang trong lúc mở máy ảnh: giữ tạm danh sách đang làm cho tới khi chụp xong */
  const TAM = 'pop5c', tam = on => { try { if (on && S.ds.length) sessionStorage.setItem(TAM, JSON.stringify({ t: Date.now(), ds: S.ds, gc: S.o.gc, tg: S.o.tg })); else sessionStorage.removeItem(TAM); } catch (e) {} };
  const nap = () => { if (DANAP) return; DANAP = 1; try { const x = JSON.parse(localStorage.getItem('pop5')); if (x && x.o) { S = { o: Object.assign(MD().o, x.o, { gc: '', tg: '' }), ds: [] }; if (!KHO[S.o.kho]) S.o.kho = 'a5'; if (!GIAY[S.o.giayIn] || S.o.kho === 'a4') S.o.giayIn = 'a4'; if (!DANG.some(y => y[0] === S.o.dang)) S.o.dang = 'gach'; if (!DANGE.some(y => y[0] === S.o.evDang)) S.o.evDang = 'gach'; if (laEv(S.o) && !KEV.includes(S.o.kho)) S.o.kho = 'a5'; if (x.o.v !== 2) { S.o.v = 2; S.o.dang2 = KHO[S.o.kho].d; } } } catch (e) {} ghi();
    try { const y = JSON.parse(sessionStorage.getItem(TAM)); if (y && Date.now() - y.t < 6e5 && Array.isArray(y.ds)) { S.ds = y.ds; S.o.gc = y.gc || ''; S.o.tg = y.tg || ''; } } catch (e) {} tam(); };
  const CSS = '<style data-keep id="pop5css">.pop5-up{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px;border-radius:16px;border:2px dashed var(--a-mut);background:var(--a-bg);color:var(--a-ink)}.pop5-up .w{flex:0 0 46px;height:46px;border-radius:14px;background:#0B1B3F;color:#fff;display:grid;place-items:center}html[data-theme=dark] .pop5-up .w{background:#F5C330;color:#0B1B3F}.pop5-up .w .ic{width:24px;height:24px}.pop5-up b{display:block;font-size:15.5px}.pop5-up small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px;line-height:1.35}.pop5-up:disabled{opacity:.6}' +
    '.pop5-ch{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:8px -14px 0;padding:0 14px}.pop5-ch::-webkit-scrollbar{display:none}.pop5-ch button{flex:none;min-height:44px;padding:0 14px;border-radius:22px;box-shadow:inset 0 0 0 1px var(--a-line);font-weight:700;font-size:13.5px;white-space:nowrap;color:var(--a-ink)}.pop5-ch .on,.pop5-k .on{background:#0B1B3F;color:#fff;box-shadow:none}html[data-theme=dark] .pop5-ch .on,html[data-theme=dark] .pop5-k .on{background:#F5C330;color:#0B1B3F}' +
    '.pop5-kv{display:grid;grid-template-columns:repeat(2,minmax(0,250px));gap:10px}.pop5-kv button{padding:5px 5px 9px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--a-line);font-weight:700;font-size:13px;line-height:1.3;color:var(--a-ink);text-align:center}.pop5-kv .on{box-shadow:inset 0 0 0 2.5px #0B1B3F;font-weight:800}html[data-theme=dark] .pop5-kv .on{box-shadow:inset 0 0 0 2.5px #F5C330}.pop5-kv span{display:block;aspect-ratio:210/148.5;margin-bottom:7px;border-radius:10px;overflow:hidden;background:#FFE34D}.pop5-kv canvas{display:block;width:100%;height:auto}.pop5-k.k3{grid-template-columns:repeat(3,minmax(0,1fr))}' +
    '.pop5-k{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.pop5-k button{min-height:58px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--a-line);font-weight:800;font-size:17px;line-height:1.2;color:var(--a-ink)}.pop5-k small{display:block;font-size:12px;font-weight:600;opacity:.8;margin-top:2px}.pop5-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pop5-2 .a3-seg{position:static;margin:0}.pop5-lb{display:block;margin:14px 0 8px;font-size:13px;font-weight:700;color:var(--a-mut)}.pop5-lb:first-child{margin-top:0}' +
    '.pop5-r{padding:12px 14px}.pop5-r+.pop5-r{border-top:1px solid var(--a-line)}.pop5-r .a3-in{min-height:46px;padding:6px 10px;font-weight:700;font-size:16px;min-width:0}.pop5-r .t{display:flex;gap:6px;align-items:center}.pop5-r .t .a3-in{flex:1}.pop5-r .xx{flex:none;width:44px;height:44px;margin-right:-10px;display:grid;place-items:center;color:var(--a-mut)}.pop5-r .xx .ic{width:18px;height:18px}.pop5-r .l{display:block;font-size:12px;font-weight:700;color:var(--a-mut);margin:8px 2px 4px}.pop5-r .d{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pop5-r .d3{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}.pop5-r [data-tien]{text-align:right}' +
    '.pop5-st{display:flex;align-items:center;background:var(--a-bsoft);border-radius:14px}.pop5-st button{width:44px;height:46px;font-weight:800;font-size:20px;color:var(--a-ink)}.pop5-st b{min-width:24px;text-align:center;font-size:16px}.pop5-w{display:flex;align-items:center;gap:8px;margin-top:8px;padding:6px 6px 6px 12px;min-height:40px;border-radius:12px;background:#FEF3C7;color:#78350F;font-size:13px;font-weight:700;line-height:1.35}.pop5-w span{flex:1}.pop5-w button{min-height:40px;padding:0 12px;border-radius:10px;background:#78350F;color:#fff;font-weight:800;font-size:13px}.pop5-w.r{background:var(--a-rsoft);color:var(--a-red)}html[data-theme=dark] .pop5-w:not(.r){background:rgba(245,183,10,.18);color:#FCD34D}' +
    '.pop5-pv{background:#0B1B3F;border-radius:20px;padding:12px;margin-bottom:12px;color:#fff}html[data-theme=dark] .pop5-pv{background:#1B2233}.pop5-pv canvas{display:block;width:100%;height:auto;border-radius:3px;cursor:zoom-in}.pop5-pv .h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px;font-size:13px;font-weight:700;min-height:28px}.pop5-pv .h div{display:flex;gap:6px}.pop5-pv .h button{width:44px;height:44px;margin:-6px 0;border-radius:14px;background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center}.pop5-pv .h button:disabled{opacity:.3}.pop5-pv .h .ic{width:20px;height:20px}.pop5-pv .h button:first-child .ic{transform:rotate(180deg)}.pop5-pv p{margin:10px 2px 0;font-size:12.5px;line-height:1.45;opacity:.85}' +
    '.pop5-m{display:flex;align-items:center;min-height:60px}.pop5-m+.pop5-m{border-top:1px solid var(--a-line)}.pop5-m .w{flex:0 0 40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--a-bsoft);color:var(--a-ink)}.pop5-m .w .ic{width:21px;height:21px}.pop5-m .c{flex:1;min-width:0}.pop5-m b{display:block;font-size:15px;font-weight:800;overflow-wrap:anywhere}.pop5-m small{display:block;font-size:12.5px;line-height:1.35;color:var(--a-mut);margin-top:1px}' +
    '.pop5-m>div{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:8px 4px 8px 14px;color:var(--a-ink)}.pop5-m .a3-btn.sm{flex:none;width:auto;min-width:64px;margin:0 12px 0 0}.pop5-m .a3-btn.sm+.a3-btn.sm{margin-left:-4px}.pop5-m small strong{color:var(--a-ink);font-size:14.5px;user-select:all;-webkit-user-select:all}.pop5-ol{margin:0;padding:0 0 0 20px;font-size:15px;line-height:1.5}.pop5-ol li+li{margin-top:8px}.pop5-ol.c{padding-left:22px;font-size:14.5px}.pop5-ol.c li+li{margin-top:6px}.pop5-bu{padding:14px}.pop5-bu+.pop5-bu{border-top:1px solid var(--a-line)}.pop5-bu>b{display:flex;align-items:center;gap:10px;margin-bottom:10px;font-size:15.5px;font-weight:800}.pop5-bu>b i{flex:none;width:28px;height:28px;border-radius:14px;background:#0B1B3F;color:#fff;font:800 14px/28px "Be Vietnam Pro",sans-serif;text-align:center}html[data-theme=dark] .pop5-bu>b i{background:#F5C330;color:#0B1B3F}.pop5-bu .a3-btn{margin:0;text-decoration:none}.pop5-ip{display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:6px 6px 6px 14px;border-radius:14px;background:var(--a-bsoft)}.pop5-ip strong{flex:1;min-width:0;font-size:18px;font-weight:800;color:var(--a-ink);user-select:all;-webkit-user-select:all}.pop5-ip .a3-btn.sm{flex:none;width:auto;min-width:64px}.pop5-bu img{display:block;width:calc(100% + 22px);max-width:none;height:auto;margin:8px 0 14px -22px;border-radius:12px;box-shadow:0 0 0 1px var(--a-line)}.pop5-hu{margin:4px 0 10px;font-size:13.5px;line-height:1.5;color:var(--a-mut)}' +
    '.pop5-ft{display:flex;gap:8px;position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));padding:14px 0 calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--a-bg) 24%);z-index:2}.pop5-ft .a3-btn:first-child{flex:1}.pop5-ft .a3-btn+.a3-btn,html[data-theme] .pop5-ft .a3-btn+.a3-btn{flex:0 0 84px;padding:0 6px;background:var(--a-card);color:var(--a-ink);box-shadow:inset 0 0 0 1.5px var(--a-line)}.pop5-ft [hidden]{display:none}</style>';
  const css = () => { if (window.QST) QST.css(); if (!document.getElementById('pop5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const tong = () => S.ds.reduce((a, p) => a + p.n, 0);
  /** Lỗi khiến không in được; '' = được */
  function loi(p, D) {
    const g = tinh(p); if (!String(p.ten || '').trim()) return 'Chưa có tên sản phẩm'; if (!g.moi) return D === 'tc' ? 'Chưa có giá bán' : D === 'soc' ? 'Chưa có giá' : 'Chưa có giá giảm'; if (D === 'soc') return '';
    if (D === 'tc') return !+p.ky ? 'Chưa có số tháng góp' : (+p.tr || 0) >= g.moi ? 'Trả trước phải nhỏ hơn giá bán' : ''; if (g.cu && g.cu <= g.moi) return 'Giá giảm phải nhỏ hơn giá chưa giảm'; if (D === 'pt' && !g.cu) return 'Dạng này cần giá chưa giảm'; return D === 'pt' && !g.pt ? 'Giảm chưa tới 1%, chọn dạng khác' : '';
  }
  const nghi = p => { const g = tinh(p); return g.pt >= 60 && dangO(S.o) !== 'soc' ? 'Giảm tới ' + g.pt + '%, so lại giá nhé' : g.moi && g.moi < 10000 ? 'Giá chỉ ' + dot(g.moi) + 'đ, so lại nhé' : ''; };
  const canh = (p, D) => { const e = loi(p, D), w = !e && nghi(p); return p.xem ? '<div class="pop5-w"><span>' + (p.o ? esc(p.o) + '. ' : '') + (e || w ? esc(e || w) + '. ' : '') + 'Máy đọc từ ảnh, so lại tên và giá</span><button type="button" data-x="dung">Đúng rồi</button></div>' : e ? (p.moi || p.cu || p.ten ? '<div class="pop5-w r"><span>' + esc(e) + '</span></div>' : '') : w ? '<div class="pop5-w"><span>' + esc(w) + '</span></div>' : ''; };

  /* ================= Wi‑Fi để in: máy in chỉ nhận lệnh trong mạng siêu thị. PG: Demo · nhân viên, quản lý: MWG hoặc Demo ================= */
  let WF = null; const laPg = () => !!(window.ME || {}).pg, ql = () => (window.ME || {}).level >= 2, tenWf = () => laPg() ? 'Demo' : 'MWG hoặc Demo';
  const napWf = async () => WF = WF || await J('/api/popup/wifi');
  /** Android biết đang dùng 4G/5G, iPhone thì web không xem được */
  const mang = navigator.connection || null, dung4g = () => !!mang && mang.type === 'cellular';
  const wfHtml = () => { const ic1 = '<span class="w"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 9.5a14 14 0 0 1 19 0M5.8 13a9 9 0 0 1 12.4 0M9 16.4a4.3 4.3 0 0 1 6 0M12 20h.01"/></svg></span>';
    return (laPg() ? '' : '<div class="pop5-m"><div>' + ic1 + '<span class="c"><b>MWG</b><small>Wi‑Fi công ty</small></span></div></div>') +
      '<div class="pop5-m"><div>' + ic1 + '<span class="c"><b>Demo</b><small>' + (WF ? WF.mk ? 'Mật khẩu: <strong>' + esc(WF.mk) + '</strong>' : 'Chưa có mật khẩu trong app, hỏi quản lý' : 'Đang lấy mật khẩu') + '</small></span></div>' + (WF && WF.mk ? '<button type="button" class="a3-btn sec sm" data-wf="chep">Chép</button>' : '') + (ql() ? '<button type="button" class="a3-btn sec sm" data-wf="sua">Sửa</button>' : '') + '</div>'; };
  const chepWf = async () => { try { await navigator.clipboard.writeText(WF.mk); toast('Đã chép mật khẩu Wi‑Fi Demo'); } catch (e) { toast('Chưa chép được, mật khẩu là ' + WF.mk); } };
  function suaWf(xong) {
    const s = A().sheet({ title: 'Mật khẩu Wi‑Fi Demo', full: false, html: '<div class="a3c"><label class="pop5-lb" for="pwM">Mật khẩu mới</label><input class="a3-in" id="pwM" maxlength="63" autocapitalize="off" autocomplete="off" spellcheck="false" value="' + esc(WF ? WF.mk : '') + '"></div><button type="button" class="a3-btn">Lưu</button>' });
    s.body.querySelector('button').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { WF = await J('/api/popup/wifi', { mk: s.body.querySelector('#pwM').value }); toast('Đã lưu'); s.close(); xong(); } catch (er) { toast(er.message, 'err'); b.disabled = false; } };
  }
  /* Không thấy máy in? Wi‑Fi siêu thị chặn dò máy in nên máy mới không thấy; đi đường app iPrint&Scan của Brother, nhập IP tay. Hướng dẫn theo iPhone / Android */
  const laAnd = () => /Android/i.test(navigator.userAgent), TAI = { ip: 'https://apps.apple.com/vn/app/id382775642', an: 'https://play.google.com/store/apps/details?id=com.brother.mfc.brprint' };
  const HD_IN = { ip: { ten: 'iPhone', kho: 'App Store', quyen: 'Mở iPrint&Scan, máy hỏi quyền mạng nội bộ thì chọn <b>Cho phép</b>.' }, an: { ten: 'Android', kho: 'Google Play', quyen: 'Mở iPrint&Scan, máy hỏi quyền thì chọn <b>Cho phép</b>.' } };
  /** Ảnh anh Thọ chụp trên iPhone 01/01, số IP trong ảnh đã che vì repo công khai: [chữ, tệp, tả ảnh, cao] (rộng 900) */
  const BUOC_IP = [['Chạm thanh xanh dưới cùng.', 'in-hd1.webp', 'Thanh xanh ghi tên máy in ở cuối màn iPrint&Scan', 342], ['Chạm <b>Cài thủ công</b> ở góc trên bên phải.', 'in-hd2.webp', 'Nút Cài thủ công ở góc trên bên phải', 232], ['Chạm giữ ô Địa chỉ IP, chọn <b>Dán</b>, rồi chạm <b>Kết nối</b>.', 'in-hd3.webp', 'Ô Địa chỉ IP và nút Kết nối', 457]];
  function khongThay(giay, moTep) {
    let m = laAnd() ? 'an' : 'ip'; const s = A().sheet({ title: 'Không thấy máy in?', html: '' });
    const buoc = (n, t, h) => '<div class="pop5-bu"><b><i>' + n + '</i>' + t + '</b>' + h + '</div>', ol = L => '<ol class="pop5-ol c">' + L.map(x => '<li>' + x + '</li>').join('') + '</ol>';
    const ve = () => { const H = HD_IN[m], K = HD_IN[m === 'ip' ? 'an' : 'ip'], ip = WF && WF.ip;
      s.body.innerHTML = '<p class="pop5-hu" style="margin-top:0">In qua app iPrint&Scan của Brother, miễn phí. Máy vẫn phải nối Wi‑Fi <b>' + tenWf() + '</b>.</p>' +
        '<div class="qs-h"><h3>Làm 1 lần · ' + H.ten + '</h3></div><div class="qs-c">' +
        buoc(1, 'Tải app iPrint&Scan', '<a class="a3-btn sec" href="' + TAI[m] + '" target="_blank" rel="noopener">Mở ' + H.kho + '</a>') +
        buoc(2, 'Thêm máy in bằng IP', '<div class="pop5-ip"><strong>' + (ip ? esc(ip) : 'Chưa có IP') + '</strong>' + (ip ? '<button type="button" class="a3-btn sm" data-kt="chep">Chép</button>' : '') + (ql() ? '<button type="button" class="a3-btn sec sm" data-kt="sua">Sửa</button>' : '') + '</div>' + (m === 'an' ? '<p class="pop5-hu">Hình chụp trên iPhone, máy Android có thể hơi khác.</p>' : '') + ol([H.quyen].concat(BUOC_IP.map(x => x[0] + '<img src="/' + x[1] + '" alt="' + x[2] + '" width="900" height="' + x[3] + '">')))) + '</div>' +
        '<div class="qs-h"><h3>Mỗi lần in</h3></div><div class="qs-c">' + buoc(3, 'Gửi popup sang iPrint&Scan', ol(['Bấm nút <b>Mở file PDF</b> bên dưới.', 'Trong bảng chia sẻ, chọn <b>iPrint&Scan</b>.', 'Chọn khổ giấy <b>' + giay.toUpperCase() + '</b>, rồi bấm <b>In</b>.'])) + '</div>' +
        '<button type="button" class="a3-btn" data-kt="tep" style="margin-top:14px"><span>Mở file PDF</span></button><button type="button" class="qs-lk" data-kt="doi" style="display:block;margin:10px auto 0">Xem hướng dẫn cho ' + K.ten + '</button>'; };
    ve(); napWf().then(ve, () => {});
    s.body.addEventListener('click', async e => { const b = e.target.closest('[data-kt]'); if (!b || b.disabled) return; const k = b.dataset.kt;
      if (k === 'tep') return moTep(b); if (k === 'doi') { m = m === 'ip' ? 'an' : 'ip'; ve(); s.body.scrollTop = 0; return; } if (k === 'sua') return suaIp(ve);
      try { await navigator.clipboard.writeText(WF.ip); toast('Đã chép IP máy in'); } catch (er) { toast('Chưa chép được, IP là ' + WF.ip); } });
  }
  function suaIp(xong) {
    const s = A().sheet({ title: 'IP máy in Brother', full: false, html: '<div class="a3c"><label class="pop5-lb" for="piM">Địa chỉ IP</label><input class="a3-in" id="piM" maxlength="15" inputmode="decimal" autocomplete="off" value="' + esc(WF && WF.ip || '') + '"></div><button type="button" class="a3-btn">Lưu</button>' });
    s.body.querySelector('button').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { WF = await J('/api/popup/wifi', { ip: s.body.querySelector('#piM').value.replace(/,/g, '.') }); toast('Đã lưu'); s.close(); xong(); } catch (er) { toast(er.message, 'err'); b.disabled = false; } };
  }
  /* Bảng in của điện thoại: đặt ảnh từng tờ vào trang, lúc in thì giấu hết phần còn lại. Ảnh theo bề rộng nên máy có tự thêm lề vẫn đủ 1 ảnh / 1 tờ */
  /* iPhone chỉ cho window.print() 1 lần mỗi lần mở app, lần sau bấm không có gì hiện (anh báo 01/01): từ lần 2 mở file PDF qua bảng chia sẻ rồi chọn In */
  let DA_IN = false; const hetIn = () => DA_IN && phone() && !laAnd();
  let KHUNG = null; const donIn = k => { if (!k) return; k.querySelectorAll('img').forEach(i => URL.revokeObjectURL(i.src)); k.remove(); if (KHUNG === k) KHUNG = null; };
  async function datIn(T, giay) {
    donIn(KHUNG); const g = document.createElement('div'); g.id = 'pop5in';
    g.innerHTML = '<style data-keep>#pop5in{display:none}@page{size:' + giay.toUpperCase() + ' portrait;margin:0}@media print{html,body{position:static!important;display:block!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;margin:0!important;padding:0!important;background:#fff!important;transform:none!important}html::before,html::after,body::before,body::after{display:none!important}body>*{display:none!important}body>#pop5in{display:block!important}#pop5in img{display:block;filter:none!important;opacity:1!important;max-width:none;border-radius:0;width:99.6%;height:auto;margin:0 auto;break-inside:avoid;break-after:page}#pop5in img:last-child{break-after:auto}}</style>';
    const I = T.map(b => { const i = new Image(); i.alt = ''; i.src = URL.createObjectURL(b); g.appendChild(i); return i; }); document.body.appendChild(g); KHUNG = g; await Promise.all(I.map(i => i.decode())); return g;
  }

  function dongHtml(p, i) {
    const D = dangO(S.o), I = (k, lb, v, ph) => '<label><span class="l">' + lb + '</span><input class="a3-in" data-tien data-k="' + k + '" inputmode="numeric" autocomplete="off" placeholder="' + (ph || '0') + '" value="' + (v || v === 0 ? dot(v) : '') + '"></label>';
    const to = '<div><span class="l">Số tờ</span><div class="pop5-st"><button type="button" data-x="tru" aria-label="Bớt 1 tờ">−</button><b>' + p.n + '</b><button type="button" data-x="cong" aria-label="Thêm 1 tờ">+</button></div></div>';
    const giaH = D === 'soc' ? '<div class="d">' + I('moi', 'Giá sốc', p.moi) + to + '</div>' : '<div class="d">' + I('cu', 'Giá chưa giảm', p.cu) + I('moi', D === 'tc' ? 'Giá bán' : 'Giá giảm', p.moi) + '</div>', gc = '<label><span class="l">Quà / ghi chú riêng</span><input class="a3-in" data-k="gc" maxlength="80" placeholder="Để trống thì theo ghi chú chung" value="' + esc(p.gc) + '" style="font-weight:600"></label>';
    const hinh = !window.POPH || S.o.hinh === '0' ? '' : '<label><span class="l">Hình cạnh tiêu đề</span><select class="a3-in" data-k="h" style="width:100%">' + [['', tuNhan(p)], ['-', 'Không hình']].concat(POPH.DS).map(x => '<option value="' + x[0] + '"' + ((p.h || '') === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select></label>';
    return '<div class="pop5-r" data-i="' + i + '"><div class="t"><input class="a3-in" data-k="ten" maxlength="120" placeholder="Tên sản phẩm" aria-label="Tên sản phẩm" value="' + esc(p.ten) + '"><button type="button" class="xx" data-x="xoa" aria-label="Xoá dòng">' + ic('x') + '</button></div>' +
      (D === 'tc' ? '<div class="d">' + I('moi', 'Giá bán', p.moi) + I('tr', 'Trả trước', p.tr) + '</div><div class="d"><label><span class="l">Số tháng</span><input class="a3-in" data-k="ky" inputmode="numeric" maxlength="2" placeholder="VD: 6" value="' + (p.ky || '') + '" style="text-align:right"></label>' + I('th', 'Mỗi tháng (trống = tự chia)', p.th, dot(thang(Object.assign({}, p, { th: 0 })))) + '</div>' : giaH) +
      (D === 'soc' ? '' : '<div class="d3">' + (D === 'tc' || laEv(S.o) ? '<span></span>' : gc) + to + '</div>') + hinh + '<div data-canh>' + canh(p, D) + '</div></div>';
  }
  async function open() {
    nap(); css(); tr = 0; tab = 'anh'; FILE = null;
    const ve = () => { ds(); xem(); }, s = A().sheet({ title: 'In popup giá', html: '', onClose: () => { tam(); if (VE === ve) VE = null; } }), q = x => s.body.querySelector(x); let hen = 0;
    const L0 = () => S.ds.filter(p => p.n > 0 && !loi(p, dangO(S.o))).flatMap(p => Array(p.n).fill(p));
    const cho = () => tab === 'chu' ? '<textarea class="a3-ta" id="ppT" placeholder="Mỗi dòng 1 sản phẩm, VD:\nNồi cơm Toshiba 1.8L 1.890.000 1.290.000\nHoặc chép bảng từ Excel rồi dán vào đây"></textarea><button type="button" class="a3-btn" data-x="chu" style="margin-top:8px">Đưa vào danh sách</button>'
      : '<button type="button" class="pop5-up" data-x="' + tab + '"><span class="w">' + ic(tab === 'anh' ? 'cam' : 'clip') + '</span><span>' + (tab === 'anh' ? '<b>Chụp / chọn ảnh bảng giá</b><small>Máy đọc tên, giá chưa giảm, giá giảm. Mỗi lần tối đa 20 ảnh</small>' : '<b>Chọn file Excel (.xlsx, .csv)</b><small>Có cột tên và cột giá là được, máy tự nhận cột</small>') + '</span></button>';
    const seg = (n, v, L) => '<div class="a3-seg">' + L.map(x => '<button type="button" data-o="' + n + '" data-v="' + x[0] + '" class="' + (v === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>', chip = (n, v, L) => '<div class="pop5-ch" data-g="' + n + '">' + L.map(x => '<button type="button" data-o="' + n + '" data-v="' + esc(x[0]) + '" class="' + (v === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>').join('') + '</div>';
    const nhap = () => { q('#ppN').innerHTML = '<div class="a3-seg" style="position:static">' + [['anh', 'Từ hình ảnh'], ['xls', 'Từ Excel'], ['chu', 'Gõ / Dán']].map(x => '<button type="button" data-tab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' + cho(); };
    const kho = () => { const ev = laEv(S.o); q('#ppK').innerHTML = '<span class="pop5-lb">Khổ popup' + (ev ? ' nằm ngang' : '') + ' · số popup trên 1 tờ giấy</span><div class="pop5-k' + (ev ? ' k3' : '') + '">' + (ev ? KEV : Object.keys(KHO)).map(k => '<button type="button" data-o="kho" data-v="' + k + '" class="' + (S.o.kho === k ? 'on' : '') + '">' + KHO[k].n + '<small>' + xep(Object.assign({}, S.o, { kho: k, dang2: KHO[k].d }, k === 'a4' ? { giayIn: 'a4' } : {})).n + '/tờ</small></button>').join('') + '</div><div class="pop5-2" style="margin-top:14px"><div><span class="pop5-lb">Giấy bỏ vào máy in</span>' + seg('giayIn', S.o.giayIn, [['a4', 'A4'], ['a5', 'A5']]) + '</div>' + (ev ? '' : '<div><span class="pop5-lb">Dáng popup</span>' + seg('dang2', S.o.dang2, [['ngang', 'Ngang'], ['doc', 'Đứng']]) + '</div>') + '</div>'; q('#ppGcW').hidden = ev; };
    /** Loại popup + tiêu đề + dạng; EVENT có thêm 2 hình nhỏ để chọn kiểu số */
    const loai = async () => {
      const ev = laEv(S.o), k1 = ev ? 'evTd' : 'td', k2 = ev ? 'evDang' : 'dang';
      q('#ppLo').innerHTML = seg('loai', S.o.loai, [['thuong', 'Popup thường'], ['ev', 'EVENT']]) + '<label class="pop5-lb" for="ppTd">' + (ev ? 'Tên event' : 'Tiêu đề') + '</label><input class="a3-in" id="ppTd" maxlength="40" style="font-weight:800;text-transform:uppercase" value="' + esc(S.o[k1]) + '">' + chip(k1, S.o[k1], (ev ? TDE : TD).map(x => [x.toUpperCase(), x])) + '<span class="pop5-lb">' + (ev ? 'Nội dung' : 'Dạng popup') + '</span>' + chip(k2, S.o[k2], ev ? DANGE : DANG) + '<span class="pop5-lb">Hình nhóm hàng cạnh tiêu đề</span>' + chip('hinh', S.o.hinh, [['1', 'Có hình'], ['0', 'Không hình']]) +
        (ev ? '<span class="pop5-lb">Kiểu số</span><div class="pop5-kv" data-g="kieu">' + KIEU.map(x => '<button type="button" data-o="kieu" data-v="' + x[0] + '" class="' + (S.o.kieu === x[0] ? 'on' : '') + '" aria-pressed="' + (S.o.kieu === x[0]) + '"><span data-hinh="' + x[0] + '"></span>' + x[1] + '</button>').join('') + '</div>' : '');
      if (ev) try { await napFont(); KIEU.forEach(x => { const h = q('[data-hinh=' + x[0] + ']'), o = { loai: 'ev', evTd: TDE[0], evDang: 'gach', kieu: x[0], kho: 'a5', giayIn: 'a4', giay: VANG }; if (h && !h.firstChild) h.appendChild(anh1({ ten: 'Máy lạnh Inverter 1 HP', cu: 14990000, moi: 11990000 }, o, xep(o), 460)); }); } catch (e) {}
    };
    const ds = () => { q('#ppL').innerHTML = S.ds.length ? S.ds.map(dongHtml).join('') : '<div class="a3-empty">Chưa có sản phẩm. Chụp ảnh bảng giá, chọn file Excel hoặc bấm Thêm dòng.</div>'; q('#ppX').hidden = !S.ds.length; dem(); };
    const dem = () => { const n = L0().length, X = xep(S.o), t = Math.ceil(n / X.n); q('#ppD').textContent = S.ds.length ? S.ds.length + ' sản phẩm · ' + n + ' popup' : ''; const b = q('[data-x=chinh]'), k = n ? ' · ' + n + ' popup · ' + t + ' tờ ' + S.o.giayIn.toUpperCase() : ''; if (b.dataset.ban) return; b.innerHTML = ic('print') + '<span>' + (phone() ? 'In' : 'In ngay') + k + '</span>'; b.disabled = !n; q('[data-x=tep]').disabled = !n; };
    const xem = async () => {
      clearTimeout(hen); const X = xep(S.o), L = L0(), t = Math.max(1, Math.ceil(L.length / X.n)); tr = Math.min(tr, t - 1); const mau = !L.length, tg = mau ? [{ ten: 'Tên sản phẩm', cu: 1690000, moi: laEv(S.o) ? 990000 : 930000, tr: 0, ky: 6, n: 1 }] : L.slice(tr * X.n, (tr + 1) * X.n), du = mau ? 0 : t * X.n - L.length;
      try { await napFont(); } catch (e) { q('#ppV').innerHTML = '<p>' + esc(e.message) + '</p>'; return; } if (!q('#ppV')) return;
      const cv = anhTo(tg, Object.assign({}, S.o, { giay: VANG }), X, Math.min(1500, Math.max(900, (q('#ppV').clientWidth || 380) * 2.6))); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Bản in thử');
      q('#ppV').innerHTML = '<div class="h"><span>' + (mau ? 'Hình mẫu' : 'Tờ ' + (tr + 1) + ' / ' + t) + ' · ' + X.n + ' popup ' + KHO[S.o.kho].n + ' trên giấy ' + S.o.giayIn.toUpperCase() + '</span>' + (t > 1 ? '<div><button type="button" data-tr="-1" aria-label="Tờ trước"' + (tr ? '' : ' disabled') + '>' + ic('chev') + '</button><button type="button" data-tr="1" aria-label="Tờ sau"' + (tr < t - 1 ? '' : ' disabled') + '>' + ic('chev') + '</button></div>' : '') + '</div>'; q('#ppV').appendChild(cv);
      q('#ppV').insertAdjacentHTML('beforeend', '<p>Chạm vào popup để xem to.' + (du ? ' Tờ cuối còn trống ' + du + ' ô, tăng số tờ để đỡ phí giấy.' : '') + '</p>');
      cv.onclick = e => { const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / r.width * X.cot) + Math.floor((e.clientY - r.top) / r.height * X.hang) * X.cot; if (!tg[i]) return; const z = A().sheet({ title: 'Popup ' + KHO[S.o.kho].n, full: false, html: '<div style="padding-bottom:12px"></div>' }), v = anh1(tg[i], Object.assign({}, S.o, { giay: VANG }), X, 1400); v.style.cssText = 'display:block;max-width:100%;max-height:66vh;margin:0 auto;border-radius:4px'; z.body.firstChild.appendChild(v); };
    };
    const doi = () => { luu(); dem(); clearTimeout(hen); hen = setTimeout(xem, 250); };
    const them = (l, x) => { l.forEach(p => S.ds.push(Object.assign({ ten: '', cu: 0, moi: 0, gc: '', tr: 0, th: 0, ky: 6, n: 1 }, p, x ? { xem: 1 } : {}))); luu(); if (VE) VE(); };   // đóng màn lúc máy còn đọc ảnh thì vẫn vào danh sách
    s.body.innerHTML = '<div class="qs-h" style="margin-top:4px"><h3>1 · Nhập sản phẩm</h3></div><div class="a3c" id="ppN"></div><div class="qs-h"><h3>2 · Thiết lập</h3></div><div class="a3c"><div id="ppLo"></div><div id="ppK" style="margin-top:14px"></div>' +
      '<div id="ppGcW"><label class="pop5-lb" for="ppGc" style="margin-top:14px">Ghi chú chung (trống thì không in)</label><input class="a3-in" id="ppGc" maxlength="80" placeholder="VD: Trả chậm 0% · Số lượng có hạn" value="' + esc(S.o.gc) + '"></div><label class="pop5-lb" for="ppTg">Thời gian áp dụng (trống thì in ngày in)</label><input class="a3-in" id="ppTg" maxlength="40" placeholder="VD: 24/12 – 27/12/2026" value="' + esc(S.o.tg) + '"></div>' +
      '<div class="qs-h"><h3>3 · Danh sách</h3><span class="a3-mu" id="ppD"></span></div><div class="qs-c" id="ppL"></div><div class="qs-2"><button type="button" class="a3-btn sec" data-x="them">' + ic('plus') + 'Thêm dòng</button><button type="button" class="a3-btn sec" data-x="het" id="ppX" style="color:var(--a-red)">Xoá hết</button></div>' +
      '<div class="qs-h"><h3>4 · Bản in thử</h3></div><div class="pop5-pv" id="ppV"><div class="sk" style="height:220px"></div></div>' + '<div class="qs-h"><h3>5 · ' + (phone() ? 'Wi‑Fi để in' : 'Máy in') + '</h3></div><div class="qs-c" id="ppM"></div><p class="qs-sm" id="ppH"></p><div class="pop5-ft"><button type="button" class="a3-btn" data-x="chinh"></button><button type="button" class="a3-btn sec" data-x="tep"><span>PDF</span></button></div>';
    const may = () => {
      if (!q('#ppM')) return; q('#ppM').innerHTML = phone() ? wfHtml() : '<div class="pop5-m"><div><span class="w">' + ic('print') + '</span><span class="c"><b>Máy in của máy tính này</b><small>Mở hộp thoại in của trình duyệt</small></span></div></div>';
      q('#ppH').textContent = (phone() ? 'Dùng 4G, 5G thì không thấy máy in, phải nối Wi‑Fi ' + tenWf() + ' trước. Bỏ giấy vàng vào máy in rồi bấm In.' : 'Bỏ giấy vàng vào máy in, chọn đúng khổ giấy, tỉ lệ 100%.') + ' Tờ có nhiều popup thì cắt theo nét đứt.';
    };
    VE = ve; nhap(); loai(); kho(); ds(); may(); dem(); xem(); if (phone()) napWf().then(may, () => {});

    s.body.addEventListener('input', e => {
      const t = e.target, r = t.closest('[data-i]'); if (t.id === 'ppTd') { const k = laEv(S.o) ? 'evTd' : 'td'; S.o[k] = t.value.toUpperCase(); q('[data-g=' + k + ']').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S.o[k])); return doi(); } if (t.id === 'ppGc') { S.o.gc = t.value; return doi(); } if (t.id === 'ppTg') { S.o.tg = t.value; return doi(); }
      if (!r || !t.dataset.k) return; const p = S.ds[+r.dataset.i], k = t.dataset.k; p[k] = /^(ten|gc|h)$/.test(k) ? t.value : num(t.value); if (k === 'ten') { const h = r.querySelector('[data-k=h]'); if (h) h.options[0].textContent = tuNhan(p); } if (/^(cu|moi|tr|ky)$/.test(k)) { const th = r.querySelector('[data-k=th]'); if (th) th.placeholder = dot(thang(Object.assign({}, p, { th: 0 }))); } r.querySelector('[data-canh]').innerHTML = canh(p, dangO(S.o)); doi();
    });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const r = b.closest('[data-i]'), i = r ? +r.dataset.i : -1, p = S.ds[i], x = b.dataset.x;
      if (b.dataset.tab) { tab = b.dataset.tab; return nhap(); } if (b.dataset.tr) { tr += +b.dataset.tr; return xem(); }
      if (b.dataset.o) { const k = b.dataset.o, v = b.dataset.v; S.o[k] = v; if (k === 'loai') { if (laEv(S.o) && !KEV.includes(S.o.kho)) S.o.kho = S.o.kho === 'a8' ? 'a7' : 'a5'; if (!laEv(S.o)) S.o.dang2 = KHO[S.o.kho].d; tr = 0; loai(); kho(); ds(); } if (k === 'td' || k === 'evTd') q('#ppTd').value = v; if (k === 'evDang' || k === 'hinh') ds(); if (k === 'dang') { const m = TD.map(y => y.toUpperCase()); if (v === 'tc' && m.includes(S.o.td)) S.o.td = 'TRẢ CHẬM 0%'; else if (v !== 'tc' && S.o.td === 'TRẢ CHẬM 0%') S.o.td = m[0]; q('#ppTd').value = S.o.td; ds(); } s.body.querySelectorAll('[data-g]').forEach(g => g.querySelectorAll('button').forEach(y => y.classList.toggle('on', y.dataset.v === S.o[g.dataset.g]))); if (k === 'kho') { S.o.dang2 = KHO[v].d; if (v === 'a4') S.o.giayIn = 'a4'; } if (k === 'giayIn' && v === 'a5' && S.o.kho === 'a4') { S.o.kho = 'a5'; S.o.dang2 = KHO.a5.d; toast('Giấy A5 không in được popup A4, đã chuyển sang popup A5'); } if (/kho|giayIn|dang2/.test(k)) { tr = 0; kho(); } luu(); dem(); return xem(); }
      if (x === 'cong' || x === 'tru') { p.n = Math.max(1, Math.min(99, p.n + (x === 'cong' ? 1 : -1))); r.querySelector('.pop5-st b').textContent = p.n; return doi(); } if (x === 'dung') { delete p.xem; r.querySelector('[data-canh]').innerHTML = canh(p, dangO(S.o)); return luu(); } if (x === 'xoa') { S.ds.splice(i, 1); luu(); ds(); return xem(); }
      if (x === 'them') { them([{}]); const l = q('#ppL').querySelectorAll('[data-k=ten]'); if (l.length) l[l.length - 1].focus(); return; } if (x === 'het') { if (await window.ask({ t: 'Xoá hết danh sách?', d: S.ds.length + ' sản phẩm đang có sẽ bị xoá.', ok: 'Xoá hết' })) { S.ds = []; luu(); ds(); xem(); } return; }
      if (x === 'chu') { const l = tuChu(q('#ppT').value), g = l.filter(y => y.moi).length; if (!l.length) return toast('Chưa có dòng nào', 'err'); q('#ppT').value = ''; them(l); return toast('Đã thêm ' + l.length + ' sản phẩm' + (g < l.length ? ', ' + (l.length - g) + ' dòng chưa thấy giá' : '')); }
      if (x === 'anh' || x === 'xls') return chon(x, b); if (x === 'chinh') return xuat(phone() ? 'dt' : 'in', b); if (x === 'tep') return xuat('pdf', b); if (b.dataset.wf === 'chep') return chepWf(); if (b.dataset.wf === 'sua') return suaWf(may);
    });
    function chon(k, b) {
      const f = document.createElement('input'); f.type = 'file'; f.hidden = true; f.accept = k === 'anh' ? 'image/*' : '.xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv'; f.multiple = k === 'anh'; document.body.appendChild(f);   // iPhone: ô chọn phải nằm trong trang
      f.oncancel = () => { tam(); f.remove(); };
      f.onchange = async () => {
        tam(); const F0 = [...f.files]; f.remove(); if (!F0.length) return; const sm = b.querySelector('small'), cu = sm.textContent; b.disabled = true; let n = 0, er = '', loi2 = '';
        try {
          if (k === 'xls') { sm.textContent = 'Đang đọc ' + F0[0].name; const l = await docFile(F0[0]); if (!l.length) throw new Error('Không thấy dòng nào có tên và giá trong file này.'); n = l.length; them(l); }
          else { if (F0.length > 20) toast('Mỗi lần đọc tối đa 20 ảnh, máy đọc 20 ảnh đầu'); const l = F0.slice(0, 20), hong = []; for (let i = 0; i < l.length; i++) { sm.textContent = 'Đang đọc ảnh ' + (i + 1) + '/' + l.length + ', chờ chút'; try { const o = await J('/api/popup/doc', { img: await window.compress(l[i], 2000, .85) }); if (o.sp.length) { n += o.sp.length; them(o.sp, true); } else hong.push(i + 1); } catch (x) { er = x.message; hong.push(i + 1); } } if (!n) throw new Error(er || 'Không thấy sản phẩm có giá trong ảnh. Chụp gần và rõ hơn nhé.'); loi2 = hong.length ? 'Chưa đọc được ảnh số ' + hong.join(', ') + ' (theo thứ tự chọn)' + (er ? ': ' + er : '. Chụp gần và rõ hơn nhé.') : ''; }
          toast('Đã thêm ' + n + ' sản phẩm' + (k === 'anh' ? ', nhớ so lại giá' : '')); if (loi2) toast(loi2, 'err');
        } catch (x) { toast(x.message, 'err'); } finally { b.disabled = false; sm.textContent = cu; }
      };
      if (k === 'anh') tam(1); f.click();
    }
    async function guiFile(f) {
      if (phone() && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e && e.name === 'NotAllowedError') toast('File đã xong, bấm lại nút vừa rồi để gửi'); else if (!e || e.name !== 'AbortError') throw e; } return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Đã tải file PDF'); return true;
    }
    function inFile(f) {
      const u = URL.createObjectURL(f), mo = () => { if (!window.open(u)) toast('Trình duyệt chặn cửa sổ mới, dùng nút Tải PDF nhé', 'err'); }; if (!window.chrome) return mo();
      const old = document.getElementById('pop5in'); if (old) old.remove(); const g = document.createElement('iframe'); g.id = 'pop5in'; g.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0'; let xong = 0; setTimeout(() => { if (!xong) mo(); }, 5000);   // trình duyệt tắt xem PDF thì khung không bao giờ tải xong
      g.onload = () => setTimeout(() => { xong = 1; try { g.contentWindow.focus(); g.contentWindow.print(); } catch (e) { mo(); } }, 300); g.src = u; document.body.appendChild(g);
    }
    const tepPdf = async (L, noi) => new File([await dung(L, S.o, noi)], (laEv(S.o) ? 'Event ' : 'Popup ') + KHO[S.o.kho].n + ' ' + homNay().slice(0, 5).replace('/', '-') + ' (' + L.length + ').pdf', { type: 'application/pdf' });
    async function xuat(x, b) {
      if (b.dataset.ban) return; const D = dangO(S.o), xau = S.ds.map((p, i) => [i, loi(p, D)]).filter(y => y[1]), chua = S.ds.filter(p => p.xem && !loi(p, D)).length;
      if (!FILE || x === 'dt') {
        if (chua) { if (!await window.ask({ t: 'Đã so lại giá chưa?', d: chua + ' sản phẩm máy đọc từ ảnh chưa được xác nhận. So lại với bảng giá gốc kẻo dán nhầm giá.', ok: 'Đã so đúng' })) return; S.ds.forEach(p => { if (!loi(p, D)) delete p.xem; }); luu(); ds(); }
        if (xau.length && !await window.ask({ t: xau.length + ' dòng chưa in được', d: xau.slice(0, 4).map(y => 'Dòng ' + (y[0] + 1) + ': ' + y[1]).join('. ') + '. Bỏ qua các dòng này và in phần còn lại?', ok: 'In phần còn lại' })) return;
      }
      const L = L0(), X = xep(S.o), t = Math.ceil(L.length / X.n); if (!L.length) return; if (t > 40) return toast('Mỗi lần tối đa 40 tờ, bớt số tờ nhé', 'err');
      b.dataset.ban = 1; b.disabled = true; const sp = b.querySelector('span'), noi = m => { if (sp) sp.textContent = m; };
      try {
        if (x === 'dt') return bangIn(L, t);
        if (!FILE) { const luc = JSON.stringify(S), f = await tepPdf(L, (i, k) => noi(b.dataset.x === 'tep' ? i + '/' + k : 'Đang dựng tờ ' + i + '/' + k)); if (luc !== JSON.stringify(S)) return toast('Danh sách vừa đổi, bấm lại để dựng file mới'); FILE = f; }
        const l0 = JSON.stringify(S.ds); if (x === 'in') { inFile(FILE); DAIN = l0; } else if (await guiFile(FILE)) DAIN = l0;
      } catch (e) { toast(e.message || 'Chưa dựng được file PDF', 'err'); } finally { delete b.dataset.ban; b.disabled = false; if (b.dataset.x === 'tep') noi('PDF'); dem(); }
    }
    /** Điện thoại: bắt nối đúng Wi‑Fi rồi mới mở bảng in. Dựng sẵn các tờ trong lúc người dùng đi nối; bấm nút là gọi bảng in ngay, chờ lâu thì iPhone chặn */
    function bangIn(L, t) {
      const l0 = JSON.stringify(S.ds), o = Object.assign({}, S.o), W = tenWf(); let san = 0, moc = null, tat = false, daMo = false, tepDang = false; tam(1);
      const g = A().sheet({ title: 'Nối Wi‑Fi rồi in', full: false, html: '<div class="pop5-w r" data-g4 hidden style="margin:0 0 12px"><span>Máy đang dùng 4G / 5G, chưa in được</span></div><div class="qs-c" data-wl></div><div class="a3c"><ol class="pop5-ol"><li>Vào Cài đặt › Wi‑Fi, chọn <b>' + W + '</b>.</li><li>Quay lại đây, bấm nút bên dưới.</li><li data-b3>Chọn máy in <b>Brother</b>, khổ giấy <b>' + o.giayIn.toUpperCase() + '</b>, rồi bấm In.</li></ol></div><button type="button" class="a3-btn" data-wf="in" disabled>' + ic('print') + '<span>Đang dựng bản in</span></button><p class="pop5-hu" style="margin-top:12px">Bảng in không hiện hoặc in bị lệch: dùng file PDF.</p><button type="button" class="a3-btn sec" data-wf="kt" style="margin-bottom:10px">Không thấy máy in?</button><button type="button" class="a3-btn sec" data-wf="tep"><span>Mở file PDF, chọn In</span></button>',
        onClose: () => { tat = true; tam(); if (mang && mang.removeEventListener) mang.removeEventListener('change', ve4g); setTimeout(() => donIn(moc), 60000); } });
      const w = x => g.body.querySelector(x), nut = w('[data-wf=in]'), chu = m => { nut.querySelector('span').textContent = m; }, veW = () => { w('[data-wl]').innerHTML = wfHtml(); };
      const ve4g = () => { const c = dung4g(); w('[data-g4]').hidden = !c; nut.disabled = !san || c; }; if (mang && mang.addEventListener) mang.addEventListener('change', ve4g);
      veW(); napWf().then(veW, () => {}); ve4g();
      /* Lần 2 trên iPhone: dựng sẵn file PDF để bấm là mở bảng chia sẻ ngay */
      const sangTep = async chuN => { nut.disabled = true; w('[data-b3]').innerHTML = 'Kéo xuống chọn <b>In</b>, chọn máy in <b>Brother</b>, khổ giấy <b>' + o.giayIn.toUpperCase() + '</b>.'; w('.pop5-hu').textContent = 'iPhone chỉ mở thẳng bảng in được lần đầu, từ lần sau đi bằng file PDF.'; w('[data-wf=tep]').hidden = true; chu('Đang dựng bản in');
        try { if (!FILE) FILE = await tepPdf(L, (i, k) => { if (!tat) chu('Đang dựng tờ ' + i + '/' + k); }); } catch (e) { if (!tat) toast(e.message || 'Chưa dựng được file PDF', 'err'); } if (tat) return; san = 1; chu(chuN); ve4g(); };
      if (hetIn()) sangTep('Đã nối ' + W + ', mở bản in'); else (async () => {
        try {
          if (t > 10) throw 0; const T = await dungAnh(L, o, (i, k) => { if (!tat) chu('Đang dựng tờ ' + i + '/' + k); }); if (!T) throw 0; if (tat) return;
          moc = await datIn(T, o.giayIn); if (tat) return donIn(moc); san = 1; chu('Đã nối ' + W + ', mở bảng in'); ve4g();
        } catch (e) { if (tat) return; if (e && /font chữ/.test(e.message)) { chu('Chưa dựng được bản in'); return toast(e.message, 'err'); } nut.hidden = true; w('[data-wf=tep]').classList.remove('sec'); w('.pop5-hu').textContent = (t > 10 ? 'Bản in ' + t + ' tờ, nhiều hơn 10 tờ nên đi bằng file PDF.' : 'Máy này không mở thẳng bảng in được.') + ' Nối Wi‑Fi xong bấm nút dưới, kéo xuống chọn In.'; }   // nhiều tờ quá thì ảnh nặng, iPhone dễ tự tải lại trang
      })();
      g.body.addEventListener('click', async e => {
        const b = e.target.closest('[data-wf]'); if (!b || b.disabled) return; const k = b.dataset.wf; if (k === 'chep') return chepWf(); if (k === 'sua') return suaWf(() => { veW(); may(); });
        if (k === 'in' && hetIn()) return moTep(b);
        if (k === 'in') { if (KHUNG !== moc) return; DAIN = l0; try { window.print(); DA_IN = true; } catch (er) { toast('Máy không mở được bảng in, dùng nút Mở file PDF nhé', 'err'); } if (hetIn()) return sangTep('Mở lại bản in'); if (!daMo) { daMo = true; chu('Mở lại bảng in'); } return; }
        if (k === 'kt') return khongThay(o.giayIn, moTep); if (k === 'tep') return moTep(b);
      });
      async function moTep(b) {
        if (tepDang) return; tepDang = true; b.disabled = true; const sp = b.querySelector('span'), cu = sp.textContent;
        try { if (!FILE) FILE = await tepPdf(L, (i, n) => { sp.textContent = 'Đang dựng tờ ' + i + '/' + n; }); if (await guiFile(FILE)) DAIN = l0; } catch (er) { toast(er.message || 'Chưa dựng được file PDF', 'err'); } tepDang = false; b.disabled = false; sp.textContent = cu;
      }
    }
  }
  window.POP5 = { open, con, _t: { tien, tuBang, tuChu, docFile, docXlsx, xep, anhTo, anh1, trangBit, pdf, dung, dungAnh, datIn, napFont, VANG } };
})();
