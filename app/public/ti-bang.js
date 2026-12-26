const $ = i => document.getElementById(i), DP = 'https://logistic.thegioididong.com/Delivery/CoordinateDeliveryList';
const gio = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), xa = ms => ms < 60000 ? 'vừa xong' : ms < 36e5 ? Math.floor(ms / 60000) + ' phút trước' : ms < 864e5 ? Math.floor(ms / 36e5) + ' giờ trước' : Math.floor(ms / 864e5) + ' ngày trước';
const gui = m => chrome.runtime.sendMessage(m).catch(() => 0), hoa = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const the = (t, c, chu) => { const e = document.createElement(t); if (c) e.className = c; if (chu !== undefined) e.textContent = chu; return e; };
/** Nhật ký: bỏ biểu tượng, gộp dòng trùng, dòng lỗi tô đỏ */
function nhatKy(L) {
  const ra = [], co = new Set();
  for (const x of L) {
    const m = String(x).match(/^\[([\d:]+)\|\w*\]\s*([\s\S]*)/) || ['', '', String(x)], d = /[❌⚠]/u.test(m[2]), c = m[2].replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').trim();
    if (!c || co.has(c)) continue; co.add(c); ra.push({ g: m[1], c, d }); if (ra.length === 2) break;
  }
  return ra;
}
const TICH = '<svg width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/** 4 nơi đăng nhập, kèm luôn kết quả lấy được ở đó. s: x xong · g đang xem · k kẹt; d = dòng ngắn dưới mốc. Trả thêm hộp báo kẹt {l tiêu đề, m cách xử lý, v nút, n chữ nút} */
function cacNoi(g, kham, nm, hong) {
  const pc = g['g:phanca'] || {}, ca = ((pc.days || {})[new Date().toLocaleDateString('sv')] || []).length, loiCa = String(g['g:phancaErr'] || ''), canCa = g['g:usePC'] !== false, D = g.dnh || {}, kho = 'kho ' + (g['g:kho'] || '1896');
  const N = [['l', 'Điều phối'], ['o', 'Phân ca'], ['c', 'Công'], ['k', 'Kiểm quỹ']].map(([h, t]) => ({ h, t, ...((h === 'l' && g.dn) || (D[h] && !D[h].s) ? { s: 'k', d: 'Chưa vào', cv: 1 } : !D[h] ? { s: 'g', d: 'Đang xem' } : { s: 'x', d: 'Đã vào' }) })), [L, O] = N;
  if (L.s === 'x') Object.assign(L, kham && kham.ok ? { d: hoa(kho) } : kham ? { s: 'k', d: 'Chưa nạp' } : { s: 'g', d: 'Đang mở' });
  if (O.s === 'x' && canCa) Object.assign(O, /phân ca/.test(nm.t || '') ? { s: 'g', d: 'Đang đọc' } : ca ? { d: ca + ' người' } : loiCa ? { s: 'k', d: 'Chưa có ca' } : { s: 'g', d: 'Chờ lấy ca' });
  const cv = N.filter(x => x.cv), ket = cv.length ? { l: cv.length === 1 ? (N.some(x => x.s === 'g') ? 'Cần vào ' : 'Còn ') + cv[0].t : 'Còn thiếu ' + cv.length + ' nơi', m: cv.length === 1 ? 'Đăng nhập nốt là máy làm đủ việc' : 'Vào từng nơi, máy tự chuyển tiếp', v: 'az', n: 'Đăng nhập' + (cv.length === 1 ? ' ' + cv[0].t : '') }
    : L.s === 'k' ? { l: 'Điều phối chưa nạp', m: 'Không thấy ' + kho + ', máy đang tự thử lại', v: 'dp', n: 'Mở trang để xem' }
      : O.s === 'k' ? { l: 'Chưa có ca hôm nay', m: 'Có ca thì máy mới gán đơn', v: 'pc', n: 'Lấy lại ca' }
        : hong ? { l: 'Lần quét bị lỗi', m: 'Máy sẽ tự thử lại', v: 'now', n: 'Quét lại ngay' } : null;
  return { N, ket, chan: L.s !== 'x' ? L : O.s !== 'x' && canCa && !ca ? O : undefined };   // chan: chưa gán đơn được vì nơi này
}
const phut = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; }, hm = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0');
/** 4 dòng việc trong ngày. ds [{s trạng thái, p phút trong ngày, t tên, d chữ nhỏ}]; s: x xong · g đang làm · k kẹt · v không có người · b bỏ lỡ · c chưa tới giờ */
function cacDong(g, tt, nay, chay) {
  const n = new Date(), p = n.getHours() * 60 + n.getMinutes(), ngay = n.toLocaleDateString('sv'), D = [];
  const lam = g['g:workOn'] !== false, a = (lam && phut(g['g:workFrom'])) || 450, z = (lam && phut(g['g:workTo'])) || 1290, ck = +g['g:interval'] || 30;
  let b = ck; while (Math.ceil((z - a) / b) > 28) b += ck;   // chu kỳ ngắn thì gộp vạch cho dễ nhìn
  const M = (g['g:moc'] || {}).date === nay ? g['g:moc'].g || [] : [], G = [];
  for (let s = a; s < z; s += b) {
    const L = M.filter(x => x[0] >= s && x[0] < s + b), c = L[L.length - 1], dang = p >= s && p < s + b;
    G.push({ s: c ? (c[1] === 1 ? 'x' : c[1] === 2 ? 'v' : 'k') : dang && chay && tt.lam ? 'g' : s + b <= p ? 'b' : 'c', p: s, w: Math.min(b, z - s), t: hm(s), d: c ? (c[1] === 1 ? 'Quét xong lúc ' : c[1] === 2 ? 'Không có nhân viên trong ca, lúc ' : 'Quét lỗi lúc ') + hm(c[0]) : dang ? 'Đang tới lượt' : s + b <= p ? 'Không có lượt quét' : 'Chưa tới giờ' });
  }
  D.push({ k: 'gan', t: 'Gán đơn', ds: G, r: G.filter(x => x.s === 'x').length + '/' + G.length + ' lượt xong, quét mỗi ' + ck + ' phút', a, z });
  const T = tt.tl || {};
  if (T.quy) D.push({ k: 'quy', t: 'Kiểm quỹ', r: 'Kiểm lúc ' + T.quy.map(x => x.g).join(', '), ds: T.quy.map(x => { const kd = x.s === 'g' && g.dnh && g.dnh.k && !g.dnh.k.s; return { s: kd ? 'k' : x.s, p: phut(x.g), t: x.g, lam: kd, d: kd ? 'Chưa đăng nhập Kiểm quỹ' : { x: 'Đã kiểm lúc ' + gio(x.at), g: 'Đang kiểm', k: 'Chưa có kết quả', b: 'Không chạy', c: 'Chưa tới giờ' }[x.s] }; }) });
  const cf = g['g:cv_cfg'] || {}, gc = cf.autoTime || '21:00', tu = cf.autoOn !== false, qua = p >= phut(gc) + 30;
  D.push({ k: 'cuoi', t: 'Cuối ngày', r: tu ? 'Tự chạy lúc ' + gc : 'Tự chạy đang tắt', p: phut(gc), tat: !tu, ds: [['cong', 'Xác nhận công'], ['tien', 'Kiểm quỹ'], ['maycu', 'Máy cũ']].map(([k, t]) => {
    const r = g['g:cv_report_' + k], co = r && r.date === ngay && new Date(r.ts).getHours() * 60 + new Date(r.ts).getMinutes() >= phut(gc) - 5;
    return { s: co ? (/^❌/.test(r.title) ? 'k' : 'x') : tu && qua ? 'b' : 'c', t, d: co ? gio(r.ts) : tu && qua ? 'Chưa chạy' : 'Chờ ' + gc };
  }) });
  if (T.cn) D.push({ k: 'cn', t: 'Công nợ', r: T.cn.ban || '', p: Math.max(...T.cn.ds.map(x => x.at ? phut(gio(x.at)) : 0)), ds: T.cn.ds.map(x => ({ s: x.s, t: x.t, d: x.at ? 'Lúc ' + gio(x.at) : x.d })) });
  return D;
}
/** Thước thời gian: 4 dòng việc chung 1 trục giờ, vạch đứng = bây giờ. Chạm 1 dòng để xem từng mốc */
let mo = '';
function veThuoc(D) {
  const n = new Date(), p = n.getHours() * 60 + n.getMinutes(), G = D.find(x => x.k === 'gan'), a = Math.min(450, G.a), z = Math.max(1350, G.z);
  const k = JSON.stringify([D, p, mo]), o = $('thuoc'); if (o._k === k) return; o._k = k;
  const x = v => Math.min(100, Math.max(0, (v - a) / (z - a) * 100)).toFixed(2) + '%', gh = the('div', 'gio');
  for (let h = Math.ceil(a / 120) * 2; h * 60 <= z; h += 2) if (Math.abs(h * 60 - p) > 38) { const s = the('span', '', String(h)); s.style.left = x(h * 60); gh.append(s); }
  const cham = (v, s, chu) => { const i = the('i', 'dt ' + s, s === 'k' || s === 'v' ? '!' : ''); if (s === 'x') i.innerHTML = TICH; i.style.left = x(v); i.title = chu; return i; }, R = [gh];
  if (p >= a && p <= z) { const v = the('div', 'nay'); v.style.setProperty('--x', (parseFloat(x(p)) / 100).toFixed(4)); v.append(the('b', '', hm(p))); R.push(v); }
  D.forEach(d => {
    const r = the('button', 'r' + (mo === d.k ? ' mo' : '')), l = the('div', 'ln'); r.dataset.d = d.k; r.setAttribute('aria-expanded', String(mo === d.k)); r.append(the('b', '', d.t), l);
    if (d.k === 'gan') d.ds.forEach(s => { const i = the('i', 'sg ' + s.s); i.style.left = x(s.p); i.style.width = 'calc(' + (s.w / (z - a) * 100).toFixed(2) + '% - 2px)'; if (s.s === 'g') i.style.setProperty('--l', Math.round((p - s.p) / s.w * 100) + '%'); i.title = s.t + ' ' + s.d; l.append(i); });
    else {
      l.classList.add('d'); const S = d.ds.map(q => q.s), chung = S.includes('k') ? 'k' : S.every(q => q === 'x') ? 'x' : S.includes('g') ? 'g' : S.includes('b') ? 'b' : S.includes('x') ? 'g' : 'c';
      if (d.k === 'quy') d.ds.forEach(q => l.append(cham(q.p, q.s, q.t + ' ' + q.d)));
      else if (d.tat) l.append(the('em', '', 'Đang tắt tự chạy'));
      else if (d.k === 'cn' && !d.p) l.append(the('em', '', d.ds[3].s === 'g' ? 'Chưa có sheet mới, còn ' + d.ds[3].d.replace(/\D/g, '') + ' đơn nợ' : 'Chưa có sheet mới'));
      else {
        l.append(cham(d.p, chung, d.r));
        if (d.k === 'cn' && d.ds[3].s === 'g') { const e = the('em', 'canh', 'c' + d.ds[3].d.slice(1) + ' nợ'), ph = parseFloat(x(d.p)) > 50; e.style[ph ? 'right' : 'left'] = 'calc(' + (ph ? (100 - parseFloat(x(d.p))) + '%' : x(d.p)) + ' + 11px)'; if (ph) e.style.left = 'auto'; l.append(e); }
      }
    }
    R.push(r);
  });
  o.replaceChildren(...R);
  // Dòng dưới thước: chi tiết dòng đang mở, không thì việc bị kẹt, không thì việc kế tiếp
  const c = $('ct'), d = D.find(q => q.k === mo); c.className = d ? 'ct' : 'ke';
  if (d) {
    const u = the('ul'); c.replaceChildren(the('p', '', d.r));
    (d.k === 'gan' ? d.ds.filter(q => q.s !== 'c' && q.s !== 'x').slice(-6) : d.ds).forEach(q => { const li = the('li', q.s); li.append(the('b', '', q.t), the('span', '', q.d)); u.append(li); }); if (u.children.length) c.append(u); return;
  }
  const kq = D.find(q => q.k === 'quy'), cu = D.find(q => q.k === 'cuoi'), Q = kq ? kq.ds : [], e = Q.filter(q => q.s === 'k').pop(), f = cu.ds.filter(q => q.s === 'k' || q.s === 'b');
  if (e) c.replaceChildren(the('b', 'do', e.t + ' Kiểm quỹ chưa xong.'), ' ' + (e.lam ? 'Đăng nhập xong máy tự làm bù.' : 'Máy sẽ kiểm lại ở lượt sau.'));
  else if (f.length && !cu.tat) c.replaceChildren(the('b', 'do', 'Cuối ngày còn ' + f.map(q => q.t).join(', ') + '.'));
  else {
    const ke = [...Q.filter(q => q.s === 'c' && q.p > p).map(q => [q.p, 'Kiểm quỹ']), ...(!cu.tat && cu.p > p ? [[cu.p, 'Việc cuối ngày']] : [])].sort((g, h) => g[0] - h[0])[0];
    if (ke) c.replaceChildren('Việc kế tiếp: ', the('b', '', hm(ke[0]) + ' ' + ke[1])); else c.replaceChildren('Hôm nay không còn việc hẹn giờ nào.');
  }
}
/** Vòng tròn đầu bảng: phần = 0–100, so = số to, chu = chữ nhỏ, mau x xanh · v vàng · k đỏ · c xám · q đang quay */
function veVong(mau, phan, so, chu) {
  $('vg').className = 'vg ' + mau; $('vgp').setAttribute('stroke-dasharray', phan + ' 100'); if ($('vgs').textContent !== so) $('vgs').textContent = so; $('vgc').textContent = chu;
}
const IC = { now: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/></svg>', stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/></svg>', start: '<svg viewBox="0 0 24 24"><path d="M8 5.5l11 6.5-11 6.5z" fill="currentColor"/></svg>' };
/** L: [việc, chữ]; nút đầu là nút chính màu vàng */
const veNut = L => { const o = $('nut'), k = JSON.stringify(L); if (o._k === k) return; o._k = k; o.replaceChildren(...L.map(([v, n], i) => { const b = the('button', i ? 'phu' : 'chinh'); b.dataset.v = v; if (IC[v]) b.innerHTML = IC[v]; b.append(n); return b; })); };
let xemDn = false, loiGiao = '';
const tenNg = m => (m.nguoi || '').trim().split(/\s+/).pop() || m.ten;
/* ---------- đơn chờ gán: tích đơn, chọn người, máy đang chạy gán ---------- */
let D0 = { u: {} }, chon = new Set(), nv = '', ngoai = false, L0 = null;   // L0 = lệnh vừa gửi {id, n, ai, s g|x|k, t chữ, ds mã đơn}
const CA = [[450, 540], [540, 720], [720, 900], [900, 1080], [1080, 1260], [1260, 1320]];
/** 'ca 4,5,6' hoặc '08:00–12:00' → đang trong ca chưa, vào lúc nào */
function trongCa(i) {
  const n = new Date(), p = n.getHours() * 60 + n.getMinutes(), k = String(i).match(/\d{1,2}:\d{2}/g), R = k && k.length > 1 ? [[phut(k[0]), phut(k[1])]] : (String(i).match(/\d/g) || []).map(c => CA[c - 1]).filter(Boolean), sau = R.filter(r => r[0] > p)[0];
  return { in: R.some(r => p >= r[0] && p < r[1]), t: sau ? 'vào ' + hm(sau[0]) : 'đã hết ca' };
}
function veDon() {
  const u = D0.u, co = u.date === D0.nay && !!u.ds, xong = L0 ? L0.ds : [], ds = co ? u.ds.filter(o => !xong.includes(o.c)) : [], dang = L0 && L0.s === 'g';
  for (const x of chon) if (!ds.some(o => o.c === x)) chon.delete(x); if (ds.length === 1 && !dang) chon.add(ds[0].c);
  const N = (co ? u.nv || [] : []).map(x => ({ ...x, ...trongCa(x.i), d: D0.by[x.u] || 0 })), A = N.filter(x => x.in), B = N.filter(x => !x.in), k = JSON.stringify([ds, N, [...chon], nv, ngoai, L0, D0.co]);
  if ($('dg')._k === k) return; $('dg')._k = k; const giu = document.activeElement && document.activeElement.dataset.id;
  $('dTd').textContent = ds.length ? ds.length + ' đơn chờ gán' : 'Đơn chờ gán';
  const tb = L0 || (!D0.co ? { s: 'k', t: 'Chưa có máy nào chạy nên chưa gán được.' } : null); $('dTb').hidden = !tb;
  if (tb) { const i = the('i', '', tb.s === 'k' ? '!' : ''); if (tb.s === 'x') i.innerHTML = TICH; $('dTb').className = 'tb ' + tb.s; $('dTb').replaceChildren(i, the('span', '', tb.t)); }
  if (!ds.length) { const o = the('div', 'trong'); o.append(the('b', '', co || !u.ds && u.date === D0.nay && !(u.codes || []).length ? 'Không còn đơn nào chờ gán' : 'Chưa có danh sách'), the('p', '', co ? 'Danh sách lúc ' + gio(u.at) : 'Bấm nút quét lại ở góc trên.')); $('dDs').replaceChildren(o); }
  else { const chung = ds.length > 1 && ds.every(o => o.ld === ds[0].ld) ? ds[0].ld : ''; $('dDs').replaceChildren(...(chung ? [the('p', 'ld', chung)] : []), ...ds.map(o => {
    const b = the('button', 'dn'), ck = the('i', 'ck'), t = the('span'), h = the('b', '', (o.g || '--:--') + (o.a ? ' ' + o.a.split(',').pop().replace(/^\s*(Phường|Xã)\s*/i, '').trim() : '')); ck.innerHTML = TICH; h.append(the('em', '', '…' + o.c.slice(-6)));
    b.dataset.v = 'td'; b.dataset.id = o.c; b.disabled = !!dang; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', String(chon.has(o.c))); b.title = o.c;
    t.append(h); const dc = (o.a || '').split(',').slice(0, -1).join(',').trim() || (/\d/.test(o.a) ? o.a : ''); if (dc) t.append(the('small', '', dc)); if (o.b) t.append(the('small', '', 'Bán: ' + o.b.replace(/^\d+\s*-\s*/, ''))); if (o.ld && !chung) t.append(the('small', 'l', o.ld)); b.append(ck, t); return b;
  })); }
  const chip = x => { const b = the('button', '', trung(x, N)); b.dataset.v = 'nv'; b.dataset.id = x.u; b.disabled = !!dang; b.setAttribute('aria-pressed', String(nv === x.u)); const s = x.in ? (x.d ? x.d + ' đơn' : '') : x.t; if (s) b.append(the('small', '', s)); return b; }, nhom = L => { const d = the('div', 'cn'); d.append(...L.map(chip)); return d; };
  $('dNv').hidden = $('dDay').hidden = !ds.length;
  const R = [the('h2', '', A.length ? 'Giao cho ai' : 'Chưa có ai trong ca')]; if (A.length) R.push(nhom(A.sort((a, b) => a.d - b.d)));
  if (B.length) { if (ngoai || !A.length) R.push(nhom(B)); else { const b = the('button', 'them', 'Chọn người ngoài ca (' + B.length + ')'); b.dataset.v = 'ngoai'; b.dataset.id = 'ngoai'; R.push(b); } }
  $('dNv').replaceChildren(...R);
  const ai = N.find(x => x.u === nv); $('dGan').disabled = !!dang || !chon.size || !ai || !D0.co; $('dGan').textContent = dang ? 'Đang gán…' : !chon.size ? 'Chọn đơn cần gán' : !ai ? 'Chọn người giao' : 'Gán ' + chon.size + ' đơn cho ' + trung(ai, N);
  if (giu) { const b = $('dg').querySelector('[data-id="' + giu + '"]'); if (b) b.focus({ preventScroll: true }); }
}
/** Tên ngắn, trùng tên thì thêm 3 số cuối mã */
const trung = (x, N) => { const t = y => y.n.replace(/\s*\(TT\)$/, '').trim().split(/\s+/).pop(); return t(x) + (N.filter(y => t(y) === t(x)).length > 1 ? ' (' + x.u.slice(-3) + ')' : ''); };
async function guiLenh(b, cho, xong) {
  L0 = { s: 'g', t: cho, ds: [] }; veDon(); const r = await gui({ t: 'app', b });
  if (!r || r.error) { L0 = { s: 'k', t: (r && r.error) || 'Chưa gửi được, thử lại', ds: [] }; return veDon(); }
  const t0 = Date.now(), L = L0;
  for (;;) {
    await new Promise(k => setTimeout(k, 2500)); if (L0 !== L) return;
    const x = await gui({ t: 'app', b: { lenh: r.id } }), c = x && x.c;
    if (c && (c.st === 'xong' || c.st === 'loi')) { L0 = xong(c); veDon(); return setTimeout(() => gui({ t: 'nhip' }), 2000); }
    if (Date.now() - t0 > 25000 && c && c.st === 'cho') L.t = 'Máy chưa nhận lệnh, vẫn đang đợi'; else if (c && c.note && c.st === 'dang') L.t = c.note;
    veDon();
  }
}
async function ve() {
  const g = await chrome.storage.local.get(['g:running', 'g:dryRun', 'g:unSeen', 'g:nextScanAt', 'g:counts', 'g:logs', 'g:mayNhip', 'g:mayViec', 'g:phanca', 'g:phancaErr', 'g:usePC', 'g:kho', 'g:moc', 'g:interval', 'g:workOn', 'g:workFrom', 'g:workTo', 'g:cv_cfg', 'g:cv_report_cong', 'g:cv_report_tien', 'g:cv_report_maycu', 'g:unList', 'dn', 'dnh', 'may']), { tt = {}, kham, az } = await chrome.storage.session.get(['tt', 'kham', 'az']);
  const pb = chrome.runtime.getManifest().version, chay = !!g['g:running'], nm = g['g:mayNhip'] || {}, nay = new Date().toLocaleDateString('vi-VN'), un = g['g:unSeen'] || {}, may = g.may || {}, tenChu = (tt.chu && tt.chu.ten) || 'Máy khác', chua = tt.quyen === false || tt.san === false;
  const viec = nm.t || g['g:mayViec'], cho = tt.lam && !g.dn && !kham;   // trang MWG đang mở, chưa khám xong
  // Có chạy mà không quét được thì phải nói ra, không ghi "Đang gán đơn"
  const cuoi = String((g['g:logs'] || []).find(x => /\|(gan|un)\]/.test(x)) || ''), hong = !cho && tt.lam && chay && !g.dn && ((kham && !kham.ok) || (/Lỗi quét|Không kiểm tra được/.test(cuoi) && kham && cuoi.slice(1, 6) >= gio(kham.at)));
  const { N, ket: kb, chan } = cacNoi(g, tt.lam ? kham : { ok: 1 }, nm, hong), hien = !chua && (tt.lam || tt.sap), ket = hien ? kb : null, du = N.filter(x => !x.cv && x.s !== 'g').length, thieu = N.some(x => x.cv);
  // ---- đầu bảng: 1 trạng thái, 1 việc nên bấm
  const ck = +g['g:interval'] || 30, con = g['g:nextScanAt'] ? Math.ceil((g['g:nextScanAt'] - Date.now()) / 60000) : null, dungN = chay ? [['stop', 'Dừng']] : [];
  let V, td, mt, nut;
  if (chua) { V = ['v', 75, '!', 'cài đặt']; td = 'Chưa cài xong'; mt = 'Làm nốt bước dưới đây'; nut = []; }
  else if (ket) { V = thieu ? ['v', du * 25, du + '/4', 'nơi đã vào'] : ['k', 100, '!', 'đang kẹt']; td = ket.l; mt = az && az.bd && thieu ? 'Vào đủ 4 nơi là tự bắt đầu' : ket.m; nut = [[ket.v, ket.n], ...(chay ? dungN : thieu ? [] : [['start', 'Bắt đầu']])]; }
  else if (tt.lam && chan) { V = ['q', 25, '', '']; td = 'Đang chuẩn bị'; mt = 'Đang mở ' + chan.t; nut = chay ? [['now', 'Quét ngay'], ...dungN] : [['start', 'Bắt đầu']]; }
  else if (tt.lam && chay) {
    const quet = con === null || con <= 0; V = quet ? ['q', 25, '', ''] : ['x', Math.max(4, Math.min(100, Math.round((1 - con / ck) * 100))), con > 99 ? gio(g['g:nextScanAt']) : String(con), con > 99 ? 'quét tới' : 'phút nữa quét'];
    td = g['g:dryRun'] ? 'Đang chạy thử' : 'Đang gán đơn'; mt = viec && hoa(viec) !== td ? hoa(viec) : quet ? 'Đang trực' : 'Lần quét tới ' + gio(g['g:nextScanAt']); nut = [['now', 'Quét ngay'], ...dungN];
  } else if (tt.lam) { V = ['c', 0, '', '']; td = 'Đã dừng'; mt = hoa(viec) || 'Vẫn nhận lệnh từ app'; nut = [['start', 'Bắt đầu'], ['now', 'Quét ngay']]; }
  else if (tt.chu) { V = ['c', 0, '', 'đang chờ']; td = tenChu + ' đang chạy'; mt = tt.sap ? 'Đã mở sẵn, tới lượt là làm ngay' : 'Tới ca hoặc máy kia tắt thì thay'; nut = chay ? [['now', 'Quét ngay'], ...dungN] : [['start', 'Bắt đầu']]; }
  else { V = ['c', 0, '', '']; td = may.mo === 0 ? 'Máy này đang tắt' : 'Đang khởi động'; mt = may.mo === 0 ? 'Bật lại trong Cài đặt máy này' : 'Đợi vài giây'; nut = may.mo === 0 ? [['cd', 'Mở cài đặt']] : []; }
  veVong(...V); $('td').textContent = td; $('mt').textContent = mt; $('nut').hidden = !nut.length; veNut(nut); $('dung').hidden = !(V[0] === 'c');
  const ds = tt.may || [], toi = ds.find(m => m.id === may.id) || {}; $('tmay').textContent = may.ten || '58250 - AI'; $('tch').hidden = !toi.chinh;
  const c = g['g:counts'] || {}, sg = c.date === nay ? Object.values(c.by || {}).reduce((a, b) => a + b, 0) : 0, sc = un.date === nay ? un.n || 0 : null;
  $('so').hidden = chua; $('s1').textContent = sg; $('s2').textContent = sc === null ? '–' : sc; $('s2b').className = sc ? 'co' : ''; $('s2b').disabled = !sc;
  // ---- đăng nhập: đủ thì 1 dòng, thiếu thì bung danh sách
  const O = N[1], dep = N.every(x => x.s === 'x');
  $('dn').hidden = !hien; $('dng').hidden = !dep; $('dng').setAttribute('aria-expanded', String(xemDn)); $('dnh2').hidden = dep; $('noi').hidden = dep && !xemDn;
  $('dngt').textContent = hoa(N[0].d) + (/\d/.test(O.d) ? ', hôm nay ' + O.d + ' có ca' : '');
  const kn = JSON.stringify(N); if ($('noi')._k !== kn) { $('noi')._k = kn; $('noi').replaceChildren(...N.map((x, i) => { const li = the('li', x.s), m = the('i', '', x.s === 'k' ? '!' : x.s === 'x' ? '' : ''); if (x.s === 'x') m.innerHTML = TICH; li.append(m, the('b', '', x.t), the('span', '', x.cv ? 'Chưa đăng nhập' : i === 1 && /\d/.test(x.d) ? x.d + ' có ca' : x.d)); return li; })); }
  $('tl').hidden = chua; if (!chua) veThuoc(cacDong(g, tt, nay, chay));
  $('quyen').hidden = tt.quyen !== false; $('cho').hidden = tt.san !== false; $('loi').hidden = !tt.loi; $('loit').textContent = tt.loi || '';
  $('tm').hidden = chua || g.dn || tt.nap !== 0;
  const L = nhatKy(g['g:logs'] || []); $('nk').hidden = chua || !L.length;
  $('log').replaceChildren(...L.map(x => { const li = the('li', x.d ? 'd' : ''), s = the('span', '', x.c); s.title = x.c; li.append(the('time', '', x.g.slice(0, 5)), s); return li; }));
  const kh = ds.filter(m => m.id !== may.id); $('ms').hidden = chua || !kh.length;   // máy này đã có tên ở đầu bảng
  $('ms').replaceChildren(...kh.map(m => { const d = the('div', 'may'), t = the('div'), b = the('b', '', m.ten); if (m.chinh) b.append(the('em', '', 'Chính')); t.append(b, the('span', '', (!m.song ? 'Đã tắt ' + xa(m.cach) + (tt.lam ? ', mở Chrome lên mới giao được' : '') : m.dn ? 'Cần đăng nhập' : m.lam ? 'Đang chạy' : m.mo ? 'Đang chờ' : 'Không cho chạy') + (m.nguoi ? ', máy của ' + m.nguoi.trim().split(/\s+/).pop() + (m.ca ? ' (' + m.ca + ')' : '') : ''))); d.append(the('i', 'cham ' + (m.song && m.dn ? 'd' : m.lam ? 'x' : '')), t);
    const G = tt.giao || {}, ai = tenNg(m), nut = tt.lam && m.song && m.mo && G.den !== m.id ? ['Giao cho ' + ai, m.id] : !tt.lam && m.lam && G.den !== may.id && may.mo !== 0 ? ['Nhận về máy này', may.id] : null;
    if (nut) { const b2 = the('button', 'gm', nut[0]); b2.dataset.v = 'giao'; b2.dataset.id = nut[1]; d.append(b2); } return d; }));
  if (kh.length && (tt.giao || loiGiao)) {   // đang giao tay: nói rõ tới lúc nào, cho về lại lịch ca
    const o = the('div', 'gt' + (loiGiao ? ' d' : '')), G = tt.giao, x = G && ds.find(m => m.id === G.den);
    o.append(the('span', '', loiGiao || (!x ? 'Đang giao máy' : x.lam ? (x.id === may.id ? 'Máy này' : 'Máy ' + tenNg(x)) + ' nhận việc ' + (G.het < 1440 ? 'tới ' + hm(G.het) : 'tới hết ngày') : x.id === may.id ? 'Vào đủ đăng nhập là máy này nhận việc' : 'Đang đợi ' + tenNg(x) + ' đăng nhập, máy cũ vẫn chạy')));
    if (G) { const b2 = the('button', 'gm', 'Về lịch ca'); b2.dataset.v = 'giao'; b2.dataset.id = ''; o.append(b2); } $('ms').append(o);
  }
  D0 = { u: g['g:unList'] || {}, nay, by: c.date === nay ? c.by || {} : {}, co: !!(tt.lam || tt.chu) }; if (!$('dg').hidden) veDon();
  if (document.activeElement !== $('ten')) $('ten').value = may.ten || ''; $('mo').checked = may.mo !== 0;
  $('mc').textContent = toi.chinh ? 'Đang là máy chính' : 'Đặt làm máy chính'; $('mc').parentNode.disabled = !!toi.chinh;
  $('pb').textContent = 'Phiên bản ' + pb; $('bm').hidden = !tt.voMoi; $('bmt').textContent = 'Có bản mới ' + (tt.voMoi || '');
}
document.addEventListener('click', async e => {
  const r = e.target.closest('.r[data-d]'); if (r) { const d = r.dataset.d; mo = mo === d ? '' : d; await ve(); const q = document.querySelector('.r[data-d=' + d + ']'); if (q) q.focus({ preventScroll: true }); return; }
  if (e.target.closest('#dng')) { xemDn = !xemDn; return ve(); }
  const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v;
  if (v === 'cd' || v === 've' || v === 'don') { $('tr').hidden = v !== 've'; $('cd').hidden = v !== 'cd'; $('dg').hidden = v !== 'don'; if (v === 'don') { if (!(L0 && L0.s === 'g')) L0 = null; $('dg')._k = ''; veDon(); } scrollTo(0, 0); return; }
  const id = b.dataset.id;
  if (v === 'td') { chon.has(id) ? chon.delete(id) : chon.add(id); return veDon(); }
  if (v === 'nv') { nv = nv === id ? '' : id; return veDon(); }
  if (v === 'ngoai') { ngoai = true; return veDon(); }
  if (v === 'gan') {
    const ma = [...chon], ten = $('dGan').textContent.replace(/^.* cho /, ''); chon.clear(); const ai = nv; nv = '';
    return guiLenh({ gan: { codes: ma, staff: ai } }, 'Đang gán ' + ma.length + ' đơn cho ' + ten, c => { const f = c.fail.map(x => '…' + x.code.slice(-6) + ' ' + x.err).join('. '); return { s: f || !c.ok.length ? 'k' : 'x', ds: c.ok.concat(c.fail.filter(x => /không còn thấy đơn|đơn đã /.test(x.err)).map(x => x.code)), t: (c.ok.length ? 'Đã gán ' + c.ok.length + ' đơn cho ' + ten : 'Chưa gán được') + (f ? '. ' + f : c.ok.length ? '' : '. ' + (c.note || '')) }; });
  }
  if (v === 'quet') { if (L0 && L0.s === 'g') return; return guiLenh({ quet: 1 }, 'Đang quét lại danh sách', c => c.st === 'xong' ? { s: 'x', t: c.note || 'Đã quét xong', ds: [] } : { s: 'k', t: 'Quét chưa được. ' + (c.note || ''), ds: [] }); }
  b.disabled = true;
  if (v === 'az') await gui({ t: 'az' });
  else if (v === 'dp') await chrome.tabs.create({ url: DP });
  else if (v === 'ct') await chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
  else if (v === 'cn') await chrome.tabs.create({ url: chrome.runtime.getURL('capnhat.html') });
  else if (v === 'tm') await gui({ t: 'tm' });
  else if (v === 'mh') await gui({ t: 'dat', may: { moiHet: 1 } });
  else if (v === 'giao') { const r = await gui({ t: 'giao', id }); loiGiao = (r && r.error) || ''; if (loiGiao) setTimeout(() => { loiGiao = ''; ve(); }, 6000); }
  else if (v === 'chinh') await gui({ t: 'chinh' });
  else await gui({ t: 'lenh', x: v });
  b.disabled = false; ve();
});
$('ten').onchange = () => gui({ t: 'dat', may: { ten: $('ten').value.trim() } });
$('mo').onchange = () => gui({ t: 'dat', may: { mo: $('mo').checked ? 1 : 0 } });
chrome.storage.onChanged.addListener(ve); setInterval(ve, 10000); ve(); gui({ t: 'nhip' });
