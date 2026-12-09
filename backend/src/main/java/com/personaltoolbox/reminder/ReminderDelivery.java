package com.personaltoolbox.reminder;

import com.personaltoolbox.channel.ChannelSender;
import com.personaltoolbox.channel.NotificationSettings;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Sends due reminders to the channels chosen at send time (FR-02-R08/R09). Rows are claimed (delivery_pending → false)
 * in one autocommit statement before sending, so reruns never send twice; a crash between claim and send loses only the
 * external message, never the in-web notification (research R4).
 */
@Component
public class ReminderDelivery {
    private static final DateTimeFormatter SHOWN = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final JdbcTemplate jdbc;
    private final ChannelSender sender;

    public ReminderDelivery(JdbcTemplate jdbc, ChannelSender sender) {
        this.jdbc = jdbc;
        this.sender = sender;
    }

    record Due(UUID owner, UUID reminderId, String title, String localDue, String zone) {}

    public int dispatch() {
        List<Due> due = jdbc.query(
                """
            WITH claimed AS (
                UPDATE notification SET delivery_pending = false WHERE delivery_pending RETURNING owner_id, reminder_id)
            SELECT c.owner_id, r.id, r.title, r.local_due_at, r.time_zone FROM claimed c JOIN reminder r ON r.id = c.reminder_id""",
                (rs, i) -> new Due(
                        rs.getObject(1, UUID.class),
                        rs.getObject(2, UUID.class),
                        rs.getString(3),
                        rs.getTimestamp(4).toLocalDateTime().format(SHOWN),
                        rs.getString(5)));
        for (Due d : due) {
            NotificationSettings s = sender.settings(d.owner()).orElse(null);
            if (s == null) continue;
            String when = d.localDue() + " (" + d.zone() + ")";
            if (s.isReminderTelegram()) sender.telegram(d.owner(), "⏰ Nhắc nhở: " + d.title() + "\nĐến hạn " + when);
            if (s.isReminderPush())
                sender.push(
                        d.owner(), "Nhắc nhở: " + d.title(), "Đến hạn " + when, "/tools/reminders/" + d.reminderId());
        }
        return due.size();
    }
}
