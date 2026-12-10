"""Chạy trên GitHub Actions khi GAS gọi (repository_dispatch "sua-anh").

GAS gửi kèm (client_payload): u = link web app GAS, j = mã bài, k = mã dùng 1 lần.
1. Lấy ảnh + các dòng địa chỉ mới từ GAS.
2. Sửa từng ảnh bằng sua_anh.py.
3. Gửi ảnh đã sửa về GAS.
Không in link/mã ra log (repo công khai).
"""
import base64
import json
import os
import sys
import tempfile

import requests

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sua_anh  # noqa: E402


def main():
    with open(os.environ['GITHUB_EVENT_PATH'], encoding='utf-8') as f:
        p = json.load(f).get('client_payload') or {}
    if p.get('test'):
        return self_test()
    url, job, key = p.get('u'), p.get('j'), p.get('k')
    if not (url and job and key):
        print('Thiếu thông tin job')
        return 1
    try:
        r = requests.get(url, params={'p': 'dbimg', 'job': job, 'k': key}, timeout=120)
        data = r.json()
    except Exception as e:
        print('Không lấy được ảnh từ GAS:', type(e).__name__)
        return 1
    if not data.get('ok'):
        print('GAS từ chối:', data.get('msg', ''))
        return 1
    lines = data.get('lines') or []
    results = []
    tmp = tempfile.mkdtemp()
    for im in data.get('images', []):
        i = im.get('i')
        src = os.path.join(tmp, 'in_%s.jpg' % i)
        dst = os.path.join(tmp, 'out_%s.jpg' % i)
        with open(src, 'wb') as f:
            f.write(base64.b64decode(im['b64']))
        try:
            rep = sua_anh.edit(src, dst, lines)
        except Exception as e:
            rep = {'found': False, 'reason': 'Lỗi xử lý: %s' % type(e).__name__}
        item = {'i': i, 'found': bool(rep.get('found')), 'reason': rep.get('reason', '')}
        if rep.get('found') and os.path.exists(dst):
            with open(dst, 'rb') as f:
                item['b64'] = base64.b64encode(f.read()).decode()
        results.append(item)
        print('Ảnh', i, '->', 'đã sửa' if item['found'] else ('giữ nguyên: ' + item['reason']))
    body = {'dbImg': {'job': job, 'k': key, 'results': results}}
    for attempt in range(3):
        try:
            r = requests.post(url, data=json.dumps(body), headers={'Content-Type': 'text/plain'}, timeout=180)
            out = r.json()
            if out.get('ok'):
                print('Đã gửi kết quả về GAS')
                return 0
            print('GAS báo:', out.get('msg', ''))
            return 1
        except Exception as e:
            print('Gửi kết quả lỗi (lần %d): %s' % (attempt + 1, type(e).__name__))
    return 1


def self_test():
    """Kiểm tra máy chạy: tạo ảnh mẫu có dải địa chỉ rồi sửa thử."""
    from PIL import Image, ImageDraw, ImageFont
    tmp = tempfile.mkdtemp()
    src, dst = os.path.join(tmp, 'a.jpg'), os.path.join(tmp, 'b.jpg')
    font = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'Inter-BlackItalic.otf')
    im = Image.new('RGB', (1200, 800), (240, 240, 245))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 620, 1200, 720), fill=(200, 20, 40))
    d.text((600, 690), 'ĐMX 242 NGUYỄN HỮU THỌ, ĐÀ NẴNG', font=ImageFont.truetype(font, 48), fill='white', anchor='ms')
    im.save(src, quality=92)
    rep = sua_anh.edit(src, dst, ['ĐMX 07 LÊ VĂN HIẾN, ĐÀ NẴNG'])
    print('Tự kiểm tra:', json.dumps(rep, ensure_ascii=False))
    return 0 if rep.get('found') else 1


if __name__ == '__main__':
    sys.exit(main())
