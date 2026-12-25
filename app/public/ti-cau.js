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
  // MWG có 4 nơi đăng nhập riêng: l Điều phối · o Phân ca · c Công, Máy cũ · k Kiểm quỹ (accounting, đăng nhập theo từng tab). Trang đăng nhập thì xem nó sẽ đưa về đâu
  const noi = u => (/logistic\.thegioididong/.test(u) ? 'l' : /office\.thegioididong/.test(u) ? 'o' : /newinsite\.thegioididong/.test(u) ? 'c' : /accounting\.dienmayxanh/.test(u) ? 'k' : '');
  const auth = /^authkey\./.test(location.host);
  let dh = ''; if (auth) { let u = location.search; for (let i = 0; i < 3; i++) try { u = decodeURIComponent(u); } catch (e) { break; } dh = noi((u.match(/redirect_uri=https?:\/\/([^/&]+)/) || [])[1] || u) || (/dmx\.vn$/.test(location.host) ? 'c' : ''); } else dh = noi(location.host);
  // Đứng yên ở trang đăng nhập 4 giây = chưa đăng nhập; ở lại được trang làm việc 5 giây = đã đăng nhập (đang tự chuyển trang thì chưa tính)
  if (tren && dh) setTimeout(() => { if (auth) hoi({ t: 'dnh', h: dh, s: 0 }); else if (!/login|dang-nhap|signin|authen/i.test(location.pathname)) hoi({ t: 'dnh', h: dh, s: 1 }); }, auth ? (/prompt=login/.test(location.search) ? 0 : 4000) : 5000);
  async function mo() {
    const vai = khung ? window.name.replace('k58-', '') : '';
    const r = await hoi({ t: 'trang', vai, host: location.host, dh });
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
