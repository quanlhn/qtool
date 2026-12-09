package com.personaltoolbox.daily;

import com.personaltoolbox.note.NoteRepository;
import com.personaltoolbox.reminder.Reminder;
import com.personaltoolbox.reminder.ReminderRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

/** Builds the plain-text digest (FR-17-C01, N01, W01, T01, F01). A failing source only blanks its own section. */
@Component
public class DigestComposer {
    static final int TODAY_MAX = 10;
    static final int SUMMARY_MAX = 200;
    private static final String[] WEEKDAYS = {"Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"
    };
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy", Locale.ROOT);
    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HH:mm", Locale.ROOT);

    private final NewsSource news;
    private final WeatherSource weather;
    private final ReminderRepository reminders;
    private final NoteRepository notes;
    private final CalendarSource calendar;

    DigestComposer(
            NewsSource news,
            WeatherSource weather,
            ReminderRepository reminders,
            NoteRepository notes,
            CalendarSource calendar) {
        this.calendar = calendar;
        this.news = news;
        this.weather = weather;
        this.reminders = reminders;
        this.notes = notes;
    }

    public record Digest(String title, String text, String summary) {}

    public Digest compose(DailyDigest d, Instant at) {
        ZoneId zone = ZoneId.of(d.getTimeZone());
        LocalDate today = at.atZone(zone).toLocalDate();
        String dayLabel = WEEKDAYS[today.getDayOfWeek().getValue() - 1] + ", " + DATE.format(today);
        StringBuilder text = new StringBuilder("Thông tin hàng ngày – ").append(dayLabel);
        StringBuilder summary = new StringBuilder();
        if (d.isIncludeCalendar()) {
            LunarCalendar.DayInfo info = LunarCalendar.info(today);
            String lunar = calendar.day(today)
                    .map(day -> appendCalendar(text, dayLabel, day, info))
                    .orElseGet(() -> appendLocalCalendar(text, dayLabel, info));
            summary.append("Âm lịch ").append(lunar).append(". ");
        }
        if (d.isIncludeWeather()) {
            String line = weather.today(d.getCity())
                    .map(f -> WeatherSource.describe(f.code()) + ", " + Math.round(f.min()) + "–" + Math.round(f.max())
                            + "°C" + (f.rainChance() == null ? "" : ", khả năng mưa " + f.rainChance() + "%"))
                    .orElse("chưa lấy được");
            text.append("\n\n🌤 Thời tiết ")
                    .append(d.getCity().label)
                    .append("\n")
                    .append(line);
            summary.append(d.getCity().label).append(": ").append(line).append(". ");
        }
        if (d.isIncludeNews()) {
            text.append("\n\n📰 Tin tức\n")
                    .append(news.newest(d.getNewsLanguage(), d.getNewsTopics())
                            .map(a -> a.title() + "\n" + a.link())
                            .orElse("chưa lấy được"));
        }
        if (d.isIncludeToday()) {
            Instant from = today.atStartOfDay(zone).toInstant(),
                    to = today.plusDays(1).atStartOfDay(zone).toInstant();
            List<Reminder> due = reminders.dueBetween(d.getOwnerId(), from, to);
            List<String> edited = notes.titlesUpdatedBetween(d.getOwnerId(), from, to);
            text.append("\n\n📝 Hôm nay\nNhắc nhở:");
            list(
                    text,
                    due.stream()
                            .map(r -> HM.format(r.getDueAt().atZone(zone)) + " " + r.getTitle())
                            .toList());
            text.append("\nGhi chú:");
            list(text, edited);
        }
        String shortSummary =
                summary.isEmpty() ? "Bản tin " + dayLabel : summary.toString().strip();
        if (shortSummary.length() > SUMMARY_MAX) shortSummary = shortSummary.substring(0, SUMMARY_MAX - 1) + "…";
        return new Digest(
                "Thông tin hàng ngày – " + DateTimeFormatter.ofPattern("dd/MM").format(today),
                text.toString(),
                shortSummary);
    }

