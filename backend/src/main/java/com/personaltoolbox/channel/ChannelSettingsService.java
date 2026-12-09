package com.personaltoolbox.channel;

import com.personaltoolbox.auth.UserAccountRepository;
import com.personaltoolbox.common.ApiException;
import com.personaltoolbox.common.FieldErrors;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-02-R08, FR-COM-12, FR-COM-13, FR-COM-15. Owner always comes from the session. */
@Service
public class ChannelSettingsService {
    static final Duration LINK_TTL = Duration.ofMinutes(10);
    static final int MAX_TOKEN = 512;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final NotificationSettingsRepository settings;
    private final PushDeviceRepository devices;
    private final TelegramGateway telegram;
    private final PushGateway push;
    private final ChannelSender sender;
    private final UserAccountRepository users;
    private final Clock clock;

    ChannelSettingsService(
            NotificationSettingsRepository settings,
            PushDeviceRepository devices,
            TelegramGateway telegram,
            PushGateway push,
            ChannelSender sender,
            UserAccountRepository users,
            Clock clock) {
        this.settings = settings;
        this.devices = devices;
        this.telegram = telegram;
        this.push = push;
        this.sender = sender;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ChannelDtos.SettingsView view(UUID owner) {
        NotificationSettings s =
                settings.findById(owner).orElseGet(() -> new NotificationSettings(owner, clock.instant()));
        return new ChannelDtos.SettingsView(
                s.isReminderPush(),
                s.isReminderTelegram(),
                new ChannelDtos.TelegramState(
                        telegram.configured(),
                        s.getTelegramChatId() != null,
                        telegram.configured() ? telegram.botUsername() : null),
                new ChannelDtos.PushState(push.configured(), devices.countByOwnerId(owner)));
    }

    @Transactional
    public ChannelDtos.SettingsView update(UUID owner, ChannelDtos.SettingsInput input) {
        boolean wantPush = Boolean.TRUE.equals(input.reminderPush()),
                wantTelegram = Boolean.TRUE.equals(input.reminderTelegram());
        FieldErrors errors = new FieldErrors();
        if (wantPush && !sender.pushReady(owner)) errors.add("reminderPush", PUSH_NOT_READY);
        if (wantTelegram && !sender.telegramReady(owner)) errors.add("reminderTelegram", TELEGRAM_NOT_READY);
        errors.throwIfAny();
        load(owner).channels(wantPush, wantTelegram, clock.instant());
        return view(owner);
    }

    public static final String PUSH_NOT_READY = "Bật push trên ít nhất một trình duyệt trước khi chọn kênh này.";
    public static final String TELEGRAM_NOT_READY = "Liên kết Telegram trước khi chọn kênh này.";

    @Transactional
    public ChannelDtos.TelegramLink createLink(UUID owner) {
        if (!telegram.configured()) throw notConfigured("Máy chủ chưa cấu hình Telegram.");
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant now = clock.instant(), expires = now.plus(LINK_TTL);
        load(owner).pendingLink(code, expires, now);
        return new ChannelDtos.TelegramLink("https://t.me/" + telegram.botUsername() + "?start=" + code, expires);
    }

    @Transactional
    public void unlink(UUID owner) {
        settings.findById(owner).ifPresent(s -> s.unlinkTelegram(clock.instant()));
    }

    /** Handles "/start <code>" from the bot; returns the reply text (FR-COM-12). */
    @Transactional
    public String handleStart(long chatId, String code) {
        Instant now = clock.instant();
        if (code.isEmpty()) return "Hãy mở đường dẫn liên kết trong trang Cài đặt thông báo của Personal Toolbox.";
        var match = settings.findByTelegramLinkCode(code)
                .filter(s -> s.getTelegramLinkExpiresAt() != null
                        && s.getTelegramLinkExpiresAt().isAfter(now));
        if (match.isEmpty()) return "Mã liên kết không hợp lệ hoặc đã hết hạn. Hãy tạo mã mới trong Cài đặt thông báo.";
        NotificationSettings s = match.get();
        settings.unlinkChatFromOthers(chatId, s.getOwnerId());
        s.linkTelegram(chatId, now);
        String username =
                users.findById(s.getOwnerId()).map(u -> u.getUsername()).orElse("");
        return "Đã liên kết Personal Toolbox với tài khoản " + username + ".";
    }

    public ChannelDtos.SendResults test(UUID owner) {
        String text = "Tin thử từ Personal Toolbox. Kênh này đã sẵn sàng nhận thông báo.";
        return new ChannelDtos.SendResults(List.of(
                sender.telegram(owner, text),
                sender.push(owner, "Tin thử từ Personal Toolbox", "Push đã sẵn sàng.", "/settings/notifications")));
    }

    public ChannelDtos.PushConfig pushConfig() {
        return push.webConfig();
    }

    @Transactional
    public void registerDevice(UUID owner, ChannelDtos.DeviceInput input) {
        if (!push.configured()) throw notConfigured("Máy chủ chưa cấu hình push.");
        String token = validToken(input);
        Instant now = clock.instant();
        devices.findByToken(token)
                .ifPresentOrElse(d -> d.assignTo(owner, now), () -> devices.save(new PushDevice(owner, token, now)));
    }

    /** Only the caller's own device is removed; unknown or foreign tokens are a no-op. */
    @Transactional
    public void unregisterDevice(UUID owner, ChannelDtos.DeviceInput input) {
        devices.deleteByOwnerIdAndToken(owner, validToken(input));
    }

    private static String validToken(ChannelDtos.DeviceInput input) {
        String token =
                input == null || input.token() == null ? "" : input.token().strip();
        if (token.isEmpty() || token.length() > MAX_TOKEN)
            new FieldErrors().add("token", "Mã trình duyệt không hợp lệ.").throwIfAny();
        return token;
    }

    private NotificationSettings load(UUID owner) {
        return settings.findById(owner)
                .orElseGet(() -> settings.save(new NotificationSettings(owner, clock.instant())));
    }

    private static ApiException notConfigured(String message) {
        return new ApiException(HttpStatus.CONFLICT, "CHANNEL_NOT_CONFIGURED", message);
    }
}
