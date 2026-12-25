// Script CVQL (Tampermonkey) nằm ở D1 kv cvql_src + cvql_ver, không nằm trong repo.
//   node cvql-script.mjs lay <D1_ID> <tệp>   tải bản đang dùng về để sửa
//   node cvql-script.mjs nap <D1_ID> <tệp>   đưa bản mới lên, Tampermonkey tự cập nhật (nhớ tăng @version + VER)
// Gọi thẳng API D1 bằng curl (đi qua proxy của máy cloud); nội dung là tham số nên không vướng giới hạn 100 KB của 1 câu SQL.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process';
const [viec, db, tep] = process.argv.slice(2);
if (!/^(lay|nap)$/.test(viec || '') || !db || !tep) { console.error('node cvql-script.mjs lay|nap <D1_ID> <tệp>'); process.exit(1); }
const API = 'https://api.cloudflare.com/client/v4/accounts', curl = a => { const j = JSON.parse(execFileSync('curl', ['-sS', '-H', 'Authorization: Bearer ' + (process.env.CLOUDFLARE_API_TOKEN || 'x'), '-H', 'Content-Type: application/json', ...a], { maxBuffer: 5e7 })); if (!j.success) throw new Error(JSON.stringify(j.errors)); return j.result; };
const acc = curl([API])[0].id;
const sql = (q, params) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cvql-')), f = path.join(d, 'b.json'); try { fs.writeFileSync(f, JSON.stringify({ sql: q, params })); return curl(['-X', 'POST', '--data-binary', '@' + f, `${API}/${acc}/d1/database/${db}/query`])[0].results; } finally { fs.rmSync(d, { recursive: true }); } };
const doc = k => { const r = sql('SELECT v FROM kv WHERE k=?', [k])[0]; return r ? JSON.parse(r.v) : ''; };
if (viec === 'lay') { fs.writeFileSync(tep, doc('cvql_src')); console.log('Đã tải bản', doc('cvql_ver')); } else {
  const s = fs.readFileSync(tep, 'utf8'), v = (/^\/\/ @version\s+(\S+)/m.exec(s) || [])[1], v2 = (/const VER = '([^']+)'/.exec(s) || [])[1], cu = doc('cvql_ver');
  if (!v || v !== v2) throw new Error(`@version (${v}) khác VER (${v2})`);
  if (cu && v.localeCompare(cu, undefined, { numeric: true }) <= 0) throw new Error(`Bản ${v} không mới hơn bản đang dùng ${cu}`);
  for (const [k, x] of [['cvql_src_cu', doc('cvql_src')], ['cvql_src', s], ['cvql_ver', v]]) sql('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', [k, JSON.stringify(x)]);
  console.log('Đã đưa lên bản', v, doc('cvql_src') === s ? '(đọc lại khớp)' : 'LỖI: đọc lại không khớp');
}
