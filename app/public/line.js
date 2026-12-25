/* Bot LINE (4.32.0): kết nối, nhóm, tài khoản, nhật ký. Máy chủ app/src/line.js (/api/line*). CSS riêng bắt đầu bằng ln5-. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), ic = k => A().ic(k), toast = (m, t) => window.toast && window.toast(m, t);
  const dm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '', add = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const CSS = '<style data-keep id="ln5css">' +
    '.ln5-h{padding:16px;border-radius:20px;background:#0B1B3F;color:#fff;margin-bottom:12px}.ln5-h b{display:block;font-size:18px;font-weight:800;line-height:1.3}.ln5-h p{margin:6px 0 0;font-size:14px;line-height:1.5;color:#D5DCEB}.ln5-h .a3-btn{margin-top:12px;background:#E3B341;color:#0B1B3F}.ln5-h .a3-btn.ph{background:rgba(255,255,255,.14);color:#fff}' +
    '.ln5-q{display:flex;gap:18px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.16);font-size:13px;color:#D5DCEB}.ln5-q strong{display:block;font:800 22px/1.1 "Big Shoulders","Be Vietnam Pro",sans-serif;color:#fff}' +
    '.ln5-r{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:10px 0;text-align:left;border-top:1px solid var(--a-line);color:var(--a-ink)}.ln5-r:first-of-type{border-top:0}.ln5-t{flex:1;min-width:0}.ln5-t b{display:block;font-size:15px;font-weight:700;line-height:1.35;overflow-wrap:anywhere}.ln5-t small{display:block;margin-top:2px;font-size:13px;line-height:1.4;color:var(--a-mut);overflow-wrap:anywhere}' +
    '.ln5-av{flex:none;width:40px;height:40px;border-radius:50%;object-fit:cover;background:var(--a-bsoft);display:grid;place-items:center;font-weight:800;color:var(--a-ink)}' +
    '.ln5-s{flex:none;width:50px;height:30px;border-radius:15px;background:var(--a-line);position:relative;transition:background-color .2s}.ln5-s:after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .25s}.ln5-r[aria-checked=true] .ln5-s{background:#16A34A}.ln5-r[aria-checked=true] .ln5-s:after{transform:translateX(20px)}' +
    '.ln5-p{flex:none;padding:4px 10px;border-radius:20px;font-size:12.5px;font-weight:700;background:var(--a-bsoft);color:var(--a-ink)}.ln5-p.g{background:#DCF5E6;color:#0F7A45}.ln5-p.r{background:#FDE8EA;color:#C0283A}html[data-theme=dark] .ln5-p.g{background:rgba(22,163,74,.25);color:#86EFAC}html[data-theme=dark] .ln5-p.r{background:rgba(225,29,72,.25);color:#FDA4AF}' +
    '.ln5-qh{color:var(--a-red);font-weight:700}.ln5-ol{margin:8px 0 0;padding-left:20px;font-size:14px;line-height:1.6;color:var(--a-ink)}.ln5-d{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.ln5-d button{min-width:44px;min-height:44px;border-radius:12px;background:var(--a-card);box-shadow:var(--a-sh);font-size:20px;font-weight:800;color:var(--a-ink)}.ln5-d b{font-size:15px;font-weight:800}.ln5-d button:disabled{opacity:.35}' +
    '</style>';
  const css = () => { if (!document.getElementById('ln5css')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html) => { css(); return A().sheet({ title, html, full: false }); };
  const sw = (id, on, t, s) => '<button type="button" class="ln5-r" role="switch" aria-checked="' + !!on + '" data-ln="sw" data-k="' + id + '"><span class="ln5-t"><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</span><i class="ln5-s"></i></button>';
  const card = (t, h) => '<div class="a3c"><h4>' + t + '</h4>' + h + '</div>';
  let S = null, D = null, NK = null, HO = null, SEG = '', DAY = '';

  function head() {
    const d = D, app = d.hook && d.hook.app, tu = dm(d.cfg.tu) + '/' + d.cfg.tu.slice(0, 4);
    let t, p, b = '';
    if (!d.token) { t = 'Bot đang chạy trên GAS cũ'; p = 'Dán mã LINE ở mục Cài đặt để app nhận bot.'; }
    else if (!app) { t = 'Bot đang chạy trên GAS cũ'; p = (d.hook && d.hook.err ? 'LINE báo: ' + d.hook.err + '. ' : '') + 'Bấm nút dưới, app tự nối với LINE. Trước ' + tu + ' các nhóm vẫn do GAS trả lời.'; b = '<button class="a3-btn" data-ln="app">Chuyển bot sang app</button>'; }
    else { t = d.live ? 'Bot đang chạy trong app' : 'Đã nối với app, đang chạy thử'; p = d.live ? 'Bot trả lời và ghi dữ liệu trong app.' : 'Thử được trong nhóm thử và khi nhắn riêng với bot. Các nhóm khác vẫn do GAS trả lời đến hết ngày ' + dm(add(d.cfg.tu, -1)) + '. Dữ liệu thử tự xoá khi chạy thật.';
      if (d.hook && !d.hook.active) p += ' LINE đang tắt webhook: vào LINE Developers › Messaging API bật Use webhook.'; }
    return '<div class="ln5-h"><b>' + esc(t) + '</b><p>' + esc(p) + '</p>' + b + (d.quota ? '<div class="ln5-q"><span><strong>' + (d.quota.max ? Math.max(0, d.quota.max - d.quota.used) : 'Không giới hạn') + '</strong>tin chủ động còn lại tháng này</span></div>' : '') + '</div>';
  }
  const SEGS = [['nk', 'Nhật ký'], ['nhom', 'Nhóm'], ['tk', 'Tài khoản'], ['hoc', 'Dạy bot'], ['cf', 'Cài đặt']];
  function draw() {
    const y = S.body.scrollTop;
    S.body.innerHTML = head() + '<div class="a3-seg">' + SEGS.map(x => '<button type="button" data-ln="seg" data-k="' + x[0] + '" class="' + (SEG === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div><div>' + { nk, nhom, tk, hoc, cf }[SEG]() + '</div>';
    S.body.scrollTop = y;
  }
  /* ---------- nhật ký ---------- */
  const han = v => v.slice(11) + ' ' + dm(v.slice(0, 10));
  function nk() {
    if (!NK) return '<div class="sk" style="height:160px"></div>';
    const n = NK, st = n.today + ' ' + n.hm, vr = v => { const f = (() => { try { return JSON.parse(v.files || '[]'); } catch (e) { return []; } })(), qua = !v.done && v.due < st;
      return '<div class="ln5-r"><span class="ln5-t"><b>' + esc(v.staff) + ' · ' + esc(v.text) + '</b><small>' + (v.done ? 'Xong ' + han(v.donet) + (v.donet > v.due ? ' (trễ)' : '') : qua ? '<span class="ln5-qh">Quá hạn ' + han(v.due) + '</span>' : 'Hạn ' + han(v.due)) + ' · ' + esc(v.by) + (f.length ? ' · <a href="https://drive.google.com/file/d/' + esc(f[0]) + '/view" target="_blank" rel="noopener">xem ảnh</a>' : '') + '</small></span>' +
        (v.done ? '<span class="ln5-p g">Xong</span>' : '<button type="button" class="a3-btn sec sm" data-ln="viec" data-id="' + v.id + '">Đóng việc</button>') + '</div>'; };
    return '<div class="ln5-d"><button type="button" data-ln="day" data-n="-1" aria-label="Ngày trước">‹</button><b>' + (n.d === n.today ? 'Hôm nay ' : 'Ngày ') + dm(n.d) + '</b><button type="button" data-ln="day" data-n="1" aria-label="Ngày sau"' + (n.d >= n.today ? ' disabled' : '') + '>›</button></div>' +
      card('Việc giao, biên bản', n.viec.length ? n.viec.map(vr).join('') : '<p class="a3-mu">Chưa có việc nào. Trong nhóm, tag bot rồi nói: giao Vinh lau kính trước 18h</p>') +
      card('Thông báo', n.tb.length ? n.tb.map(t => '<button type="button" class="ln5-r" data-ln="tb" data-id="' + t.id + '"><span class="ln5-t"><b>#' + t.n + ' · ' + esc(t.text.slice(0, 120)) + '</b><small>' + t.hm + ' · ' + esc(t.chat) + ' · hạn ' + han(t.due) + '</small></span><span class="ln5-p ' + (t.dn >= t.need ? 'g' : t.due < st ? 'r' : '') + '">' + (t.need ? t.dn + '/' + t.need : 'Chưa có ai') + '</span></button>').join('') : '<p class="a3-mu">Không có thông báo nào trong ngày.</p>') +
      (n.bc.length ? card('Báo cáo công việc', n.bc.map(b => '<div class="ln5-r"><span class="ln5-t"><b>' + esc(b.staff || b.line) + ' · ' + esc(b.label) + '</b><small>' + b.hm + ' · ' + esc(b.text) + '</small></span></div>').join('')) : '');
  }
  /* ---------- nhóm, tài khoản ---------- */
  const nhom = () => card('Nhóm có bot', D.chats.length ? D.chats.map(c => '<button type="button" class="ln5-r" data-ln="chat" data-id="' + esc(c.id) + '"><span class="ln5-t"><b>' + esc(c.name || 'Nhóm chưa rõ tên') + '</b><small>' + c.mem + ' thành viên' + (c.tt ? ' · đếm tương tác' : '') + (c.test ? ' · nhóm thử' : '') + (c.block ? ' · bot im lặng' : '') + '</small></span>' + ic('chev') + '</button>').join('') : '<p class="a3-mu">Chưa có nhóm nào. Thêm bot vào nhóm rồi nhắn 1 tin.</p>');
  const av = u => u.pic ? '<img class="ln5-av" src="' + esc(u.pic) + '" alt="" loading="lazy" onerror="this.style.visibility=&quot;hidden&quot;">' : '<span class="ln5-av">' + esc((u.name || '?').slice(0, 1)) + '</span>';
  const tk = () => { const th = D.users.filter(u => !u.staff), co = D.users.filter(u => u.staff), r = u => '<button type="button" class="ln5-r" data-ln="user" data-id="' + esc(u.uid) + '">' + av(u) + '<span class="ln5-t"><b>' + esc(u.staff || u.name || 'Chưa rõ tên') + '</b><small>' + esc(u.staff ? u.name : 'Chưa ghép nhân viên') + '</small></span>' + (u.perm ? '<span class="ln5-p g">Ra lệnh</span>' : '') + '</button>';
    return (th.length ? card('Chưa ghép tên · ' + th.length, th.map(r).join('')) : '') + card('Đã ghép · ' + co.length, co.map(r).join('')); };
  /* ---------- dạy bot ---------- */
  const Y = [['là thông báo cả nhóm', 'Thông báo cả nhóm'], ['là giao việc cho bạn được nhắc tên', 'Giao việc'], ['là gửi tin cho các bạn được nhắc', 'Gửi tin cho nhân viên'], ['là nhắc nhân viên làm việc này', 'Nhắc nhân viên'], ['là ghi lỗi cho bạn được nhắc tên', 'Ghi lỗi'], ['là yêu cầu các bạn giải trình', 'Yêu cầu giải trình'], ['xem doanh số hôm nay', 'Xem doanh số hôm nay'], ['xem doanh số tháng này', 'Xem doanh số tháng'], ['xem thi đua chi tiết', 'Xem thi đua'], ['xem tiền NV giữ', 'Xem tiền nhân viên giữ'], ['xem công nợ', 'Xem công nợ'], ['xem lịch hôm nay', 'Xem lịch làm việc'], ['', 'Ý khác, tự ghi']];
  const hoc = () => { if (!HO) return '<div class="sk" style="height:160px"></div>'; return card('Câu bot chưa hiểu', HO.la.length ? '<p class="a3-mu">Trong 7 ngày qua. Bấm vào câu để chọn ý đúng.</p>' + HO.la.map(x => '<button type="button" class="ln5-r" data-ln="day1" data-at="' + x.at + '"><span class="ln5-t"><b>' + esc(x.q) + '</b><small>' + esc(x.s) + '</small></span>' + ic('chev') + '</button>').join('') : '<p class="a3-mu">Không có câu nào. Bot hiểu hết các câu trong 7 ngày qua.</p>') +
    card('Đã học · ' + HO.hoc.length, (HO.hoc.length ? HO.hoc.map(x => '<div class="ln5-r"><span class="ln5-t"><b>' + esc(x.q) + '</b><small>' + (x.k === 'tu' ? 'Nghĩa là: ' : 'Ý đúng: ') + esc(x.la) + (x.by ? ' · ' + esc(x.by) + ' dạy' : '') + '</small></span><button type="button" class="a3-btn sec sm" data-ln="quen" data-id="' + x.id + '">Quên</button></div>').join('') : '<p class="a3-mu">Chưa có. Trong nhóm, tag bot ghi "sai rồi, ý anh là…" hoặc "nhớ nhé, chốt sổ là kiểm quỹ".</p>') + '<button class="a3-btn" style="margin-top:12px" data-ln="day0">Dạy chữ mới</button>'); };
  async function hocLoad() { HO = await J('/api/line/hoc'); if (SEG === 'hoc') draw(); }
  function daySheet(x) {
    const s = sheet(x ? 'Ý đúng của câu này' : 'Dạy chữ mới', card(x ? 'Câu đã nhắn' : 'Chữ quản lý hay dùng', (x ? '<p style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(x.q) + '</p><p class="a3-lb">Ý đúng là</p><div class="a3-chips">' + Y.map((y, i) => '<button type="button" class="a3-chip" data-ln="y" data-i="' + i + '">' + esc(y[1]) + '</button>').join('') + '</div>' : '<input class="a3-in" id="ln5q" maxlength="60" aria-label="Chữ hay dùng" placeholder="Ví dụ: chốt sổ">') +
      '<div id="ln5lw"' + (x ? ' hidden' : '') + '><label class="a3-lb" for="ln5la">' + (x ? 'Ghi ý đúng' : 'Nghĩa là') + '</label><input class="a3-in" id="ln5la" maxlength="200" placeholder="' + (x ? 'Ví dụ: xem đơn chưa gán' : 'Ví dụ: kiểm quỹ') + '"></div>') + '<button class="a3-btn" data-ln="ok">Dạy bot</button>' + (x ? '<button class="a3-btn sec" style="margin-top:8px" data-ln="bo">Bỏ qua câu này</button>' : ''));
    let la = '', tu = !x;
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ln]'); if (!b) return;
      if (b.dataset.ln === 'y') { const y = Y[+b.dataset.i]; la = y[0]; tu = !y[0]; s.body.querySelectorAll('[data-ln=y]').forEach(z => z.classList.toggle('on', z === b)); s.body.querySelector('#ln5lw').hidden = !tu; if (tu) s.body.querySelector('#ln5la').focus(); return; }
      const v = tu ? s.body.querySelector('#ln5la').value.trim() : la, q = x ? x.q : s.body.querySelector('#ln5q').value.trim();
      if (b.dataset.ln === 'ok' && (!v || !q)) return toast(x ? 'Chọn ý đúng trước' : 'Ghi đủ 2 ô trước', 'err');
      b.disabled = true; try { HO = await J('/api/line/hoc', b.dataset.ln === 'bo' ? { at: x.at } : Object.assign({ k: x ? 'cau' : 'tu', q, la: v }, x ? { at: x.at } : {})); toast(b.dataset.ln === 'bo' ? 'Đã bỏ qua' : 'Bot đã nhớ'); s.close(); draw(); } catch (er) { toast(er.message, 'err'); b.disabled = false; }
    });
  }
  /* ---------- cài đặt ---------- */
  const cf = () => card('Kết nối LINE', (D.token ? '<p class="a3-mu">Đã nhận mã của bot <b>' + esc(D.bot) + '</b>.</p>' : '<ol class="ln5-ol"><li>Mở developers.line.biz, chọn kênh Messaging API của bot.</li><li>Tab Messaging API, kéo xuống Channel access token, bấm nút chép. Đừng bấm Reissue vì GAS đang dùng mã này.</li><li>Dán vào ô dưới rồi bấm Lưu.</li></ol>') +
      '<label class="a3-lb" for="ln5tok">Channel access token</label><input class="a3-in" id="ln5tok" type="password" autocomplete="off" placeholder="' + (D.token ? 'Dán mã mới để thay' : 'Dán mã vào đây') + '">' +
      '<label class="a3-lb" for="ln5sec">Channel secret (không bắt buộc, thêm 1 lớp bảo vệ)</label><input class="a3-in" id="ln5sec" type="password" autocomplete="off" placeholder="' + (D.secret ? 'Đã có, dán mới để thay' : '32 ký tự, ở tab Basic settings') + '">' +
      '<button class="a3-btn" style="margin-top:12px" data-ln="token">Lưu mã</button>' + (D.hook && D.hook.app && D.gas ? '<button class="a3-btn sec" style="margin-top:8px" data-ln="gas">Trả bot về GAS</button>' : '')) +
    card('Ngày chạy thật', '<p class="a3-mu">Từ ngày này app trả lời mọi nhóm và bắt đầu tính dữ liệu.</p><input class="a3-in" type="date" id="ln5tu" value="' + esc(D.cfg.tu) + '" style="margin-top:10px">') +
    card('Bot làm được việc nào', '<p class="a3-mu">Tag bot rồi nói bình thường. Tắt việc nào thì bot không nhận việc đó.</p>' + Object.keys(D.nhom).map(k => { const m = /^(.*?)\s*\((.*)\)$/.exec(D.nhom[k]); return sw('nhom.' + k, D.cfg.nhom[k], m ? m[1] : D.nhom[k], m ? m[2] : ''); }).join('')) +
    card('Biên bản và nhắc việc', '<label class="a3-lb" for="ln5bb">Hạn nộp biên bản</label><input class="a3-in" type="time" id="ln5bb" value="' + esc(D.cfg.bbGio) + '"><p class="a3-lb">Loại lỗi phải nộp biên bản</p><div class="a3-chips">' + D.types.map(t => '<button type="button" class="a3-chip' + (bbOn(t) ? ' on' : '') + '" data-ln="bb" data-k="' + esc(t.id) + '">' + esc(t.label) + '</button>').join('') + '</div>' +
      sw('nhacLine', D.cfg.nhacLine, 'Nhắc qua LINE riêng', 'Chỉ khi người đó chưa bật thông báo app. Tốn 1 tin mỗi lần nhắc.') + sw('liff', D.cfg.liff, 'Nút Đã nắm mở trang nhỏ', 'Bấm là hiện vòng tiến độ rồi tự đóng, không hiện tin trong nhóm.'));
  const bbOn = t => D.cfg.bb ? D.cfg.bb.indexOf(t.id) >= 0 : /xlkl/i.test(t.label);

  async function load(day) { D = await J('/api/line'); if (!SEG) SEG = D.token ? 'nk' : 'cf'; draw(); await Promise.all([nkLoad(day), SEG === 'hoc' ? hocLoad() : 0]); }
  async function nkLoad(day) { NK = await J('/api/line/nk' + (day ? '?d=' + day : '')); DAY = NK.d; if (SEG === 'nk') draw(); }
  const save = async o => { D = await J('/api/line/cfg', o); draw(); };

  function chatSheet(id) {
    const c = D.chats.filter(x => x.id === id)[0]; if (!c) return; let mem = null;
    const s = sheet(c.name || 'Nhóm', ''), paint = () => { s.body.innerHTML = card('Bot trong nhóm này', sw('tt', c.tt, 'Đếm tương tác', 'Chỉ đếm số tin, không lưu nội dung') + sw('ttrep', c.ttrep, 'Báo cuối ngày ai im lặng', 'Gửi vào app cho quản lý lúc 22:01') + sw('tbrep', c.tbrep, 'Nêu tên người chưa nắm trong nhóm', 'Lúc 22:01, tốn tin theo số thành viên') + sw('test', c.test, 'Nhóm thử', 'App trả lời ngay từ bây giờ, trước ngày chạy thật') + sw('block', c.block, 'Bot im lặng ở nhóm này', '')) +
      card('Ai phải nắm thông báo', mem ? '<p class="a3-mu">Tắt người không cần bấm Đã nắm và không tính tương tác.</p>' + mem.map(m => '<button type="button" class="ln5-r" role="switch" aria-checked="' + !m.ex + '" data-ln="mem" data-id="' + esc(m.uid) + '"><span class="ln5-t"><b>' + esc(m.staff || m.name || 'Chưa rõ tên') + '</b>' + (m.staff ? '<small>' + esc(m.name || '') + '</small>' : '') + '</span><i class="ln5-s"></i></button>').join('') : '<div class="sk" style="height:120px"></div>'); };
    paint(); J('/api/line/mem?id=' + encodeURIComponent(id)).then(r => { mem = r.list; paint(); }).catch(e => toast(e.message, 'err'));
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ln]'); if (!b) return;
      try {
        if (b.dataset.ln === 'sw') { const k = b.dataset.k, v = c[k] ? 0 : 1; await J('/api/line/chat', { id, [k]: v }); c[k] = v; paint(); draw(); }
        if (b.dataset.ln === 'mem') { const m = mem.filter(x => x.uid === b.dataset.id)[0], v = m.ex ? 0 : 1; await J('/api/line/mem', { chat: id, uid: m.uid, ex: v }); m.ex = v; paint(); }
      } catch (er) { toast(er.message, 'err'); }
    });
  }
  function userSheet(uid) {
    const u = D.users.filter(x => x.uid === uid)[0]; if (!u) return; let perm = u.perm;
    const dung = D.users.filter(x => x.uid !== uid && x.staff).map(x => x.staff), names = D.staff.concat(u.staff && D.staff.indexOf(u.staff) < 0 ? [u.staff] : []);
    const s = sheet(u.name || 'Tài khoản LINE', card('Ghép với nhân viên', '<select class="a3-sel" id="ln5st" aria-label="Nhân viên"><option value="">Chưa ghép</option>' + names.map(n => '<option' + (n === u.staff ? ' selected' : '') + (dung.indexOf(n) >= 0 ? ' disabled' : '') + ' value="' + esc(n) + '">' + esc(n) + (dung.indexOf(n) >= 0 ? ' (đã ghép)' : '') + '</option>').join('') + '</select>' +
      sw('perm', perm, 'Được ra lệnh cho bot', 'Ghi lỗi, giao việc, gửi thông báo, hỏi số liệu')) + '<button class="a3-btn" data-ln="ok">Lưu</button><button class="a3-btn sec" style="margin-top:8px;color:var(--a-red)" data-ln="del">Xoá tài khoản này</button>');
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ln]'); if (!b) return;
      if (b.dataset.ln === 'sw') { perm = perm ? 0 : 1; b.setAttribute('aria-checked', !!perm); return; }
      if (b.dataset.ln === 'del' && !(await window.ask({ t: 'Xoá ' + (u.name || 'tài khoản') + '?', d: 'Người này nhắn lại trong nhóm thì bot tự thêm lại, phải ghép tên lại.', ok: 'Xoá' }))) return;
      try { await J('/api/line/user', b.dataset.ln === 'del' ? { uid, del: 1 } : { uid, staff: s.body.querySelector('#ln5st').value, perm }); toast('Đã lưu'); s.close(); D = await J('/api/line'); draw(); } catch (er) { toast(er.message, 'err'); }
    });
  }
  function open(muc) {
    D = NK = HO = null; SEG = muc === 'hoc' ? 'hoc' : ''; S = sheet('Bot LINE', '<div class="sk" style="height:150px"></div>');
    S.body.addEventListener('change', async e => { const t = e.target; try { if (t.id === 'ln5tu' && t.value) await save({ tu: t.value }); else if (t.id === 'ln5bb' && t.value) await save({ bbGio: t.value }); else return; toast('Đã lưu'); } catch (er) { toast(er.message, 'err'); } });
    S.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-ln]'); if (!b || b.disabled) return; const k = b.dataset.k;
      try {
        switch (b.dataset.ln) {
          case 'seg': SEG = k; draw(); if (k === 'hoc') await hocLoad(); break;
          case 'tb': A().mod('DNM', b.dataset.id); break;
          case 'day0': daySheet(null); break;
          case 'day1': daySheet(HO.la.filter(x => x.at === +b.dataset.at)[0]); break;
          case 'quen': if (await window.ask({ t: 'Quên câu này?', d: 'Bot sẽ hiểu lại như trước khi được dạy.', ok: 'Quên' })) { HO = await J('/api/line/hoc', { del: +b.dataset.id }); draw(); } break;
          case 'day': await nkLoad(add(DAY, +b.dataset.n)); break;
          case 'chat': chatSheet(b.dataset.id); break;
          case 'user': userSheet(b.dataset.id); break;
          case 'sw': if (k.indexOf('nhom.') === 0) await save({ nhom: { [k.slice(5)]: b.getAttribute('aria-checked') !== 'true' } }); else await save({ [k]: b.getAttribute('aria-checked') !== 'true' }); break;
          case 'bb': await save({ bb: D.types.filter(t => (t.id === k) !== bbOn(t)).map(t => t.id) }); break;
          case 'viec': if (await window.ask({ t: 'Đóng việc này?', d: 'Đánh dấu đã xong thay cho nhân viên.', ok: 'Đã xong' })) { await J('/api/line/viec', { id: +b.dataset.id }); await nkLoad(DAY); } break;
          case 'token': { const t = S.body.querySelector('#ln5tok').value.trim(), s = S.body.querySelector('#ln5sec').value.trim(); if (!t && !s) return toast('Dán mã vào ô trước', 'err'); b.disabled = true; try { D = await J('/api/line/token', Object.assign({}, t ? { token: t } : {}, s ? { secret: s } : {})); draw(); toast('Đã nhận mã của bot ' + D.bot); } finally { b.disabled = false; } break; }
          case 'app': b.disabled = true; try { D = await J('/api/line/switch', { to: 'app' }); draw(); toast('Đã nối bot với app'); } finally { b.disabled = false; } break;
          case 'gas': if (await window.ask({ t: 'Trả bot về GAS?', d: 'App ngừng nhận tin LINE, GAS cũ trả lời lại mọi lệnh.', ok: 'Trả về GAS' })) { D = await J('/api/line/switch', { to: 'gas' }); draw(); toast('Đã trả bot về GAS'); } break;
        }
      } catch (er) { toast(er.message, 'err'); }
    });
    load().catch(e => { S.body.innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
  }
  window.LNB = { open };
})();
