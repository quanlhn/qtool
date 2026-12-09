package com.personaltoolbox.daily;

import com.personaltoolbox.channel.ChannelDtos.ChannelResult;
import com.personaltoolbox.channel.ChannelSender;
import com.personaltoolbox.channel.ChannelSettingsService;
import com.personaltoolbox.common.FieldErrors;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-17-D01–D06. Owner always comes from the session. */
@Service
public class DailyDigestService {
    static final Duration MAX_LATE = Duration.ofMinutes(60);
    private static final Pattern HH_MM = Pattern.compile("^([01]\\d|2[0-3]):[0-5]\\d$");

    private final DailyDigestRepository digests;
    private final DigestComposer composer;
    private final ChannelSender sender;
    private final Clock clock;

    DailyDigestService(DailyDigestRepository digests, DigestComposer composer, ChannelSender sender, Clock clock) {
        this.digests = digests;
        this.composer = composer;
        this.sender = sender;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DailyDigestDtos.Settings get(UUID owner, String deviceZone) {
        return view(digests.findById(owner)
                .orElseGet(() -> DailyDigest.defaults(owner, zoneOr(deviceZone), clock.instant())));
    }

    @Transactional
    public DailyDigestDtos.Settings update(UUID owner, DailyDigestDtos.Input input) {
        DailyDigestDtos.Valid v = validate(owner, input);
        Instant now = clock.instant();
        Instant next =
                v.enabled() ? DigestSchedule.next(now, v.daysMask(), v.sendTime(), ZoneId.of(v.timeZone())) : null;
        DailyDigest d =
                digests.findById(owner).orElseGet(() -> digests.save(DailyDigest.defaults(owner, v.timeZone(), now)));
        d.apply(v, next, now);
        return view(d);
    }

    /** FR-17-D06: compose with the saved (or default) settings now; the schedule is untouched. */
    public DailyDigestDtos.SendNow sendNow(UUID owner) {
        DailyDigest d = digests.findById(owner)
                .orElseGet(() -> DailyDigest.defaults(owner, "Asia/Ho_Chi_Minh", clock.instant()));
        DigestComposer.Digest digest = composer.compose(d, clock.instant());
        return new DailyDigestDtos.SendNow(digest.text(), send(d, digest));
    }

    /** Job body (FR-17-D05): claim each due row once, skip when more than 60 minutes late. */
    public int runDue() {
        Instant now = clock.instant();
        int sent = 0;
        for (DailyDigest d : digests.findDue(now)) {
            Instant next = DigestSchedule.next(now, d.getDaysOfWeek(), d.getSendTime(), ZoneId.of(d.getTimeZone()));
            if (digests.claim(d.getOwnerId(), d.getNextRunAt(), next) != 1) continue;
            if (Duration.between(d.getNextRunAt(), now).compareTo(MAX_LATE) > 0) continue;
            boolean ready = d.isViaTelegram() && sender.telegramReady(d.getOwnerId())
                    || d.isViaPush() && sender.pushReady(d.getOwnerId());
            if (!ready) continue; // chosen channels unlinked since saving: skip this run, the page asks to relink
            send(d, composer.compose(d, now));
            digests.markSent(d.getOwnerId(), now);
            sent++;
        }
        return sent;
    }

    private List<ChannelResult> send(DailyDigest d, DigestComposer.Digest digest) {
        List<ChannelResult> results = new ArrayList<>();
        if (d.isViaTelegram()) results.add(sender.telegram(d.getOwnerId(), digest.text()));
        if (d.isViaPush())
            results.add(sender.push(d.getOwnerId(), digest.title(), digest.summary(), "/tools/daily-info"));
        return results;
    }

    private DailyDigestDtos.Valid validate(UUID owner, DailyDigestDtos.Input in) {
        FieldErrors errors = new FieldErrors();
        boolean enabled = Boolean.TRUE.equals(in.enabled()),
                news = Boolean.TRUE.equals(in.includeNews()),
                weather = Boolean.TRUE.equals(in.includeWeather()),
                calendar = Boolean.TRUE.equals(in.includeCalendar()),
                today = Boolean.TRUE.equals(in.includeToday()),
                push = Boolean.TRUE.equals(in.viaPush()),
                telegram = Boolean.TRUE.equals(in.viaTelegram());
        if (enabled && !(news || weather || calendar || today)) errors.add("sections", "Chọn ít nhất một nội dung.");
        String language = in.newsLanguage();
        if (!"vi".equals(language) && !"en".equals(language)) errors.add("newsLanguage", "Chọn ngôn ngữ tin tức.");
        List<NewsTopic> topics = new ArrayList<>();
        try {
            for (String t : new LinkedHashSet<>(in.newsTopics() == null ? List.<String>of() : in.newsTopics()))
                topics.add(NewsTopic.valueOf(t));
            if (topics.size() > 3 || (news && topics.isEmpty())) errors.add("newsTopics", "Chọn từ 1 đến 3 chủ đề.");
        } catch (IllegalArgumentException | NullPointerException e) {
            errors.add("newsTopics", "Chủ đề không hợp lệ.");
        }
        City city = null;
        try {
            city = City.valueOf(String.valueOf(in.city()));
        } catch (IllegalArgumentException e) {
            errors.add("city", "Chọn thành phố.");
        }
        int mask = 0;
        for (Integer day : in.daysOfWeek() == null ? List.<Integer>of() : in.daysOfWeek()) {
            if (day == null || day < 1 || day > 7) {
                errors.add("daysOfWeek", "Ngày trong tuần không hợp lệ.");
                mask = -1;
                break;
            }
            mask |= 1 << (day - 1);
        }
        if (mask == 0) errors.add("daysOfWeek", "Chọn ít nhất một ngày trong tuần.");
        LocalTime time = null;
        if (in.sendTime() == null || !HH_MM.matcher(in.sendTime()).matches())
            errors.add("sendTime", "Nhập giờ dạng HH:mm.");
        else
            try {
                time = LocalTime.parse(in.sendTime(), DateTimeFormatter.ofPattern("HH:mm"));
            } catch (DateTimeParseException e) {
                errors.add("sendTime", "Nhập giờ dạng HH:mm.");
            }
        if (in.timeZone() == null || !ZoneId.getAvailableZoneIds().contains(in.timeZone()))
            errors.add("timeZone", "Chọn múi giờ hợp lệ.");
        if (enabled && !push && !telegram) errors.add("viaTelegram", "Chọn ít nhất một kênh.");
        if (enabled && push && !sender.pushReady(owner)) errors.add("viaPush", ChannelSettingsService.PUSH_NOT_READY);
        if (enabled && telegram && !sender.telegramReady(owner))
            errors.add("viaTelegram", ChannelSettingsService.TELEGRAM_NOT_READY);
        errors.throwIfAny();
        return new DailyDigestDtos.Valid(
                enabled,
                news,
                weather,
                calendar,
                today,
                language,
                topics.isEmpty() ? List.of(NewsTopic.LATEST) : topics,
                city,
                mask,
                time,
                in.timeZone(),
                push,
                telegram);
    }

    private static String zoneOr(String zone) {
        return zone != null && ZoneId.getAvailableZoneIds().contains(zone) ? zone : "Asia/Ho_Chi_Minh";
    }

    private static DailyDigestDtos.Settings view(DailyDigest d) {
        List<Integer> days = new ArrayList<>();
        for (int i = 0; i < 7; i++) if ((d.getDaysOfWeek() & (1 << i)) != 0) days.add(i + 1);
        return new DailyDigestDtos.Settings(
                d.isEnabled(),
                d.isIncludeNews(),
                d.isIncludeWeather(),
                d.isIncludeCalendar(),
                d.isIncludeToday(),
                d.getNewsLanguage(),
                d.getNewsTopics(),
                d.getCity(),
                days,
                d.getSendTime().format(DateTimeFormatter.ofPattern("HH:mm")),
                d.getTimeZone(),
                d.isViaPush(),
                d.isViaTelegram(),
                d.getNextRunAt(),
                d.getLastSentAt());
    }
}
