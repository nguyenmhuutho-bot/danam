const $ = i => document.getElementById(i), DP = 'https://logistic.thegioididong.com/Delivery/CoordinateDeliveryList';
const gio = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), xa = ms => ms < 60000 ? 'vừa xong' : ms < 36e5 ? Math.floor(ms / 60000) + ' phút trước' : ms < 864e5 ? Math.floor(ms / 36e5) + ' giờ trước' : Math.floor(ms / 864e5) + ' ngày trước';
const gui = m => chrome.runtime.sendMessage(m).catch(() => 0), hoa = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const the = (t, c, chu) => { const e = document.createElement(t); if (c) e.className = c; if (chu !== undefined) e.textContent = chu; return e; };
/** Nhật ký: bỏ biểu tượng, gộp dòng trùng, dòng lỗi tô đỏ */
function nhatKy(L) {
  const ra = [], co = new Set();
  for (const x of L) {
    const m = String(x).match(/^\[([\d:]+)\|\w*\]\s*([\s\S]*)/) || ['', '', String(x)], d = /[❌⚠]/u.test(m[2]), c = m[2].replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').trim();
    if (!c || co.has(c)) continue; co.add(c); ra.push({ g: m[1], c, d }); if (ra.length === 3) break;
  }
  return ra;
}
async function ve() {
  const g = await chrome.storage.local.get(['g:running', 'g:dryRun', 'g:unSeen', 'g:nextScanAt', 'g:counts', 'g:logs', 'g:mayNhip', 'g:mayViec', 'dn', 'may', 'hong']), { tt = {}, kham } = await chrome.storage.session.get(['tt', 'kham']);
  const pb = chrome.runtime.getManifest().version, chay = !!g['g:running'], nm = g['g:mayNhip'] || {}, nay = new Date().toLocaleDateString('vi-VN'), un = g['g:unSeen'] || {}, may = g.may || {}, tenChu = (tt.chu && tt.chu.ten) || 'Máy khác', chua = tt.quyen === false || tt.san === false;
  const viec = nm.t || g['g:mayViec'], cho = tt.lam && !g.dn && !kham;   // trang MWG đang mở, chưa khám xong
  $('td').textContent = chua ? 'Chưa cài xong' : g.dn ? 'Chờ đăng nhập' : tt.lam ? (cho ? 'Đang mở trang MWG' : chay ? (g['g:dryRun'] ? 'Đang chạy thử' : 'Đang gán đơn') : 'Đã dừng') : tt.chu ? tenChu + ' đang chạy' : may.mo === 0 ? 'Máy này đang tắt' : 'Đang khởi động';
  $('tp').textContent = chua ? 'Làm nốt bước dưới đây' : g.dn ? 'Đang ngưng' : tt.lam ? (cho ? 'Chờ khoảng 1 phút' : hoa(viec) || (chay ? 'Đang trực' : 'Vẫn nhận lệnh từ app')) : tt.chu ? 'Máy kia tắt thì máy này thay' : '';
  $('ch').className = 'cham ' + (g.dn ? 'd' : chua || tt.loi || cho ? 'v' : tt.lam && chay ? 'x' : '');
  $('dn').hidden = !g.dn; $('quyen').hidden = tt.quyen !== false; $('cho').hidden = tt.san !== false; $('loi').hidden = !tt.loi; $('loit').textContent = tt.loi || '';
  $('tm').hidden = chua || g.dn || tt.nap !== 0;
  $('so').hidden = $('nut').hidden = chua;
  const c = g['g:counts'] || {}; $('s1').textContent = c.date === nay ? Object.values(c.by || {}).reduce((a, b) => a + b, 0) : 0;
  $('s2').textContent = un.date === nay ? un.n || 0 : '--'; $('s2').className = un.date === nay && un.n ? 'co' : ''; $('s3').textContent = chay && g['g:nextScanAt'] ? gio(g['g:nextScanAt']) : '--:--';
  $('bd').hidden = chay; $('dg').hidden = !chay;
  const L = nhatKy(g['g:logs'] || []); $('nk').hidden = chua || !L.length;
  $('log').replaceChildren(...L.map(x => { const li = the('li', x.d ? 'd' : ''), s = the('span', '', x.c); s.title = x.c; li.append(the('time', '', x.g), s); return li; }));
  const ds = tt.may || [], toi = ds.find(m => m.id === may.id) || {}; $('ms').hidden = chua || ds.length < 2;   // chỉ có 1 máy thì khỏi liệt kê
  $('msd').replaceChildren(...ds.map(m => { const d = the('div', 'may'); d.append(the('i', 'cham ' + (m.song && m.dn ? 'd' : m.lam ? 'x' : '')), the('b', '', m.ten + (m.id === may.id ? ' (máy này)' : '')), the('span', '', !m.song ? 'Tắt, ' + xa(m.cach) : m.dn ? 'Cần đăng nhập' : m.lam ? 'Đang chạy' : m.mo ? 'Đang chờ' : 'Không cho chạy')); return d; }));
  if (document.activeElement !== $('ten')) $('ten').value = may.ten || ''; $('mo').checked = may.mo !== 0;
  const k = may.kieu || 'khung'; document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  $('kt').textContent = k === 'tab' ? 'Máy làm ở 1 tab ghim, đừng đóng tab đó.' : g.hong === pb ? 'Trang MWG không chịu chạy ẩn hẳn, nên máy làm ở 1 cửa sổ thu nhỏ. Đừng đóng cửa sổ đó.' : 'Không mở tab hay cửa sổ nào.';
  $('mc').textContent = toi.chinh ? 'Đang là máy chính' : 'Đặt làm máy chính'; $('mc').parentNode.disabled = !!toi.chinh;
  $('pb').textContent = 'Phiên bản ' + pb; $('bm').hidden = !tt.voMoi; $('bmt').textContent = 'Có bản mới ' + (tt.voMoi || '');
}
document.addEventListener('click', async e => {
  const k = e.target.closest('[data-k]'); if (k) { await gui({ t: 'dat', may: { kieu: k.dataset.k } }); return ve(); }
  const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v;
  if (v === 'cd' || v === 've') { $('tr').hidden = v === 'cd'; $('cd').hidden = v !== 'cd'; return; }
  b.disabled = true;
  if (v === 'dp' || v === 'dn') await chrome.tabs.create({ url: DP });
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
