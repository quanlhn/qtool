package com.personaltoolbox.note;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface NoteRepository extends JpaRepository<Note, UUID> {
    Optional<Note> findByIdAndOwnerId(UUID id, UUID ownerId);

    long countByOwnerId(UUID ownerId);

    @Query("""
        select new com.personaltoolbox.note.NoteDtos$NoteSummary(n.id, n.title, n.updatedAt)
        from Note n where n.ownerId = :ownerId and n.searchText like :pattern escape '!'
        order by n.updatedAt desc""")
    List<NoteDtos.NoteSummary> search(UUID ownerId, String pattern);
}
