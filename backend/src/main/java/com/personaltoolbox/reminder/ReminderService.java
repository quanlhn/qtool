package com.personaltoolbox.reminder;

import com.personaltoolbox.common.ApiException;
import com.personaltoolbox.common.FieldErrors;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-02-R01–R06. Owner comes from the session (FR-COM-08). */
@Service
public class ReminderService {
    static final int MAX_REMINDERS = 1000;
    private static final Pattern LOCAL = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$");

    private final ReminderRepository reminders;
    private final Clock clock;

    public ReminderService(ReminderRepository reminders, Clock clock) {
        this.reminders = reminders;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ReminderDtos.ReminderView> list(UUID owner) {
        return reminders.findByOwnerIdOrderByDueAtAsc(owner).stream()
                .map(ReminderDtos.ReminderView::of)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReminderDtos.ReminderView get(UUID owner, UUID id) {
        return ReminderDtos.ReminderView.of(find(owner, id));
    }

    @Transactional
    public ReminderDtos.ReminderView create(UUID owner, ReminderDtos.ReminderInput input) {
        Instant now = clock.instant();
        Reminder reminder = new Reminder(UUID.randomUUID(), owner, now);
        apply(reminder, input, true, now);
        if (reminders.countByOwnerId(owner) >= MAX_REMINDERS) throw ApiException.quota("Đã đạt tối đa 1.000 nhắc nhở.");
        return ReminderDtos.ReminderView.of(reminders.save(reminder));
    }

    @Transactional
    public ReminderDtos.ReminderView update(UUID owner, UUID id, ReminderDtos.ReminderInput input) {
        Reminder reminder = find(owner, id);
        apply(reminder, input, false, clock.instant());
        return ReminderDtos.ReminderView.of(reminder);
    }

    @Transactional
    public ReminderDtos.ReminderView complete(UUID owner, UUID id) {
        Reminder reminder = find(owner, id);
        reminder.complete(clock.instant());
        return ReminderDtos.ReminderView.of(reminder);
    }

    /** Notifications go with it (ON DELETE CASCADE, FR-02-R05). */
    @Transactional
    public void delete(UUID owner, UUID id) {
        reminders.delete(find(owner, id));
    }

    private void apply(Reminder reminder, ReminderDtos.ReminderInput input, boolean isNew, Instant now) {
        FieldErrors errors = new FieldErrors();
        String title = errors.title("title", input.title(), 200);
        String content = input.content() == null ? "" : input.content();
        if (content.length() > 2000) errors.add("content", "Nội dung tối đa 2.000 ký tự.");
        ZoneId zone = null;
        if (input.timeZone() == null || !ZoneId.getAvailableZoneIds().contains(input.timeZone())) {
            errors.add("timeZone", "Chọn múi giờ hợp lệ.");
        } else {
            zone = ZoneId.of(input.timeZone());
        }
        LocalDateTime local = null;
        if (input.localDueAt() == null || !LOCAL.matcher(input.localDueAt()).matches()) {
            errors.add("localDueAt", "Nhập ngày giờ hợp lệ.");
        } else {
            try {
                local = LocalDateTime.parse(input.localDueAt(), ReminderDtos.LOCAL_MINUTE);
            } catch (DateTimeParseException e) {
                errors.add("localDueAt", "Nhập ngày giờ hợp lệ.");
            }
        }
        Instant due = null;
        boolean scheduleChanged = isNew;
        if (zone != null && local != null) {
            if (zone.getRules().getValidOffsets(local).isEmpty()) {
                errors.add("localDueAt", "Giờ này không tồn tại ở múi giờ đã chọn (chuyển giờ mùa hè).");
            } else {
                // Repeated hour at DST end: atZone takes the earlier offset (research R6).
                due = local.atZone(zone).toInstant();
                scheduleChanged |=
                        !local.equals(reminder.getLocalDueAt()) || !zone.getId().equals(reminder.getTimeZone());
                if (scheduleChanged && !due.isAfter(now)) errors.add("localDueAt", "Chọn thời điểm trong tương lai.");
            }
        }
        errors.throwIfAny();
        reminder.edit(title, content, now);
        if (scheduleChanged) reminder.reschedule(local, zone.getId(), due, isNew);
    }

    private Reminder find(UUID owner, UUID id) {
        return reminders.findByIdAndOwnerId(id, owner).orElseThrow(ApiException::notFound);
    }
}
