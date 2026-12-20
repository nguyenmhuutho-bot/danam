/* Tin nhắn khách (app 4.3.0): Fanpage Facebook + Zalo OA chung 1 hộp thư. Máy chủ: src/chat.js.
   Ô trên trang chủ (người trực hôm nay, Trưởng ca, ADMIN) → hộp thư (Chờ trả lời · Tất cả · Của tôi · Xong) → khung chat.
   ADMIN / Trưởng ca: nút Cài đặt trong hộp thư (kết nối Fanpage, Zalo OA, người trực, giờ, nhắc, mẫu trả lời). */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = k => A().ic(k);
  const toast = (m, t) => window.toast && window.toast(m, t);
  const short = n => String(n || '').replace(/\s*\(.*\)$/, '');
  const SRC = { fb: 'Facebook', zl: 'Zalo' };
  const hm = ms => new Date(ms).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });
  const day = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  const when = ms => !ms ? '' : day(ms) === day(Date.now()) ? hm(ms) : day(ms).slice(8) + '/' + day(ms).slice(5, 7);
  const dur = m => m < 60 ? m + ' phút' : m < 1440 ? Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + (m % 60) + "'" : '') : Math.floor(m / 1440) + ' ngày';
  const C = { b: null, conv: null };

  const CSS = '<style data-keep id="chcss">' +
    '.chH{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--a-card);border-radius:20px;padding:12px 14px;margin-bottom:14px;color:var(--a-ink);box-shadow:var(--a-sh)}' +
    '.chH .ico{flex:0 0 40px;height:40px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:var(--a-bsoft)}.chH .ico .ic{width:22px;height:22px}' +
    '.chH .tx{flex:1;min-width:0}.chH b{display:block;font-size:15.5px}.chH small{display:block;font-size:12.5px;color:var(--a-mut);margin-top:2px}' +
    '.chH em{font-style:normal;min-width:30px;height:30px;padding:0 8px;border-radius:15px;background:var(--a-red);color:#fff;font:800 16px/30px "Big Shoulders","Be Vietnam Pro",sans-serif;text-align:center}' +
    '.chH.hot{box-shadow:inset 0 0 0 1.5px var(--a-red),0 8px 20px -14px rgba(225,29,72,.6)}.chH.hot small{color:var(--a-red);font-weight:700}' +
    '.chTop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 10px;font-size:13.5px;color:var(--a-mut)}.chTop b{color:var(--a-ink)}' +
    '.chSeg{display:flex;gap:4px;padding:4px;border-radius:16px;background:var(--a-card);box-shadow:var(--a-sh);margin-bottom:10px}.chSeg button{flex:1;min-height:38px;border-radius:12px;font-weight:800;font-size:13px;color:var(--a-mut)}' +
    '.chSeg button.on{background:var(--a-navy);color:#fff}html[data-theme=dark] .chSeg button.on{color:#111}' +
    '.chL{background:var(--a-card);border-radius:20px;box-shadow:var(--a-sh);overflow:hidden}' +
    '.chR{display:flex;align-items:center;gap:12px;width:100%;padding:11px 14px;text-align:left;color:var(--a-ink)}.chR+.chR{border-top:1px solid var(--a-line)}' +
    '.chAv{position:relative;flex:0 0 44px;height:44px;border-radius:50%;background:var(--a-bsoft);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;overflow:visible}' +
    '.chAv img{width:44px;height:44px;border-radius:50%;object-fit:cover}.chAv i{position:absolute;right:-3px;bottom:-3px;font-style:normal;font:800 9px/16px "Be Vietnam Pro",sans-serif;padding:0 4px;border-radius:8px;color:#fff;box-shadow:0 0 0 2px var(--a-card)}' +
    '.chAv i.fb{background:#1877F2}.chAv i.zl{background:#0068FF}' +
    '.chR .tx{flex:1;min-width:0}.chR .tx b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chR .tx small{display:block;font-size:13px;color:var(--a-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}' +
    '.chR.un .tx b,.chR.un .tx small{color:var(--a-ink);font-weight:800}.chR .rt{display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:12px;color:var(--a-mut);font-weight:700}' +
    '.chR .wt{font-size:11.5px;font-weight:800;padding:2px 7px;border-radius:8px;background:var(--a-rsoft);color:var(--a-red)}.chR .dn{font-size:11.5px;font-weight:800;padding:2px 7px;border-radius:8px;background:var(--a-gsoft);color:var(--a-green)}' +
    '.chBar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px}.chBar .a3-chip{display:inline-flex;align-items:center;gap:5px;min-height:34px;font-size:12.5px;text-decoration:none;color:var(--a-ink)}.chBar .a3-chip .ic{width:16px;height:16px}.chTop .a3-chip{display:inline-flex;align-items:center;gap:5px}.chTop .a3-chip .ic{width:16px;height:16px}.chWin{font-size:12.5px;font-weight:700;color:var(--a-mut);flex:1 1 100%}.chWin.bad{color:var(--a-red)}' +
    '.chMs{display:flex;flex-direction:column;gap:6px;padding-bottom:8px}.chDv{align-self:center;font-size:11.5px;font-weight:800;color:var(--a-mut);margin:8px 0 2px}' +
    '.chB{max-width:80%;padding:9px 12px;border-radius:18px;font-size:15px;line-height:1.4;white-space:pre-wrap;word-break:break-word}' +
    '.chB.in{align-self:flex-start;background:var(--a-card);color:var(--a-ink);box-shadow:var(--a-sh);border-bottom-left-radius:6px}' +
    '.chB.out{align-self:flex-end;background:var(--a-navy);color:#fff;border-bottom-right-radius:6px}html[data-theme=dark] .chB.out{color:#111}' +
    '.chB img{display:block;max-width:100%;max-height:260px;border-radius:12px;margin:2px 0}.chB a{color:inherit;text-decoration:underline}' +
    '.chMt{font-size:11px;opacity:.7;margin-top:3px}.chB.in+.chB.out,.chB.out+.chB.in{margin-top:4px}' +
    '.chCp{position:sticky;bottom:0;background:var(--a-bg,var(--a-card));padding:8px 0 calc(8px + env(safe-area-inset-bottom));margin:0 -2px}' +
    '.chTp{display:flex;gap:6px;overflow-x:auto;padding:2px 2px 8px}.chTp::-webkit-scrollbar{display:none}.chTp button{flex:0 0 auto;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px;font-weight:700;padding:7px 11px;border-radius:12px;background:var(--a-card);box-shadow:var(--a-sh);color:var(--a-ink)}' +
    '.chRow{display:flex;align-items:flex-end;gap:8px}.chRow textarea{flex:1;min-height:44px;max-height:140px;resize:none;border-radius:18px;padding:11px 14px;font:500 15px/1.35 "Be Vietnam Pro",sans-serif;border:1px solid var(--a-line);background:var(--a-card);color:var(--a-ink)}' +
    '.chRow button{flex:0 0 44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--a-card);box-shadow:var(--a-sh);color:var(--a-ink)}.chRow .sd{background:var(--a-navy);color:#fff}html[data-theme=dark] .chRow .sd{color:#111}' +
    '.chRow button:disabled{opacity:.5}.chIp{display:flex;align-items:center;gap:8px;margin:0 2px 8px;font-size:13px;font-weight:700}.chIp img{width:48px;height:48px;object-fit:cover;border-radius:10px}' +
    '.chNt{background:var(--a-card);border-radius:16px;box-shadow:var(--a-sh);padding:10px 12px;margin-bottom:10px;font-size:13.5px}.chNt .a3-in,.chNt .a3-ta{margin-top:6px}' +
    '.chCf .lb{display:block;font-weight:800;font-size:13px;margin:10px 0 6px}.chCf .a3-in,.chCf .a3-ta,.chCf .a3-sel{margin-bottom:6px}.chCf .ok{color:var(--a-green);font-weight:800}.chCf .bad{color:var(--a-red);font-weight:800}' +
    '.chCf ol{margin:6px 0 10px;padding-left:20px;font-size:13.5px;line-height:1.5}.chCf ol li{margin-bottom:4px}.chCf code{font-size:12px;word-break:break-all;background:var(--a-bsoft);padding:1px 5px;border-radius:6px}' +
    '.chCp2{display:flex;gap:6px;align-items:center;margin-bottom:6px}.chCp2 input{flex:1;margin:0!important}.chCp2 button{flex:0 0 auto;min-height:40px!important;width:auto!important;padding:0 12px!important;font-size:13px!important}' +
    '.chSw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--a-line)}.chSw small{display:block;color:var(--a-mut);font-size:12.5px}.chSw input{width:46px;height:28px;accent-color:#0B1B3F}' +
    '</style>';
  function css() { if (!document.getElementById('chcss')) document.head.insertAdjacentHTML('beforeend', CSS); }

  /* ---------------- ô trang chủ ---------------- */
  async function badge() {
    if (!localStorage.getItem('tok') || !A()) return;
    try {
      const b = await J('/api/chat/badge'), ch = JSON.stringify(b) !== JSON.stringify(C.b);
      C.b = b; if (ch && A().state) A().state();
    } catch (e) {}
  }
  function home() {
    const b = C.b; if (!b || !b.on) return '';
    css();
    const w = b.wait || 0, old = w && b.old ? Math.round((Date.now() - b.old) / 60000) : 0;
    const sub = !b.conn ? (b.adm ? 'Chưa kết nối Fanpage / Zalo OA · bấm để cài đặt' : 'Chưa kết nối')
      : (w ? w + ' khách đang chờ' + (old ? ' · lâu nhất ' + dur(old) : '') : 'Không có khách chờ') + (b.duty ? ' · Trực: ' + short(b.duty) : '');
    return '<button type="button" class="chH' + (w ? ' hot' : '') + '" data-chat="open"><span class="ico">' + ic('msg') + '</span><span class="tx"><b>Tin nhắn khách</b><small>' + esc(sub) + '</small></span>' + (w ? '<em>' + w + '</em>' : '') + '</button>';
  }

  /* ---------------- hộp thư ---------------- */
  function avHtml(c) {
    const ini = esc((c.name || 'K').trim().split(/\s+/).pop().charAt(0).toUpperCase());
    return '<span class="chAv">' + (c.av ? '<img src="' + esc(c.av) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode(\'' + ini + '\'))">' : ini) + '<i class="' + c.src + '">' + (c.src === 'fb' ? 'FB' : 'Zalo') + '</i></span>';
  }
  function inbox() {
    css();
    const st = { f: 'wait', q: '', d: null, tq: 0 };
    const s = A().sheet({ title: 'Tin nhắn khách', html: '<div class="chTop" id="chTop"></div><div class="chSeg" id="chSeg">' +
      [['wait', 'Chờ trả lời'], ['all', 'Tất cả'], ['mine', 'Của tôi'], ['done', 'Đã xong']].map(x => '<button type="button" data-f="' + x[0] + '"' + (x[0] === st.f ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>' +
      '<input class="a3-in" id="chQ" type="search" placeholder="Tìm tên, số điện thoại, nội dung" style="margin-bottom:10px"><div id="chLs"><div class="sk" style="height:200px"></div></div>' });
    const $ = id => s.body.querySelector('#' + id);
    const draw = () => {
      const d = st.d;
      $('chTop').innerHTML = '<span>Hôm nay trực: <b>' + esc(short(d.duty) || 'chưa có') + '</b></span>' + (d.adm ? '<button type="button" class="a3-chip" data-c="cfg" style="min-height:34px">' + ic('gear') + 'Cài đặt</button>' : '');
      let h = '';
      if (!d.conn.fb && !d.conn.zl) h += '<div class="a3-empty">' + ic('msg') + (d.adm ? 'Chưa kết nối Fanpage hoặc Zalo OA. Bấm Cài đặt để kết nối.' : 'ADMIN chưa kết nối Fanpage / Zalo OA.') + '</div>';
      else if (!d.items.length) h += '<div class="a3-empty">' + ic('check') + (st.f === 'wait' ? 'Không có khách nào đang chờ.' : 'Chưa có cuộc trò chuyện nào.') + '</div>';
      else h += '<div class="chL">' + d.items.map(c => {
        const w = c.wait && c.st === 'open' ? Math.max(0, Math.round((d.now - c.wait) / 60000)) : 0;
        return '<button type="button" class="chR' + (c.unread ? ' un' : '') + '" data-id="' + esc(c.id) + '">' + avHtml(c) + '<span class="tx"><b>' + esc(c.name || 'Khách ' + SRC[c.src]) + '</b><small>' +
          esc((c.dir === 'out' ? 'Bạn: ' : '') + (c.text || '')) + '</small></span><span class="rt">' + esc(when(c.at)) +
          (c.wait && c.st === 'open' ? '<span class="wt">Chờ ' + dur(w) + '</span>' : c.st === 'done' ? '<span class="dn">Xong</span>' : '') + (c.who ? '<span>' + esc(short(c.who)) + '</span>' : '') + '</span></button>';
      }).join('') + '</div>';
      $('chLs').innerHTML = h;
    };
    const load = () => J('/api/chat?f=' + st.f + '&q=' + encodeURIComponent(st.q)).then(d => { st.d = d; draw(); }).catch(e => { $('chLs').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
    s.body.addEventListener('click', e => {
      const f = e.target.closest('[data-f]');
      if (f) { st.f = f.dataset.f; s.body.querySelectorAll('#chSeg button').forEach(b => b.classList.toggle('on', b === f)); return load(); }
      if (e.target.closest('[data-c=cfg]')) return cfgSheet(load);
      const r = e.target.closest('.chR'); if (r) conv(r.dataset.id, load);
    });
    $('chQ').addEventListener('input', e => { clearTimeout(st.tq); st.tq = setTimeout(() => { st.q = e.target.value.trim(); load(); }, 350); });
    load();
    const tm = setInterval(() => { if (!document.body.contains(s.body)) return clearInterval(tm); if (!document.hidden && !C.conv) load(); }, 10000);
    C.reloadInbox = load;
  }

  /* ---------------- khung chat ---------------- */
  function attHtml(a) {
    if (a.t === 'image' && a.url) return '<a href="' + esc(a.url) + '" target="_blank" rel="noopener"><img src="' + esc(a.url) + '" alt="Ảnh" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode(\'[Ảnh đã hết hạn xem]\'))"></a>';
    const lb = { image: 'Ảnh', sticker: 'Nhãn dán', video: 'Video', audio: 'Ghi âm', voice: 'Ghi âm', file: 'Tệp', location: 'Vị trí', link: 'Liên kết' }[a.t] || 'Tệp';
    return a.url ? (a.t === 'sticker' ? '<img src="' + esc(a.url) + '" alt="Nhãn dán" style="max-height:120px" referrerpolicy="no-referrer">' : '<a href="' + esc(a.url) + '" target="_blank" rel="noopener">[' + lb + '] Mở</a>') : '[' + lb + ']';
  }
  function conv(id, onBack) {
    css();
    const st = { c: null, msgs: [], last: 0, first: 0, more: false, img: '', busy: false, now: Date.now(), at: Date.now(), note: false, d: null };
    const s = A().sheet({ title: 'Tin nhắn', html: '<div class="chBar" id="chBar"></div><div id="chNtBox"></div><div class="chMs" id="chMs"><div class="sk" style="height:160px"></div></div>' +
      '<div class="chCp"><div class="chTp" id="chTp"></div><div class="chIp" id="chIp" hidden></div><div class="chRow"><button type="button" data-c="ph" aria-label="Gửi ảnh">' + ic('cam') + '</button>' +
      '<textarea id="chTx" rows="1" placeholder="Nhập tin trả lời…"></textarea><button type="button" class="sd" data-c="send" aria-label="Gửi">' + ic('send') + '</button></div></div>',
      onClose: () => { C.conv = null; clearInterval(tm); badge(); if (onBack) onBack(); } });
    C.conv = id; s.body.style.paddingBottom = '0';
    const $ = x => s.body.querySelector('#' + x);
    const nowS = () => st.now + (Date.now() - st.at);
    const bar = () => {
      const c = st.c; if (!c) return;
      s.title((c.name || 'Khách') + ' · ' + SRC[c.src]);
      const lim = c.src === 'fb' ? (st.fbTag ? 7 * 864e5 : 864e5) : 7 * 864e5, left = c.lastIn ? lim - (nowS() - c.lastIn) : -1;
      const win = !c.lastIn ? '' : left <= 0 ? 'Đã hết hạn trả lời (' + (c.src === 'fb' ? (st.fbTag ? '7 ngày' : '24 giờ') : '7 ngày') + ' từ tin cuối của khách). Hãy gọi điện nếu có số.' : 'Còn ' + dur(Math.floor(left / 60000)) + ' để trả lời';
      $('chBar').innerHTML = (c.who ? '<button type="button" class="a3-chip" data-c="free">' + ic('user') + esc(short(c.who)) + ' đang nhận · Bỏ</button>' : '<button type="button" class="a3-chip" data-c="take">' + ic('user') + 'Tôi nhận khách này</button>') +
        (c.st === 'done' ? '<button type="button" class="a3-chip" data-c="open">Mở lại</button>' : '<button type="button" class="a3-chip" data-c="done">' + ic('check') + 'Xong</button>') +
        '<button type="button" class="a3-chip" data-c="note">' + ic('clip') + (c.phone || c.note ? 'Ghi chú' : 'Thêm SĐT / ghi chú') + '</button>' +
        (c.phone ? '<a class="a3-chip" href="tel:' + esc(c.phone.replace(/\s/g, '')) + '">Gọi ' + esc(c.phone) + '</a>' : '') +
        (win ? '<span class="chWin' + (left < 2 * 3600e3 ? ' bad' : '') + '">' + esc(win) + '</span>' : '');
      $('chNtBox').innerHTML = st.note ? '<div class="chNt"><b>Số điện thoại &amp; ghi chú</b><input class="a3-in" id="chPh" inputmode="tel" placeholder="Số điện thoại khách" value="' + esc(c.phone) + '">' +
        '<textarea class="a3-ta" id="chNo" rows="2" placeholder="VD: hỏi máy lạnh 1HP, hẹn chiều ghé">' + esc(c.note) + '</textarea><button class="a3-btn sm" data-c="nsave" style="margin-top:6px">Lưu</button></div>'
        : c.note ? '<div class="chNt">' + esc(c.note) + '</div>' : '';
    };
    const bubble = m => '<div class="chB ' + m.dir + '">' + (m.att || []).map(attHtml).join('') + (m.text ? esc(m.text) : '') +
      '<div class="chMt">' + (m.dir === 'out' ? esc(short(m.by) || 'Cửa hàng') + ' · ' : '') + hm(m.at) + '</div></div>';
    const list = () => {
      let h = st.more ? '<button type="button" class="a3-chip" data-c="older" style="align-self:center">Xem tin cũ hơn</button>' : '', dd = '';
      st.msgs.forEach(m => { const d = day(m.at); if (d !== dd) { dd = d; h += '<div class="chDv">' + (d === day(Date.now()) ? 'Hôm nay' : d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4)) + '</div>'; } h += bubble(m); });
      $('chMs').innerHTML = h || '<div class="a3-empty">Chưa có tin.</div>';
    };
    const toBottom = () => requestAnimationFrame(() => { s.body.scrollTop = s.body.scrollHeight; });
    const nearBottom = () => s.body.scrollHeight - s.body.scrollTop - s.body.clientHeight < 120;
    const tpl = () => { $('chTp').innerHTML = (st.tpl || []).map((t, i) => '<button type="button" data-t="' + i + '">' + esc(t) + '</button>').join(''); };
    const take = r => { st.c = r.conv; st.now = r.now || st.now; st.at = Date.now(); };
    const load = async () => {
      const r = await J('/api/chat/m?seen=1&id=' + encodeURIComponent(id));
      take(r); st.msgs = r.msgs; st.more = r.more; st.last = r.msgs.length ? r.msgs[r.msgs.length - 1].id : 0; st.first = r.msgs.length ? r.msgs[0].id : 0;
      bar(); list(); toBottom();
    };
    const poll = async () => {
      if (!st.c) return;
      try {
        const r = await J('/api/chat/m?seen=1&id=' + encodeURIComponent(id) + '&after=' + st.last);
        take(r);
        if (r.msgs.length) { const nb = nearBottom(); st.msgs = st.msgs.concat(r.msgs); st.last = r.msgs[r.msgs.length - 1].id; list(); if (nb) toBottom(); }
        bar();
      } catch (e) {}
    };
    C.poll = poll;
    const act = async (a, extra) => { try { take(Object.assign(await J('/api/chat/act', Object.assign({ id, a }, extra || {})), { now: st.now })); bar(); } catch (e) { toast(e.message, 'err'); } };
    const send = async () => {
      if (st.busy) return;
      const ta = $('chTx'), text = ta.value.trim();
      if (!text && !st.img) return;
      st.busy = true; const b = s.body.querySelector('[data-c=send]'); b.disabled = true;
      try {
        await J('/api/chat/send', { id, text, img: st.img || undefined });
        ta.value = ''; ta.style.height = ''; st.img = ''; $('chIp').hidden = true; $('chIp').innerHTML = '';
        await poll(); toBottom();
      } catch (e) { toast(e.message, 'err'); }
      st.busy = false; b.disabled = false;
    };
    s.body.addEventListener('click', async e => {
      const t = e.target.closest('[data-t]'); if (t) { const ta = $('chTx'), v = st.tpl[+t.dataset.t] || ''; ta.value = ta.value.trim() ? ta.value.trim() + ' ' + v : v; ta.focus(); ta.dispatchEvent(new Event('input')); return; }
      const b = e.target.closest('[data-c]'); if (!b) return;
      const k = b.dataset.c;
      if (k === 'send') return send();
      if (k === 'take' || k === 'free' || k === 'done' || k === 'open') return act(k);
      if (k === 'note') { st.note = !st.note; return bar(); }
      if (k === 'nsave') { st.note = false; return act('note', { phone: $('chPh').value, note: $('chNo').value }); }
      if (k === 'xi') { st.img = ''; $('chIp').hidden = true; return; }
      if (k === 'ph') {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0]; if (!f) return;
          try { st.img = await window.compress(f, 1600, 0.82); $('chIp').innerHTML = '<img src="' + st.img + '" alt=""><span style="flex:1">Ảnh sẽ gửi kèm</span><button type="button" class="a3-chip" data-c="xi" style="min-height:32px">Bỏ</button>'; $('chIp').hidden = false; }
          catch (er) { toast(er.message, 'err'); }
        };
        return inp.click();
      }
      if (k === 'older') {
        try {
          const r = await J('/api/chat/m?id=' + encodeURIComponent(id) + '&before=' + st.first), h0 = s.body.scrollHeight;
          st.msgs = r.msgs.concat(st.msgs); st.more = r.more; if (r.msgs.length) st.first = r.msgs[0].id;
          list(); s.body.scrollTop += s.body.scrollHeight - h0;
        } catch (er) { toast(er.message, 'err'); }
      }
    });
    const ta = $('chTx');
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight) + 'px'; });
    J('/api/chat?f=all&q=').then(d => { st.tpl = d.tpl || []; st.fbTag = d.fbTag; tpl(); bar(); }).catch(() => {});
    load().catch(e => { $('chMs').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
    const tm = setInterval(() => { if (!document.hidden) poll(); }, 4000);
  }

  /* ---------------- cài đặt (ADMIN / Trưởng ca) ---------------- */
  function cfgSheet(onDone) {
    css();
    const s = A().sheet({ title: 'Cài đặt tin nhắn khách', html: '<div class="sk" style="height:220px"></div>', onClose: () => { badge(); if (onDone) onDone(); } });
    let D = null;
    const cp = (v, idk) => '<div class="chCp2"><input class="a3-in" readonly value="' + esc(v) + '" id="' + idk + '"><button class="a3-btn sec sm" data-cp="' + idk + '">Chép</button></div>';
    const sec = (has, id, ph) => '<input class="a3-in" id="' + id + '" type="password" autocomplete="off" placeholder="' + (has ? 'Đã lưu · nhập để đổi' : ph) + '">';
    const draw = () => {
      const f = D.fb, z = D.zl, c = D.cfg;
      const sub = f.sub ? (f.sub.app === 'ok' && f.sub.page === 'ok' ? '<span class="ok">Đang nhận tin</span>' : '<span class="bad">Đăng ký nhận tin lỗi: ' + esc(f.sub.app !== 'ok' ? f.sub.app : f.sub.page) + '</span>') : '';
      const zexp = z.exp ? Math.round((z.exp - Date.now()) / 3600e3) : 0;
      s.body.innerHTML = '<div class="chCf">' +
        // ----- Facebook
        '<div class="a3c"><b style="font-size:16px">Fanpage Facebook</b><div class="a3-mu" style="margin-top:4px">' +
        (f.page ? '<span class="ok">Đã kết nối: ' + esc(f.page.name) + '</span>' + (sub ? ' · ' + sub : '') : 'Chưa kết nối') + '</div>' +
        (f.pages.length ? '<label class="lb">Chọn Fanpage cửa hàng</label><div class="a3-chips">' + f.pages.map(p => '<button type="button" class="a3-chip" data-pg="' + esc(p.id) + '">' + esc(p.name) + '</button>').join('') + '</div>' : '') +
        '<ol><li>Vào <b>developers.facebook.com</b> › My Apps › mở app đang dùng đăng bài › <b>Add product</b>: thêm <b>Messenger</b> và <b>Facebook Login</b> (nếu chưa có).</li>' +
        '<li><b>App settings › Basic</b>: chép <b>App ID</b>, <b>App Secret</b> dán vào 2 ô dưới › Lưu. Ở ô <b>Privacy Policy URL</b> dán link chính sách bên dưới.</li>' +
        '<li><b>Facebook Login › Settings › Valid OAuth Redirect URIs</b>: dán link Callback bên dưới › Save.</li>' +
        '<li>Bấm <b>Kết nối Fanpage</b> › chọn Fanpage cửa hàng › Cho phép hết. App tự đăng ký nhận tin.</li>' +
        '<li>Khi app còn ở chế độ <b>Development</b>, chỉ tin của người có vai trò trong app (anh) về được: nhắn thử từ nick anh. Muốn nhận tin khách thật: <b>App Review</b> xin quyền <b>pages_messaging</b> rồi chuyển app sang <b>Live</b>.</li></ol>' +
        '<label class="lb">App ID</label><input class="a3-in" id="fbId" inputmode="numeric" value="' + esc(f.appId) + '">' +
        '<label class="lb">App Secret</label>' + sec(f.hasSecret, 'fbSec', 'Chuỗi 32 ký tự') +
        '<label class="lb">Configuration ID (chỉ khi app loại Business dùng Facebook Login for Business)</label><input class="a3-in" id="fbCfg" inputmode="numeric" value="' + esc(f.cfgId) + '" placeholder="Để trống nếu không có">' +
        '<button class="a3-btn sec" data-c="fbkeys" style="margin-top:6px">Lưu khoá Facebook</button>' +
        '<button class="a3-btn" data-c="fbgo" style="margin-top:8px">' + ic('key') + (f.page ? 'Kết nối lại Fanpage' : 'Kết nối Fanpage') + '</button>' +
        (f.page ? '<div class="a3-row" style="gap:8px;margin-top:8px"><button class="a3-btn sec sm" data-c="fbcheck" style="flex:1">Kiểm tra kết nối</button><button class="a3-btn sec sm" data-c="fboff" style="flex:1">Ngắt kết nối</button></div>' : '') +
        '<label class="lb">Link Callback (dán vào Facebook Login)</label>' + cp(f.cb, 'cpFbCb') +
        '<label class="lb">Link chính sách quyền riêng tư</label>' + cp(D.privacy, 'cpPv') +
        '<details style="margin-top:8px"><summary class="a3-mu">Cách khác: dán mã truy cập / cài webhook tay</summary>' +
        '<div class="a3-mu" style="margin:6px 0">Graph API Explorer › chọn app › thêm quyền pages_messaging, pages_manage_metadata, pages_read_engagement, pages_show_list › Generate Access Token › chép mã (bắt đầu bằng EA…) dán vào đây.</div>' +
        '<textarea class="a3-ta" id="fbTok" rows="2" placeholder="EAA…"></textarea><button class="a3-btn sec sm" data-c="fbtok">Dùng mã này</button>' +
        '<label class="lb">Webhook (Messenger › Settings) nếu cần cài tay</label>' + cp(f.hook, 'cpFbHook') + cp(f.verify, 'cpFbVer') + '<div class="a3-mu">Ô thứ 2 là Verify token. Chọn sự kiện: messages, message_echoes, messaging_postbacks.</div></details></div>' +
        // ----- Zalo
        '<div class="a3c"><b style="font-size:16px">Zalo OA</b><div class="a3-mu" style="margin-top:4px">' +
        (z.oa ? '<span class="ok">Đã kết nối: ' + esc(z.oa.name || z.oa.id) + '</span>' + (zexp > 0 ? ' · mã còn ' + zexp + ' giờ (tự làm mới)' : '') : 'Chưa kết nối') +
        (z.err ? '<br><span class="bad">' + esc(z.err) + '</span>' : '') + (z.oa && !z.hasOa ? '<br><span class="bad">Thiếu OA Secret Key: chưa nhận được tin.</span>' : '') + '</div>' +
        '<ol><li>Vào <b>developers.zalo.me</b> › tạo ứng dụng (hoặc mở ứng dụng có sẵn) › <b>Official Account</b> › liên kết OA cửa hàng.</li>' +
        '<li><b>Xác thực domain</b>: nhập domain <code>' + esc(z.domain.replace(/^https?:\/\//, '')) + '</code> › chọn cách <b>tải file HTML</b> › chép <b>tên file</b> (zalo_verifier….html) dán vào ô bên dưới › Lưu › quay lại Zalo bấm <b>Xác thực</b>.</li>' +
        '<li><b>Official Account › Thiết lập chung</b>: <b>Callback URL</b> = link Callback bên dưới; bật quyền gửi tin và đọc thông tin người dùng.</li>' +
        '<li><b>Webhook</b>: URL = link Webhook bên dưới; bật sự kiện <b>người dùng gửi tin nhắn</b> (tất cả loại) và <b>OA gửi tin nhắn</b>. Chép <b>OA Secret Key</b> dán vào đây.</li>' +
        '<li><b>Thông tin ứng dụng</b>: chép <b>ID ứng dụng</b> + <b>Khóa bí mật của ứng dụng</b> › Lưu › bấm <b>Kết nối Zalo OA</b> › chọn OA › Cho phép.</li></ol>' +
        '<label class="lb">Tên file xác thực domain</label><input class="a3-in" id="zlVer" value="' + esc(z.verifyFile) + '" placeholder="zalo_verifier….html">' +
        '<label class="lb">ID ứng dụng (App ID)</label><input class="a3-in" id="zlId" inputmode="numeric" value="' + esc(z.appId) + '">' +
        '<label class="lb">Khóa bí mật của ứng dụng</label>' + sec(z.hasSecret, 'zlSec', 'App Secret Key') +
        '<label class="lb">OA Secret Key (trang Webhook)</label>' + sec(z.hasOa, 'zlOa', 'OA Secret Key') +
        '<button class="a3-btn sec" data-c="zlkeys" style="margin-top:6px">Lưu khoá Zalo</button>' +
        '<button class="a3-btn" data-c="zlgo" style="margin-top:8px">' + ic('key') + (z.oa ? 'Kết nối lại Zalo OA' : 'Kết nối Zalo OA') + '</button>' +
        (z.oa ? '<button class="a3-btn sec sm" data-c="zloff" style="margin-top:8px">Ngắt kết nối</button>' : '') +
        '<label class="lb">Link Callback</label>' + cp(z.cb, 'cpZlCb') + '<label class="lb">Link Webhook</label>' + cp(z.hook, 'cpZlHook') + '</div>' +
        // ----- trực + giờ + nhắc
        '<div class="a3c"><b style="font-size:16px">Người trực tin nhắn hôm nay</b><div class="a3-mu" style="margin-top:4px">Mặc định là người trực BCNB - MXH (Phân công): <b>' + esc(short(D.duty.auto) || 'chưa có') + '</b>. ADMIN và Trưởng ca luôn xem và trả lời được.</div>' +
        '<select class="a3-sel" id="cfDuty" style="margin-top:8px"><option value="">Theo Phân công' + (D.duty.auto ? ' (' + esc(short(D.duty.auto)) + ')' : '') + '</option>' + D.staff.map(n => '<option' + (D.duty.ov === n ? ' selected' : '') + ' value="' + esc(n) + '">' + esc(n) + '</option>').join('') + '</select>' +
        '<button class="a3-btn sec sm" data-c="duty">Lưu người trực hôm nay</button></div>' +
        '<div class="a3c"><b style="font-size:16px">Giờ làm việc &amp; nhắc</b>' +
        '<div class="a3-row" style="gap:8px"><div style="flex:1"><label class="lb">Mở cửa</label><input class="a3-in" id="cfO" type="time" value="' + esc(c.open) + '"></div><div style="flex:1"><label class="lb">Đóng cửa</label><input class="a3-in" id="cfC" type="time" value="' + esc(c.close) + '"></div></div>' +
        '<div class="a3-row" style="gap:8px"><div style="flex:1"><label class="lb">Nhắc người trực sau (phút)</label><input class="a3-in" id="cfR1" inputmode="numeric" value="' + c.r1 + '"></div><div style="flex:1"><label class="lb">Báo QL, Trưởng ca sau (phút)</label><input class="a3-in" id="cfR2" inputmode="numeric" value="' + c.r2 + '"></div></div>' +
        '<div class="chSw"><span><b>Tự trả lời ngoài giờ</b><small>Gửi 1 lần mỗi khách trong 12 giờ</small></span><input type="checkbox" id="cfAw"' + (c.awayOn ? ' checked' : '') + '></div>' +
        '<textarea class="a3-ta" id="cfAwT" rows="3">' + esc(c.away) + '</textarea>' +
        '<div class="chSw"><span><b>Facebook: trả lời tới 7 ngày</b><small>Chỉ bật khi Meta đã duyệt quyền Human Agent</small></span><input type="checkbox" id="cfTag"' + (c.fbTag ? ' checked' : '') + '></div>' +
        '<label class="lb">Mẫu trả lời nhanh (mỗi dòng 1 mẫu)</label><textarea class="a3-ta" id="cfTpl" rows="6">' + esc((c.tpl || []).join('\n')) + '</textarea>' +
        '<button class="a3-btn" data-c="cfsave" style="margin-top:6px">Lưu</button></div></div>';
    };
    const v = id => { const el = s.body.querySelector('#' + id); return el ? el.value.trim() : ''; };
    const reload = () => J('/api/chat/cfg').then(r => { D = r; draw(); }).catch(e => { s.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
    const subMsg = r => r && r.sub ? (r.sub.app === 'ok' && r.sub.page === 'ok' ? 'Đã kết nối Fanpage, đang nhận tin' : 'Đăng ký nhận tin lỗi: ' + (r.sub.app !== 'ok' ? r.sub.app : r.sub.page)) : '';
    s.body.addEventListener('click', async e => {
      const c = e.target.closest('[data-cp]');
      if (c) { const el = s.body.querySelector('#' + c.dataset.cp); try { await navigator.clipboard.writeText(el.value); toast('Đã chép'); } catch (er) { el.select(); toast('Chạm giữ để chép', 'err'); } return; }
      const pg = e.target.closest('[data-pg]');
      if (pg) { try { toast(subMsg(await J('/api/chat/fb/page', { id: pg.dataset.pg }))); reload(); } catch (er) { toast(er.message, 'err'); } return; }
      const b = e.target.closest('[data-c]'); if (!b) return;
      const k = b.dataset.c;
      try {
        if (k === 'fbkeys') { await J('/api/chat/fb/keys', { appId: v('fbId'), appSecret: v('fbSec'), cfgId: v('fbCfg') }); toast('Đã lưu khoá Facebook'); return reload(); }
        if (k === 'fbgo') { if (v('fbId') !== D.fb.appId || v('fbSec')) await J('/api/chat/fb/keys', { appId: v('fbId'), appSecret: v('fbSec'), cfgId: v('fbCfg') }); location.href = (await J('/api/chat/fb/start', {})).url; return; }
        if (k === 'fbtok') { const r = await J('/api/chat/fb/token', { token: v('fbTok') }); toast(r.pick ? 'Chọn Fanpage cửa hàng ở trên' : subMsg(r)); return reload(); }
        if (k === 'fbcheck') { toast(subMsg(await J('/api/chat/fb/check', {}))); return reload(); }
        if (k === 'fboff') { if (!(await window.ask({ t: 'Ngắt kết nối Fanpage?', d: 'App sẽ không nhận và gửi tin Facebook nữa.', ok: 'Ngắt', danger: true }))) return; await J('/api/chat/fb/off', {}); return reload(); }
        if (k === 'zlkeys') { await J('/api/chat/zalo/keys', { appId: v('zlId'), appSecret: v('zlSec'), oaSecret: v('zlOa'), verify: v('zlVer') }); toast('Đã lưu khoá Zalo'); return reload(); }
        if (k === 'zlgo') { await J('/api/chat/zalo/keys', { appId: v('zlId'), appSecret: v('zlSec'), oaSecret: v('zlOa'), verify: v('zlVer') }); location.href = (await J('/api/chat/zalo/start', {})).url; return; }
        if (k === 'zloff') { if (!(await window.ask({ t: 'Ngắt kết nối Zalo OA?', d: 'App sẽ không nhận và gửi tin Zalo nữa.', ok: 'Ngắt', danger: true }))) return; await J('/api/chat/zalo/off', {}); return reload(); }
        if (k === 'duty') { await J('/api/chat/cfg', { duty: v('cfDuty') }); toast('Đã lưu người trực hôm nay'); return reload(); }
        if (k === 'cfsave') {
          await J('/api/chat/cfg', { open: v('cfO'), close: v('cfC'), r1: +v('cfR1'), r2: +v('cfR2'), awayOn: s.body.querySelector('#cfAw').checked, away: v('cfAwT'),
            fbTag: s.body.querySelector('#cfTag').checked, tpl: v('cfTpl').split('\n').map(x => x.trim()).filter(Boolean) });
          toast('Đã lưu'); return reload();
        }
      } catch (er) { toast(er.message, 'err'); }
    });
    reload();
  }

  /* ---------------- mở theo link / thông báo ---------------- */
  function open(u) {
    u = String(u || '');
    const m = /#chat(cf|=([^&\s]+))?/.exec(u);
    if (!m) return false;
    if (m[1] === 'cf') { cfgSheet(); return true; }
    if (m[2]) { const id = decodeURIComponent(m[2]); if (C.conv === id) { if (C.poll) C.poll(); return true; } conv(id); return true; }
    inbox(); return true;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-chat]'); if (!b) return;
    if (C.b && !C.b.conn && C.b.adm) return cfgSheet();
    inbox();
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {};
    if (d.t === 'push') { badge(); if (C.poll && C.conv) C.poll(); if (C.reloadInbox) C.reloadInbox(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) badge(); });
  addEventListener('hashchange', () => { if (/#chat/.test(location.hash) && localStorage.getItem('tok')) { const h = location.hash; history.replaceState(null, '', '/'); open(h); } });
  window.CHAT = { home, open, inbox, cfgSheet, badge };
  document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('tok')) return;
    setTimeout(badge, 300);
    setInterval(() => { if (!document.hidden) badge(); }, 60000);
    const q = new URLSearchParams(location.search).get('chat');
    if (q !== null) {
      history.replaceState(null, '', '/');
      const msg = q === 'fbok' ? 'Đã kết nối Fanpage, đang nhận tin' : q === 'zlok' ? 'Đã kết nối Zalo OA' : q === 'fbpick' ? 'Chọn Fanpage cửa hàng' : q;
      setTimeout(() => { toast(msg, /ok$|pick$/.test(q) ? undefined : 'err'); cfgSheet(); }, 600);
    } else if (/#chat/.test(location.hash)) { const h = location.hash; history.replaceState(null, '', '/'); setTimeout(() => open(h), 500); }
  });
})();
