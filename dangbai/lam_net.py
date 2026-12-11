"""Làm nét ảnh nhỏ (ảnh lấy từ RSS thường chỉ 526–565px) bằng Real-ESRGAN "realesr-general-x4v3".

Miễn phí, chạy CPU trên GitHub Actions, khoảng 6–10 giây/ảnh. Ảnh ra cạnh dài 2048px (cỡ lớn nhất Facebook nhận).
Ảnh đã đủ lớn (cạnh dài >= 1080px) thì giữ nguyên.

Dùng: python lam_net.py vao.jpg ra.jpg
"""
import os
import sys
import time
import urllib.request

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL_URL = 'https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth'
MODEL = os.environ.get('LAM_NET_MODEL', os.path.join(HERE, '.model', 'realesr-general-x4v3.pth'))
MIN_SIDE = 1080   # cạnh dài từ mức này trở lên: không cần làm nét
OUT_SIDE = 2048


class SRVGGNetCompact(nn.Module):
    def __init__(self, nf=64, nconv=32, scale=4):
        super().__init__()
        self.scale = scale
        body = [nn.Conv2d(3, nf, 3, 1, 1), nn.PReLU(nf)]
        for _ in range(nconv):
            body += [nn.Conv2d(nf, nf, 3, 1, 1), nn.PReLU(nf)]
        body += [nn.Conv2d(nf, 3 * scale * scale, 3, 1, 1)]
        self.body = nn.ModuleList(body)
        self.upsampler = nn.PixelShuffle(scale)

    def forward(self, x):
        out = x
        for m in self.body:
            out = m(out)
        return self.upsampler(out) + F.interpolate(x, scale_factor=self.scale, mode='nearest')


_NET = None


def net():
    global _NET
    if _NET is None:
        if not os.path.exists(MODEL):
            os.makedirs(os.path.dirname(MODEL), exist_ok=True)
            urllib.request.urlretrieve(MODEL_URL, MODEL)
        sd = torch.load(MODEL, map_location='cpu', weights_only=True)
        sd = sd.get('params_ema', sd.get('params', sd))
        m = SRVGGNetCompact()
        m.load_state_dict(sd)
        _NET = m.eval()
        torch.set_num_threads(max(1, os.cpu_count() or 1))
    return _NET


def _run(img, tile=256, pad=12):
    x = torch.from_numpy(np.asarray(img, np.float32) / 255).permute(2, 0, 1)[None]
    _, _, h, w = x.shape
    s = 4
    out = torch.zeros(1, 3, h * s, w * s)
    m = net()
    with torch.no_grad():
        for y0 in range(0, h, tile):
            for x0 in range(0, w, tile):
                y1, x1 = min(y0 + tile, h), min(x0 + tile, w)
                a, b, c, d = max(0, y0 - pad), max(0, x0 - pad), min(h, y1 + pad), min(w, x1 + pad)
                o = m(x[:, :, a:c, b:d])
                oy, ox = (y0 - a) * s, (x0 - b) * s
                out[:, :, y0 * s:y1 * s, x0 * s:x1 * s] = o[:, :, oy:oy + (y1 - y0) * s, ox:ox + (x1 - x0) * s]
    arr = (out[0].permute(1, 2, 0).clamp(0, 1).numpy() * 255).round().astype(np.uint8)
    return Image.fromarray(arr)


def upscale(src, dst):
    """Trả về dict: done=True nếu đã làm nét, ngược lại reason."""
    im = Image.open(src)
    im.load()
    if im.mode != 'RGB':
        bg = Image.new('RGB', im.size, (255, 255, 255))
        bg.paste(im.convert('RGBA'), mask=im.convert('RGBA').split()[3])
        im = bg
    big = max(im.size)
    if big >= MIN_SIDE:
        return {'done': False, 'reason': 'du-net', 'size': list(im.size)}
    t = time.time()
    out = _run(im)
    side = min(OUT_SIDE, big * 4)
    r = side / max(out.size)
    out = out.resize((round(out.width * r), round(out.height * r)), Image.LANCZOS)
    out.save(dst, 'JPEG', quality=90, optimize=True)
    return {'done': True, 'from': list(im.size), 'to': list(out.size), 'sec': round(time.time() - t, 1)}


if __name__ == '__main__':
    print(upscale(sys.argv[1], sys.argv[2]))
