package com.personaltoolbox.svg;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class SvgDtos {
    private SvgDtos() {}

    public record CollectionInput(String name) {}

    public record CollectionView(UUID id, String name, long itemCount, long totalBytes, Instant updatedAt) {}

    public record ItemView(String id, String name, int sizeBytes, String sha256, boolean committed) {}

    public record ItemUpload(String name, Integer sizeBytes, String sha256, String contentBase64) {}

    public record CommitInput(String name, List<String> itemIds) {}

    public record Usage(long count, long bytes) {}

    public record Content(String name, byte[] bytes) {}
}
