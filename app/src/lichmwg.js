// Lịch tự cập nhật (4.111.0): máy chạy MWG đọc trang phân ca vài lần/ngày rồi để ở cvql_kho 'phanca' {store, updatedAt, days: {ngày: [{u, name, full, bp, ca}]}}
// (chỉ có người CÓ ca; ai vắng tên trong ngày đó = OFF). Cron 5 phút chép sang llv_mwg, ca nào đổi thì báo đúng bạn đó + quản lý.
// Giữ lịch cũ khi: ngày trống hết (trang chưa có ca), ngày mất quá nửa số người (đang xếp dở / trang tải thiếu), hoặc lịch trong app mới hơn lúc máy đọc.
import { appNameOf } from './lich.js';
import { dungLai } from './mwgds.js';
import { addDays_, nowInfo_ } from './gas/core.js';

const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const thu = d => DOW[new Date(d + 'T00:00:00Z').getUTCDay()] + ' ' + d.slice(8, 10) + '/' + d.slice(5, 7);
const caT = c => String(c || '').replace(/\D/g, '') || 'OFF';

/**
 * So bảng máy đọc với lịch đang có. cu = dòng llv_mwg [{day,user,name,full,dept,cas,at}] từ 7 ngày trước, roi = {mã: ngày nghỉ hẳn}.
 * → { ghi: [[day,user,name,full,dept,cas]], doi: [{d,u,name,tu,den}], giu: [ngày mất quá nửa], ds: [ngày đã đối chiếu], moi: có ngày / người mới }
 */
