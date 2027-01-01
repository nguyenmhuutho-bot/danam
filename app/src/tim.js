// Ô tìm chung + Hồ sơ nhân viên (4.48.0). Giao diện: public/tim.js (window.TIM5).
// Tìm: Sổ nhắc việc, Báo giá, Bảo hành khách, Công nợ, Tin nhắn khách, Khách tờ rơi, Quỹ ST, đơn giao chưa gán. Mỗi người chỉ ra đúng thứ mình được xem ở màn gốc.
// Số / mã đơn: tìm thẳng trong D1. Chữ: đọc các dòng gần nhất (LAY) rồi so không dấu trong máy chủ vì SQLite không so được chữ có dấu.
import { cuaNv } from './line/dn.js';
import { Ctx, nowInfo_, addDays_ } from './gas/core.js';
import { fold } from './gas/vesinh.js';
import { vpRows_ } from './gas/staff.js';
import { rosterRange } from './roster.js';
import { maMap } from './dash.js';

const now = () => Date.now(), DAY = 864e5, MAX = 20;
const LAY = { snv: 400, bg: 250, pbh: 250, cn: 300, jc: 200, chat: 500, lead: 400, qst: 250, pmh: 200, nm: 200 };
const js = (s, d) => { try { return JSON.parse(s) || d; } catch { return d; } };
const short = n => String(n || '').replace(/\s*\([^)]*\)/, '').trim();

/** Chữ gõ vào → { so: tìm theo số / mã, tu: [từ không dấu] }. Gõ "0905 123 456", "01896SO2612…", "BG-231226" là số; "nồi cơm 1.8" là chữ. */
export function docQ(q) {
  q = String(q || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 60);
  const gon = q.replace(/[\s.]/g, '').toUpperCase().replace(/^\+?84(?=\d{9}$)/, '0'), n = gon.replace(/\D/g, '').length;
  const so = n >= 3 && (/^\d+$/.test(gon) || /^\d*SO\d+$/.test(gon) || /^BG-?[\d-]+$/.test(gon)) ? gon : '';
  return { q, so, tu: so ? [] : fold(q).split(/[^a-z0-9]+/).filter(Boolean) };
}
/** Khớp theo ĐẦU từ ("huong" ra Hương, Hường, không ra Thưởng) */
const khop = (tu, s) => { s = ' ' + fold(s).replace(/[^a-z0-9]+/g, ' '); return tu.every(w => s.indexOf(' ' + w) >= 0); };

