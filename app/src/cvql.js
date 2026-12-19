// CVQL (3.11): script Tampermonkey "CVQL - 1896 (58250 - AI)" báo về app thay Telegram.
// - Script gửi: tin báo (→ ADMIN), danh sách đơn chưa gán, NV giữ tiền (→ báo riêng từng NV), kết quả gán đơn.
// - ADMIN chọn đơn + NV trong app → hàng lệnh; script hỏi lệnh mỗi ~30 giây, gán trên trang logistic, báo kết quả.
// Script xác thực bằng mã riêng (kv cvql_key, header X-Cvql-Key), không dùng mật khẩu.
import { maMap } from './dash.js';

const now = () => Date.now();
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const CMD_MAX = 30 * 60000;          // lệnh quá 30 phút chưa chạy thì bỏ

export function cvqlRoutes(H) {
  const { session, body, kvGet, kvSet, notify, staffNames, fail } = H;

  async function key(env, renew) {
    let k = await kvGet(env, 'cvql_key');
    if (!k || renew) { k = [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join(''); await kvSet(env, 'cvql_key', k); }
    return k;
  }
  async function script(env, req) {
    const k = req.headers.get('X-Cvql-Key') || '';
    if (!k || k !== (await kvGet(env, 'cvql_key'))) fail(403, 'Mã CVQL không đúng. Vào app › Cài đặt & quản trị › CVQL lấy link mới rồi dán vào script.');
    await kvSet(env, 'cvql_seen', now());
    return body(req);
  }
  const toAdmin = (env, title, b, url) => notify(env, { kind: 'cvql', title: clip(title, 200), body: clip(b, 3000), url: url || '/#cvql', admin: true, staff: false });
  const toStaff = (env, names, title, b, url) => names.length ? notify(env, { kind: 'cvql', title, body: b, url: url || '/#tb', admin: false, staff: names, force: true }) : null;
  /** mã NV → tên tài khoản app (theo lịch MWG / Dashboard › Target NV) */
  const nameOf = async env => { const m = await maMap(env, staffNames, kvGet); return code => m[String(code || '').replace(/\D/g, '')] || ''; };
  const queue = async env => ((await kvGet(env, 'cvql_q')) || []).filter(c => now() - c.at < 2 * 864e5);

  return {
    /* ---------- script gọi (mã X-Cvql-Key) ---------- */
    'POST /api/cvql/ping': async (env, req) => { await script(env, req); return { ok: true }; },
    /** Tin báo của script (xác nhận công, kết quả CVQL, đơn chưa gán, lỗi…) → chỉ ADMIN */
    'POST /api/cvql/msg': async (env, req) => {
      const b = await script(env, req);
      const t = String(b.text || '').trim(); if (!t) fail(400, 'Tin trống.');
      const lines = t.split('\n'), title = lines.shift();
      await toAdmin(env, title, lines.join('\n').trim(), b.type === 'unassigned' ? '/#cvql' : '/#tb');
      return { ok: true };
    },
    /** Danh sách đơn chưa gán (đánh số) + NV đang ca của lần quét gần nhất */
    'POST /api/cvql/don': async (env, req) => {
      const b = await script(env, req);
      const list = (Array.isArray(b.list) ? b.list : []).slice(0, 200).map((o, i) => ({ n: i + 1, code: clip(o.code, 40), gio: clip(o.gio, 20), kx: clip(o.kx, 60), addr: clip(o.addr, 200) })).filter(o => o.code);
      const staff = (Array.isArray(b.staff) ? b.staff : []).slice(0, 80).map(s => ({ code: clip(s.code, 12), name: clip(s.name, 60), info: clip(s.info, 40) })).filter(s => s.code);
      await kvSet(env, 'cvql_don', { at: now(), kho: clip(b.kho, 10), list, staff });
      return { ok: true };
    },
    /** Script hỏi lệnh mới: trả lệnh đang chờ và đánh dấu "đang chạy" */
    'POST /api/cvql/poll': async (env, req) => {
      await script(env, req);
      const q = await queue(env), out = [];
      q.forEach(c => {
        if (c.st !== 'cho') return;
        if (now() - c.at > CMD_MAX) { c.st = 'loi'; c.note = 'Quá 30 phút script không nhận lệnh (máy / trang Điều phối tắt?)'; return; }
        c.st = 'dang'; c.taken = now(); out.push(c);
      });
      await kvSet(env, 'cvql_q', q);
      return { cmds: out };
    },
    /** Kết quả 1 lệnh. Gán đơn: báo NV được gán + ADMIN; bỏ đơn đã gán khỏi danh sách */
    'POST /api/cvql/res': async (env, req) => {
      const b = await script(env, req);
      const q = await queue(env), c = q.find(x => x.id === b.id);
      const ok = (Array.isArray(b.ok) ? b.ok : []).slice(0, 200), bad = (Array.isArray(b.fail) ? b.fail : []).slice(0, 200);
      if (c) { c.st = b.err ? 'loi' : b.retry ? 'dang' : bad.length && !ok.length ? 'loi' : 'xong'; c.done = now(); c.ok = (c.ok || []).concat(ok); c.fail = bad; c.note = clip(b.err || b.note, 300); }
      await kvSet(env, 'cvql_q', q);
      if (!ok.length && !bad.length) return { ok: true };
      const D = (await kvGet(env, 'cvql_don')) || { list: [] }, info = {};
      D.list.forEach(o => { info[o.code] = o; });
      if (ok.length) { D.list = D.list.filter(o => !ok.some(x => x.code === o.code)); await kvSet(env, 'cvql_don', D); }
      // NV được gán: mỗi người 1 tin, liệt kê giờ giao + mã đơn + địa chỉ
      const nm = await nameOf(env), per = {};
      ok.forEach(x => { (per[x.staff] = per[x.staff] || []).push(x); });
      for (const code of Object.keys(per)) {
        const n = nm(code); if (!n) continue;
        const ds = per[code].map(x => { const o = info[x.code] || {}; return (o.gio ? o.gio + ' · ' : '') + x.code + (o.addr ? '\n   ' + o.addr : ''); });
        await toStaff(env, [n], 'Bạn được gán ' + ds.length + ' đơn giao hàng', ds.join('\n'));
      }
      const who = x => x.staff + (x.name ? ' - ' + x.name : '') + (nm(x.staff) ? '' : '');
      await toAdmin(env, 'Gán đơn: ' + ok.length + ' xong' + (bad.length ? ' · ' + bad.length + ' lỗi' : ''),
        ok.map(x => '✓ ' + x.code + ' → ' + who(x)).concat(bad.map(x => '✗ ' + x.code + ': ' + x.err)).join('\n') +
        (ok.some(x => !nm(x.staff)) ? '\n(Mã NV chưa ghép tài khoản app thì không nhận được tin riêng)' : ''));
      return { ok: true };
    },
    /** Kiểm quỹ: báo riêng từng NV đang giữ tiền (ADMIN đã có bảng tổng hợp trong tin kết quả CVQL) */
    'POST /api/cvql/tien': async (env, req) => {
      const b = await script(env, req), nm = await nameOf(env);
      const hs = (Array.isArray(b.holders) ? b.holders : []).slice(0, 100);
      const miss = [];
      for (const h of hs) {
        // Bảng kiểm quỹ không có cột mã riêng: mã nằm đầu tên "11248 - Nguyễn Thị Bích Nhung"
        const m = /^\s*(\d{3,10})\s*[-–:]\s*(.*)$/.exec(String(h.name || ''));
        if (!String(h.code || '').trim() && m) { h.code = m[1]; h.name = m[2]; }
        const n = nm(h.code); const amt = Math.round(+h.amt || 0).toLocaleString('vi-VN') + 'đ';
        if (!n) { miss.push((h.code ? h.code + ' - ' : '') + (h.name || '?')); continue; }
        await toStaff(env, [n], 'Bạn đang giữ ' + amt + ' tiền mặt', 'Kiểm quỹ lúc ' + clip(b.time, 30) + ': bạn đang giữ ' + amt + '. Nhớ nộp tiền về siêu thị trước khi về nhé.');
      }
      await kvSet(env, 'cvql_tien', { at: now(), holders: hs, total: +b.total || 0 });
      if (miss.length) await toAdmin(env, 'Kiểm quỹ: ' + miss.length + ' người chưa ghép tài khoản app', 'Không gửi được tin riêng cho: ' + miss.join(', ') + '\nGhép mã NV ở Dashboard › Target NV.', '/#tb');
      return { ok: true, miss };
    },

    /* ---------- ADMIN trong app ---------- */
    'GET /api/cvql': async (env, req, url) => {
      await session(env, req, 2);
      const k = await key(env);
      return {
        don: (await kvGet(env, 'cvql_don')) || null, q: (await queue(env)).slice(-15).reverse(), seen: (await kvGet(env, 'cvql_seen')) || 0,
        tien: (await kvGet(env, 'cvql_tien')) || null, link: url.origin + '/?cvql=' + k
      };
    },
    'POST /api/cvql/key': async (env, req, url) => { await session(env, req, 2); return { link: url.origin + '/?cvql=' + (await key(env, true)) }; },
    /** Gán đơn: codes = mã đơn, staff = mã NV */
    'POST /api/cvql/gan': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req);
      const codes = (Array.isArray(b.codes) ? b.codes : []).map(c => clip(c, 40)).filter(Boolean).slice(0, 50);
      const staff = String(b.staff || '').replace(/\D/g, '').slice(0, 10);
      if (!codes.length) fail(400, 'Chưa chọn đơn.'); if (!staff) fail(400, 'Chưa chọn NV giao.');
      const q = await queue(env), D = (await kvGet(env, 'cvql_don')) || { staff: [] };
      const sn = (D.staff.find(x => x.code === staff) || {}).name || '';
      q.push({ id: 'a' + now().toString(36), t: 'gan', codes, staff, sname: sn, by: s.role === 'admin' ? 'ADMIN' : s.name, at: now(), st: 'cho' });
      await kvSet(env, 'cvql_q', q.slice(-40));
      return { ok: true, q: q.slice(-15).reverse() };
    },
    /** Chạy việc CVQL từ xa (keys: cong, tien, maycu) hoặc quét lại đơn chưa gán (ds) */
    'POST /api/cvql/run': async (env, req) => {
      const s = await session(env, req, 2), b = await body(req);
      const keys = (Array.isArray(b.keys) ? b.keys : []).filter(k => ['cong', 'tien', 'maycu'].indexOf(k) >= 0);
      if (!b.ds && !keys.length) fail(400, 'Chưa chọn việc.');
      const q = await queue(env);
      q.push({ id: 'r' + now().toString(36), t: b.ds ? 'ds' : 'run', keys, by: s.role === 'admin' ? 'ADMIN' : s.name, at: now(), st: 'cho' });
      await kvSet(env, 'cvql_q', q.slice(-40));
      return { ok: true, q: q.slice(-15).reverse() };
    }
  };
}
