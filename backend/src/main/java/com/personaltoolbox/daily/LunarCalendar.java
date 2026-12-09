package com.personaltoolbox.daily;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Vietnamese lunar calendar (UTC+7) and day information for FR-17-C01.
 * Conversion: Hồ Ngọc Đức's astronomical algorithm (new moons, sun longitude, month 11, leap month), research R6.
 * Day gods, nạp âm and taboo days follow common folk rules and are for reference only.
 */
public final class LunarCalendar {
    private LunarCalendar() {}

    static final String[] CAN = {"Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"};
    static final String[] CHI = {"Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"};
    static final String[] GODS = {
        "Thanh Long",
        "Minh Đường",
        "Thiên Hình",
        "Chu Tước",
        "Kim Quỹ",
        "Bảo Quang",
        "Bạch Hổ",
        "Ngọc Đường",
        "Thiên Lao",
        "Huyền Vũ",
        "Tư Mệnh",
        "Câu Trận"
    };
    private static final Set<Integer> AUSPICIOUS = Set.of(0, 1, 4, 5, 7, 10);
    static final String[] NAP_AM = {
        "Hải Trung Kim",
        "Lư Trung Hỏa",
        "Đại Lâm Mộc",
        "Lộ Bàng Thổ",
        "Kiếm Phong Kim",
        "Sơn Đầu Hỏa",
        "Giản Hạ Thủy",
        "Thành Đầu Thổ",
        "Bạch Lạp Kim",
        "Dương Liễu Mộc",
        "Tuyền Trung Thủy",
        "Ốc Thượng Thổ",
        "Tích Lịch Hỏa",
        "Tùng Bách Mộc",
        "Trường Lưu Thủy",
        "Sa Trung Kim",
        "Sơn Hạ Hỏa",
        "Bình Địa Mộc",
        "Bích Thượng Thổ",
        "Kim Bạch Kim",
        "Phú Đăng Hỏa",
        "Thiên Hà Thủy",
        "Đại Trạch Thổ",
        "Thoa Xuyến Kim",
        "Tang Đố Mộc",
        "Đại Khê Thủy",
        "Sa Trung Thổ",
        "Thiên Thượng Hỏa",
        "Thạch Lựu Mộc",
        "Đại Hải Thủy"
    };
    private static final Set<Integer> NGUYET_KY = Set.of(5, 14, 23);
    private static final Set<Integer> TAM_NUONG = Set.of(3, 7, 13, 18, 22, 27);
    private static final double TZ = 7.0;

    public record LunarDate(int day, int month, int year, boolean leap) {}

    public record DayInfo(
            LocalDate date,
            LunarDate lunar,
            String dayCanChi,
            String monthCanChi,
            String yearCanChi,
            String dayGod,
            boolean auspicious,
            List<String> goodHours,
            String napAm,
            List<String> taboos) {}

    public static DayInfo info(LocalDate date) {
        long jd = jdFromDate(date.getDayOfMonth(), date.getMonthValue(), date.getYear());
        LunarDate lunar = toLunar(date);
        int dayCan = (int) ((jd + 9) % 10), dayChi = (int) ((jd + 1) % 12);
        String month = CAN[(lunar.year() * 12 + lunar.month() + 3) % 10] + " " + CHI[(lunar.month() + 1) % 12];
        String year = CAN[(lunar.year() + 6) % 10] + " " + CHI[(lunar.year() + 8) % 12];
        int god = Math.floorMod(dayChi - ((lunar.month() - 1) % 6) * 2, 12);
        int hourStart = Math.floorMod(dayChi % 6 - 2, 6) * 2;
        List<String> hours = new ArrayList<>();
        for (int h = 0; h < 12; h++) {
            if (AUSPICIOUS.contains(Math.floorMod(h - hourStart, 12)))
                hours.add(CHI[h] + " (" + (23 + 2 * h) % 24 + "h-" + (1 + 2 * h) % 24 + "h)");
        }
        int sexagenary = Math.floorMod(6 * dayCan - 5 * dayChi, 60);
        List<String> taboos = new ArrayList<>();
        if (NGUYET_KY.contains(lunar.day())) taboos.add("Nguyệt kỵ");
        if (TAM_NUONG.contains(lunar.day())) taboos.add("Tam nương");
        return new DayInfo(
                date,
                lunar,
                CAN[dayCan] + " " + CHI[dayChi],
                month,
                year,
                GODS[god],
                AUSPICIOUS.contains(god),
                hours,
                NAP_AM[sexagenary / 2],
                taboos);
    }

