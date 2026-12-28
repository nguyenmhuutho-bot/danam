// Gom tin nhắc (4.106, anh duyệt hình mẫu 28/12): mỗi bạn chỉ còn "Hôm nay của bạn" (đầu ca) · "Còn 30 phút: N việc" · "Quá hạn: N việc" · "Ngày mai của bạn" (20:00).
// Tin nhắc nào muốn gom: thêm gom: { k: 'dau' | 'han' | 'tre' | 'mai', t: 'Dọn kho', h: '22:00' } vào notify(). notify() chỉ cất vào bảng ngom, cuối lượt cron 5 phút chay() gom mỗi người 1 tin.
//   dau = việc biết từ đầu ngày · han = sắp tới hạn · tre = vừa quá hạn · mai = việc ngày mai
// Tin phải làm ngay (đơn giao, tiền đang giữ, Bài gấp, chấm công, khách nhắn) KHÔNG gom.
import { addDays_, nowInfo_ } from './gas/core.js';
import { rosterRange } from './roster.js';

export const DAU_SOM = 435, DAU_MUON = 540;   // "Hôm nay của bạn": trước giờ vào ca 30 phút, sớm nhất 07:15, muộn nhất 09:00 (ca tối vẫn phải share sáng trước 12:00)
const hm = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
const phut = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(h || ''); return m ? +m[1] * 60 + +m[2] : -1; };
/** Ca trong ngày: [[540,720],[720,900]] → "Ca 9:00 đến 15:00" */
export function caChu(r) {
  const L = []; (r || []).slice().sort((a, b) => a[0] - b[0]).forEach(x => { const l = L[L.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else L.push(x.slice()); });
  return L.length ? 'Ca ' + L.map(x => hm(x[0]) + ' đến ' + hm(x[1])).join(', ') : '';
}
/** Giờ gửi tin đầu ca của 1 bạn (phút) */
export const gioDau = r => Math.min(DAU_MUON, Math.max(DAU_SOM, (r && r.length ? Math.min(...r.map(x => x[0])) : 510) - 30));
/** Việc cùng hạn đứng chung: "Share sáng 12:00, Share chiều 17:00, TikTok, Vệ sinh 22:00". Việc không có giờ đứng cuối */
export function ghep(L) {
  const s = L.slice().sort((a, b) => (phut(a.h) < 0 ? 9999 : phut(a.h)) - (phut(b.h) < 0 ? 9999 : phut(b.h)));
  const c = s.map((x, i) => x.t + (x.h && (!s[i + 1] || s[i + 1].h !== x.h) ? ' ' + x.h : '')).join(', '); return c.charAt(0).toUpperCase() + c.slice(1);
}
const gop = L => { const m = new Set(); return L.filter(x => { const k = x.t + '|' + (x.h || ''); if (m.has(k)) return false; m.add(k); return true; }); };
/** Việc của 1 bạn trong 1 loại → 1 tin. v = các dòng ngom; o = { ca, viec: việc hằng ngày, min } */
export function soan(k, v, o = {}) {
  const L = gop((o.viec || []).concat(v)), lap = [...new Set(v.flatMap(x => String(x.lap || '').split('|')).filter(Boolean))];
  const url = v.length === 1 && !(o.viec || []).length ? v[0].url || '/#tb' : '/#tb';
  if (k === 'dau') return { kind: 'nhac', url: '/#tb', lap, title: 'Hôm nay của bạn' + (L.length ? ': ' + L.length + ' việc' : ''), body: [o.ca && o.ca + '.', L.length && ghep(L) + '.'].filter(Boolean).join('\n') };
  if (k === 'mai') return { kind: 'lich', url, lap: [], title: 'Ngày mai của bạn', body: [o.ca && o.ca + '.', L.length && ghep(L) + '.'].filter(Boolean).join('\n') };
  if (L.length === 1 && v.length) return { kind: v[0].kind || 'nhac', url, lap, title: v[0].title, body: v[0].body };
  if (k === 'tre') return { kind: 'nhac', url, lap, title: 'Quá hạn: ' + L.length + ' việc', body: ghep(L) + '.\nNộp ngay trong app.' };
  const h = new Set(L.map(x => x.h)), con = h.size === 1 ? phut(L[0].h) - (o.min || 0) : 0;
  return { kind: 'nhac', url, lap, title: (con > 0 && con <= 60 ? 'Còn ' + con + ' phút: ' : 'Sắp tới hạn: ') + L.length + ' việc', body: ghep(L) + '.' };
}

/** viec(env, date) → { co: việc hằng ngày đã mở chưa, ds: { tên: [{t, h}] } } (bỏ người nghỉ, việc được miễn) */
export function gomGui({ kvGet, kvSet, guiNhieu, viec }) {
  const all = async (env, q, ...a) => (await env.DB.prepare(q).bind(...a).all()).results || [];
  async function chay(env) {
    const t = nowInfo_(); if (t.min < DAU_SOM || t.min >= 1435) return { n: 0 };
    let S = (await kvGet(env, 'ngom_ngay')) || {}; if (S.d !== t.date) { S = { d: t.date, dau: [], mai: 0 }; await env.DB.prepare('DELETE FROM ngom WHERE d<?').bind(t.date).run(); }
    const R = await all(env, 'SELECT * FROM ngom WHERE d=? ORDER BY id LIMIT 400', t.date), ra = [], xoa = [];
    const cua = k => { const m = {}; R.forEach(x => { if (x.k === k) (m[x.who] = m[x.who] || []).push(x); }); return m; };
    const D = cua('dau'), M = cua('mai'), sang = t.min <= 720, toi = t.min >= 1200 && t.min < 1320 && !S.mai;
    let doi = false;
    if (sang || toi || Object.keys(D).length) {
      const mai = addDays_(t.date, 1), Q = await rosterRange(env, t.date, mai).catch(() => ({})), Q0 = Q[t.date] || {}, Q1 = Q[mai] || {}, V = await viec(env, t.date);
      const di = n => Q0[n] && Q0[n].c === 'W' ? Q0[n].ranges : null, ST = Object.keys(V.ds);
      if (sang) for (const n of ST) {
        if (S.dau.indexOf(n) >= 0 || t.min < gioDau(di(n))) continue;
        S.dau.push(n); doi = true; const v = D[n] || []; delete D[n]; xoa.push(...v.map(x => x.id));
        const s = soan('dau', v, { ca: caChu(di(n)), viec: V.ds[n] }); if (s.body) ra.push({ n, ...s });
      }
      // việc báo sau tin đầu ca (hoặc bạn nghỉ hôm nay): tới 09:00 mới gửi, gom riêng 1 tin
      for (const n of Object.keys(D)) { if (t.min < DAU_MUON && S.dau.indexOf(n) < 0) continue; const v = D[n]; xoa.push(...v.map(x => x.id)); const s = v.length === 1 ? { kind: v[0].kind, url: v[0].url, lap: [v[0].lap].filter(Boolean).flatMap(x => x.split('|')), title: v[0].title, body: v[0].body } : { ...soan('dau', v), title: 'Hôm nay có thêm ' + v.length + ' việc' }; ra.push({ n, ...s }); }
      if (toi) {
        S.mai = 1; doi = true;
        for (const n of [...new Set(V.nv.concat(Object.keys(M)))]) { const v = M[n] || [], c = Q1[n] && Q1[n].c === 'W' ? Q1[n].ranges : null; xoa.push(...v.map(x => x.id)); if (!c && !v.length) continue; ra.push({ n, thay: 'Ngày mai của bạn', ...soan('mai', v, { ca: caChu(c) }) }); }
      }
    }
    for (const k of ['han', 'tre']) { const m = cua(k); for (const n of Object.keys(m)) { xoa.push(...m[n].map(x => x.id)); ra.push({ n, ...soan(k, m[n], { min: t.min }) }); } }
    if (S.mai && t.min >= 1200) for (const n of Object.keys(M)) if (!xoa.includes(M[n][0].id)) { xoa.push(...M[n].map(x => x.id)); ra.push({ n, ...soan('mai', M[n]) }); }
    // ghi sổ trước khi gửi: lỗi giữa chừng cũng không gửi 2 lần
    if (xoa.length) await env.DB.prepare('DELETE FROM ngom WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(xoa)).run();
    if (doi) await kvSet(env, 'ngom_ngay', S);
    if (ra.length) await guiNhieu(env, ra);
    return { n: ra.length };
  }
  return { chay };
}
