package com.personaltoolbox.daily;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Every 30 s, so a digest leaves within 60 s of its time (FR-17-D05). */
@Component
public class DailyDigestScheduler {
    private final DailyDigestService digests;

    public DailyDigestScheduler(DailyDigestService digests) {
        this.digests = digests;
    }

    @Scheduled(fixedDelayString = "${app.digest.poll-ms}", initialDelayString = "${app.digest.initial-delay-ms:5000}")
    public synchronized int runDue() {
        return digests.runDue();
    }
}
