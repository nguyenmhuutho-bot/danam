// Nạp hình hướng dẫn vào D1: node anh-nap.mjs <thư mục hình> <mã D1> (cần CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN; máy cloud thêm NODE_USE_ENV_PROXY=1) · node anh-nap.mjs <thư mục hình> --sql > tệp.sql (cho máy thử)
import fs from 'fs'; import crypto from 'crypto'; import path from 'path';
const [D, DB] = process.argv.slice(2), sql = DB === '--sql', L = fs.readdirSync(D).filter(f => /^(nv|pg|ld)_\w+\.jpg$/.test(f)); let hong = 0;
const buoc = JSON.parse(fs.readFileSync(path.join(D, 'buoc.json'), 'utf8'));
const Q = 'INSERT INTO hd_anh(k,v,ma,buoc,d) VALUES(?,?,?,?,?) ON CONFLICT(k,v) DO UPDATE SET ma=excluded.ma,buoc=excluded.buoc,d=excluded.d';
for (const f of L) {
  const [, v, k] = /^(\w\w)_(\w+)\.jpg$/.exec(f), b = fs.readFileSync(path.join(D, f)), P = [k, v, crypto.createHash('sha256').update(v + k).update(b).digest('hex').slice(0, 16), buoc[v + '_' + k] || 0, b.toString('base64')];
  if (sql) { console.log(Q.replace(/\?/g, () => { const x = P.shift(); return typeof x === 'number' ? x : "'" + (x.length > 9e4 ? '/9j/2Q==' : x) + "'"; }) + ';'); continue; }   // máy thử: câu SQL tối đa 100 KB nên hình lớn thay bằng hình rỗng
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/d1/database/${DB}/query`, { method: 'POST', headers: { Authorization: 'Bearer ' + (process.env.CLOUDFLARE_API_TOKEN || 'dummy'), 'Content-Type': 'application/json' }, body: JSON.stringify({ sql: Q, params: P }) }).then(x => x.json()).catch(e => ({ errors: e.message }));
  if (!r.success) { hong++; console.error('✗', f, JSON.stringify(r.errors).slice(0, 200)); }
}
if (!sql) console.log(L.length - hong + '/' + L.length + ' hình đã nạp'); process.exit(hong ? 1 : 0);
