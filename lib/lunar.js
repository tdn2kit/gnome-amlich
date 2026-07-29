/*
 * Bộ chuyển đổi ngày Dương lịch <-> Âm lịch Việt Nam.
 *
 * Cài đặt độc lập theo hai phần công khai:
 *  - Công thức đổi ngày Dương lịch <-> số ngày Julius (JDN), theo tài liệu
 *    "Calendar FAQ" của Claus Tøndering: https://www.tondering.dk/claus/cal/julperiod.php
 *  - Vị trí Mặt Trời và thời điểm Sóc (New Moon), theo các công thức trong
 *    "Astronomical Algorithms" (Jean Meeus, 1991), chương 25 và 49.
 *  - Quy tắc lịch Âm Việt Nam (múi giờ UTC+7, tháng 11 âm lịch luôn chứa
 *    Đông chí, tháng nhuận là tháng không chứa Trung khí) theo quy định lịch
 *    Nhà nước Việt Nam hiện hành.
 */

const CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];

// Mốc k=0: Sóc (New Moon) gần nhất trước JDN 2415021 (6/1/2000).
const NEW_MOON_EPOCH_JD = 2415021.076998695;
const SYNODIC_MONTH = 29.530588853;

function floorDiv(a, b) {
    return Math.floor(a / b);
}

export function jdFromDate(dd, mm, yy) {
    const a = floorDiv(14 - mm, 12);
    const y = yy + 4800 - a;
    const m = mm + 12 * a - 3;

    let jd = dd + floorDiv(153 * m + 2, 5) + 365 * y + floorDiv(y, 4) -
        floorDiv(y, 100) + floorDiv(y, 400) - 32045;

    if (jd < 2299161)
        jd = dd + floorDiv(153 * m + 2, 5) + 365 * y + floorDiv(y, 4) - 32083;

    return jd;
}

export function jdToDate(jd) {
    let b, c;

    if (jd > 2299160) {
        const a = jd + 32044;
        b = floorDiv(4 * a + 3, 146097);
        c = a - floorDiv(146097 * b, 4);
    } else {
        b = 0;
        c = jd + 32082;
    }

    const d = floorDiv(4 * c + 3, 1461);
    const e = c - floorDiv(1461 * d, 4);
    const m = floorDiv(5 * e + 2, 153);

    const day = e - floorDiv(153 * m + 2, 5) + 1;
    const month = m + 3 - 12 * floorDiv(m, 10);
    const year = 100 * b + d - 4800 + floorDiv(m, 10);

    return {day, month, year};
}

// Kinh độ Mặt Trời (độ, 0-360) tại thời điểm Julian Ephemeris Day jde.
function sunEclipticLongitudeDeg(jde) {
    const dr = Math.PI / 180;
    const t = (jde - 2451545.0) / 36525;
    const t2 = t * t;

    const meanAnomaly = 357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2;
    const meanLongitude = 280.46645 + 36000.76983 * t + 0.0003032 * t2;

    let correction = (1.914600 - 0.004817 * t - 0.000014 * t2) * Math.sin(dr * meanAnomaly);
    correction += (0.019993 - 0.000101 * t) * Math.sin(dr * 2 * meanAnomaly);
    correction += 0.000290 * Math.sin(dr * 3 * meanAnomaly);

    let longitude = meanLongitude + correction;
    longitude -= 360 * Math.floor(longitude / 360);
    return longitude;
}

// Chỉ số "Trung khí" (0-11, mỗi cung 30°) mà Mặt Trời đang ở vào lúc nửa đêm
// (giờ địa phương timeZone) của ngày Julius jdn.
function majorTermIndex(jdn, timeZone) {
    const jde = jdn - 0.5 - timeZone / 24;
    return Math.floor(sunEclipticLongitudeDeg(jde) / 30) % 12;
}

// Thời điểm Sóc thứ k (k có thể âm), tính theo Julian Ephemeris Day.
function newMoonJulianDay(k) {
    const dr = Math.PI / 180;
    const t = k / 1236.85;
    const t2 = t * t;
    const t3 = t2 * t;
    const t4 = t2 * t2;

    let jde = 2415020.75933 + SYNODIC_MONTH * k + 0.0001178 * t2 - 0.000000155 * t3;
    jde += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * dr);

    const sunAnomaly = (359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3) * dr;
    const moonAnomaly = (306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3) * dr;
    const moonArgument = (21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3) * dr;

    const correction =
        (0.1734 - 0.000393 * t) * Math.sin(sunAnomaly) +
        0.0021 * Math.sin(2 * sunAnomaly) -
        0.4068 * Math.sin(moonAnomaly) +
        0.0161 * Math.sin(2 * moonAnomaly) -
        0.0004 * Math.sin(3 * moonAnomaly) +
        0.0104 * Math.sin(2 * moonArgument) -
        0.0051 * Math.sin(sunAnomaly + moonAnomaly) -
        0.0074 * Math.sin(sunAnomaly - moonAnomaly) +
        0.0004 * Math.sin(2 * moonArgument + sunAnomaly) -
        0.0004 * Math.sin(2 * moonArgument - sunAnomaly) -
        0.0006 * Math.sin(2 * moonArgument + moonAnomaly) +
        0.0010 * Math.sin(2 * moonArgument - moonAnomaly) +
        0.0005 * Math.sin(sunAnomaly + 2 * moonAnomaly);

    const deltaT = t < -11
        ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t4
        : -0.000278 + 0.000265 * t + 0.000262 * t2;

    return jde + correction - deltaT;
}

