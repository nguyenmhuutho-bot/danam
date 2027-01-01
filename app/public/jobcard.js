/* Jobcard (4.101.0): máy sửa xong cần trả khách + máy tới hạn thanh lý, app tự lọc từ 2 sheet hệ thống; báo xong ở đây thì app tự chọn đúng ô trong sheet.
   Máy chủ app/src/jobcard.js (/api/jc*). Dùng lại CSS qs- + ô ảnh của quyst.js (window.QST); CSS riêng bắt đầu bằng jc5-. Link: /#jobcard[=<loại>_<mã>] */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, Q = () => window.QST, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const vn = ms => new Date(ms + 7 * 3600e3).toISOString(), dm = ms => vn(ms).slice(8, 10) + '/' + vn(ms).slice(5, 7), hm = ms => vn(ms).slice(11, 16);
  const tien = v => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+$)/g, '.') + 'đ';
  const LOAI = { tra: 'Cần trả khách', tl: 'Tới hạn thanh lý' }, TEN = { tra: 'Đã trả khách', hen: 'Khách chưa nhận', kho: 'Đã chuyển kho', huy: 'Huỷ thanh lý', khac: 'Đã xử lý' };
  const CSS = '<style data-keep id="jc5css">' +
    '.jc5-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center}.jc5-3 b{display:block;font:800 36px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif}.jc5-3 span{font-size:12.5px;font-weight:600;opacity:.88}.jc5-3 .y b{color:#F5C330}' +
    '.jc5-s{margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.16);font-size:13px;font-weight:600;line-height:1.45;opacity:.9}' +
    '.jc5-r{display:block;width:100%;padding:12px 14px;text-align:left;color:var(--a-ink)}.jc5-r+.jc5-r{border-top:1px solid var(--a-line)}.jc5-r:active{background:var(--a-bsoft)}.jc5-r p{margin:0;font-size:14.5px;line-height:1.5;overflow-wrap:anywhere}.jc5-r b{font-weight:800}.jc5-p{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
    '.jc5-n{margin:0 0 12px;padding:12px 14px;border-radius:16px;background:var(--a-bsoft);color:var(--a-ink);font-size:14px;line-height:1.5}.jc5-n.r{background:var(--a-rsoft);color:var(--a-red)}.jc5-n p{margin:0}.jc5-n p+p{margin-top:8px}' +
    '.jc5-ck{display:inline-block;padding:8px 0;margin:-8px 0;font-weight:800;text-decoration:underline;text-underline-offset:3px;color:var(--a-ink)}' +
    '.jc5-b{display:grid;gap:10px;margin:14px 0}.jc5-t{margin:0 0 12px;font-size:15.5px;line-height:1.5;font-weight:600;color:var(--a-ink);overflow-wrap:anywhere}' +
    '</style>';
  const css = () => { if (Q()) Q().css(); if (!document.getElementById('jc5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, o) => { css(); return A().sheet(Object.assign({ title, html, full: false }, o || {})); };
  const err = (el, e) => { el.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; };
  const fresh = () => { if (window.B4 && B4.load) B4.load(); if (window.CCA && CCA.tai) CCA.tai(); };
  const box = l => '<div class="qs-c">' + l.join('') + '</div>', H3 = t => '<div class="qs-h"><h3>' + t + '</h3></div>';
  const chuHtml = v => '<b>' + esc(v.ma) + '</b>' + esc(v.chu.slice(v.ma.length));   // JC - Tên SP - IMEI - Nội dung, trống phần nào thì bỏ phần đó
  /** Hướng dẫn trên đầu sheet viết hoa hết → chữ thường cho dễ đọc */
  const hdHtml = s => s.split('\n').map(x => { x = x.replace(/^\d+\.\s*/, '').toLowerCase().replace(/\bwms\b/g, 'WMS').replace(/\s+,/g, ','); return '<p>' + esc(x.charAt(0).toUpperCase() + x.slice(1)) + '.</p>'; }).join('');

  function vRow(v) {
    const p = [v.phi && v.st !== 'xong' ? '<span class="qs-p y">Thu khách ' + tien(v.phi) + '</span>' : '', v.st === 'hen' && v.ghi ? '<span class="qs-p" style="white-space:normal">' + esc(v.ghi) + '</span>' : '', v.nv && v.st !== 'xong' ? '<span class="qs-p">Giao ' + esc(v.nv) + '</span>' : '', v.st === 'xong' ? '<span class="qs-p g">' + TEN[v.kq] + '</span><span class="qs-p">' + esc((v.by_ ? short(v.by_) + ' ' : '') + dm(v.at)) + '</span>' : ''].filter(Boolean);
    return '<button type="button" class="jc5-r" data-jc="ct" data-id="' + esc(v.id) + '"><p>' + chuHtml(v) + '</p>' + (p.length ? '<span class="jc5-p">' + p.join('') + '</span>' : '') + '</button>';
  }

  /* ================= Màn chính ================= */
  let MAIN = null, D = null;
  const load = async () => { D = await J('/api/jc'); };
  const reload = () => load().then(() => MAIN && MAIN.draw()).catch(e => toast(e.message, 'err'));
  async function open(id) {
    css(); id = id === '1' ? '' : id;
    if (MAIN && MAIN.el.isConnected && MAIN.el.classList.contains('on')) { await reload(); if (id) ctSheet(id, reload); return; }
    if (id) return ctSheet(id, fresh);   // mở thẳng 1 máy (thông báo, Cuối ca): đóng lại là về đúng màn đang đứng
    const s = A().sheet({ title: 'Jobcard', html: '<div class="sk" style="height:130px"></div>', onClose: () => { if (MAIN === s) MAIN = null; fresh(); } });
    MAIN = s; s.draw = () => { const y = s.body.scrollTop; s.body.innerHTML = mainHtml(D); s.body.scrollTop = y; };
    s.body.addEventListener('click', click);
    try { await load(); s.draw(); } catch (e) { err(s.body, e); }
  }
  function mainHtml(d) {
    const can = l => d.ds.filter(v => v.loai === l && !v.st), hen = d.ds.filter(v => v.st === 'hen'), t = can('tra'), l = can('tl'), at = Math.min(...['tra', 'tl'].map(k => d.sheet[k]).filter(x => x.co && x.at).map(x => x.at));
    const thieu = ['tra', 'tl'].filter(k => !d.sheet[k].co);
    return '<div class="qs-k"><div class="jc5-3"><div class="' + (t.length ? 'y' : '') + '"><b>' + t.length + '</b><span>Cần trả khách</span></div><div class="' + (l.length ? 'y' : '') + '"><b>' + l.length + '</b><span>Tới hạn thanh lý</span></div><div><b>' + hen.length + '</b><span>Khách chưa nhận</span></div></div>' +
      '<p class="jc5-s">' + (isFinite(at) ? 'Đọc sheet lúc ' + hm(at) + ' ngày ' + dm(at) : 'Chưa đọc được sheet') + '</p></div>' +
      ['tra', 'tl'].map(k => d.sheet[k].err ? '<div class="jc5-n r">Sheet ' + LOAI[k].toLowerCase() + ' đọc bị lỗi: ' + esc(d.sheet[k].err) + '</div>' : '').join('') +
      (thieu.length && !d.ql ? '<div class="jc5-n">Quản lý chưa gắn link sheet ' + thieu.map(k => LOAI[k].toLowerCase()).join(', ') + '.</div>' : '') +
      [['tra', t], ['tl', l]].map(x => H3(LOAI[x[0]] + ' · ' + x[1].length) + (x[1].length ? box(x[1].map(vRow)) : '<p class="qs-sm">Không có máy nào.</p>')).join('') +
      (hen.length ? H3('Khách chưa nhận · ' + hen.length) + box(hen.map(vRow)) : '') +
      (d.cu.length ? H3('Đã xử lý trong 30 ngày') + box(d.cu.map(vRow)) : '') +
      (window.QT5 ? QT5.nut('bhapp', 'Quy trình bảo hành trên app') : '') +
      (d.ql ? '<button type="button" class="a3-btn sec sm" data-jc="doc" style="margin-top:4px">' + ic('clock') + 'Đọc lại sheet</button><p style="text-align:center;margin:8px 0 0"><button type="button" class="qs-lk" data-jc="link">Đổi link sheet Jobcard</button></p>' : '');
  }
  function click(e) {
    const b = e.target.closest('[data-jc]'); if (!b) return; const a = b.dataset.jc;
    if (a === 'ct') return ctSheet(b.dataset.id, reload);
    if (a === 'link') return linkSheet();
    if (a === 'doc') return Q().run(b, async () => { toast('Đang đọc sheet…'); const r = await J('/api/jc/doc', {}); await reload(); toast(r.moi ? 'Có ' + r.moi + ' Jobcard mới' : 'Đã đọc, không có máy mới'); });
  }
  function linkSheet() {
    const o = (k, g) => '<label class="a3-lb">Sheet ' + LOAI[k].toLowerCase() + (D.sheet[k].co ? ' (đã gắn)' : '') + '</label><input class="a3-in" data-l="' + k + '" autocomplete="off" placeholder="' + g + '">';
    const s = sheet('Link sheet Jobcard', '<p class="qs-sm">Dán link mới vào ô cần đổi, ô để trống thì giữ link cũ. Sheet thanh lý mỗi tháng 1 file, sang tháng thì dán link mới vào đây.</p>' + o('tra', 'https://docs.google.com/spreadsheets/…') + o('tl', 'https://docs.google.com/spreadsheets/…') + '<button type="button" class="a3-btn" data-x style="margin-top:16px">Lưu và đọc thử</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => {
      const L = [...s.body.querySelectorAll('[data-l]')].filter(x => x.value.trim()); if (!L.length) throw new Error('Dán ít nhất 1 link.');
      const kq = []; for (const x of L) { const r = await J('/api/jc/cfg', { loai: x.dataset.l, link: x.value }); kq.push(LOAI[x.dataset.l] + ': ' + r.minh + ' máy của siêu thị mình'); x.value = ''; }
      s.close(); toast(kq.join(' · ')); setTimeout(reload, 200);
    });
  }

  /* ================= 1 máy ================= */
  function ctSheet(id, after) {
    let g = null, doi = false;
    const s = sheet('Chi tiết Jobcard', '<div class="sk" style="height:220px"></div>', { onClose: () => { if (doi && after) after(); } });
    const draw = v => {
      g = v; const kv = (k, x) => x ? '<div class="qs-kv"><span>' + k + '</span><b>' + x + '</b></div>' : '', co = a => v.can.indexOf(a) >= 0;
      const nut = v.loai === 'tra' ? [['tra', 'Đã trả khách', 1], ['hen', 'Khách chưa nhận']] : [['kho', 'Đã chuyển kho', 1], ['tra', 'Đã trả khách'], ['huy', 'Huỷ thanh lý']], phu = [['gan', v.nv ? 'Đổi người phụ trách' : 'Giao cho nhân viên'], ['lai', 'Chọn nhầm, làm lại']].filter(x => co(x[0]));
      s.body.innerHTML = '<p class="jc5-t">' + chuHtml(v) + '</p>' + (v.st === 'xong' ? '<p style="margin:0 0 12px"><span class="qs-p g">' + TEN[v.kq] + '</span></p>' : v.st === 'hen' ? '<p style="margin:0 0 12px"><span class="qs-p y">Khách chưa nhận</span></p>' : v.st === 'het' ? '<div class="jc5-n">Máy này không còn trong sheet.</div>' : '') +
        '<div class="a3c">' + kv('Jobcard', '<button type="button" class="jc5-ck" data-a="copy">' + esc(v.ma) + '</button>') + kv('Loại', esc(v.lc)) + kv('IMEI', esc(v.imei)) + kv('Thu khách', v.phi ? tien(v.phi) : '') + kv('Đã nhắc', esc(v.lan)) + kv('Phụ trách', esc(v.nv)) + kv('Mã bill', esc(v.bill)) + kv('Ghi chú', esc(v.ghi)) + '</div>' +
        (nut.some(x => co(x[0])) ? '<div class="jc5-n">' + (v.loai === 'tra' ? '<p>Khách nhận rồi thì trả Jobcard trên WMS trước' + (v.phi ? ', thu đủ ' + tien(v.phi) : '') + ', xong mới bấm ở đây.</p>' : v.hd ? hdHtml(v.hd) : '<p>Làm xong trên WMS trước, rồi mới bấm ở đây.</p>') + '</div><div class="jc5-b">' + nut.filter(x => co(x[0])).map(x => '<button type="button" class="a3-btn' + (x[2] ? '' : ' sec') + '" data-a="' + x[0] + '">' + (x[0] === 'hen' ? '' : ic('cam')) + x[1] + '</button>').join('') + '</div>' : '') +
        (v.anh.length ? H3('Ảnh đã gửi') + Q().anhHtml(v.anh) : '') +
        (phu.length ? '<div class="a3-chips" style="margin-top:12px">' + phu.map(x => '<button type="button" class="a3-chip" data-a="' + x[0] + '" style="min-height:44px">' + x[1] + '</button>').join('') + '</div>' : '') +
        H3('Lịch sử') + '<ul class="qs-ls">' + v.ls.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>';
      if (v.anh.length) Q().anhLoad(s.body, v.id, '/api/jc/anh');
    };
    const act = async (a, o) => {
      let r; try { r = await J('/api/jc/act', Object.assign({ id: g.id, a }, o)); } catch (e) { doi = true; J('/api/jc/ct?id=' + encodeURIComponent(id)).then(draw).catch(() => {}); throw e; }
      doi = true; draw(Object.assign({ hd: g.hd }, r)); if (r.st === 'xong' && window.UXFX) UXFX.ok('Đã chọn trong sheet'); else toast(a === 'gan' ? r.nv ? 'Đã giao cho ' + r.nv : 'Ai làm cũng được' : a === 'lai' ? 'Đã xoá lựa chọn trong sheet' : 'Đã chọn trong sheet');
    };
    s.body.addEventListener('click', e => {
      const x = e.target.closest('[data-xem]'); if (x) return anhXem(g, +x.dataset.xem);
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'copy') return navigator.clipboard.writeText(g.ma).then(() => toast('Đã copy mã Jobcard'), () => toast('Chạm giữ mã để copy'));
      if (a === 'gan') return ganSheet(g, o => act(a, o));
      if (a === 'hen' || a === 'lai') return lySheet(g, a, o => act(a, o));
      xongSheet(g, a, o => act(a, o));
    });
    J('/api/jc/ct?id=' + encodeURIComponent(id)).then(draw).catch(e => err(s.body, e));
  }
  function anhXem(v, i) {
    const s = sheet('Ảnh Jobcard', v.anh.map(id => '<button type="button" style="display:block;width:100%;margin-bottom:12px"><img data-anh="' + esc(id) + '" alt="Ảnh Jobcard" style="width:100%;border-radius:14px;display:block"></button>').join(''), { full: true });
    Q().anhLoad(s.body, v.id, '/api/jc/anh'); setTimeout(() => { const el = s.body.children[i]; if (el && i) el.scrollIntoView(); }, 600);
  }
  function xongSheet(v, a, fn) {
    const G = { tra: 'Chụp màn hình WMS đã trả khách, hoặc biên nhận có chữ ký khách.', kho: 'Chụp bill giao nhận nội bộ.', huy: 'Chụp màn hình đã huỷ thanh lý.' };
    const s = sheet(TEN[a], '<p class="jc5-t">' + chuHtml(v) + '</p>' + (a === 'kho' ? '<label class="a3-lb">Mã bill giao nhận nội bộ</label><input class="a3-in" id="jcB" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="VD: 01896NB26120001234">' : '') + '<label class="a3-lb">1 ảnh (bắt buộc)</label><p class="qs-sm" style="margin:0 4px 4px">' + G[a] + '</p><div id="jcA"></div><button type="button" class="a3-btn" data-x style="margin-top:16px">' + ic('check') + 'Hoàn tất</button>');
    const q = x => s.body.querySelector(x), an = Q().anhBox(q('#jcA'), 4, '/api/jc/up');
    q('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const bill = a === 'kho' ? q('#jcB').value.trim() : ''; if (a === 'kho' && !bill) throw new Error('Nhập mã bill giao nhận nội bộ.'); if (!an.n()) throw new Error('Gửi 1 ảnh mới hoàn tất được.'); await fn({ anh: await an.ids(), bill }); s.close(); });
  }
  function lySheet(v, a, fn) {
    const h = a === 'hen', s = sheet(h ? 'Khách chưa nhận' : 'Làm lại', '<p class="jc5-t">' + chuHtml(v) + '</p><p class="qs-sm">' + (h ? 'Lý do ghi vào cột Ghi chú trong sheet. Khi khách tới nhận thì mở lại, bấm Đã trả khách.' : 'App xoá lựa chọn trong sheet, máy này quay lại mục cần xử lý.') + '</p><textarea class="a3-ta" id="jcY" maxlength="200" style="min-height:80px" aria-label="Lý do" placeholder="' + (h ? 'VD: Khách hẹn chiều thứ 7 qua lấy' : 'VD: Chọn nhầm máy') + '"></textarea><button type="button" class="a3-btn" data-x style="margin-top:14px">' + (h ? 'Lưu' : 'Xoá lựa chọn') + '</button>');
    s.body.querySelector('[data-x]').onclick = e => Q().run(e.currentTarget, async () => { const ghi = s.body.querySelector('#jcY').value.trim(); if (ghi.length < 3) throw new Error('Ghi lý do.'); await fn({ ghi }); s.close(); });
  }
  function ganSheet(v, fn) {
    const s = sheet('Ai phụ trách máy này?', '<div class="sk" style="height:200px"></div>');
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) Q().run(b, async () => { await fn({ den: b.dataset.n }); s.close(); }); });
    J('/api/jc/nv').then(l => { s.body.innerHTML = '<p class="qs-sm">Người được giao nhận thông báo ngay.</p>' + box((v.nv ? ['<button type="button" class="qs-g" data-n=""><span class="qs-t"><b>Không giao riêng</b><small>Ai làm cũng được</small></span></button>'] : []).concat(l.filter(x => x.n !== v.nv).map(x => '<button type="button" class="qs-g" data-n="' + esc(x.n) + '"><span class="qs-t"><b>' + esc(x.n) + '</b></span>' + (x.off ? '<span class="qs-p">Hôm nay nghỉ</span>' : '') + '</button>'))); }).catch(e => err(s.body, e));
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-jc-open]'); if (b) open(b.dataset.jcOpen); });
  window.JCB = { open };
})();
