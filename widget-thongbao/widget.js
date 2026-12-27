// Thông báo 58250: số tin chưa xem của 5 mục. Chỉ nhận con số và giờ, không có tên hay nội dung tin.
const HOST = "https://dmx58250.nguyenmhuutho.workers.dev", SO = HOST + "/api/wg/mau", MO = HOST + "/#tb";
const EVERY = 15, LATE = 2 * EVERY * 60000;
const NAVY = "#0B1B3F", WELL = "#1B2F5E", INK = "#FFFFFF", GRAY = "#FFFFFFB8", GOLD = "#F2C14E", RED = "#C9152F";
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const ROWS = [["bc", "Báo cáo"], ["tien", "Tiền, đơn"], ["chung", "Tin chung"]];
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

const FORMATS = {};
const parts = (ms, zone) => { const f = FORMATS[zone] ??= new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }), p = {}; f.formatToParts(new Date(ms)).forEach(x => { p[x.type] = x.value; }); return p; };
const dayNo = p => Date.UTC(+p.year, +p.month - 1, +p.day) / 864e5;
const gio = (ms, ctx) => { if (!ms) return "Chưa có tin"; const p = parts(ms, ctx.timeZone), d = dayNo(parts(ctx.now, ctx.timeZone)) - dayNo(p); return d <= 0 ? p.hour + ":" + p.minute : d === 1 ? "Hôm qua" : p.day + "/" + p.month; };
const so = n => (n > 99 ? "99+" : String(n));
const nOf = (s, k) => s.g[k]?.n ?? 0, luc = (s, k) => s.g[k]?.at ?? 0;
const viec = s => nOf(s, "khan") + nOf(s, "xl"), khac = s => ROWS.reduce((a, [k]) => a + nOf(s, k), 0);
const cu = ctx => ctx.state.at > 0 && ctx.now - ctx.state.at > LATE;
const dau = ctx => (!cu(ctx) ? "Thông báo" : ctx.family === "small" ? "Số cũ" : "Số lúc " + gio(ctx.state.at, ctx).toLowerCase());

