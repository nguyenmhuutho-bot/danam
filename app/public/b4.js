/* Giao diện bản 4 (app/KE_HOACH_4.md): trang chủ QL (việc sai → KPI → chuyên cần), NV (số tháng, việc định kỳ, ghi nhận),
   tab Tôi, Số liệu (doanh số + chuyên cần), Việc định kỳ, Ghi nhận NV, Cài đặt nhắc việc & báo cáo. Dùng APP3.* của app3.js. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, ME = () => window.ME || {}, lvl = () => ME().level || 0, isQL = () => ME().role === 'admin';
  const me = () => (typeof S !== 'undefined' && S.me) || (ME().role === 'admin' ? '' : ME().name);
  const toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const J = (p, d) => A().J(p, d);
  const ic = k => A().ic(k);
  const vn = n => n == null ? '–' : (+n).toLocaleString('vi-VN');
  const B = { d: null, t: 0 };

  const CSS = '<style data-keep id="b4css">' +
    '.b4h{display:flex;align-items:baseline;justify-content:space-between;margin:6px 2px 8px}.b4h h2{margin:0;font:800 13px/1.2 "Be Vietnam Pro",sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--a-mut)}.b4h span{font-size:12.5px;font-weight:700;color:var(--a-mut)}' +
    '.b4sai{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px;margin:0 -2px 12px;-webkit-overflow-scrolling:touch}.b4sai::-webkit-scrollbar{display:none}' +
    '.b4s{flex:0 0 74%;max-width:300px;scroll-snap-align:start;text-align:left;background:var(--a-card);border-radius:20px;padding:14px;box-shadow:inset 0 0 0 1.5px var(--a-red),0 8px 20px -14px rgba(225,29,72,.6);color:var(--a-ink)}' +
    '.b4s b{display:block;font:800 30px/1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:var(--a-red)}.b4s strong{display:block;font-size:15px;margin:6px 0 2px}.b4s small{display:block;font-size:13px;color:var(--a-mut);line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
    '.b4s .go{display:inline-flex;margin-top:10px;padding:7px 12px;border-radius:12px;background:var(--a-red);color:#fff;font-weight:800;font-size:13px}' +
    '.b4ok{display:flex;align-items:center;gap:10px;background:var(--a-card);border-radius:18px;padding:12px 14px;margin-bottom:12px;color:var(--a-ink);font-weight:700;box-shadow:inset 0 0 0 1.5px var(--a-green)}.b4ok .ic{width:22px;height:22px;stroke:var(--a-green)}' +
    '.b4k{border-radius:24px;padding:16px;margin-bottom:12px;color:#fff;background:linear-gradient(140deg,#0B1B3F,#163172);box-shadow:0 18px 36px -18px rgba(11,27,63,.6)}' +
    'html[data-theme=dark] .b4k{background:linear-gradient(140deg,#121722,#1B2233);box-shadow:0 0 0 1px rgba(245,195,48,.25)}' +
    '.b4k small{font-size:12.5px;font-weight:700;opacity:.8;letter-spacing:.04em;text-transform:uppercase}.b4k .big{font:800 40px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif;margin:4px 0}.b4k .big i{font-style:normal;font-size:20px;opacity:.75}' +
    '.b4bar{position:relative;height:10px;border-radius:6px;background:rgba(255,255,255,.18);margin:10px 0 6px;overflow:visible}.b4bar i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:#F5C330}.b4bar u{position:absolute;top:-4px;bottom:-4px;width:2px;background:#fff;border-radius:1px}' +
    '.b4k .row{display:flex;justify-content:space-between;font-size:13px;font-weight:600;opacity:.9}.b4k .can{margin-top:12px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.1);font-size:14px;font-weight:700}.b4k .can b{color:#F5C330;font-size:18px}' +
    '.b4k .nh{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.b4k .nh span{font-size:12px;font-weight:700;padding:4px 9px;border-radius:10px;background:rgba(225,29,72,.25)}' +
    '.b4m{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:-10px 0 18px}.b4m button{background:var(--a-card);border-radius:18px;padding:10px 8px;text-align:center;color:var(--a-ink);box-shadow:var(--a-sh)}' +
    '.b4m b{display:block;font:800 24px/1.05 "Big Shoulders","Be Vietnam Pro",sans-serif}.b4m small{display:block;font-size:11.5px;font-weight:700;color:var(--a-mut);margin-top:2px}.b4m .bad b{color:var(--a-red)}.b4m .good b{color:var(--a-green)}' +
    '.b4c{background:var(--a-card);border-radius:22px;box-shadow:var(--a-sh);padding:6px 0;margin-bottom:18px;color:var(--a-ink)}' +
    '.b4r{display:flex;align-items:center;gap:12px;width:100%;padding:10px 14px;text-align:left;color:var(--a-ink)}.b4r+.b4r{border-top:1px solid var(--a-line)}' +
    '.b4r .tm{flex:0 0 52px;font:800 17px/1 "Big Shoulders","Be Vietnam Pro",sans-serif}.b4r .tx{flex:1;min-width:0}.b4r .tx b{display:block;font-size:15px}.b4r .tx small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px}' +
    '.b4r .st{font-size:12px;font-weight:800;padding:4px 9px;border-radius:10px;background:var(--a-bsoft);color:var(--a-ink)}.b4r .st.ok{background:var(--a-gsoft);color:var(--a-green)}.b4r .st.bad{background:var(--a-rsoft);color:var(--a-red)}' +
    '.b4rk{display:flex;align-items:center;gap:10px;padding:9px 14px}.b4rk+.b4rk{border-top:1px solid var(--a-line)}.b4rk .n{flex:0 0 28px;height:28px;border-radius:10px;display:flex;align-items:center;justify-content:center;font:800 15px "Big Shoulders",sans-serif;background:var(--a-bsoft)}' +
    '.b4rk .n.g1{background:#F5C330;color:#111}.b4rk .n.g2{background:#D6DAE2;color:#111}.b4rk .n.g3{background:#E2B58B;color:#111}.b4rk .nm{flex:1;font-weight:700;min-width:0}.b4rk .nm small{display:block;font-weight:600;font-size:12px;color:var(--a-mut)}' +
    '.b4rk .sc{font:800 20px "Big Shoulders",sans-serif}.b4rk.me{background:var(--a-bsoft)}.b4rk .sc.bad{color:var(--a-red)}.b4bd{display:inline-block;margin-left:6px;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:8px;background:#F5C330;color:#111;vertical-align:2px}' +
    '.b4seg{display:flex;gap:6px;padding:4px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);margin-bottom:12px}.b4seg button{flex:1;min-height:40px;border-radius:12px;font-weight:800;font-size:14px;color:var(--a-mut)}.b4seg button.on{background:var(--a-navy);color:#fff}html[data-theme=dark] .b4seg button.on{color:#111}' +
    '.b4f .a3-in,.b4f .a3-ta,.b4f .a3-sel{margin-bottom:10px}.b4f label.lb{display:block;font-weight:800;font-size:13px;margin:8px 0 6px}.b4sw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;border-top:1px solid var(--a-line)}.b4sw small{display:block;color:var(--a-mut);font-size:12.5px}' +
    '.b4sw input{width:46px;height:28px;accent-color:#0B1B3F}.b4mu{color:var(--a-mut);font-size:13px}.b4e{text-align:center;color:var(--a-mut);padding:24px 8px;font-weight:600}' +
    '</style>';
  function css() { if (!document.getElementById('b4css')) document.head.insertAdjacentHTML('beforeend', CSS); }

  async function load() {
    if (!localStorage.getItem('tok')) return;
    try { B.d = await J('/api/b4/home'); B.t = Date.now(); if (A() && A().state) A().state(); } catch (e) { console.warn('b4', e.message); }
  }

  /* ---------- trang chủ ---------- */
  function kpiHtml(k) {
    if (!k) return '';
    const p = Math.min(100, k.pct || 0), q = Math.min(100, k.qtg || 0);
    return '<div class="b4k" data-b4="db"><small>Doanh số tháng' + (k.den ? ' · đến ' + esc(k.den) : '') + '</small>' +
      '<div class="big"><span data-odo="kpi-lk">' + vn(k.lk) + '</span> <i>/ ' + vn(k.tg) + ' tr</i></div>' +
      '<div class="b4bar"><i style="width:' + p + '%"></i>' + (k.qtg ? '<u style="left:' + q + '%"></u>' : '') + '</div>' +
      '<div class="row"><span>Đạt ' + (k.pct || 0) + '%</span><span>' + (k.qtg ? 'Thời gian ' + k.qtg + '%' : '') + '</span><span>Dự kiến ' + (k.pctDk || '–') + '%</span></div>' +
      '<div class="can">Cần <b><span data-odo="kpi-can">' + vn(k.can) + '</span> tr</b>/ngày · còn ' + (k.con || 0) + ' ngày</div>' +
      (k.nh && k.nh.length ? '<div class="nh">' + k.nh.filter(x => x.pct < 100).map(x => '<span>' + esc(x.t) + ' ' + x.pct + '%</span>').join('') + '</div>' : '') + '</div>';
  }
  function saiHtml(sai) {
    if (!sai) return '';
    if (!sai.length) return '<div class="b4ok">' + ic('check') + 'Không có việc sai. Mọi thứ đang đúng hạn.</div>';
    return '<div class="b4h"><h2>Việc sai</h2><span>' + sai.length + ' mục</span></div><div class="b4sai">' + sai.map(x =>
      '<button type="button" class="b4s" data-b4="go" data-go="' + esc(x.go) + '"><b data-odo="sai-' + esc(x.t) + '">' + esc(x.v) + '</b><strong>' + esc(x.t) + '</strong><small>' + esc(x.sub || '') + '</small><span class="go">Xử lý</span></button>').join('') + '</div>';
  }
  function ccMini(cc) {
    if (!cc || !cc.top.length) return '';
    const row = (x, bad) => '<div class="b4rk"><span class="n' + (bad ? '' : ' g' + x.rank) + '">' + x.rank + '</span><span class="nm">' + esc(short(x.n)) + '<small>Đúng hạn ' + x.pct + '%' + (x.vp ? ' · ' + x.vp + ' lỗi' : '') + '</small></span><span class="sc' + (x.score < 80 ? ' bad' : '') + '">' + x.score + '</span></div>';
    return '<div class="b4h"><h2>Chuyên cần · ' + esc(cc.label) + '</h2><span data-b4="cc" role="button">Xem hết</span></div><div class="b4c" data-b4="cc">' +
      cc.top.map(x => row(x)).join('') + cc.bot.filter(x => !cc.top.some(y => y.n === x.n)).map(x => row(x, 1)).join('') + '</div>';
  }
  function monHtml(d) {
    const m = d.mon, c = d.myCc;
    if (!m && !c) return '';
    const cell = (v, lb, cls, act) => '<button type="button" class="' + (cls || '') + '" data-b4="' + act + '"><b data-odo="m-' + act + lb.length + '">' + v + '</b><small>' + lb + '</small></button>';
    return '<div class="b4m">' +
      (m ? cell(m.pct != null ? m.pct + '%' : vn(m.dt), 'DS ' + vn(m.dt) + '/' + vn(m.tg) + ' tr', m.pct >= 100 ? 'good' : m.pct < 70 ? 'bad' : '', 'db') + cell(m.hang ? m.hang + '/' + m.n : '–', 'Hạng doanh số', '', 'db')
        : cell('–', 'Doanh số', '', 'db') + cell('–', 'Hạng DS', '', 'db')) +
      (c ? cell(c.score, 'Chuyên cần · hạng ' + c.rank, c.score < 80 ? 'bad' : c.score >= 95 ? 'good' : '', 'cc') : cell('–', 'Chuyên cần', '', 'cc')) + '</div>' +
      (m && m.can ? '<div class="b4mu" style="margin:-10px 4px 16px">Cần thêm <b>' + vn(m.can) + ' tr/ngày</b> để đạt target tháng.</div>' : '');
  }
  function dkRows(list, mine) {
    return list.map(x => {
      const p = mine ? x.me : null, done = mine ? !!(p && p.done) : x.people.every(y => y.done || y.off);
      const nd = x.people.filter(y => y.done).length, now = new Date(), hm = now.getHours() * 60 + now.getMinutes(), dl = +x.dl.slice(0, 2) * 60 + +x.dl.slice(3);
      return '<button type="button" class="b4r" data-b4="dk1" data-tid="' + x.tid + '"><span class="tm">' + esc(x.dl) + '</span><span class="tx"><b>' + esc(x.name) + '</b><small>' +
        esc(mine ? (p.part || x.note || 'Việc định kỳ') : nd + '/' + x.people.length + ' người xong') + '</small></span>' +
        '<span class="st ' + (done ? 'ok' : hm > dl ? 'bad' : '') + '">' + (done ? 'Xong' : hm > dl ? 'Trễ' : 'Chưa') + '</span></button>';
    }).join('');
  }
  function gnRows(list) {
    return list.map(g => '<button type="button" class="b4r" data-b4="gn"><span class="tm" style="color:var(--a-red)">' + esc((g.due || '').slice(11)) + '</span><span class="tx"><b>Khắc phục: ' + esc(g.loi) + '</b><small>' + esc(g.note || '') + '</small></span><span class="st bad">' + (g.st === 'qua' ? 'Quá hạn' : 'Cần làm') + '</span></button>').join('');
  }
  /** Gọi từ renderCv: vị trí 'top' (trên thẻ navy) · 'mid' (dưới thẻ navy) · 'bot' (cuối trang) */
  function home(pos) {
    css();
    const d = B.d; if (!d) return '';
    if (Date.now() - B.t > 120000) { B.t = Date.now(); load(); }
    if (pos === 'top') return lvl() >= 2 ? saiHtml(d.sai) + (isQL() ? kpiHtml(d.kpi) : '') : '';
    if (pos === 'mid') {
      let h = '';
      if (!isQL() && me()) {
        h += monHtml(d);
        if (ME().pg) h += '<button type="button" class="a3-btn" data-b4="bh" style="margin:-6px 0 18px">' + ic('plus') + 'Nhập đơn bán hàng</button>';
        if (d.gn && d.gn.length) h += '<div class="b4h"><h2>Cần khắc phục</h2></div><div class="b4c">' + gnRows(d.gn) + '</div>';
        if (d.rs && d.rs.length) h += '<div class="b4h"><h2>Roadshow</h2></div><div class="b4c">' + d.rs.map(x => '<button type="button" class="b4r" data-b4="rs"><span class="tm">' + esc(x.time || '--:--') + '</span><span class="tx"><b>Roadshow ' + (x.today ? 'hôm nay' : 'ngày mai') + '</b><small>Mở để xem tuyến và báo hoàn tất</small></span><span class="st ' + (x.done ? 'ok' : '') + '">' + (x.done ? 'Xong' : x.today ? 'Hôm nay' : 'Mai') + '</span></button>').join('') + '</div>';
        if (d.dk && d.dk.length) h += '<div class="b4h"><h2>Việc định kỳ hôm nay</h2></div><div class="b4c">' + dkRows(d.dk, true) + '</div>';
      }
      return h;
    }
    if (pos === 'bot') return lvl() >= 2 ? ccMini(d.cc) : '';
    return '';
  }

  /* ---------- tải ảnh (dùng compress + uploadImage của trang chính) ---------- */
  function pickImgs(task, btn, cb) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
    inp.onchange = async () => {
      const fs = Array.from(inp.files || []); if (!fs.length) return;
      const old = btn.textContent; btn.disabled = true; const ids = [];
      try {
        for (let i = 0; i < fs.length; i++) { btn.textContent = 'Đang tải ' + (i + 1) + '/' + fs.length; ids.push(await api('uploadImage', me(), task, await compress(fs[i]))); }
        cb(ids);
      } catch (e) { toast(e.message, 'err'); }
      btn.disabled = false; btn.textContent = old;
    };
    inp.click();
  }

  /* ---------- Việc định kỳ ---------- */
  const CYC = { d: 'Mỗi ngày', w: 'Hằng tuần', m: 'Hằng tháng', once: 'Một lần' }, WHO = { ca: 'Toàn bộ người có ca', all: 'Toàn bộ (kể cả OFF)', xoay: 'Xoay vòng 1 người' };
  const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  function dkSheet(focus) {
    css();
    const s = A().sheet({ title: 'Việc định kỳ', html: '<div class="sk" style="height:200px"></div>' });
    let D = null;
    const draw = () => {
      const n = me(), mine = n ? D.list.filter(x => x.people.some(p => p.n === n)) : [];
      let h = '';
      if (mine.length) h += '<div class="b4h"><h2>Của tôi hôm nay</h2></div>' + mine.map(x => {
        const p = x.people.find(y => y.n === n);
        return '<div class="a3c"><b style="font-size:16px">' + esc(x.name) + '</b><div class="b4mu">Hạn ' + esc(x.dl) + (p.part ? ' · Phần của bạn: <b>' + esc(p.part) + '</b>' : '') + '</div>' +
          (x.note ? '<div class="b4mu" style="margin-top:4px">' + esc(x.note) + '</div>' : '') +
          (p.done ? '<div style="margin-top:10px;font-weight:800;color:var(--a-green)">Đã xong ' + new Date(p.done.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + (p.done.files.length ? ' · ' + p.done.files.length + ' ảnh' : '') + '</div><button class="a3-btn sec" data-k="undo" data-t="' + x.tid + '" style="margin-top:8px">Làm lại</button>'
            : '<textarea class="a3-ta" data-note="' + x.tid + '" rows="2" placeholder="Ghi chú (không bắt buộc)" style="margin-top:10px"></textarea>' +
              (x.img ? '<button class="a3-btn" data-k="img" data-t="' + x.tid + '" style="margin-top:8px">' + ic('cam') + 'Chụp ảnh và hoàn tất</button>' : '<button class="a3-btn" data-k="ok" data-t="' + x.tid + '" style="margin-top:8px">' + ic('check') + 'Báo xong</button>')) + '</div>';
      }).join('');
      if (lvl() >= 2) {
        h += '<div class="b4h"><h2>Cả siêu thị hôm nay</h2></div>' + (D.list.length ? D.list.map(x => '<div class="a3c"><b>' + esc(x.name) + '</b> <span class="b4mu">· hạn ' + esc(x.dl) + '</span>' +
          x.people.map(p => '<div class="b4rk" style="padding:7px 0"><span class="nm">' + esc(short(p.n)) + (p.part ? '<small>' + esc(p.part) + '</small>' : '') + '</span>' +
            (p.done ? '<span class="st ok" style="font-size:12px;font-weight:800;color:var(--a-green)">' + (p.done.files.length ? '<a data-k="ph" data-f="' + esc(p.done.files.join(',')) + '" data-n="' + esc(p.n) + '" style="text-decoration:underline">' + p.done.files.length + ' ảnh</a> · ' : '') + 'Xong</span>' : '<span style="font-size:12px;font-weight:800;color:' + (p.off ? 'var(--a-mut)' : 'var(--a-red)') + '">' + (p.off ? 'OFF' : 'Chưa') + '</span>') + '</div>').join('') + '</div>').join('')
          : '<div class="b4e">Hôm nay không có việc định kỳ.</div>');
        h += '<div class="b4h"><h2>Mẫu việc</h2><span data-k="new" role="button" style="color:var(--a-ink);text-decoration:underline">Thêm việc</span></div><div class="b4c">' + (D.tpls || []).map(t =>
          '<button type="button" class="b4r" data-k="edit" data-t="' + t.id + '"><span class="tx"><b>' + esc(t.name) + '</b><small>' + CYC[t.cyc] + (t.cyc === 'w' ? ' ' + (t.dow || []).map(x => DOW[x - 1]).join(', ') : t.cyc === 'm' ? ' ngày ' + (t.dom || []).map(x => x >= 31 ? 'cuối' : x).join(', ') : t.cyc === 'once' ? ' ' + esc(t.date) : '') + ' · ' + WHO[t.who] + ' · hạn ' + esc(t.dl) + '</small></span><span class="st ' + (t.on ? 'ok' : '') + '">' + (t.on ? 'Bật' : 'Tắt') + '</span></button>').join('') + '</div>';
      } else if (!mine.length) h += '<div class="b4e">Hôm nay bạn không có việc định kỳ.</div>';
      s.body.innerHTML = h;
    };
    const reload = () => J('/api/dk').then(r => { D = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k, tid = +b.dataset.t;
      const note = () => { const t = s.body.querySelector('[data-note="' + tid + '"]'); return t ? t.value : ''; };
      const done = async files => { try { D.list = (await J('/api/dk/done', { tid, note: note(), files })).list; toast('Đã báo xong'); A().ting && A().ting(); draw(); load(); } catch (er) { toast(er.message, 'err'); } };
      if (k === 'ok') return done([]);
      if (k === 'img') return pickImgs('dk', b, ids => done(ids));
      if (k === 'undo') { try { D.list = (await J('/api/dk/done', { tid, undo: 1 })).list; draw(); load(); } catch (er) { toast(er.message, 'err'); } return; }
      if (k === 'ph') return A().viewer(b.dataset.n, '', b.dataset.f.split(','), 0);
      if (k === 'new') return dkEdit(null, D, reload);
      if (k === 'edit') return dkEdit((D.tpls || []).find(t => t.id === tid), D, reload);
    });
    reload();
  }
  function dkEdit(t, D, done) {
    t = t || { name: '', cyc: 'w', dow: [1], dom: [1], who: 'ca', parts: [], dl: '17:00', img: true, note: '', on: true, pool: [] };
    const s = A().sheet({ title: t.id ? 'Sửa việc định kỳ' : 'Thêm việc định kỳ' });
    const chips = (name, opts, cur, multi) => '<div class="a3-chips" data-g="' + name + '">' + opts.map(o => '<button type="button" class="a3-chip' + ((multi ? cur.indexOf(o[0]) >= 0 : cur === o[0]) ? ' on' : '') + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>').join('') + '</div>';
    const draw = () => {
      s.body.innerHTML = '<div class="b4f"><label class="lb">Tên việc</label><input class="a3-in" id="dkN" value="' + esc(t.name) + '" placeholder="VD: Tổng vệ sinh kính">' +
        '<label class="lb">Chu kỳ</label>' + chips('cyc', Object.keys(CYC).map(k => [k, CYC[k]]), t.cyc) +
        (t.cyc === 'w' ? '<label class="lb">Thứ</label>' + chips('dow', DOW.map((x, i) => [i + 1, x]), t.dow || [], true) : '') +
        (t.cyc === 'm' ? '<label class="lb">Ngày trong tháng (31 = ngày cuối tháng)</label><input class="a3-in" id="dkDom" value="' + esc((t.dom || []).join(', ')) + '" inputmode="numeric">' : '') +
        (t.cyc === 'once' ? '<label class="lb">Ngày</label><input class="a3-in" id="dkDate" type="date" value="' + esc(t.date || '') + '">' : '') +
        '<label class="lb">Ai làm</label>' + chips('who', Object.keys(WHO).map(k => [k, WHO[k]]), t.who) +
        '<label class="lb">Chia phần (mỗi dòng 1 khu / ngành hàng, mỗi người 1 phần)</label><textarea class="a3-ta" id="dkP" rows="4">' + esc((t.parts || []).join('\n')) + '</textarea>' +
        '<label class="lb">Hạn trong ngày</label><input class="a3-in" id="dkDl" type="time" value="' + esc(t.dl) + '">' +
        '<label class="lb">Ghi chú cho NV</label><input class="a3-in" id="dkNo" value="' + esc(t.note || '') + '">' +
        '<div class="b4sw"><span><b>Bắt buộc ảnh</b><small>NV phải chụp ảnh mới báo xong</small></span><input type="checkbox" id="dkImg"' + (t.img ? ' checked' : '') + '></div>' +
        '<div class="b4sw"><span><b>Đang bật</b><small>Tắt thì không giao, không nhắc</small></span><input type="checkbox" id="dkOn"' + (t.on !== false ? ' checked' : '') + '></div>' +
        '<button class="a3-btn" id="dkSave" style="margin-top:12px">Lưu</button>' + (t.id ? '<button class="a3-btn red" id="dkDel" style="margin-top:8px">Xoá việc này</button>' : '') + '</div>';
    };
    const read = () => {
      const v = id => { const el = s.body.querySelector('#' + id); return el ? el.value : null; };
      t.name = v('dkN'); t.parts = (v('dkP') || '').split('\n').map(x => x.trim()).filter(Boolean); t.dl = v('dkDl') || t.dl; t.note = v('dkNo');
      if (v('dkDom') != null) t.dom = v('dkDom').split(/[^\d]+/).map(Number).filter(Boolean);
      if (v('dkDate') != null) t.date = v('dkDate');
      t.img = s.body.querySelector('#dkImg').checked; t.on = s.body.querySelector('#dkOn').checked;
    };
    s.body.addEventListener('click', async e => {
      const c = e.target.closest('.a3-chip');
      if (c) { read(); const g = c.parentNode.dataset.g, v = g === 'dow' ? +c.dataset.v : c.dataset.v;
        if (g === 'dow') { const i = t.dow.indexOf(v); i >= 0 ? t.dow.splice(i, 1) : t.dow.push(v); } else t[g] = v; draw(); return; }
      if (e.target.closest('#dkSave')) { read(); try { await J('/api/dk/save', { id: t.id, d: t, on: t.on }); toast('Đã lưu'); s.close(); done(); } catch (er) { toast(er.message, 'err'); } }
      if (e.target.closest('#dkDel')) { if (!(await window.ask({ t: 'Xoá việc "' + t.name + '"?', ok: 'Xoá', danger: true }))) return; await J('/api/dk/del', { id: t.id }); s.close(); done(); }
    });
    draw();
  }

  /* ---------- Ghi nhận NV ---------- */
  function gnSheet() {
    css();
    const s = A().sheet({ title: lvl() >= 2 ? 'Ghi nhận nhân viên' : 'Ghi nhận của tôi', html: '<div class="sk" style="height:200px"></div>' });
    let D = null; const F = { name: '', loi: '', muc: 'nhac', fix: false };
    const draw = () => {
      let h = '';
      if (lvl() >= 2) h += '<div class="a3c b4f"><b style="font-size:16px">Ghi nhận mới</b><label class="lb">Nhân viên</label><div class="a3-chips">' + D.staff.map(n => '<button type="button" class="a3-chip' + (F.name === n ? ' on' : '') + '" data-n="' + esc(n) + '">' + esc(short(n)) + '</button>').join('') + '</div>' +
        '<label class="lb">Lỗi</label><div class="a3-chips">' + D.loi.map(l => '<button type="button" class="a3-chip' + (F.loi === l ? ' on' : '') + '" data-l="' + esc(l) + '">' + esc(l) + '</button>').join('') + '</div>' +
        '<label class="lb">Mức</label><div class="a3-chips"><button type="button" class="a3-chip' + (F.muc === 'nhac' ? ' on' : '') + '" data-m="nhac">Nhắc nhở</button><button type="button" class="a3-chip' + (F.muc === 'vp' ? ' on' : '') + '" data-m="vp">Vi phạm</button></div>' +
        '<div class="b4mu" style="margin-top:6px">Nhắc lần 2 cùng lỗi trong tháng tự tính vi phạm.</div>' +
        '<label class="lb">Nội dung</label><textarea class="a3-ta" id="gnNote" rows="2" placeholder="VD: Không đeo bảng tên lúc 9:00"></textarea>' +
        '<div class="b4sw"><span><b>Yêu cầu khắc phục</b><small>NV phải báo đã sửa trước hạn</small></span><input type="checkbox" id="gnFix"' + (F.fix ? ' checked' : '') + '></div>' +
        (F.fix ? '<label class="lb">Hạn khắc phục</label><input class="a3-in" id="gnDue" type="datetime-local"><div class="b4sw"><span><b>Cần ảnh</b></span><input type="checkbox" id="gnImg"></div>' : '') +
        '<button class="a3-btn" id="gnGo" style="margin-top:10px">Ghi nhận và báo NV</button></div>';
      const rows = D.rows;
      h += '<div class="b4h"><h2>Tháng ' + +D.m.slice(5) + '</h2><span>' + rows.length + ' lượt</span></div>' + (rows.length ? '<div class="b4c">' + rows.map(g => {
        const due = g.due ? g.due.slice(11) + ' ' + g.due.slice(8, 10) + '/' + g.due.slice(5, 7) : '';
        return '<div class="b4r" style="flex-wrap:wrap"><span class="tx"><b>' + (lvl() >= 2 ? esc(short(g.name)) + ' · ' : '') + esc(g.loi) + '</b><small>' + (g.muc === 'vp' ? 'Vi phạm' : 'Nhắc nhở') + ' · ' + new Date(g.at).toLocaleDateString('vi-VN') + ' · ' + esc(g.by_ || '') + (g.note ? ' · ' + esc(g.note) : '') + (due ? ' · khắc phục trước ' + due : '') + '</small>' +
          (g.st === 'xong' ? '<small style="color:var(--a-green);font-weight:700">Đã khắc phục' + (g.fix_note ? ': ' + esc(g.fix_note) : '') + (g.fix_files.length ? ' · <a data-ph="' + esc(g.fix_files.join(',')) + '" style="text-decoration:underline">' + g.fix_files.length + ' ảnh</a>' : '') + '</small>' : '') + '</span>' +
          (g.due && g.st !== 'xong' && g.name === me() ? '<button class="a3-btn" data-fix="' + g.id + '" data-img="' + g.need_img + '" style="width:auto;min-height:38px;font-size:13px">Báo đã sửa</button>' : '') +
          (g.st === 'qua' ? '<span class="st bad">Quá hạn</span>' : '') +
          (lvl() >= 2 ? '<button class="a3-chip" data-del="' + g.id + '" style="min-height:32px;font-size:12px">Huỷ</button>' : '') + '</div>';
      }).join('') + '</div>' : '<div class="b4e">Chưa có ghi nhận nào.</div>');
      s.body.innerHTML = h;
      const fx = s.body.querySelector('#gnFix'); if (fx) fx.onchange = () => { F.fix = fx.checked; F.note = (s.body.querySelector('#gnNote') || {}).value; draw(); if (F.note) s.body.querySelector('#gnNote').value = F.note; };
    };
    const reload = () => J('/api/gn').then(r => { D = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; });
    s.body.addEventListener('click', async e => {
      const t = e.target, keep = () => { F.note = (s.body.querySelector('#gnNote') || {}).value || ''; };
      const n = t.closest('[data-n]'), l = t.closest('[data-l]'), m = t.closest('[data-m]');
      if (n || l || m) { keep(); if (n) F.name = n.dataset.n; if (l) F.loi = l.dataset.l; if (m) F.muc = m.dataset.m; draw(); s.body.querySelector('#gnNote').value = F.note; return; }
      if (t.closest('#gnGo')) {
        if (!F.name || !F.loi) return toast('Chọn nhân viên và lỗi', 'err');
        const due = (s.body.querySelector('#gnDue') || {}).value || '';
        if (F.fix && !due) return toast('Chọn hạn khắc phục', 'err');
        try {
          const r = await J('/api/gn', { name: F.name, loi: F.loi, muc: F.muc, note: s.body.querySelector('#gnNote').value, due: due ? due.replace('T', ' ') : '', img: !!(s.body.querySelector('#gnImg') || {}).checked });
          toast(r.up ? 'Lần 2 trong tháng: đã tính vi phạm' : 'Đã ghi nhận và báo ' + short(F.name)); F.name = ''; F.loi = ''; F.fix = false; reload();
        } catch (er) { toast(er.message, 'err'); }
        return;
      }
      const fix = t.closest('[data-fix]');
      if (fix) {
        const note = prompt('Ghi chú khắc phục (không bắt buộc)') || '';
        const go = files => J('/api/gn/fix', { id: +fix.dataset.fix, note, files }).then(() => { toast('Đã báo Quản lý'); reload(); load(); }).catch(er => toast(er.message, 'err'));
        return fix.dataset.img === '1' ? pickImgs('gn', fix, go) : go([]);
      }
      const del = t.closest('[data-del]');
      if (del) { if (!(await window.ask({ t: 'Huỷ ghi nhận này?', d: 'Vi phạm tương ứng cũng bị huỷ.', ok: 'Huỷ ghi nhận', danger: true }))) return; await J('/api/gn/del', { id: +del.dataset.del }).catch(er => toast(er.message, 'err')); reload(); }
      const ph = t.closest('[data-ph]'); if (ph) A().viewer('Ảnh khắc phục', '', ph.dataset.ph.split(','), 0);
    });
    reload();
  }

  /* ---------- Chuyên cần ---------- */
  function ccHtml(d) {
    const n = me();
    const badge = x => (x.rank <= 3 && x.score >= 90 ? '<span class="b4bd">Top ' + x.rank + '</span>' : '') + (x.need >= 10 && x.pct === 100 && !x.vp ? '<span class="b4bd">Chuẩn giờ</span>' : '');
    return '<div class="b4mu" style="margin:0 4px 10px">Điểm = % việc đúng hạn − 5 điểm mỗi lỗi. OFF, báo nghỉ không tính.</div>' + (d.list.length ? '<div class="b4c">' + d.list.map(x =>
      '<div class="b4rk' + (x.n === n ? ' me' : '') + '"><span class="n' + (x.rank <= 3 ? ' g' + x.rank : '') + '">' + x.rank + '</span><span class="nm">' + esc(short(x.n)) + badge(x) +
      '<small>Đúng hạn ' + x.ok + '/' + x.need + (x.late ? ' · trễ ' + x.late : '') + (x.miss ? ' · bỏ ' + x.miss : '') + (x.vp ? ' · ' + x.vp + ' lỗi' : '') + '</small></span><span class="sc' + (x.score < 80 ? ' bad' : '') + '">' + x.score + '</span></div>').join('') + '</div>'
      : '<div class="b4e">Chưa có dữ liệu.</div>');
  }
  function ccBlock(el) {
    css();
    const st = { p: 'w', off: 0 };
    const draw = async () => {
      el.innerHTML = '<div class="b4seg"><button data-p="w" class="' + (st.p === 'w' ? 'on' : '') + '">Tuần</button><button data-p="m" class="' + (st.p === 'm' ? 'on' : '') + '">Tháng</button></div><div class="sk" style="height:200px"></div>';
      try {
        const d = await J('/api/cc?p=' + st.p + '&off=' + st.off);
        el.innerHTML = '<div class="b4seg"><button data-p="w" class="' + (st.p === 'w' ? 'on' : '') + '">Tuần</button><button data-p="m" class="' + (st.p === 'm' ? 'on' : '') + '">Tháng</button></div>' +
          '<div class="b4h"><button data-o="1" class="a3-chip" style="min-height:34px">‹</button><h2 style="flex:1;text-align:center">' + esc(d.label) + '</h2><button data-o="-1" class="a3-chip" style="min-height:34px"' + (st.off ? '' : ' disabled') + '>›</button></div>' + ccHtml(d);
      } catch (e) { el.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; }
    };
    el.onclick = e => { const p = e.target.closest('[data-p]'), o = e.target.closest('[data-o]'); if (p) { st.p = p.dataset.p; st.off = 0; draw(); } if (o && !o.disabled) { st.off = Math.max(0, st.off + +o.dataset.o); draw(); } };
    draw();
  }
  function ccSheet() { const s = A().sheet({ title: 'Chuyên cần' }); ccBlock(s.body); }

  /* ---------- Cài đặt nhắc việc + báo cáo ---------- */
  function cfgSheet() {
    css();
    const s = A().sheet({ title: 'Nhắc việc · Vi phạm · Báo cáo', html: '<div class="sk" style="height:200px"></div>' });
    const L = [['nhac', 'Nhắc 3 bậc', '30 phút trước hạn nhắc NV · tới hạn báo Leader · trễ 1 giờ báo QL'], ['autovp', 'Tự ghi vi phạm', '23:00 ghi lỗi cho việc trễ / không làm (trừ OFF, báo nghỉ)'],
      ['quy', 'Kiểm quỹ theo ca', 'Kết ca +15 phút kiểm quỹ; hết ca còn giữ sau 45 phút = lỗi + báo QL'], ['silent', 'Cảnh báo script CVQL', 'Script im quá 15 phút trong giờ làm thì báo'],
      ['bc', 'Báo cáo QL', '07:30 · cuối ngày 22:05 · tuần (CN) · tháng (ngày cuối)']];
    let C = null;
    const draw = () => {
      s.body.innerHTML = '<div class="a3c">' + L.map(x => '<div class="b4sw" style="border-top:0"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><input type="checkbox" data-c="' + x[0] + '"' + (C.cfg[x[0]] ? ' checked' : '') + '></div>').join('') + '</div>' +
        '<div class="a3c b4f"><b>Tên Quản lý trên lịch</b><div class="b4mu">Báo cáo chỉ gửi khi Quản lý / Trưởng ca đang trong ca; ngoài ca giữ lại tới ca sau. Để trống = gửi Quản lý luôn.</div>' +
        '<select class="a3-sel" id="cfQl" style="margin-top:8px"><option value="">(Gửi luôn, không theo ca)</option>' + C.staff.map(n => '<option' + (C.cfg.ql === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>' +
        '<label class="lb">Báo khẩn khi sau đóng cửa NV giữ trên (triệu)</label><input class="a3-in" id="cfBig" inputmode="numeric" value="' + Math.round(C.cfg.bigCash / 1e6) + '">' +
        '<button class="a3-btn" id="cfSave">Lưu</button></div>' +
        '<div class="a3c"><b>Gửi thử báo cáo ngay</b><div class="b4mu">' + (C.hold ? C.hold + ' tin đang chờ người nhận vào ca' : 'Không có tin đang chờ') + '</div><div class="a3-chips" style="margin-top:8px">' +
        [['sang', 'Sáng'], ['toi', 'Cuối ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']].map(x => '<button class="a3-chip" data-t="' + x[0] + '">' + x[1] + '</button>').join('') + '</div></div>';
    };
    s.body.addEventListener('change', async e => { const c = e.target.dataset && e.target.dataset.c; if (!c) return; try { C.cfg = (await J('/api/b4/cfg', { [c]: e.target.checked })).cfg; toast('Đã lưu'); } catch (er) { toast(er.message, 'err'); } });
    s.body.addEventListener('click', async e => {
      if (e.target.closest('#cfSave')) { try { C.cfg = (await J('/api/b4/cfg', { ql: s.body.querySelector('#cfQl').value, bigCash: +s.body.querySelector('#cfBig').value * 1e6 })).cfg; toast('Đã lưu'); } catch (er) { toast(er.message, 'err'); } }
      const t = e.target.closest('[data-t]'); if (t) { try { await J('/api/b4/test', { k: t.dataset.t }); toast('Đã gửi (hoặc giữ chờ vào ca)'); } catch (er) { toast(er.message, 'err'); } }
    });
    J('/api/b4/cfg').then(r => { C = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="b4e">' + esc(e.message) + '</div>'; });
  }

  /* ---------- tab Tôi ---------- */
  function toiSheet() {
    css();
    const T = A().T, rows = [], ql = [];
    const n = me(), pg = !!ME().pg && !isQL();
    if (n) rows.push(T('t_ca', 'Lịch của tôi', 'ca', 'violet', { go: () => A().tileGo('ca') }), T('t_cc', 'Chuyên cần của tôi', 'rise', 'green', { go: ccSheet }),
      T('t_vp', 'Vi phạm của tôi', 'bellR', 'red', { go: () => A().tileGo('vp') }), T('t_gn', 'Ghi nhận · khắc phục', 'clip', 'amber', { go: gnSheet }));
    if (pg) rows.push(T('t_db', 'Số liệu', 'th', 'indigo', { go: () => A().setMain('db') }));
    rows.push(T('t_gy', isQL() ? 'Góp ý của nhân viên' : 'Góp ý cho Quản lý', 'msg', 'indigo', { go: () => A().gopy() }), T('t_acc', 'Tài khoản · máy này', 'user', 'slate', { go: () => window.TB && TB.menu() }));
    if (lvl() >= 2) ql.push(T('t_gnq', 'Ghi nhận nhân viên', 'clip', 'red', { sub: 'Tác phong, đồng phục…', go: gnSheet }), T('t_dk', 'Việc định kỳ', 'ca', 'teal', { sub: 'Tổng VS kính, kiểm kê…', go: dkSheet }),
      T('t_cf', 'Nhắc việc · Vi phạm · Báo cáo', 'tb', 'amber', { go: cfgSheet }), T('t_qt', 'Cài đặt & quản trị', 'gear', 'slate', { go: () => A().tileGo('cfg') }));
    const s = A().sheet({ title: (ME().show || n || 'Tôi'), full: false, html: '<div class="ml">' + rows.map(A().rowHtml).join('') + '</div>' + (ql.length ? '<div class="b4h"><h2>Quản lý</h2></div><div class="ml">' + ql.map(A().rowHtml).join('') + '</div>' : '') });
    const all = rows.concat(ql);
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-a3t]'); if (!b) return; e.stopPropagation(); const it = all.find(x => x.k === b.dataset.a3t); if (it) { if (it.k !== 't_acc') s.close(); setTimeout(() => it.go(), it.k === 't_acc' ? 0 : 250); } }, true);
  }

  /* ---------- Số liệu: Doanh số | Chuyên cần ---------- */
  function dbTop(t) {
    css();
    if (t.querySelector('#b4dbSeg')) return;
    t.insertAdjacentHTML('afterbegin', '<div class="b4seg" id="b4dbSeg"><button data-s="ds" class="on">Doanh số</button><button data-s="cc">Chuyên cần</button></div><div id="b4dbCc" hidden></div>');
    t.querySelector('#b4dbSeg').onclick = e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      t.querySelectorAll('#b4dbSeg button').forEach(x => x.classList.toggle('on', x === b));
      const cc = b.dataset.s === 'cc', fr = t.querySelector('#dbFr'), box = t.querySelector('#b4dbCc');
      if (fr) fr.style.display = cc ? 'none' : 'block'; box.hidden = !cc;
      if (cc && !box.dataset.on) { box.dataset.on = 1; ccBlock(box); }
      if (!cc) dispatchEvent(new Event('resize'));
    };
  }

  /* ---------- bấm trên trang chủ ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-b4]'); if (!b) return;
    const k = b.dataset.b4;
    if (k === 'db') return A().setMain('db');
    if (k === 'cc') return ccSheet();
    if (k === 'bh') return A().tileGo('bh');
    if (k === 'rs') return A().tileGo('rs');
    if (k === 'gn') return gnSheet();
    if (k === 'dk1') return dkSheet(+b.dataset.tid);
    if (k === 'go') {
      const g = b.dataset.go;
      if (g === 'dk') return dkSheet();
      if (g === 'gn') return gnSheet();
      return A().tileGo(g === 'quy' ? 'ov_quy' : g === 'cvql' ? 'ov_don' : g === 'cvqlcf' ? 'cvqlcf' : g, b);
    }
  });
  function hash() {
    const h = location.hash;
    const m = [[/#dk/, dkSheet], [/#gn/, gnSheet], [/#cc/, ccSheet]].find(x => x[0].test(h));
    if (m) { history.replaceState(null, '', '/'); setTimeout(m[1], 500); }
  }
  window.B4 = { home, load, dkSheet, gnSheet, ccSheet, cfgSheet, toiSheet, dbTop, open: u => { const m = [[/#dk/, dkSheet], [/#gn/, gnSheet], [/#cc/, ccSheet]].find(x => x[0].test(u)); if (m) { m[1](); return true; } return false; } };
  document.addEventListener('DOMContentLoaded', () => { if (!localStorage.getItem('tok')) return; css(); load(); hash(); setInterval(() => { if (document.visibilityState === 'visible') load(); }, 180000); });
})();
