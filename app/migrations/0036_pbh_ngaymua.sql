-- 4.92.0: bảo hành khách bỏ bước chốt ngày xuất, nhắc hỏi thăm tính từ ngày mua (27 ngày sau). Phiếu cũ còn chờ chốt thì chuyển sang cách mới.
UPDATE pbh SET hoi=date(ngay,'+27 day'), nhac=CASE cx WHEN 0 THEN '' ELSE nhac END, nhan=CASE cx WHEN 0 THEN 0 ELSE nhan END, cx=1 WHERE hoi>'' OR cx=0;
