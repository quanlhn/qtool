package com.personaltoolbox.daily;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Open-Meteo daily forecast, no API key; only the city's coordinates are sent (research R6). */
@Component
class OpenMeteoWeatherSource implements WeatherSource {
    private static final Logger log = LoggerFactory.getLogger(OpenMeteoWeatherSource.class);

    private final String url;
    private final Clock clock;
    private final RestClient http;
    // shortcut: in-memory cache for a single instance; use a shared cache if the API runs on several instances.
    private final Map<City, Cached> cache = new ConcurrentHashMap<>();

    private record Cached(Instant at, Forecast forecast) {}

    OpenMeteoWeatherSource(
            @Value("${app.daily.weather-url:https://api.open-meteo.com/v1/forecast}") String url,
            Clock clock,
            RestClient.Builder builder) {
        this.url = url;
        this.clock = clock;
        var timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(5_000);
        timeouts.setReadTimeout(5_000);
        this.http = builder.requestFactory(timeouts).build();
    }

    @Override
    public Optional<Forecast> today(City city) {
        Instant now = clock.instant();
        Cached hit = cache.get(city);
        if (hit != null && hit.at().plus(RssNewsSource.CACHE).isAfter(now)) return Optional.of(hit.forecast());
        try {
            JsonNode body = http.get()
                    .uri(
                            url
                                    + "?latitude={lat}&longitude={lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,"
                                    + "precipitation_probability_max&timezone=Asia/Ho_Chi_Minh&forecast_days=1",
                            city.latitude,
                            city.longitude)
                    .retrieve()
                    .body(JsonNode.class);
            Optional<Forecast> forecast = parse(body);
            forecast.ifPresent(f -> cache.put(city, new Cached(now, f)));
            return forecast;
        } catch (Exception e) {
            log.warn("Weather fetch failed: {}", e.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    static Optional<Forecast> parse(JsonNode body) {
        JsonNode daily = body == null ? null : body.path("daily");
        if (daily == null || !daily.path("weather_code").has(0)) return Optional.empty();
        JsonNode rain = daily.path("precipitation_probability_max").path(0);
        return Optional.of(new Forecast(
                daily.path("weather_code").path(0).asInt(),
                daily.path("temperature_2m_min").path(0).asDouble(),
                daily.path("temperature_2m_max").path(0).asDouble(),
                rain.isNumber() ? rain.asInt() : null));
    }
}
