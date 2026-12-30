/* VTB - CV QL (4.60.0; mục CV Vùng ở cvv.js): window.VTB = { open(id) }. Chỉ cấp 2. Máy chủ app/src/vtb.js (/api/vtb*).
   Nhờ DM (mở Google Form đã điền sẵn, người bấm Gửi) + đơn đang chờ DM · Mẫu BCNB (nhập ô, copy người nhận / tiêu đề / nội dung) · Đầu mối (DM nào lo việc gì, tỉnh nào, gọi / Zalo) · Tra cứu (link) · Cập nhật từ Sheet, Form.
   Mẫu, link, tên người của vùng đều từ máy chủ, không ghi ở đây. Dùng CSS qs- và nút bận của quyst.js. Lớp vt-. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = () => window.APP3, J = (p, d) => A().J(p, d), toast = (m, t) => window.toast && window.toast(m, t), run = (b, f) => window.QST.run(b, f);
  const V = { goi: '<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>', kho: '<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>', gio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', led: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>', hoi: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 17v.1"/>', kk: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4V3h6v1M9 12l2 2 4-4"/>', may: '<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M11 18h2"/>', cham: '<path d="M5 5h14v11H9l-4 4zM9 9h6M9 12h4"/>', giay: '<path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM14 3v5h5M9 13h6M9 17h6"/>', ra: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M4 12h11M11 8l4 4-4 4"/>', doi: '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', moi: '<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>', ngoai: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', cp: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', sua: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>' };
  const ic = k => V[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + V[k] + '</svg>' : A().ic(k);
  const fold = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const NG = [['Ca, nghỉ của quản lý', 'ca', 'violet'], ['Nghỉ việc', 'ra', 'red'], ['Thuyên chuyển', 'doi', 'teal'], ['Chi phí, hợp đồng', 'giay', 'amber']];
  const CSS = `<style data-keep id="vtcss">
.vt-tim{position:relative;margin-bottom:4px}.vt-tim .ic{position:absolute;left:14px;top:14px;width:20px;height:20px;color:var(--a-mut)}.vt-tim input.a3-in{padding-left:44px}
.vt-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px;padding:14px 6px 10px}.vt-g button{display:flex;flex-direction:column;align-items:center;gap:7px;min-height:90px;padding:4px 2px;font-size:12.5px;font-weight:700;line-height:1.25;text-align:center;color:var(--a-ink);border-radius:14px}.vt-w{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;flex:none;background:var(--tc-bg);color:var(--tc)}.vt-w .ic{width:23px;height:23px}.qs-g .vt-w{width:40px;height:40px;border-radius:13px}.qs-g .vt-w .ic{width:20px;height:20px}
.vt-h{display:flex;align-items:center;gap:8px;margin:18px 4px 8px;min-height:28px}.vt-h h3{flex:1;margin:0;font-size:16.5px;font-weight:800;color:var(--a-ink)}.vt-h button{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin:-8px 0;padding:0 8px;font-size:14px;font-weight:700;color:var(--a-mut)}.vt-h button .ic{width:18px;height:18px}
.qs-g>.ic{width:18px;height:18px;flex:none;color:var(--a-mut)}
.vt-cn{display:flex;align-items:center;gap:10px;margin:20px 4px 0;font-size:13px;color:var(--a-mut)}.vt-cn span{flex:1;line-height:1.4}.vt-cn .a3-btn .ic{width:18px;height:18px}
.vt-al{display:flex;gap:10px;border-radius:14px;padding:11px 13px;margin-top:8px;font-size:14px;font-weight:600;line-height:1.4;background:#FEF3C7;color:#78350F}.vt-al .ic{width:19px;height:19px;flex:none;margin-top:1px}html[data-theme=dark] .vt-al{background:#3A2A08;color:#FDE68A}
.vt-qd{padding:12px 16px}.vt-qd ul,.vt-dm ul{margin:0;padding-left:18px;font-size:14px;line-height:1.5;color:var(--a-ink2)}.vt-qd li+li,.vt-dm li+li{margin-top:4px}
.vt-f{margin-bottom:15px}.vt-f>label,.vt-lb{display:block;margin:0 2px 6px;font-size:14px;font-weight:700;color:var(--a-ink)}.vt-f label i{font-style:normal;font-size:12.5px;font-weight:600;color:var(--a-green);margin-left:7px}.vt-f label i.o{color:var(--a-mut)}
.vt-f input.a3-in,.vt-f textarea.a3-ta{display:block;box-sizing:border-box;min-width:0;max-width:100%}.vt-f input[type=date]{-webkit-appearance:none;appearance:none;text-align:left}.vt-f .er{border-color:var(--a-red)!important}
.vt-f .a3-chip{min-height:44px;text-align:center}.vt-f .er .a3-chip:not(.on){box-shadow:inset 0 0 0 1.5px var(--a-red)}.vt-f .a3-chip.on,.vt-ck.on .k{background:var(--a-navy);color:#fff}html[data-theme=dark] :is(.vt-f .a3-chip.on,.vt-ck.on .k){color:#0B1B3F}
.vt-ca{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}.vt-ca .a3-chip{padding:0;border-radius:14px}
.vt-p{background:var(--a-card);border-radius:18px;box-shadow:var(--a-sh);padding:12px;margin-bottom:8px}.vt-p .a3-chips{margin:9px 0 12px}.vt-p .a3-chip{background:var(--a-bg)}
.vt-lk{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 4px;font-size:14px;font-weight:700;color:var(--a-ink)}.vt-lk .ic{width:18px;height:18px}
.vt-pv{padding:14px 16px;color:var(--a-ink)}.vt-pv .nn{font-size:13.5px;line-height:1.5;color:var(--a-mut);white-space:pre-wrap;padding-bottom:10px;border-bottom:1px solid var(--a-line)}.vt-pv .tt{font-size:15px;font-weight:800;line-height:1.4;overflow-wrap:anywhere;padding:10px 0;border-bottom:1px solid var(--a-line)}.vt-pv .nd{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14.5px;line-height:1.6;padding-top:10px}.vt-pv em{font-style:normal;font-weight:700}.vt-pv mark{background:var(--a-rsoft);color:var(--a-red);font-weight:700;border-radius:6px;padding:1px 5px}
.vt-ft{position:sticky;bottom:calc(-30px - env(safe-area-inset-bottom));z-index:3;margin:16px -14px calc(-30px - env(safe-area-inset-bottom));padding:10px 14px calc(14px + env(safe-area-inset-bottom));background:var(--a-card);border-top:1px solid var(--a-line)}.vt-ft p{margin:0 0 8px;text-align:center;font-size:13.5px;font-weight:700;color:var(--a-green)}.vt-ft p.x{color:var(--a-red)}
.vt-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.vt-3 .a3-btn{padding:0 4px;gap:6px;font-size:14px;min-height:52px;white-space:nowrap}.vt-3 .a3-btn .ic{width:17px;height:17px}.vt-3 .a3-btn.ok{background:var(--a-gsoft);color:var(--a-green)}.vt-2{display:flex;gap:10px;margin-top:4px}.vt-2 .a3-btn{flex:1;white-space:nowrap;padding:0 8px}@media(max-width:380px){.vt-3 .a3-btn:not(.ok) .ic{display:none}}
.vt-dai{padding:11px 0;font-size:14.5px;line-height:1.5;color:var(--a-ink);white-space:pre-wrap;overflow-wrap:anywhere}.vt-dai span{display:block;margin-bottom:3px;font-size:13px;color:var(--a-mut)}*+.vt-dai{border-top:1px solid var(--a-line)}
.vt-dn{display:flex;gap:10px;align-items:center;padding:12px 14px;background:var(--a-bg)}.vt-dn b{flex:none;font-size:15px;font-weight:800}.vt-dn input.a3-in{min-width:0}.vt-dm{padding:12px 16px}.vt-dm+.vt-dm{border-top:1px solid var(--a-line)}.vt-dm>b{display:block;margin-bottom:5px;font-size:14.5px;font-weight:700}
.vt-dh{display:flex;align-items:center;gap:8px;padding:12px 14px 12px 16px;background:var(--a-bg)}.vt-dh>span{flex:1;min-width:0;font-size:13px;line-height:1.4;color:var(--a-mut)}.vt-dh>span>b{display:block;font-size:16px;font-weight:800;color:var(--a-ink)}.vt-dh .a3-btn{flex:none}.vt-dh .a3-btn .ic{width:17px;height:17px}.vt-dh.me{background:var(--a-navy)}.vt-dh.me>span{color:#E8C873}.vt-dh.me>span>b{color:#fff}html[data-theme=dark] .vt-dh.me{background:var(--a-bg)}
.vt-so{display:flex;gap:8px;padding:10px 14px;border-bottom:1px solid var(--a-line)}.vt-so input{flex:1;min-width:0}.vt-tb{display:grid;grid-template-columns:1fr 1fr}.vt-tb>div{padding:12px 16px;font-size:14.5px;line-height:1.9;color:var(--a-ink2)}.vt-tb>div+div{border-left:1px solid var(--a-line)}.vt-tb b{display:block;color:var(--a-ink)}.vt-tb .t{font-weight:800;color:var(--a-ink)}.vt-tb .t::after{content:' (mình)';font-weight:600;color:var(--a-mut)}
.vt-g button small,.qs-t small.dm{font-size:12px;font-weight:600;color:var(--a-mut)}.vt-g button small{margin-top:-5px}
.vt-ck{display:flex;gap:12px;width:100%;padding:13px 14px;text-align:left;color:var(--a-ink)}.vt-ck+.vt-ck{border-top:1px solid var(--a-line)}.vt-ck .k{width:26px;height:26px;flex:none;border-radius:9px;box-shadow:inset 0 0 0 2px #B8C0CF;display:grid;place-items:center;color:transparent}.vt-ck.on .k{box-shadow:none}.vt-ck .k .ic{width:16px;height:16px;stroke-width:3}.vt-ck .t{flex:1;min-width:0;font-size:14px;line-height:1.45}.vt-ck .t>b{display:block;font-size:15px;font-weight:800}.vt-ck .t span{display:block;margin-top:6px;font-weight:600;color:var(--a-mut)}.vt-ck .t :is(del,ins){display:block;white-space:pre-wrap;overflow-wrap:anywhere;text-decoration:none}.vt-ck del{color:var(--a-red)}.vt-ck ins{color:var(--a-green)}
.vt-dg{display:flex;gap:8px;padding:0 16px 12px}.vt-dg .a3-btn{flex:1}.vt-dg .a3-btn .ic{width:17px;height:17px}.qs-g+.vt-dg{margin-top:-4px}.vt-dg+.qs-g{border-top:1px solid var(--a-line)}
.vt-x{margin:0 4px;font-size:14px;line-height:1.5;color:var(--a-mut)}
@media(min-width:672px){.vt-ft{bottom:-24px;margin:16px -22px -24px;padding:12px 22px 16px}}
</style>`;
  const css = () => { window.QST.css(); if (!document.getElementById('vtcss')) document.head.insertAdjacentHTML('beforeend', CSS); };
  const sheet = (title, html, onClose) => { css(); return A().sheet({ title, onClose, html: '<div class="vt-b">' + (html || '<div class="sk" style="height:260px"></div>') + '</div>', full: false }); };
  const mau = k => { const c = A().T('', '', '', k); return ' style="--tc:' + c.c + ';--tc-bg:' + c.bg + '"'; };
  const h3 = (t, r) => '<div class="vt-h"><h3>' + t + '</h3>' + (r || '') + '</div>';

  /* ---------- ngày giờ ---------- */
  const vn = ms => new Date(ms + 7 * 36e5).toISOString(), nay = () => vn(Date.now()).slice(0, 10), TH = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const thu = d => new Date(d + 'T00:00:00Z').getUTCDay(), cong = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), dmy = d => d.split('-').reverse().join('/'), ngayT = d => dmy(d) + ' (' + TH[thu(d)] + ')';
  const LE = ['01-01', '04-30', '05-01', '09-02'], LE2 = ['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-04-16'];   // LE2: Tết, Giỗ Tổ 2027 (sang năm mới thêm)
  const laLe = d => LE.indexOf(d.slice(5)) >= 0 || LE2.indexOf(d) >= 0;
  const loai = (a, b) => { let r = 'Ngày thường'; for (let d = a, i = 0; i < 31 && d <= (b && b > a ? b : a); i++, d = cong(d, 1)) { if (laLe(d)) return 'Lễ'; if (thu(d) === 0 || thu(d) === 6) r = 'T7/CN'; } return r; };
  const gio = t => { const s = vn(t); return s.slice(11, 16) + ' ' + s.slice(8, 10) + '/' + s.slice(5, 7); };
  const lau = t => { const h = Math.floor((Date.now() - t) / 36e5); return h < 1 ? 'vừa gửi' : h < 24 ? h + ' giờ' : Math.floor(h / 24) + ' ngày'; };

  /* ---------- dữ liệu ---------- */
  let D = null, T = 4, cvLoi = '', Q = '', MAIN = null, VAL = {}, moKq = false;
  const lsK = () => 'vtb_me:' + ((window.ME || {}).name || ''), meL = () => { try { return JSON.parse(localStorage.getItem(lsK()) || '{}') || {}; } catch (e) { return {}; } };
  const nho = (k, v) => { const o = meL(); o[k] = v; try { localStorage.setItem(lsK(), JSON.stringify(o)); } catch (e) { } };
  function tuDien(f) {
    const m = f.me, d = D.dien, l = meL(); if (!m) return f.v || '';
    return m === 'toi' ? l.toi || (d.ma ? d.ma + ' - ' + d.ten.toUpperCase() : '') : m === 'st' ? l.st || D.st || '' : m === 'nay' ? nay() : m === 'ma' || m === 'ten' ? l[m] || d[m] || '' : d[m] || '';
  }
  const GHI = { toi: 'tự điền', st: 'tự điền', ma: 'tự điền', ten: 'tự điền', ms: 'tự điền', cv: 'tự điền', nay: 'hôm nay', dk: 'từ Số liệu', nh: 'từ Số liệu' };
  function val(m) {
    if (!VAL[m.id]) VAL[m.id] = {}; const v = VAL[m.id];
    m.f.forEach(f => { if (v[f.k] === undefined) v[f.k] = f.t === 'nguoi' ? [{ n: '', r: 'Trưởng ca', c: '' }] : f.t === 'nhieu' ? [] : tuDien(f); }); return v;
  }
  const hien = (m, v) => m.f.filter(f => !f.khi || v[f.khi.k] === f.khi.v);
  /** Giá trị 1 ô viết ra chữ trong mẫu ('' = còn thiếu) */
  function ra(f, v) {
    const x = v[f.k];
    if (f.t === 'ngay') return x ? ngayT(x) : '';
    if (f.t === 'nguoi') return x.length && x.every(p => p.n.trim() && p.c) ? x.map(p => p.n.trim() + ' (' + p.r + ') - ca ' + p.c).join('\n    ') : '';
    if (f.t === 'nhieu') return f.ban ? x.map(t => '- ' + t + ' (' + (v.sb || '?') + ' bản)').join('\n') : x.join(', ');
    if (f.t === 'ca') return x;
    if (f.k === 'top') return x === 'Có' ? 'Top 35%' + (v.loai ? ', ' + (v.loai === 'T7/CN' ? v.loai : v.loai.toLowerCase()) : '') : x ? 'Không thuộc top 35%' : '';
    return String(x == null ? '' : x).trim();
  }
  const thieu = m => { const v = val(m); return hien(m, v).filter(f => !f.o_ && !ra(f, v)); };
  /** Ghép ô nhập vào mẫu. Dòng có ô không dùng (ẩn, hoặc để trống mà không bắt buộc) thì bỏ cả dòng. */
  function dien(m, t, html) {
    const v = val(m), H = hien(m, v);
    return String(t).split('\n').map(l => {
      let bo = false; const o = (html ? esc(l) : l).replace(/\{(\w+)\}/g, (_, k) => { const f = H.find(x => x.k === k); if (!f) { bo = true; return ''; } const r = ra(f, v); if (r) return html ? '<em>' + esc(r) + '</em>' : r; if (f.o_) bo = true; return html ? '<mark>' + esc(f.l) + '</mark>' : '[' + f.l + ']'; });
      return bo ? null : o;
    }).filter(x => x !== null).join('\n');
  }
  /** Lời nhắc dưới từng ô: f.cb do mẫu khai (phep, ct, k36, led, duyet) */
  function canh(f, v) {
    const x = v[f.k], o = []; if (!x || !x.length) return '';
    if (f.cb === 'phep') {
      const n = Math.round((Date.parse(x) - Date.parse(nay())) / 864e5), l = v.loai;
      if (n < 0) o.push('Ngày này đã qua, kiểm tra lại.'); else if (n < 2) o.push('Gửi trễ: phải gửi trước ngày nghỉ ít nhất 2 ngày.');
      if (l && l !== 'Ngày thường') o.push('Rơi vào ' + (l === 'Lễ' ? 'ngày lễ' : 'T7, CN') + ': RSM duyệt riêng, phải đạt top 35% hoặc bất khả kháng.');
    }
    if (f.cb === 'ct' && loai(x) !== 'T7/CN') o.push('Ngày này không phải T7 hoặc CN.');
    if (f.cb === 'k36' && Date.parse(x + 'T23:59:00+07:00') - Date.now() < 36 * 36e5) o.push('Chưa đủ 36 tiếng từ bây giờ, DM không khai báo được.');
    if (f.cb === 'led' && !/^[A-Z]{2}\d{4}$/.test(x.trim())) o.push('Mã LED gồm 2 chữ in hoa và 4 số, VD: DO0006.');
    if (f.cb === 'duyet' && /^chưa/i.test(x)) o.push('QL phải duyệt lần 1 trước, chưa duyệt thì RSM trả lại.');
    return o.map(t => '<div class="vt-al">' + ic('alert') + '<span>' + t + '</span></div>').join('');
  }

  /* ---------- ô nhập (dùng chung cho Nhờ DM và Mẫu BCNB) ---------- */
  function oHtml(m, f, v, loi) {
    const x = v[f.k], er = loi && !f.o_ && !ra(f, v) ? ' er' : '', id = 'vt_' + f.k, tuD = f.me && GHI[f.me] && tuDien(f), don = !f.t || f.t === 'ngay' || f.t === 'area';
    const chip = (d, t, on, l) => '<button type="button" class="a3-chip' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '" ' + d + ' data-v="' + esc(t) + '">' + esc(l || t) + '</button>';
    let h = '<div class="vt-f" data-o="' + f.k + '"><label' + (don ? ' for="' + id + '"' : '') + '>' + esc(f.l) + (tuD ? '<i>' + GHI[f.me] + '</i>' : f.k === 'loai' ? '<i>tự nhận theo ngày</i>' : f.o_ ? '<i class="o">không bắt buộc</i>' : '') + '</label>';
    const ca = (d, s) => '<div class="vt-ca' + er + '">' + [1, 2, 3, 4, 5, 6].map(c => chip(d, String(c), s.indexOf(c) >= 0)).join('') + '</div>';
    if (f.t === 'chon') h += '<div class="a3-chips' + er + '">' + f.o.map(t => chip('data-vt="chon" data-k="' + f.k + '"', t, x === t)).join('') + '</div>';
    else if (f.t === 'nhieu') h += '<div class="a3-chips' + er + '">' + f.o.map(t => chip('data-vt="nhieu" data-k="' + f.k + '"', t, x.indexOf(t) >= 0)).join('') + '</div>';
    else if (f.t === 'ca') h += ca('data-vt="ca" data-k="' + f.k + '"', x);
    else if (f.t === 'nguoi') h += x.map((p, i) => '<div class="vt-p"><input class="a3-in' + (er && !p.n.trim() ? ' er' : '') + '" data-p="' + i + '" list="vtNv" autocomplete="off" value="' + esc(p.n) + '" placeholder="Mã - họ tên" aria-label="Người hỗ trợ ' + (i + 1) + '"><div class="a3-chips">' + ['Trưởng ca', 'QL', 'NV ủy quyền'].map(r => chip('data-vt="pr" data-i="' + i + '"', r, p.r === r)).join('') + '</div><div class="vt-lb">Ca hỗ trợ</div>' + ca('data-vt="pc" data-i="' + i + '"', p.c) + (x.length > 1 ? '<button type="button" class="vt-lk" data-vt="px" data-i="' + i + '">Bỏ người này</button>' : '') + '</div>').join('') + '<button type="button" class="vt-lk" data-vt="them">' + ic('plus') + 'Thêm người hỗ trợ</button>';
    else if (f.t === 'area') h += '<textarea class="a3-ta' + er + '" id="' + id + '" data-k="' + f.k + '" rows="2" placeholder="' + esc(f.ph || '') + '">' + esc(x) + '</textarea>';
    else h += '<input class="a3-in' + er + '" id="' + id + '" data-k="' + f.k + '" autocomplete="off"' + (f.t === 'ngay' ? ' type="date"' : '') + (f.n ? ' inputmode="numeric"' : '') + (f.nv ? ' list="' + (m.viec ? 'vtMa' : 'vtNv') + '"' : '') + ' value="' + esc(x) + '" placeholder="' + esc(f.ph || '') + '">';
    return h + '<div data-al="' + f.k + '">' + canh(f, v) + '</div></div>';
  }
  const dsNv = () => '<datalist id="vtNv">' + D.nv.map(x => '<option value="' + esc(x) + '">').join('') + '</datalist><datalist id="vtMa">' + D.nv.map(x => '<option value="' + esc(x.split(' - ')[0]) + '">' + esc(x.split(' - ').slice(1).join(' - ')) + '</option>').join('') + '</datalist>';
  const qdHtml = (m, t) => m.qd.length ? h3(t) + '<div class="qs-c vt-qd"><ul>' + m.qd.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
  const chep = async t => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); const r = document.execCommand('copy'); a.remove(); return r; } };

  /* ---------- đầu mối liên hệ ---------- */
  const TINH = 'da nang', moi = () => D.dmoi || null, daMo = () => !!moi() && nay() >= (moi().tu || ''), tuN = () => moi() && !daMo() ? 'từ ' + dmy(moi().tu) : '';
  const soOf = t => (D.sdt || {})[fold(t)] || '', cuaMinh = () => moi() && moi().nguoi.find(p => p.tinh.some(t => fold(t) === TINH));
  /** Tên việc / mẫu trong app → chữ phải có trong việc phụ trách của sheet. Không có luật, hoặc 2 người cùng khớp thì để trống, không đoán. */
  const LUAT = [[/^tao lenh chuyen kho/, /lenh chuyen kho/], [/gio cong/, /xac nhan cong/], [/kiem ke/, /kiem ke/], [/tu led/, /tu led/], [/^duyet chung tu/, /^chung tu/], [/hop dong mua ban/, /hop dong mua ban/], [/nghi phep/, /xu ly phep/], [/chuyen (shop|sieu thi)/, /thuyen chuyen/]];
  function dauMoi(m) {
    const l = moi() && LUAT.find(x => x[0].test(fold(m.n))); if (!l) return null; const R = [], co = n => n[1].filter(v => l[1].test(fold(v)));
    moi().nguoi.forEach(p => { const v = p.nhom.flatMap(co); if (v.length) R.push({ ten: p.ten, v: v[0] }); });
    const c = moi().chung.flatMap(co), t = cuaMinh(); if (c.length && t) R.push({ ten: t.ten, v: c[0] });
    return R.length && R.every(x => x.ten === R[0].ten) ? R[0] : null;
  }
  const goiHtml = t => { const s = soOf(t); return s ? '<button type="button" class="a3-btn sm" data-goi="tel:' + s + '" aria-label="Gọi ' + esc(t) + '">' + ic('goi') + 'Gọi</button><button type="button" class="a3-btn sm sec" data-goi="https://zalo.me/' + s + '" aria-label="Zalo ' + esc(t) + '">Zalo</button>' : ''; };
  const goi = e => { const b = e.target.closest('[data-goi]'); if (!b) return false; const u = b.dataset.goi; if (/^tel:/.test(u)) location.href = u; else moLink(u); return true; };
  const dmDong = m => { const x = dauMoi(m); return x ? '<div class="qs-c"><div class="vt-dh"><span><b>Đầu mối: ' + esc(x.ten) + '</b>' + esc([x.v, tuN()].filter(Boolean).join(', ')) + '</span>' + goiHtml(x.ten) + '</div></div>' : ''; };
  const dmNho = m => { const x = dauMoi(m); return x ? x.ten : ''; };

  /** Màn nhập của 1 việc / 1 mẫu */
  function nhap(m) {
    const viec = !!m.viec, s = sheet(m.n), B = s.body.querySelector('.vt-b'), cp = {}; let loi = false;
    const ft = () => {
      const n = thieu(m).length;
      return viec ? '<p class="' + (n ? 'x' : '') + '">' + (n ? 'Còn ' + n + ' ô chưa nhập' : 'Mở form rồi bấm Tiếp, Gửi là xong') + '</p><button type="button" class="a3-btn" data-vt="form">' + ic('ngoai') + 'Mở form đã điền sẵn</button>'
        : '<p class="' + (n ? 'x' : '') + '">' + (n ? 'Còn thiếu ' + n + ' ô, đang tô đỏ trong nội dung' : 'Đủ thông tin, copy từng phần sang BCNB') + '</p><div class="vt-3">' + [['nn', 'Người nhận'], ['td', 'Tiêu đề'], ['nd', 'Nội dung']].map(b => '<button type="button" class="a3-btn' + (cp[b[0]] ? ' ok' : '') + '" data-vt="cp" data-c="' + b[0] + '">' + ic(cp[b[0]] ? 'check' : 'cp') + b[1] + '</button>').join('') + '</div>';
    };
    const pv = () => '<div class="nn">' + esc(m.nn) + '</div><div class="tt">' + dien(m, m.td, true) + '</div><div class="nd">' + dien(m, m.nd, true) + '</div>';
    const draw = () => {
      const v = val(m), y = s.body.scrollTop;
      B.innerHTML = dmDong(m) + qdHtml(m, viec ? 'Lưu ý' : 'Quy định') + h3('Nhập thông tin') + hien(m, v).map(f => oHtml(m, f, v, loi)).join('') + (viec ? '' : h3('Xem trước', '<button type="button" data-vt="sua">' + ic('sua') + 'Sửa mẫu</button>') + '<div class="qs-c vt-pv" id="vtPv">' + pv() + '</div>') + dsNv() + '<div class="vt-ft">' + ft() + '</div>';
      s.body.scrollTop = y;
    };
    const nhe = () => { Object.keys(cp).forEach(k => delete cp[k]); const p = B.querySelector('#vtPv'); if (p) p.innerHTML = pv(); B.querySelector('.vt-ft').innerHTML = ft(); };
    const lai = () => { Object.keys(cp).forEach(k => delete cp[k]); draw(); };
    const sot = L => { loi = true; draw(); const e = B.querySelector('[data-o="' + L[0].k + '"]'); if (e) e.scrollIntoView({ block: 'center' }); toast('Còn thiếu: ' + L[0].l, 'err'); };
    const tg = (x, c) => x.indexOf(c) >= 0 ? x.replace(c, '') : (x + c).split('').sort().join('');
    s.body.addEventListener('input', e => {
      const t = e.target, v = val(m); if (t.dataset.p) v.ht ? v.ht[+t.dataset.p].n = t.value : nguoiF(v)[+t.dataset.p].n = t.value;
      else if (t.dataset.k) {
        const k = t.dataset.k, f = m.f.find(x => x.k === k); v[k] = t.value;
        if (['toi', 'st', 'ma', 'ten'].indexOf(f.me) >= 0 && t.value.trim()) nho(f.me, t.value.trim());
        if ((k === 'ngay' || k === 'den') && 'loai' in v && v.ngay) { v.loai = loai(v.ngay, v.den); return lai(); }
        const al = B.querySelector('[data-al="' + k + '"]'); if (al) al.innerHTML = canh(f, v);
      } else return;
      if (t.value) t.classList.remove('er'); nhe();
    });
    const nguoiF = v => v[m.f.find(f => f.t === 'nguoi').k];
    s.body.addEventListener('click', async e => {
      if (goi(e)) return; const b = e.target.closest('[data-vt]'); if (!b) return; const a = b.dataset.vt, k = b.dataset.k, x = b.dataset.v, i = +b.dataset.i, v = val(m);
      if (a === 'chon') { v[k] = v[k] === x && m.f.find(f => f.k === k).o_ ? '' : x; return lai(); }
      if (a === 'nhieu') { v[k] = v[k].indexOf(x) >= 0 ? v[k].filter(t => t !== x) : m.f.find(f => f.k === k).o.filter(t => t === x || v[k].indexOf(t) >= 0); return lai(); }
      if (a === 'ca') { v[k] = tg(v[k], x); return lai(); }
      if (a === 'pr') { nguoiF(v)[i].r = x; return lai(); } if (a === 'pc') { nguoiF(v)[i].c = tg(nguoiF(v)[i].c, x); return lai(); }
      if (a === 'px') { nguoiF(v).splice(i, 1); return lai(); } if (a === 'them') { nguoiF(v).push({ n: '', r: 'QL', c: '' }); return lai(); }
      if (a === 'sua') return suaMau(m, lai);
      if (a === 'form') { const L = thieu(m); if (L.length) return sot(L); moLink(linkForm(m)); return; }
      if (a === 'cp') {
        const c = b.dataset.c, L = c === 'nn' ? [] : thieu(m).filter(f => c === 'nd' || m.td.indexOf('{' + f.k + '}') >= 0); if (L.length) return sot(L);
        if (!await chep(c === 'nn' ? m.nn : dien(m, m[c]))) return toast('Máy không cho copy', 'err');
        cp[c] = 1; B.querySelector('.vt-ft').innerHTML = ft(); toast('Đã copy ' + { nn: 'người nhận', td: 'tiêu đề', nd: 'nội dung' }[c]);
      }
    });
    draw();
  }
  const moLink = u => { if (/^https:\/\//.test(u || '')) window.open(u, '_blank', 'noopener'); };
  function linkForm(m) {
    const v = val(m), P = [['usp', 'pp_url'], ['entry.' + D.form.e, D.form.o[m.gk] || m.n]];
    m.f.forEach(f => { const x = v[f.k]; if (!x || !x.length) return; if (f.t === 'ca') x.split('').forEach(c => P.push(['entry.' + f.e, 'Ca ' + c])); else if (f.t === 'nhieu') x.forEach(c => P.push(['entry.' + f.e, c])); else P.push(['entry.' + f.e, String(x).trim()]); });
    return D.form.url + '?' + P.map(p => p[0] + '=' + encodeURIComponent(p[1])).join('&');
  }

  /* ---------- sửa mẫu ---------- */
  function suaMau(m, after) {
    const nhan = t => String(t).replace(/\{(\w+)\}/g, (_, k) => { const f = m.f.find(x => x.k === k); return '{' + (f ? f.l : k) + '}'; }), o = (k, l, r, v) => '<div class="vt-f"><label for="vs_' + k + '">' + l + '</label><textarea class="a3-ta" id="vs_' + k + '" rows="' + r + '">' + esc(v) + '</textarea></div>';
    const s = sheet('Sửa mẫu', o('nn', 'Người nhận', 4, m.nn) + o('qd', 'Quy định, mỗi dòng 1 ý', 4, m.qd.join('\n')) + o('td', 'Tiêu đề', 2, nhan(m.td)) + o('nd', 'Nội dung', 14, nhan(m.nd)) + '<p class="vt-x">Chữ trong ngoặc nhọn là ô nhập, VD {' + esc((m.f[0] || {}).l || 'Tên ô') + '}. Gõ {Tên ô mới} thì app thêm ô đó vào phần nhập.</p><div class="vt-ft"><button type="button" class="a3-btn" data-vt="luu">Lưu mẫu</button></div>');
    s.body.addEventListener('click', e => { const b = e.target.closest('[data-vt=luu]'); if (!b) return; const q = k => s.body.querySelector('#vs_' + k).value; run(b, async () => { const r = await J('/api/vtb/mau', { id: m.id, nn: q('nn'), qd: q('qd'), td: q('td'), nd: q('nd') }); Object.assign(m, r.mau); s.close(); toast('Đã lưu mẫu'); after(); }); });
  }

  /* ---------- đơn gửi DM ---------- */
  const STT = { cho: ['Chờ DM', ''], dang: ['Đang xử lý', ''], tl: ['Đã trả lời', ''], tu: ['Từ chối', 'r'], xong: ['Hoàn tất', 'g'] }, laCho = x => (x.st === 'cho' || x.st === 'dang') && !x.ngoai && !x.dg, DG = { xong: ['Đã xử lý', 'g'], huy: ['Đã huỷ', ''] }, laTl = x => (x.st === 'tl' || x.st === 'tu') && !x.ngoai && !x.dg;
  /** Trạng thái hiện ra: DM đã Hoàn tất thì theo DM, còn lại theo lựa chọn của quản lý */
  const dgOf = x => x.dg && x.st !== 'xong' ? DG[x.dg.k] : null;
  const dgNut = x => '<div class="vt-dg"><button type="button" class="a3-btn sm sec" data-vt="dong" data-k="xong" data-id="' + esc(x.id) + '">' + ic('check') + 'Đã xử lý</button><button type="button" class="a3-btn sm sec" data-vt="dong" data-k="huy" data-id="' + esc(x.id) + '">Huỷ yêu cầu</button></div>';
  const dong = async (id, k) => { D.kq = await J('/api/vtb/kqdong', { id, k }); veTh(); if (A().ov) A().ov(); toast(k ? DG[k][0] + ', chuyển xuống mục Đã xong' : 'Đã mở lại yêu cầu'); };
  const kqR = x => { const c = laCho(x), p = c ? [(x.st === 'dang' ? 'Đang xử lý ' : 'Chờ ') + lau(x.t), x.tre ? 'r' : ''] : x.ngoai && (x.st === 'cho' || x.st === 'dang') ? ['Shop khác gửi', ''] : dgOf(x) || STT[x.st]; return '<button type="button" class="qs-g" data-vt="kq" data-id="' + esc(x.id) + '"><span class="qs-t"><b>' + esc(x.viec) + '</b><small>' + esc([x.mt, 'gửi ' + gio(x.t), x.dm].filter(Boolean).join(' · ')) + '</small>' + (x.ph ? '<small style="color:var(--a-ink)">DM ghi: ' + esc(x.ph) + '</small>' : '') + '</span><span class="qs-p ' + p[1] + '">' + esc(p[0]) + '</span></button>'; };
  function kqHtml() {
    const K = D.kq, c = K.ds.filter(laCho).sort((a, b) => a.t - b.t), gan = Date.now() - 14 * 864e5, tl = K.ds.filter(x => laTl(x) && x.t > gan), con = K.ds.filter(x => c.indexOf(x) < 0 && tl.indexOf(x) < 0), ST = { cho: 1 };
    let h = '<div id="vtKq">' + h3('Yêu cầu đã gửi', '<button type="button" data-vt="kqlai">' + ic('moi') + 'Xem mới</button>');
    if (K.err) h += '<div class="vt-al" style="margin:0 0 12px">' + ic('alert') + '<span>' + esc(K.err) + '</span></div>';
    if (c.length || tl.length) h += '<div class="qs-c">' + (c.length ? '<div class="qs-sub">Đang chờ DM</div>' + c.map(x => kqR(x) + dgNut(x)).join('') : '') + (tl.length ? '<div class="qs-sub">DM đã trả lời, xem còn phải làm gì</div>' + tl.map(x => kqR(x) + dgNut(x)).join('') : '') + '</div>';
    else if (!K.err) h += '<div class="qs-c"><div class="a3-empty">' + (K.at ? 'Không có yêu cầu nào đang chờ' : 'Chưa đọc bảng kết quả, bấm Xem mới') + '</div></div>';
    if (con.length) h += '<div class="qs-c"><button type="button" class="qs-g" data-vt="cu"><span class="qs-t"><b>Đã xong</b></span><span class="qs-p g">' + con.length + '</span></button>' + (moKq ? con.slice(0, 40).map(kqR).join('') : '') + '</div>';
    return h + '</div>';
  }
  function kqMo(id) {
    const x = D.kq.ds.find(y => y.id === id); if (!x) return toast('Không thấy yêu cầu này trong bảng kết quả', 'err');
    const c = laCho(x), w = D.viec.find(m => fold(D.form.o[m.gk] || m.n) === fold(x.viec)), kv = (a, b) => b.length > 45 && !/^https?:/.test(b) ? '<div class="vt-dai"><span>' + esc(a) + '</span>' + esc(b) + '</div>' : '<div class="qs-kv"><span>' + esc(a) + '</span><b>' + (/^https?:\/\/\S+$/.test(b) ? '<button type="button" class="vt-lk" style="min-height:44px;margin:-11px 0;padding:0" data-vt="lk" data-u="' + esc(b) + '">Mở link ' + ic('ngoai') + '</button>' : esc(b)) + '</b></div>';
    const s = sheet(x.viec, '<div class="qs-c" style="padding:6px 16px">' + kv('Trạng thái', x.ngoai && x.st === 'cho' ? 'Shop khác gửi, chờ DM' : dgOf(x) ? dgOf(x)[0] : STT[x.st][0] + (c ? ', ' + lau(x.t) : '')) + (dgOf(x) ? kv('Người đóng', x.dg.by + ', ' + gio(x.dg.at)) : '') + (x.ph ? kv('DM ghi', x.ph) : '') + (x.dm ? kv('DM', x.dm) : '') + kv('Gửi lúc', gio(x.t)) + (x.ten ? kv('Người gửi', x.ma + ' - ' + x.ten) : '') + '</div><div class="qs-c" style="padding:6px 16px">' + x.nd.map(n => kv(n[0], n[1])).join('') + '</div>' +
      (x.ngoai ? '' : '<div class="vt-2">' + (w ? '<button type="button" class="a3-btn sec" data-vt="lai">Gửi lại</button>' : '') + (c || x.st === 'tl' && !x.dg ? '<button type="button" class="a3-btn" data-vt="nhac">' + ic('cp') + 'Copy câu nhắc</button>' : '') + '</div>' + (c || laTl(x) ? '<div class="vt-dg" style="padding:10px 0 0">' + dgNut(x).replace(/^<div[^>]*>/, '') + '<p class="vt-x" style="margin-top:10px">Chỉ đóng trong app: thôi nhắc, thôi báo đỏ. Bảng của vùng không đổi.</p>' : dgOf(x) ? '<div class="vt-dg" style="padding:10px 0 0"><button type="button" class="a3-btn sec" data-vt="dong" data-k="" data-id="' + esc(x.id) + '">Mở lại yêu cầu</button></div>' : '')));
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-vt]'); if (!b) return; const a = b.dataset.vt; if (a === 'lk') return moLink(b.dataset.u); if (a === 'dong') return run(b, async () => { await dong(x.id, b.dataset.k); s.close(); });
      if (a === 'nhac') return toast(await chep('Dạ nhờ ' + (x.dm ? 'DM ' + x.dm : 'DM') + ' hỗ trợ giúp em yêu cầu này ạ:\n- Siêu thị: ' + (meL().st || D.st || D.dien.ms) + '\n- Việc: ' + x.viec + '\n' + x.nd.filter(n => !/^ma sieu thi/.test(fold(n[0]))).map(n => '- ' + n[0] + ': ' + n[1]).join('\n') + '\n- Gửi form lúc: ' + gio(x.t) + (x.ph ? '\n- DM đã ghi: ' + x.ph : '') + '\nEm cám ơn ạ.') ? 'Đã copy, dán vào LINE' : 'Máy không cho copy');
      if (a === 'lai') { napLai(w, x); s.close(); setTimeout(() => nhap(w), 460); }
    });
  }
  /** Điền lại ô của form từ đơn cũ: ghép tên cột trong bảng với câu hỏi theo số chữ trùng */
  function napLai(m, x) {
    VAL[m.id] = {}; const v = val(m), tu = s => fold(s).split(' ');
    m.f.forEach(f => {
      const a = tu(f.q || f.l); let hay = null, d = 0.65; x.nd.forEach(n => { const b = tu(n[0]), c = b.filter(w => a.indexOf(w) >= 0).length, y = c / Math.min(a.length, b.length) + c / 100; if (y > d) { d = y; hay = n[1]; } }); if (!hay) return;
      if (f.t === 'ngay') { const g = /(\d{2})\/(\d{2})\/(\d{4})/.exec(hay); if (g) v[f.k] = g[3] + '-' + g[2] + '-' + g[1]; }
      else if (f.t === 'ca') v[f.k] = (hay.match(/\d/g) || []).join(''); else if (f.t === 'nhieu') v[f.k] = f.o.filter(o => fold(hay).indexOf(fold(o)) >= 0); else if (f.t === 'chon') v[f.k] = f.o.find(o => fold(o) === fold(hay)) || ''; else v[f.k] = hay;
    });
  }

  /* ---------- màn chính ---------- */
  const lkR = x => '<button type="button" class="qs-g" data-vt="lk" data-u="' + esc(x.u) + '"><span class="qs-t"><b>' + esc(x.n) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span>' + ic('ngoai') + '</button>';
  const khop = (q, ...s) => { const f = ' ' + fold(s.join(' ')); return !q || q.split(' ').every(w => f.indexOf(' ' + w) >= 0); };
  const pViec = q => { const L = D.viec.filter(m => khop(q, m.n, m.t)); return L.length ? h3('Gửi yêu cầu cho DM') + '<div class="qs-c vt-g">' + L.map(m => '<button type="button" data-vt="viec" data-id="' + m.id + '"' + mau(m.c) + '><span class="vt-w">' + ic(m.i) + '</span>' + esc(m.t) + (dmNho(m) ? '<small>' + esc(dmNho(m)) + '</small>' : '') + '</button>').join('') + '</div>' + (tuN() && L.some(dmNho) ? '<p class="vt-x">Tên dưới mỗi việc là đầu mối ' + tuN() + '.</p>' : '') : ''; };
  const pMau = q => NG.map((g, i) => { const L = D.mau.filter(m => (m.g || 0) === i && khop(q, m.n, m.s, g[0])); return L.length ? h3(g[0]) + '<div class="qs-c">' + L.map(m => '<button type="button" class="qs-g" data-vt="mau" data-id="' + m.id + '"' + mau(g[2]) + '><span class="vt-w">' + ic(g[1]) + '</span><span class="qs-t"><b>' + esc(m.n) + '</b>' + (m.s ? '<small>' + esc(m.s) + '</small>' : '') + (dmNho(m) ? '<small class="dm">Đầu mối' + (tuN() ? ' ' + tuN() : '') + ': ' + esc(dmNho(m)) + '</small>' : '') + '</span>' + ic('chev') + '</button>').join('') + '</div>' : ''; }).join('');
  const pLk = q => ['Bảng hay xem', 'User phụ trách ngành hàng'].map((t, i) => { const L = D.lk.filter(x => (x.g || 0) === i && khop(q, x.n, x.s || '', t)); return L.length ? h3(t) + '<div class="qs-c">' + L.map(lkR).join('') + '</div>' : ''; }).join('');
  let moSo = '';
  const nhomH = L => L.map(n => '<div class="vt-dm"><b>' + esc(n[0]) + '</b><ul>' + n[1].map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></div>').join('');
  /** Thẻ 1 đầu mối: tên, dòng phụ, gọi / Zalo / nhập số, các nhóm việc */
  const dmThe = (p, phu, L, me) => '<div class="qs-c"><div class="vt-dh' + (me ? ' me' : '') + '"><span><b>' + esc(p.ten) + '</b>' + esc(phu) + '</span>' + (me ? goiHtml(p.ten) : goiHtml(p.ten) + '<button type="button" class="a3-btn sm sec" data-vt="so" data-nm="' + esc(p.ten) + '">' + (soOf(p.ten) ? 'Sửa số' : 'Nhập số') + '</button>') + '</div>' +
    (!me && moSo === p.ten ? '<div class="vt-so"><input class="a3-in" id="vtSo" type="tel" inputmode="tel" autocomplete="off" value="' + esc(soOf(p.ten)) + '" placeholder="Số điện thoại, Zalo" aria-label="Số điện thoại ' + esc(p.ten) + '"><button type="button" class="a3-btn sm" data-vt="soluu" data-nm="' + esc(p.ten) + '">Lưu</button></div>' : '') + nhomH(L) + '</div>';
  function pDmoi(q) {
    const M = moi(); if (!M) return q ? '' : '<div class="a3-empty">Chưa có danh sách đầu mối. Bấm Cập nhật rồi dán link Sheet đầu mối.</div>';
    const loc = (L, ...s) => L.map(n => [n[0], n[1].filter(v => khop(q, v, n[0], ...s))]).filter(n => n[1].length), t = cuaMinh(); let h = '';
    if (t) { const L = loc(M.chung, t.ten); if (L.length || !q) h += h3(q ? 'Đầu mối theo tỉnh' : 'DM của siêu thị mình') + dmThe(t, 'Phụ trách Đà Nẵng. Việc theo tỉnh hỏi người này:', L, 1); }
    const G = M.nguoi.map(p => { const L = loc(p.nhom, p.ten); return L.length || !q ? dmThe(p, p.tinh.join(', '), L) : ''; }).join(''); if (G) h += h3(q ? 'Đầu mối theo việc' : 'Ai lo việc gì') + G;
    if (!q && M.bang.length) h += h3('Bảng thi đua') + '<div class="qs-c vt-tb">' + M.bang.map(b => '<div><b>' + esc(b.ten) + '</b>' + b.tinh.map(x => '<div' + (fold(x) === TINH ? ' class="t"' : '') + '>' + esc(x) + '</div>').join('') + '</div>').join('') + '</div>';
    return h && (tuN() ? '<div class="vt-al" style="margin-bottom:4px">' + ic('alert') + '<span>Danh sách này áp dụng ' + tuN() + '. Trước ngày đó xem ở Tra cứu.</span></div>' : '') + h;
  }
  const pDm = q => { if (daMo()) return ''; const h = D.dm.map((d, i) => { const g = d.nhom.map(n => [n[0], n[1].filter(t => khop(q, t, n[0], D.ten[i] || ''))]).filter(n => n[1].length); return g.length ? '<div class="qs-c"><div class="vt-dn"><b>DM ' + (i + 1) + '</b><input class="a3-in" data-ten="' + i + '" value="' + esc(D.ten[i] || '') + '" placeholder="Nhập mã, tên DM" aria-label="Tên DM ' + (i + 1) + '"></div>' + g.map(n => '<div class="vt-dm"><b>' + esc(n[0]) + '</b><ul>' + n[1].map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></div>').join('') + '</div>' : ''; }).join(''); return h ? h3('DM nào phụ trách việc gì' + (moi() ? ' (tới hết ' + dmy(cong(moi().tu, -1)) + ')' : '')) + h : ''; };
  const cnHtml = () => '<div class="vt-cn"><span>' + (D.kt.n ? '<b style="color:var(--a-red)">Vùng vừa đổi ' + D.kt.n + ' chỗ</b>' : 'Mẫu và link cập nhật ' + (D.src.at ? dmy(vn(D.src.at).slice(0, 10)) : '')) + '</span><button type="button" class="a3-btn sm ' + (D.kt.n ? '' : 'sec') + '" data-vt="cn">' + ic('moi') + 'Cập nhật</button></div>';
  const cvHtml = () => cvLoi ? '<div class="a3-empty">' + esc(cvLoi) + '</div>' : window.CVV ? CVV.html('') : '<div class="sk" style="height:220px;margin-top:12px"></div>';
  /** Mục CV Vùng nằm ở cvv.js; trang lưu bản cũ chưa có file này thì nạp thêm */
  const cvNap = () => window.CVV ? Promise.resolve() : new Promise((ok, no) => { const x = document.createElement('script'); x.src = '/cvv.js?t=' + Date.now(); x.onload = () => window.CVV ? ok() : no(new Error('Mạng yếu, chưa tải được. Thử lại nhé.')); x.onerror = () => { x.remove(); no(new Error('Mạng yếu, chưa tải được. Thử lại nhé.')); }; document.head.appendChild(x); });
  const cvMo = s => cvNap().then(() => { CVV.gan({ esc, ic, J, toast, run, sheet, h3, moLink }, () => { if (MAIN !== s || !D) return; const so = s.body.querySelector('[data-vt=tab][data-i="4"]'); if (so) so.innerHTML = cvTen(); if (T === 4 || Q) veTh(); }); return CVV.mo(); }).catch(e => { cvLoi = e.message; if (MAIN === s && D && T === 4) veTh(); });
  const cvTen = () => 'CV Vùng' + (window.CVV && CVV.so() ? '<em>' + CVV.so() + '</em>' : '');
  function than() { const q = fold(Q); if (q) return (window.CVV ? CVV.html(q) : '') + pViec(q) + pMau(q) + pDmoi(q) + pLk(q) + pDm(q) || '<div class="a3-empty">Không có mục nào khớp</div>'; return T === 4 ? cvHtml() : T === 0 ? pViec('') + kqHtml() : T === 1 ? pMau('') : T === 2 ? pDmoi('') : pLk('') + pDm(''); }
  function ve() {
    if (!MAIN || !D) return; const B = MAIN.body.querySelector('.vt-b');
    if (!D.mau.length && !D.viec.length) { B.innerHTML = '<div class="a3-empty">Chưa có mẫu nào</div>' + cnHtml(); return; }
    B.innerHTML = '<div class="a3-seg vt-seg cv-seg">' + [[4, cvTen()], [0, 'Nhờ DM'], [1, 'Mẫu BCNB'], [2, 'Đầu mối'], [3, 'Tra cứu']].map(([i, t]) => '<button type="button" class="' + (i === T ? 'on' : '') + '" data-vt="tab" data-i="' + i + '">' + t + '</button>').join('') + '</div><div class="vt-tim">' + ic('tim') + '<input class="a3-in" id="vtQ" type="search" autocomplete="off" value="' + esc(Q) + '" placeholder="Tìm việc, mẫu, đầu mối, link" aria-label="Tìm việc, mẫu, đầu mối, link"></div><div id="vtTh">' + than() + '</div>' + cnHtml();
  }
  const veTh = () => { const h = MAIN && MAIN.body.querySelector('#vtTh'); if (h) h.innerHTML = than(); };
  async function tai() { D = await J('/api/vtb'); D.viec.forEach(m => { m.viec = 1; }); }
  function open(id) {
    T = id && id !== 'cv' ? 0 : 4; if (id === 'cv') id = ''; cvLoi = ''; Q = ''; moSo = ''; moKq = false; const s = MAIN = sheet('VTB - CV QL');
    s.body.addEventListener('input', e => {
      const t = e.target; if (t.id === 'vtQ') { Q = t.value; return veTh(); }
      if (t.dataset.ten) { const i = +t.dataset.ten; D.ten[i] = t.value; clearTimeout(t._h); t._h = setTimeout(() => J('/api/vtb/ten', { i, ten: t.value }).then(() => toast('Đã lưu tên DM ' + (i + 1)), er => toast(er.message, 'err')), 1200); }
    });
    s.body.addEventListener('click', e => {
      if (goi(e)) return; const cv = e.target.closest('[data-cv]'); if (cv) return CVV.click(cv); const b = e.target.closest('[data-vt]'); if (!b) return; const a = b.dataset.vt, x = b.dataset.id;
      if (a === 'so') { moSo = moSo === b.dataset.nm ? '' : b.dataset.nm; veTh(); const i = s.body.querySelector('#vtSo'); if (i) i.focus(); return; }
      if (a === 'soluu') return run(b, async () => { D.sdt = (await J('/api/vtb/sdt', { ten: b.dataset.nm, sdt: s.body.querySelector('#vtSo').value })).sdt; moSo = ''; veTh(); toast('Đã lưu số ' + b.dataset.nm); });
      if (a === 'tab') { T = +b.dataset.i; Q = ''; ve(); s.body.scrollTop = 0; } else if (a === 'viec') nhap(D.viec.find(m => m.id === x)); else if (a === 'mau') nhap(D.mau.find(m => m.id === x));
      else if (a === 'lk') moLink(b.dataset.u); else if (a === 'kq') kqMo(x); else if (a === 'cu') { moKq = !moKq; veTh(); }
      else if (a === 'dong') run(b, () => dong(x, b.dataset.k)); else if (a === 'kqlai') run(b, async () => { D.kq = await J('/api/vtb/kq', {}); veTh(); toast(D.kq.err ? 'Chưa đọc được bảng' : 'Đã xem mới'); }); else if (a === 'cn') capNhat();
    });
    tai().then(() => {
      ve(); cvMo(s); if (id && id !== 'kq') kqMo(id); else if (id) { const k = s.body.querySelector('#vtKq'); if (k) k.scrollIntoView(); }
      if (!D.kq.at || Date.now() - D.kq.at > 20 * 60000) J('/api/vtb/kq', {}).then(k => { if (MAIN !== s) return; D.kq = k; if (T === 0 && !Q) veTh(); }).catch(() => { });
      J('/api/vtb/kiem', {}).then(k => { if (MAIN !== s) return; D.kt = k; const c = s.body.querySelector('.vt-cn'); if (c && k.n) c.outerHTML = cnHtml(); }).catch(() => { });
    }).catch(e => { s.body.querySelector('.vt-b').innerHTML = '<div class="a3-empty">' + esc(e.message) + '</div>'; });
  }

  /* ---------- cập nhật từ Sheet, Form ---------- */
  function capNhat() {
    let R = null, on = {}; const s = sheet('Cập nhật mẫu và link'), B = s.body.querySelector('.vt-b'), L = { sheet: D.src.sheet || '', form: D.src.form || '', dm: D.src.dm || '' };
    const draw = () => {
      const n = R ? R.filter(x => on[x.id]).length : 0, o = (k, l) => '<div class="vt-f"><label for="vc_' + k + '">' + l + '</label><input class="a3-in" id="vc_' + k + '" data-l="' + k + '" type="url" autocomplete="off" value="' + esc(L[k]) + '"></div>';
      B.innerHTML = o('sheet', 'Link Sheet mẫu báo cáo') + o('form', 'Link Form nhờ DM') + o('dm', 'Link Sheet đầu mối liên hệ') +
        (!R ? '<p class="vt-x">Vùng đổi link thì dán link mới vào đây. App đọc lại và chỉ ra chỗ nào đổi, bạn bấm Áp dụng thì mới thay.</p>' : !R.length ? '<div class="a3-empty">Không có gì mới, app đang dùng đúng bản của vùng</div>' :
          h3(R.length + ' chỗ đổi') + '<div class="qs-c">' + R.map((x, i) => '<button type="button" class="vt-ck' + (on[x.id] ? ' on' : '') + '" role="checkbox" aria-checked="' + !!on[x.id] + '" data-vt="ck" data-i="' + i + '"><span class="k">' + ic('check') + '</span><span class="t"><b>' + esc(x.ten) + '</b>' + x.dong.map(d => '<span>' + esc(d[0]) + '</span>' + (d[1] ? '<del>' + esc(d[1]) + '</del>' : '') + (d[2] ? '<ins>' + esc(d[2]) + '</ins>' : '')).join('') + '</span></button>').join('') + '</div>') +
        (D.cu && !R ? '<button type="button" class="vt-lk" data-vt="lui">Trả lại bản trước lần cập nhật gần nhất</button>' : '') +
        '<div class="vt-ft">' + (R && R.length ? '<button type="button" class="a3-btn" data-vt="ap"' + (n ? '' : ' disabled') + '>Áp dụng ' + n + ' thay đổi</button>' : '<button type="button" class="a3-btn" data-vt="doc">Kiểm tra thay đổi</button>') + '</div>';
    };
    const xong = async t => { await tai(); s.close(); VAL = {}; ve(); toast(t); };
    s.body.addEventListener('input', e => { if (e.target.dataset.l) { L[e.target.dataset.l] = e.target.value.trim(); if (R) { R = null; const f = B.querySelector('.vt-ft'); f.innerHTML = '<button type="button" class="a3-btn" data-vt="doc">Kiểm tra thay đổi</button>'; } } });
    s.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-vt]'); if (!b) return; const a = b.dataset.vt;
      if (a === 'doc') return run(b, async () => { const t = b.innerHTML; b.textContent = 'Đang đọc…'; try { R = (await J('/api/vtb/doc', L)).ds; } finally { b.innerHTML = t; } on = {}; R.forEach(x => { on[x.id] = 1; }); D.kt = { n: 0 }; draw(); });
      if (a === 'ck') { const x = R[+b.dataset.i]; if (x.bat) return toast('Chỗ này phải đổi thì form mới gửi được'); on[x.id] = !on[x.id]; const y = s.body.scrollTop; draw(); s.body.scrollTop = y; return; }
      if (a === 'ap') return run(b, async () => { const r = await J('/api/vtb/apdung', Object.assign({ ids: R.filter(x => on[x.id]).map(x => x.id) }, L)); await xong('Đã thay ' + r.n + ' chỗ'); });
      if (a === 'lui' && await window.ask({ t: 'Trả lại bản trước?', d: 'Mẫu và link quay về như trước lần cập nhật gần nhất, kể cả chỗ bạn sửa tay sau đó.', ok: 'Trả lại' })) run(b, async () => { await J('/api/vtb/lui', {}); await xong('Đã trả lại bản trước'); });
    });
    draw();
  }
  window.VTB = { open };
})();
