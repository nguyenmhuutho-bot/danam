/** 4.63.0: phần TỰ CHẠY của script Tampermonkey trên trang phân ca MWG (lich.js › userscript ghép đoạn này vào cuối).
    Quản lý bấm "Cập nhật lên MWG" trong app → kv xc_lenh → tab phân ca đang mở hỏi 15 giây/lần, nhận lệnh rồi tự làm:
    mở đúng tuần → điền ca → Cập nhật → Kho (nam) → Cập nhật → Thu ngân (2 nữ) → Cập nhật → gửi lịch về app.
    Mỗi lần lưu xong bấm Xem để tải lại bảng và so lại. Sai chỗ nào thì dừng, tải lại trang cho mất phần chưa lưu, báo app.
    Dùng lại cho(), mode(), dien(), viTri(), read(), oCa(), oVt(), mau()… của script. Chuỗi String.raw: viết như JS thường, không dùng dấu huyền và ${ } bên trong. */
export const TU_CHAY = String.raw`
  /* ---------- 1.4: tự chạy theo lệnh từ app ---------- */
  const PB = '1.15', SS = 'xc58lenh';
  const TAB = sessionStorage.getItem('xc58tab') || (() => { const t = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('xc58tab', t); return t; })();
  let BAN = false;
  const goi = (method, path, data) => new Promise((ok, no) => GM_xmlhttpRequest({ method, url: API.replace('/lich/import', path), headers: { 'Content-Type': 'application/json', 'X-Lich-Key': KEY }, data: data ? JSON.stringify(data) : undefined, timeout: 30000,
    onload: r => { let j; try { j = JSON.parse(r.responseText); } catch (e) { return no(new Error('App trả lời lạ.')); } j.error ? no(new Error(j.error)) : ok(j); }, onerror: () => no(new Error('Mất mạng tới app.')), ontimeout: () => no(new Error('App trả lời chậm.')) }));
  /** Thử lại khi mất mạng thoáng qua */
  const goi3 = async (...a) => { for (let n = 0; ; n++) try { return await goi(...a); } catch (e) { if (n >= 2) throw e; await cho(2000); } };
  const bang = () => { let e = document.getElementById('xc58ban'); if (!e) { e = document.createElement('div'); e.id = 'xc58ban'; e.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:100000;padding:14px 22px;border-radius:16px;background:#0B1B3F;color:#fff;font:700 16px system-ui;box-shadow:0 8px 30px rgba(0,0,0,.35)'; document.body.appendChild(e); } return e; };
  const hien = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const ngayBang = () => { const D = new Set(); Object.values(dong()).forEach(tr => tr.querySelectorAll('input[title]').forEach(i => { const d = iso(i.title); if (d) D.add(d); })); return D; };
  const dangTai = () => [...document.querySelectorAll('.ant-spin-spinning, .ant-skeleton-active')].some(hien);
  const loiTrang = () => { const e = [...document.querySelectorAll('.ant-message-error, .ant-notification-notice-error, .ant-message-warning, .ant-notification-notice-warning, .swal2-icon-error, .Toastify__toast--error')].find(hien); return e ? (e.closest('.ant-message-notice, .ant-notification-notice, .swal2-popup') || e).textContent.trim().slice(0, 160) : ''; };
  const nutTen = (t, g) => [...(g || document).querySelectorAll('button')].filter(hien).find(b => t.test(b.textContent.trim().normalize('NFC')));
  async function doiCho(f, ms) { const t = Date.now(); for (;;) { const v = f(); if (v) return v; if (Date.now() - t > ms) return null; await cho(150); } }

  /** Trang vừa mở chưa có bảng (và chưa có nút Cập nhật) cho tới khi bấm Xem: tự bấm, ô Siêu thị nạp chậm thì bấm lại, tối đa 3 lần. Trả nút Cập nhật */
  async function hienBang(noi) {
    const co = () => !dangTai() && ngayBang().size && nutLuu(), xem = () => { const b = nutTen(/^Xem$/); return b && !b.disabled && !dangTai() ? b : null; };
    let n = await doiCho(co, 4000); if (n) return n;
    noi('Đang mở bảng phân ca');
    if (!await doiCho(xem, 60000)) throw new Error('Trang phân ca chưa mở xong hoặc đã hết phiên đăng nhập. Tải lại trang, đăng nhập rồi bấm lại trên app.');
    for (let l = 0; l < 3; l++) { const b = await doiCho(xem, 20000); if (b) b.click(); await cho(1500); n = await doiCho(co, 20000); if (n) return n; }
    throw new Error('Đã bấm Xem 3 lần mà bảng phân ca không hiện. ' + (loiTrang() || 'Kiểm tra ô Siêu thị trên trang phân ca rồi bấm lại trên app.'));
  }

  /** Đưa bảng về tuần bắt đầu từ w (thứ 2): gõ vào ô Từ ngày, không được thì chọn trên lịch, rồi bấm Xem */
  async function moTuan(w, ds) {
    const du = () => { const D = ngayBang(); return D.size && ds.every(d => D.has(d)); };
    if (await doiCho(() => !dangTai() && ngayBang().size, 12000) && du()) return;
    const vn = w.slice(8) + '/' + w.slice(5, 7) + '/' + w.slice(0, 4), o = () => [...document.querySelectorAll('input')].find(i => !i.closest('tbody') && !i.disabled && hien(i) && /^\d{2}\/\d{2}\/\d{4}$/.test(i.value.trim()));
    const i = o(); if (!i) throw new Error('Không thấy ô Từ ngày trên trang phân ca.');
    const phim = (e, t) => e.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    if (i.value.trim() !== vn) {
      CACH.bam(i); i.focus(); await cho(300);
      if (!i.readOnly) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, vn); i.dispatchEvent(new Event('input', { bubbles: true })); await cho(250); phim(i, 'keydown'); phim(i, 'keyup'); await cho(300); i.blur(); await cho(300); }
      if (!o() || o().value.trim() !== vn) {
        CACH.bam(o() || i); await cho(400);
        const ngay = () => [...document.querySelectorAll('.ant-picker-dropdown td[title="' + w + '"].ant-picker-cell-in-view')].find(hien);
        for (let n = 0; n < 6 && !ngay(); n++) { const t = [...document.querySelectorAll('.ant-picker-dropdown td[title].ant-picker-cell-in-view')].find(hien); if (!t) break; const b = [...document.querySelectorAll(t.title < w ? '.ant-picker-header-next-btn' : '.ant-picker-header-prev-btn')].find(hien); if (!b) break; b.click(); await cho(350); }
        if (ngay()) { ngay().click(); await cho(400); }
      }
      if (!o() || o().value.trim() !== vn) throw new Error('Máy không đổi được ô Từ ngày. Trên trang phân ca, chọn Từ ngày ' + vn + ', bấm Xem, rồi bấm lại trên app.');
    }
    const x = nutTen(/^Xem$/); if (!x) throw new Error('Không thấy nút Xem trên trang phân ca.');
    x.click(); if (!await doiCho(() => !dangTai() && du(), 30000)) throw new Error('Đã chọn Từ ngày ' + vn + ' mà bảng không hiện đủ tuần. ' + loiTrang());
    await cho(600);
  }

  const xongTrang = () => [...document.querySelectorAll('.ant-message-success, .ant-notification-notice-success, .swal2-icon-success, .Toastify__toast--success')].some(hien);
  /** Bấm nút lưu của bước k (sua|kho|tn), đợi trang lưu, bấm Xem tải lại bảng rồi so lại bằng kt() (số ô còn lệch) */
  async function luu(ten, k, w, ds, kt) {
    await doiCho(() => { const b = nutLuu(k); return b && !b.disabled; }, 3000);
    const n = nutLuu(k); if (!n || n.disabled) throw new Error(ten + ': nút Cập nhật vẫn mờ, trang chưa ghi nhận.');
    await doiCho(() => !xongTrang(), 6000); const cu = loiTrang(), doi0 = oDoi(); let im = 0; n.click(); let hoi = '', yen = 0;
    for (const t = Date.now(); ;) {
      await cho(250);
      const l = loiTrang(); if (l && l !== cu) throw new Error(ten + ': trang MWG báo "' + l + '".');
      const hop = [...document.querySelectorAll('.ant-modal-content, .ant-popover-inner, .ant-popconfirm, .swal2-popup')].find(hien);
      if (hop) {   // hộp hỏi lại: chỉ đồng ý khi đúng là hỏi lưu / cập nhật, còn lại thì dừng và báo nguyên văn
        const chu = hop.textContent.trim().normalize('NFC').slice(0, 200), nut = nutTen(/^(OK|Ok|Đồng ý|Có|Xác nhận|Cập nhật|Lưu)$/, hop);
        if (/lỗi|thất bại|không thể|không được|không hợp lệ|vi phạm|vượt|quá số|thiếu|cảnh báo/i.test(chu) || !(nut && /cập nhật|lưu|xác nhận|chắc chắn|thành công/i.test(chu))) throw new Error(ten + ': trang MWG hỏi "' + chu + '" nên máy đã dừng.');
        if (chu !== hoi) { hoi = chu; nut.click(); } yen = 0; continue;
      }
      const m = nutLuu(k); im = dangTai() ? 0 : im + 1;
      yen = !dangTai() && (!m || m.disabled || xongTrang() || (doi0 && !oDoi())) ? yen + 1 : 0; if (yen >= 4 || im >= 32) break;   // nút riêng của Kho, Thu ngân có thể vẫn sáng sau khi lưu: yên 8 giây thì tải lại bảng mà so
      if (Date.now() - t > 45000) throw new Error(ten + ': bấm Cập nhật rồi mà trang không lưu xong.');
    }
    let sai = 0;
    for (let l = 0; l < 3; l++) {
      const x = nutTen(/^Xem$/); if (!x) throw new Error('Không thấy nút Xem trên trang phân ca.');
      x.click(); await cho(1500); if (!await doiCho(() => !dangTai() && ngayBang().size, 30000)) throw new Error(ten + ': lưu xong nhưng tải lại bảng không được.');
      await moTuan(w, ds);
      for (let q = 0; q < 4; q++) { sai = await kt(); if (!sai && !oDoi()) { await cho(700); sai = await kt(); if (!sai) return; } await cho(1000); }
    }
    throw new Error(ten + ': đã bấm Cập nhật nhưng tải lại bảng thấy còn ' + sai + ' ô chưa đúng.');
  }

  /** Làm trọn 1 lệnh. Làm lại từ đầu cũng được (ô đã đúng thì bỏ qua) nên trang có tải lại giữa chừng vẫn tiếp tục */
  async function chay(L) {
    BAN = true; const e = bang(), id = L.id, ds = Object.keys(L.days).sort(); let b = 0, dung = false;
    const nut = { disabled: false, set textContent(t) { e.textContent = 'App 58250 đang xếp ca, đừng bấm vào trang. ' + t; }, get textContent() { return ''; } };
    const bao = async (st, o) => { const r = await goi3('POST', '/xc/bao', Object.assign({ id, tab: TAB, st, b }, o)); if (r.dung) dung = true; return r; };
    const buoc = async (n, t, o) => { b = n; nut.textContent = t; await bao('chay', o); if (dung) throw new Error('Đã dừng theo lệnh trên app.'); };
    const tim = setInterval(() => bao('chay').catch(() => 0), 45000);
    const T = { days: L.days, nam: L.nam, ds, dung: () => dung, ghi: [] };
    try {
      const lan = JSON.parse(sessionStorage.getItem(SS) || '{}'); lan.n = lan.id === id ? (lan.n || 0) + 1 : 1; lan.id = id; sessionStorage.setItem(SS, JSON.stringify(lan));
      if (lan.n > 6) throw new Error('Trang phân ca tự tải lại nhiều lần nên máy đã dừng.');
      try { window.focus(); } catch (x) { /* không đưa tab ra trước được thì vẫn chạy nền */ }
      const n0 = await hienBang(t => { nut.textContent = t; });
      if (!n0.disabled || oDoi()) throw new Error('Trên trang phân ca đang có thay đổi chưa lưu. Lưu hoặc tải lại trang rồi bấm lại trên app.');
      await buoc(1, 'Bước 1/4: mở tuần ' + dm(L.w)); await moTuan(L.w, ds);
      await bao('chay', { cu: read().map(p => ({ user: p.user, ca: p.ca })) });   // giữ bảng trước khi sửa để trả lại được
      if (await dien(nut, T)) await luu('Điền ca', 'sua', L.w, ds, () => lechCa(T));
      if (lechCa(T)) throw new Error('Điền ca: bảng chưa khớp với lịch trong app.');
      for (const [k, n, t] of [['kho', 2, 'Kho'], ['tn', 3, 'Thu ngân']]) {
        await buoc(n, 'Bước ' + n + '/4: ' + t);
        if (await viTri(nut, k, T)) { const V = T.V.slice(); await luu(t, k, L.w, ds, async () => { await mode(k); return V.filter(x => !mau((oVt(x.u, x.d, x.c) || {}).td)[k]).length; }); }
        if (lechCa(T)) throw new Error(t + ': ca trên bảng bị đổi so với lịch trong app.');
      }
      await buoc(4, 'Bước 4/4: gửi lịch về app');
      const people = read(); if (!people.length) throw new Error('Không đọc lại được bảng để gửi về app.');
      await goi3('POST', '/lich/import', { people });
      await bao('xong', { ghi: T.ghi.join(' ') }); sessionStorage.removeItem(SS); e.textContent = 'App 58250 đã xếp ca xong tuần ' + dm(L.w) + '.'; e.style.background = '#15803D';
    } catch (x) {
      let ok = true; const td = T.mau ? (T.mau.outerHTML || '').slice(0, 700) : '';
      try { await bao('loi', { loi: x.message, dbg: td }); } catch (y) { ok = false; }
      sessionStorage.removeItem(SS); e.textContent = 'App 58250 đã dừng xếp ca: ' + x.message; e.style.background = '#B91C1C';
      const n = nutLuu(); if (ok && b && (oDoi() || (n && !n.disabled))) { await cho(4000); location.reload(); }   // bỏ phần chưa lưu
    } finally { clearInterval(tim); BAN = false; setTimeout(() => e.remove(), 20000); }
  }
  /** Số ô ca khác với lịch cần có */
  function lechCa(T) { let n = 0; T.ds.forEach(d => Object.keys(T.days[d]).forEach(u => { for (let c = 0; c < 6; c++) { const i = oCa(u, d, c), on = T.days[d][u].indexOf(String(c + 1)) >= 0; if (i ? co(i) !== on : on) n++; } })); return n; }
  async function nghe() {
    if (BAN || document.documentElement.hasAttribute('data-cvql-ve')) return; BAN = true;   // script CVQL chỉ ghé đọc rồi rời trang: đừng nhận lệnh ở tab này
    let L = null;
    try { const j = await goi('GET', '/xc/cho?t=' + TAB + '&v=' + PB); L = j.lenh || null; } catch (e) { /* lượt sau hỏi lại */ } finally { BAN = false; }
    if (L) chay(L);
  }
  setTimeout(nghe, 2500); setInterval(nghe, 15000);
`;
