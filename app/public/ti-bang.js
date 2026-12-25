const $ = i => document.getElementById(i), DP = 'https://logistic.thegioididong.com/Delivery/CoordinateDeliveryList';
const gio = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }), xa = ms => ms < 60000 ? 'vừa xong' : ms < 36e5 ? Math.floor(ms / 60000) + ' phút trước' : ms < 864e5 ? Math.floor(ms / 36e5) + ' giờ trước' : Math.floor(ms / 864e5) + ' ngày trước';
const gui = m => chrome.runtime.sendMessage(m).catch(() => 0);
async function ve() {
  const g = await chrome.storage.local.get(['g:running', 'g:dryRun', 'g:unSeen', 'g:nextScanAt', 'g:counts', 'g:logs', 'g:mayNhip', 'g:mayViec', 'dn', 'may']), { tt = {} } = await chrome.storage.session.get('tt');
  const chay = !!g['g:running'], nm = g['g:mayNhip'] || {}, nay = new Date().toLocaleDateString('vi-VN'), un = g['g:unSeen'] || {}, may = g.may || {}, tenChu = (tt.chu && tt.chu.ten) || 'Máy khác', chua = tt.quyen === false || tt.san === false;
  $('td').textContent = chua ? 'Chưa cài xong' : g.dn ? 'Đang chờ đăng nhập' : tt.lam ? (chay ? (g['g:dryRun'] ? 'Đang chạy thử' : 'Đang chạy ngầm') : 'Đã dừng gán đơn') : tt.chu ? tenChu + ' đang chạy' : may.mo === 0 ? 'Máy này đang tắt' : 'Đang khởi động…';
  $('tp').textContent = chua ? '' : tt.lam ? (nm.t || g['g:mayViec'] || (chay ? 'Đang trực' : 'Vẫn nhận lệnh từ app')) : tt.chu ? 'Máy này chờ, máy kia tắt thì chạy thay' : '';
  $('dn').hidden = !g.dn; $('quyen').hidden = tt.quyen !== false; $('cho').hidden = tt.san !== false; $('loi').hidden = !tt.loi; $('loit').textContent = tt.loi || '';
  ['so', 'nut', 'nk'].forEach(i => { $(i).hidden = chua; });
  const c = g['g:counts'] || {}; $('s1').textContent = c.date === nay ? Object.values(c.by || {}).reduce((a, b) => a + b, 0) : 0;
  $('s2').textContent = un.date === nay ? un.n || 0 : '--'; $('s3').textContent = chay && g['g:nextScanAt'] ? gio(g['g:nextScanAt']) : '--:--';
  $('bd').hidden = chay; $('dg').hidden = !chay;
  const L = (g['g:logs'] || []).slice(0, 4); $('nk').hidden = chua || !L.length;
  $('log').replaceChildren(...L.map(x => { const li = document.createElement('li'); li.textContent = String(x).replace(/^\[([\d:]+)\|\w*\]\s*/, '$1  ').replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, ''); return li; }));
  $('ms').hidden = !(tt.may || []).length;
  $('ms').replaceChildren(...(tt.may || []).map(m => { const d = document.createElement('div'); d.className = 'm'; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = m.ten + (m.id === may.id ? ' (máy này)' : ''); s.textContent = (m.chinh ? 'Máy chính · ' : '') + (!m.song ? 'Tắt, báo ' + xa(m.cach) : m.dn ? 'Cần đăng nhập' : m.lam ? 'Đang chạy' : m.mo ? 'Đang chờ' : 'Không cho chạy'); d.append(b, s); return d; }));
  if (document.activeElement !== $('ten')) $('ten').value = may.ten || ''; $('mo').checked = may.mo !== 0; $('kieu').value = may.kieu || 'khung';
  $('pb').textContent = 'Phiên bản ' + chrome.runtime.getManifest().version + (tt.voMoi ? '. Có bản ' + tt.voMoi + ', tải lại trong app › Menu › Cài đặt › CVQL' : '');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; b.disabled = true;
  if (v === 'dp' || v === 'dn') await chrome.tabs.create({ url: DP });
  else if (v === 'ct') await chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
  else if (v === 'mh') await gui({ t: 'dat', may: { moiHet: 1 } });
  else if (v === 'chinh') await gui({ t: 'chinh' });
  else await gui({ t: 'lenh', x: v });
  b.disabled = false; ve();
});
$('ten').onchange = () => gui({ t: 'dat', may: { ten: $('ten').value.trim() } });
$('mo').onchange = () => gui({ t: 'dat', may: { mo: $('mo').checked ? 1 : 0 } });
$('kieu').onchange = () => gui({ t: 'dat', may: { kieu: $('kieu').value } });
chrome.storage.onChanged.addListener(ve); ve(); gui({ t: 'nhip' });