    /** LIUGEMS day info; leap month and Nguyệt kỵ/Tam nương come from the local algorithm (the API has neither). */
    private static String appendCalendar(
            StringBuilder text, String dayLabel, CalendarSource.Day day, LunarCalendar.DayInfo local) {
        boolean sameDay = local.lunar().day() == day.lunarDay() && local.lunar().month() == day.lunarMonth();
        String lunar = lunarLabel(new LunarCalendar.LunarDate(
                        day.lunarDay(),
                        day.lunarMonth(),
                        0,
                        sameDay && local.lunar().leap()))
                + " năm " + day.yearCanChi();
        String god = day.hoangDao() != null
                ? "Ngày hoàng đạo (" + day.hoangDao() + ")"
                : day.hacDao() != null ? "Ngày hắc đạo (" + day.hacDao() + ")" : null;
        text.append("\n\n📅 Lịch\nDương lịch: ")
                .append(dayLabel)
                .append("\nÂm lịch: ")
                .append(lunar);
        if (day.holiday() != null) text.append("\nNgày lễ: ").append(day.holiday());
        text.append("\nNgày ")
                .append(day.dayCanChi())
                .append(", tháng ")
                .append(day.monthCanChi())
                .append(", năm ")
                .append(day.yearCanChi());
        line(text, null, joinNonNull(" – ", god, day.rating()));
        line(
                text,
                null,
                joinNonNull(
                        ", ",
                        day.truc() == null ? null : "Trực " + day.truc(),
                        day.star() == null ? null : "sao " + day.star()));
        line(text, "Giờ hoàng đạo: ", String.join(", ", day.goodHours()));
        line(text, "Ngũ hành: ", day.napAm());
        text.append("\nNgày kỵ: ")
                .append(sameDay && !local.taboos().isEmpty() ? String.join(", ", local.taboos()) : "Không");
        line(text, "Nên làm: ", String.join(", ", day.good()));
        line(text, "Nên tránh: ", String.join(", ", day.avoid()));
        line(
                text,
                null,
                joinNonNull(
                        ", ",
                        day.joyDirection() == null ? null : "Hướng hỷ thần: " + day.joyDirection(),
                        day.clashDirection() == null ? null : "hướng xung: " + day.clashDirection()));
        line(text, "Tuổi hợp: ", String.join(", ", day.goodAges()));
        line(text, "Tuổi kỵ: ", String.join(", ", day.badAges()));
        // text.append("\nNguồn: ")
        //         .append(day.copyright() == null ? "LIUGEMS · liu.com.vn" : day.copyright())
        //         .append(" (tham khảo theo quan niệm dân gian)");
        return lunar;
    }

    private static String appendLocalCalendar(StringBuilder text, String dayLabel, LunarCalendar.DayInfo info) {
        String lunar = lunarLabel(info.lunar()) + " năm " + info.yearCanChi();
        text.append("\n\n📅 Lịch\nDương lịch: ")
                .append(dayLabel)
                .append("\nÂm lịch: ")
                .append(lunar)
                .append("\nNgày ")
                .append(info.dayCanChi())
                .append(", tháng ")
                .append(info.monthCanChi())
                .append(", năm ")
                .append(info.yearCanChi())
                .append("\n")
                .append(info.auspicious() ? "Ngày hoàng đạo" : "Ngày hắc đạo")
                .append(" (")
                .append(info.dayGod())
                .append(")")
                .append("\nGiờ hoàng đạo: ")
                .append(String.join(", ", info.goodHours()))
                .append("\nNgũ hành: ")
                .append(info.napAm())
                .append("\nNgày kỵ: ")
                .append(info.taboos().isEmpty() ? "Không" : String.join(", ", info.taboos()));
        return lunar;
    }

    private static void line(StringBuilder text, String label, String value) {
        if (value == null || value.isEmpty()) return;
        text.append("\n");
        if (label != null) text.append(label);
        text.append(value);
    }

    private static String joinNonNull(String sep, String... parts) {
        return java.util.Arrays.stream(parts).filter(p -> p != null).collect(java.util.stream.Collectors.joining(sep));
    }

    static String lunarLabel(LunarCalendar.LunarDate l) {
        return (l.day() <= 10 ? "Mùng " : "Ngày ") + l.day() + "/" + l.month() + (l.leap() ? " (nhuận)" : "");
    }

    private static void list(StringBuilder text, List<String> items) {
        if (items.isEmpty()) {
            text.append(" Không có");
            return;
        }
        items.stream().limit(TODAY_MAX).forEach(i -> text.append("\n- ").append(i));
        if (items.size() > TODAY_MAX)
            text.append("\n… và ").append(items.size() - TODAY_MAX).append(" mục khác");
    }
}
