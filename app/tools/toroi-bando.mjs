// Dựng tệp SQL nạp dữ liệu bản đồ Tờ rơi (toroi/data/*.json) vào bảng D1 tr_map.
//   node app/tools/toroi-bando.mjs > /tmp/bando.sql   rồi   wrangler d1 execute dmx58250 --remote --file /tmp/bando.sql
// Sửa dữ liệu bản đồ thì chạy lại và tăng MAPV trong app/public/toroi-page.html (máy nhớ theo số này).
import fs from 'fs';
import zlib from 'zlib';
const D = new URL('../../toroi/data/', import.meta.url), rd = f => fs.readFileSync(new URL(f + '.json', D), 'utf8');
const KH = 88000, ROOF = 4;   // 1 câu lệnh D1 tối đa 100 KB
const out = ['DELETE FROM tr_map;'];
const put = (f, s) => { for (let i = 0, k = 0; i < s.length; i += KH, k++) out.push(`INSERT INTO tr_map(f,i,b) VALUES('${f}',${k},'${s.slice(i, i + KH).replace(/'/g, "''")}');`); };
const br = s => zlib.brotliCompressSync(Buffer.from(s), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: s.length } }).toString('base64');
for (const f of ['core', 'streets', 'roadgraph', 'info']) put(f, br(rd(f)));
const R = JSON.parse(rd('roofs')), n = Math.ceil(R.length / ROOF);
for (let i = 0; i < ROOF; i++) put('roofs' + i, br(JSON.stringify(R.slice(i * n, (i + 1) * n))));
put('tuyen', JSON.stringify(JSON.parse(rd('core')).routes.map(r => ({ w: r.w, no: r.no, n: r.n }))));   // tên tuyến, chữ thường (Kế hoạch tháng đọc)
process.stdout.write(out.join('\n') + '\n');
