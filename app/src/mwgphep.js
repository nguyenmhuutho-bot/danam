/** 4.99.0: phần chạy trên trang "Đăng ký phép hộ" của MWG (lich.js › userscript ghép vào đầu, chỉ chạy ở trang này). Máy chủ: src/phep.js.
    Chỉ làm việc trong tab do tiện ích 58250 mở (K58.phep); mở trang bằng tay thì đứng im, không đụng vào form của người dùng.
    Mỗi lượt 1 việc: quét số phép (chỉ đọc) hoặc gửi 1 đơn đã duyệt, xong thì tải lại trang cho form trống rồi nhận việc kế.
    Làm đúng như người bấm: nhập mã, chọn người, chọn loại phép, 2 ô ngày, người duyệt, đọc lại cả form rồi mới bấm Cập nhật, bấm đúng 1 lần.
    Gặp hộp hỏi lạ (duyệt luôn, tạo yêu cầu khoá…) thì KHÔNG bấm, báo nguyên văn cho quản lý. Chuỗi String.raw: không dùng dấu huyền và ${ } bên trong. */
export const PHEP = String.raw`
  if (/\/office\/dang-ky-phep-ho/i.test(location.pathname)) {
    if (typeof K58 === 'undefined' || !K58.phep) return;
    const nfc = s => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim(), hien = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const q = (s, g) => (g || document).querySelector(s), qa = (s, g) => [...(g || document).querySelectorAll(s)];
    const nhip = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
    const cho = async ms => { if (!document.hidden) return new Promise(r => setTimeout(r, ms)); for (const t = performance.now(); performance.now() - t < ms;) await nhip(); };   // tab nền bị Chrome kéo dài hẹn giờ
    const doi = async (f, ms) => { const t = Date.now(); for (;;) { const v = f(); if (v) return v; if (Date.now() - t > ms) return null; await cho(150); } };
    const TAB = sessionStorage.getItem('ph58tab') || (() => { const t = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('ph58tab', t); return t; })();
    const goi1 = (method, path, data) => new Promise((ok, no) => GM_xmlhttpRequest({ method, url: API.replace('/lich/import', path), headers: { 'Content-Type': 'application/json', 'X-Lich-Key': KEY }, data: data ? JSON.stringify(data) : undefined, timeout: 30000,
      onload: r => { let j; try { j = JSON.parse(r.responseText); } catch (e) { return no(new Error('App trả lời lạ.')); } j.error ? no(new Error(j.error)) : ok(j); }, onerror: () => no(new Error('Mất mạng tới app.')), ontimeout: () => no(new Error('App trả lời chậm.')) }));
    const bao = async d => { for (let n = 0; ; n++) try { return await goi1('POST', '/phep/bao', Object.assign({ tab: TAB }, d)); } catch (e) { if (n >= 3) throw e; await cho(2500); } };
    const loi = (t, k) => Object.assign(new Error(t), { k: k || 'trang' });
    const FORM = () => q('[ng-controller="LeftHelpRegistryController"]') || document.body, OT = () => q('searchemployee', FORM()), sel = m => q('select[ng-model="Vacation.' + m + '"]', FORM());
    /** Trang đang tải: lớp phủ #Loading còn hiện hoặc trang còn gọi dữ liệu */
    const ban = () => { const l = q('#Loading'); if (l && hien(l) && parseFloat(getComputedStyle(l).opacity) > .05) return true; try { return window.angular.element(document.body).injector().get('$http').pendingRequests.length > 0; } catch (e) { return false; } };
    const yen = async ms => { let n = 0; return doi(() => { n = ban() ? 0 : n + 1; return n >= 4; }, ms || 20000); };
    const bam = e => { ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(t => e.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true }))); e.click(); };
    const go = (i, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); ['input', 'keyup', 'change'].forEach(t => i.dispatchEvent(t === 'keyup' ? new KeyboardEvent('keyup', { bubbles: true }) : new Event(t, { bubbles: true }))); };
    /** Chữ báo đang hiện trên trang: {t, ok} */
    const TIN = '#toast-container .toast, .toast-message, .swal2-popup, .sweet-alert, .bootbox-body, .modal.in .modal-body, .modal.show .modal-body, .jconfirm-content, .noty_body, .notifyjs-corner, .alert-danger, .alert-success';
    const tin = () => { for (const e of qa(TIN)) { if (!hien(e)) continue; const t = nfc(e.innerText).slice(0, 220); if (t) return { t, e, ok: /thành công/i.test(t) && !/không thành công|chưa thành công|thất bại/i.test(t) }; } return null; };
    const mess = () => { const e = qa('label[ng-if*="mess"]', FORM()).find(hien); return e ? nfc(e.innerText) : ''; };

    /* ---------- chọn nhân viên ---------- */
    const coMa = (t, u) => new RegExp('(^|\\D)' + u + '(\\D|$)').test(t);
    const oNhap = () => { const g = OT(); if (!g) return null; return qa('input', g).find(i => hien(i) && !i.disabled && !/checkbox|radio|hidden/.test(i.type)) || qa('.select2-container--open .select2-search__field').find(hien) || null; };
    /** Dòng gợi ý có đúng mã, không lấy ô đã chọn. Lấy phần tử nhỏ nhất chứa mã rồi leo lên tới dòng bấm được */
    function goiY(u, da) {
      const vung = [OT(), ...qa('.ui-select-choices, .select2-results, .dropdown-menu, .ui-autocomplete, .typeahead, .modal.in, .modal.show')].filter(Boolean), L = [];
      vung.forEach(g => qa('li, tr, a, div, span, p, td', g).forEach(e => { if (!hien(e) || da.has(e) || e.closest('.ui-select-match, .select2-selection')) return; const t = nfc(e.textContent); if (t.length < 160 && coMa(t, u) && !qa('*', e).some(c => hien(c) && coMa(nfc(c.textContent), u))) L.push(e); }));
      const ds = [...new Set(L.map(e => e.closest('.ui-select-choices-row, .select2-results__option, li, tr, [ng-click]') || e))].filter(e => OT() !== e && !e.contains(OT()));
      return ds;
    }
    const daChon = (u, full) => { const g = OT(), t = g ? nfc(g.innerText) : ''; return coMa(t, u) || !!full && t.toLowerCase().indexOf(nfc(full).toLowerCase()) >= 0; };
    /** Các thẻ tên đã chọn trong ô: chỉ được đúng 1 người */
    const the = () => OT() ? qa('.ui-select-match-item, .select2-selection__choice, .select2-search-choice, .bootstrap-tagsinput .tag', OT()).filter(hien).length : 0;
    async function chonNv(u, full) {
      if (!await doi(OT, 15000)) throw loi('Không thấy ô Nhân viên trên trang Đăng ký phép hộ.');
      await yen(); let i = await doi(oNhap, 4000);
      if (!i) { const m = qa('.select2-selection, .ui-select-toggle, .ui-select-match, .select2-choices', OT()).find(hien); if (m) { bam(m); i = await doi(oNhap, 3000); } }
      if (!i) throw loi('Không thấy chỗ nhập mã ở ô Nhân viên.');
      if (the()) throw loi('Ô Nhân viên đã có sẵn người khác.');
      const da = new Set(goiY(u, new Set())); bam(i); i.focus(); await cho(200); go(i, u);
      let D = await doi(() => { const d = goiY(u, da); return d.length ? d : null; }, 6000);
      if (!D) { const n = qa('button, a, [ng-click]', OT()).find(b => hien(b) && /^tìm/i.test(nfc(b.textContent || b.title))); if (n) bam(n); else ['keydown', 'keypress', 'keyup'].forEach(t => i.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }))); D = await doi(() => { const d = goiY(u, da); return d.length ? d : daChon(u, full) ? [] : null; }, 8000); }
      if (!D) throw loi('Nhập mã ' + u + ' mà trang không hiện gợi ý.');
      if (D.length > 1) throw loi('Mã ' + u + ' ra ' + D.length + ' người, máy không dám chọn.');
      if (D[0]) { bam(D[0]); await cho(400); }
      await yen(); if (oNhap() && nfc(oNhap().value) === u) go(oNhap(), '');
      if (!await doi(() => daChon(u, full), 6000)) throw loi('Bấm chọn mã ' + u + ' mà ô Nhân viên không nhận.');
      if (the() > 1) throw loi('Ô Nhân viên có ' + the() + ' người, máy dừng.');
    }

    /* ---------- các ô còn lại ---------- */
    const chuSel = s => s && s.selectedOptions[0] ? nfc(s.selectedOptions[0].textContent) : '';
    async function chonSel(m, dung, ten) {
      const s = await doi(() => { const x = sel(m); return x && [...x.options].some(dung) ? x : null; }, 10000); if (!s) throw loi('Không thấy "' + ten + '" trong danh sách.');
      const o = [...s.options].filter(dung); if (o.length > 1) throw loi('Có ' + o.length + ' lựa chọn "' + ten + '".');
      if (!o[0].selected || s.value !== o[0].value) { s.value = o[0].value; s.dispatchEvent(new Event('change', { bubbles: true })); await cho(300); await yen(); }
      if (!dung(sel(m).selectedOptions[0] || {})) throw loi('Chọn "' + ten + '" mà trang không nhận.');
    }
    const laPn = o => /^nghỉ phép thường niên$/i.test(nfc(o.textContent)), coLoai = ms => doi(() => { const x = sel('VacationTypeID'); return !!x && [...x.options].some(laPn); }, ms);
    const loaiPhep = () => chonSel('VacationTypeID', laPn, 'Nghỉ phép thường niên');
    const ngay = n => q('#dateVacation input[name=' + n + ']', FORM());
    async function datNgay(d) {
      for (let l = 0; l < 3; l++) {
        for (const n of ['from', 'to']) { const i = ngay(n); if (!i) throw loi('Không thấy ô Từ ngày, Đến ngày.'); i.focus(); try { if (window.jQuery && window.jQuery(i).data('datepicker')) window.jQuery(i).datepicker('update', d); } catch (e) { /* gõ thẳng */ } go(i, d); await cho(200); i.blur(); }
        await yen(); if (ngay('from').value === d && ngay('to').value === d) return;
      }
      throw loi('Nhập ngày ' + d + ' mà ô ngày không nhận.');
    }
    /** Người duyệt: có sẵn thì chọn, không thì gõ mã vào ô tìm của select2 */
    async function nguoiDuyet(u) {
      const dung = o => coMa(nfc(o.textContent), u) || String(o.value).replace(/^string:/, '') === u, s = () => q('#target', FORM()); if (!s()) throw loi('Không thấy ô Người duyệt.');
      if (await doi(() => dung(s().selectedOptions[0] || {}), 1500)) return;
      if (![...s().options].some(dung)) {
        const m = q('.select2-selection', s().parentElement); if (!m || s().disabled) throw loi('Người duyệt đang là "' + (chuSel(s()) || 'trống') + '", không đổi được sang ' + u + '.', 'web');
        bam(m); const i = await doi(() => qa('.select2-container--open .select2-search__field').find(hien), 3000); if (!i) throw loi('Không mở được ô tìm Người duyệt.');
        go(i, u); const r = await doi(() => qa('.select2-container--open .select2-results__option').find(e => hien(e) && coMa(nfc(e.textContent), u)), 8000); if (!r) throw loi('Không tìm thấy người duyệt ' + u + '.');
        r.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true })); await cho(400);
      } else { const o = [...s().options].find(dung); s().value = o.value; s().dispatchEvent(new Event('change', { bubbles: true })); await cho(300); }
      await yen(); if (!dung(s().selectedOptions[0] || {})) throw loi('Chọn người duyệt ' + u + ' mà trang không nhận.');
    }
    /** Dòng "Tổng số ngày phép đến thời điểm hiện tại: n" ở khung Thông tin nghỉ phép. Trang để trống số khi hết phép, hoặc không hiện dòng này (anh chốt 27/12: không thấy dòng này = 0) */
    function soPhep() {
      const p = qa('p', FORM()).find(e => hien(e) && /tổng số ngày phép/i.test(nfc(e.textContent))); if (!p) return null;
      const b = q('b', p), t = nfc(b ? b.textContent : '').replace(',', '.'), c = nfc(p.textContent).replace(nfc(b ? b.textContent : ''), '').match(/:\s*(-?\d+(?:[.,]\d+)?)/); return t ? (isNaN(+t) ? null : +t) : c ? +c[1].replace(',', '.') : 0;
    }
    async function docSo() { let cu = null, n = 0; await doi(() => { const s = ban() ? null : soPhep(); n = s != null && s === cu ? n + 1 : 0; cu = s; return n >= 5; }, 12000); return n >= 5 ? cu : null; }   // số đứng yên mới tin
    /** Khung quanh ô Nhân viên, chỉ tên thẻ + lớp, gửi kèm khi lỗi để dò */
    const dbg = () => { const g = OT(); return g ? g.outerHTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').slice(0, 1500) : ''; };

    /** Không thấy dòng số phép: chỉ được coi là 0 khi trang đã tải xong, đúng người, không báo lỗi máy chủ hoặc hết phiên */
    async function khongCo(v) {
      if (!await yen(20000)) throw loi('Trang MWG tải quá lâu.'); if (!daChon(v.u, v.full)) throw loi('Ô Nhân viên bị đổi.');
      const t = tin(); if (t && /lỗi|error|đăng nhập|phiên|kết nối/i.test(t.t)) throw loi('Trang báo: ' + t.t);
    }
    async function quet(v) {
      try {
        await chonNv(v.u, v.full); let n = await docSo(), kx = ''; if (n == null && await coLoai(4000)) { await loaiPhep(); n = await docSo(); }
        if (n == null) { await khongCo(v); n = 0; kx = 'Loại phép trên trang: ' + (sel('VacationTypeID') ? [...sel('VacationTypeID').options].map(o => nfc(o.textContent)).join(', ') : 'không có'); }
        await bao({ quet: v.u, n, kx });
      } catch (e) { await bao({ quet: v.u, loi: e.message, dbg: dbg() }); }
    }
    async function gui(v) {
      let n = null, daBam = false;
      const ket = (st, ghi, k) => bao({ id: v.id, st, ghi, k, n, dbg: st === 'loi' ? dbg() : '' });
      try {
        await chonNv(v.u, v.full); if (await coLoai(8000)) await loaiPhep(); n = await docSo(); if (n == null) { await khongCo(v); n = 0; } if (n < 1) throw loi('Trên MWG đã hết phép.', 'web');
        await datNgay(v.ngay);
        const tg = sel('VacationTimeID'); if (tg && !tg.disabled && hien(tg.parentElement) && !/cả ngày|1 ngày|nguyên ngày/i.test(chuSel(tg)) && [...tg.options].some(o => /cả ngày|nguyên ngày/i.test(nfc(o.textContent)))) await chonSel('VacationTimeID', o => /cả ngày|nguyên ngày/i.test(nfc(o.textContent)), 'Cả ngày');
        await nguoiDuyet(v.duyet); await yen();
        // đọc lại cả form lần cuối
        if (!daChon(v.u, v.full)) throw loi('Ô Nhân viên bị đổi.'); if (!/^nghỉ phép thường niên$/i.test(chuSel(sel('VacationTypeID')))) throw loi('Loại phép bị đổi.'); if (ngay('from').value !== v.ngay || ngay('to').value !== v.ngay) throw loi('Ô ngày bị đổi.');
        if (/nửa|1\/2|buổi|0[.,]5/i.test(chuSel(tg))) throw loi('Thời gian nghỉ đang là "' + chuSel(tg) + '", không phải cả ngày.');
        if (mess()) throw loi(mess(), 'web');
        const nut = qa('button[ng-click="addVacation()"]', FORM()).find(hien); if (!nut || nut.disabled) throw loi('Không thấy nút Cập nhật.'); if (tin()) { const t = tin(); if (!t.ok) throw loi('Trang báo: ' + t.t, 'web'); }
        const r = await bao({ id: v.id, bam: 1 }); if (!r.ok) return;   // app đã dừng, đã khoá hoặc đơn không còn: không bấm
        const hop = []; window.alert = m => { hop.push(nfc(m)); }; window.confirm = m => { hop.push(nfc(m)); return false; };
        daBam = true; nut.click();
        const kq = await doi(() => { if (hop.length) return { t: hop[0], ok: /thành công/i.test(hop[0]) && !/không thành công/i.test(hop[0]) }; const m = q('#modalApprove'); if (m && hien(m)) return { hoi: 1, t: nfc((q('.modal-body', m) || m).innerText).slice(0, 160) }; return tin() || (mess() ? { t: mess() } : null); }, 30000);
        if (!kq) return await ket('xem', 'Trang không báo gì sau khi bấm Cập nhật.');
        if (kq.ok) return await ket('xong', kq.t);
        if (kq.hoi || /\?\s*$|đồng ý|xác nhận/i.test(kq.t)) return await ket('xem', 'Trang hỏi "' + kq.t + '", máy không bấm.');
        await ket('loi', kq.t, 'web');
      } catch (e) { await ket(daBam ? 'xem' : 'loi', e.message, e.k || 'trang'); }
    }
    let dang = false;
    const nghe = async () => {
      if (dang) return; dang = true;
      try { const v = await goi1('GET', '/phep/viec?t=' + TAB); if (v.quet) await quet(v.quet); else if (v.don) await gui(v.don); else { dang = false; return; } }
      catch (e) { await new Promise(r => setTimeout(r, 20000)); }   // mất mạng: tải lại rồi hỏi app, app tự biết đơn nào đang dở
      await cho(1200); location.reload();
    };
    setTimeout(nghe, 2500); setInterval(nghe, 15000);
    return;
  }
`;
