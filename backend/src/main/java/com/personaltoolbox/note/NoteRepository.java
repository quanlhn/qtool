package com.personaltoolbox.note;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface NoteRepository extends JpaRepository<Note, UUID> {
    Optional<Note> findByIdAndOwnerId(UUID id, UUID ownerId);

    long countByOwnerId(UUID ownerId);

    @Query(
            """
        select new com.personaltoolbox.note.NoteDtos$NoteSummary(n.id, n.title, substring(n.content, 1, 500), n.updatedAt)
        from Note n where n.ownerId = :ownerId and n.searchText like :pattern escape '!'
        order by n.updatedAt desc""")
    List<NoteDtos.NoteSummary> search(UUID ownerId, String pattern);

    /** Titles only, created or edited in [from, to) (FR-17-T01). */
    @Query(
            "select n.title from Note n where n.ownerId = :ownerId and n.updatedAt >= :from and n.updatedAt < :to order by n.updatedAt desc")
    List<String> titlesUpdatedBetween(UUID ownerId, java.time.Instant from, java.time.Instant to);
}
