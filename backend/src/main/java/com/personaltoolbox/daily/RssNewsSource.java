package com.personaltoolbox.daily;

import java.io.StringReader;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

/** RSS 2.0 feeds (VnExpress, BBC) with a 10-minute cache (research R6). */
@Component
class RssNewsSource implements NewsSource {
    private static final Logger log = LoggerFactory.getLogger(RssNewsSource.class);
    static final Duration CACHE = Duration.ofMinutes(10);

    private final Environment env;
    private final Clock clock;
    private final RestClient http;
    // shortcut: in-memory cache for a single instance; use a shared cache if the API runs on several instances.
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(Instant at, List<Article> items) {}

    RssNewsSource(Environment env, Clock clock, RestClient.Builder builder) {
        this.env = env;
        this.clock = clock;
        var timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(5_000);
        timeouts.setReadTimeout(5_000);
        this.http = builder.requestFactory(timeouts).build();
    }

    @Override
    public Optional<Article> newest(String language, Collection<NewsTopic> topics) {
        List<Article> all = new ArrayList<>();
        for (NewsTopic topic : topics) {
            String url = env.getProperty("app.daily.news." + language + "." + topic.name());
            if (url != null) all.addAll(fetch(url));
        }
        return all.stream().max(Comparator.comparing(Article::publishedAt));
    }

    private List<Article> fetch(String url) {
        Instant now = clock.instant();
        Cached hit = cache.get(url);
        if (hit != null && hit.at().plus(CACHE).isAfter(now)) return hit.items();
        try {
            List<Article> items = parse(http.get().uri(url).retrieve().body(String.class));
            cache.put(url, new Cached(now, items));
            return items;
        } catch (Exception e) {
            log.warn("News feed fetch failed: {}", e.getClass().getSimpleName());
            return List.of();
        }
    }

    /** Parses RSS items; DOCTYPE/external entities are refused (XXE). */
    static List<Article> parse(String xml) throws Exception {
        if (xml == null) return List.of();
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setExpandEntityReferences(false);
        NodeList nodes = factory.newDocumentBuilder()
                .parse(new InputSource(new StringReader(xml)))
                .getElementsByTagName("item");
        List<Article> items = new ArrayList<>();
        for (int i = 0; i < nodes.getLength(); i++) {
            Element item = (Element) nodes.item(i);
            String title = text(item, "title"), link = text(item, "link");
            if (title.isEmpty() || !link.startsWith("http")) continue;
            Instant published;
            try {
                published = ZonedDateTime.parse(text(item, "pubDate"), DateTimeFormatter.RFC_1123_DATE_TIME)
                        .toInstant();
            } catch (RuntimeException e) {
                published = Instant.EPOCH;
            }
            items.add(new Article(title, link, published));
        }
        return items;
    }

    private static String text(Element item, String tag) {
        NodeList list = item.getElementsByTagName(tag);
        return list.getLength() == 0 ? "" : list.item(0).getTextContent().strip();
    }
}
