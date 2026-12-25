/* Đã triển khai (4.81.0): thông báo có nút Đã nắm trong nhóm LINE, ai nắm, ai chưa. Chỉ quản lý. Máy chủ app/src/line/dn.js. CSS riêng bắt đầu bằng dn5-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), toast = (m, t) => window.toast && window.toast(m, t);
  const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7), thu = d => ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(d + 'T00:00:00Z').getUTCDay()], fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const doiM = (m, n) => { const x = new Date(m + '-01T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 7); };
  const BS = '"Big Shoulders","Be Vietnam Pro",sans-serif';
  const CSS = '<style data-keep id="dn5css">' +
    '.dn5-m{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.dn5-m b{font-size:16px;font-weight:800;color:var(--a-ink)}.dn5-m button{width:44px;height:44px;border-radius:12px;background:var(--a-card);box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-ink);font-size:20px}.dn5-m button:disabled{opacity:.35}' +
    '.dn5-h{padding:16px;border-radius:20px;background:#0B1B3F;color:#fff;margin-bottom:12px}.dn5-h p{margin:0;font-size:16px;line-height:1.5;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}.dn5-h small{display:block;margin-top:8px;font-size:13px;line-height:1.5;color:#CBD5E1}.dn5-k{display:flex;gap:8px}.dn5-k span{flex:1;min-width:0;font-size:13px;line-height:1.35;color:#CBD5E1}.dn5-k strong{display:block;font:800 30px/1.1 ' + BS + ';color:#fff}.dn5-k .r strong{color:#FCA5A5}.dn5-k .g strong{color:#86EFAC}' +
    '.dn5-f{margin:0 0 10px}.dn5-c{display:flex;gap:8px;overflow-x:auto;margin:0 -14px 10px;padding:0 14px;scrollbar-width:none}.dn5-c::-webkit-scrollbar{display:none}.dn5-c .a3-chip{flex:none;white-space:nowrap;min-height:44px}' +
    '.dn5-d{margin:16px 2px 8px;font-size:13px;font-weight:700;color:var(--a-mut)}.dn5-i{display:block;width:100%;text-align:left;padding:14px;border-radius:18px;background:var(--a-card);box-shadow:inset 0 0 0 1px var(--a-line);color:var(--a-ink);margin-bottom:8px}.dn5-i b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:15px;font-weight:700;line-height:1.4;overflow-wrap:anywhere}.dn5-i small{display:block;margin-top:4px;font-size:13px;line-height:1.4;color:var(--a-mut)}' +
    '.dn5-b{display:flex;align-items:center;gap:10px;margin-top:10px}.dn5-b i{flex:1;height:8px;border-radius:4px;background:var(--a-line);overflow:hidden;display:flex}.dn5-b i u{display:block;height:100%;background:#16A34A}.dn5-b i u.l{background:#E3A008}.dn5-b em{font:800 18px/1 ' + BS + ';font-style:normal}.dn5-h .dn5-b i{background:rgba(255,255,255,.2)}.dn5-t{margin-top:8px;font-size:13px;font-weight:700;line-height:1.4}.dn5-t.r{color:var(--a-red)}.dn5-t.g{color:#15803D}.dn5-t.v{color:#A16207}html[data-theme=dark] .dn5-t.g{color:#86EFAC}html[data-theme=dark] .dn5-t.v{color:#FCD34D}' +
    '.dn5-p{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 0;border-top:1px solid var(--a-line);text-align:left;color:var(--a-ink)}.dn5-p:first-of-type{border-top:0}.dn5-p>span{flex:1;min-width:0}.dn5-p b{display:block;font-size:15px;font-weight:700;line-height:1.35}.dn5-p small{display:block;font-size:13px;line-height:1.4;color:var(--a-mut)}.dn5-p em{flex:none;font-style:normal;font-size:14px;font-weight:700}.dn5-p em.s{font:800 22px/1 ' + BS + '}.dn5-a{flex:none;width:40px;height:40px;border-radius:50%;object-fit:cover;background:var(--a-bsoft);display:grid;place-items:center;font-weight:800;color:var(--a-ink);font-style:normal}.dn5-g{color:#15803D}.dn5-v{color:#A16207}.dn5-r{color:var(--a-red)}html[data-theme=dark] .dn5-g{color:#86EFAC}html[data-theme=dark] .dn5-v{color:#FCD34D}' +
    '.dn5-n{padding:12px 14px;border-radius:14px;background:#FEF3C7;color:#713F12;font-size:13.5px;line-height:1.5;margin-bottom:12px}html[data-theme=dark] .dn5-n{background:rgba(227,160,8,.18);color:#FDE68A}.dn5-0{padding:28px 16px;text-align:center;color:var(--a-mut);font-size:14px;line-height:1.55}</style>';
  let S = null, D = null, TAB = 'tb', LOC = 'het', NH = '', Q = '', lan = 0;
  const sheet = (title, html) => { if (!document.getElementById('dn5css')) document.head.insertAdjacentHTML('beforeend', CSS); return A().sheet({ title, html, full: false }); };
  const ava = g => g.p ? '<img class="dn5-a" src="' + esc(g.p) + '" alt="" loading="lazy" onerror="this.outerHTML=\'<i class=&quot;dn5-a&quot;>' + esc((g.t[0] || '?').replace(/['"\\]/g, '')) + '</i>\'">' : '<i class="dn5-a">' + esc(g.t[0] || '?') + '</i>';
  const dem = t => { const c = { o: 0, l: 0, n: 0, p: 0 }; Object.keys(t.s).forEach(k => c[t.s[k][0]]++); c.da = c.o + c.l; c.chua = c.n + c.p; c.t = c.da + c.chua; c.du = c.t > 0 && !c.chua; return c; };
  const han = t => t.due.slice(11) + (t.due.slice(0, 10) !== t.day ? ' ngày ' + dm(t.due) : ''), ten = (t, f) => Object.keys(t.s).filter(k => f.indexOf(t.s[k][0]) >= 0).sort((a, b) => D.ng[a].t.localeCompare(D.ng[b].t, 'vi'));
  const cau = (t, c) => !c.t ? ['v', 'Chưa có ai nắm · hạn ' + han(t)] : c.du ? ['g', c.l ? 'Đã nắm đủ, ' + c.l + ' bạn trễ' : 'Đã nắm đủ'] : c.n ? ['r', c.n + ' bạn không nắm, đã quá hạn'] : ['v', c.p + ' bạn chưa nắm · hạn ' + han(t)];
  const thanh = c => !c.t ? '' : '<div class="dn5-b"><i><u style="width:' + (c.t ? c.o * 100 / c.t : 0) + '%"></u><u class="l" style="width:' + (c.t ? c.l * 100 / c.t : 0) + '%"></u></i><em>' + c.da + '/' + c.t + '</em></div>';
  const nhom = t => String(t.nhom).replace(/^1896\s*-\s*/, '');
  const theo = () => D.ds.filter(t => (!NH || t.nhom === NH));
  function dsTb() {
    const q = fold(Q.trim()), L0 = theo().filter(t => !q || fold(t.text + ' ' + t.by).indexOf(q) >= 0), L = L0.map(t => [t, dem(t)]), n = { chua: L.filter(x => !x[1].du).length, du: L.filter(x => x[1].du).length, het: L.length }, R = L.filter(x => LOC === 'het' || (LOC === 'du') === x[1].du); let ng = '';
    return '<div class="a3-seg dn5-f">' + [['het', 'Tất cả'], ['chua', 'Chưa đủ'], ['du', 'Đã đủ']].map(x => '<button type="button" data-dn="loc" data-k="' + x[0] + '" class="' + (LOC === x[0] ? 'on' : '') + '">' + x[1] + ' ' + n[x[0]] + '</button>').join('') + '</div>' +
      (R.map(([t, c]) => { const k = cau(t, c), h = t.day !== ng ? '<div class="dn5-d">' + (t.day === D.nay ? 'Hôm nay, ' : '') + thu(t.day) + ' ' + dm(t.day) + '</div>' : ''; ng = t.day; return h + '<button type="button" class="dn5-i" data-dn="mo" data-id="' + t.id + '"><b>' + esc(t.text) + '</b><small>' + t.hm + ' · ' + esc(nhom(t)) + ' · ' + esc(t.by) + ' đăng</small>' + thanh(c) + '<div class="dn5-t ' + k[0] + '">' + k[1] + '</div></button>'; }).join('') || '<div class="dn5-0">' + (Q ? 'Không có thông báo nào khớp chữ này.' : !D.ds.length ? 'Tháng này chưa có thông báo nào.<br>Trong nhóm LINE, tag bot rồi ghi: tạo thông báo: nội dung, hạn 17h' : LOC === 'du' ? 'Chưa có thông báo nào đủ người nắm.' : 'Mọi thông báo đã nắm đủ.') + '</div>');
  }
  const nvTinh = () => { const P = {}; theo().forEach(t => Object.keys(t.s).forEach(k => { const p = P[k] = P[k] || { k, o: 0, l: 0, n: 0, p: 0 }; p[t.s[k][0]]++; })); return Object.values(P).map(p => Object.assign(p, { t: p.o + p.l + p.n + p.p, pt: p.o + p.l + p.n ? Math.floor(p.o * 100 / (p.o + p.l + p.n)) : null })).sort((a, b) => (a.pt == null) - (b.pt == null) || a.pt - b.pt || b.n - a.n || D.ng[a.k].t.localeCompare(D.ng[b.k].t, 'vi')); };
  const mau = p => p == null ? '' : p >= 90 ? 'dn5-g' : p >= 70 ? 'dn5-v' : 'dn5-r', gop = p => [p.o && p.o + ' đúng hạn', p.l && p.l + ' trễ', p.n && p.n + ' không nắm', p.p && p.p + ' còn hạn'].filter(Boolean).join(' · ');
  function dsNv() {
    const q = fold(Q.trim()), L = nvTinh().filter(p => !q || fold(D.ng[p.k].t).indexOf(q) >= 0);
    return L.length ? '<div class="a3c"><h4>Đúng hạn trong tháng, thấp nhất trước</h4>' + L.map(p => '<button type="button" class="dn5-p" data-dn="nv" data-k="' + esc(p.k) + '">' + ava(D.ng[p.k]) + '<span><b>' + esc(D.ng[p.k].t) + '</b><small>' + gop(p) + '</small></span><em class="s ' + mau(p.pt) + '">' + (p.pt == null ? '–' : p.pt + '%') + '</em></button>').join('') + '</div>' : '<div class="dn5-0">' + (Q ? 'Không có bạn nào khớp tên này.' : 'Chưa có dữ liệu của bạn nào.') + '</div>';
  }
  const than = () => TAB === 'tb' ? dsTb() : dsNv();
  function draw() {
    const y = S.body.scrollTop, L = theo().map(dem), nh = [...new Set(D.ds.map(t => t.nhom))], chua = L.filter(c => !c.du).length, c = L.reduce((a, x) => ({ o: a.o + x.o, h: a.h + x.o + x.l + x.n }), { o: 0, h: 0 }), pt = c.h ? Math.floor(c.o * 100 / c.h) : null; if (NH && nh.indexOf(NH) < 0) { NH = ''; return draw(); }
    S.body.innerHTML = '<div class="dn5-m"><button type="button" data-dn="m" data-n="-1" aria-label="Tháng trước"' + (D.m <= D.dau ? ' disabled' : '') + '>‹</button><b>Tháng ' + +D.m.slice(5) + '/' + D.m.slice(0, 4) + '</b><button type="button" data-dn="m" data-n="1" aria-label="Tháng sau"' + (D.m >= D.nay.slice(0, 7) ? ' disabled' : '') + '>›</button></div>' +
      (D.tu ? '<div class="dn5-n">Đang chạy thử: chỉ có thông báo trong nhóm thử. Các nhóm khác tính từ ' + dm(D.tu) + '/' + D.tu.slice(0, 4) + ', lúc đó dữ liệu thử tự xoá.</div>' : '') +
      '<div class="dn5-h"><div class="dn5-k"><span><strong>' + L.length + '</strong>thông báo</span><span class="' + (chua ? 'r' : 'g') + '"><strong>' + chua + '</strong>chưa đủ</span><span><strong>' + (pt == null ? '–' : pt + '%') + '</strong>nắm đúng hạn</span></div></div>' +
      '<div class="a3-seg dn5-f">' + [['tb', 'Thông báo'], ['nv', 'Nhân viên']].map(x => '<button type="button" data-dn="tab" data-k="' + x[0] + '" class="' + (TAB === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>' +
      (nh.length > 1 ? '<div class="dn5-c">' + [''].concat(nh).map(x => '<button type="button" class="a3-chip' + (NH === x ? ' on' : '') + '" data-dn="nh" data-k="' + esc(x) + '">' + (x ? esc(nhom({ nhom: x })) : 'Mọi nhóm') + '</button>').join('') + '</div>' : '') +
      '<input class="a3-in dn5-f" id="dn5q" type="search" enterkeyhint="search" autocomplete="off" aria-label="Tìm" placeholder="' + (TAB === 'tb' ? 'Tìm nội dung thông báo' : 'Tìm tên nhân viên') + '" value="' + esc(Q) + '"><div id="dn5l">' + than() + '</div>';
    S.body.scrollTop = y; S.body.querySelector('#dn5q').addEventListener('input', e => { Q = e.target.value; S.body.querySelector('#dn5l').innerHTML = than(); });
  }
  async function load(p) { const l = ++lan, d = await J('/api/line/tb' + (p || '')); if (l !== lan) return; D = d; if (S && S.body.isConnected) draw(); }
  const nguoi = (t, k, x) => '<div class="dn5-p">' + ava(D.ng[k]) + '<span><b>' + esc(D.ng[k].t) + '</b>' + (D.ng[k].nv ? '' : '<small>Chưa ghép tên trong app</small>') + '</span>' + (x[1] ? '<em class="' + (x[0] === 'l' ? 'dn5-v' : 'dn5-g') + '">' + x[1] + '</em>' : '') + '</div>';
  /** Hình gửi LINE: màu cố định nền sáng, dùng chữ cái đầu thay hình người */
  function hinh(t) {
    const c = dem(t), kh = (h, f, bg, m) => { const L = ten(t, f); return L.length ? '<div style="background:#fff;border-radius:16px;padding:12px 16px;margin-top:10px"><div style="font-size:15px;font-weight:800;line-height:1.4;color:' + m + ';margin-bottom:6px">' + h + ' · ' + L.length + ' bạn</div>' + L.map(k => '<div style="display:inline-block;background:' + bg + ';color:' + m + ';border-radius:10px;padding:5px 11px 7px;margin:3px 6px 3px 0;font-size:15px;font-weight:700;line-height:1.4">' + esc(D.ng[k].t) + (t.s[k][1] ? ' <span style="font-weight:600;font-size:13px">' + t.s[k][1] + '</span>' : '') + '</div>').join('') + '</div>' : ''; }, B = '\'Big Shoulders\',\'Be Vietnam Pro\',sans-serif', tx = t.text.length > 400 ? t.text.slice(0, 400).trim() + '…' : t.text;
    return '<div style="width:460px;box-sizing:border-box;padding:14px;background:#F2F4F8;color:#0B1B3F;font-family:\'Be Vietnam Pro\',sans-serif"><div style="background:#0B1B3F;color:#fff;border-radius:16px;padding:14px 16px 16px"><div style="font-size:14px;font-weight:700;color:#F2C94C;line-height:1.4">Thông báo ' + dm(t.day) + ' · hạn ' + han(t) + '</div><div style="font:800 36px/1.25 ' + B + '">' + c.da + '/' + c.t + ' đã nắm</div><div style="font-size:15px;font-weight:600;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px">' + esc(tx) + '</div></div>' +
      kh(t.past ? 'Không nắm' : 'Chưa nắm', 'np', '#FFE4E8', '#9F1239') + kh('Nắm trễ', 'l', '#FEF3C7', '#854D0E') + kh('Nắm đúng hạn', 'o', '#DCFCE7', '#166534') + '</div>';
  }
  function chiTiet(id) {
    const s = sheet('Thông báo', ''); let t = null;
    const ve = () => {
      t = D.ds.find(x => x.id === +id); if (!t) { s.close(); return toast('Thông báo này đã gỡ', 'err'); }
      const c = dem(t), chua = ten(t, 'np'), kh = (h, f) => { const L = ten(t, f); if (f !== 'np') L.sort((a, b) => (t.s[a][1].slice(6) + t.s[a][1]).localeCompare(t.s[b][1].slice(6) + t.s[b][1])); return L.length ? '<div class="a3c"><h4>' + h + ' · ' + L.length + '</h4>' + L.map(k => nguoi(t, k, t.s[k])).join('') + '</div>' : ''; };
      s.body.innerHTML = '<div class="dn5-h"><p>' + esc(t.text) + '</p><small>' + thu(t.day) + ' ' + dm(t.day) + ' lúc ' + t.hm + ' · ' + esc(t.by) + ' đăng · ' + esc(nhom(t)) + '<br>Hạn ' + han(t) + (t.rieng ? ' · chỉ gửi ' + c.t + ' bạn được tag' : '') + '</small>' + thanh(c) + '</div>' +
        (chua.length ? '<button type="button" class="a3-btn" data-dn="nhac">' + A().ic('bellR') + 'Nhắc ' + chua.length + ' bạn chưa nắm</button>' : '') + (c.t ? '<button type="button" class="a3-btn sec" style="margin:8px 0 12px" data-dn="copy">' + A().ic('copy') + 'Copy hình gửi LINE</button>' : '<div class="dn5-0">Bot chưa biết bạn nào trong nhóm này. Bạn nào nhắn 1 tin trong nhóm hoặc bấm Đã nắm thì mới hiện ở đây.</div>') +
        kh(t.past ? 'Không nắm' : 'Chưa nắm', 'np') + kh('Nắm trễ', 'l') + kh('Nắm đúng hạn', 'o') + '<button type="button" class="a3-btn sec" style="color:var(--a-red);margin-top:4px" data-dn="go">Gỡ thông báo</button>';
    };
    ve();
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-dn]'); if (!b || b.disabled) return; const k = b.dataset.dn; if (k === 'copy') return A().anhCopy(b, hinh(t)); if (k !== 'nhac' && k !== 'go') return;
      if (k === 'go' && !await window.ask({ t: 'Gỡ thông báo này?', d: 'Thông báo mất khỏi danh sách và không tính cho ai nữa. Tin trong nhóm LINE vẫn còn, bấm Đã nắm sẽ báo đã gỡ.', ok: 'Gỡ', danger: true })) return;
      b.disabled = true;
      try {
        if (k === 'nhac') { const r = await J('/api/line/tbnhac', { id: t.id }); toast('Đã nhắc ' + r.gui + ' bạn' + (r.bo ? ', ' + r.bo + ' bạn chưa ghép tên' : '')); }
        else { await J('/api/line/tbgo', { id: t.id }); toast('Đã gỡ thông báo'); s.close(); await load('?m=' + D.m); }
      } catch (er) { toast(er.message, 'err'); } b.disabled = false;
    });
  }
  function nvSheet(k) {
    const p = nvTinh().find(x => x.k === k), L = theo().filter(t => t.s[k]), W = { o: 'dn5-g', l: 'dn5-v', n: 'dn5-r', p: '' }, thuTu = 'nplo'; L.sort((a, b) => thuTu.indexOf(a.s[k][0]) - thuTu.indexOf(b.s[k][0]) || b.id - a.id);
    const s = sheet(D.ng[k].t, '<div class="dn5-h"><div class="dn5-k"><span><strong>' + (p.pt == null ? '–' : p.pt + '%') + '</strong>đúng hạn</span><span><strong>' + p.l + '</strong>nắm trễ</span><span' + (p.n ? ' class="r"' : '') + '><strong>' + p.n + '</strong>không nắm</span></div></div><div class="a3c"><h4>Thông báo tháng ' + +D.m.slice(5) + '</h4>' + L.map(t => { const x = t.s[k]; return '<button type="button" class="dn5-p" data-id="' + t.id + '"><span><b>' + esc(t.text.split('\n')[0].replace(/^(.{85}).+$/, '$1…')) + '</b><small>' + dm(t.day) + ' · hạn ' + han(t) + '</small></span><em class="' + W[x[0]] + '">' + ({ n: 'Không nắm', p: 'Chưa nắm' }[x[0]] || x[1]) + '</em></button>'; }).join('') + '</div>');
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) chiTiet(b.dataset.id); });
  }
  /** id: mở thẳng 1 thông báo · 'nv:Tên' = mở thẳng 1 bạn */
  async function open(id) {
    id = String(id || ''); const nv = id.slice(0, 3) === 'nv:' ? id.slice(3) : ''; D = null; NH = Q = ''; LOC = 'het'; TAB = nv ? 'nv' : 'tb';
    const s = S = sheet('Đã triển khai', '<div class="sk" style="height:96px;margin-bottom:12px"></div><div class="sk" style="height:240px"></div>');
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-dn]'); if (!b || b.disabled) return; const k = b.dataset.k;
      switch (b.dataset.dn) {
        case 'm': b.disabled = true; try { await load('?m=' + doiM(D.m, +b.dataset.n)); s.body.scrollTop = 0; } catch (er) { toast(er.message, 'err'); b.disabled = false; } break;
        case 'tab': TAB = k; Q = ''; draw(); break; case 'loc': LOC = k; s.body.querySelector('#dn5l').innerHTML = than(); break; case 'nh': NH = k; draw(); break;
        case 'mo': chiTiet(b.dataset.id); break; case 'nv': nvSheet(k); break;
      }
    });
    try { await load(+id ? '?id=' + id : ''); if (+id && D.ds.some(t => t.id === +id)) chiTiet(id); else if (nv && D.ds.some(t => t.s[nv])) nvSheet(nv); } catch (e) { s.body.innerHTML = '<div class="dn5-0">' + esc(e.message) + '</div>'; }
  }
  window.DNM = { open };
})();
