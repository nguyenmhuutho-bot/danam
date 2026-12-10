# 3 dòng cần chèn vào file `Mã.gs`

**1. Hàm `doGet`** — tìm dòng:
```js
  if (e && e.parameter && e.parameter.p === 'llv') return llvPage_(e); // web Lịch làm việc (LLV.gs)
```
Chèn **ngay bên dưới**:
```js
  if (e && e.parameter && /^(dangbai|dbimg)$/.test(e.parameter.p)) return dbDoGet_(e); // Đăng bài (DangBai.gs)
```

**2. Hàm `doPost`** — tìm dòng:
```js
  if (!whCheck_(e)) return ContentService.createTextOutput('OK'); // sai mã webhook (HeThong.gs)
```
Chèn **ngay bên trên**:
```js
  if (body.dbImg) return dbImgPost_(body.dbImg); // GitHub gửi ảnh đã sửa (DangBai.gs)
```

**3. Hàm `doPost`** — tìm dòng:
```js
    BOT_HIT_ = false;
```
Chèn **ngay bên dưới**:
```js
    if (dbLineSafe_(ev)) return; // lệnh LINE #dang #duyet #ok… (DangBai.gs)
```
