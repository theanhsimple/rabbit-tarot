/* Rabbit Tarot — Tử Vi Đẩu Số chart engine (an sao Nam phái, giờ Việt Nam).
 *
 * Runs in the browser (window.TuVi) and in Node (`node tu-vi-engine.js 1993-09-02 07:30 nu "Họ tên"`).
 *
 * Ported to JavaScript from lasotuvi by doanguyen (https://github.com/doanguyen/lasotuvi),
 * MIT License, Copyright (c) 2016 doanguyen. Lunar calendar conversion follows the algorithm
 * of Hồ Ngọc Đức (2006), based on Jean Meeus, "Astronomical Algorithms" (1998).
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software
 * and associated documentation files (the "Software"), to deal in the Software without
 * restriction, including without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
 * Software is furnished to do so, subject to the following conditions: The above copyright notice
 * and this permission notice shall be included in all copies or substantial portions of the
 * Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 *
 * Output: palaces are indexed by địa chi, 0 = Tý … 11 = Hợi.
 */
(function (root) {
  'use strict';

  /* ---------------- helpers ---------------- */
  const INT = Math.trunc;                                   // Python int()
  const mod = (a, n) => ((a % n) + n) % n;                  // Python %
  const dichCung = (c, ...k) => { const r = mod(k.reduce((s, x) => s + x, c), 12); return r === 0 ? 12 : r; };
  const khoangCach = (c1, c2, chieu) => chieu === 1 ? mod(c1 - c2 + 12, 12) : mod(c2 - c1 + 12, 12);

  /* ---------------- âm lịch (Hồ Ngọc Đức) ---------------- */
  function jdFromDate(dd, mm, yy) {
    const a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
    let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }
  function jdToDate(jd) {
    let b, c;
    if (jd > 2299160) { const a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT((b * 146097) / 4); }
    else { b = 0; c = jd + 32082; }
    const d = INT((4 * c + 3) / 1461), e = c - INT((1461 * d) / 4), m = INT((5 * e + 2) / 153);
    return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)];
  }
  function newMoon(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    const deltat = T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Jd1 + C1 - deltat;
  }
  function sunLongitude(jdn, tz) {
    const T = (jdn - 2451545.5 - tz / 24) / 36525, T2 = T * T, dr = Math.PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    const omega = 125.04 - 1934.136 * T;
    let L = (L0 + DL - 0.00569 - 0.00478 * Math.sin(omega * dr)) * dr;
    L = L - Math.PI * 2 * Math.floor(L / (Math.PI * 2));
    return INT(L / Math.PI * 6);
  }
  const newMoonDay = (k, tz) => INT(newMoon(k) + 0.5 + tz / 24);
  function lunarMonth11(yy, tz) {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = INT(off / 29.530588853);
    let nm = newMoonDay(k, tz);
    if (sunLongitude(nm, tz) >= 9) nm = newMoonDay(k - 1, tz);
    return nm;
  }
  function leapMonthOffset(a11, tz) {
    const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last, i = 1, arc = sunLongitude(newMoonDay(k + i, tz), tz);
    do { last = arc; i++; arc = sunLongitude(newMoonDay(k + i, tz), tz); } while (arc !== last && i < 14);
    return i - 1;
  }
  /** Dương lịch → âm lịch: [ngày, tháng, năm, nhuận(0|1)] */
  function solarToLunar(dd, mm, yy, tz = 7) {
    const dayNumber = jdFromDate(dd, mm, yy);
    const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
    let monthStart = newMoonDay(k + 1, tz);
    if (monthStart > dayNumber) monthStart = newMoonDay(k, tz);
    let a11 = lunarMonth11(yy, tz), b11 = a11, lunarYear;
    if (a11 >= monthStart) { lunarYear = yy; a11 = lunarMonth11(yy - 1, tz); }
    else { lunarYear = yy + 1; b11 = lunarMonth11(yy + 1, tz); }
    const lunarDay = dayNumber - monthStart + 1;
    const diff = INT((monthStart - a11) / 29);
    let leap = 0, lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      const leapDiff = leapMonthOffset(a11, tz);
      if (diff >= leapDiff) { lunarMonth = diff + 10; if (diff === leapDiff) leap = 1; }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return [lunarDay, lunarMonth, lunarYear, leap];
  }

  /* ---------------- bảng tra ---------------- */
  const CAN = [null, 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const CAN_AD = [0, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1];
  const CAN_LOCTON = [null, 3, 4, 6, 7, 6, 7, 9, 10, 12, 1];
  const CHI = [null, 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const MENH_CHU = [null, 'Tham Lang', 'Cự Môn', 'Lộc Tồn', 'Văn Khúc', 'Liêm Trinh', 'Vũ Khúc', 'Phá Quân', 'Vũ Khúc', 'Liêm Trinh', 'Văn Khúc', 'Lộc Tồn', 'Cự Môn'];
  const THAN_CHU = [null, 'Linh Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ', 'Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ'];
  const HANH = {
    K: {id: 1, ten: 'Kim', cuc: 4, tenCuc: 'Kim tứ cục'},
    M: {id: 2, ten: 'Mộc', cuc: 3, tenCuc: 'Mộc tam cục'},
    T: {id: 3, ten: 'Thủy', cuc: 2, tenCuc: 'Thủy nhị cục'},
    H: {id: 4, ten: 'Hỏa', cuc: 6, tenCuc: 'Hỏa lục cục'},
    O: {id: 5, ten: 'Thổ', cuc: 5, tenCuc: 'Thổ ngũ cục'},
  };
  const BAN_MENH = {
    K1: 'Hải Trung Kim', T1: 'Giản Hạ Thủy', H1: 'Tích Lịch Hỏa', O1: 'Bích Thượng Thổ', M1: 'Tang Đố Mộc',
    T2: 'Đại Khê Thủy', H2: 'Lư Trung Hỏa', O2: 'Thành Đầu Thổ', M2: 'Tùng Bách Mộc', K2: 'Kim Bạch Kim',
    H3: 'Phú Đăng Hỏa', O3: 'Sa Trung Thổ', M3: 'Đại Lâm Mộc', K3: 'Bạch Lạp Kim', T3: 'Trường Lưu Thủy',
    K4: 'Sa Trung Kim', T4: 'Thiên Hà Thủy', H4: 'Thiên Thượng Hỏa', O4: 'Lộ Bàng Thổ', M4: 'Dương Liễu Mộc',
    T5: 'Tuyền Trung Thủy', H5: 'Sơn Hạ Hỏa', O5: 'Đại Trạch Thổ', M5: 'Thạch Lựu Mộc', K5: 'Kiếm Phong Kim',
    H6: 'Sơn Đầu Hỏa', O6: 'Ốc Thượng Thổ', M6: 'Bình Địa Mộc', K6: 'Thoa Xuyến Kim', T6: 'Đại Hải Thủy',
  };
  // [chi 1..12][can 1..10]; only can/chi of the same parity are valid
  const NAP_AM = [null,
    ['K1', 0, 'T1', 0, 'H1', 0, 'O1', 0, 'M1', 0], [0, 'K1', 0, 'T1', 0, 'H1', 0, 'O1', 0, 'M1'],
    ['T2', 0, 'H2', 0, 'O2', 0, 'M2', 0, 'K2', 0], [0, 'T2', 0, 'H2', 0, 'O2', 0, 'M2', 0, 'K2'],
    ['H3', 0, 'O3', 0, 'M3', 0, 'K3', 0, 'T3', 0], [0, 'H3', 0, 'O3', 0, 'M3', 0, 'K3', 0, 'T3'],
    ['K4', 0, 'T4', 0, 'H4', 0, 'O4', 0, 'M4', 0], [0, 'K4', 0, 'T4', 0, 'H4', 0, 'O4', 0, 'M4'],
    ['T5', 0, 'H5', 0, 'O5', 0, 'M5', 0, 'K5', 0], [0, 'T5', 0, 'H5', 0, 'O5', 0, 'M5', 0, 'K5'],
    ['H6', 0, 'O6', 0, 'M6', 0, 'K6', 0, 'T6', 0], [0, 'H6', 0, 'O6', 0, 'M6', 0, 'K6', 0, 'T6'],
  ];
  const napAm = (chi, can) => NAP_AM[chi][can - 1];
  // sinh khắc: hành 1 (bản mệnh) với hành 2 (cục); ids K1 M2 T3 H4 O5
  const SINH = {1: 3, 2: 4, 3: 2, 4: 5, 5: 1};   // A sinh SINH[A]
  const KHAC = {1: 2, 2: 5, 3: 4, 4: 1, 5: 3};   // A khắc KHAC[A]
  function quanHeMenhCuc(menh, cuc) {
    if (menh === cuc) return 'Cục hòa Mệnh';
    if (SINH[menh] === cuc) return 'Mệnh sinh Cục';
    if (SINH[cuc] === menh) return 'Cục sinh Mệnh';
    if (KHAC[menh] === cuc) return 'Mệnh khắc Cục';
    return 'Cục khắc Mệnh';
  }
  const CUNG_CHU = ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ'];
  const TRANG_SINH = ['Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'];

  // độ sáng theo cung (index 1..12 = Tý..Hợi); M miếu, V vượng, Đ đắc, B bình, H hãm
  const BRIGHT = {
    'Tử Vi': 'BĐMBVMMĐMBVB', 'Liêm Trinh': 'VĐVHMHVĐVHMH', 'Thiên Đồng': 'VHMĐHĐHHMHHĐ',
    'Vũ Khúc': 'VMVĐMHVMVĐMH', 'Thái Dương': 'HĐVVVMMĐHHHH', 'Thiên Cơ': 'ĐĐHMMVĐĐVMMH',
    'Thái Âm': 'VĐHHHHHĐVMMM', 'Tham Lang': 'HMĐHVHHMĐHVH', 'Cự Môn': 'VHVMHHVHĐMHĐ',
    'Thiên Tướng': 'VĐMHVĐVĐMHVĐ', 'Thiên Lương': 'VĐVVMHMĐVHMH', 'Thất Sát': 'MĐMHHVMĐMHHV',
    'Phá Quân': 'MVHHĐHMVHHĐH',
    'Đà La': 'HĐHHĐHHĐHHĐH', 'Kình Dương': 'HĐHHĐHHĐHHĐH', 'Linh Tinh': 'HHĐĐĐĐĐHHHHH',
    'Hỏa Tinh': 'HHĐĐĐĐĐHHHHH', 'Văn Xương': 'HĐHĐHĐHĐHHĐĐ', 'Văn Khúc': 'HĐHĐHĐHĐHHĐĐ',
    'Địa Không': 'HHĐHHĐHHĐHHĐ', 'Địa Kiếp': 'HHĐHHĐHHĐHHĐ',
  };
  // Thiên Phủ is not in lasotuvi's brightness table; use the common Nam phái table
  BRIGHT['Thiên Phủ'] = 'MBMBVĐMĐVĐMĐ';

  const CHINH_TINH = ['Tử Vi', 'Liêm Trinh', 'Thiên Đồng', 'Vũ Khúc', 'Thái Dương', 'Thiên Cơ', 'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân'];
  const LUC_SAT = ['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh'];

  /** Giờ đồng hồ (0–23) → chi giờ 1..12 (Tý = 23:00–00:59). */
  const chiGioTuDongHo = h => INT(mod(h + 1, 24) / 2) + 1;

  /**
   * Lập lá số.
   * @param {object} o  {ngay, thang, nam (dương lịch), gio: chi giờ 1..12, gioiTinh: 'nam'|'nu',
   *                     ten?, amLich?: true nếu ngày nhập là âm lịch, thangNhuan?: bool, tz?: 7}
   */
  function lapLaSo(o) {
    const tz = o.tz == null ? 7 : o.tz;
    const gio = o.gio, gt = o.gioiTinh === 'nam' ? 1 : -1;
    if (!(gio >= 1 && gio <= 12)) throw new Error('Giờ sinh không hợp lệ.');
    let nn, tt, nnnn, nhuan, dd, mm, yy;
    if (o.amLich) {
      [nn, tt, nnnn, nhuan] = [o.ngay, o.thang, o.nam, o.thangNhuan ? 1 : 0];
      [dd, mm, yy] = lunarToSolar(nn, tt, nnnn, nhuan, tz);
    } else {
      [dd, mm, yy] = [o.ngay, o.thang, o.nam];
      const t = new Date(Date.UTC(yy, mm - 1, dd));
      if (t.getUTCDate() !== dd || t.getUTCMonth() !== mm - 1) throw new Error('Ngày sinh không hợp lệ.');
      [nn, tt, nnnn, nhuan] = solarToLunar(dd, mm, yy, tz);
    }
    if (nnnn < 1900 || nnnn > 2100) throw new Error('Năm sinh cần nằm trong khoảng 1900–2100.');

    const canNam = mod(nnnn + 6, 10) + 1, chiNam = mod(nnnn + 8, 12) + 1;
    const canThang = mod(nnnn * 12 + tt + 3, 10) + 1, chiThang = mod(tt + 1, 12) + 1;
    const jd = jdFromDate(dd, mm, yy);
    const canNgay = mod(jd + 9, 10) + 1, chiNgay = mod(jd + 1, 12) + 1;
    let canGio = mod(mod((jd - 1) * 2, 10) + gio, 10); if (canGio === 0) canGio = 10;
    const adNam = CAN_AD[canNam], adNamNu = gt * adNam;

    /* cung */
    const cungMenh = dichCung(3, tt - 1, -gio + 1);
    const cungThan = dichCung(3, tt - 1, gio - 1);
    const cells = Array.from({length: 13}, (_, i) => ({chi: i, sao: [], tuan: false, triet: false}));
    for (let k = 0; k < 12; k++) cells[dichCung(cungMenh, k)].fn = CUNG_CHU[k];
    const canDan = mod(canNam * 2 + 1, 10) || 10;           // can của cung Dần (ngũ hổ độn)
    const canCung = c => mod(mod(c - 3, 12) + canDan - 1, 10) + 1;

    /* cục */
    const hanhCuc = napAm(cungMenh, canCung(cungMenh))[0];
    const cuc = HANH[hanhCuc], cucSo = cuc.cuc;
    for (let c = 1; c <= 12; c++) cells[c].dv = cucSo + khoangCach(c, cungMenh, adNamNu) * 10;
    /* tiểu hạn: Dần Ngọ Tuất khởi Thìn, Thân Tý Thìn khởi Tuất, Tỵ Dậu Sửu khởi Mùi, Hợi Mão Mùi khởi Sửu; nam thuận, nữ nghịch */
    const cungTy = dichCung(dichCung(11, -3 * (chiNam - 1)), -gt * (chiNam - 1));
    for (let c = 1; c <= 12; c++) cells[c].tieuHan = CHI[khoangCach(c, cungTy, gt) + 1];

    const add = (c, ...names) => names.forEach(n => cells[c].sao.push(n));

    /* Tử Vi tinh hệ */
    let cungDan = 3, x = cucSo;
    while (x < nn) { x += cucSo; cungDan++; }
    let sai = x - nn; if (sai % 2 === 1) sai = -sai;
    const tuVi = dichCung(cungDan, sai);
    const pos = {};
    const put = (n, c) => { pos[n] = c; add(c, n); };
    put('Tử Vi', tuVi); put('Liêm Trinh', dichCung(tuVi, 4)); put('Thiên Đồng', dichCung(tuVi, 7));
    put('Vũ Khúc', dichCung(tuVi, 8)); put('Thái Dương', dichCung(tuVi, 9)); put('Thiên Cơ', dichCung(tuVi, 11));
    /* Thiên Phủ tinh hệ */
    const thienPhu = dichCung(3, 3 - tuVi);
    put('Thiên Phủ', thienPhu); put('Thái Âm', dichCung(thienPhu, 1)); put('Tham Lang', dichCung(thienPhu, 2));
    put('Cự Môn', dichCung(thienPhu, 3)); put('Thiên Tướng', dichCung(thienPhu, 4)); put('Thiên Lương', dichCung(thienPhu, 5));
    put('Thất Sát', dichCung(thienPhu, 6)); put('Phá Quân', dichCung(thienPhu, 10));

    /* vòng Lộc Tồn (Bác Sĩ) */
    const locTon = CAN_LOCTON[canNam];
    put('Lộc Tồn', locTon);
    ['Bác Sĩ', 'Lực Sĩ', 'Thanh Long', 'Tiểu Hao', 'Tướng Quân', 'Tấu Thư', 'Phi Liêm', 'Hỷ Thần', 'Bệnh Phù', 'Đại Hao', 'Phục Binh', 'Quan Phủ']
      .forEach((n, k) => add(dichCung(locTon, k * adNamNu), n));

    /* vòng Thái Tuế */
    ['Thái Tuế', 'Thiếu Dương', 'Tang Môn', 'Thiếu Âm', 'Quan Phù', 'Tử Phù', 'Tuế Phá', 'Long Đức', 'Bạch Hổ', 'Phúc Đức', 'Điếu Khách', 'Trực Phù']
      .forEach((n, k) => add(dichCung(chiNam, k), n));
    add(dichCung(chiNam, 1), 'Thiên Không');
    add(dichCung(chiNam, 5), 'Nguyệt Đức');
    add(dichCung(chiNam, 9), 'Thiên Đức');

    /* vòng Tràng Sinh */
    const trangSinh = {6: 3, 4: 6, 2: 9, 5: 9, 3: 12}[cucSo];
    for (let k = 0; k < 12; k++) cells[dichCung(trangSinh, k * adNamNu)].ts = TRANG_SINH[k];

    /* lục sát */
    put('Đà La', dichCung(locTon, -1)); put('Kình Dương', dichCung(locTon, 1));
    const diaKiep = dichCung(11, gio);
    put('Địa Kiếp', diaKiep); put('Địa Không', dichCung(12, 12 - diaKiep));
    let hoa0, linh0;
    if ([3, 7, 11].includes(chiNam)) [hoa0, linh0] = [2, 4];
    else if ([1, 5, 9].includes(chiNam)) [hoa0, linh0] = [3, 11];
    else if ([6, 10, 2].includes(chiNam)) [hoa0, linh0] = [4, 11];   // Tỵ Dậu Sửu: Hỏa Mão, Linh Tuất (lasotuvi had these swapped)
    else [hoa0, linh0] = [10, 11];
    if (adNamNu === -1) { put('Hỏa Tinh', dichCung(hoa0 + 1, -gio)); put('Linh Tinh', dichCung(linh0 - 1, gio)); }
    else { put('Hỏa Tinh', dichCung(hoa0 - 1, gio)); put('Linh Tinh', dichCung(linh0 + 1, -gio)); }

    /* phụ tinh */
    const longTri = dichCung(5, chiNam - 1);
    put('Long Trì', longTri); put('Phượng Các', dichCung(2, 2 - longTri)); add(pos['Phượng Các'], 'Giải Thần');
    const taPhu = dichCung(5, tt - 1);
    put('Tả Phù', taPhu); put('Hữu Bật', dichCung(2, 2 - taPhu));
    const vanKhuc = dichCung(5, gio - 1);
    put('Văn Khúc', vanKhuc); put('Văn Xương', dichCung(2, 2 - vanKhuc));
    const tamThai = dichCung(5, tt + nn - 2);
    put('Tam Thai', tamThai); put('Bát Tọa', dichCung(2, 2 - tamThai));
    const anQuang = dichCung(pos['Văn Xương'], nn - 2);
    put('Ân Quang', anQuang); put('Thiên Quý', dichCung(2, 2 - anQuang));
    const khoi = [null, 2, 1, 12, 10, 8, 1, 8, 7, 6, 4][canNam];
    put('Thiên Khôi', khoi); put('Thiên Việt', dichCung(5, 5 - khoi));
    put('Thiên Hư', dichCung(7, chiNam - 1)); put('Thiên Khốc', dichCung(7, -chiNam + 1));
    put('Thiên Tài', dichCung(cungMenh, chiNam - 1)); put('Thiên Thọ', dichCung(cungThan, chiNam - 1));
    const hongLoan = dichCung(4, -chiNam + 1);
    put('Hồng Loan', hongLoan); put('Thiên Hỷ', dichCung(hongLoan, 6));
    put('Thiên Quan', [null, 8, 5, 6, 3, 4, 10, 12, 10, 11, 7][canNam]);
    put('Thiên Phúc', [null, 10, 9, 1, 12, 4, 3, 7, 6, 7, 6][canNam]);
    const thienHinh = dichCung(10, tt - 1);
    put('Thiên Hình', thienHinh); put('Thiên Riêu', dichCung(thienHinh, 4)); add(pos['Thiên Riêu'], 'Thiên Y');
    const coThan = [12, 1, 2].includes(chiNam) ? 3 : [3, 4, 5].includes(chiNam) ? 6 : [6, 7, 8].includes(chiNam) ? 9 : 12;
    put('Cô Thần', coThan); put('Quả Tú', dichCung(coThan, -4));
    const vanTinh = dichCung(pos['Kình Dương'], 2);
    put('Văn Tinh', vanTinh); put('Đường Phù', dichCung(vanTinh, 2)); put('Quốc Ấn', dichCung(vanTinh, 5));
    put('Thai Phụ', dichCung(vanKhuc, 2)); put('Phong Cáo', dichCung(vanKhuc, -2));
    put('Thiên Giải', dichCung(9, tt - 1));            // tháng Giêng ở Thân, đếm thuận đến tháng sinh put('Địa Giải', dichCung(taPhu, 3));
    put('Thiên La', 5); put('Địa Võng', 11);
    put('Thiên Thương', dichCung(cungMenh, 5)); put('Thiên Sứ', dichCung(cungMenh, 7));
    const thienMa = {1: 3, 2: 12, 3: 9, 0: 6}[chiNam % 4];
    put('Thiên Mã', thienMa); put('Hoa Cái', dichCung(thienMa, 2));
    const kiepSat = dichCung(thienMa, 3);
    put('Kiếp Sát', kiepSat); put('Đào Hoa', dichCung(kiepSat, 4));
    put('Phá Toái', {1: 6, 0: 10, 2: 2}[chiNam % 3]);  // Tý Ngọ Mão Dậu: Tỵ · Dần Thân Tỵ Hợi: Dậu · Thìn Tuất Sửu Mùi: Sửu
    put('Đẩu Quân', dichCung(chiNam, -tt + gio));
    put('Lưu Hà', [null, 10, 11, 8, 5, 6, 7, 9, 4, 12, 3][canNam]);
    put('Thiên Trù', [null, 6, 7, 1, 6, 7, 9, 3, 7, 10, 11][canNam]);

    /* tứ hóa */
    const TU_HOA = {
      1: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], 2: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
      3: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], 4: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
      5: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'], 6: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
      7: ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'], 8: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
      9: ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'], 10: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
    }[canNam];
    const hoaOf = {};
    ['Lộc', 'Quyền', 'Khoa', 'Kỵ'].forEach((h, k) => { hoaOf[TU_HOA[k]] = h; });

    /* tuần, triệt */
    const ketTuan = dichCung(chiNam, 10 - canNam);
    const tuan = [dichCung(ketTuan, 1), dichCung(ketTuan, 2)];
    const triet = {1: [9, 10], 6: [9, 10], 2: [7, 8], 7: [7, 8], 3: [5, 6], 8: [5, 6], 4: [3, 4], 9: [3, 4], 5: [1, 2], 10: [1, 2]}[canNam];
    tuan.forEach(c => { cells[c].tuan = true; }); triet.forEach(c => { cells[c].triet = true; });

    /* xuất */
    const star = (n, c) => {
      const s = {n};
      if (BRIGHT[n]) s.b = BRIGHT[n][c - 1];
      if (hoaOf[n]) s.hoa = hoaOf[n];
      return s;
    };
    const palaces = [];
    for (let c = 1; c <= 12; c++) {
      const cell = cells[c];
      palaces.push({
        fn: cell.fn,
        can: CAN[canCung(c)],
        dv: `${cell.dv}–${cell.dv + 9}`,
        dvStart: cell.dv,
        ts: cell.ts,
        tieuHan: cell.tieuHan,
        tt: [cell.tuan ? 'Tuần' : '', cell.triet ? 'Triệt' : ''].filter(Boolean),
        chinh: cell.sao.filter(n => CHINH_TINH.includes(n)).map(n => star(n, c)),
        sat: cell.sao.filter(n => LUC_SAT.includes(n)).map(n => star(n, c)),
        phu: cell.sao.filter(n => !CHINH_TINH.includes(n) && !LUC_SAT.includes(n)).map(n => star(n, c)),
      });
    }
    const banMenhKey = napAm(chiNam, canNam);
    const banMenh = HANH[banMenhKey[0]];
    const pad = n => String(n).padStart(2, '0');
    return {
      menh: cungMenh - 1,
      than: cungThan - 1,
      palaces,
      input: {ten: o.ten || '', gioiTinh: gt === 1 ? 'Nam' : 'Nữ', duong: [dd, mm, yy], gio, gioDongHo: o.gioDongHo || ''},
      am: {ngay: nn, thang: tt, nam: nnnn, nhuan: !!nhuan},
      canChi: {
        nam: `${CAN[canNam]} ${CHI[chiNam]}`, thang: `${CAN[canThang]} ${CHI[chiThang]}`,
        ngay: `${CAN[canNgay]} ${CHI[chiNgay]}`, gio: `${CAN[canGio]} ${CHI[gio]}`,
      },
      amDuong: `${adNam === 1 ? 'Dương' : 'Âm'} ${gt === 1 ? 'Nam' : 'Nữ'}`,
      thuanNghich: adNamNu === 1 ? 'thuận' : 'nghịch',
      amDuongMenh: (cungMenh % 2 === 1 ? 1 : -1) * adNam === 1 ? 'Âm dương thuận lý' : 'Âm dương nghịch lý',
      banMenh: BAN_MENH[banMenhKey], hanhMenh: banMenh.ten,
      cuc: cuc.tenCuc, cucSo, hanhCuc: cuc.ten,
      menhCuc: quanHeMenhCuc(banMenh.id, cuc.id),
      menhChu: MENH_CHU[chiNam], thanChu: THAN_CHU[chiNam],
      tuan: tuan.map(c => CHI[c]), triet: triet.map(c => CHI[c]),
      thanCu: cells[cungThan].fn,
      label: {
        duong: `${pad(dd)}/${pad(mm)}/${yy}`,
        am: `${nn}/${tt}${nhuan ? ' (nhuận)' : ''} ${CAN[canNam]} ${CHI[chiNam]}`,
      },
    };
  }

  /** Âm lịch → dương lịch: [ngày, tháng, năm] (Hồ Ngọc Đức). */
  function lunarToSolar(lunarD, lunarM, lunarY, leap, tz = 7) {
    let a11, b11;
    if (lunarM < 11) { a11 = lunarMonth11(lunarY - 1, tz); b11 = lunarMonth11(lunarY, tz); }
    else { a11 = lunarMonth11(lunarY, tz); b11 = lunarMonth11(lunarY + 1, tz); }
    const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
    let off = lunarM - 11;
    if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      const leapOff = leapMonthOffset(a11, tz);
      let leapMonth = leapOff - 2;
      if (leapMonth < 0) leapMonth += 12;
      if (leap && lunarM !== leapMonth) throw new Error('Năm này không có tháng nhuận đó.');
      if (leap || off >= leapOff) off += 1;
    } else if (leap) throw new Error('Năm này không có tháng nhuận.');
    const monthStart = newMoonDay(k + off, tz);
    return jdToDate(monthStart + lunarD - 1);
  }

  /** Tuổi âm ở năm âm lịch `namXem`, và cung đại vận đang đi. */
  function daiVanHienTai(chart, namXem) {
    const tuoi = namXem - chart.am.nam + 1;
    const i = chart.palaces.findIndex(p => tuoi >= p.dvStart && tuoi <= p.dvStart + 9);
    return {tuoi, cung: i};
  }

  /** Can chi của một năm âm lịch. */
  const canChiNam = y => `${CAN[mod(y + 6, 10) + 1]} ${CHI[mod(y + 8, 12) + 1]}`;

  /** Mô tả lá số bằng văn bản thuần, dùng làm đầu vào cho luận giải (AI hoặc người). */
  function moTaLaSo(chart, namXem) {
    const BR = {M: 'miếu', V: 'vượng', 'Đ': 'đắc', B: 'bình', H: 'hãm'};
    const st = s => s.n + (s.b ? ` (${BR[s.b]})` : '') + (s.hoa ? ` [Hóa ${s.hoa}]` : '');
    const C = CHI.slice(1);
    const lines = [];
    const inp = chart.input;
    lines.push(`Đương số: ${inp.ten || '(không ghi tên)'}, ${inp.gioiTinh}, sinh ${chart.label.duong}${inp.gioDongHo ? ' lúc ' + inp.gioDongHo : ''} (dương lịch), giờ Việt Nam.`);
    lines.push(`Âm lịch: ngày ${chart.am.ngay} tháng ${chart.am.thang}${chart.am.nhuan ? ' (nhuận)' : ''} năm ${chart.canChi.nam}; tứ trụ: năm ${chart.canChi.nam}, tháng ${chart.canChi.thang}, ngày ${chart.canChi.ngay}, giờ ${chart.canChi.gio}.`);
    lines.push(`${chart.amDuong}, ${chart.amDuongMenh}, đại vận đi ${chart.thuanNghich}. Bản mệnh ${chart.banMenh} (${chart.hanhMenh}), ${chart.cuc}, ${chart.menhCuc}.`);
    lines.push(`Mệnh tại ${C[chart.menh]}, Thân cư ${chart.thanCu} (tại ${C[chart.than]}). Mệnh chủ ${chart.menhChu}, Thân chủ ${chart.thanChu}. Tuần tại ${chart.tuan.join('–')}, Triệt tại ${chart.triet.join('–')}.`);
    if (namXem) {
      const dv = daiVanHienTai(chart, namXem);
      lines.push(`Năm xem: ${namXem} (${canChiNam(namXem)}), tuổi âm ${dv.tuoi}. Đại vận hiện tại: cung ${dv.cung >= 0 ? chart.palaces[dv.cung].fn + ' tại ' + C[dv.cung] : 'chưa vào vận'}.`);
      for (const y of [namXem, namXem + 1]) {
        const chiY = C[mod(y + 8, 12)], th = chart.palaces.findIndex(p => p.tieuHan === chiY);
        lines.push(`Năm ${y} (${canChiNam(y)}): lưu Thái Tuế tại ${chiY} (cung ${chart.palaces[mod(y + 8, 12)].fn}); tiểu hạn tại cung ${chart.palaces[th].fn} (${C[th]}).`);
      }
    }
    lines.push('', 'Mười hai cung (theo địa chi):');
    chart.palaces.forEach((p, i) => {
      const tags = [i === chart.menh ? 'MỆNH' : '', i === chart.than ? 'THÂN' : '', ...p.tt].filter(Boolean).join(', ');
      lines.push(`- ${C[i]} · ${p.fn} (can ${p.can})${tags ? ' [' + tags + ']' : ''} · đại vận ${p.dv} · ${p.ts}`);
      lines.push(`  Chính tinh: ${p.chinh.length ? p.chinh.map(st).join(', ') : 'vô chính diệu'}`);
      if (p.sat.length) lines.push(`  Sát tinh: ${p.sat.map(st).join(', ')}`);
      lines.push(`  Phụ tinh: ${p.phu.map(st).join(', ')}`);
    });
    return lines.join('\n');
  }

  const api = {lapLaSo, moTaLaSo, canChiNam, solarToLunar, lunarToSolar, chiGioTuDongHo, daiVanHienTai, CHI: CHI.slice(1), CHINH_TINH, LUC_SAT};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TuVi = api;

  /* CLI: node tu-vi-engine.js YYYY-MM-DD HH:MM nam|nu ["Họ tên"] [--json] */
  if (typeof require === 'function' && typeof module === 'object' && require.main === module) {
    const [d, t, g, ten] = process.argv.slice(2).filter(a => a !== '--json');
    if (!d || !t || !g) { console.error('Dùng: node tu-vi-engine.js 1993-09-02 07:30 nu "Họ tên"'); process.exit(1); }
    const [yy, mm, dd] = d.split('-').map(Number), hh = Number(t.split(':')[0]);
    const chart = lapLaSo({ngay: dd, thang: mm, nam: yy, gio: chiGioTuDongHo(hh), gioDongHo: t, gioiTinh: g === 'nam' ? 'nam' : 'nu', ten});
    if (process.argv.includes('--json')) console.log(JSON.stringify(chart, null, 2));
    else console.log(moTaLaSo(chart, solarToLunar(...(() => { const n = new Date(); return [n.getDate(), n.getMonth() + 1, n.getFullYear()]; })())[2]));
  }
})(typeof window !== 'undefined' ? window : globalThis);
