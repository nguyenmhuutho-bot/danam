// Nhắc chấm công (4.76): script CVQL đọc trang phân ca MWG (dấu data-istimekeeping trên từng ô) rồi gửi ảnh chụp hôm nay lên đây.
// Mỗi ngày chấm 1 lần, tính theo ca ĐẦU TIÊN trong ngày; quá 30 phút chưa chấm thì nhắc đúng người (tối đa 2 lần, cách 25 phút) + báo quản lý 1 lần/người.
// Tiếp Đón: hệ thống tự chấm, bỏ qua. Không ghi vi phạm.
const CA = [450, 540, 720, 900, 1080, 1260], HET = [540, 720, 900, 1080, 1260, 1320];
export const TRE = 30, LAI = 25, LAN = 2;
const gio = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

/** Ai đã quá giờ mà chưa chấm. people [{u,name,bp,ca,ok}], m = phút trong ngày → [{u,name,k,vao}] */
export function chuaCham(people, m) {
  return (people || []).filter(p => !p.ok && !/tiếp đón/i.test(String(p.bp || '').normalize('NFC')) && p.ca && p.ca.length).map(p => {
    const k = Math.min(...p.ca), c = Math.max(...p.ca); return { u: p.u, name: p.name, k, vao: CA[k - 1], het: HET[c - 1] };
  }).filter(p => m >= p.vao + TRE && m < p.het);
}
/** st = sổ đã nhắc trong ngày {n:{mã:[ms,lần]}, q:{mã:1}} → ai cần nhắc, ai cần báo quản lý (có sửa st) */
export function canBao(ds, st, now) {
  const nv = ds.filter(p => { const x = st.n[p.u]; return !x || (x[1] < LAN && now - x[0] >= LAI * 60000); });
  const ql = ds.filter(p => !st.q[p.u]);
  nv.forEach(p => { st.n[p.u] = [now, ((st.n[p.u] || [])[1] || 0) + 1]; }); ql.forEach(p => { st.q[p.u] = 1; });
  return { nv, ql };
}

