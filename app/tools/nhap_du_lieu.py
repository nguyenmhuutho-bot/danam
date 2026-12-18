"""Chuyển file xlsx "58250 - AI - Dữ liệu" (tải từ Drive) thành SQL nạp vào D1.
Dùng: python3 nhap_du_lieu.py du_lieu.xlsx ra.sql
Dữ liệu thật KHÔNG commit vào repo — chỉ chạy trên máy rồi nạp thẳng lên Cloudflare."""
import sys, json, datetime, openpyxl

DATE_COL = {'Log': 0, 'TuongTac': 0, 'ViPham': 1, 'ThongBao': 1, 'DaNam': 1, 'BaoCaoCV': 1, 'CVQL': 1}

def cell(v):
    if v is None: return ''
    if isinstance(v, bool): return v
    if isinstance(v, datetime.datetime):
        if v.hour == 0 and v.minute == 0 and v.second == 0: return v.strftime('%Y-%m-%d')
        return v.strftime('%Y-%m-%d %H:%M')
    if isinstance(v, datetime.date): return v.strftime('%Y-%m-%d')
    if isinstance(v, datetime.time): return v.strftime('%H:%M')
    if isinstance(v, float) and v.is_integer(): return int(v)
    return v

def q(s): return "'" + str(s).replace("'", "''") + "'"

def main(src, out):
    wb = openpyxl.load_workbook(src, read_only=True)
    sql = ['DELETE FROM rows;', 'DELETE FROM props;']
    for ws in wb.worksheets:
        name = ws.title
        rows = [list(r) for r in ws.iter_rows(values_only=True)]
        if name == 'XuatCauHinh':
            for r in rows:
                if not r or not r[0]: continue
                n = int(r[1] or 1)
                v = ''.join('' if x is None else str(x) for x in r[2:2 + n])
                sql.append('INSERT INTO props(k,v) VALUES(%s,%s);' % (q(r[0]), q(v)))
            continue
        body = rows[1:] if name != 'DangBai' else rows   # DangBai không có dòng tiêu đề
        head = rows[0] if rows else []
        sql.append('INSERT INTO props(k,v) VALUES(%s,%s) ON CONFLICT(k) DO UPDATE SET v=excluded.v;' % (q('HEAD:' + name), q(json.dumps([cell(x) for x in head], ensure_ascii=False))))
        for r in body:
            c = [cell(x) for x in r]
            while c and c[-1] == '': c.pop()
            if not c: continue
            if name == 'Log' and len(c) > 3 and c[3] == '': c[3] = ''
            i = DATE_COL.get(name)
            d = str(c[i])[:10] if i is not None and len(c) > i else ''
            if name == 'Posts' and len(c) > 4: d = str(c[4])[:10]
            sql.append('INSERT INTO rows(sheet,d,c) VALUES(%s,%s,%s);' % (q(name), q(d), q(json.dumps(c, ensure_ascii=False))))
    open(out, 'w', encoding='utf-8').write('\n'.join(sql) + '\n')
    print('Đã tạo', len(sql), 'lệnh')

main(sys.argv[1], sys.argv[2])
