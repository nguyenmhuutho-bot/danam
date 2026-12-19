/* Bộ icon nét mảnh dùng chung (3.10): thay emoji bằng icon SVG cùng tông.
 * - window.I3(tên, lớp?) → chuỗi <svg>.
 * - Tự đổi emoji trong chữ của trang thành icon (theo dõi DOM). Bỏ qua ô nhập, <option>, <script>,
 *   và phần tử có thuộc tính data-emoji (giữ nguyên emoji ở đó).
 * Nét vẽ theo phong cách Lucide (ISC). Màu theo chữ xung quanh; vài loại cảnh báo có màu riêng.
 */
(function () {
  if (window.I3) return;
  const P = {
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>',
    camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M19 3l3 3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    sunset: '<path d="M12 10V2M5 10l1.4 1.4M2 18h2M20 18h2M19 10l-1.4 1.4M22 22H2M16 6l-4 4-4-4M16 18a4 4 0 0 0-8 0"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
    xc: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    pushpin: '<path d="M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-3"/>',
    trend: '<path d="M3 17 9 11l4 4 8-8"/><path d="M15 7h6v6"/>',
    party: '<path d="M5.8 11.3 2 22l10.7-3.8"/><path d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01M22 2l-2.2.7a2.9 2.9 0 0 0-1.9 3.3v0c.2 1-.5 2-1.5 2.1L15 8.4M8 2l.7 2.2a2.9 2.9 0 0 1-.3 2.6L7 9M11 13c1.9 1.9 3.4 4.2 3 5.1-.4.9-3.1-.3-5-2.1s-3-4.6-2.1-5 3.2 1.1 5.1 3z"/>',
    siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 21h14v-3H5zM12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4"/>',
    star: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
    broom: '<path d="m19 3-7.5 7.5"/><path d="M11 9.5 14.5 13c-1 3-3.5 6.5-7 8L3 16.5C4.5 13 8 10.5 11 9.5z"/><path d="m7 17 2-2"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
    belloff: '<path d="M6 16.5V11a6 6 0 0 1 9-5.2M18 11v5.5l1.5 1.5H8M10 20.5a2.2 2.2 0 0 0 4 0M3 3l18 18"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    store: '<path d="M3 9 4.5 4h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    plus: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    fire: '<path d="M12 22c4 0 7-2.7 7-7 0-4-3-6.5-4-10-2 2-2.5 4-2.5 5.5C11 9 9.5 7.5 9 5c-3 2.5-4 6-4 10 0 4.3 3 7 7 7z"/>',
    upload: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L22 7H6"/>',
    wave: '<path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10M10 9.5v-6a1.5 1.5 0 0 1 3 0V10M13 5.5a1.5 1.5 0 0 1 3 0V11M16 8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L3 15a1.5 1.5 0 0 1 2.3-2L7 14.5"/>',
    chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10 6 3h4l2 5M15.5 10 18 3h-4l-1.4 3.5"/>',
    timer: '<circle cx="12" cy="14" r="8"/><path d="M12 10v4M10 2h4M12 2v4"/>',
    stop: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    ruler: '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>',
    file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
    news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    sparkle: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v1M15 13v1M2 14h2M20 14h2"/>',
    school: '<path d="m22 9-10-5L2 9l10 5z"/><path d="M6 11v5c2 2 10 2 12 0v-5"/>',
    handshake: '<path d="m11 17 2 2a1 1 0 0 0 1.4 0l.6-.6M14 14l2.5 2.5a1 1 0 0 0 1.4 0l.6-.6a1 1 0 0 0 0-1.4L14.5 10.5M3 10l4-4 5 1 2-1 7 5-2 3M3 10l6 6"/>',
    scale: '<path d="M12 3v18M5 21h14M6 7h12M6 7l-3 7a3.5 3.5 0 0 0 6 0zM18 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
    sleep: '<path d="M4 8h6l-6 8h6M14 4h4l-4 5h4"/>',
    pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
    road: '<path d="M6 21 9 3M18 21 15 3M12 6v2M12 11v2M12 16v2"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M15 10h3M15 14h3"/>',
    receipt: '<path d="M5 3v18l2.5-1.5L10 21l2-1.5 2 1.5 2.5-1.5L19 21V3l-2.5 1.5L14 3l-2 1.5L10 3 7.5 4.5z"/><path d="M9 9h6M9 13h6"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    plug: '<path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/>',
    drop: '<path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11z"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>',
    wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    test: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    turtle: '<path d="M4 15a8 6 0 0 1 16 0zM2 15h20M7 15v3M17 15v3M20 12l2-1"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
    down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    speak: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>',
    factory: '<path d="M2 20V9l6 4V9l6 4V4h4l2 16z"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
    snow: '<path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1 19.1 4.9"/>',
    spin: '<path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.8 1 6.4 2.6L21 8"/><path d="M21 3v5h-5"/>',
    laptop: '<rect x="4" y="4" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 10v4M10 10v4"/>',
    printer: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/>',
    game: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.6-2h6l1.6 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    muscle: '<path d="M7 20c-2-1-3-4-2-7l3-8h4l-1 4h3c4 0 7 3 6 7-1 3-4 4-6 4z"/>',
    pot: '<path d="M3 10h18M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7M9 6V5M12 6V4M15 6V5"/>',
    cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M7 2v3M11 2v3"/>',
    folders: '<path d="M8 4h4l2 2h6a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M3 8v11a1 1 0 0 0 1 1h13"/>',
    stetho: '<path d="M5 3v6a5 5 0 0 0 10 0V3M10 14v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="12" r="2"/>',
    dot: '<circle cx="12" cy="12" r="6" fill="currentColor" stroke="none"/>',
    send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>'
  };
  /* emoji → [icon, màu?] (màu ngữ nghĩa; không có = theo chữ) */
  const R = '#E11D48', G = '#16A34A', A = '#D97706', B = '#2563EB', Y = '#F5B800';
  const EMO = {
    '📣': ['megaphone'], '📢': ['megaphone'], '📷': ['camera'], '👥': ['users'], '👤': ['user'], '🧑': ['user'], '⏳': ['hourglass'], '📋': ['clipboard'],
    '🗑': ['trash'], '⏰': ['alarm'], '🕘': ['clock'], '🕒': ['clock'], '🕑': ['clock'], '⏱': ['timer'], '🔒': ['lock'], '🔐': ['lock'], '🔓': ['unlock'],
    '😴': ['sleep'], '💤': ['sleep'], '⚠': ['alert', A], '✅': ['check', G], '❌': ['xc', R], '⛔': ['ban', R], '🚫': ['ban', R], '📍': ['pin'], '📌': ['pushpin'],
    '📊': ['chart'], '📈': ['trend'], '🎉': ['party'], '🚨': ['siren', R], '⭐': ['star', Y], '🧹': ['broom'], '🗺': ['map'], '🧭': ['compass'], '📦': ['box'], '📝': ['note'],
    '🔔': ['bell'], '🔕': ['belloff'], '📅': ['cal'], '🗓': ['cal'], '🏬': ['store'], '🏪': ['store'], '⚙': ['gear'], '🏆': ['trophy', Y], '✏': ['edit'], '✍': ['pen'],
    '🔄': ['refresh'], '🔁': ['repeat'], '➕': ['plus'], '🌙': ['moon'], '☀': ['sun'], '🌤': ['sun'], '🌇': ['sunset'], '🖼': ['image'], '🔥': ['fire', '#EA580C'],
    '📤': ['upload'], '⬆': ['up'], '📥': ['download'], '⬇': ['down'], '📮': ['mail'], '📨': ['mail'], '🎯': ['target'], '🔗': ['link'], '❔': ['help'], '💾': ['save'],
    '🛒': ['cart'], '👋': ['wave'], '💬': ['chat'], '🗣': ['speak'], '🥇': ['medal', '#D4A100'], '🥈': ['medal', '#8E99A8'], '🥉': ['medal', '#B4692F'], '🏅': ['medal', Y],
    '📏': ['ruler'], '📞': ['phone'], '🔑': ['key'], '📲': ['mobile'], '📱': ['mobile'], '📁': ['folder'], '🗂': ['folders'], '🔍': ['search'], '👁': ['eye'], '👀': ['eye'],
    '🔀': ['shuffle'], '📄': ['file'], '📜': ['news'], '📒': ['book'], '📖': ['book'], '📘': ['book'], '📇': ['card'], '🧾': ['receipt'], '🆕': ['sparkle', B], '✨': ['sparkle', Y],
    '🤖': ['bot'], '🏫': ['school'], '🤝': ['handshake'], '⚖': ['scale'], '⏸': ['pause'], '🛣': ['road'], '📺': ['tv'], '🔌': ['plug'], '💧': ['drop'], '🚰': ['drop'],
    '🎧': ['headphones'], '📶': ['wifi'], '🎵': ['music'], '⚡': ['bolt', Y], '🧪': ['test'], '🏢': ['building'], '🏠': ['home'], '🏭': ['factory'], '🐢': ['turtle'],
    '🎤': ['mic'], '🔻': ['down', R], '💰': ['money'], '🛠': ['tool'], '🔊': ['speak'], '❄': ['snow'], '🧊': ['snow'], '🌀': ['spin'], '💻': ['laptop'], '🔋': ['battery'],
    '🖨': ['printer'], '🎮': ['game'], '💡': ['bulb'], '🎁': ['gift'], '💪': ['muscle'], '🍳': ['pot'], '🍲': ['pot'], '🍚': ['pot'], '☕': ['cup'], '🩺': ['stetho'],
    '🧺': ['box'], '🧴': ['drop'], '🛁': ['drop'],
    '🟢': ['dot', '#22C55E'], '🔴': ['dot', '#EF4444'], '🟡': ['dot', '#EAB308'], '🔵': ['dot', '#3B82F6'], '⚪': ['dot', '#CBD5E1']
  };
  const svg = (k, cls, color) => '<svg class="' + (cls || 'i3') + '" viewBox="0 0 24 24" aria-hidden="true"' + (color ? ' style="color:' + color + '"' : '') + '>' + (P[k] || '') + '</svg>';
  window.I3 = (k, cls) => svg(k, cls);
  window.I3P = P;

  const keys = Object.keys(EMO).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const RE = new RegExp('(?:' + keys.join('|') + ')\\uFE0F?', 'g');
  const TEST = new RegExp('(?:' + keys.join('|') + ')');
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, SELECT: 1, svg: 1, SVG: 1, TITLE: 1, CODE: 1, PRE: 1 };
  const css = document.createElement('style');
  css.setAttribute('data-keep', '');
  css.textContent = '.i3,.i3e{width:1.08em;height:1.08em;vertical-align:-.17em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none;display:inline-block}' +
    '.i3e{margin-right:.08em}';
  (document.head || document.documentElement).appendChild(css);

  function fixText(tn) {
    const s = tn.nodeValue;
    if (!s || !TEST.test(s)) return;
    const p = tn.parentNode; if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-emoji],svg,textarea,select,[contenteditable]'))) return;
    // <option>, title: chỉ bỏ emoji (không vẽ được icon)
    const frag = document.createDocumentFragment();
    let last = 0; RE.lastIndex = 0; let m;
    while ((m = RE.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      const e = EMO[m[0].replace('\uFE0F', '')];
      const span = document.createElement('span');
      span.innerHTML = svg(e[0], 'i3e', e[1]);
      frag.appendChild(span.firstChild);
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    p.replaceChild(frag, tn);
  }
  function stripOpt(el) {   // ô chọn: bỏ emoji, giữ chữ
    el.querySelectorAll && el.querySelectorAll('option').forEach(o => { if (TEST.test(o.textContent)) o.textContent = o.textContent.replace(RE, '').replace(/^\s+/, ''); });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1 || SKIP[root.nodeName]) { if (root.nodeName === 'SELECT') stripOpt(root); return; }
    if (root.closest && root.closest('[data-emoji]')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    let n; while ((n = w.nextNode())) if (TEST.test(n.nodeValue)) list.push(n);
    list.forEach(fixText);
    stripOpt(root);
  }
  window.I3fix = walk;
  let q = new Set(), sch = false;
  const flush = () => { sch = false; const a = [...q]; q = new Set(); a.forEach(n => { if (n.isConnected) walk(n); }); };
  const mo = new MutationObserver(ms => {
    ms.forEach(m => {
      if (m.type === 'characterData') q.add(m.target);
      else m.addedNodes.forEach(n => q.add(n));
    });
    if (!sch) { sch = true; Promise.resolve().then(flush); }
  });
  const start = () => { walk(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  // Đổi tiêu đề thẻ document (chỉ bỏ emoji)
})();
