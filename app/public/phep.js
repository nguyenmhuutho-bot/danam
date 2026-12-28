/* Đăng ký phép (4.99.5): window.PHEP5 = { open(id) }. Nhân viên chọn ngày phép theo số phép còn, quản lý / trưởng ca duyệt, máy tính có tiện ích tự nhập lên MWG.
   Máy chủ app/src/phep.js (/api/phep*). Dùng CSS qs- + nút bận run() của quyst.js; lớp riêng pe5-. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = (k, c) => A().ic(k, c), toast = (m, t) => window.toast && window.toast(m, t), run = (b, f) => window.QST.run(b, f);
  const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], p2 = n => String(n).padStart(2, '0'), dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), thu = d => DOW[(new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7];
  const vn = ms => new Date(ms + 7 * 36e5).toISOString(), gio = ms => vn(ms).slice(11, 16);
  const CSS = `<style data-keep id="pe5css">
.pe5-k{display:flex;align-items:center;gap:14px;border-radius:22px;padding:16px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172)}html[data-theme=dark] .pe5-k{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.pe5-k>b{flex:none;min-width:54px;text-align:center;font:800 52px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#F5C330}.pe5-k span{flex:1;min-width:0;font-size:14px;line-height:1.45;opacity:.95}.pe5-k span b{display:block;font-size:16.5px;font-weight:800}
.pe5-c{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);margin-bottom:12px;padding:12px 10px;color:var(--a-ink)}.pe5-c h3{margin:0 6px 8px;font-size:15.5px;font-weight:800}.pe5-c p{margin:8px 6px 0;font-size:13.5px;line-height:1.5;color:var(--a-mut)}
.pe5-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.pe5-g>i{font-style:normal;font-size:12px;font-weight:800;color:var(--a-mut);text-align:center;padding:2px 0 4px}
.pe5-d{position:relative;min-height:50px;border-radius:12px;padding:0;background:var(--a-bg);color:var(--a-ink);text-align:center;font-size:16px;font-weight:700;line-height:1.15;touch-action:manipulation}.pe5-d small{display:block;font-size:12px;font-weight:600;color:var(--a-mut);margin-top:1px}
.pe5-d.off{background:var(--a-gsoft);color:var(--a-green)}.pe5-d.off small{color:inherit}.pe5-d.on{background:#0B1B3F;color:#fff}.pe5-d.on small{color:#F5C330}html[data-theme=dark] .pe5-d.on{background:#F5C330;color:#0B1B3F}html[data-theme=dark] .pe5-d.on small{color:#0B1B3F}
.pe5-d.giu{background:#FEF3C7;color:#78350F}.pe5-d.giu small{color:inherit}.pe5-d.xong{background:#15803D;color:#fff}.pe5-d.xong small{color:#fff}html[data-theme=dark] .pe5-d.giu{background:rgba(245,183,10,.25);color:#FCD34D}.pe5-d.nay{box-shadow:0 0 0 2px var(--a-ink)}.pe5-d:active{transform:scale(.95)}.pe5-d:disabled{opacity:1}
.pe5-n{display:flex;gap:8px;margin:0 0 12px}.pe5-n .a3-btn{flex:1}.pe5-r{padding:11px 14px;color:var(--a-ink)}.pe5-r+.pe5-r{border-top:1px solid var(--a-line)}.pe5-r .t{display:flex;align-items:center;gap:10px}.pe5-r .t>span:first-child{flex:1;min-width:0}.pe5-r b{font-size:15px;font-weight:700}.pe5-r small{display:block;font-size:13px;line-height:1.4;color:var(--a-mut);margin-top:2px;overflow-wrap:anywhere}.pe5-r small.x{color:var(--a-red);font-weight:700}
.pe5-r .n{display:flex;gap:8px;margin-top:9px}.pe5-r .n .a3-btn{flex:1;min-height:44px;padding:0 6px;font-size:14px}.pe5-x{min-height:44px;padding:0 8px;font-size:14px;font-weight:800;color:var(--a-red)}
.pe5-m{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;max-width:58%}
</style>`;
  const ST = { cho: ['Chờ duyệt', 'y'], duyet: ['Đã duyệt', 'y'], chay: ['Đang gửi', 'y'], xong: ['Đã lên MWG', 'g'], xem: ['Xem lại', 'r'], loi: ['Chưa gửi được', 'r'], tc: ['Không duyệt', 'r'] };
  let D = null, SH = null, S2 = null, chon = {}, hen = 0;
  const css = () => { window.QST.css(); if (!document.getElementById('pe5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const pill = x => '<span class="qs-p ' + ST[x.st][1] + '">' + ST[x.st][0] + '</span>';
  const thang = () => 'tháng ' + +D.th.slice(5), khoaT = () => '08:00 ngày ' + dm(D.dk);

  function open() {
    css(); D = null; SH = A().sheet({ title: 'Đăng ký phép', html: '<div class="sk" style="height:86px"></div><div class="sk" style="height:300px"></div>', onClose: () => { SH = null; clearInterval(hen); } });
    SH.body.addEventListener('click', bam); clearInterval(hen); hen = setInterval(() => { if (!SH) return clearInterval(hen); if (!document.hidden && !S2 && D && D.ql) tai(true); }, 20000); return tai();
  }
  async function tai(im) { try { const d = await J('/api/phep'); if (im && D && JSON.stringify(Object.assign({}, d, { now: 0 })) === JSON.stringify(Object.assign({}, D, { now: 0 }))) return; nhan(d, im); } catch (e) { if (SH && !im) SH.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; } }
  function nhan(d) { D = d; if (S2) { const p = d.ppl.find(x => x.u === S2.u); const g = S2.body.querySelector('#pe5Nd'), v = g && g.value; if (p) S2.body.innerHTML = nguoiHtml(p, true); const g2 = S2.body.querySelector('#pe5Nd'); if (v && g2) g2.value = v; } if (!SH) return; const t = SH.body.scrollTop; SH.body.innerHTML = d.ql ? qlHtml() : d.ppl[0] ? nguoiHtml(d.ppl[0]) : '<div class="a3-empty">' + ic('ca') + 'Mục này dành cho nhân viên siêu thị.</div>'; SH.body.scrollTop = t; }

  /* ---------- lịch chọn ngày của 1 người ---------- */
  const caT = c => c == null ? '' : c === '' ? 'OFF' : c.replace(/,/g, '');
  const bat = p => chon[p.u] || (chon[p.u] = p.don.filter(x => x.st === 'cho').map(x => x.d));
  const giuDs = p => p.don.filter(x => x.st !== 'cho' && x.st !== 'tc');
  const conLai = p => Math.max(0, (p.con == null ? 1 : p.con) - giuDs(p).filter(x => x.st !== 'xong').length);
  const mo = () => D.tt === 'mo' || D.ql && D.tt === 'chua';
  function nguoiHtml(p, thay) {
    const C = bat(p), G = giuDs(p), M = mo(), n = p.con, het = n === 0;
    let h = '<div class="pe5-k"><b>' + (n == null ? '?' : n) + '</b><span><b>' + (n == null ? 'Chưa biết số phép còn lại' : het ? 'Hết phép' : 'Còn ' + n + ' ngày phép') + '</b>' +
      (D.tt === 'khoa' ? 'Đã khoá đăng ký phép ' + thang() + '.' : !M ? 'Mở đăng ký từ ngày ' + dm(D.d0) + ', khoá ' + khoaT() + '.' : n == null ? 'Máy sẽ xem trên MWG. Tạm chọn được 1 ngày.' : het ? 'Tháng này không đăng ký thêm được.' : 'Chọn tối đa ' + conLai(p) + ' ngày. Khoá ' + khoaT() + '.') + '</span></div>';
    if (thay && M && !het && D.nd && D.nd.u === p.u) h += '<div class="pe5-c"><h3>Người duyệt phép của ' + esc(p.ten) + ' trên MWG</h3><p style="margin-top:0">' + (D.nd.ma ? 'Đang để mã ' + esc(D.nd.ma) + '.' : 'Đơn của các bạn khác do ' + esc(p.u) + ' duyệt, riêng đơn này cần mã người khác.') + '</p><div class="pe5-n" style="margin:10px 6px 0"><input class="a3-in" id="pe5Nd" inputmode="numeric" maxlength="7" aria-label="Mã nhân viên của người duyệt" placeholder="Mã nhân viên" value="' + esc(D.nd.ma) + '" style="flex:1;min-width:0"><button type="button" class="a3-btn sec" data-pe="nd" style="flex:none;width:auto;padding:0 24px">Lưu</button></div></div>';
    const du = !het || G.length;
    if (du) {
      const o = (new Date(D.th + '-01T00:00:00Z').getUTCDay() + 6) % 7; let g = DOW.map(x => '<i>' + x + '</i>').join('') + '<span></span>'.repeat(o);
      for (let i = 1; i <= D.cuoi; i++) {
        const d = D.th + '-' + p2(i), y = G.find(x => x.d === d), on = C.indexOf(d) >= 0, c = caT(p.ca[d]), cl = y ? (y.st === 'xong' ? 'xong' : 'giu') : on ? 'on' : c === 'OFF' ? 'off' : '';
        g += '<button type="button" class="pe5-d ' + cl + (d === D.today ? ' nay' : '') + '"' + (M && !het ? ' data-pe="d" data-d="' + d + '" data-u="' + esc(p.u) + '"' : ' disabled') + ' aria-pressed="' + (on || !!y) + '" aria-label="' + thu(d) + ' ' + dm(d) + (c ? ', ' + (c === 'OFF' ? 'OFF' : 'ca ' + c) : '') + (y ? ', ' + ST[y.st][0] : on ? ', đang chọn' : '') + '">' + i + '<small>' + (y ? (y.st === 'xong' ? 'Xong' : 'Phép') : on ? 'Phép' : c || '&nbsp;') + '</small></button>';
      }
      h += '<div class="pe5-c" id="pe5Cal"><h3>' + (thay ? 'Chọn ngày phép cho ' + esc(p.ten) : 'Chọn ngày nghỉ phép') + '</h3><div class="pe5-g">' + g + '</div><p>Ô xanh là ngày OFF trên lịch, số nhỏ là ca làm. Mỗi ngày tính 1 phép, nghỉ cả ngày.</p></div>';
    }
    if (M && !het) {
      const cu = p.don.filter(x => x.st === 'cho').map(x => x.d).sort().join(), doi = C.slice().sort().join() !== cu;
      h += '<div class="pe5-n">' + (!thay && !p.don.length && !C.length ? '<button type="button" class="a3-btn sec" data-pe="ko">' + (p.ko ? 'Đã báo không dùng' : 'Không dùng phép') + '</button>' : '') + '<button type="button" class="a3-btn" data-pe="gui" data-u="' + esc(p.u) + '"' + (doi ? '' : ' disabled') + '>' + (!C.length && cu ? 'Bỏ đăng ký' : thay ? 'Đăng ký' : 'Gửi đăng ký') + (C.length ? ' ' + C.slice().sort().map(dm).join(', ') : '') + '</button></div>';
    }
    if (p.don.length) h += '<div class="qs-h"><h3>Đã đăng ký</h3></div><div class="qs-c">' + p.don.map(x => '<div class="pe5-r"><div class="t"><span><b>' + thu(x.d) + ' ' + dm(x.d) + '</b><small>' + esc(x.st === 'tc' ? x.ly : x.st === 'cho' ? 'Chờ quản lý duyệt' : x.st === 'xong' ? (/duyệt/.test(x.ghi || '') ? x.ghi : 'MWG đã nhận đơn') : x.st === 'duyet' ? (x.dby || 'Quản lý') + ' đã duyệt, chờ máy nhập lên MWG' : x.st === 'chay' ? 'Máy đang nhập lên MWG' : thay ? x.ghi : 'Quản lý đang kiểm tra') + '</small></span>' + pill(x) + (D.ql && /^(duyet|loi)$/.test(x.st) || x.st === 'cho' && M ? '<button type="button" class="pe5-x" data-pe="huy" data-id="' + x.id + '">Bỏ</button>' : '') + '</div></div>').join('') + '</div>';
    return h;
  }

  /* ---------- quản lý ---------- */
  function mayHtml() {
    const m = D.may, X = [].concat(...D.ppl.map(p => p.don.map(x => Object.assign({ ten: p.ten }, x)))), n = s => X.filter(x => x.st === s).length, cho = n('duyet'), song = m.at && D.now - m.at < 3 * 6e4, viec = m.quet || cho || n('chay'), dau = !m.ok && X.find(x => x.st === 'xong');
    let t = '', s = '', b = '';
    if (dau) { t = 'Đơn đầu tiên đã gửi: ' + dau.ten + ' ' + dm(dau.d); s = 'Mở MWG xem đơn này có đúng không. Đúng thì bấm Gửi tiếp, máy làm các đơn còn lại.'; b = '<button type="button" class="a3-btn" data-pe="ok">Đúng rồi, gửi tiếp</button>'; }
    else if (m.dung) { t = 'Máy đang dừng gửi đơn'; s = m.dung + '.'; b = '<button type="button" class="a3-btn" data-pe="chay">Cho chạy tiếp</button>'; }
    else if (!m.ok && !m.quet && cho && (n('loi') || n('xem'))) { t = 'Còn ' + cho + ' đơn đang đợi'; s = 'Đơn đầu tiên chưa xong. Bấm Gửi lại ở đơn phía trên, đơn đó gửi được thì máy mới làm tiếp.'; }
    else if (viec) { t = m.quet ? 'Đang chờ quét số phép, còn ' + m.quet + ' bạn' : 'Đang gửi lên MWG, còn ' + (cho + n('chay')) + ' đơn'; s = song ? 'Máy tính đang làm.' : 'Chưa thấy máy tính nào nhận việc. Mở Chrome có tiện ích 58250, bấm Cập nhật nếu có bản mới.'; if (!m.ok && cho) s += ' Lần đầu máy chỉ gửi 1 đơn để bạn xem trước.'; if (cho) b = '<button type="button" class="a3-btn sec" data-pe="dung">Dừng gửi</button>'; }
    else { t = 'Máy không còn việc nào'; s = 'Duyệt xong là máy tự nhập lên MWG.'; }
    return '<div class="pe5-c" data-cpx><h3>' + esc(t) + '</h3><p style="margin-top:0">' + esc(s) + '</p><div class="pe5-n" style="margin:12px 6px 0">' + (D.tt !== 'khoa' && !m.quet ? '<button type="button" class="a3-btn sec" data-pe="quet">Quét số phép</button>' : '') + b + '</div></div>';
  }
  function qlHtml() {
    const X = [].concat(...D.ppl.map(p => p.don.map(x => Object.assign({ p }, x)))), cho = X.filter(x => x.st === 'cho'), la = X.filter(x => x.st === 'xem' || x.st === 'loi'), coCa = x => { const c = x.p.ca[x.d]; return c == null ? '' : c ? 'Ngày này đang có ca ' + c.replace(/,/g, '') : ''; }, M = D.tt !== 'khoa';
    let h = '<div class="pe5-k"><b>' + X.filter(x => x.st === 'xong').length + '</b><span><b>đơn phép ' + thang() + ' đã lên MWG</b>' + (D.tt === 'khoa' ? 'Đã khoá lúc ' + khoaT() + '.' : D.tt === 'chua' ? 'Nhân viên đăng ký từ ngày ' + dm(D.d0) + '. Khoá ' + khoaT() + '.' : 'Đang mở đăng ký. Khoá ' + khoaT() + '.') + '</span></div>';
    if (cho.length) h += '<div class="qs-h"><h3>Chờ duyệt · ' + cho.length + '</h3>' + (M && cho.length > 1 ? '<button type="button" data-pe="het">Duyệt hết</button>' : '') + '</div><div class="qs-c">' + cho.map(x => '<div class="pe5-r"><b>' + esc(x.p.ten) + ' · ' + thu(x.d) + ' ' + dm(x.d) + '</b><small>' + (x.p.con == null ? 'Chưa quét số phép' : 'Còn ' + x.p.con + ' ngày phép') + '</small>' + (coCa(x) ? '<small class="x">' + coCa(x) + '</small>' : '') + (M ? '<div class="n"><button type="button" class="a3-btn sec" data-pe="tc" data-id="' + x.id + '">Từ chối</button><button type="button" class="a3-btn" data-pe="duyet" data-id="' + x.id + '">Duyệt</button></div>' : '') + '</div>').join('') + '</div>';
    if (la.length) h += '<div class="qs-h"><h3>Cần xem trên MWG · ' + la.length + '</h3></div><div class="qs-c">' + la.map(x => '<div class="pe5-r"><div class="t"><span><b>' + esc(x.p.ten) + ' · ' + dm(x.d) + '</b><small>' + esc(x.ghi || '') + '</small></span>' + pill(x) + '</div><div class="n">' + (x.st === 'loi' ? '<button type="button" class="a3-btn sec" data-pe="huy" data-id="' + x.id + '">Bỏ</button>' : '') + '<button type="button" class="a3-btn sec" data-pe="lai" data-k="co" data-id="' + x.id + '">Đã có trên MWG</button>' + (M ? '<button type="button" class="a3-btn sec" data-pe="lai" data-k="gui" data-id="' + x.id + '">Gửi lại</button>' : '') + '</div></div>').join('') + '</div>';
    h += mayHtml();
    [['ai', 'Nhân viên'], ['ql', 'Quản lý, khỏi duyệt'], ['td', 'Tiếp Đón, bạn đăng ký thay']].forEach(([g, t]) => { const L = D.ppl.filter(p => p.g === g); if (L.length) h += '<div class="qs-h"><h3>' + t + '</h3></div><div class="qs-c">' + L.map(p => '<button type="button" class="qs-g" data-pe="ng" data-u="' + esc(p.u) + '"><span class="qs-t"><b>' + esc(p.ten) + '</b><small>' + (p.con == null ? (p.qloi ? 'Chưa đọc được số phép' : 'Chưa quét số phép') : p.con ? 'Còn ' + p.con + ' ngày phép' : 'Hết phép') + (p.ko ? ', không dùng phép tháng này' : '') + '</small></span><span class="pe5-m">' + (p.don.filter(x => x.st !== 'tc').map(x => '<span class="qs-p ' + ST[x.st][1] + '">' + dm(x.d) + '</span>').join('') || '<span class="qs-p">Chưa có</span>') + '</span>' + ic('chev') + '</button>').join('') + '</div>'; });
    return h;
  }

  function bam(e) {
    const b = e.target.closest('[data-pe]'); if (!b || b.disabled) return; const k = b.dataset.pe, u = b.dataset.u, p = u && D.ppl.find(x => x.u === u), goi = (path, d, t) => run(b, async () => { const r = await J('/api/phep/' + path, d); chon = {}; nhan(r); if (t) toast(t); if (window.B4 && B4.load) B4.load(); });
    if (k === 'd') {
      const C = bat(p), d = b.dataset.d, y = giuDs(p).find(x => x.d === d); if (y) return toast('Ngày ' + dm(d) + ': ' + ST[y.st][0].toLowerCase());
      if (C.indexOf(d) >= 0) C.splice(C.indexOf(d), 1); else { const n = conLai(p); if (!n) return toast('Bạn đã chọn hết số phép còn lại', 'err'); if (C.length >= n) { if (n === 1) C.length = 0; else return toast('Chỉ chọn được ' + n + ' ngày. Chạm ngày đã chọn để bỏ.', 'err'); } C.push(d); }
      return nhan(D);
    }
    if (k === 'gui') { const C = bat(p).slice(), thay = D.ql; return goi('dk', Object.assign({ ds: C }, thay ? { u } : {}), !C.length ? 'Đã bỏ đăng ký' : thay ? 'Đã đăng ký, máy sẽ nhập lên MWG' : 'Đã gửi, chờ quản lý duyệt'); }
    if (k === 'nd') { const m = S2.body.querySelector('#pe5Nd').value.trim(), C = chon; return run(b, async () => { const r = await J('/api/phep/may', { nd: m }); chon = C; nhan(r); toast('Đã lưu người duyệt'); }); }
    if (k === 'ko') return goi('ko', {}, 'Đã ghi nhận, app thôi nhắc bạn');
    if (k === 'huy') return goi('huy', { id: b.dataset.id }, 'Đã bỏ');
    if (k === 'duyet') return goi('duyet', { ids: [b.dataset.id], ok: 1 }, 'Đã duyệt');
    if (k === 'het') return goi('duyet', { ids: [].concat(...D.ppl.map(x => x.don.filter(y => y.st === 'cho').map(y => y.id))), ok: 1 }, 'Đã duyệt hết');
    if (k === 'lai') return goi('lai', { id: b.dataset.id, k: b.dataset.k }, b.dataset.k === 'co' ? 'Đã ghi nhận' : 'Máy sẽ gửi lại');
    if (k === 'quet') return goi('may', { quet: 1 }, 'Máy sẽ quét số phép');
    if (k === 'ok') return goi('may', { ok: 1 }, 'Máy gửi tiếp các đơn còn lại');
    if (k === 'dung' || k === 'chay') return goi('may', { dung: k === 'dung' ? 1 : 0 }, k === 'dung' ? 'Đã dừng gửi' : 'Máy chạy tiếp');
    if (k === 'ng') { chon = {}; const s = A().sheet({ title: p.ten, html: nguoiHtml(p, true), onClose: () => { S2 = null; chon = {}; } }); S2 = { u, body: s.body }; s.body.addEventListener('click', bam); return; }
    if (k === 'tc') {
      const id = b.dataset.id, s = A().sheet({ title: 'Từ chối đơn phép', full: false, html: '<div class="a3c"><label class="a3-lb" for="pe5Ly">Lý do</label><textarea class="a3-ta" id="pe5Ly" maxlength="200" placeholder="Ví dụ: ngày này siêu thị thiếu người"></textarea><button type="button" class="a3-btn" id="pe5Tc" style="margin-top:12px;width:100%">Từ chối</button></div>' });
      s.body.querySelector('#pe5Tc').onclick = ev => { const ly = s.body.querySelector('#pe5Ly').value.trim(); if (!ly) return toast('Ghi lý do để bạn đó biết', 'err'); run(ev.currentTarget, async () => { const r = await J('/api/phep/duyet', { ids: [id], ok: 0, ly }); s.close(); nhan(r); toast('Đã từ chối'); }); };
    }
  }
  window.PHEP5 = { open };
})();
