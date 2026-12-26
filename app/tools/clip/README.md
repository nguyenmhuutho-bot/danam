# Clip hướng dẫn cho nhân viên, PG (MP4 dọc 1080×1920, có giọng đọc)

Chạy trong 1 thư mục tạm (T = `app/tools/clip`), hình + tiếng + video KHÔNG đưa vào repo:

1. Máy thử: `bash app/tools/hd/may-thu.sh <thư mục> 8799` (cổng khác thì đặt biến `MT=http://localhost:<cổng>`).
2. Giọng: `python -m venv tts && tts/bin/pip install vieneu faster-whisper pillow` (VieNeu-TTS, miễn phí, chạy tại máy; chạy lần đầu bỏ dòng `HF_HUB_OFFLINE` trong doc.py để tải mô hình).
3. Hình: `node T/chup.mjs nv a` (từng bước của mọi bài trong hd-bai.js) · `node T/phu.mjs` rồi `node T/hinh.mjs` (hộp bật thông báo, màn hoàn tất, hình minh hoạ iPhone + LINE).
4. Lời: sửa `kb-nv.mjs` (`*chữ*` tô vàng, `{hiện|đọc}` khi chữ hiện khác chữ đọc), `node T/kb-nv.mjs` ra nv1–nv3.json.
5. Đọc: `python T/doc.py "Kim Thanh" 0 1 nv1.json nv2.json nv3.json` (tự nghe lại, chưa rõ thì đọc lại; câu đã có thì bỏ qua) → `python T/tieng.py "Kim Thanh" nv1`.
6. Dựng: `node T/dung.mjs nv1 anh 3,20,60` xem thử vài khung (thư mục k/) → `node T/dung.mjs nv1` ra nv1.mp4.

Bản gửi nhân viên (anh chốt 26/12: giọng nam thanh, đọc nhanh, lời ngắn mà đủ ý, dưới 1 phút) = `kb-ngan.mjs` → nv.json, giọng "Minh Đức" (167 Hz), `python T/tieng.py "Minh Đức" nv 1.6`. Đức Trí quá trầm (99 Hz), Minh Triết nhoè chữ. Cùng tệp ra luôn `pg.json` (PG) và `ld.json` (Leader ngày + Leader hình ảnh), dựng y như nv. Hình thêm: `node T/chup.mjs pg a`, `node T/chup.mjs ld a`, `node T/leader.mjs` (máy thử phải có phiên TOKLN = người trực BCNB - MXH hôm đó, và `cca_cfg.ds.ha` giống app thật: 4 khu). Âm lượng: anh báo mở hết cỡ vẫn nhỏ, nên `dung.mjs` nén + đẩy lên khoảng -9 LUFS; đừng hạ xuống. `kb-nv.mjs` là bản dài 3 phần, giữ để lấy ý.

**Kiểu chốt cuối (26/12, anh yêu cầu): cả 15 clip nói vui kiểu TikTok, xưng "Anh", gọi "các con vợ", giọng "Minh Đức", đọc chậm lại 1.25 và nghỉ rõ giữa câu (`python T/tieng.py "Minh Đức" <ma> 1.25`; 1.5–1.6 bị chê nhanh, câu chồng lên nhau). Không có thẻ xanh mở đầu: khung hình đầu tiên là màn của chức năng + tên to, mỗi clip 1 màu (`bia` trong ve.html, `BIA` trong kb-*.mjs; xem nhanh mọi bìa: `node T/bia.mjs`).** Lời vui nhưng nút, giờ hạn, điều kiện phải đúng app.

`kb-ngan.mjs` = nv, pg, ld · `kb-menu.mjs` = 12 clip từng chức năng `m-*` (NV: bg pbh snv vpp ca · dùng chung: pop pmh tr kk qst · PG: pgbh pgca). Hình thêm: `node T/menu.mjs` (ảnh bảo hành gửi khách, trang Phiếu mua hàng chạy với mã giả) + `node T/chup.mjs pg a nghi`. Sửa chức năng nào thì sửa câu, chụp lại hình rồi dựng lại đúng clip đó.

LINE giới hạn độ dài mỗi video nên giữ mỗi phần dưới 5 phút.