    public static LunarDate toLunar(LocalDate date) {
        int yy = date.getYear();
        long dayNumber = jdFromDate(date.getDayOfMonth(), date.getMonthValue(), yy);
        int k = (int) Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
        long monthStart = newMoonDay(k + 1);
        if (monthStart > dayNumber) monthStart = newMoonDay(k);
        long a11 = lunarMonth11(yy), b11;
        int lunarYear;
        if (a11 >= monthStart) {
            lunarYear = yy;
            b11 = a11;
            a11 = lunarMonth11(yy - 1);
        } else {
            lunarYear = yy + 1;
            b11 = lunarMonth11(yy + 1);
        }
        int lunarDay = (int) (dayNumber - monthStart + 1);
        int diff = (int) Math.floor((monthStart - a11) / 29.0);
        boolean leap = false;
        int lunarMonth = diff + 11;
        if (b11 - a11 > 365) {
            int leapDiff = leapMonthOffset(a11);
            if (diff >= leapDiff) {
                lunarMonth = diff + 10;
                leap = diff == leapDiff;
            }
        }
        if (lunarMonth > 12) lunarMonth -= 12;
        if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
        return new LunarDate(lunarDay, lunarMonth, lunarYear, leap);
    }

    static long jdFromDate(int dd, int mm, int yy) {
        int a = (14 - mm) / 12, y = yy + 4800 - a, m = mm + 12 * a - 3;
        long jd = dd + (153L * m + 2) / 5 + 365L * y + y / 4 - y / 100 + y / 400 - 32045;
        if (jd < 2299161) jd = dd + (153L * m + 2) / 5 + 365L * y + y / 4 - 32083;
        return jd;
    }

    private static long newMoonDay(int k) {
        double t = k / 1236.85, t2 = t * t, t3 = t2 * t, dr = Math.PI / 180;
        double jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2 - 0.000000155 * t3;
        jd1 += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * dr);
        double m = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3;
        double mpr = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3;
        double f = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3;
        double c1 = (0.1734 - 0.000393 * t) * Math.sin(m * dr) + 0.0021 * Math.sin(2 * dr * m);
        c1 = c1 - 0.4068 * Math.sin(mpr * dr) + 0.0161 * Math.sin(dr * 2 * mpr);
        c1 = c1 - 0.0004 * Math.sin(dr * 3 * mpr);
        c1 = c1 + 0.0104 * Math.sin(dr * 2 * f) - 0.0051 * Math.sin(dr * (m + mpr));
        c1 = c1 - 0.0074 * Math.sin(dr * (m - mpr)) + 0.0004 * Math.sin(dr * (2 * f + m));
        c1 = c1 - 0.0004 * Math.sin(dr * (2 * f - m)) - 0.0006 * Math.sin(dr * (2 * f + mpr));
        c1 = c1 + 0.0010 * Math.sin(dr * (2 * f - mpr)) + 0.0005 * Math.sin(dr * (2 * mpr + m));
        double deltaT = t < -11
                ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
                : -0.000278 + 0.000265 * t + 0.000262 * t2;
        return (long) Math.floor(jd1 + c1 - deltaT + 0.5 + TZ / 24);
    }

    private static int sunLongitude(long jdn) {
        double t = (jdn - 2451545.5 - TZ / 24) / 36525, t2 = t * t, dr = Math.PI / 180;
        double m = 357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2;
        double l0 = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
        double dl = (1.914600 - 0.004817 * t - 0.000014 * t2) * Math.sin(dr * m);
        dl += (0.019993 - 0.000101 * t) * Math.sin(dr * 2 * m) + 0.000290 * Math.sin(dr * 3 * m);
        double l = (l0 + dl) * dr;
        l -= Math.PI * 2 * Math.floor(l / (Math.PI * 2));
        return (int) Math.floor(l / Math.PI * 6);
    }

    private static long lunarMonth11(int yy) {
        long off = jdFromDate(31, 12, yy) - 2415021;
        int k = (int) Math.floor(off / 29.530588853);
        long nm = newMoonDay(k);
        if (sunLongitude(nm) >= 9) nm = newMoonDay(k - 1);
        return nm;
    }

    private static int leapMonthOffset(long a11) {
        int k = (int) Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
        int i = 1, last, arc = sunLongitude(newMoonDay(k + i));
        do {
            last = arc;
            i++;
            arc = sunLongitude(newMoonDay(k + i));
        } while (arc != last && i < 14);
        return i - 1;
    }
}
