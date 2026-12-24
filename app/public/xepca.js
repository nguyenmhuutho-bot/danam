/* Xếp ca nháp (4.56.0): window.XCA = { open() }. Chỉ quản lý. Máy chủ app/src/xepca.js (/api/xc*): app chia ca, quản lý chạm ô để đổi, duyệt rồi nhập lên trang phân ca MWG.
   Dùng lại nút bận của quyst.js (QST.run), bảng .ca-t + màu .ca-c của app3.js. Lớp CSS xc-. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t), run = (b, f) => window.QST.run(b, f);
  const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), so = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const them = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const CHON = ['123', '456', '123456', '1234', '1235', '12345', '23456', '2456', ''];
  const gon = c => !c ? 'OFF' : c === '1235' ? '123-5' : c.length > 3 && '123456'.indexOf(c) >= 0 ? c[0] + '-' + c[c.length - 1] : c;
  const mau = c => !c ? 'OFF' : c === '123' ? 'SANG' : c === '456' ? 'TOI' : c === '123456' ? 'DUP' : 'GAY';
  const CSS = `<style data-keep id="xccss">
.xc-c{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);margin-bottom:12px;padding:14px 16px;color:var(--a-ink)}.xc-c.t{padding:10px 8px}
.xc-c h3{margin:0 0 4px;font-size:16px;font-weight:800}.xc-c p{margin:0;font-size:14px;line-height:1.5;color:var(--a-mut)}
.xc-st{display:flex;align-items:center;gap:10px}.xc-st>div{flex:1;min-width:0}.xc-st i{width:42px;height:42px;flex:none;border-radius:14px;display:grid;place-items:center;background:#DCFCE7;color:#15803D}.xc-st i.r{background:#FEF3C7;color:#92400E}.xc-st i svg{width:22px;height:22px}
.xc-l{margin:10px 0 0;padding:0;list-style:none}.xc-l li{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--a-line);font-size:14px;line-height:1.45}.xc-l b{flex:none;width:28px}
.xc-t.ca-t{font-size:12px}.xc-t.ca-t th:first-child{width:78px}.xc-t td{padding:0 1px}.xc-t td:first-child{line-height:1.2;font-size:13px}.xc-t td:first-child small{display:block;font-size:12px;font-weight:600;color:var(--a-mut)}.xc-t td:first-child u{text-decoration:none;color:var(--a-amber,#B45309)}
.xc-o{position:relative;width:100%;min-height:44px;border-radius:9px;padding:0!important;font-size:12.5px!important;letter-spacing:-.2px;font-weight:800;touch-action:manipulation}.xc-o.tay::after{content:"";position:absolute;right:4px;top:4px;width:6px;height:6px;border-radius:50%;background:currentColor}.xc-o:active{transform:scale(.94)}
.xc-t tr.n td{padding-top:8px;font-size:12px;font-weight:800;color:var(--a-mut);text-align:left}.xc-t tr.s td{font-size:12.5px;font-weight:700;line-height:1.35;padding:6px 0}.xc-t tr.s td.x{color:#DC2626}
.xc-g{display:flex;gap:10px;margin:0 0 12px}.xc-g .a3-btn{flex:1}
.xc-k{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 4px}.xc-k .ca-c{min-height:48px;padding:0;font-size:14px}.xc-k .on{box-shadow:0 0 0 3px var(--a-ink)}
.xc-d{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;text-align:left;color:var(--a-ink);font-size:15px;font-weight:700}.xc-d+.xc-d{border-top:1px solid var(--a-line)}.xc-d span:first-child{flex:1}.xc-d .ca-c{padding:6px 10px}
.xc-f{display:grid;grid-template-columns:1fr 64px 64px;gap:8px;align-items:center;font-size:14px;font-weight:600}.xc-f .a3-in{margin:0;text-align:center;padding:0 4px;min-width:0;width:100%;box-sizing:border-box}.xc-f small{font-size:12.5px;font-weight:700;color:var(--a-mut);text-align:center}
</style>`;
  let W = '', D = null, SH = null;
  const LUAT = d => 'T2 đến T5 mỗi ca ' + d.cf.q[0] + ' bạn, T6 đến CN mỗi ca ' + d.cf.q[1] + ' bạn. Mỗi ca ít nhất ' + d.cf.cungMin.join(' và ') + ' bạn cứng.';

  function open() {
    if (!document.getElementById('xccss')) document.head.insertAdjacentHTML('beforeend', CSS);
    W = ''; D = null; SH = A().sheet({ title: 'Xếp ca', html: '<div class="sk" style="height:90px"></div><div class="sk" style="height:320px"></div>', onClose: () => { SH = null; } });
    SH.body.addEventListener('click', bam); return load();
  }
  async function load() { try { D = await J('/api/xc' + (W ? '?week=' + W : '')); W = D.week; draw(); } catch (e) { if (SH) SH.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; } }
  const nhan = d => { D = d; draw(); };

  function draw() {
    if (!SH || !D) return; const d = D, top = SH.body.scrollTop;
    let h = '<div class="li-wk"><button class="a3-btn sec sm" data-xc="w" data-n="-7" aria-label="Tuần trước"' + (d.week <= d.dau ? ' disabled' : '') + '>‹</button><b>T2 ' + dm(d.days[0]) + ' → CN ' + dm(d.days[6]) + '</b><button class="a3-btn sec sm" data-xc="w" data-n="7" aria-label="Tuần sau"' + (d.week >= them(d.dau, 28) ? ' disabled' : '') + '>›</button></div>';
    const xin = d.ppl.map(p => p.xin.indexOf(true) >= 0 ? p.ten + ' ' + DOW[p.xin.indexOf(true)] : '').filter(Boolean);
    const cho = xin.length ? '<div class="xc-c"><h3>Đơn OFF chờ duyệt</h3><p>' + esc(xin.join(', ')) + '. Chưa duyệt thì app vẫn xếp đi làm.</p><button class="a3-btn sec" data-xc="off" style="width:100%;margin-top:10px">Xem đơn OFF</button></div>' : '';
    if (!d.g) {
      SH.body.innerHTML = h + cho + '<div class="xc-c"><h3>Chưa xếp ca tuần này</h3><p>' + LUAT(d) + (d.now < d.lock ? ' Còn đang mở đăng ký OFF, 08:00 thứ 6 ' + dm(them(d.week, -3)) + ' app khoá rồi tự xếp. Xếp thử trước cũng được.' : '') + '</p></div>' +
        '<div class="xc-g"><button class="a3-btn" data-xc="xep">Xếp ca</button></div>' + caiDat(d); return;
    }
    h += '<div class="xc-c"><div class="xc-st"><i class="' + (d.loi.length ? 'r' : '') + '">' + ic(d.loi.length ? 'alert' : 'check') + '</i><div><h3>' + (d.ok ? 'Đã duyệt' : 'Bản nháp') + (d.loi.length ? ', ' + d.loi.length + ' chỗ cần xem' : ', đủ người mọi ca') + '</h3><p>' + (d.ok ? 'Trên máy tính, mở trang phân ca MWG, chọn Từ ngày ' + dm(d.days[0]) + ', bấm Xem, rồi bấm lần lượt 3 nút vàng góc phải: Điền lịch, Kho, Thu ngân. Sau mỗi nút xem lại và bấm Cập nhật. Cuối cùng bấm Gửi lên app.' : 'Chạm 1 ô để đổi ca. Nhân viên chưa thấy bảng này.') + '</p></div></div>' +
      (d.loi.length ? '<ul class="xc-l">' + d.loi.map(x => '<li><b>' + DOW[x.i] + '</b><span>' + esc(x.t) + '</span></li>').join('') + '</ul>' : '') +
      (d.mwg ? '<p style="margin-top:8px">' + (d.lech ? 'Lịch MWG đang có trên app khác bảng này ' + d.lech + ' ô.' : 'Lịch MWG trên app khớp với bảng này.') + '</p>' : '') + '</div>' + cho;
    const TEN = { ai: 'All In One', td: 'Tiếp Đón', ql: 'Quản lý, Trưởng ca' }; let g = '';
    h += '<div class="xc-c t"><table class="ca-t xc-t"><thead><tr><th></th>' + d.days.map((x, i) => '<th class="' + (x === d.today ? 'today' : '') + '">' + DOW[i] + '<br><b>' + +x.slice(8) + '</b></th>').join('') + '</tr></thead><tbody>';
    const tong = '<tr class="s"><td>123 / 456</td>' + d.ng.map(x => '<td class="' + (x.am !== x.q || x.pm !== x.q ? 'x' : '') + '">' + x.am + '/' + x.pm + '</td>').join('') + '</tr><tr class="s"><td>Bạn cứng</td>' + d.ng.map(x => '<td class="' + (x.cs < x.m || x.ct < x.m ? 'x' : '') + '">' + x.cs + '/' + x.ct + '</td>').join('') + '</tr>';
    d.ppl.forEach(p => {
      if (p.g !== g) { if (g === 'ai') h += tong; g = p.g; h += '<tr class="n"><td colspan="8">' + TEN[g] + '</td></tr>'; }
      const G = d.gio[p.u];
      h += '<tr><td>' + esc(p.ten) + (p.cung ? ' <u title="Nhân viên cứng">★</u>' : '') + '<small>' + so(G[0]) + ' giờ</small></td>' + d.g[p.u].map((c, i) => '<td><button type="button" class="ca-c xc-o ' + mau(c) + ((d.tay[p.u] || []).indexOf(i) >= 0 ? ' tay' : '') + '" data-xc="o" data-u="' + esc(p.u) + '" data-i="' + i + '" aria-label="' + esc(p.ten + ' ' + DOW[i] + ': ' + (c ? 'ca ' + c : 'OFF')) + '">' + gon(c) + '</button></td>').join('') + '</tr>';
    });
    if (g === 'ai') h += tong;
    h += '</tbody></table><p style="margin:6px 6px 2px;font-size:12.5px">1-6 là làm cả ngày. ★ là nhân viên cứng. Chấm tròn là ô bạn sửa tay.</p></div>';
    h += d.ok ? '<div class="xc-g"><button class="a3-btn sec" data-xc="mo">Mở lại để sửa</button></div>' : '<div class="xc-g"><button class="a3-btn sec" data-xc="xep">Xếp lại</button><button class="a3-btn" data-xc="ok">Duyệt</button></div>';
    SH.body.innerHTML = h + caiDat(d); SH.body.scrollTop = top;
  }

  const caiDat = d => '<div class="xc-c"><button type="button" class="xc-d" data-xc="cf"><span>Cài đặt xếp ca<small style="display:block;font-size:13px;font-weight:600;color:var(--a-mut)">Số bạn mỗi ca, nhân viên cứng, luật OFF</small></span>' + ic('chev') + '</button></div>';

  /** Chạm 1 ô: chọn ca khác, hoặc đổi ca với 1 bạn cùng ngày (không làm lệch số người) */
  function oSheet(u, i) {
    if (D.ok) return toast('Lịch đã duyệt. Bấm Mở lại để sửa.');
    const p = D.ppl.find(x => x.u === u), c = D.g[u][i], ban = D.ppl.filter(x => x.g === p.g && x.u !== u && D.g[x.u][i] !== c && !(x.off[i] || p.off[i]));
    const s = A().sheet({ title: p.ten + ' · ' + DOW[i] + ' ' + dm(D.days[i]), full: false, html:
      '<div class="xc-c"><h3>Chọn ca</h3>' + (p.off[i] ? '<p>Bạn này đăng ký OFF ngày này.</p>' : '') + '<div class="xc-k">' + CHON.map(x => '<button type="button" class="ca-c ' + mau(x) + (x === c ? ' on' : '') + '" data-c="' + x + '">' + (x || 'OFF') + '</button>').join('') + '</div></div>' +
      (ban.length ? '<div class="xc-c"><h3>Hoặc đổi ca với</h3><p>Đổi 2 bạn cho nhau thì số người mỗi ca giữ nguyên.</p>' + ban.map(x => '<button type="button" class="xc-d" data-v="' + esc(x.u) + '"><span>' + esc(x.ten) + (x.cung ? ' ★' : '') + '</span><span class="ca-c ' + mau(D.g[x.u][i]) + '">' + (D.g[x.u][i] || 'OFF') + '</span></button>').join('') + '</div>' : '') });
    s.body.addEventListener('click', e => {
      const b = e.target.closest('[data-c],[data-v]'); if (!b) return;
      const v = b.dataset.v, ds = v ? [{ u, i, c: D.g[v][i] }, { u: v, i, c }] : [{ u, i, c: b.dataset.c }];
      if (!v && b.dataset.c === c) return s.close();
      run(b, async () => { nhan(await J('/api/xc/o', { week: W, ds })); s.close(); });
    });
  }

  function cfSheet() {
    const c = D.cf, AI = D.ppl.filter(p => p.g === 'ai'), I = (k, v, t) => '<input class="a3-in" inputmode="numeric" data-k="' + k + '" value="' + v + '" aria-label="' + t + '">';
    const s = A().sheet({ title: 'Cài đặt xếp ca', full: false, html:
      '<div class="xc-c"><div class="xc-f"><span></span><small>T2–T5</small><small>T6–CN</small><span>Số bạn mỗi ca</span>' + I('q0', c.q[0], 'Số bạn mỗi ca T2 đến T5') + I('q1', c.q[1], 'Số bạn mỗi ca T6 đến CN') + '<span>Bạn cứng ít nhất</span>' + I('m0', c.cungMin[0], 'Bạn cứng T2 đến T5') + I('m1', c.cungMin[1], 'Bạn cứng T6 đến CN') + '</div></div>' +
      '<div class="xc-c"><h3>Nhân viên cứng</h3><div class="a3-chips" style="flex-wrap:wrap;margin-top:8px">' + AI.map(p => '<button type="button" class="a3-chip' + (p.cung ? ' on' : '') + '" aria-pressed="' + p.cung + '" data-t="' + esc(p.ten) + '">' + esc(p.ten) + '</button>').join('') + '</div></div>' +
      '<div class="xc-c"><h3>Đăng ký OFF</h3><div class="xc-f" style="grid-template-columns:1fr 76px;margin-top:8px"><span>Số bạn OFF tối đa mỗi ngày</span>' + I('off', c.off, 'Số bạn OFF tối đa mỗi ngày') + '<span>Từ bao nhiêu % doanh thu dự kiến thì OFF không cần duyệt</span>' + I('moc', c.moc, 'Mốc phần trăm') + '</div></div>' +
      '<div class="xc-g"><button class="a3-btn" data-luu>Lưu</button></div>' });
    s.body.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'), l = e.target.closest('[data-luu]'); if (t) { t.classList.toggle('on'); t.setAttribute('aria-pressed', t.classList.contains('on')); return; }
      if (!l) return; const v = k => s.body.querySelector('[data-k=' + k + ']').value;
      run(l, async () => { nhan(await J('/api/xc/cf', { week: W, q: [v('q0'), v('q1')], cungMin: [v('m0'), v('m1')], off: v('off'), moc: v('moc'), cung: [...s.body.querySelectorAll('[data-t].on')].map(x => x.dataset.t) })); s.close(); toast(D.g ? 'Đã lưu. Bấm Xếp lại để chia theo luật mới.' : 'Đã lưu'); });
    });
  }

  function bam(e) {
    const b = e.target.closest('[data-xc]'); if (!b || b.disabled) return; const a = b.dataset.xc;
    if (a === 'w') { W = them(D.week, +b.dataset.n); return load(); }
    if (a === 'o') return oSheet(b.dataset.u, +b.dataset.i);
    if (a === 'cf') return cfSheet();
    if (a === 'off') { const n = document.querySelectorAll('.sh').length; A().hash('/#lich'); const t = setInterval(() => { if (!SH) return clearInterval(t); if (document.querySelectorAll('.sh').length <= n) { clearInterval(t); load(); } }, 700); return; }   // duyệt xong quay lại thì đọc lại
    if (a === 'xep') {
      const co = D.g && Object.values(D.tay).some(x => x.length);
      return (async () => {
        const giu = co ? !await window.ask({ t: 'Chia lại cả các ô bạn đã sửa tay?', ok: 'Chia lại hết', no: 'Giữ ô đã sửa' }) : false;
        run(b, async () => { nhan(await J('/api/xc/xep', { week: W, giu })); toast(D.loi.length ? 'Đã xếp, còn ' + D.loi.length + ' chỗ cần xem' : 'Đã xếp, đủ người mọi ca'); });
      })();
    }
    if (a === 'ok' || a === 'mo') return (async () => {
      if (a === 'ok' && D.loi.length && !await window.ask({ t: 'Còn ' + D.loi.length + ' chỗ chưa đúng luật. Vẫn duyệt?', ok: 'Duyệt' })) return;
      run(b, async () => { nhan(await J('/api/xc/duyet', { week: W, on: a === 'ok' })); toast(a === 'ok' ? 'Đã duyệt' : 'Đã mở lại'); });
    })();
  }
  window.XCA = { open };
})();
