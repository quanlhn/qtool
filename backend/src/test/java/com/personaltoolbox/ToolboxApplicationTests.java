package com.personaltoolbox;

import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ToolboxApplicationTests {
    @Autowired
    private ApplicationContext context;

    @Autowired
    private TestRestTemplate http;

    @Test
    void bootstrapStartsWithoutDatabaseAndDoesNotExposeBusinessApi() {
        assertThat(context.getBeansOfType(DataSource.class)).isEmpty();
        assertThat(http.getForEntity("/api/auth/me", String.class).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
    }
}
