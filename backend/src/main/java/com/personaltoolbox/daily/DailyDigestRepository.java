package com.personaltoolbox.daily;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

interface DailyDigestRepository extends JpaRepository<DailyDigest, UUID> {
    @Query("select d from DailyDigest d where d.enabled = true and d.nextRunAt <= :now")
    List<DailyDigest> findDue(Instant now);

    /** Moves the schedule only if nobody else did: exactly one caller wins each occurrence (research R5). */
    @Transactional
    @Modifying
    @Query(
            "update DailyDigest d set d.nextRunAt = :next where d.ownerId = :owner and d.enabled = true and d.nextRunAt = :old")
    int claim(UUID owner, Instant old, Instant next);

    @Transactional
    @Modifying
    @Query("update DailyDigest d set d.lastSentAt = :at where d.ownerId = :owner")
    int markSent(UUID owner, Instant at);
}
