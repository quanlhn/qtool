package com.personaltoolbox.svg;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface SvgCollectionRepository extends JpaRepository<SvgCollection, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from SvgCollection c where c.id = :id")
    Optional<SvgCollection> lockById(UUID id);

    String VIEW =
            """
        select new com.personaltoolbox.svg.SvgDtos$CollectionView(c.id, c.name, count(i.id), coalesce(sum(i.sizeBytes), 0), c.updatedAt)
        from SvgCollection c left join SvgAccountItem i on i.collectionId = c.id and i.committed = true
        where c.ownerId = :ownerId""";

    @Query(VIEW + " group by c.id, c.name, c.updatedAt order by c.updatedAt desc")
    List<SvgDtos.CollectionView> views(UUID ownerId);

    @Query(VIEW + " and c.id = :id group by c.id, c.name, c.updatedAt")
    Optional<SvgDtos.CollectionView> view(UUID ownerId, UUID id);
}

interface SvgAccountItemRepository extends JpaRepository<SvgAccountItem, SvgAccountItem.Key> {
    @Query(
            """
        select new com.personaltoolbox.svg.SvgDtos$ItemView(i.id, i.name, i.sizeBytes, i.sha256, i.committed)
        from SvgAccountItem i where i.collectionId = :collectionId order by i.createdAt, i.id""")
    List<SvgDtos.ItemView> views(UUID collectionId);

    @Query(
            "select new com.personaltoolbox.svg.SvgDtos$Usage(count(i.id), coalesce(sum(i.sizeBytes), 0)) from SvgAccountItem i where i.ownerId = :ownerId")
    SvgDtos.Usage usage(UUID ownerId);

    @Query(
            """
        select new com.personaltoolbox.svg.SvgDtos$Content(i.name, i.content) from SvgAccountItem i
        where i.collectionId = :collectionId and i.id = :id and i.committed = true""")
    Optional<SvgDtos.Content> committedContent(UUID collectionId, String id);

    @Modifying
    @Query("update SvgAccountItem i set i.committed = true where i.collectionId = :collectionId and i.id in :ids")
    int commit(UUID collectionId, Collection<String> ids);

    @Modifying
    @Query("delete from SvgAccountItem i where i.collectionId = :collectionId and i.id not in :ids")
    int deleteOthers(UUID collectionId, Collection<String> ids);
}
