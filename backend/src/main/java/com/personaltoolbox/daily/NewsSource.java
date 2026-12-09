package com.personaltoolbox.daily;

import java.time.Instant;
import java.util.Collection;
import java.util.Optional;

/** News port (research R6/R7). Empty = could not fetch. */
public interface NewsSource {
    Optional<Article> newest(String language, Collection<NewsTopic> topics);

    record Article(String title, String link, Instant publishedAt) {}
}
