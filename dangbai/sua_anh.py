"""Đổi địa chỉ cửa hàng in trên ảnh (vd "DMX 242 / NGUYỄN HỮU THỌ / ĐÀ NẴNG" -> "DMX 07 / LÊ VĂN HIẾN / ĐÀ NẴNG").

Cách làm (miễn phí, không dùng AI):
  1. Đọc chữ trên ảnh (Tesseract, tiếng Việt) để tìm dòng mở đầu bằng "DMX"/"ĐMX"/"ĐIỆN MÁY XANH".
  2. Lấy màu chữ của dòng đó, gom các dòng cùng màu, cùng cỡ ngay bên dưới thành khối địa chỉ.
  3. Xoá chữ cũ, vá nền bằng cách nội suy từng hàng điểm ảnh (giữ được nền chuyển màu).
  4. Viết các dòng mới cùng màu, cùng cỡ, cùng căn lề.

Dùng: python sua_anh.py vao.jpg ra.jpg --lines "DMX 07|LÊ VĂN HIẾN|ĐÀ NẴNG"
In ra JSON: {"found": true/false, ...}
"""
import argparse
import json
import os
import re
import sys
import unicodedata

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_FONT = os.path.join(HERE, 'fonts', 'Inter-BlackItalic.otf')


def fold(s):
    s = s.replace('Đ', 'D').replace('đ', 'd').replace('Ð', 'D')
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').upper()


def ocr_words(gray):
    import pytesseract
    out = []
    for psm in (3, 11):
        d = pytesseract.image_to_data(gray, lang='vie', config='--psm %d' % psm,
                                      output_type=pytesseract.Output.DICT)
        for i, t in enumerate(d['text']):
            t = t.strip()
            if t and float(d['conf'][i]) > 30:
                out.append({'t': t, 'f': fold(t), 'x': d['left'][i], 'y': d['top'][i],
                            'w': d['width'][i], 'h': d['height'][i],
                            'k': (psm, d['block_num'][i], d['par_num'][i], d['line_num'][i])})
    return out


def find_anchor(words):
    """Từ "DMX" (hoặc "ĐIỆN MÁY XANH") đứng trước một số nhà."""
    cands = []
    for w in words:
        f = re.sub(r'[^A-Z0-9]', '', w['f'])
        if f in ('DMX', 'DMX.') or re.fullmatch(r'DMX\d+', f):
            cands.append(w)
    if not cands:  # "ĐIỆN MÁY XANH 242 ..." trên cùng 1 dòng
        for w in words:
            if re.sub(r'[^A-Z]', '', w['f']) == 'XANH':
                nxt = [v for v in words if v['k'] == w['k'] and v['x'] > w['x'] and re.match(r'\d', v['f'])]
                if nxt:
                    cands.append(w)
    if not cands:
        return None
    return max(cands, key=lambda w: w['h'])


def color_dist(img, c):
    return np.sqrt(((img.astype(np.float32) - np.asarray(c, np.float32)) ** 2).sum(-1))


def text_color(img, box):
    x, y, w, h = box
    roi = img[y:y + h, x:x + w].reshape(-1, 3).astype(np.float32)
    bg = np.median(np.concatenate([img[y, x:x + w], img[y + h - 1, x:x + w],
                                   img[y:y + h, x], img[y:y + h, x + w - 1]]).astype(np.float32), 0)
    d = np.sqrt(((roi - bg) ** 2).sum(-1))
    far = roi[d > np.percentile(d, 75)]
    return np.median(far, 0), bg