export function timRoutes(H) {
  const { session, kvGet, staffNames, fail, ADMIN_SHOW, CHAT, B4, PC } = H;
  const all = async (env, sql, ...a) => (await env.DB.prepare(sql).bind(...a).all()).results || [];
  const one = (env, sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const safe = async (ten, fn) => { try { return await fn(); } catch (e) { console.warn('tim ' + ten, e && e.message); return null; } };

  /** Chạy 1 nguồn: có số thì lọc trong D1 theo cột `cot`, có chữ thì đọc `lay` dòng mới nhất rồi so `chu(r)`. `dk` = điều kiện quyền xem [sql, ...giá trị]. */
  async function nguon(env, Q, o) {
    const w = ['(' + (o.loc || '1=1') + ')'], a = [];
    if (o.dk) { w.push(o.dk[0]); a.push(...o.dk.slice(1)); }
    if (Q.so) {
      if (!o.cot) return [];
      w.push('(' + o.cot.map(c => c + ' LIKE ?').join(' OR ') + ')'); o.cot.forEach(() => a.push('%' + Q.so + '%'));
      return all(env, 'SELECT ' + o.lay_ + ' FROM ' + o.bang + ' WHERE ' + w.join(' AND ') + ' ORDER BY ' + o.xep + ' DESC LIMIT ' + (MAX + 1), ...a);
    }
    return (await all(env, 'SELECT ' + o.lay_ + ' FROM ' + o.bang + ' WHERE ' + w.join(' AND ') + ' ORDER BY ' + o.xep + ' DESC LIMIT ' + o.max, ...a)).filter(r => khop(Q.tu, o.chu(r))).slice(0, MAX + 1);
  }

  return {
    /** ?q= → { nv:[tên khớp mã NV], nh:[{k, ds:[{id, t, s, sdt, u, tien, at, st}]}] } */
    'GET /api/tim': async (env, req, url) => {
      const s = await session(env, req), Q = docQ(url.searchParams.get('q')), out = { nv: [], nh: [] };
      if (!Q.so && Q.tu.join('').length < 3) return out;
      const ql = s.level >= 2, me = s.name, bgMe = s.role === 'admin' ? ADMIN_SHOW : me, pg = !ql && !!((await kvGet(env, 'pg_cfg')) || {})[me];
      const cua = (c, v) => ql ? null : [c + '=?', v];
      const T = {
        snv: async () => pg ? [] : (await nguon(env, Q, { bang: 'snv', lay_: 'id,loai,nv,mdh,ten,sdt,nd,ngay,st,tao', cot: ['mdh', 'sdt'], xep: 'tao', max: LAY.snv, dk: cua('nv', me), chu: r => r.ten + ' ' + r.nd }))
          .map(r => ({ id: r.id, t: r.ten || r.nd || r.mdh, x: { loai: r.loai, st: r.st, ngay: r.ngay, nv: r.nv, mdh: r.mdh, nd: r.nd }, sdt: r.sdt, u: '/#snv=' + r.id, at: r.tao })),
        bg: async () => pg ? [] : (await nguon(env, Q, { bang: 'bg', lay_: 'id,so,nv,ten,sdt,cty,sp,tong,st,sua', cot: ['so', 'sdt'], xep: 'sua', max: LAY.bg, dk: cua('nv', bgMe), chu: r => r.ten + ' ' + r.cty + ' ' + js(r.sp, []).map(p => p.ten).join(' ') }))
          .map(r => ({ id: r.id, t: r.ten, x: { so: r.so, st: r.st, nv: r.nv, mon: js(r.sp, []).slice(0, 2).map(p => p.ten).join(', ') }, tien: r.tong, sdt: r.sdt, u: '/#bg=' + r.id, at: r.sua })),
        // NV gõ đủ SĐT / mã đơn thì ra cả phiếu của người khác, giống màn Bảo hành khách
        pbh: async () => pg ? [] : (await nguon(env, Q, { bang: 'pbh', lay_: 'id,nv,ten,sdt,mdh,ngay,sp,sua', cot: ['sdt', 'mdh'], xep: 'sua', max: LAY.pbh, loc: "st='mo'", dk: ql ? null : ['(nv=? OR sdt=? OR mdh=?)', bgMe, Q.so || '-', Q.so || '-'], chu: r => r.ten + ' ' + js(r.sp, []).map(p => p.ten).join(' ') }))
          .map(r => ({ id: r.id, t: r.ten, x: { nv: r.nv, ngay: r.ngay, mon: js(r.sp, []).slice(0, 2).map(p => p.ten).join(', ') }, sdt: r.sdt, u: '/#pbh=' + r.id, at: r.sua })),
        cn: async () => pg ? [] : (await nguon(env, Q, { bang: 'cn_don', lay_: 'mdh,khach,nv,nvt,no,st,het,han,xuat', cot: ['mdh'], xep: 'dau', max: LAY.cn, dk: cua('nv', me), chu: r => r.khach + ' ' + (ql ? r.nvt : '') }))
          .map(r => ({ id: r.mdh, t: r.khach || r.mdh, x: { st: r.st, het: r.het, han: r.han, nv: r.nv || r.nvt, mdh: r.mdh }, tien: r.no, u: '/#cn=' + r.mdh, at: r.xuat })),
        jc: async () => pg ? [] : (await nguon(env, Q, { bang: 'jc', lay_: 'id,ma,sp,imei,nd,st,dau', cot: ['ma', 'imei'], xep: 'dau', max: LAY.jc, loc: "st!='het'", dk: null, chu: r => r.ma + ' ' + r.imei + ' ' + r.sp }))
          .map(r => ({ id: r.id, t: r.sp || r.ma, x: { ma: r.ma, imei: r.imei, nd: r.nd, st: r.st }, u: '/#jobcard=' + r.id, at: r.dau })),
        nm: async () => pg ? [] : (await nguon(env, Q, { bang: 'nm', lay_: 'id,nv,dc,ten,sdt,kq,dt,day,tao', cot: ['sdt', 'don'], xep: 'tao', max: LAY.nm, dk: cua('nv', me), chu: r => r.ten + ' ' + r.dc }))
          .map(r => ({ id: r.id, t: r.ten || r.dc, x: { dc: r.ten ? r.dc : '', nv: r.nv, kq: r.kq }, sdt: r.sdt, tien: r.dt, u: '/#nhamoi=' + r.id, at: r.tao })),
        // Coupon giờ vàng: chỉ tìm theo đợt còn hạn, NV chỉ thấy mã mình lấy, không trả mã coupon ra đây
        pmh: async () => (await nguon(env, Q, { bang: 'pmh', lay_: 'id,loai,don,nv,st,at', cot: ['don'], xep: 'at', max: LAY.pmh, loc: "st!='' AND het>" + now(), dk: cua('nv', bgMe), chu: r => r.loai }))
          .map(r => ({ id: r.id, t: r.loai, x: { nv: r.nv, mdh: r.don, st: r.st }, u: '/#pmh', at: r.at })),
        don: async () => {
          if (!ql) return [];
          const d = await kvGet(env, 'cvql_don'); if (!d || new Date(d.at + 7 * 36e5).toISOString().slice(0, 10) !== nowInfo_().date) return [];
          return (d.list || []).filter(o => Q.so ? String(o.code).toUpperCase().indexOf(Q.so) >= 0 : khop(Q.tu, o.addr + ' ' + o.nvb)).slice(0, MAX + 1).map(o => ({ id: o.code, t: o.code, x: { gio: o.gio, addr: o.addr }, u: '/#cvql', at: d.at }));
        },
        chat: async () => !(await CHAT._canUse(env, s)) ? [] : (await nguon(env, Q, { bang: 'chat_conv', lay_: 'id,src,name,phone,last_text,last_at,wait_since,st,assignee', cot: ['phone'], xep: 'last_at', max: LAY.chat, chu: r => r.name }))
          .map(r => ({ id: r.id, t: r.name || 'Khách', x: { src: r.src, cho: r.st === 'open' && r.wait_since > 0, nd: String(r.last_text || '').slice(0, 80), nv: r.assignee || '' }, sdt: r.phone || '', u: '/#chat=' + encodeURIComponent(r.id), at: r.last_at })),
        lead: async () => (await nguon(env, Q, { bang: 'tr_doc', loc: "col='lead' AND d IS NOT NULL", lay_: 'id,d', cot: ["json_extract(d,'$.phone')"], xep: 'ver', max: LAY.lead,
          dk: ql ? null : ["(json_extract(d,'$.staff')=? OR json_extract(d,'$.staff')=?)", me, short(me)], chu: r => { const d = js(r.d, {}); return d.name + ' ' + d.rname; } }))
          .map(r => { const d = js(r.d, {}); return { id: r.id, t: d.name || 'Khách chưa có tên', x: { nv: d.staff || '', rname: d.rname || '', chat: d.src === 'chat', needs: d.needs || [] }, sdt: d.phone || '', u: 'lead', at: d.at }; }),
        qst: async () => {
          if (Q.so) return [];
          const xem = ql || ((await kvGet(env, 'qst_cfg')) || {}).tq === me;
          return (await nguon(env, Q, { bang: 'qst_gd', lay_: 'id,loai,kieu,muc,nd,nv,tien,st,tao', xep: 'tao', max: LAY.qst, dk: xem ? null : ['(nv=? OR by_=?)', me, me], chu: r => r.muc + ' ' + r.nd + ' ' + (r.nv === 'ADMIN' ? ADMIN_SHOW : r.nv) }))
            .map(r => ({ id: r.id, t: r.muc + (r.nd ? ': ' + r.nd : ''), x: { loai: r.loai, st: r.st, nv: r.nv === 'ADMIN' ? ADMIN_SHOW : r.nv }, tien: r.tien, u: '/#qst=' + r.id, at: r.tao }));
        }
      };
      const ks = Object.keys(T), R = await Promise.all(ks.map(k => safe(k, T[k])));
      ks.forEach((k, i) => { if (R[i] && R[i].length) out.nh.push({ k, them: R[i].length > MAX, ds: R[i].slice(0, MAX) }); });
      out.loi = ks.filter((k, i) => !R[i]);
      if (ql && /^\d{3,7}$/.test(Q.so)) { const m = await safe('ma', () => maMap(env, staffNames, kvGet)) || {}; out.nv = Object.keys(m).filter(ma => ma.indexOf(Q.so) >= 0).map(ma => m[ma]).slice(0, 5); }
      return out;
    },

    /** Danh sách nhân viên để mở hồ sơ (cấp 2): NV siêu thị trước, PG sau, theo tên */
    'GET /api/hs/ds': async (env, req) => {
      await session(env, req, 2);
      const pg = (await kvGet(env, 'pg_cfg')) || {}, av = {}; (await all(env, "SELECT k,v FROM kv WHERE k>='av:' AND k<'av;'")).forEach(r => { av[r.k.slice(3)] = js(r.v, ''); });
      return { ds: (await staffNames(env)).map(n => ({ n, pg: !!pg[n], av: av[n] || '' })).sort((a, b) => a.pg - b.pg || a.n.localeCompare(b.n, 'vi')) };
    },

    /** Hồ sơ 1 nhân viên (cấp 2). p=1: người, ca tuần này, tiền · đơn · việc còn mở, vi phạm tháng · p=2: doanh số, chuyên cần, phân công + việc định kỳ hôm nay */
    'GET /api/hs': async (env, req, url) => {
      await session(env, req, 2);
      const n = String(url.searchParams.get('n') || ''), names = await staffNames(env), roi = names.indexOf(n) >= 0 ? null : ((await kvGet(env, 'nv_nghi')) || []).find(x => x.n === n); if (names.indexOf(n) < 0 && !roi) fail(404, 'Không thấy nhân viên này.');
      const t = nowInfo_(), m = t.date.slice(0, 7), m0 = Date.parse(m + '-01T00:00:00+07:00'), pgc = roi ? roi.pg : ((await kvGet(env, 'pg_cfg')) || {})[n], pg = !!pgc;
      if (url.searchParams.get('p') === '2') {
        const [ds, cc, pc, dk, don] = await Promise.all([
          pg ? null : safe('ds', () => B4._nv(env, n)),
          safe('cc', async () => { const w = await B4._cc(env, 'm', 0), x = w.list.find(y => y.n === n); return x ? { score: x.score, rank: x.rank, n: w.list.length, pct: x.pct, vp: x.vp } : null; }),
          safe('pc', async () => (await PC._today(env, t.date)).items.filter(x => x.n === n).map(x => ({ k: x.k, label: x.label, dl: x.dl, done: !!x.done, late: !x.done && !!x.late }))),
          safe('dk', async () => (await B4._dk(env, t.date)).map(x => ({ name: x.name, dl: x.dl, me: x.people.find(p => p.n === n) })).filter(x => x.me).map(x => ({ label: x.name, dl: x.dl, done: !!x.me.done }))),
          pg ? safe('pg', () => one(env, 'SELECT COUNT(DISTINCT ma) n, COALESCE(SUM(gia),0) g, COUNT(DISTINCT CASE WHEN day=?2 THEN ma END) hn FROM pg_don WHERE pg=?1 AND day>=?3', n, t.date, m + '-01')) : null
        ]);
        return { ds, cc, pc: pc || [], dk: dk || [], don };
      }
      const t2 = addDays_(t.date, -((new Date(t.date + 'T00:00:00Z').getUTCDay() + 6) % 7));
      const [ma, may, lan, lich, vp, tien, cn, snv, bg, qst, kk, av, dn] = await Promise.all([
        pg ? '' : safe('ma', async () => { const x = await maMap(env, staffNames, kvGet); return Object.keys(x).find(k => x[k] === n) || (roi && roi.ma) || ''; }),
        safe('may', () => one(env, 'SELECT COUNT(*) n FROM devices d JOIN sessions s ON s.token=d.token WHERE s.name=?', n)),
        safe('lan', () => one(env, 'SELECT MAX(last) t FROM sessions WHERE name=?', n)),
        safe('lich', async () => { const r = await rosterRange(env, t2, addDays_(t2, 6)); return [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays_(t2, i), x = (r[d] || {})[n]; return { d, c: x ? x.c : '', kind: x && x.kind || '', cas: x ? x.cas : [], r: x ? x.ranges : [] }; }); }),
        safe('vp', async () => (await vpRows_(new Ctx(env), { from: m + '-01', to: m + '-31' })).filter(v => v.staff === n && !v.deleted && v.date.slice(0, 7) === m).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).map(v => ({ id: v.id, date: v.date, time: v.time, type: v.type, label: v.label, nd: v.content }))),
        safe('tien', async () => { const q = await kvGet(env, 'cvql_tien'); if (!q || new Date(q.at + 7 * 36e5).toISOString().slice(0, 10) !== t.date) return null; return { at: q.at, tien: (q.holders || []).filter(h => h.app === n).reduce((a, h) => a + (+h.amt || 0), 0) }; }),
        safe('cn', () => one(env, "SELECT COALESCE(SUM(het=0),0) n, COALESCE(SUM(CASE WHEN het=0 THEN no END),0) g, COALESCE(SUM(het=0 AND han<=?2),0) q, COALESCE(SUM(het=1),0) b FROM cn_don WHERE nv=?1 AND st='mo'", n, now())),
        safe('snv', () => one(env, "SELECT COUNT(*) n, COALESCE(SUM(ngay<?2),0) q, COALESCE(SUM(ngay=?2),0) h FROM snv WHERE nv=?1 AND st='mo'", n, t.date)),
        safe('bg', () => one(env, "SELECT COUNT(*) n, COALESCE(SUM(st='chot'),0) c, COALESCE(SUM(CASE WHEN st='chot' THEN tong ELSE 0 END),0) g FROM bg WHERE nv=? AND tao>=?", n, m0)),
        safe('qst', async () => { const L = await all(env, "SELECT id,st,tien,han FROM qst_gd WHERE nv=? AND st IN ('no','ung')", n); return { no: L.filter(g => g.st === 'no').reduce((a, g) => a + g.tien, 0), ung: L.filter(g => g.st === 'ung').reduce((a, g) => a + g.tien, 0), tre: L.some(g => g.st === 'no' && g.han && g.han < now()) }; }),
        safe('kk', () => one(env, 'SELECT COUNT(*) t, COALESCE(SUM(c.xong>0),0) x, MIN(k.han) han FROM kk_chia c JOIN kk_ky k ON k.id=c.ky WHERE k.dong=0 AND c.nv=?', n)),
        safe('av', () => kvGet(env, 'av:' + n)),
        safe('dn', () => cuaNv(env, t, n, m))
      ]);
      const ql = ((await kvGet(env, 'tk_ql')) || []).some(x => String(x.n) === n);
      return { n, nghi: roi ? roi.ngay : '', pg, hang: pg ? String(pgc.brand || pgc.hang || '') : '', ql, ma, av: av || '', nay: t.date, min: t.min, may: (may && may.n) || 0, lan: (lan && lan.t) || 0, lich: lich || [], vp: vp || [], tien, cn, snv, bg, qst, kk, dn };
    }
  };
}
