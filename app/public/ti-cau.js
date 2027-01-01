// Cầu nối giữa script chạy trong trang MWG và tiện ích (kho cài đặt + gọi mạng).
(() => {
  if (self !== top) return;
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
    else if (m.t === 'lam') hoi({ t: 'lam', ds: m.ds });
    else if (m.t === 'kham') hoi({ t: 'kham', ok: !!m.ok, d: m.d });
  }
  // MWG có 4 nơi đăng nhập riêng: l Điều phối · o Phân ca · c Công, Máy cũ · k Kiểm quỹ (accounting, đăng nhập theo từng tab). Trang đăng nhập thì xem nó sẽ đưa về đâu
  const noi = u => (/logistic\.thegioididong/.test(u) ? 'l' : /office\.thegioididong/.test(u) ? 'o' : /newinsite\.thegioididong/.test(u) ? 'c' : /accounting\.dienmayxanh/.test(u) ? 'k' : '');
  const auth = /^authkey\./.test(location.host);
  let dh = ''; if (auth) { let u = location.search; for (let i = 0; i < 3; i++) try { u = decodeURIComponent(u); } catch (e) { break; } dh = noi((u.match(/redirect_uri=https?:\/\/([^/&]+)/) || [])[1] || u) || (/dmx\.vn$/.test(location.host) ? 'c' : ''); } else dh = noi(location.host);
  // Đứng yên ở trang đăng nhập 4 giây = chưa đăng nhập; ở lại được trang làm việc 5 giây = đã đăng nhập (đang tự chuyển trang thì chưa tính)
  const t0 = Date.now(), doi = auth ? (/prompt=login/.test(location.search) ? 0 : 4000) : 5000, dnay = () => (auth ? { h: dh, s: 0 } : dh && !/login|dang-nhap|signin|authen/i.test(location.pathname) ? { h: dh, s: 1 } : null);
  if (dh || auth) setTimeout(() => { const x = dnay(); if (x) hoi({ t: 'dnh', ...x }); }, doi);
  // Tiện ích chưa nhận được tin trên thì hỏi lại
  chrome.runtime.onMessage.addListener((m, s, tra) => { if (m && m.t === 'dnh?') tra(Date.now() - t0 >= doi ? dnay() : { cho: 1 }); });
  async function mo() {
    const r = await hoi({ t: 'trang', host: location.host });
    if (!r || !r.san) return;   // chưa lấy được cài đặt từ app: chưa chạy gì
    const all = await chrome.storage.local.get(null), st = {};
    for (const k in all) if (k.startsWith('g:')) st[k.slice(2)] = all[k];
    chrome.storage.onChanged.addListener((c, vung) => {
      if (vung !== 'local') return;
      for (const k in c) if (k.startsWith('g:')) bao('doi', { k: k.slice(2), v: c[k].newValue });
    });
    bao('chay', { st, vai: r.vai || 'xem', ten: r.ten, id: r.id });
  }
})();