def line_components(img, col, bg, anchor):
    """Các dòng chữ cùng màu với dòng neo, nối tiếp nhau theo chiều dọc."""
    H, W = img.shape[:2]
    h = anchor['h']
    x0 = max(0, anchor['x'] - 20 * h); x1 = min(W, anchor['x'] + anchor['w'] + 30 * h)
    y0 = max(0, anchor['y'] - int(0.6 * h)); y1 = min(H, anchor['y'] + 7 * h)
    win = img[y0:y1, x0:x1]
    thr = min(70.0, 0.45 * float(np.sqrt(((np.asarray(col) - np.asarray(bg)) ** 2).sum())))
    m = (color_dist(win, col) < thr).astype(np.uint8)
    # bỏ nét mảnh (viền khung, đường kẻ) — nét chữ dày hơn nhiều
    o = max(3, int(h * 0.07))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((o, o), np.uint8))
    # nối các chữ trong cùng 1 từ/dòng
    k = max(3, int(h * 0.6))
    mm = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (k, 3)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(mm)
    comps = []
    for i in range(1, n):
        cx, cy, cw, ch, area = st[i]
        if ch < 0.35 * h or ch > 2.6 * h or cw < 0.3 * h:
            continue
        fill = m[cy:cy + ch, cx:cx + cw].mean()
        if fill < 0.08 or fill > 0.75:  # quá thưa (nhiễu) hoặc quá đặc (mảng màu, không phải chữ)
            continue
        comps.append({'x': cx + x0, 'y': cy + y0, 'w': cw, 'h': ch})
    # gộp các mảnh cùng hàng, cách nhau không xa thành 1 dòng
    comps.sort(key=lambda c: c['x'])
    rows = []
    for c in comps:
        for r in rows:
            vo = min(c['y'] + c['h'], r['y'] + r['h']) - max(c['y'], r['y'])
            gap = c['x'] - (r['x'] + r['w'])
            if vo > 0.5 * min(c['h'], r['h']) and gap < 1.5 * h:
                nx, ny = min(r['x'], c['x']), min(r['y'], c['y'])
                r['w'] = max(r['x'] + r['w'], c['x'] + c['w']) - nx
                r['h'] = max(r['y'] + r['h'], c['y'] + c['h']) - ny
                r['x'], r['y'] = nx, ny
                break
        else:
            rows.append(dict(c))
    ax, ay = anchor['x'], anchor['y'] + anchor['h'] / 2
    first = [c for c in rows if c['y'] <= ay <= c['y'] + c['h'] and c['x'] <= ax + anchor['w'] and c['x'] + c['w'] >= ax]
    if not first:
        return [], None, (x0, y0)
    lines = [max(first, key=lambda c: c['w'])]
    rest = sorted([c for c in rows if c is not lines[0] and c['y'] > lines[0]['y']], key=lambda c: c['y'])
    for c in rest:
        last = lines[-1]
        gap = c['y'] - (last['y'] + last['h'])
        overlap = min(c['x'] + c['w'], last['x'] + last['w']) - max(c['x'], last['x'])
        if c['y'] + c['h'] <= last['y'] + last['h'] + 0.2 * h:
            continue  # mảnh nhỏ dính vào dòng đã có (vd dấu)
        if gap >= 0.9 * h or len(lines) >= 5:
            break
        if overlap > 0.3 * min(c['w'], last['w']) and 0.6 * last['h'] < c['h'] < 1.6 * last['h']:
            lines.append(c)
    return lines, m, (x0, y0)


def baseline_of(m, c, off):
    x0, y0 = off
    sub = m[c['y'] - y0:c['y'] - y0 + c['h'], c['x'] - x0:c['x'] - x0 + c['w']]
    prof = sub.sum(1)
    rows = np.where(prof > 0.3 * prof.max())[0]
    top, bot = int(rows[0]), int(rows[-1])
    return c['y'] + top, c['y'] + bot  # đỉnh chữ hoa, chân chữ


def inpaint_rows(img, mask, box):
    x0, y0, x1, y1 = box
    out = img.astype(np.float32).copy()
    xs = np.arange(x0, x1)
    for y in range(y0, y1):
        row = mask[y, x0:x1]
        if not row.any():
            continue
        cand = ~row
        if cand.sum() < 4:
            continue
        vals = out[y, x0:x1]
        med = np.median(vals[cand], 0)
        good = cand & (np.sqrt(((vals - med) ** 2).sum(-1)) < 70)
        if good.sum() < 2:
            good = cand
        for c in range(3):
            out[y, xs[row], c] = np.interp(xs[row], xs[good], vals[good, c])
    blur = cv2.GaussianBlur(out, (0, 0), 5)
    soft = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2)[..., None]
    return (out * (1 - soft) + blur * soft).clip(0, 255).astype(np.uint8)


def fit_font(path, cap_h, text, max_w):
    probe = ImageFont.truetype(path, 200)
    b = probe.getbbox('H')
    size = max(8, int(200 * cap_h / (b[3] - b[1])))
    while size > 8:
        f = ImageFont.truetype(path, size)
        if f.getlength(text) <= max_w:
            return f
        size -= 2
    return ImageFont.truetype(path, size)


