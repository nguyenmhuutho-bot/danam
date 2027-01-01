/* Bán hàng PG, phần của QUẢN LÝ (4.133.0): thống kê theo tiến độ, bảng xếp hạng kiểu Chi Tiết NV, màn Chỉ tiêu.
   Đè hàm của pg/gas/Index.html (KHÔNG sửa tệp đó). Nạp sau pgs-anh.js ở cuối mount() của pgs.html; sửa tệp này thì tăng ?v= trong pgs.html. */
(function () {
  const { tao, phai, giua, M, dau, the, ke, thanh: thanhA, LE, IN } = window.PGSA, el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const COPY = document.querySelector('.cam svg').outerHTML, cam = f => `<button class="cam" onclick="${f}()" aria-label="Copy ảnh">${COPY}</button>`;
  const tr = v => { const x = (v || 0) / 1e6; return (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString('vi-VN'); };
  const ngayT = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), san = p => p == null ? '–' : (p < 100 ? Math.min(99, Math.round(p)) : Math.round(p)) + '%';
  document.head.appendChild(el('style', '', `
.kpis,#ssNote,#dates,.hero-in small,#adNV>*:not(#ctPG){display:none!important}.range.khac #dates{display:grid!important}
.range .seg button{flex:1;font-size:13.5px;min-height:40px}.khacK{display:none;gap:8px;margin-bottom:10px}.range.khac .khacK{display:flex}.range{display:flex;flex-direction:column}.range .seg{order:-1}.range.khac .seg{margin-bottom:12px}
.khacK button{flex:1;border:1.5px solid var(--line);background:none;border-radius:12px;min-height:40px;font-weight:600;font-size:13.5px}
.alarm{animation:none!important;background:var(--danger-soft)!important;color:var(--danger)!important;box-shadow:none!important;display:flex;gap:10px;align-items:center;font-size:14px;font-weight:600}.alarm.hidden{display:none}.alarm>div{flex:1}.alarm p{margin:0}.alarm p+p{margin-top:4px}
.m-h{display:flex;justify-content:space-between;align-items:center;gap:10px}.m-h small,.m-s{color:var(--muted);font-size:12.5px}.m-so{display:flex;justify-content:space-between;align-items:baseline;margin-top:2px}.m-so b{font-size:32px;font-weight:800;letter-spacing:-.5px}.m-so strong{font-size:20px}
.m-bar{position:relative;height:9px;border-radius:6px;background:var(--brand-soft);margin:8px 0 6px}.m-bar>div{height:100%;border-radius:6px;min-width:0}.m-bar>s{position:absolute;top:-3px;width:2px;height:15px;background:var(--text)}
.bg-g{background:#1FA463}.bg-y{background:#F5B800}.bg-d{background:#DE3B4E}.bg-n{background:#5B78B8}.tx-g{color:#12824C}.tx-y{color:#96690A}.tx-d{color:#C8283C}.tx-n{color:var(--muted)}
.toi .tx-g{color:#4CCB8A}.toi .tx-y{color:#F5C330}.toi .tx-d{color:#FF7A88}
body.toi{--brand:#8FB0F5;--brand-2:#5B78B8;--danger:#FF8A96}.toi .seg button.on,.toi .chip.on,.toi .c-co{color:#0B1B3F!important}.toi .seg-sm button.on{background:#2d323d}
.m-3{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}.m-3 b{font-size:17px}.m-3 small{display:block;color:var(--muted);font-size:12px}
.m-nut{width:100%;margin-top:12px;min-height:44px;border:1.5px solid var(--line);background:none;border-radius:12px;font-weight:700;font-size:14px}
#xhSeg{margin-bottom:10px}#xhSeg button{flex:1;min-height:36px}#xhAnh{width:100%;display:block;border-radius:16px}
.m-x{display:block;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:12px 0;font-size:15px}.m-x:first-child{border-top:0}.m-x .l1{display:flex;align-items:baseline;gap:8px}.m-x .l1 em{font-style:normal;color:var(--muted);font-size:13px;width:13px}.m-x .l1 b{flex:1;min-width:0}.m-x .l1 span{font-weight:700;white-space:nowrap}.m-x .l1 strong{min-width:50px;text-align:right}
.m-x .l1 span small,.m-x>small{color:var(--muted);font-size:12.5px;font-weight:500}.m-x>small{display:flex;justify-content:space-between;gap:10px}
.m-d{padding:0 0 10px}.m-d .don2{margin-top:0}
#cvTen{display:flex;gap:8px;overflow-x:auto;margin:10px -16px 4px;padding:0 16px 6px;scrollbar-width:none}#cvTen::-webkit-scrollbar{display:none}#cvTen button{flex:none;min-height:38px;padding:0 14px;border-radius:99px;border:1.5px solid var(--line);background:none;font-weight:600;font-size:13.5px}#cvTen button.on{border-color:var(--text);background:var(--brand-soft)}
#cvSeg button{flex:1;min-height:36px}.cv-t{background:var(--bg);border-radius:14px;padding:11px 13px;margin:6px 0 4px;font-size:13.5px;line-height:1.6}.cv-r{padding:11px 0;border-top:1px solid var(--line)}.cv-r:first-child{border-top:0}.cv-r .l1{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:15px}.cv-r .l1 strong{font-size:18px}.cv-r small{display:block;color:var(--muted);font-size:12.5px;line-height:1.5}.cv-r .bg-v{background:#3D6BD6}
.ct-r{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}.ct-r:first-child{border-top:0}.ct-r .t{flex:1;min-width:0}.ct-r .t b{display:block;font-size:15px}.ct-r .t small{color:var(--muted);font-size:12.5px}
.ct-o{position:relative;width:112px;flex:none}.ct-o input{width:100%;height:46px;border:1.5px solid var(--line);background:var(--bg);border-radius:12px;text-align:right;padding:0 30px 0 8px;font-size:18px;font-weight:700;outline:none}.ct-o input::placeholder{color:var(--muted);font-weight:600;opacity:1}.ct-o input.co{border-color:var(--text);background:var(--card)}.ct-o input:focus{border-color:var(--accent)}.ct-o u{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12.5px;text-decoration:none;color:var(--muted)}
.ct-t .ct-o{width:142px}.ct-t .ct-o input{font-size:22px;height:54px}.ct-e{color:var(--danger);font-weight:600;font-size:13.5px;margin:0 2px 12px}.ct-g{color:var(--muted);font-size:13px;margin:0 2px 14px;line-height:1.5}`));
  try { if (window.parent.document.documentElement.dataset.theme === 'dark') document.body.classList.add('toi'); } catch (e) {}

  /* ---------- khung ---------- */
  const rg = document.querySelector('.card.range'), seg = $('seg');
  seg.innerHTML = '<button data-k="ngay">Hôm nay</button><button data-k="7ngay">7 ngày</button><button data-k="thang">Tháng này</button><button data-k="tuy">Khác</button>';
  const kk = el('div', 'khacK', '<button data-k="homqua">Hôm qua</button><button data-k="thangtruoc">Tháng trước</button>'); rg.insertBefore(kk, rg.firstChild);
  const khac = () => { rg.classList.add('khac'); [...seg.children].forEach(x => x.classList.toggle('on', x.dataset.k === 'tuy')); };
  seg.addEventListener('click', e => { const b = e.target.closest('button'); if (b) rg.classList.toggle('khac', b.dataset.k === 'tuy'); });
  kk.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; datKy(b.dataset.k); khac(); taiTK(); });
  ['tu', 'den'].forEach(id => $(id).addEventListener('change', khac));
  const theTong = el('div', 'card'), theXH = $('bangTK').closest('.card'), thePG = el('div', 'card', '<div class="sec-title"><h2>Từng PG</h2><span id="pgNote"></span></div><div id="dsPG"></div>');
  theXH.parentNode.insertBefore(theTong, theXH); theXH.after(thePG);
  const theCV = el('div', 'card', `<div class="sec-title"><h2>% PG - NV</h2>${cam('anhCV')}</div><div class="seg-sm mini" id="cvSeg"><button data-c="pg" class="on">Theo PG</button><button data-c="nv">Theo NV</button></div><div id="cvTen"></div><div id="cvDS"></div>`); theXH.after(theCV);
  theXH.querySelector('.hint').remove(); $('bangTK').style.display = 'none';
  $('bangTK').before(el('div', 'seg-sm mini', '')); const xs = $('bangTK').previousSibling; xs.id = 'xhSeg'; xs.innerHTML = '<button data-s="dt" class="on">Theo doanh thu</button><button data-s="ct">Theo % chỉ tiêu</button>';
  const anhXH = el('canvas'); anhXH.id = 'xhAnh'; anhXH.setAttribute('role', 'img'); $('bangTK').before(anhXH); S.xh = 'dt';
  xs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.xh = b.dataset.s; [...xs.children].forEach(x => x.classList.toggle('on', x === b)); if (S.tk) veBuc(S.tk); });

  /* ---------- tính ---------- */
  /** Mọi PG (kể cả chưa có đơn): p = % chỉ tiêu đã đạt, dk = % dự kiến cuối tháng (đang xem tháng này) hoặc chính p */
  function tinh(tk) {
    const thang = tk.tu.slice(8) === '01' && tk.den === tk.homNay && (S.ky === 'thang'), d = +tk.den.slice(8), n = ngayT(tk.den), he = thang ? n / d : 1;
    const B = {}; tk.bang.forEach(r => { B[r.pg] = r; });
    const ds = [...new Set(Object.keys(tk.ctPg || {}).concat(Object.keys(B)))].map(pg => { const r = B[pg], ct = (tk.ctPg || {})[pg] || 0, t = r ? r.tong : 0, p = ct ? t / ct * 100 : null; return { pg, r, ct, tong: t, don: r ? r.soDon : 0, kem: r ? r.slThem : 0, p, dk: p == null ? null : p * he }; });
    ds.sort((a, b) => b.tong - a.tong || b.ct - a.ct);
    const ct = ds.reduce((a, x) => a + x.ct, 0), p = ct ? tk.tongAll / ct * 100 : null;
    return { ds, thang, d, n, ct, p, dk: p == null ? null : p * he, nay: tk.soNgay === 1 && tk.den === tk.homNay };
  }
  const mau = (x, A) => x.dk == null ? 'n' : x.dk >= 100 ? 'g' : A.nay ? 'n' : x.dk >= 80 ? 'y' : 'd';   // hôm nay chưa hết ngày thì không tô đỏ
  const thanh = (x, A) => x.p == null ? '' : `<div class="m-bar"><div class="bg-${mau(x, A)}" style="width:${Math.min(100, x.p)}%"></div>${A.thang ? `<s style="left:${Math.min(99.4, A.d / A.n * 100)}%"></s>` : ''}</div>`;

  /* ---------- thống kê ---------- */
  window.veXepHang = () => {};
  window.veBaoDong = tk => {
    const nay = tk.baoDong.map(x => esc(x.pg)), ky = tk.soNgay === 1 && tk.den === tk.homNay ? [] : tk.chuaCo.filter(p => !tk.baoDong.some(x => x.pg === p)).map(esc), b = $('baoDong');
    b.innerHTML = nay.length || ky.length ? `<div>${nay.length ? `<p>Hôm nay chưa có đơn: ${nay.join(', ')}</p>` : ''}${ky.length ? `<p>Cả kỳ chưa có đơn: ${ky.join(', ')}</p>` : ''}</div>${cam('anhBaoDong')}` : '';
    b.classList.toggle('hidden', !b.innerHTML);
  };
  const cu = window.veTK;
  window.veTK = tk => {
    cu(tk); const A = tinh(tk), kt = tk.kyTruoc, ss = (n, t) => !t ? '' : ` <span class="tx-${n >= t ? 'g' : 'd'}">${n >= t ? '▲' : '▼'} ${Math.abs(Math.round((n - t) / t * 100))}%</span>`, x = { p: A.p, dk: A.dk };
    theTong.innerHTML = `<div class="m-h"><small>Cả nhóm ${A.thang ? 'tháng ' + +tk.den.slice(5, 7) + ', đến ngày ' + A.d : dm(tk.tu) + (tk.tu === tk.den ? '' : ' – ' + dm(tk.den))}</small>${cam('anhTongKet')}</div>
      <div class="m-so"><b>${tr(tk.tongAll)} tr</b>${A.p == null ? '' : `<strong class="tx-${mau(x, A)}">${san(A.dk)}</strong>`}</div>${thanh(x, A)}
      <div class="m-h"><span class="m-s">${A.ct ? 'Target ' + tr(A.ct) + ' tr' : 'Chưa đặt chỉ tiêu'}</span>${A.thang && A.p != null ? '<span class="m-s">dự kiến cuối tháng</span>' : ''}</div>${A.thang && A.ct ? '<div class="m-s" style="margin-top:2px">Vạch đậm là mức nên đạt hôm nay</div>' : ''}
      <div class="m-3"><div><b>${tk.soDon}</b>${ss(tk.soDon, kt.soDon)}<small>đơn</small></div><div><b>${tk.slThem}</b>${ss(tk.slThem, kt.slThem)}<small>sản phẩm bán kèm</small></div></div>
      ${kt.tong ? `<div class="m-s" style="margin-top:8px">Doanh thu${ss(tk.tongAll, kt.tong)} so với ${dm(kt.tu)}${kt.tu === kt.den ? '' : ' – ' + dm(kt.den)}</div>` : ''}<button class="m-nut" onclick="chuyenTab('ad')">Sửa chỉ tiêu PG</button>`;
    veBuc(tk);
    $('pgNote').textContent = A.thang ? '% dự kiến cuối tháng' : '% chỉ tiêu';
    $('dsPG').innerHTML = A.ds.length ? A.ds.map((x, i) => { const con = x.ct - x.tong, cn = A.n - A.d;
      const g = !x.don ? 'Chưa có đơn' : x.ct && x.p >= 100 ? 'Đã đạt chỉ tiêu' : x.ct && A.thang && x.dk >= 100 ? 'Đang đủ tiến độ' : x.ct && A.thang && cn > 0 ? `Cần ${tr(con / cn)} tr mỗi ngày để đạt` : x.ct ? `Còn thiếu ${tr(con)} tr` : 'Chưa đặt chỉ tiêu';
      return `<button class="m-x" data-i="${i}" aria-expanded="false"><div class="l1"><em>${i + 1}</em><b>${esc(x.pg)}</b><span>${tr(x.tong)}${x.ct ? `<small>/${tr(x.ct)} tr</small>` : '<small> tr</small>'}</span><strong class="tx-${mau(x, A)}">${san(x.dk)}</strong></div>${thanh(x, A)}<small><span>${g}</span><span>${x.don ? x.don + ' đơn ›' : ''}</span></small></button>`; }).join('') : '<div class="muted">Chưa có PG</div>';
    S.dsXH = A.ds; taiCV(tk);
  };
  $('dsPG').addEventListener('click', e => {
    const b = e.target.closest('.m-x'); if (!b) return; const r = S.dsXH[b.dataset.i].r, mo = b.nextElementSibling;
    if (mo && mo.classList.contains('m-d')) { mo.remove(); b.setAttribute('aria-expanded', 'false'); return; }
    if (!r) return; b.setAttribute('aria-expanded', 'true');
    b.after(el('div', 'm-d', `<div class="ct-sum"><div>Bán chính<b>${r.soDon} SP · ${tien(r.chinh)}</b></div><div>Bán kèm<b>${r.slThem} SP · ${tien(r.them)}</b></div></div>` + r.don.map(d => `<div class="don2"><div class="don-h"><div><b>${tien(d.tong)}</b> <small>· ${esc(d.gio)}</small></div><small>NV: <b>${esc(d.nv)}</b></small></div>${d.items.map(i => `<div class="li ${i.loai === 'Chính' ? 'chinh' : ''}"><span class="lb">${i.loai === 'Chính' ? 'CHÍNH' : 'KÈM'}</span><span class="nm">${esc(i.ten)} <small style="color:var(--muted)">· ${esc(i.nhom || '')}</small></span><span class="gi">${i.gia ? tien(i.gia) : ''}</span></div>`).join('')}</div>`).join('')));
  });

  /* ---------- bảng xếp hạng: bục huy chương + danh sách, giống bảng Thi đua nhân viên của Chi Tiết NV. Hình trên trang chính là ảnh gửi LINE ---------- */
  const HC = [['#FFF0B0', '#F2BE2E', '#B87F06', '#FFE07A', '#5A3B00'], ['#FFFFFF', '#C3CDDB', '#7F8DA3', '#EEF2F7', '#2C3A54'], ['#FFDDBD', '#D98A4E', '#8F4A1C', '#F3B685', '#4A2200']];
  const SO = (x, c, m) => { x.font = `800 ${c}px "Big Shoulders","Be Vietnam Pro",sans-serif`; x.fillStyle = m; };
  function hc(x, cx, y, i) {
    const m = HC[i], r = 16; x.fillStyle = '#D8424F'; x.fill(new Path2D(`M${cx - 15} ${y}h11l8 19-10 5z`)); x.fillStyle = '#F0606B'; x.fill(new Path2D(`M${cx + 15} ${y}h-11l-8 19 10 5z`));
    const g = x.createLinearGradient(cx - r, y + 18, cx + r, y + 18 + r * 2); g.addColorStop(0, m[0]); g.addColorStop(.5, m[1]); g.addColorStop(1, m[2]); x.fillStyle = g;
    for (let k = 0; k < 18; k++) { x.beginPath(); x.arc(cx + r * Math.cos(k * Math.PI / 9), y + 34 + r * Math.sin(k * Math.PI / 9), 2.9, 0, 7); x.fill(); }
    x.beginPath(); x.arc(cx, y + 34, r, 0, 7); x.fill(); x.fillStyle = m[3]; x.beginPath(); x.arc(cx, y + 34, 12.2, 0, 7); x.fill(); F(x, 15, 800, m[4]); giua(x, i + 1, cx, y + 35);
  }
  function buc(x, tk) {
    const w = 480, A = tinh(tk), ct = S.xh === 'ct', L = A.ds.slice().sort((a, b) => ct ? (b.dk ?? -1) - (a.dk ?? -1) || b.tong - a.tong : 0), top = L.slice(0, 3).filter(r => r.don && (!ct || r.p != null)), le = 12, hS = top.length ? 330 : 84;
    const cot = A.thang ? 'Dự kiến' : '% CT', nen = x.createLinearGradient(0, le, 0, le + 200); nen.addColorStop(0, '#122a63'); nen.addColorStop(1, M.xanh);
    oTron(x, le, le, w - le * 2, hS + 30, 22, nen);
    F(x, 19, 700, '#fff'); x.fillText('Xếp hạng PG', le + 18, le + 28); F(x, 12.5, 500, '#b9c4de'); phai(x, A.thang ? `Đến hết ${dm(tk.den)}, còn ${A.n - A.d} ngày` : khoangNgay(tk), w - le - 18, le + 28);
    if (!top.length) { F(x, 13.5, 500, '#cbd4e8'); x.fillText('Chưa có đơn trong kỳ này', le + 18, le + 58); }
    const cw = (w - le * 2 - 36 - 16) / 3, day = le + hS;
    [1, 0, 2].forEach((h, c) => {
      const r = top[h]; if (!r) return; const X = le + 18 + c * (cw + 8), cx = X + cw / 2, kc = [106, 92, 80][h], yk = day - kc, so = ct ? san(r.dk) : tr(r.tong);
      oTron(x, X, yk, cw, kc + 2, 12, h ? '#1c3169' : '#2a4486'); x.fillStyle = h ? '#1c3169' : '#2a4486'; x.fillRect(X, day - 14, cw, 16);
      F(x, 20, 700, '#7fe6b0'); giua(x, ct ? tr(r.tong) + ' tr' : san(r.dk), cx, yk + 21); F(x, 11.5, 500, '#cbd4e8'); giua(x, ct ? 'doanh thu' : A.thang ? 'dự kiến' : 'chỉ tiêu', cx, yk + 40); giua(x, `${r.don} đơn, ${r.kem} kèm`, cx, yk + 58);
      F(x, 11.5, 500, '#b9c4de'); giua(x, ct ? cot === '% CT' ? 'chỉ tiêu' : 'dự kiến' : 'triệu', cx, yk - 13); const cs = h ? 42 : 54; SO(x, cs, ['#F7CC4A', '#DCE3EF', '#E9AE80'][h]); giua(x, so, cx, yk - 25 - cs / 2 + 2);
      F(x, h ? 14.5 : 16, 600, '#fff'); const yt = yk - 25 - cs - 9; giua(x, cat(x, r.pg, cw), cx, yt); hc(x, cx, yt - 68, h);
    });
    const R = w - le - 16, c = { ten: le + 48, don: R - 226, kem: R - 172, dt: R - 88 }, mu = { g: ['#0f7a45', '#E2F5EA'], y: ['#8a5a00', '#FFF1CF'], d: ['#c0283a', '#FDE8EB'], n: ['#5B6880', '#EEF1F6'] };
    const hang = (r, i, y) => { const cm = mu[mau(r, A)]; if (i) { F(x, 13.5, 600, '#6A7590'); giua(x, i, le + 26, y); }
      F(x, 14.5, 600); x.fillText(cat(x, r.pg, c.don - 34 - c.ten), c.ten, y); F(x, 14, 600, r.don ? M.mo : '#6A7590'); phai(x, r.don, c.don, y); phai(x, r.kem, c.kem, y); SO(x, 22, r.don ? M.xanh : '#6A7590'); phai(x, tr(r.tong), c.dt, y);
      oTron(x, R - 62, y - 12, 62, 24, 12, cm[1]); F(x, 13.5, 700, cm[0]); giua(x, san(r.dk), R - 31, y + .5); };
    const con = L.filter(r => !top.includes(r)), y0 = day, cao = 34 + con.length * 42 + 58 + 34;
    oTron(x, le, y0, w - le * 2, cao, 22, '#fff'); x.fillStyle = '#fff'; x.fillRect(le, y0, w - le * 2, 24);
    F(x, 11.5, 500, '#6A7590'); phai(x, 'Đơn', c.don, y0 + 20); phai(x, 'Kèm', c.kem, y0 + 20); phai(x, 'Triệu', c.dt, y0 + 20); giua(x, cot, R - 31, y0 + 20);
    let y = y0 + 34; con.forEach(r => { x.fillStyle = '#EEF0F5'; x.fillRect(le + 16, y, w - le * 2 - 32, 1); hang(r, L.indexOf(r) + 1, y + 21); y += 42; });
    oTron(x, le + 8, y + 4, w - le * 2 - 16, 46, 13, '#F1F4FA'); hang({ pg: 'Cả nhóm', don: tk.soDon, kem: tk.slThem, tong: tk.tongAll, dk: A.dk, p: A.p }, 0, y + 27); y += 58;
    F(x, 11, 500, '#6A7590'); giua(x, (ct ? 'Xếp theo % chỉ tiêu' : 'Xếp theo doanh thu') + (A.thang ? ', dự kiến là % chỉ tiêu cuối tháng' : ''), w / 2, y + 12);
    return y0 + cao + le;
  }
  window.canvasXepHang = (tk, W) => { const w = W || 480, k = w / 480; return tao(w, x => { x.save(); x.scale(k, k); const y = buc(x, tk); x.restore(); return y * k; }); };
  function veBuc(tk) {
    const ve = () => { if (S.tk !== tk) return; const c = canvasXepHang(tk); anhXH.width = c.width; anhXH.height = c.height; anhXH.getContext('2d').drawImage(c, 0, 0); };
    anhXH.setAttribute('aria-label', 'Bảng xếp hạng PG'); ve(); try { Promise.all([document.fonts.load('800 28px "Big Shoulders"', '0123'), ...[500, 600, 700, 800].map(f => document.fonts.load(f + ' 14px "Be Vietnam Pro"', 'Xếp hạng Đơn 0123'))]).then(ve); } catch (e) {}
  }

  /* ---------- % PG - NV (4.134.0) ---------- */
  const CV = { che: 'pg', pg: '', nv: '', r: null, lan: 0 }, so1 = v => (Math.round(v * 10) / 10).toLocaleString('vi-VN');
  function taiCV(tk) {
    const lan = ++CV.lan; CV.r = null; $('cvTen').innerHTML = ''; $('cvDS').innerHTML = '<div class="skel"></div>';
    RUN().withSuccessHandler(r => { if (lan !== CV.lan) return; CV.r = r; veCV(); }).withFailureHandler(e => { if (lan === CV.lan) $('cvDS').innerHTML = `<div class="muted">${esc(e.message)}</div>`; }).appCapNV(tk.tu, tk.den);
  }
  /** Nội dung đang xem, dùng cho cả trang lẫn ảnh: {ten: tiêu đề, tom: [dòng tóm tắt], ds: [{t, p, d: [dòng nhỏ]}]} */
  function docCV() {
    const r = CV.r, pg = CV.che === 'pg', k = pg ? 'pg' : 'nv', kia = pg ? 'nv' : 'pg', T = {}; r.cap.forEach(c => { T[c[k]] = (T[c[k]] || 0) + c.g; });
    const ten = Object.keys(T).sort((a, b) => T[b] - T[a]).filter(n => T[n] > 0 || r.cap.some(c => c[k] === n && c.don)), chon = pg ? (ten.includes(CV.pg) ? CV.pg : ten[0] || '') : ten.includes(CV.nv) ? CV.nv : '';
    if (!pg && !chon) {
      const ds = Object.keys(r.nv).map(n => ({ t: n, p: r.nv[n].g / 1e4 / r.nv[n].dt, d: [`${tr(r.nv[n].g)} tr có PG, trên ${tr(r.nv[n].dt * 1e6)} tr bán được`] })).sort((a, b) => b.p - a.p);
      return { ten, chon, tt: 'Phần doanh thu của NV có PG đi cùng', tom: r.st ? [`Cả siêu thị: <b>${san(r.st.g / 1e4 / r.st.dt)}</b> doanh thu có PG đi cùng, số đến hết ${dm(r.luy)}.`, 'Gần đúng: PG ghi giá bán, doanh thu NV là số quy đổi.'] : [r.dai ? 'Khoảng xem dài quá 92 ngày nên không tính được phần này.' : 'Chưa có ảnh lũy kế cho những ngày này nên chưa tính được. Chọn từng bạn để xem số PG.'], ds };
    }
    const C = r.cap.filter(c => c[k] === chon), tg = C.reduce((a, c) => a + c.g, 0), ds = C.slice().sort((a, b) => b.g - a.g || b.don - a.don || b.ng - a.ng).map(c => ({ t: c[kia], p: tg ? c.g / tg * 100 : 0, khong: !c.don,
      d: [c.don ? `${tr(c.g)} tr, ${c.don} đơn, trung bình ${tr(c.g / c.don)} tr mỗi đơn` : 'Chưa có đơn nào', c.ng ? `Làm chung ${c.ng} ngày` + (c.dN ? `: ${tr(c.gN / c.ng)} tr và ${so1(c.dN / c.ng)} đơn mỗi ngày` : '') : ''].filter(Boolean) }));
    const co = C.filter(c => c.don), max = f => co.slice().sort((a, b) => f(b) - f(a) || b.g - a.g)[0], a = max(c => c.g), b = max(c => c.don), h = C.filter(c => c.ng >= 3 && c.dN).sort((x, y) => y.gN / y.ng - x.gN / x.ng)[0], tom = [];
    if (a) tom.push(`Nhiều tiền nhất: <b>${esc(a[kia])}</b>, ${san(a.g / (tg || 1) * 100)} (${tr(a.g)} tr)`); if (b) tom.push(`Nhiều đơn nhất: <b>${esc(b[kia])}</b>, ${b.don} đơn`);
    if (h) tom.push(`Hiệu quả nhất mỗi ngày làm chung: <b>${esc(h[kia])}</b>, ${tr(h.gN / h.ng)} tr`);
    if (!pg && r.nv[chon]) tom.push(`PG đi cùng <b>${san(r.nv[chon].g / 1e4 / r.nv[chon].dt)}</b> doanh thu của ${esc(chon)} (gần đúng, đến hết ${dm(r.nv[chon].den)})`);
    return { ten, chon, tt: pg ? `${chon} bán cùng ai` : `${chon} bán cùng PG nào`, tom, ds, ghi: r.dai ? '' : r.ngayLich ? `Ngày làm chung: hai bạn có ca trùng từ 1 tiếng, tính trên ${r.ngayLich} ngày đã có lịch PG.` : 'Chưa có lịch PG trong những ngày này nên chưa tính được ngày làm chung.' };
  }
  function veCV() {
    if (!CV.r) return; const X = docCV(), pg = CV.che === 'pg';
    $('cvTen').innerHTML = (pg ? '' : `<button data-t="" class="${X.chon ? '' : 'on'}">Tất cả NV</button>`) + X.ten.map(n => `<button data-t="${esc(n)}" class="${n === X.chon ? 'on' : ''}">${esc(n)}</button>`).join('');
    $('cvDS').innerHTML = !X.ten.length && !X.ds.length ? '<div class="muted">Chưa có đơn trong kỳ này</div>' : (X.tom.length ? `<div class="cv-t">${X.tom.join('<br>')}</div>` : '') + '<div>' +
      X.ds.map(x => `<div class="cv-r"><div class="l1"><b>${esc(x.t)}</b><strong${x.khong ? ' class="tx-n"' : ''}>${san(x.p)}</strong></div>${x.khong ? '' : `<div class="m-bar"><div class="bg-v" style="width:${Math.min(100, x.p)}%"></div></div>`}${x.d.map(t => `<small>${t}</small>`).join('')}</div>`).join('') + '</div>' + (X.ghi ? `<div class="m-s" style="margin-top:8px">${X.ghi}</div>` : '');
  }
  $('cvSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; CV.che = b.dataset.c; [...$('cvSeg').children].forEach(x => x.classList.toggle('on', x === b)); veCV(); $('cvTen').scrollLeft = 0; });
  $('cvTen').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const x = $('cvTen').scrollLeft; CV[CV.che] = b.dataset.t; veCV(); $('cvTen').scrollLeft = x; });
  window.canvasCV = tk => { const X = docCV(), w = 560; return tao(w, x => the(x, w, dau(x, w, '% PG - NV', tk), (x, y) => {
    const A = LE + IN, R = w - A; F(x, 17, 800); x.fillText(cat(x, X.tt, R - A), A, y + 10); y += 32;
    X.tom.forEach(t => { F(x, 13.5, 500, M.mo); x.fillText(cat(x, t.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&'), R - A), A, y + 6); y += 21; }); y += 6;
    X.ds.forEach(r => { ke(x, w, y); y += 12; F(x, 18, 800, r.khong ? M.mo : M.xanh); phai(x, san(r.p), R, y + 10); F(x, 15.5, 700); x.fillText(cat(x, r.t, 340), A, y + 10); y += 26; if (!r.khong) { thanhA(x, A, y, R - A, r.p / 100); y += 14; } r.d.forEach(t => { F(x, 12.5, 500, M.mo); x.fillText(cat(x, t, R - A), A, y + 6); y += 18; }); y += 8; });
    if (X.ghi) { F(x, 11.5, 500, M.mo); x.fillText(cat(x, X.ghi, R - A), A, y + 8); y += 18; } return y;
  })); };
  window.anhCV = () => CV.r ? xuatAnh(canvasCV, tenAnh('pg-nv')) : toast('Chờ tải xong số liệu');

  /* ---------- màn Chỉ tiêu ---------- */
  const hop = el('div'); hop.id = 'ctPG'; $('adNV').appendChild(hop); document.querySelector('#adTabs [data-t=nv]').textContent = 'Chỉ tiêu';
  let C = null;
  const soTr = v => { let n = +String(v).replace(/[^\d]/g, '') || 0; if (n >= 1e6) n = Math.round(n / 1e6); return n; };   // lỡ gõ đủ số 0 thì tự đổi ra triệu
  /** Y hệt chiaCT trong src/pgsales.js */
  function chia(tong, rieng, pgs, ty) {
    const o = {}, tu = pgs.filter(n => rieng[n] == null), T = pgs.reduce((a, n) => a + (ty[n] || 0), 0), W = n => Math.max(ty[n] || 0, T / 100, 1);
    pgs.forEach(n => { if (rieng[n] != null) o[n] = rieng[n]; });
    const con = Math.max(0, tong - Object.values(o).reduce((a, b) => a + b, 0)), sw = tu.reduce((a, n) => a + W(n), 0), le = tu.map(n => { const v = con * W(n) / sw; o[n] = Math.floor(v); return [n, v - o[n]]; }).sort((a, b) => b[1] - a[1]);
    let d = Math.round(con - tu.reduce((a, n) => a + o[n], 0)); for (let i = 0; i < le.length && d > 0; i++, d--) o[le[i][0]]++;
    return o;
  }
  window.PGS_CHIA = chia;
  function doc() { const rieng = {}; hop.querySelectorAll('[data-pg]').forEach(i => { if (i.value.trim() !== '') rieng[i.dataset.pg] = soTr(i.value); }); return { tong: soTr($('ctTong').value), rieng }; }
  function tinhCT() {
    const d = doc(), co = Object.values(d.rieng), rs = co.reduce((a, b) => a + b, 0), het = co.length === C.pgs.length, o = d.tong ? chia(d.tong, d.rieng, C.pgs, C.ty) : Object.fromEntries(C.pgs.map(n => [n, d.rieng[n] != null ? d.rieng[n] : Math.round((C.ct[n] || 0) / 1e6)]));
    hop.querySelectorAll('[data-pg]').forEach(i => { const n = i.dataset.pg; i.classList.toggle('co', i.value.trim() !== ''); i.placeholder = o[n].toLocaleString('vi-VN'); i.closest('.ct-r').querySelector('small').innerHTML = `Tháng trước bán ${tr(C.ty[n])} tr<br>Mỗi ngày cần ${tr(o[n] * 1e6 / C.n)} tr`; });
    $('ctTong').classList.toggle('co', !!d.tong);
    const loi = !d.tong ? (co.length ? 'Nhập target cả nhóm trước, rồi mới đặt riêng từng bạn.' : '') : !het && rs > d.tong ? `Các số đặt riêng cộng lại ${rs.toLocaleString('vi-VN')} tr, đã vượt target cả nhóm.` : het && rs !== d.tong ? `Bạn nào cũng đặt riêng, cộng lại ${rs.toLocaleString('vi-VN')} tr, khác target cả nhóm.` : '';
    $('ctLoi').textContent = loi; $('ctLoi').style.display = loi ? '' : 'none'; $('ctNut').disabled = !!loi || !d.tong; return loi;
  }
  function veCTPG(r) {
    C = r; const t = +r.thang.slice(5), ds = r.pgs.slice().sort((a, b) => (r.ty[b] || 0) - (r.ty[a] || 0)), tt = r.pgs.reduce((a, n) => a + (r.ty[n] || 0), 0), v = x => x == null ? '' : x.toLocaleString('vi-VN');
    hop.innerHTML = `<div class="card ct-t"><div class="ct-r"><div class="t"><b>Cả nhóm tháng ${t}</b><small>Tháng trước bán ${tr(tt)} tr</small></div><div class="ct-o"><input id="ctTong" inputmode="numeric" autocomplete="off" aria-label="Target cả nhóm, triệu đồng" placeholder="0" value="${v(r.tong)}"><u>tr</u></div></div></div>
      <div class="card">${ds.map(n => `<div class="ct-r"><div class="t"><b>${esc(n)}</b><small></small></div><div class="ct-o"><input data-pg="${esc(n)}" inputmode="numeric" autocomplete="off" aria-label="Chỉ tiêu ${esc(n)}, triệu đồng" value="${v(r.rieng[n])}"><u>tr</u></div></div>`).join('')}</div>
      <div class="ct-e" id="ctLoi" role="alert"></div><div class="ct-g">Ô để trống app tự chia theo mức bán tháng trước. Gõ số vào ô nào thì bạn đó giữ số riêng. Xoá số để app chia lại. Sang tháng mới app giữ target này tới khi anh sửa.</div><button class="btn-full btn-yellow" id="ctNut">Lưu</button>`;
    tinhCT();
  }
  hop.addEventListener('input', e => { if (e.target.tagName !== 'INPUT') return; const s = e.target.value.replace(/[^\d]/g, ''); e.target.value = s === '' ? '' : (+s).toLocaleString('vi-VN'); tinhCT(); });
  hop.addEventListener('click', e => {
    if (e.target.id !== 'ctNut' || tinhCT()) return; const b = e.target; b.disabled = true; b.textContent = 'Đang lưu…';
    RUN().withSuccessHandler(r => { veCTPG(r); S.tk = null; toast('Đã lưu chỉ tiêu tháng ' + +r.thang.slice(5)); }).withFailureHandler(x => { b.disabled = false; b.textContent = 'Lưu'; toast(x.message, 4000); }).appCtLuu(doc());
  });
  window.veAdNV = () => { if (C) return; hop.innerHTML = '<div class="skel"></div><div class="skel"></div>'; RUN().withSuccessHandler(veCTPG).withFailureHandler(x => { hop.innerHTML = `<div class="muted">${esc(x.message)}</div>`; }).appCtXem(); };

  window.PGS_MO = () => { datKy('thang'); chuyenTab('tk'); };
  if (window.PGS_CHO) window.PGS_MO();
})();
