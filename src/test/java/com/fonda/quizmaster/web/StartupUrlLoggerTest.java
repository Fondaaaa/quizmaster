package com.fonda.quizmaster.web;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class StartupUrlLoggerTest {

    @Test
    void formatsLocalAndNetworkUrls() {
        String banner = StartupUrlLogger.formatBanner(8080, List.of("192.168.1.42", "10.0.0.5"));

        assertThat(banner)
                .contains("http://localhost:8080/master")
                .contains("http://192.168.1.42:8080/play")
                .contains("http://10.0.0.5:8080/play");
    }

    @Test
    void formatsFallbackWhenNoLanAddressDetected() {
        String banner = StartupUrlLogger.formatBanner(8080, List.of());

        assertThat(banner)
                .contains("http://localhost:8080/master")
                .contains("(no LAN address detected)");
    }
}