export function soLich(P, cu, nay, roi = {}) {
  const O = {}, ng = {}, out = { ghi: [], doi: [], giu: [], ds: [], moi: false };
  cu.forEach(r => { (O[r.day] = O[r.day] || {})[r.user] = r; ng[r.user] = [r.name, r.full, r.dept]; });
  const D = Object.keys(P.days || {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= nay).sort();
  D.forEach(d => P.days[d].forEach(p => { if (/^\d+$/.test(p.u)) ng[p.u] = [String(p.name || '').slice(0, 40), String(p.full || '').split(' - ')[0].trim().slice(0, 80), String(p.bp || '').slice(0, 60)]; }));
  D.forEach(d => {
    const o = O[d], R = Object.values(o || {}), M = {};
    P.days[d].forEach(p => { const c = [...new Set((p.ca || []).map(Number))].filter(x => x >= 1 && x <= 6).sort(); if (c.length && ng[p.u]) M[p.u] = c.join(','); });
    const n = Object.keys(M).length; if (!n) return;
    if (R.some(r => r.at >= P.updatedAt)) return;
    if (n * 2 < R.filter(r => r.cas).length) { out.giu.push(d); return; }
    out.ds.push(d);
    Object.keys(ng).forEach(u => {
      if (roi[u] && d >= roi[u] && !M[u]) return;
      const c = M[u] || '', x = o && o[u];
      if (x && x.cas === c) return;
      out.ghi.push([d, u, ng[u][0], ng[u][1], ng[u][2], c]);
      if (!x) out.moi = true;
      if (o && (x || c)) out.doi.push({ d, u, name: ng[u][0], tu: x ? x.cas : '', den: c });
    });
  });
  return out;
}

export function lichMwg({ kvGet, kvSet, notify, staffNames, PC }) {
  /** Đổi ca → phần Leader đi theo ca. doi = [{d,u,name,tu,den}] */
  const theoCa = async (env, doi) => { const N = await staffNames(env), ma = await kvGet(env, 'ma_nv'); return PC._doiCa(env, doi.map(x => ({ d: x.d, n: appNameOf(N, x.u, x.name, ma), tu: x.tu || '', den: x.den || '' }))); };
  return {
    /** Lịch gửi tay (/api/lich/import): cu = dòng llv_mwg trước khi ghi, rows = [[day,user,name,full,dept,cas]]. truoc = PC._luu gọi trước khi ghi */
    _tay: async (env, cu, rows, truoc) => {
      const O = {}, nay = nowInfo_().date; cu.forEach(x => { O[x.day + x.user] = x.cas || ''; });
      const doi = rows.filter(r => r[0] >= nay && O[r[0] + r[1]] !== undefined && O[r[0] + r[1]] !== r[5]).map(r => ({ d: r[0], u: r[1], name: r[2], tu: O[r[0] + r[1]], den: r[5] }));
      const bao = await theoCa(env, doi), ld = await PC._doiLich(env, truoc);
      for (const n of Object.keys(bao)) await notify(env, { kind: 'lich', title: 'Đổi ca, đổi phần Leader', body: bao[n].join('\n'), url: '/#pc', admin: false, staff: [n], force: true });
      if (ld.length) await notify(env, { kind: 'lich', title: 'Phân công Leader sau khi đổi lịch', body: ld.join('\n'), url: '/#pc', admin: true, staff: false });
    },
    async _cron(env) {
      const kho = await env.DB.prepare("SELECT rev FROM cvql_kho WHERE k='phanca'").first(), doc = (await kvGet(env, 'lich_doc')) || {};
      if (!kho || kho.rev === doc.rev) return null;
      const P = JSON.parse((await env.DB.prepare("SELECT v FROM cvql_kho WHERE k='phanca'").first()).v) || {}, nay = nowInfo_().date;
      if (!P.days || !(P.updatedAt > (doc.at || 0)) || (P.store && !/^0*1896$/.test(P.store))) { await kvSet(env, 'lich_doc', Object.assign(doc, { rev: kho.rev })); return null; }
      const cu = (await env.DB.prepare('SELECT day,user,name,full,dept,cas,at FROM llv_mwg WHERE day>=? ORDER BY day').bind(addDays_(nay, -7)).all()).results || [];
      const roi = {}; ((await kvGet(env, 'nv_nghi')) || []).forEach(x => { if (x.ma) roi[x.ma] = x.ngay; });
      const S = soLich(P, cu, nay, roi);
      let ld = [], bao2 = {};
      if (S.ghi.length) {
        const truoc = await PC._luu(env, S.ghi.map(x => x[0]));
        await env.DB.prepare("INSERT INTO llv_mwg(day,user,name,full,dept,cas,at) SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]'),json_extract(value,'$[4]'),json_extract(value,'$[5]'),? FROM json_each(?) WHERE true ON CONFLICT(day,user) DO UPDATE SET cas=excluded.cas, at=excluded.at")
          .bind(P.updatedAt, JSON.stringify(S.ghi)).run();
        await kvSet(env, 'llv_cache', null); await kvSet(env, 'lich_v', Date.now());
        if (S.moi) await dungLai(env);
        try { bao2 = await theoCa(env, S.doi); } catch (e) { console.error('pc doi ca', e); }
        try { ld = await PC._doiLich(env, truoc); } catch (e) { console.error('pc doi lich', e); }
      }
      // Ghi sổ trước khi gửi tin: gửi lỗi thì thôi, đừng báo lại 5 phút/lần
      const bao = S.giu.filter(d => (doc.giu || []).indexOf(d) < 0);
      await kvSet(env, 'lich_doc', { rev: kho.rev, at: P.updatedAt, ds: S.ds, giu: S.giu });
      if (S.doi.length) {
        const names = await staffNames(env), ma = await kvGet(env, 'ma_nv'), N = {}, dong = x => thu(x.d) + ': ' + caT(x.tu) + ' đổi thành ' + caT(x.den);
        S.doi.forEach(x => { const n = appNameOf(names, x.u, x.name, ma); (N[n || x.name] = N[n || x.name] || { app: !!n, L: [] }).L.push(dong(x)); });
        for (const n of Object.keys(N)) if (N[n].app) await notify(env, { kind: 'lich', title: 'Ca của bạn vừa đổi', body: N[n].L.concat(bao2[n] || []).join('\n'), url: '/#calv', admin: false, staff: [n], force: true });
        for (const n of Object.keys(bao2)) if (!N[n]) await notify(env, { kind: 'lich', title: 'Đổi ca, đổi phần Leader', body: bao2[n].join('\n'), url: '/#pc', admin: false, staff: [n], force: true });
        await notify(env, { kind: 'lich', title: 'Lịch MWG đổi ' + S.doi.length + ' ca', body: Object.keys(N).map(n => n + ' · ' + N[n].L.join(' · ')).concat(ld).join('\n'), url: '/#calv', admin: true, staff: false });
      }
      if (bao.length) await notify(env, { kind: 'lich', title: 'Lịch MWG thiếu nhiều người', body: bao.map(thu).join(', ') + ': trang phân ca mất hơn nửa số người có ca, có thể đang xếp dở. App tạm giữ lịch cũ.', url: '/#calv', admin: true, staff: false });
      return S;
    }
  };
}
