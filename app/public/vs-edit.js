/* Sửa sơ đồ vệ sinh trong app (3.14.0). ADMIN: khoanh khu trên lưới (chạm ô đầu + ô cuối), đặt tên, chọn người,
   chọn nhóm tiêu chí, sửa tiêu chí. Lưu cả sơ đồ qua api('vsAdmSave'). Chép 1 lần từ Sheet: api('vsAdmImport', legacy). */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CSS = '<style data-keep>' +
    '.ve-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.ve-bar .a3-btn{width:auto;flex:1;white-space:nowrap;min-height:42px;font-size:14px;padding:0 12px}' +
    '.ve-wrap{overflow:auto;border:1px solid var(--a-line);border-radius:14px;padding:6px;background:var(--a-card);touch-action:pan-x pan-y}' +
    '.ve-g{display:grid;grid-template-columns:repeat(var(--vc),26px);grid-auto-rows:26px;gap:2px;position:relative}' +
    '.ve-c{border-radius:3px;background:rgba(127,140,160,.10)}.ve-c.a{background:#F5C330}' +
    '.ve-z{border-radius:4px;background:#E8ECF4;color:#0B1B3F;font:700 9px/1.1 "Be Vietnam Pro",sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;padding:1px;border:1px solid #C9D2E3;z-index:1}' +
    '.ve-z.fx{background:#F1F3F7;color:#6B7280;border-style:dashed}.ve-z.on{background:#0B1B3F;color:#fff;border-color:#0B1B3F}' +
    '.ve-g.draw .ve-z{pointer-events:none;opacity:.55}.ve-g:not(.draw){grid-template-columns:repeat(var(--vc),minmax(0,1fr))}' +
    '.ve-z{background:#D3F1DF;color:#0B4A2B;border-color:#7CCB9E;cursor:pointer}.ve-z.fx{background:#FFF1F1;color:#B3261E;border:1.5px dashed #E58A84}' +
    '.ve-z{letter-spacing:-.2px;font-size:8.5px}.ve-z i{font-style:normal;font-weight:800;display:block}.ve-z.v{writing-mode:vertical-rl;transform:rotate(180deg)}.ve-z.v i{display:inline}.ve-z.s1{white-space:nowrap;font-size:7.5px;letter-spacing:-.2px}' +
    '.ve-sum{display:flex;gap:8px;margin-bottom:10px}.ve-sum div{flex:1;border-radius:14px;padding:9px 12px;font-size:13px;font-weight:600;line-height:1.3}.ve-sum b{display:block;font-size:21px;line-height:1.15}' +
    '.ve-co{background:#D3F1DF;color:#0B4A2B}.ve-ko{background:#FFF1F1;color:#B3261E;box-shadow:inset 0 0 0 1.5px #F0B4B0}' +
    '.ve-nk{border-radius:14px;padding:10px 12px;margin-bottom:10px;font-size:14px;line-height:1.45}.ve-nk b{font-weight:800}' +
    '.ve-ps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ve-pb{min-height:52px;border-radius:12px;border:1px solid var(--a-line);background:var(--a-card);color:var(--a-ink);padding:7px 11px;text-align:left;font:700 14px/1.25 "Be Vietnam Pro",sans-serif}' +
    '.ve-pb small{display:block;font-weight:600;font-size:12px;opacity:.75;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ve-pb.no{background:#FFF1F1;border-color:#F0B4B0;color:#8C1D18}.ve-pb.no small{color:#B3261E}.ve-pb.on{background:#0B1B3F;border-color:#0B1B3F;color:#fff}.ve-pb.on small{color:#F5C330}' +
    'html[data-theme=dark] .ve-z{background:#1E2A44;color:#E5E9F2;border-color:#33405C}html[data-theme=dark] .ve-z.on{background:#F5C330;color:#111}' +
    'html[data-theme=dark] .ve-z,html[data-theme=dark] .ve-co{background:#123D2A;color:#A9EBC6;border-color:#2C7A52}html[data-theme=dark] .ve-z.fx,html[data-theme=dark] .ve-ko,html[data-theme=dark] .ve-pb.no{background:#3A1A1C;color:#FFB4AE;border-color:#8C4A48;box-shadow:none}html[data-theme=dark] .ve-pb.no small{color:#FFB4AE}html[data-theme=dark] .ve-pb.on{background:#F5C330;border-color:#F5C330;color:#111}html[data-theme=dark] .ve-pb.on small{color:#3A2C00}' +
    '.ve-p{margin-top:12px}.ve-p h3{margin:0 0 8px;font-size:15px}.ve-lb{font-weight:800;font-size:13px;margin:12px 0 6px;color:var(--a-ink)}' +
    '.ve-hint{font-size:13px;color:var(--a-mu,#5B6478);margin:6px 0}' +
    '.ve-gi{border:1px solid var(--a-line);border-radius:14px;padding:10px;margin-bottom:8px}.ve-gi .a3-in{margin-bottom:6px}' +
    '</style>';

  /* ----- hình sơ đồ cho bot LINE: vẽ bằng canvas, chỉ ghi tên khu, xanh = đã có người, đỏ = chưa ----- */
  let chuHinh = null, henHinh = 0;
  const napChu = () => chuHinh || (chuHinh = Promise.all([700, 800].map(async w => { const f = new FontFace('BVS', 'url(/bvn' + w + '.ttf)', { weight: String(w) }); await f.load(); document.fonts.add(f); })));
  /** Chia chữ thành dòng vừa bề ngang w, không vừa thì null */
  function dongChu(g, chu, w) {
    const L = []; let cur = '';
    for (const t of chu.split(/(?<=\/)|\s+/)) { const s = cur ? cur + (/\/$/.test(cur) ? '' : ' ') + t : t; if (g.measureText(s).width <= w) cur = s; else { if (!cur || g.measureText(t).width > w) return null; L.push(cur); cur = t; } }
    if (cur) L.push(cur); return L;
  }
  const coChu = (g, chu, w, h, max) => { for (let s = max; s >= 9; s -= .5) { g.font = '800 ' + s + 'px BVS'; const L = dongChu(g, chu, w); if (L && L.length * s * 1.12 <= h) return { s, L }; } return null; };
  async function veHinh(d) {
    await napChu(); const O = 68, V = 54, K = 5, LE = 26, o1 = d.zones.flatMap(z => z.cells), r0 = Math.min(...o1.map(q => q[0])), r1 = Math.max(...o1.map(q => q[0] + q[2] - 1)), DAU = 136, W = LE * 2 + d.cols * O, H = DAU + (r1 - r0 + 1) * V + LE, T = 1.25, c = document.createElement('canvas'); c.width = Math.round(W * T); c.height = Math.round(H * T);
    const g = c.getContext('2d'); g.scale(T, T); g.fillStyle = '#F4F6FA'; g.fillRect(0, 0, W, H); g.fillStyle = '#0B1B3F'; g.fillRect(0, 0, W, DAU - 22);
    const o = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const trong = d.zones.filter(z => !z.persons.length).length; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = '#F5C330'; g.font = '800 44px BVS'; g.fillText('SƠ ĐỒ VỆ SINH', LE, 56);
    let x = W - LE; g.font = '700 25px BVS'; [[trong + ' khu chưa có người', '#FF8A80', trong], [(d.zones.length - trong) + ' khu đã có người', '#7CE0A6', 1]].forEach(([t, m, co]) => { if (!co) return; const w = g.measureText(t).width; g.fillStyle = '#fff'; g.fillText(t, x - w, 57); g.fillStyle = m; o(x - w - 34, 45, 24, 24, 6); g.fill(); x -= w + 66; });
    g.textAlign = 'center';
    d.zones.forEach(z => z.cells.forEach(q => {
      const co = z.persons.length, X = LE + (q[1] - 1) * O + K / 2, Y = DAU + (q[0] - r0) * V + K / 2, w = q[3] * O - K, h = q[2] * V - K, ten = z.name.toUpperCase();
      o(X, Y, w, h, 9); g.fillStyle = co ? '#CDEFDB' : '#FFE9E7'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = co ? '#5DB888' : '#D9534A'; g.setLineDash(co ? [] : [8, 5]); g.stroke(); g.setLineDash([]);
      const a = coChu(g, ten, w - 8, h - 6, 34), b = h > w ? coChu(g, ten, h - 10, w - 8, 34) : null, doc = b && (!a || b.s > a.s * 1.25), k = doc ? b : a; if (!k) return;
      g.save(); g.translate(X + w / 2, Y + h / 2); if (doc) g.rotate(-Math.PI / 2); g.font = '800 ' + k.s + 'px BVS'; g.fillStyle = co ? '#0B4A2B' : '#A31D16';
      k.L.forEach((t, i) => g.fillText(t, 0, (i - (k.L.length - 1) / 2) * k.s * 1.12 + k.s * .04)); g.restore();
    }));
    return c.toDataURL('image/jpeg', .88);
  }
  /** Sơ đồ đổi thì vẽ lại hình và gửi lên, chạy ngầm; đang sửa liên tục thì chờ xong 2 giây */
  window.vsHinh = d => { if (!d || !d.hm || !d.zones.length) return; clearTimeout(henHinh); henHinh = setTimeout(async () => { try { await api('vsAdmHinh', d.hm, await veHinh(d)); } catch (e) { console.warn('Chưa vẽ được hình sơ đồ: ' + e.message); } }, 2000); };

  let D = null, sel = null, draw = null, dirty = false, sh = null, zs = null, luu = Promise.resolve(), lan = 0;
  const staff = () => ((typeof S !== 'undefined' && S.state && S.state.staff) || []).slice();
  const zone = () => D.zones.find(z => z.id === sel);
  const khuCua = n => D.zones.filter(z => z.persons.indexOf(n) >= 0);
  const chuaKhu = () => staff().filter(n => !khuCua(n).length);
  const ngan = n => n === 'Huy (118)' || n === 'Huy (497)' ? n.replace(/[()]/g, '') : n.replace(/\s*\(.*\)$/, '');
  const short = n => n.length <= 6 ? n : n.split(/\s+/).map(w => /^\d+$/.test(w) ? w : w.charAt(0).toUpperCase()).join('');

  function legacy() {
    const out = {};
    try { const c = JSON.parse(localStorage.getItem('vs58') || 'null'); (c && c.zones || []).forEach(z => { if ((z.persons || []).length) out[z.id] = z.persons; }); } catch (e) {}
    return out;
  }
  function grid() {
    let h = '<div class="ve-g' + (draw ? ' draw' : '') + '" style="--vc:' + D.cols + '">';
    for (let r = 1; r <= D.rows; r++) for (let c = 1; c <= D.cols; c++)
      h += '<div class="ve-c' + (draw && draw.a && draw.a[0] === r && draw.a[1] === c ? ' a' : '') + '" data-r="' + r + '" data-c="' + c + '" style="grid-row:' + r + ';grid-column:' + c + '"></div>';
    D.zones.forEach(z => z.cells.forEach(c => {
      const doc = c[3] === 1 && c[2] > 1, nho = c[3] === 1 && c[2] <= 3, ng = z.persons.map(ngan).join(', ');
      h += '<div class="ve-z' + (ng ? '' : ' fx') + (z.id === sel ? ' on' : '') + (doc ? ' v' : c[3] === 1 ? ' s1' : '') + '" data-z="' + esc(z.id) + '" title="' + esc(z.name + ' · ' + (ng || 'chưa có người')) + '" style="grid-row:' + c[0] + ' / span ' + c[2] + ';grid-column:' + c[1] + ' / span ' + c[3] + '">' +
        (nho ? esc(short(z.name)) : '<span>' + esc(z.name) + (ng && (doc || (c[2] > 1 ? c[3] > 1 : c[3] > 7)) ? (doc ? ' · ' : '') + '<i>' + esc(ng) + '</i>' : '') + '</span>') + '</div>';
    }));
    return h + '</div>';
  }
  function panel() {
    if (draw) return '<div class="a3c ve-p"><b>Khoanh vùng</b><div class="ve-hint">' + (draw.a ? 'Chạm ô cuối (góc đối diện).' : 'Chạm ô đầu của vùng.') + '</div><button class="a3-btn sec" data-a="nodraw">Huỷ khoanh</button></div>';
    return '<div class="ve-hint">Chạm 1 khu để chọn người. Chọn xong app tự lưu, sơ đồ đổi màu ngay.</div>';
  }
  /** Bảng của 1 khu: bạn chưa có khu nằm trên cùng, bạn có rồi thì ghi đang giữ khu nào */
  function zonePanel() {
    const z = zone(); if (!z) return '';
    const all = staff().concat(z.persons.filter(n => staff().indexOf(n) < 0)), hang = n => z.persons.indexOf(n) >= 0 ? 0 : khuCua(n).length ? 2 : 1;
    const ps = all.map((n, i) => [n, i]).sort((a, b) => hang(a[0]) - hang(b[0]) || a[1] - b[1]).map(x => x[0]);
    return CSS + '<div class="ve-nk ' + (z.persons.length ? 've-co' : 've-ko') + '">' + (z.persons.length ? 'Khu này đã có <b>' + esc(z.persons.join(', ')) + '</b>. Chạm tên để bỏ.' : '<b>Khu này chưa có người.</b>') + '</div>' +
      '<div class="ve-ps">' + ps.map(n => { const k = khuCua(n), on = z.persons.indexOf(n) >= 0;
        return '<button class="ve-pb' + (on ? ' on' : k.length ? '' : ' no') + '" data-p="' + esc(n) + '">' + esc(n) + '<small>' + (k.length ? esc((k.length > 1 ? k.length + ' khu: ' : '') + k.map(x => x.name).join(', ')) : 'Chưa có khu') + '</small></button>'; }).join('') + '</div>' +
      '<div class="ve-lb">Tên khu</div><input class="a3-in" id="veName" value="' + esc(z.name) + '">' +
      '<div class="ve-lb">Tiêu chí riêng <small style="font-weight:600">(bắt buộc tick, thêm vào 3 Không)</small></div><div class="a3-chips">' +
      (D.groups.length ? D.groups.map((g, i) => '<button class="a3-chip' + (z.groups.indexOf(i) >= 0 ? ' on' : '') + '" data-g="' + i + '">' + esc(g.t) + '</button>').join('') : '<span class="ve-hint">Chưa có nhóm. Bấm "Tiêu chí" để thêm.</span>') + '</div>' +
      '<div class="ve-lb">Vùng (' + z.cells.length + ')</div><div class="ve-bar">' +
      '<button class="a3-btn sec" data-a="addcell">Thêm vùng</button><button class="a3-btn sec" data-a="redraw">Vẽ lại</button><button class="a3-btn red" data-a="del">Xoá khu</button></div>';
  }
  function moKhu(id) {
    sel = id; render();
    const s2 = zs = APP3.sheet({ title: zone().name, onClose: () => { if (zs === s2) zs = null; if (!draw) sel = null; if (dirty && !draw) ghi(); render(); } });
    s2.body.addEventListener('click', onClick);
    s2.body.addEventListener('input', e => { if (e.target.id === 'veName') { const z = zone(); if (z && e.target.value.trim()) { z.name = e.target.value; touch(); } } });
    s2.body.innerHTML = zonePanel();
  }
  const veKhu = () => { if (zs) zs.body.innerHTML = zonePanel(); render(); };
  /** Lưu ngay, lần lượt từng lượt; hỏng thì bật lại nút Lưu */
  function ghi(tb) {
    const m = ++lan, goi = JSON.parse(JSON.stringify(D)); dirty = false; render();
    luu = luu.then(() => api('vsAdmSave', goi)).then(d => { if (m === lan) vsHinh(d); if (m !== lan || !D) return; D.at = d.at; refreshMain(); render(); if (tb) toast(tb); }, er => { dirty = true; toast('Chưa lưu được: ' + er.message, 'err'); render(); });
    return luu;
  }
  function render() {
    if (!sh) return;
    if (!D) { sh.body.innerHTML = CSS + '<div class="sk" style="height:200px"></div>'; return; }
    const top = D.empty && !D.zones.length
      ? '<div class="a3c"><b>Chưa có sơ đồ trong app.</b><div class="ve-hint">Chép 1 lần từ Sheet "1896 - LAYOUT" (bố cục + tiêu chí; người phụ trách lấy từ bản lưu trên máy này). Sau đó sửa hoàn toàn trong app.</div><button class="a3-btn" data-a="imp">Chép từ Sheet LAYOUT</button></div>'
      : '';
    const co = D.zones.filter(z => z.persons.length).length, ck = chuaKhu(), y = sh.body.scrollTop;
    const tong = D.zones.length ? '<div class="ve-sum"><div class="ve-co"><b>' + co + '</b>khu đã có người</div><div class="ve-ko"><b>' + (D.zones.length - co) + '</b>khu chưa có người</div></div>' +
      '<div class="ve-nk ' + (ck.length ? 've-ko' : 've-co') + '">' + (ck.length ? 'Chưa có khu (' + ck.length + ' bạn): <b>' + esc(ck.join(', ')) + '</b>' : 'Bạn nào cũng đã có khu.') + '</div>' : '';
    sh.body.innerHTML = CSS + top + tong + '<div class="ve-bar"><button class="a3-btn sec" data-a="new">Thêm khu</button><button class="a3-btn sec" data-a="crit">Tiêu chí</button><button class="a3-btn sec" data-a="size">Cỡ lưới</button>' +
      '<button class="a3-btn" data-a="save"' + (dirty ? '' : ' disabled') + '>Lưu</button></div>' +
      '<div class="ve-wrap">' + grid() + '</div>' + panel() +
      (D.zones.length ? '<div class="ve-hint" style="margin-top:12px">' + D.zones.length + ' khu' + (D.at ? ' · lưu ' + esc(D.at) : '') + '</div>' : '');
    sh.body.scrollTop = y;
  }
  const touch = () => { dirty = true; };
  async function onClick(e) {
    const t = e.target;
    const cell = t.closest('.ve-c'), zEl = t.closest('.ve-z'), a = t.closest('[data-a]'), p = t.closest('[data-p]'), g = t.closest('[data-g]');
    if (draw && cell) {
      const r = +cell.dataset.r, c = +cell.dataset.c;
      if (!draw.a) { draw.a = [r, c]; return render(); }
      const r0 = Math.min(r, draw.a[0]), r1 = Math.max(r, draw.a[0]), c0 = Math.min(c, draw.a[1]), c1 = Math.max(c, draw.a[1]);
      const rect = [r0, c0, r1 - r0 + 1, c1 - c0 + 1];
      let z = zone();
      if (draw.mode === 'new' || !z) {
        z = { id: 'k' + Date.now().toString(36), name: 'Khu mới ' + (D.zones.length + 1), persons: [], groups: [], cells: [] };
        D.zones.push(z); sel = z.id;
      }
      if (draw.mode === 'redraw') z.cells = [];
      z.cells.push(rect); draw = null; touch(); return moKhu(z.id);
    }
    if (zEl && !draw) return moKhu(zEl.dataset.z);
    if (p) {
      const z = zone(), n = p.dataset.p, i = z.persons.indexOf(n);
      if (i >= 0) { z.persons.splice(i, 1); ghi('Đã bỏ ' + n + ' khỏi ' + z.name); return veKhu(); }
      if (z.persons.length && !(await ask({ t: 'Khu này đã có ' + z.persons.join(', '), d: 'Đổi sang ' + n + '?', ok: 'Đổi sang ' + ngan(n) }))) return;
      z.persons = [n]; ghi('Đã lưu: ' + z.name + ' · ' + n); veKhu();
      return void setTimeout(() => { if (zs && sel === z.id) zs.close(); }, 350);
    }
    if (g) { const z = zone(), n = +g.dataset.g, i = z.groups.indexOf(n); i >= 0 ? z.groups.splice(i, 1) : z.groups.push(n); touch(); return veKhu(); }
    if (!a) return;
    const k = a.dataset.a;
    if (k === 'new') { draw = { mode: 'new' }; sel = null; return render(); }
    if (k === 'addcell') { draw = { mode: 'add' }; zs && zs.close(); return render(); }
    if (k === 'redraw') { draw = { mode: 'redraw' }; zs && zs.close(); return render(); }
    if (k === 'nodraw') { draw = null; sel = null; return render(); }
    if (k === 'del') {
      if (!(await ask({ t: 'Xoá khu "' + zone().name + '"?', ok: 'Xoá', danger: true }))) return;
      D.zones = D.zones.filter(z => z.id !== sel); sel = null; touch(); return zs ? zs.close() : render();
    }
    if (k === 'crit') return critSheet();
    if (k === 'size') {
      const v = prompt('Cỡ lưới: số dòng x số cột (VD 28x18)', D.rows + 'x' + D.cols);
      const m = /(\d+)\s*[x×*]\s*(\d+)/.exec(v || '');
      if (m) { D.rows = Math.max(4, Math.min(60, +m[1])); D.cols = Math.max(4, Math.min(40, +m[2])); touch(); render(); }
      return;
    }
    if (k === 'imp') {
      if (D.zones.length && !(await ask({ t: 'Chép lại từ Sheet?', d: 'Sơ đồ + tiêu chí trong app sẽ bị ghi đè (người phụ trách giữ theo tên khu).', ok: 'Chép', danger: true }))) return;
      a.disabled = true;
      try { D = await api('vsAdmImport', legacy()); dirty = false; sel = null; toast('Đã chép ' + D.zones.length + ' khu'); refreshMain(); } catch (er) { toast(er.message, 'err'); }
      return render();
    }
    if (k === 'save') {
      return ghi('Đã lưu sơ đồ');
    }
  }
  function refreshMain() { try { S.vs = D; localStorage.setItem('vs58', JSON.stringify(D)); if (typeof renderVsTab === 'function' && S.tab === 'vs') renderVsTab(); } catch (e) {} }
  function critSheet() {
    const s2 = APP3.sheet({ title: 'Tiêu chí vệ sinh' });
    const draw2 = () => {
      s2.body.innerHTML = CSS + '<div class="ve-lb">Bắt buộc tick, mọi khu (mỗi dòng 1 tiêu chí)</div><textarea class="a3-ta" id="veBase" rows="3">' + esc(D.base.join('\n')) + '</textarea>' +
        '<div class="ve-lb">Tiêu chí riêng theo loại khu, bắt buộc tick (mỗi dòng 1 ý; ghi "T3, T6: …" thì chỉ hiện đúng thứ đó)</div>' + D.groups.map((g, i) => '<div class="ve-gi"><input class="a3-in" data-gt="' + i + '" value="' + esc(g.t) + '"><textarea class="a3-ta" data-gb="' + i + '" rows="4">' + esc(g.items.join('\n')) + '</textarea>' +
          '<button class="a3-btn red" data-gd="' + i + '" style="min-height:38px;font-size:13px">Xoá nhóm</button></div>').join('') +
        '<div class="ve-bar"><button class="a3-btn sec" data-ga="add">Thêm nhóm</button><button class="a3-btn" data-ga="ok">Xong</button></div><div class="ve-hint">Bấm Xong rồi bấm Lưu ở màn sơ đồ.</div>';
    };
    const read = () => {
      D.base = s2.body.querySelector('#veBase').value.split('\n').map(x => x.trim()).filter(Boolean);
      D.groups.forEach((g, i) => { g.t = s2.body.querySelector('[data-gt="' + i + '"]').value.trim(); g.items = s2.body.querySelector('[data-gb="' + i + '"]').value.split('\n').map(x => x.trim()).filter(Boolean); });
    };
    s2.body.addEventListener('click', e => {
      const d = e.target.closest('[data-gd]'), a = e.target.closest('[data-ga]');
      if (d) { read(); const i = +d.dataset.gd; D.groups.splice(i, 1); D.zones.forEach(z => { z.groups = z.groups.filter(x => x !== i).map(x => x > i ? x - 1 : x); }); touch(); draw2(); }
      if (a && a.dataset.ga === 'add') { read(); D.groups.push({ t: 'Nhóm mới', items: ['Tiêu chí 1'] }); touch(); draw2(); }
      if (a && a.dataset.ga === 'ok') { read(); touch(); s2.close(); render(); }
    });
    draw2();
  }
  window.vsEdit = function () {
    D = null; sel = null; draw = null; dirty = false;
    sh = APP3.sheet({ title: 'Sửa sơ đồ vệ sinh', onClose: () => { sh = null; } });
    sh.body.addEventListener('click', onClick);
    render();
    const go = () => luu.then(() => api('vsGetData')).then(d => { D = d; render(); }).catch(e => { sh && (sh.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'); });
    if (typeof S !== 'undefined' && S.state) go(); else api('getState').then(st => { S.state = st; go(); }, go);
  };
})();
