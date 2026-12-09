package com.personaltoolbox;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.boot.SpringApplication;

/** `mvnw spring-boot:test-run`: the app on embedded PostgreSQL for local/e2e runs; data is lost on stop. */
public class TestToolboxApplication {
    public static void main(String[] args) throws Exception {
        EmbeddedPostgres pg = EmbeddedPostgres.builder().start();
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try {
                pg.close();
            } catch (Exception ignored) {
            }
        }));
        SpringApplication app = new SpringApplication(ToolboxApplication.class);
        app.setDefaultProperties(java.util.Map.of(
                "spring.datasource.url", pg.getJdbcUrl("postgres", "postgres"),
                "spring.datasource.username", "postgres",
                "spring.datasource.password", ""));
        app.run(args);
    }
}
