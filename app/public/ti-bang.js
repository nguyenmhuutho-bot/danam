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
  const cv = N.filter(x => x.cv), ket = cv.length ? { l: 'Cần đăng nhập ' + cv.map(x => x.t).join(', '), m: 'Đăng nhập xong nơi này, máy tự qua nơi kế.', v: 'az', n: 'Đăng nhập' }
    : L.s === 'k' ? { l: 'Trang Điều phối chưa nạp được', m: 'Không thấy ' + kho + '. Máy đang tự thử lại.', v: 'dp', n: 'Mở trang để xem' }
      : O.s === 'k' ? { l: 'Chưa lấy được ca hôm nay', m: 'Có ca thì máy mới gán đơn.', v: 'pc', n: 'Lấy lại ca' }
        : hong ? { l: 'Lần quét gần nhất bị lỗi', m: 'Máy sẽ tự thử lại.', v: 'now', n: 'Quét lại ngay' } : null;
  return { N, ket, chan: [L, O].find(x => x.s !== 'x') };   // chan: chưa gán đơn được vì nơi này
}
/** 1 dãy mốc nối nhau: ds [{s, t dòng đậm, d dòng nhỏ, h chú thích, nay}], cot = số mốc mỗi hàng. Không đổi thì không vẽ lại (vòng xoay khỏi giật) */
function veMoc(o, ds, cot, chuSo) {
  const k = JSON.stringify(ds); if (o._k === k) return; o._k = k; o.style.gridTemplateColumns = 'repeat(' + cot + ',1fr)';
  o.replaceChildren(...ds.map((b, j) => {
    const d = the('div', b.s + (j % cot ? '' : ' dau1')), m = the('i', '', b.s === 'k' || b.s === 'v' ? '!' : chuSo && b.s === 'c' ? String(j + 1) : ''); if (b.s === 'x') m.innerHTML = TICH;
    d.append(m); if (b.t) d.append(the('b', '', b.t)); if (b.d) d.append(the('span', b.nay ? 'nay' : '', b.d)); if (b.h) d.title = b.h; return d;
  }));
}
const phut = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; }, hm = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(p % 60).padStart(2, '0');
/** Dòng thời gian trong ngày: gán đơn theo chu kỳ, kiểm quỹ theo ca, việc cuối ngày, công nợ */
function cacDong(g, tt, nay, chay) {
  const n = new Date(), p = n.getHours() * 60 + n.getMinutes(), ngay = n.toLocaleDateString('sv'), D = [];
  const lam = g['g:workOn'] !== false, a = (lam && phut(g['g:workFrom'])) || 450, z = (lam && phut(g['g:workTo'])) || 1290, ck = +g['g:interval'] || 30;
  let b = ck; while (Math.ceil((z - a) / b) > 14) b += ck;   // chu kỳ ngắn thì gộp mốc, tối đa 2 hàng
  const M = (g['g:moc'] || {}).date === nay ? g['g:moc'].g || [] : [], G = [];
  for (let s = a; s < z; s += b) {
    const L = M.filter(x => x[0] >= s && x[0] < s + b), c = L[L.length - 1], dang = p >= s && p < s + b;
    G.push({ s: c ? (c[1] === 1 ? 'x' : c[1] === 2 ? 'v' : 'k') : dang && chay && tt.lam ? 'g' : s + b <= p ? 'b' : 'c', d: hm(s), nay: dang ? 1 : 0, h: c ? (c[1] === 1 ? 'Quét xong lúc ' : c[1] === 2 ? 'Không có nhân viên trong ca, lúc ' : 'Quét lỗi lúc ') + hm(c[0]) : dang ? 'Đang tới lượt' : s + b <= p ? 'Không có lượt quét' : 'Chưa tới giờ' });
  }
  D.push({ k: 'gan', t: 'Gán đơn', r: G.filter(x => x.s === 'x').length + '/' + G.length + ', mỗi ' + ck + ' phút', ds: G, cot: 7 });
  const T = tt.tl || {};
  if (T.quy) D.push({ k: 'quy', t: 'Kiểm quỹ', r: 'Sau ca 15 phút', cot: T.quy.length, ds: T.quy.map(x => { const kd = x.s === 'g' && g.dnh && g.dnh.k && !g.dnh.k.s; return { s: kd ? 'k' : x.s, d: x.g, h: kd ? 'Chưa đăng nhập Kiểm quỹ' : { x: 'Đã kiểm lúc ' + gio(x.at), g: 'Đang kiểm', k: 'Chưa có kết quả', b: 'Không chạy', c: 'Chưa tới giờ' }[x.s] }; }) });
  const cf = g['g:cv_cfg'] || {}, gc = cf.autoTime || '21:00', tu = cf.autoOn !== false, qua = p >= phut(gc) + 30;
  D.push({ k: 'cuoi', t: 'Cuối ngày', r: tu ? 'Tự chạy ' + gc : 'Tự chạy đang tắt', cot: 3, ds: [['cong', 'Xác nhận công'], ['tien', 'Kiểm quỹ'], ['maycu', 'Máy cũ']].map(([k, t]) => {
    const r = g['g:cv_report_' + k], co = r && r.date === ngay && new Date(r.ts).getHours() * 60 + new Date(r.ts).getMinutes() >= phut(gc) - 5;
    return { s: co ? (/^❌/.test(r.title) ? 'k' : 'x') : tu && qua ? 'b' : 'c', t, d: co ? gio(r.ts) : tu && qua ? 'Chưa chạy' : 'Chờ ' + gc };
  }) });
  if (T.cn) D.push({ k: 'cn', t: 'Công nợ', r: T.cn.ban || '', cot: 4, ds: T.cn.ds.map(x => ({ s: x.s, t: x.t, d: x.at ? gio(x.at) : x.d })) });
  return D;
}
function veDong(D) {
  const o = $('tl');
  D.forEach(x => {
    let s = o.querySelector('[data-d=' + x.k + ']');
    if (!s) { s = the('section'); s.dataset.d = x.k; const h = the('div', 'dt'); h.append(the('h2', '', x.t), the('span')); s.append(h, the('div', 'moc')); o.append(s); }
    s.querySelector('.dt span').textContent = x.r; veMoc(s.querySelector('.moc'), x.ds, x.cot);
  });
  [...o.children].forEach(s => { s.hidden = !D.some(x => x.k === s.dataset.d); });
}
const veNut = (o, L) => { const k = JSON.stringify(L); if (o._k === k) return; o._k = k; o.replaceChildren(...L.map(([v, n]) => { const b = the('button', 'chinh', n); b.dataset.v = v; return b; })); };
async function ve() {
  const g = await chrome.storage.local.get(['g:running', 'g:dryRun', 'g:unSeen', 'g:nextScanAt', 'g:counts', 'g:logs', 'g:mayNhip', 'g:mayViec', 'g:phanca', 'g:phancaErr', 'g:usePC', 'g:kho', 'g:moc', 'g:interval', 'g:workOn', 'g:workFrom', 'g:workTo', 'g:cv_cfg', 'g:cv_report_cong', 'g:cv_report_tien', 'g:cv_report_maycu', 'dn', 'dnh', 'may']), { tt = {}, kham, az } = await chrome.storage.session.get(['tt', 'kham', 'az']);
  const pb = chrome.runtime.getManifest().version, chay = !!g['g:running'], nm = g['g:mayNhip'] || {}, nay = new Date().toLocaleDateString('vi-VN'), un = g['g:unSeen'] || {}, may = g.may || {}, tenChu = (tt.chu && tt.chu.ten) || 'Máy khác', chua = tt.quyen === false || tt.san === false;
  const viec = nm.t || g['g:mayViec'], cho = tt.lam && !g.dn && !kham;   // trang MWG đang mở, chưa khám xong
  // Có chạy mà không quét được thì phải nói ra, không ghi "Đang gán đơn"
  const cuoi = String((g['g:logs'] || []).find(x => /\|(gan|un)\]/.test(x)) || ''), hong = !cho && tt.lam && chay && !g.dn && ((kham && !kham.ok) || (/Lỗi quét|Không kiểm tra được/.test(cuoi) && kham && cuoi.slice(1, 6) >= gio(kham.at)));
  const { N, ket: kb, chan } = cacNoi(g, tt.lam ? kham : { ok: 1 }, nm, hong), ket = tt.lam && !chua && chan, du = N.filter(x => !x.cv && x.s !== 'g').length;
  $('dn').hidden = chua || !(tt.lam || tt.sap); if (!$('dn').hidden) { veMoc($('buoc'), N.map(b => ({ s: b.s, t: b.t, d: b.d })), 4); $('dns').textContent = N.some(x => x.cv) ? 'Còn thiếu ' + N.filter(x => x.cv).length + ' nơi' : du === 4 ? 'Đủ 4 nơi' : 'Đang xem'; $('dns').className = N.some(x => x.cv) ? 'thieu' : du === 4 ? 'du' : ''; }
  $('ket').hidden = $('dn').hidden || !kb; if (kb) { $('kett').textContent = kb.l; $('ketd').textContent = kb.m; veNut($('ketn'), [[kb.v, kb.n]]); }
  $('tl').hidden = chua; if (!chua) veDong(cacDong(g, tt, nay, chay));
  $('td').textContent = chua ? 'Chưa cài xong' : tt.lam ? (az && az.bd ? 'Chờ đăng nhập đủ 4 nơi' : ket ? (ket.s === 'k' ? 'Chưa gán được đơn' : 'Đang chuẩn bị') : hong ? 'Chưa quét được đơn' : chay ? (g['g:dryRun'] ? 'Đang chạy thử' : 'Đang gán đơn') : 'Đã dừng') : tt.chu ? tenChu + ' đang chạy' : may.mo === 0 ? 'Máy này đang tắt' : 'Đang khởi động';
  $('tp').textContent = chua ? 'Làm nốt bước dưới đây' : tt.lam ? (az && az.bd ? 'Đủ là tự bắt đầu' : ket ? (ket.s === 'k' ? 'Kẹt ở ' : 'Đang mở ') + ket.t : hong ? 'Đang tự thử lại' : hoa(viec) || (chay ? 'Đang trực' : 'Vẫn nhận lệnh từ app')) : tt.chu ? (tt.sap ? 'Đã mở sẵn, tới lượt là làm ngay' : 'Tới ca hoặc máy kia tắt thì thay') : '';
  $('ch').className = 'cham ' + (hong || (ket && ket.s === 'k') ? 'd' : chua || tt.loi || ket ? 'v' : tt.lam && chay ? 'x' : '');
  $('quyen').hidden = tt.quyen !== false; $('cho').hidden = tt.san !== false; $('loi').hidden = !tt.loi; $('loit').textContent = tt.loi || '';
  $('tm').hidden = chua || g.dn || tt.nap !== 0;
  $('so').hidden = $('nut').hidden = chua;
  const c = g['g:counts'] || {}; $('s1').textContent = c.date === nay ? Object.values(c.by || {}).reduce((a, b) => a + b, 0) : 0;
  $('s2').textContent = un.date === nay ? un.n || 0 : '--'; $('s2').className = un.date === nay && un.n ? 'co' : ''; $('s3').textContent = chay && !ket && g['g:nextScanAt'] ? gio(g['g:nextScanAt']) : '--:--';
  $('bd').hidden = chay; $('dg').hidden = !chay;
  const L = nhatKy(g['g:logs'] || []); $('nk').hidden = chua || !L.length;
  $('log').replaceChildren(...L.map(x => { const li = the('li', x.d ? 'd' : ''), s = the('span', '', x.c); s.title = x.c; li.append(the('time', '', x.g), s); return li; }));
  const ds = tt.may || [], toi = ds.find(m => m.id === may.id) || {}; $('ms').hidden = chua || ds.length < 2;   // chỉ có 1 máy thì khỏi liệt kê
  $('msd').replaceChildren(...ds.map(m => { const d = the('div', 'may'); const t = the('div'); t.append(the('b', '', m.ten + (m.id === may.id ? ' (máy này)' : '')), the('span', '', (m.nguoi ? m.nguoi + (m.ca ? ' ' + m.ca : '') + '. ' : '') + (!m.song ? 'Tắt, ' + xa(m.cach) : m.dn ? 'Cần đăng nhập' : m.lam ? 'Đang chạy' : m.mo ? 'Đang chờ' : 'Không cho chạy'))); d.append(the('i', 'cham ' + (m.song && m.dn ? 'd' : m.lam ? 'x' : '')), t, the('em', m.chinh ? 'c1' : '', m.chinh ? 'Chính' : 'Phụ')); return d; }));
  if (document.activeElement !== $('ten')) $('ten').value = may.ten || ''; $('mo').checked = may.mo !== 0;
  $('mc').textContent = toi.chinh ? 'Đang là máy chính' : 'Đặt làm máy chính'; $('mc').parentNode.disabled = !!toi.chinh;
  $('pb').textContent = 'Phiên bản ' + pb; $('bm').hidden = !tt.voMoi; $('bmt').textContent = 'Có bản mới ' + (tt.voMoi || '');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v;
  if (v === 'cd' || v === 've') { $('tr').hidden = v === 'cd'; $('cd').hidden = v !== 'cd'; return; }
  b.disabled = true;
  if (v === 'az') await gui({ t: 'az' });
  else if (v === 'dp') await chrome.tabs.create({ url: DP });
  else if (v === 'ct') await chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
  else if (v === 'cn') await chrome.tabs.create({ url: chrome.runtime.getURL('capnhat.html') });
  else if (v === 'tm') await gui({ t: 'tm' });
  else if (v === 'mh') await gui({ t: 'dat', may: { moiHet: 1 } });
  else if (v === 'chinh') await gui({ t: 'chinh' });
  else await gui({ t: 'lenh', x: v });
  b.disabled = false; ve();
});
$('ten').onchange = () => gui({ t: 'dat', may: { ten: $('ten').value.trim() } });
$('mo').onchange = () => gui({ t: 'dat', may: { mo: $('mo').checked ? 1 : 0 } });
chrome.storage.onChanged.addListener(ve); ve(); gui({ t: 'nhip' });
