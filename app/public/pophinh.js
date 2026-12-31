/* Hình minh hoạ theo nhóm hàng cho In popup giá: nét đen đặc, 2 màu (mực I, giấy G) để in 1 bit trên giấy vàng không vỡ.
   Mỗi hình nằm trong ô 100 × 100. window.POPH = { nhan(tên sản phẩm) → mã nhóm | '', ve(c, mã, x, y, cạnh, mực, giấy), DS: [[mã, tên nhóm]] } */
(function () {
  const khoa = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  // f = tô mực · g = tô giấy · s = nét mực · t = nét giấy. R ô bo góc, C tròn, P đường SVG
  const nut = (k, x, y) => k.C(x, y, 2.6, 'g');
  const V = {
    tivi: k => { k.R(2, 14, 96, 62, 5, 'f'); k.R(7, 19, 86, 50, 2, 'g'); k.P('M7 69 L7 56 L30 36 L48 54 L62 42 L93 66 L93 69Z', 'f'); k.C(74, 32, 6, 'f'); k.P('M26 76 L18 90 M74 76 L82 90', 's', 6); },
    maylanh: k => { k.R(2, 18, 96, 36, 8, 'f'); k.P('M8 42 H92', 't', 3); k.R(12, 46, 76, 4, 2, 'g'); k.R(74, 26, 14, 8, 2, 'g'); k.P('M24 62 q-7 8 0 14 q7 7 0 14 M50 62 q-7 8 0 14 q7 7 0 14 M76 62 q-7 8 0 14 q7 7 0 14', 's', 5); },
    tulanh: k => { k.R(20, 2, 60, 92, 6, 'f'); k.P('M20 36 H80', 't', 3.5); k.P('M29 14 V28 M29 45 V66', 't', 5); k.R(54, 12, 17, 12, 2, 'g'); k.P('M28 94 V98 M72 94 V98', 's', 7); },
    sbs: k => { k.R(12, 2, 76, 92, 6, 'f'); k.P('M50 2 V94', 't', 3.5); k.P('M43 34 V62 M57 34 V62', 't', 5); k.R(20, 26, 14, 20, 2, 'g'); k.P('M20 94 V98 M80 94 V98', 's', 7); },
    tudong: k => { k.R(4, 28, 92, 60, 6, 'f'); k.R(2, 14, 96, 17, 6, 'f'); k.P('M4 32.5 H96', 't', 3.5); k.R(40, 21, 20, 5, 2, 'g'); k.P('M50 44 V76 M36 52 L64 68 M64 52 L36 68', 't', 4); k.P('M14 88 V94 M86 88 V94', 's', 7); },
    tumat: k => { k.R(20, 2, 60, 92, 5, 'f'); k.R(27, 18, 46, 68, 2, 'g'); k.P('M27 41 H73 M27 64 H73', 's', 3); [[33, 26], [44, 26], [55, 26], [33, 49], [44, 49], [55, 49], [33, 72], [44, 72], [55, 72]].forEach(a => k.R(a[0], a[1], 7, 14, 2, 'f')); k.R(34, 7, 32, 6, 2, 'g'); k.P('M28 94 V98 M72 94 V98', 's', 7); },
    maygiat: k => { k.R(11, 2, 78, 93, 7, 'f'); k.R(18, 9, 24, 9, 2, 'g'); nut(k, 66, 13.5); k.C(78, 13.5, 4.5, 'g'); k.P('M11 24 H89', 't', 3); k.C(50, 58, 29, 'g'); k.C(50, 58, 23.5, 'f'); k.C(50, 58, 18.5, 'g'); k.P('M31.8 60 q9 -8 18 0 t18.4 0 A18.5 18.5 0 0 1 31.8 60Z', 'f'); k.C(44, 50, 2.6, 'f'); k.C(55, 47, 3.4, 'f'); },
    giattren: k => { k.R(13, 18, 74, 78, 7, 'f'); k.P('M17 18 L23 3 H77 L83 18Z', 'f'); k.P('M27 14 L30 7.5 H58 L58 14Z', 'g'); k.C(70, 11, 3.4, 'g'); k.R(21, 24, 58, 20, 4, 'g'); k.R(26, 28, 48, 12, 3, 'f'); k.P('M24 66 q6.5 -8 13 0 t13 0 t13 0 t13 0 M24 80 q6.5 -8 13 0 t13 0 t13 0 t13 0', 't', 4); },
    maysay: k => { k.R(11, 2, 78, 93, 7, 'f'); k.R(18, 9, 24, 9, 2, 'g'); k.C(78, 13.5, 4.5, 'g'); k.P('M11 24 H89', 't', 3); k.C(50, 58, 28, 'g'); k.P('M38 44 q-6 7 0 14 q6 7 0 14 M50 44 q-6 7 0 14 q6 7 0 14 M62 44 q-6 7 0 14 q6 7 0 14', 's', 4.6); },
    ruachen: k => { k.R(11, 4, 78, 91, 6, 'f'); k.P('M11 22 H89', 't', 3); k.R(18, 10, 26, 6, 2, 'g'); nut(k, 68, 13); nut(k, 78, 13); k.C(43, 57, 21, 'g'); k.C(43, 57, 15, 'f'); k.C(43, 57, 11.5, 'g'); k.P('M71 36 V78 M77 36 V48 Q77 54 71 54 M65 36 V48 Q65 54 71 54', 't', 3.6); },
    nuocnong: k => { k.R(22, 4, 56, 66, 10, 'f'); k.C(50, 30, 13, 'g'); k.P('M50 20 Q59 30 56 35 A6.5 6.5 0 0 1 44 35 Q41 30 50 20Z', 'f'); k.R(36, 52, 28, 6, 3, 'g'); k.P('M34 70 V82 M66 70 V80 Q66 90 76 90', 's', 5); k.P('M34 86 V89 M26 86 L24 90 M42 86 L44 90 M34 94 V97 M25 95 L24 98 M43 95 L44 98', 's', 3.6); },
    locnuoc: k => { k.R(24, 2, 52, 94, 6, 'f'); k.R(31, 9, 38, 24, 3, 'g'); k.P('M50 12 Q59 22 56 26 A6.5 6.5 0 0 1 44 26 Q41 22 50 12Z', 'f'); k.R(31, 41, 38, 30, 3, 'g'); k.P('M41 41 V48 M59 41 V48', 's', 5); k.P('M44 55 H56 L54 69 H46Z', 'f'); k.R(33, 80, 34, 4, 2, 'g'); },
    lockk: k => { k.R(22, 4, 56, 90, 12, 'f'); k.P('M33 13 H67', 't', 4); k.C(50, 34, 12, 'g'); k.C(50, 34, 6, 'f'); for (let y = 56; y < 86; y += 9) k.P('M32 ' + y + ' H68', 't', 4); k.P('M8 24 q-6 8 0 16 q6 8 0 16 M92 24 q-6 8 0 16 q6 8 0 16', 's', 4.4); },
    quat: k => { k.C(50, 34, 33, 'f'); k.C(50, 34, 28, 'g'); for (let i = 0; i < 3; i++) k.X(50, 34, i * 120, 'M50 34 Q34 24 42 9 Q57 6 60 18 Q60 28 50 34Z', 'f'); k.C(50, 34, 6.5, 'g'); k.C(50, 34, 4.5, 'f'); k.R(46, 66, 8, 22, 1, 'f'); k.R(26, 87, 48, 9, 4.5, 'f'); },
    quatdh: k => { k.R(22, 3, 56, 86, 6, 'f'); k.R(29, 10, 42, 34, 3, 'g'); k.P('M29 18 H71 M29 27 H71 M29 36 H71', 's', 3.4); k.C(37, 53, 3, 'g'); k.C(50, 53, 3, 'g'); k.C(63, 53, 3, 'g'); k.R(29, 62, 42, 20, 3, 'g'); k.P('M29 73 q5.2 -6 10.5 0 t10.5 0 t10.5 0 t10.5 0 V79 a3 3 0 0 1 -3 3 H32 a3 3 0 0 1 -3 -3Z', 'f'); k.C(31, 93, 5, 'f'); k.C(69, 93, 5, 'f'); },
    hutbui: k => { k.P('M36 64 Q18 40 34 16 Q44 4 58 12 L84 84', 's', 6); k.R(66, 84, 32, 11, 4, 'f'); k.P('M4 78 A24 24 0 0 1 52 72 L54 88 H8 Z', 'f'); k.C(20, 84, 12, 'f'); k.C(20, 84, 6, 'g'); k.P('M24 66 Q30 60 38 64', 't', 4); k.C(47, 88, 6.5, 'f'); },
    robot: k => { k.C(50, 50, 46, 'f'); k.C(50, 50, 40, 'g'); k.C(50, 50, 36.5, 'f'); k.C(50, 38, 13, 'g'); k.C(50, 38, 7.5, 'f'); k.R(38, 62, 24, 7, 3.5, 'g'); k.P('M8 72 L-1 84 M12 78 L6 91 M92 72 L101 84 M88 78 L94 91', 's', 3.6); },
    noicom: k => { k.P('M10 42 Q10 14 50 14 Q90 14 90 42Z', 'f'); k.R(8, 46, 84, 42, 16, 'f'); k.R(30, 54, 40, 24, 4, 'g'); k.R(36, 59, 28, 7, 2, 'f'); k.C(41, 72, 2.6, 'f'); k.C(50, 72, 2.6, 'f'); k.C(59, 72, 2.6, 'f'); k.P('M34 14 Q34 5 50 5 Q66 5 66 14', 's', 5); k.R(20, 86, 14, 8, 2, 'f'); k.R(66, 86, 14, 8, 2, 'f'); k.P('M22 34 Q26 24 38 22', 't', 4); },
    apsuat: k => { k.R(10, 38, 80, 52, 12, 'f'); k.P('M14 34 Q16 16 50 16 Q84 16 86 34Z', 'f'); k.R(43, 4, 14, 13, 3, 'f'); k.R(1, 46, 13, 9, 3, 'f'); k.R(86, 46, 13, 9, 3, 'f'); k.R(29, 48, 42, 32, 4, 'g'); k.C(50, 64, 11, 'f'); k.C(50, 64, 7, 'g'); k.P('M50 64 L55 59', 's', 3); },
    noichien: k => { k.P('M20 14 Q22 4 34 4 H66 Q78 4 80 14 L86 84 Q86 95 74 95 H26 Q14 95 14 84Z', 'f'); k.R(32, 11, 36, 15, 4, 'g'); k.C(42, 18.5, 3.2, 'f'); k.C(58, 18.5, 3.2, 'f'); k.P('M17 38 H83', 't', 3.2); k.R(41, 46, 18, 32, 7, 'g'); k.R(45.5, 51, 9, 22, 4, 'f'); },
    bep: k => { k.P('M14 22 H86 L99 72 H1Z', 'f'); k.R(1, 74, 98, 8, 3, 'f'); k.E(32, 44, 15, 10, 't', 3.6); k.E(32, 44, 7, 4.4, 't', 3); k.E(68, 44, 15, 10, 't', 3.6); k.E(68, 44, 7, 4.4, 't', 3); k.P('M32 64 H42 M58 64 H68', 't', 3.6); k.C(50, 64, 3, 'g'); },
    bepga: k => { k.R(3, 46, 94, 34, 6, 'f'); k.C(27, 63, 8.5, 'g'); k.P('M27 63 V56', 's', 4); k.C(73, 63, 8.5, 'g'); k.P('M73 63 V56', 's', 4); k.P('M9 42 H45 M55 42 H91 M14 42 V34 M40 42 V34 M60 42 V34 M86 42 V34', 's', 4.6); [27, 73].forEach(x => k.P('M' + x + ' 10 q10 11 7 18 a7.4 7.4 0 0 1 -14 0 q-3 -7 7 -18Z', 'f')); k.R(12, 80, 12, 7, 1, 'f'); k.R(76, 80, 12, 7, 1, 'f'); },
    hutmui: k => { k.R(34, 2, 32, 34, 2, 'f'); k.P('M32 38 H68 L94 62 H6Z', 'f'); k.R(4, 64, 92, 12, 3, 'f'); k.C(38, 70, 2.6, 'g'); k.C(50, 70, 2.6, 'g'); k.C(62, 70, 2.6, 'g'); k.P('M26 98 q-6 -5 0 -9 q5 -4 0 -8 M50 98 q-6 -5 0 -9 q5 -4 0 -8 M74 98 q-6 -5 0 -9 q5 -4 0 -8', 's', 4.4); },
    loviso: k => { k.R(2, 18, 96, 62, 6, 'f'); k.R(9, 26, 58, 46, 4, 'g'); k.P('M19 40 q6 -7 12 0 t12 0 t12 0 M19 50 q6 -7 12 0 t12 0 t12 0 M19 60 q6 -7 12 0 t12 0 t12 0', 's', 4); k.R(74, 27, 17, 9, 2, 'g'); k.C(82.5, 47, 6, 'g'); k.C(82.5, 63, 6, 'g'); k.P('M82.5 47 V42 M82.5 63 L86 59', 's', 2.8); k.R(12, 80, 12, 6, 1, 'f'); k.R(76, 80, 12, 6, 1, 'f'); },
    lonuong: k => { k.R(2, 14, 96, 70, 6, 'f'); k.R(9, 28, 62, 48, 4, 'g'); k.P('M13 21 H67', 't', 4); k.P('M12 34 H68 M12 68 H68', 's', 3); k.P('M22 62 Q20 44 38 44 Q58 44 58 62Z', 'f'); k.P('M56 56 L64 50', 's', 5); [30, 48, 66].forEach(y => { k.C(84.5, y, 6, 'g'); k.P('M84.5 ' + y + ' V' + (y - 5), 's', 2.8); }); k.R(12, 84, 12, 6, 1, 'f'); k.R(76, 84, 12, 6, 1, 'f'); },
    xay: k => { k.R(38, 1, 24, 7, 2, 'f'); k.R(25, 8, 50, 7, 2, 'f'); k.P('M27 17 H73 L66 60 H34Z', 'f'); k.P('M33 22.5 H67 L62 54.5 H38Z', 'g'); k.P('M35.5 38 q7 -6 14 0 t15 0 L62 54.5 H38Z', 'f'); k.P('M73 22 H84 Q88 22 87 27 L84 42 Q83 47 78 47 H69', 's', 5); k.P('M33 63 H67 L75 95 H25Z', 'f'); k.C(50, 79, 7.5, 'g'); k.P('M50 79 V73', 's', 3); },
    ep: k => { k.P('M36 3 H58 L55 22 H39Z', 'f'); k.R(26, 22, 42, 12, 4, 'f'); k.R(30, 36, 34, 50, 4, 'f'); k.R(20, 86, 54, 9, 4, 'f'); k.P('M64 44 H80 V52', 's', 7); k.P('M71 64 H92 L89 95 H75Z', 'f'); k.P('M76 69 H87 L86 76 H77Z', 'g'); k.C(47, 58, 8, 'g'); k.P('M47 58 V51', 's', 3); },
    sieutoc: k => { k.P('M26 24 H66 L74 82 H18Z', 'f'); k.P('M29 20 Q30 10 46 10 Q62 10 63 20Z', 'f'); k.C(46, 7, 4.5, 'f'); k.P('M26 26 L12 32 L23 44Z', 'f'); k.P('M66 27 H82 Q92 27 90 38 L87 62 Q86 70 78 70', 's', 7); k.R(13, 85, 66, 10, 4, 'f'); k.R(38, 38, 9, 34, 4, 'g'); k.R(38, 54, 9, 18, 4, 'f'); k.P('M42.5 58 V67', 't', 4); },
    binhthuy: k => { k.R(20, 14, 56, 80, 10, 'f'); k.P('M24 12 Q26 3 48 3 Q72 3 74 12Z', 'f'); k.P('M20 22 H8 V34', 's', 7); k.P('M20 28 H76', 't', 3.2); k.R(32, 36, 32, 17, 3, 'g'); k.P('M38 44.5 H52', 's', 4); k.C(58, 44.5, 2.4, 'f'); k.R(43, 60, 10, 26, 3, 'g'); k.R(43, 71, 10, 15, 3, 'f'); k.P('M76 24 Q92 26 90 44', 's', 5); },
    banui: k => { k.P('M3 74 Q8 40 46 38 H84 L96 74Z', 'f'); k.R(1, 78, 97, 9, 3, 'f'); k.P('M38 38 Q40 18 60 18 H78 Q86 18 87 28 L89 42', 's', 8); k.C(62, 56, 9, 'g'); k.P('M62 56 L67 51', 's', 3.4); k.P('M22 64 H44', 't', 4.4); },
    saytoc: k => { k.P('M22 16 H62 A24 24 0 0 1 62 64 H22 L10 56 V24Z', 'f'); k.P('M8 22 V58 M1 26 V54', 's', 4); k.C(62, 40, 13, 'g'); k.C(62, 40, 7, 'f'); k.P('M52 66 H72 L66 97 H48Z', 'f'); k.R(54, 74, 9, 12, 3, 'g'); k.P('M22 32 H40 M22 48 H40', 't', 3.6); },
    loa: k => { k.R(20, 2, 60, 95, 7, 'f'); k.C(50, 23, 12, 'g'); k.C(50, 23, 7.5, 'f'); k.C(50, 23, 2.6, 'g'); k.C(50, 64, 24, 'g'); k.C(50, 64, 19.5, 'f'); k.C(50, 64, 9, 'g'); k.C(50, 64, 5, 'f'); },
    camera: k => { k.C(50, 36, 33, 'f'); k.C(50, 36, 24, 'g'); k.C(50, 36, 19.5, 'f'); k.C(50, 36, 9, 'g'); k.C(50, 36, 5.5, 'f'); k.C(57.5, 28.5, 3.4, 'g'); k.C(50, 7.6, 2, 'g'); k.P('M34 66 H66 L70 80 H30Z', 'f'); k.R(20, 82, 60, 12, 6, 'f'); k.P('M8 16 Q-2 36 8 56 M92 16 Q102 36 92 56', 's', 5); },
    camngoai: k => { k.X(50, 40, 12, 'M8 24 H84 A5 5 0 0 1 89 29 V51 A5 5 0 0 1 84 56 H8Z', 'f'); k.X(50, 40, 12, 'M8 16 H96 V23 H8Z', 'f'); k.X(50, 40, 12, 'M71 40 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0Z', 'g'); k.X(50, 40, 12, 'M71 40 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0Z', 'f'); k.X(50, 40, 12, 'M18 34 H42 M18 44 H34', 't', 4); k.P('M36 58 L28 80 H10', 's', 8); k.R(2, 64, 9, 32, 3, 'f'); },
    dienthoai: k => { k.R(24, 2, 52, 96, 9, 'f'); k.R(29, 8, 42, 84, 5, 'g'); k.R(41, 11.5, 18, 5, 2.5, 'f'); k.P('M29 66 L46 46 L58 58 L71 44 V87 a5 5 0 0 1 -5 5 H34 a5 5 0 0 1 -5 -5Z', 'f'); k.C(43, 32, 5.5, 'f'); k.P('M42 87 H58', 't', 3); },
    tablet: k => { k.R(12, 2, 76, 96, 7, 'f'); k.R(19, 10, 62, 78, 2, 'g'); [[26, 18], [43, 18], [60, 18], [26, 35], [43, 35], [60, 35]].forEach(a => k.R(a[0], a[1], 12, 12, 3, 'f')); k.P('M19 80 L38 58 L52 72 L64 62 L81 80 V88 H19Z', 'f'); nut(k, 50, 93); },
    laptop: k => { k.R(13, 14, 74, 54, 5, 'f'); k.R(18.5, 19.5, 63, 43, 2, 'g'); k.P('M27 33 H52 M27 42 H64 M27 51 H46', 's', 4.4); k.P('M10 71 H90 L99 84 Q99 88 95 88 H5 Q1 88 1 84Z', 'f'); k.P('M40 77 H60', 't', 4); },
    mayin: k => { k.R(26, 4, 48, 26, 2, 's', 5); k.R(3, 30, 94, 42, 7, 'f'); k.C(84, 41, 3, 'g'); k.C(74, 41, 3, 'g'); k.R(20, 54, 60, 6, 2, 'g'); k.R(25, 58, 50, 38, 2, 'g'); k.P('M27.5 58 V94 H72.5 V58', 's', 5); k.P('M36 70 H64 M36 80 H56', 's', 4.4); },
    dongho: k => { k.P('M34 26 L38 2 H62 L66 26Z M34 74 L38 98 H62 L66 74Z', 'f'); k.R(22, 20, 56, 60, 14, 'f'); k.R(28.5, 26.5, 43, 47, 9, 'g'); k.P('M50 37 V51 L60 57', 's', 5.4); k.R(78, 40, 6, 15, 2, 'f'); },
    tainghe: k => { k.P('M13 62 V48 A37 37 0 0 1 87 48 V62', 's', 8); k.R(6, 54, 24, 38, 9, 'f'); k.R(70, 54, 24, 38, 9, 'f'); k.P('M23 62 V84 M77 62 V84', 't', 4); },
    sacdp: k => { k.R(20, 6, 60, 90, 11, 'f'); k.P('M54 24 L35 54 H48 L44 78 L66 45 H52Z', 'g'); [32, 40, 48].forEach(x => nut(k, x, 14.5)); k.R(58, 11.5, 13, 6, 2, 'g'); },
    noi: k => { k.P('M12 44 H88 V74 Q88 90 72 90 H28 Q12 90 12 74Z', 'f'); k.P('M12 40 Q16 20 50 20 Q84 20 88 40Z', 'f'); k.R(42, 8, 16, 12, 4, 'f'); k.P('M12 54 H3 V64 H12 M88 54 H97 V64 H88', 's', 5); k.P('M24 54 V72 Q24 79 31 79', 't', 4.6); },
    chao: k => { k.C(37, 52, 35, 'f'); k.C(37, 52, 29, 'g'); k.C(37, 52, 25.5, 'f'); k.P('M20 52 A17 17 0 0 1 37 35', 't', 4.4); k.P('M69 38 L95 21', 's', 10); k.C(94, 21.5, 2, 'g'); },
    caphe: k => { k.R(16, 3, 68, 24, 6, 'f'); k.C(32, 15, 4.5, 'g'); k.R(48, 11, 26, 8, 2, 'g'); k.R(16, 24, 24, 62, 2, 'f'); k.R(10, 84, 80, 12, 4, 'f'); k.R(52, 27, 20, 8, 2, 'f'); k.P('M57 36 V46 M67 36 V46', 's', 4); k.P('M48 54 H76 L73 78 H51Z', 'f'); k.P('M76 59 Q86 60 82 67 Q80 71 74 71', 's', 4); },
    binhgn: k => { k.R(34, 2, 32, 17, 5, 'f'); k.P('M32 22 H68 Q76 28 76 38 V88 Q76 98 66 98 H34 Q24 98 24 88 V38 Q24 28 32 22Z', 'f'); k.P('M24 44 H76 M24 82 H76', 't', 3.4); k.P('M36 52 V72', 't', 5); },
    den: k => { k.P('M50 4 A31 31 0 0 1 68 60 Q64 64 64 72 H36 Q36 64 32 60 A31 31 0 0 1 50 4Z', 'f'); k.P('M38 76 H62 M40 84 H60 M45 92 H55', 's', 5.4); k.P('M34 36 A17 17 0 0 1 49 19', 't', 5); }
  };
  // Thứ tự: cùng chỗ bắt đầu trong tên thì dòng trên thắng (cụ thể trước, chung chung sau)
  const DS = [
    ['tivi', 'Tivi', 'tivi|ti vi|smart tv|google tv|qled|oled|tv'],
    ['quatdh', 'Quạt điều hoà', 'quat dieu hoa|quat hoi nuoc|quat lam mat|may lam mat'],
    ['maylanh', 'Máy lạnh', 'may lanh|may dieu hoa|dieu hoa'],
    ['tudong', 'Tủ đông', 'tu dong'], ['tumat', 'Tủ mát', 'tu mat|tu uop'],
    ['sbs', 'Tủ lạnh 2 cánh lớn', 'tu lanh.{0,40}(?:side by side|multi ?door|4 canh|3 canh|french)'], ['tulanh', 'Tủ lạnh', 'tu lanh'],
    ['giattren', 'Máy giặt cửa trên', 'may giat.{0,40}(?:cua tren|long dung)'], ['maygiat', 'Máy giặt cửa trước', 'may giat|thap giat'],
    ['maysay', 'Máy sấy quần áo', 'may say(?! toc)(?! tay)|tu say'], ['ruachen', 'Máy rửa chén', 'may rua (?:chen|bat)'],
    ['nuocnong', 'Máy nước nóng', '(?:may |binh )?(?:tam )?nuoc nong(?! lanh)|binh nong lanh'], ['locnuoc', 'Máy lọc nước', 'may loc nuoc|loc nuoc|cay nuoc'], ['lockk', 'Máy lọc không khí', 'may loc khong khi|loc khong khi|may hut am'],
    ['quat', 'Quạt', 'quat'], ['robot', 'Robot hút bụi', 'robot'], ['hutbui', 'Máy hút bụi', 'may hut bui|hut bui'],
    ['apsuat', 'Nồi áp suất', 'noi ap suat'], ['noichien', 'Nồi chiên', 'noi chien|chien khong dau'], ['noicom', 'Nồi cơm điện', 'noi com'],
    ['bepga', 'Bếp ga', 'bep (?:ga|gas)\\b'], ['hutmui', 'Máy hút mùi', 'may hut mui|hut mui|hut khoi'], ['bep', 'Bếp điện, bếp từ', 'bep'],
    ['loviso', 'Lò vi sóng', 'lo vi song'], ['lonuong', 'Lò nướng', 'lo nuong|lo chien'],
    ['ep', 'Máy ép', 'may ep|may vat'], ['xay', 'Máy xay', 'may xay|may lam sua hat|xay sinh to'], ['caphe', 'Máy pha cà phê', 'may pha|ca phe'],
    ['binhthuy', 'Bình thuỷ điện', 'binh thuy'], ['sieutoc', 'Bình đun siêu tốc', '(?:binh|am|ca) (?:dun|sieu)|sieu toc'], ['binhgn', 'Bình giữ nhiệt', '(?:binh|ly|ca) giu nhiet|binh nuoc'],
    ['banui', 'Bàn ủi', 'ban ui|ban la|cay ui'], ['saytoc', 'Máy sấy tóc', 'may say toc'],
    ['camngoai', 'Camera ngoài trời', 'cam(?:era)?\\b.{0,30}ngoai troi'], ['camera', 'Camera trong nhà', 'camera|webcam'],
    ['tainghe', 'Tai nghe', 'tai nghe|airpods|earbuds'], ['loa', 'Loa', 'loa|dan am thanh|karaoke'],
    ['sacdp', 'Pin sạc dự phòng', '(?:pin )?sac du phong'], ['dongho', 'Đồng hồ', 'dong ho|smartwatch|apple watch|vong deo tay'],
    ['tablet', 'Máy tính bảng', 'may tinh bang|tablet|ipad|galaxy tab'], ['laptop', 'Laptop', 'laptop|macbook|may tinh xach tay'], ['mayin', 'Máy in', 'may in'],
    ['dienthoai', 'Điện thoại', 'dien thoai|iphone|galaxy|redmi|oppo reno'], ['chao', 'Chảo', 'chao'], ['noi', 'Nồi, bộ nồi', 'bo noi|noi'], ['den', 'Đèn', 'den ban|den led|bong den']
  ].map(x => [x[0], x[1], new RegExp('(?:^|[^a-z0-9])(' + x[2] + ')(?![a-z])')]);
  /** Tên sản phẩm → nhóm: chữ nào đứng trước trong tên thì theo chữ đó ("Điện thoại … camera 50MP" là điện thoại) */
  function nhan(ten) { const s = khoa(ten); let r = '', v = 1e9; DS.forEach(([m, , re]) => { const k = re.exec(s); if (!k) return; const i = k.index + k[0].length - k[1].length; if (i < v) { v = i; r = m; } }); return r; }
  function ve(c, ma, x, y, z, I, G) {
    if (!V[ma]) return; c.save(); c.translate(x, y); c.scale(z / 100, z / 100); c.lineCap = c.lineJoin = 'round';
    const to = (p, m, b) => { if (m === 'f' || m === 'g') { c.fillStyle = m === 'f' ? I : G; c.fill(p); } else { c.strokeStyle = m === 's' ? I : G; c.lineWidth = b || 4; c.stroke(p); } };
    const k = { P: (d, m, b) => to(new Path2D(d), m, b), C: (a, b, r, m, n) => { const p = new Path2D(); p.arc(a, b, r, 0, 7); to(p, m, n); }, E: (a, b, r, q, m, n) => { const p = new Path2D(); p.ellipse(a, b, r, q, 0, 0, 7); to(p, m, n); },
      R: (a, b, w, h, r, m, n) => { const p = new Path2D(); if (p.roundRect) p.roundRect(a, b, w, h, r); else p.rect(a, b, w, h); to(p, m, n); }, X: (a, b, g, d, m, n) => { c.save(); c.translate(a, b); c.rotate(g * Math.PI / 180); c.translate(-a, -b); to(new Path2D(d), m, n); c.restore(); } };
    V[ma](k); c.restore();
  }
  window.POPH = { nhan, ve, DS: DS.map(x => [x[0], x[1]]) };
})();