// Ngày Julius (nguyên, theo giờ địa phương timeZone) của lần Sóc thứ k.
function newMoonDay(k, timeZone) {
    return Math.floor(newMoonJulianDay(k) + 0.5 + timeZone / 24);
}

// Chỉ số k của lần Sóc gần nhất mà không muộn hơn ngày Julius jd.
function newMoonIndexBefore(jd, timeZone) {
    let k = Math.floor((jd - NEW_MOON_EPOCH_JD) / SYNODIC_MONTH);

    while (newMoonDay(k + 1, timeZone) <= jd)
        k += 1;
    while (newMoonDay(k, timeZone) > jd)
        k -= 1;

    return k;
}

// Ngày Julius bắt đầu tháng 11 âm lịch (tháng chứa Đông chí) của năm Dương
// lịch yy.
function month11StartDay(yy, timeZone) {
    const dec31 = jdFromDate(31, 12, yy);
    const k = newMoonIndexBefore(dec31, timeZone);

    let nm = newMoonDay(k, timeZone);
    if (majorTermIndex(nm, timeZone) >= 9)
        nm = newMoonDay(k - 1, timeZone);

    return nm;
}

// Trong năm âm lịch có tháng nhuận bắt đầu từ Sóc a11 (tháng 11), trả về số
// thứ tự (đếm từ 1) của tháng không chứa Trung khí — đó là tháng nhuận.
function getLeapMonthOffset(a11, timeZone) {
    const k = Math.round((a11 - NEW_MOON_EPOCH_JD) / SYNODIC_MONTH);

    let last = majorTermIndex(newMoonDay(k + 1, timeZone), timeZone);
    let i = 1;
    let current = majorTermIndex(newMoonDay(k + i + 1, timeZone), timeZone);

    while (current !== last && i < 14) {
        last = current;
        i += 1;
        current = majorTermIndex(newMoonDay(k + i + 1, timeZone), timeZone);
    }

    return i;
}

export function convertSolar2Lunar(dd, mm, yy, timeZone = 7) {
    const dayNumber = jdFromDate(dd, mm, yy);
    const k = newMoonIndexBefore(dayNumber, timeZone);
    const monthStart = newMoonDay(k, timeZone);

    let a11 = month11StartDay(yy, timeZone);
    let b11;
    let lunarYear;

    if (a11 >= monthStart) {
        lunarYear = yy;
        b11 = a11;
        a11 = month11StartDay(yy - 1, timeZone);
    } else {
        lunarYear = yy + 1;
        b11 = month11StartDay(yy + 1, timeZone);
    }

    const monthDiff = Math.round((monthStart - a11) / SYNODIC_MONTH);
    let lunarMonth = monthDiff + 11;
    let lunarLeap = false;

    if (b11 - a11 > 365) {
        const leapOffset = getLeapMonthOffset(a11, timeZone);
        if (monthDiff >= leapOffset) {
            lunarMonth = monthDiff + 10;
            if (monthDiff === leapOffset)
                lunarLeap = true;
        }
    }

    if (lunarMonth > 12)
        lunarMonth -= 12;
    if (lunarMonth <= 0)
        lunarMonth += 12;
    if (lunarMonth >= 11 && monthDiff < 4)
        lunarYear -= 1;

    return {
        day: dayNumber - monthStart + 1,
        month: lunarMonth,
        year: lunarYear,
        leap: lunarLeap,
    };
}

export function convertLunar2Solar(lunarDay, lunarMonth, lunarYear, lunarLeap, timeZone = 7) {
    let a11, b11;

    if (lunarMonth < 11) {
        a11 = month11StartDay(lunarYear - 1, timeZone);
        b11 = month11StartDay(lunarYear, timeZone);
    } else {
        a11 = month11StartDay(lunarYear, timeZone);
        b11 = month11StartDay(lunarYear + 1, timeZone);
    }

    let monthOffset = lunarMonth - 11;
    if (monthOffset < 0)
        monthOffset += 12;

    if (b11 - a11 > 365) {
        const leapOffset = getLeapMonthOffset(a11, timeZone);
        let adjustedOffset = monthOffset;
        if (monthOffset >= leapOffset)
            adjustedOffset += 1;
        if (lunarLeap && monthOffset !== leapOffset)
            return null;
        if (lunarLeap || monthOffset >= leapOffset)
            monthOffset = adjustedOffset;
    }

    const k = newMoonIndexBefore(a11, timeZone);
    const monthStart = newMoonDay(k + monthOffset, timeZone);

    return jdToDate(monthStart + lunarDay - 1);
}

export function getYearCanChi(year) {
    const can = CAN[year % 10];
    const chi = CHI[year % 12];
    return `${can} ${chi}`;
}
