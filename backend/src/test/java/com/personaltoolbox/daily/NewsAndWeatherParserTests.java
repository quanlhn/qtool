package com.personaltoolbox.daily;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/** FR-17-N01 / W01 parsers with sample payloads. */
class NewsAndWeatherParserTests {
    @Test
    void rssItemsWithDatesAndXxeRefused() throws Exception {
        String xml =
                """
            <?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>VnExpress</title>
            <item><title><![CDATA[Bài cũ]]></title><link>https://vnexpress.net/a.html</link><pubDate>Tue, 08 Dec 2026 07:00:00 +0700</pubDate></item>
            <item><title>Newer</title><link>https://www.bbc.co.uk/news/b</link><pubDate>Tue, 08 Dec 2026 01:30:00 GMT</pubDate></item>
            <item><title>No link</title><link>javascript:alert(1)</link></item>
            </channel></rss>""";
        var items = RssNewsSource.parse(xml);
        assertThat(items).hasSize(2);
        assertThat(items.get(0).title()).isEqualTo("Bài cũ");
        assertThat(items.get(0).publishedAt()).isEqualTo(Instant.parse("2026-12-08T00:00:00Z"));
        assertThat(items.get(1).publishedAt()).isEqualTo(Instant.parse("2026-12-08T01:30:00Z"));
        assertThatThrownBy(
                        () -> RssNewsSource.parse(
                                "<?xml version=\"1.0\"?><!DOCTYPE x [<!ENTITY e SYSTEM \"file:///etc/passwd\">]><rss>&e;</rss>"))
                .isInstanceOf(Exception.class);
    }

    @Test
    void openMeteoDailyForecast() throws Exception {
        var json = new ObjectMapper()
                .readTree(
                        """
            {"daily":{"time":["2026-12-08"],"weather_code":[61],"temperature_2m_max":[24.6],"temperature_2m_min":[18.2],"precipitation_probability_max":[60]}}""");
        var f = OpenMeteoWeatherSource.parse(json).orElseThrow();
        assertThat(f.code()).isEqualTo(61);
        assertThat(f.max()).isEqualTo(24.6);
        assertThat(f.rainChance()).isEqualTo(60);
        assertThat(WeatherSource.describe(61)).isEqualTo("Mưa nhẹ");
        assertThat(OpenMeteoWeatherSource.parse(new ObjectMapper().readTree("{}")))
                .isEmpty();
    }
}