const lamMoi = () => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Làm mới", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing" }));
const moApp = () => Link(MO, Icon("arrow-square-out", { label: "Mở app 58250", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing" }));
const tieuDe = (ctx, font = 17) => HStack({ height: 32, padding: { horizontal: 4 }, maxWidth: "infinity" }, t(dau(ctx), font, "semibold", LEFT), lamMoi());

// Tấm số: có tin thì nền đỏ (Khẩn) hoặc vàng (Cần làm), hết tin thì nền chìm
const mau = (k, n) => (!n ? [WELL, INK, GRAY] : k === "khan" ? [RED, "#FFFFFF", "#FFFFFFE6"] : [GOLD, NAVY, "#0B1B3FD9"]);
const tam = (ctx, k, ten, kieu, h) => {
  const n = nOf(ctx.state, k), [nen, muc, phu] = mau(k, n), at = gio(luc(ctx.state, k), ctx);
  const num = font => t(so(n), font, "bold", { color: muc, contentTransition: "numericText", accentable: true });
  const box = { height: h, maxWidth: "infinity", background: nen, cornerRadius: 16, padding: { horizontal: 12 } };
  const o = kieu === "dung"
    ? VStack({ align: "leading", spacing: 6, ...box, frameAlign: "leading" }, t(ten, 15, "semibold", { color: muc }), num(48), t(at, 15, "regular", { color: phu }))
    : HStack({ spacing: 8, ...box }, VStack({ align: "leading", spacing: 6, ...LEFT }, t(ten, 15, "semibold", { color: muc }), kieu !== "to" ? null : t(at, 15, "regular", { color: phu })), num(kieu === "to" ? 48 : 28));
  return ctx.family === "small" ? o : Link(MO, o);
};
const xong = (ctx, h, to) => { const o = VStack({ spacing: 8, height: h, maxWidth: "infinity", background: WELL, cornerRadius: 16 },
  Icon("check-circle", { font: to ? 48 : 34, style: "fill", color: GOLD, label: "Hết việc" }), t(to ? "Đã xong hết" : "Đã xong", ctx.family === "small" ? 20 : 28, "bold", { accentable: true })); return ctx.family === "small" ? o : Link(MO, o); };
const haiTam = (ctx, kieu, h, ngang) => { const k = [tam(ctx, "khan", "Khẩn", kieu, h), tam(ctx, "xl", "Cần làm", kieu, h)];
  return !viec(ctx.state) ? xong(ctx, ngang ? h : h * 2 + 8, h > 70) : ngang ? HStack({ spacing: 8 }, k) : VStack({ spacing: 8 }, k); };

const dong = (ctx, h, haiDong) => VStack({ spacing: 0, padding: { horizontal: 4 } }, ROWS.map(([k, ten]) => { const n = nOf(ctx.state, k), at = gio(luc(ctx.state, k), ctx);
  const dem = t(so(n), haiDong ? 20 : 15, "bold", { color: n ? INK : GRAY, contentTransition: "numericText" });
  return Link(MO, haiDong ? HStack({ spacing: 8, height: h, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6, ...LEFT }, t(ten, 15, "semibold"), t(luc(ctx.state, k) ? "Mới nhất " + at.toLowerCase() : at, 13, "regular", { color: GRAY })), dem)
    : HStack({ spacing: 8, height: h, maxWidth: "infinity" }, t(ten, 15, "semibold", LEFT), dem)); }));

const bayNgay = (ctx, h) => { const d = ctx.state.d7, hom = dayNo(parts(ctx.now, ctx.timeZone));
  const ten = i => { const w = new Date((hom - 6 + i) * 864e5).getUTCDay(); return w ? "T" + (w + 1) : "CN"; }, max = Math.max(1, ...d), cao = h - 64;
  return VStack({ align: "leading", spacing: 8, padding: { horizontal: 4 }, height: h, ...LEFT }, t("Tin nhận 7 ngày qua", 15, "semibold"),
    HStack({ align: "bottom", spacing: 8, maxWidth: "infinity" }, d.map((v, i) => VStack({ spacing: 4, maxWidth: "infinity" },
      ZStack({ align: "bottom", height: cao, frameAlign: "bottom" }, VStack({ spacing: 4 }, t(v, 13, i === 6 ? "bold" : "regular", { color: i === 6 ? INK : GRAY }), RoundedRectangle({ radius: 4, width: 24, height: Math.max(4, Math.round(v / max * (cao - 22))), fill: i === 6 ? GOLD : { color: INK, opacity: 0.3 } }))),
      t(ten(i), 13, i === 6 ? "bold" : "regular", { color: i === 6 ? INK : GRAY }))))); };

widget = {
  layout: 2,
  initialState: { at: 0, g: {}, d7: [0, 0, 0, 0, 0, 0, 0] },
  refreshMinutes: EVERY,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const r = await fetch(SO);
    if (!r.ok) throw new Error("HTTP " + r.status + " for thong bao");
    const j = await r.json();
    if (!j || typeof j.g !== "object" || !j.g) throw new Error("thong bao gave another shape");
    const g = {}; for (const k of ["khan", "xl", "bc", "tien", "chung"]) g[k] = { n: Math.max(0, +j.g[k]?.n || 0), at: +j.g[k]?.at || 0 };
    ctx.state.g = g; ctx.state.at = ctx.now;
    ctx.state.d7 = Array.from({ length: 7 }, (_, i) => Math.max(0, +j.d7?.[i] || 0));
  },
  timeline(ctx) { const s = ctx.state, p = parts(ctx.now, ctx.timeZone), dem = ctx.now + (1440 - p.hour * 60 - p.minute) * 60000;
    return [s.at && s.at + LATE + 1000 > ctx.now ? { at: s.at + LATE + 1000, state: {} } : null, { at: dem, state: {} }].filter(Boolean).sort((a, b) => a.at - b.at); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, small = f === "small", s = ctx.state;
    const goc = { containerBackground: { linear: [NAVY, NAVY] }, tint: GOLD, color: INK, fullBleed: true, padding: 16, align: "leading", ...FULL };
    if (!s.at) return VStack({ ...goc, spacing: 0 }, small ? HStack({ height: 32, padding: { horizontal: 4 } }, t("Thông báo", 15, "semibold", LEFT), moApp()) : tieuDe(ctx),
      VStack({ spacing: 8, ...FULL }, Icon("bell", { font: small ? 34 : 48, style: "fill", color: GOLD, label: "Thông báo" }), t(ctx.loadError ? "Chưa lấy được số" : "Đang lấy số", small ? 13 : 15, "semibold")));
    if (small) { const h = Math.floor((H - 32 - 32 - 4 - 8) / 2);
      return VStack({ ...goc, spacing: 4 }, HStack({ height: 32, padding: { horizontal: 4 } }, t(dau(ctx), 15, "semibold", LEFT), moApp()), haiTam(ctx, "gon", h)); }
    if (f === "medium") { const h = Math.floor((H - 40) / 2);
      return HStack({ ...goc, spacing: 16 }, VStack({ width: 136 }, haiTam(ctx, "vua", h)), VStack({ spacing: 0, maxWidth: "infinity" }, tieuDe(ctx, 15), dong(ctx, Math.floor((H - 64) / 3)))); }
    if (f === "extraWide") { const h = Math.floor((H - 32 - 48) / 2);
      return HStack({ ...goc, spacing: 32, align: "top" }, VStack({ spacing: 8, maxWidth: "infinity" }, HStack({ height: 32, padding: { horizontal: 4 } }, t(dau(ctx), 17, "semibold", LEFT)), haiTam(ctx, "to", h)),
        VStack({ spacing: 12, maxWidth: "infinity" }, HStack({ height: 28, maxWidth: "infinity", padding: { horizontal: 4 } }, Spacer(), lamMoi()), dong(ctx, 48, true), bayNgay(ctx, H - 32 - 28 - 144 - 24))); }
    const xl = f === "extraLarge", h = 124, rh = xl ? 52 : Math.floor((H - 32 - 32 - 8 - h - 12) / 3);
    return VStack({ ...goc, spacing: 0 }, tieuDe(ctx), Spacer({ minLength: 8 }), haiTam(ctx, "dung", h, true), Spacer({ minLength: 12 }), dong(ctx, rh, true),
      xl ? Spacer({ minLength: 16 }) : null, xl ? bayNgay(ctx, H - 32 - 32 - 8 - h - 12 - rh * 3 - 16) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 }, Icon("bell", { font: 15, style: "fill", label: "Việc cần xử lý" }), t(ctx.state.at ? so(viec(ctx.state)) : "…", 20, "bold", { color: "primary", minScale: 0.6 })),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, ...LEFT }, Text(dau(ctx), { font: 15, weight: "semibold", lineLimit: 1 }),
      Text(!ctx.state.at ? "Đang lấy số" : viec(ctx.state) ? "Khẩn " + so(nOf(ctx.state, "khan")) + " · Cần làm " + so(nOf(ctx.state, "xl")) : "Đã xong hết", { font: 15, lineLimit: 1, minScale: 0.8 }),
      Text(ctx.state.at ? "Tin khác " + so(khac(ctx.state)) : " ", { font: 15, color: "secondary", lineLimit: 1 })),
    inline: ctx => Text(!ctx.state.at ? "Thông báo 58250" : viec(ctx.state) ? "Khẩn " + so(nOf(ctx.state, "khan")) + " · Cần làm " + so(nOf(ctx.state, "xl")) : "Đã xong hết việc"),
  },
};
