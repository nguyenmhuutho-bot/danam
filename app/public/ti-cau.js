// Cầu nối giữa script chạy trong trang MWG và tiện ích (kho cài đặt + gọi mạng).
(() => {
  const goc = chrome.runtime.getURL('').slice(0, -1), tren = self === top;
  const khung = !tren && (location.ancestorOrigins || []).length === 1 && location.ancestorOrigins[0] === goc;
  if (!tren && !khung) return;
  if (document.documentElement) document.documentElement.setAttribute('data-k58', '1');   // báo script Tampermonkey nhường
  // Bắt tay trước khi script của trang kịp chạy, kênh có tên ngẫu nhiên
  let kenh = '';
  const bao = (t, d) => document.dispatchEvent(new CustomEvent(kenh + 'a', { detail: JSON.stringify({ t, d }) }));
  const xin = e => {
    if (kenh) return; kenh = String(e.detail); document.removeEventListener('k58:xin', xin);
    document.addEventListener(kenh + 'b', nhan); bao('co'); mo();
  };
  document.addEventListener('k58:xin', xin);
  document.dispatchEvent(new CustomEvent('k58:co'));

  const hoi = m => chrome.runtime.sendMessage(m).catch(() => null);
  function nhan(e) {
    const m = JSON.parse(e.detail);
    if (m.t === 'dat') chrome.storage.local.set({ ['g:' + m.k]: m.v });
    else if (m.t === 'xhr') hoi({ t: 'xhr', o: m.o }).then(r => bao('xhr', { i: m.i, r: r || { loi: 1 } }));
    else if (m.t === 'mo') hoi({ t: 'mo', url: m.url });
    else if (m.t === 'goi') hoi({ t: 'goi' });
    else if (m.t === 'kham') hoi({ t: 'kham', ok: !!m.ok, d: m.d, do: khung && window.name === 'k58-do' });
  }
  async function mo() {
    const vai = khung ? window.name.replace('k58-', '') : '';
    const r = await hoi({ t: 'trang', vai, host: location.host });
    if (!r || !r.san) return;   // chưa lấy được cài đặt từ app: chưa chạy gì
    const all = await chrome.storage.local.get(null), st = {};
    for (const k in all) if (k.startsWith('g:')) st[k.slice(2)] = all[k];
    chrome.storage.onChanged.addListener((c, vung) => {
      if (vung !== 'local') return;
      for (const k in c) if (k.startsWith('g:')) bao('doi', { k: k.slice(2), v: c[k].newValue });
    });
    bao('chay', { st, vai: vai || r.vai || 'xem', khung, ten: r.ten });
  }
})();