def edit(src, dst, new_lines, font_path=DEFAULT_FONT):
    img = cv2.imread(src)
    if img is None:
        raise ValueError('Không đọc được ảnh')
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    words = ocr_words(gray)
    anchor = find_anchor(words)
    if not anchor:
        return {'found': False, 'reason': 'Không thấy chữ DMX trên ảnh'}
    col, bg = text_color(img, (anchor['x'], anchor['y'], anchor['w'], anchor['h']))
    lines, m, off = line_components(img, col, bg, anchor)
    if not lines:
        return {'found': False, 'reason': 'Không tách được khối địa chỉ'}
    H, W = img.shape[:2]
    olds = [baseline_of(m, c, off) for c in lines]
    cap = int(olds[0][1] - olds[0][0])
    bx0 = max(0, min(c['x'] for c in lines) - cap // 2); bx1 = min(W, max(c['x'] + c['w'] for c in lines) + cap // 2)
    by0 = max(0, min(c['y'] for c in lines) - cap // 3); by1 = min(H, max(c['y'] + c['h'] for c in lines) + cap // 3)
    # chữ cũ = mọi điểm cùng màu chữ trong khối (cả dấu, chấm), nở thêm để lấy viền/răng cưa
    text = np.zeros((H, W), np.uint8)
    roi = img[by0:by1, bx0:bx1]
    text[by0:by1, bx0:bx1] = (color_dist(roi, col) < min(80.0, 0.5 * float(np.sqrt(((col - bg) ** 2).sum())))).astype(np.uint8)
    o = max(2, int(cap * 0.03))
    text = cv2.morphologyEx(text, cv2.MORPH_OPEN, np.ones((o, o), np.uint8))
    near = cv2.dilate(text, np.ones((max(5, int(cap * 0.35)) | 1,) * 2, np.uint8)).astype(bool)
    # viền sáng/bóng quanh chữ = điểm khác màu nền của hàng, nằm sát chữ
    rowbg = np.median(roi.astype(np.float32), axis=1, keepdims=True)
    diff = np.zeros((H, W), bool)
    diff[by0:by1, bx0:bx1] = np.sqrt(((roi.astype(np.float32) - rowbg) ** 2).sum(-1)) > 40
    k = max(5, int(cap * 0.1)) | 1
    mask = cv2.dilate(text, np.ones((k, k), np.uint8)).astype(bool) | (diff & near)
    mask = cv2.dilate(mask.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    clean = inpaint_rows(img, mask, (bx0, by0, bx1, by1))

    # vị trí các dòng mới
    caps = [b - t for t, b in olds]
    cap_h = int(np.median(caps))
    bases = [b for _, b in olds]
    n_old, n_new = len(lines), len(new_lines)
    if n_new == n_old:
        new_bases = bases
    elif n_old == 1:
        pitch = cap_h * 1.6
        mid = bases[0] - cap_h / 2
        start = mid - pitch * (n_new - 1) / 2 + cap_h / 2
        new_bases = [start + i * pitch for i in range(n_new)]
    else:
        new_bases = list(np.linspace(bases[0], bases[-1], n_new))
    if n_new > 1:  # chừa chỗ cho dấu tiếng Việt (Ẫ, Ễ...) giữa các dòng
        pitch = (new_bases[-1] - new_bases[0]) / (n_new - 1)
        cap_h = int(min(cap_h, pitch / 1.6))
    centers = [c['x'] + c['w'] / 2 for c in lines]
    lefts = [c['x'] for c in lines]
    centered = n_old == 1 or np.std(centers) <= np.std(lefts) + 1
    cx = float(np.median(centers))
    left = float(min(lefts))
    max_w = (max(c['w'] for c in lines)) * 1.12

    pil = Image.fromarray(cv2.cvtColor(clean, cv2.COLOR_BGR2RGB))
    d = ImageDraw.Draw(pil)
    color = tuple(int(v) for v in col[::-1])
    fonts = [fit_font(font_path, cap_h, t, max_w) for t in new_lines]
    size = min(f.size for f in fonts)  # các dòng cùng cỡ cho đều
    font = ImageFont.truetype(font_path, size)
    for t, b in zip(new_lines, new_bases):
        w = font.getlength(t)
        x = cx - w / 2 if centered else left
        d.text((x, b), t, font=font, fill=color, anchor='ls')
    pil.save(dst, quality=93)
    return {'found': True, 'old_lines': n_old, 'box': [int(bx0), int(by0), int(bx1), int(by1)],
            'color': '#%02x%02x%02x' % color, 'font_size': size}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('dst')
    ap.add_argument('--lines', required=True, help='Các dòng mới, ngăn bằng |')
    ap.add_argument('--font', default=DEFAULT_FONT)
    a = ap.parse_args()
    lines = [s.strip() for s in a.lines.split('|') if s.strip()]
    try:
        r = edit(a.src, a.dst, lines, a.font)
    except Exception as e:  # không in đường dẫn/URL ra log công khai
        r = {'found': False, 'reason': 'Lỗi xử lý: %s' % type(e).__name__}
    print(json.dumps(r, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