export function chamCong({ kvGet, kvSet, notify, nameOf, nowInfo_ }) {
  const cfg = async env => Object.assign({ mo: 0 }, (await kvGet(env, 'cham_cfg')) || {});
  return {
    cfg,
    async nhan(env, b) {
      const n = nowInfo_(), at = Date.now();
      if (b.day !== n.date) return { ok: true, skip: 'ngay' };
      const cu = (await kvGet(env, 'cham_ngay')) || {}, st = cu.d === n.date ? cu : { d: n.date, n: {}, q: {} };
      if (b.err || !Array.isArray(b.people) || !b.people.length) {
        if (!st.loi) { st.loi = 1; await kvSet(env, 'cham_ngay', st); await notify(env, { kind: 'cham', title: 'Không đọc được chấm công', body: 'Trang phân ca MWG không hiện dấu đã chấm như trước. Hôm nay tạm không nhắc được.', url: '/#tb', admin: true, staff: false }); }
        return { ok: true };
      }
      // Tính theo lúc script đọc bảng, không theo lúc nhận
      const doc = +b.at > at - 30 * 60000 && +b.at <= at ? +b.at : at, m = n.min - Math.round((at - doc) / 60000);
      const roi = new Set(((await kvGet(env, 'nv_nghi')) || []).map(x => x.ma));   // bạn đã nghỉ mà trang MWG còn tên
      const people = b.people.slice(0, 80).map(p => ({ u: String(p.u || '').replace(/\D/g, '').slice(0, 10), name: String(p.name || '').slice(0, 60), bp: String(p.bp || '').slice(0, 60), ok: p.ok ? 1 : 0, ca: (Array.isArray(p.ca) ? p.ca : []).map(Number).filter(c => c >= 1 && c <= 6) })).filter(p => p.u && !roi.has(p.u));
      if (st.at > doc) return { ok: true, skip: 'cu' };
      const nghi = {}; ((await env.DB.prepare("SELECT json_extract(c,'$[1]') n FROM rows WHERE sheet='Log' AND d=? AND json_extract(c,'$[2]')='nghi'").bind(n.date).all()).results || []).forEach(x => { nghi[x.n] = 1; });
      const nm = await nameOf(env), ten = p => nm(p.u) || p.name.trim().split(/\s+/).pop() || p.u;
      const tre = chuaCham(people, m).filter(p => !nghi[nm(p.u)]);
      st.at = doc; st.con = tre.map(p => p.u);
      st.da = people.filter(p => p.ok).map(ten);   // ai đã có dấu chấm (tên như trong tin), cho thẻ Thông báo của quản lý
      st.ca = Object.assign(st.ca || {}, Object.fromEntries(tre.map(p => [ten(p), [p.k, p.vao]])));
      const C = await cfg(env);
      // Cả nhóm từ 4 người mà chưa ai có dấu chấm: nhiều khả năng hệ thống chấm công chưa đồng bộ, chỉ báo quản lý
      const lo = tre.length >= 4 && !people.some(p => p.ok && !/tiếp đón/i.test(p.bp.normalize('NFC')));
      const { nv, ql } = canBao(tre, C.mo && !lo ? st : { n: {}, q: st.q }, at);
      await kvSet(env, 'cham_ngay', st);
      if (C.mo && !lo) for (const p of nv) {
        const a = nm(p.u); if (!a) continue;
        await notify(env, { kind: 'cham', title: 'Bạn chưa chấm công hôm nay', body: 'Ca ' + p.k + ' vào lúc ' + gio(p.vao) + ', tới ' + gio(m) + ' hệ thống chưa ghi nhận. Bạn chấm công ngay nhé.', url: '/#tb', admin: false, staff: [a], force: true, lap: 'cham:' + nowInfo_().date });
      }
      if (ql.length) await notify(env, {
        kind: 'cham', title: ql.length + ' bạn chưa chấm công', url: '/#tb', admin: true, staff: false,
        body: ql.map(p => ten(p) + ' · Ca ' + p.k + ' vào ' + gio(p.vao) + (C.mo && !lo && !nm(p.u) ? ' (chưa có tài khoản app, chưa nhắc được)' : '')).join('\n') +
          (lo ? '\nChưa ai có dấu chấm, có thể trang chưa cập nhật nên chưa nhắc nhân viên.' : C.mo ? '' : '\nĐang chạy thử, chưa nhắc nhân viên. Bật ở Menu › Cài đặt › CVQL.')
      });
      return { ok: true, tre: tre.length, nhac: C.mo && !lo ? nv.length : 0 };
    },
    /** Quản lý bấm Nhắc trên thẻ "N bạn chưa chấm công": bỏ qua bạn đã chấm, mỗi bạn cách 5 phút */
    async nhac(env, names, staff) {
      const n = nowInfo_(), cu = (await kvGet(env, 'cham_ngay')) || {}, st = cu.d === n.date ? cu : { d: n.date, n: {}, q: {} }, da = new Set(st.da || []); st.t = st.t || {};
      const L = [...new Set(names)].filter(x => staff.includes(x) && !da.has(x)), gui = L.filter(x => Date.now() - (st.t[x] || 0) >= 5 * 60000); let may = 0;
      gui.forEach(x => { st.t[x] = Date.now(); }); if (gui.length) await kvSet(env, 'cham_ngay', st);
      for (const a of gui) {
        const c = (st.ca || {})[a], r = await notify(env, { kind: 'cham', title: 'Bạn chưa chấm công hôm nay', body: (c ? 'Ca ' + c[0] + ' vào lúc ' + gio(c[1]) + '. ' : '') + 'Quản lý nhắc bạn kiểm tra và chấm công ngay nhé.', url: '/#tb', admin: false, staff: [a], force: true });
        if (r.sent) may++;
      }
      return { ok: true, nguoi: gui.length, may, cho: L.length - gui.length };
    }
  };
}
