// Cập nhật phần vỏ: tải tệp mới từ app, chép đè vào thư mục 58250-AI trên máy (người dùng chọn 1 lần), rồi khởi động lại tiện ích.
const $ = i => document.getElementById(i), PB = chrome.runtime.getManifest().version;
const kho = lam => new Promise((ok, no) => { const r = indexedDB.open('k58', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = lam(r.result.transaction('k', 'readwrite').objectStore('k')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; });
const layThuMuc = () => kho(s => s.get('tm')), nhoThuMuc = h => kho(s => s.put(h, 'tm'));
let moi = null, tm = null;
const noi = (t, m) => { $('td').textContent = t; $('mt').textContent = m || ''; };
const loi = m => { $('loi').textContent = m; $('loi').hidden = !m; };
async function dungThuMuc(h) {
  const doc = async d => { try { return JSON.parse(await (await (await d.getFileHandle('manifest.json')).getFile()).text()).name === '58250 - AI'; } catch (e) { return false; } };
  if (await doc(h)) return h;
  try { const c = await h.getDirectoryHandle('58250-AI'); if (await doc(c)) return c; } catch (e) {}
  return null;
}
async function chep(h) {
  // manifest.json ghi sau cùng: đứt giữa chừng thì số bản vẫn cũ, bấm lại là chép tiếp
  const ds = Object.keys(moi.tep).filter(f => f !== 'cauhinh.json').sort((a, b) => (a === 'manifest.json') - (b === 'manifest.json'));
  for (const f of ds) { const w = await (await h.getFileHandle(f, { create: true })).createWritable(); await w.write(Uint8Array.from(atob(moi.tep[f]), c => c.charCodeAt(0))); await w.close(); }
}
/** Thư mục được chọn có đúng là thư mục Chrome đang nạp không: ghi 1 tệp dấu rồi đọc lại qua địa chỉ của tiện ích */
async function dungCho(h) {
  const d = crypto.randomUUID(), w = await (await h.getFileHandle('dau.txt', { create: true })).createWritable(); await w.write(d); await w.close();
  let ok = false; try { ok = (await (await fetch(chrome.runtime.getURL('dau.txt') + '?' + d, { cache: 'no-store' })).text()) === d; } catch (e) {}
  await h.removeEntry('dau.txt').catch(() => 0); return ok;
}
async function lam() {
  loi(''); $('lam').disabled = $('doi').disabled = true;
  try {
    let h = tm;
    if (h && await h.requestPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('Chrome chưa được phép ghi vào thư mục. Bấm lại rồi chọn Cho phép.');
    if (!h) {
      const c = await showDirectoryPicker({ id: 'k58', mode: 'readwrite' });
      h = await dungThuMuc(c); if (!h) throw new Error('Thư mục này không phải 58250-AI. Chọn đúng thư mục đã giải nén lúc cài.');
      if (!(await dungCho(h))) throw new Error('Đây là một bản chép khác, không phải thư mục Chrome đang dùng. Xem đường dẫn ở trang chi tiết của tiện ích.');
      await nhoThuMuc(h); tm = h;
    }
    noi('Đang cập nhật…', 'Tiện ích tự khởi động lại, trang này sẽ đóng.');
    await chep(h); await chrome.storage.local.set({ vuaLen: moi.ver });
    setTimeout(() => chrome.runtime.reload(), 400);
  } catch (e) {
    if (e.name === 'NotFoundError') { tm = null; await nhoThuMuc(null); loi('Không còn thấy thư mục cũ. Bấm để chọn lại.'); } else if (e.name !== 'AbortError') loi(e.message);
    ve();
  }
}
function ve() {
  const nut = $('lam'); nut.disabled = $('doi').disabled = false; nut.hidden = false; $('doi').hidden = !tm;
  noi('Có bản ' + moi.ver, tm ? 'Máy này đang dùng bản ' + PB + '.' : 'Chọn thư mục 58250-AI đã giải nén lúc cài. Chỉ làm 1 lần, sau này bấm Cập nhật là xong.');
  nut.textContent = tm ? 'Cập nhật' : 'Chọn thư mục 58250-AI';
}
$('lam').onclick = lam; $('doi').onclick = () => { tm = null; lam(); };
(async () => {
  try {
    const c = await (await fetch('cauhinh.json')).json(), r = await fetch(c.goc + '/api/cvql/s/' + c.ma + '/tienich.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('App báo lỗi ' + r.status + '. Mở lại trang này sau.'); moi = await r.json(); tm = (await layThuMuc()) || null;
    if (moi.ver === PB) return noi('Đang là bản mới nhất', 'Phiên bản ' + PB + '.');
    ve(); if (tm && await tm.queryPermission({ mode: 'readwrite' }) === 'granted') lam();
  } catch (e) { noi('Chưa xem được bản mới'); loi(e.message); }
})();
