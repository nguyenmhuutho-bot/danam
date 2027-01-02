/* Ảnh gửi LINE của Bán hàng PG theo đúng giao diện app (4.117.0): đè các hàm canvas… của pg/gas/Index.html, KHÔNG sửa tệp đó.
   Khung giống copyhinh.js: nền xám nhạt, đầu xanh đậm bo góc, dòng phụ vàng, nội dung trong thẻ trắng. Luôn nền sáng.
   Nạp ở cuối mount() của pgs.html, dùng chung biến với trang (S, tien, dm, THU, mauCua, cat, oTron, F, CH). */
(function () {
  const M = { nen: '#F2F4F8', the: '#fff', xanh: '#0B1B3F', xanh2: '#1E3A78', nhat: '#E6E9F0', chip: '#F2F4F8', vang: '#F2C94C', mo: '#5B6880', ke: '#E6E9F0', ray: '#EDEFF4' };
  Object.assign(CH, { brand: M.xanh, brand2: M.xanh2, soft: M.nhat, text: M.xanh, muted: M.mo, line: M.ke, bg: M.chip });
  const LE = 14, IN = 16, HANG = ['#D9A000', '#8A94A6', '#B8692E'];   // lề ngoài, lề trong thẻ, màu huy chương
  // tải sẵn chữ tiêu đề để lúc bấm khỏi chờ (iPhone chỉ cho chép ảnh ngay sau khi chạm)
  const bs = document.createElement('link'); bs.rel = 'stylesheet'; bs.href = 'https://fonts.googleapis.com/css2?family=Big+Shoulders:wght@800&display=swap';
  bs.onload = () => { try { document.fonts.load('800 28px "Big Shoulders"', 'Xếp hạng Tổng kết 0123'); [500, 600, 700, 800].forEach(w => document.fonts.load(w + ' 14px "Be Vietnam Pro"', 'Xếp hạng Đơn 0123')); } catch (e) {} };
  document.head.appendChild(bs);

  /** Vẽ 2 lượt: lượt 1 đo chiều cao (ve trả về y cuối), lượt 2 vẽ thật */
  function tao(w, ve) {
    const nhap = document.createElement('canvas').getContext('2d'); nhap.textBaseline = 'middle';
    return taoCanvas(w, Math.ceil(ve(nhap)), x => { x.fillStyle = M.nen; x.fillRect(0, 0, w, 9999); ve(x); });
  }
  function dau(x, w, ten, tk, phu) {
    if (phu) { F(x, 17, 800); x.fillText(ten, LE + 4, 14); return 32; }
    const n = new Date(), p = v => String(v).padStart(2, '0');
    oTron(x, LE, LE, w - LE * 2, 72, 16, M.xanh);
    x.font = '800 28px "Big Shoulders","Be Vietnam Pro",sans-serif'; x.fillStyle = '#fff'; x.fillText(ten, LE + IN, LE + 27);
    F(x, 13, 600, M.vang); x.fillText(`${CH.ten} · ${khoangNgay(tk)} · lúc ${p(n.getHours())}:${p(n.getMinutes())}`, LE + IN, LE + 53);
    return LE + 72 + 12;
  }
  /** Thẻ trắng: ve(y) vẽ ruột, trả về y cuối; trả về y dưới thẻ */
  function the(x, w, y, ve) {
    const nhap = document.createElement('canvas').getContext('2d'); nhap.textBaseline = 'middle';
    const y2 = ve(nhap, y + 14) + 14; oTron(x, LE, y, w - LE * 2, y2 - y, 16, M.the); ve(x, y + 14); return y2 + LE;
  }
  const phai = (x, t, X, y) => { x.textAlign = 'right'; x.fillText(t, X, y); x.textAlign = 'left'; };
  const giua = (x, t, X, y) => { x.textAlign = 'center'; x.fillText(t, X, y); x.textAlign = 'left'; };
  const ke = (x, w, y) => { x.fillStyle = M.ke; x.fillRect(LE + IN, y, w - (LE + IN) * 2, 1); };
  const trong = (x, y, t) => { F(x, 14, 500, M.mo); x.fillText(t, LE + IN, y + 12); return y + 24; };
  function thanh(x, X, y, w, tyLe) {
    oTron(x, X, y, w, 7, 3.5, M.ray);
    if (tyLe <= 0) return;
    const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, M.xanh); g.addColorStop(1, M.xanh2);
    oTron(x, X, y, Math.max(7, w * Math.min(1, tyLe)), 7, 3.5, g);
  }
  function net(x, mau, X, y, co, day, hinh) {
    x.save(); x.translate(X, y); x.scale(co / 24, co / 24); x.strokeStyle = mau; x.lineWidth = day; x.lineCap = x.lineJoin = 'round';
    hinh(x); x.restore();
  }
  const huyChuong = (x, mau, X, y) => net(x, mau, X, y, 32, 2.2, c => { c.beginPath(); c.arc(12, 15, 6, 0, 7); c.stroke(); c.stroke(new Path2D('M8.5 10 6 3h4l2 5M15.5 10 18 3h-4l-1.4 3.5')); });
  const nguoi = (x, X, y) => net(x, M.xanh, X, y, 16, 2.2, c => { c.beginPath(); c.arc(12, 8, 4, 0, 7); c.stroke(); c.stroke(new Path2D('M4 21a8 8 0 0 1 16 0')); });
  const soTT = (x, i, X, y) => { x.font = '800 20px "Big Shoulders","Be Vietnam Pro",sans-serif'; x.fillStyle = M.mo; giua(x, i, X, y); };

  window.canvasXepHang = (tk, W, phu) => { const w = W || 560; return tao(w, x => the(x, w, dau(x, w, 'Xếp hạng PG', tk, phu), (x, y) => {
    const B = tk.bang, X = LE + IN + 46, R = w - LE - IN, max = B.length ? B[0].tong : 1;
    if (!B.length) return trong(x, y, 'Chưa có đơn trong kỳ này');
    B.forEach((r, i) => {
      if (i) { ke(x, w, y + 13); y += 27; }
      const y0 = y;
      F(x, 19, 800); const so = tien(r.tong), rs = x.measureText(so).width; phai(x, so, R, y + 11);
      x.fillStyle = mauCua(r.pg); x.beginPath(); x.arc(X + 5, y + 11, 5, 0, 7); x.fill();
      F(x, 17, 700); x.fillText(cat(x, r.pg, R - X - rs - 32), X + 17, y + 11);
      F(x, 13, 500, M.mo); const s = `${r.soDon} đơn · ${r.slThem} SP kèm · ${r.tyLeThem} SP kèm/đơn`; x.fillText(s, X, y + 35);
      if (r.phanTram !== null) {
        const p = r.phanTram, c = p >= 100 ? [M.nhat, M.xanh] : p >= 50 ? [CH.yelSoft, CH.yel] : [CH.redSoft, CH.red], sx = X + x.measureText(s).width + 8;
        F(x, 12, 700); const tw = x.measureText(p + '% CT').width + 18;
        oTron(x, sx, y + 24.5, tw, 21, 10.5, c[0]); F(x, 12, 700, c[1]); x.fillText(p + '% CT', sx + 9, y + 35.5);
      }
      F(x, 13, 500, M.mo); x.fillText(cat(x, `Chính ${tien(r.chinh)} · Kèm ${tien(r.them)}${r.chiTieu ? ' · CT ' + tien(r.chiTieu) : ''}`, R - X), X, y + 56);
      y += 70;
      if (r.nvBan.length) {
        nguoi(x, X, y + 3); let cx = X + 23;
        r.nvBan.forEach(n => {
          const t = n.ten + ' · ' + n.sl; F(x, 12.5, 600); const tw = x.measureText(t).width + 18;
          if (cx + tw > R && cx > X + 23) { cx = X + 23; y += 27; }
          oTron(x, cx, y, tw, 22, 11, M.chip); F(x, 12.5, 600); x.fillText(t, cx + 9, y + 11.5); cx += tw + 6;
        });
        y += 31;
      }
      thanh(x, X, y, R - X, r.chiTieu ? Math.max(.03, r.phanTram / 100) : Math.max(.03, r.tong / (max || 1))); y += 7;
      if (HANG[i]) huyChuong(x, HANG[i], LE + IN, (y0 + y) / 2 - 16); else soTT(x, i + 1, LE + IN + 16, (y0 + y) / 2);
    });
    return y;
  })); };

  window.canvasTop = tk => { const w = 560, dt = S.topSort === 'dt'; return tao(w, x => the(x, w, dau(x, w, 'Top sản phẩm bán chạy' + (dt ? ' (doanh thu)' : ''), tk), (x, y) => {
    const ds = tk.topSP.slice().sort((a, b) => dt ? b.dt - a.dt : (b.sl - a.sl || b.dt - a.dt)).slice(0, 10), X = LE + IN + 40, R = w - LE - IN, gt = r => dt ? r.dt : r.sl;
    if (!ds.length) return trong(x, y, 'Chưa có sản phẩm');
    ds.forEach((r, i) => {
      if (i) { ke(x, w, y + 11); y += 23; }
      soTT(x, i + 1, LE + IN + 12, y + 26);
      F(x, 15.5, 800); const so = dt ? tien(r.dt) : r.sl + ' SP', rs = x.measureText(so).width; phai(x, so, R, y + 10);
      F(x, 15, 700); x.fillText(cat(x, r.ten, R - X - rs - 14), X, y + 10);
      F(x, 12.5, 500, M.mo); x.fillText(`${r.nhom || 'Khác'} · ${r.chinh} chính · ${r.sl - r.chinh} kèm`, X, y + 31); phai(x, dt ? r.sl + ' SP' : tien(r.dt), R, y + 31);
      thanh(x, X, y + 45, R - X, Math.max(.03, gt(r) / (gt(ds[0]) || 1))); y += 52;
    });
    return y;
  })); };

  window.canvasNhom = tk => { const w = 560; return tao(w, x => the(x, w, dau(x, w, 'Bán thêm theo nhóm hàng', tk), (x, y) => {
    const ds = Object.entries(tk.nhomTong).sort((a, b) => b[1] - a[1]), tong = ds.reduce((s, d) => s + d[1], 0), X = LE + IN, R = w - LE - IN;
    if (!ds.length) return trong(x, y, 'Chưa có sản phẩm bán thêm');
    ds.forEach(([n, v], i) => {
      if (i) y += 16;
      F(x, 15, 700); x.fillText(cat(x, n, 270), X, y + 10); F(x, 15, 800); phai(x, tien(v), R - 48, y + 10);
      F(x, 12.5, 600, M.mo); phai(x, Math.round(v / (tong || 1) * 100) + '%', R, y + 10);
      thanh(x, X, y + 26, R - X, Math.max(.03, v / (ds[0][1] || 1))); y += 33;
    });
    return y;
  })); };

  const caKy_ = tk => !(tk.soNgay === 1 && tk.den === tk.homNay) ? tk.chuaCo.filter(p => !tk.baoDong.some(b => b.pg === p)) : [];
  /** Khối đỏ nhạt: tiêu đề + tên từng PG dạng viên, tự xuống dòng */
  function khoiDo(x, w, y, ten, ds) {
    const ve = (x, y) => {
      F(x, 14, 800, CH.red); x.fillText(ten, LE + IN, y + 8); y += 26; let cx = LE + IN;
      ds.forEach(t => {
        F(x, 14, 600); const tw = Math.min(x.measureText(t).width, w - (LE + IN) * 2 - 24) + 24;
        if (cx + tw > w - LE - IN && cx > LE + IN) { cx = LE + IN; y += 36; }
        oTron(x, cx, y, tw, 29, 14.5, '#fff'); F(x, 14, 600); x.fillText(cat(x, t, tw - 23), cx + 12, y + 15); cx += tw + 7;
      });
      return y + 29;
    };
    const nhap = document.createElement('canvas').getContext('2d'), y2 = ve(nhap, y + 14) + 14;
    oTron(x, LE, y, w - LE * 2, y2 - y, 16, '#FFE4E8'); ve(x, y + 14); return y2 + LE;
  }
  function khoiChua(x, w, y, tk) {
    const ck = caKy_(tk);
    if (tk.baoDong.length) y = khoiDo(x, w, y, `Hôm nay chưa có đơn (${tk.baoDong.length})`, tk.baoDong.map(b => b.pg + (b.ca ? ' · ' + b.ca : '')));
    if (ck.length) y = khoiDo(x, w, y, `Cả kỳ chưa có đơn (${ck.length})`, ck);
    return y;
  }
  window.canvasBaoDong = tk => { const w = 560; return tao(w, x => {
    let y = khoiChua(x, w, dau(x, w, 'Nhắc nhập đơn báo cáo', tk), tk);
    if (tk.nghiHomNay.length) {   // dài thì xuống dòng, không cắt tên
      F(x, 12.5, 500, M.mo); let d = 'Không có ca hôm nay: ';
      tk.nghiHomNay.forEach((n, i) => { const t = `${n.pg} (${n.ca})` + (i < tk.nghiHomNay.length - 1 ? ', ' : ''); if (x.measureText(d + t).width > w - LE * 2 - 8) { x.fillText(d, LE + 4, y + 6); y += 20; d = ''; } d += t; });
      x.fillText(d, LE + 4, y + 6); y += 28;
    }
    return y;
  }); };

  window.canvasTomTat = (tk, w) => tao(w, x => {
    let y = dau(x, w, 'Tổng kết bán hàng PG', tk); const kt = tk.kyTruoc, g = 10, W = w - LE * 2, a = Math.round((W - g * 2) * .46), b = (W - g * 2 - a) / 2;
    const ss = (n, t) => !t ? ['Kỳ trước: 0', M.mo] : n >= t ? [`▲ ${Math.round((n - t) / t * 100)}% so kỳ trước`, '#0B7A4B'] : [`▼ ${Math.round((t - n) / t * 100)}% so kỳ trước`, CH.red];
    [['Doanh thu', tien(tk.tongAll), ss(tk.tongAll, kt.tong), LE, a], ['Số đơn', tk.soDon, ss(tk.soDon, kt.soDon), LE + a + g, b], ['SP bán kèm', tk.slThem, ss(tk.slThem, kt.slThem), LE + a + b + g * 2, b]].forEach(([t, v, s, X, cw]) => {
      oTron(x, X, y, cw, 92, 16, M.the); F(x, 12.5, 600, M.mo); x.fillText(t, X + 14, y + 19);
      x.font = '800 30px "Big Shoulders","Be Vietnam Pro",sans-serif'; x.fillStyle = M.xanh; x.fillText(cat(x, v, cw - 24), X + 14, y + 47);
      F(x, 11.5, 700, s[1]); x.fillText(cat(x, s[0], cw - 22), X + 14, y + 74);
    });
    y += 92 + 12;
    if (tk.tongCT) y = the(x, w, y, (x, y) => {
      const p = tk.tongAll / tk.tongCT; F(x, 14, 600); x.fillText('Chỉ tiêu ' + tien(tk.tongCT), LE + IN, y + 8); F(x, 14, 800);
      phai(x, 'Đạt ' + (p < 1 ? Math.min(99, Math.round(p * 100)) : Math.round(p * 100)) + '%', w - LE - IN, y + 8); thanh(x, LE + IN, y + 25, w - (LE + IN) * 2, p); return y + 32;
    });
    return khoiChua(x, w, y, tk);
  });

  window.canvasLich = (L, W, phu) => {
    const nW = 112, cW = 32, cH = 30, gap = 4, sW = 48, X0 = LE + IN + nW, w = Math.max(W || 420, X0 + L.ngay.length * (cW + gap) + sW + IN + LE);
    const mau = { co: [M.xanh, null, '#fff'], thieu: [CH.redSoft, CH.red, CH.red], nay: [CH.yelSoft, CH.yelLine, CH.yel], off: [M.chip, null, M.mo], sau: [null, null, M.mo] };
    const kh = { co: o => o.d, thieu: () => '✕', nay: () => '!', off: () => '–', sau: () => '' }, sx = X0 + L.ngay.length * (cW + gap) + sW / 2;
    return tao(w, x => the(x, w, dau(x, w, 'Lịch theo dõi cập nhật', L, phu), (x, y) => {
      L.ngay.forEach((d, i) => {
        const t = new Date(d + 'T00:00:00').getDay(), nay = d === L.homNay, X = X0 + i * (cW + gap), cx = X + cW / 2;
        if (nay) oTron(x, X, y - 4, cW, 36, 8, M.nhat);
        F(x, 10.5, 600, nay ? M.xanh : t === 0 ? CH.red : M.mo); giua(x, THU[t], cx, y + 5); F(x, 12.5, 700, t === 0 && !nay ? CH.red : M.xanh); giua(x, d.slice(8), cx, y + 21);
      });
      F(x, 11, 600, M.mo); giua(x, 'Thiếu', sx, y + 13); y += 40;
      L.pg.forEach(r => {
        F(x, 14, 700); x.fillText(cat(x, r.pg, nW - 8), LE + IN, y + cH / 2);
        r.o.forEach((o, i) => { const X = X0 + i * (cW + gap), m = mau[o.tt]; if (m[0] || m[1]) oTron(x, X + .75, y + .75, cW - 1.5, cH - 1.5, 8, m[0], m[1]); F(x, 13, 700, m[2]); giua(x, kh[o.tt](o), X + cW / 2, y + cH / 2 + 1); });
        const th = r.o.filter(o => o.tt === 'thieu').length; F(x, 13, 800, th ? CH.red : M.xanh); giua(x, th ? th + '✕' : '✓', sx, y + cH / 2); y += cH + gap;
      });
      y += 16; let lx = LE + IN;
      [['Có đơn (số đơn)', 'co'], ['Có ca, chưa cập nhật', 'thieu'], ['Hôm nay chưa có', 'nay'], ['OFF / ST khác', 'off']].forEach(([t, k]) => {
        F(x, 12, 500, M.mo); const tw = x.measureText(t).width; if (lx + 18 + tw > w - LE - IN) { lx = LE + IN; y += 21; }
        oTron(x, lx, y - 6, 12, 12, 3.5, mau[k][0], mau[k][1]); F(x, 12, 500, M.mo); x.fillText(t, lx + 18, y); lx += 18 + tw + 16;
      });
      return y + 6;
    }));
  };

  /* Copy được thì chỉ báo nhỏ, khỏi mở khung ảnh; máy không cho copy mới mở khung để nhấn giữ */
  const moKhung = window.moAnh;
  window.moAnh = (url, blob, ten, daCopy) => daCopy ? toast('✅ Đã copy ảnh') : moKhung(url, blob, ten, daCopy);

  window.PGSA = { tao, phai, giua, M, CH, dau, the, ke, thanh, LE, IN };   // pgs-moi.js dùng chung
  window.ghepAnh = ds => {
    const c = document.createElement('canvas'); c.width = Math.max(...ds.map(d => d.width)); c.height = ds.reduce((s, d) => s + d.height, 0);
    const x = c.getContext('2d'); x.fillStyle = M.nen; x.fillRect(0, 0, c.width, c.height);
    let y = 0; ds.forEach(d => { x.drawImage(d, 0, y); y += d.height; }); return c;
  };
})();
