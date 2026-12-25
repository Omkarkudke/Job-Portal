package org.quickverse.jobs.configuration;

import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class StartupGuardTest {

    private static JobsProperties settings(String url, boolean allowHttp, String audience) {
        return new JobsProperties(true, "1", Set.of(), "bucket", new JobsProperties.Live(url, allowHttp),
                new JobsProperties.Internal(audience, "cron@example"), new JobsProperties.Area("Beed", 0, 0, 1));
    }

    private static void refused(boolean pretend, boolean trial, boolean prod, JobsProperties p) {
        assertThatThrownBy(() -> StartupGuard.check(pretend, trial, prod, p)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void httpNeedsTheTrialAndTheSwitch() {
        var http = settings("http://live.example", true, "a");
        assertThatCode(() -> StartupGuard.check(false, true, false, http)).doesNotThrowAnyException();
        refused(false, true, false, settings("http://live.example", false, "a"));
        refused(false, false, true, http);
        refused(false, true, true, http);
        refused(false, false, false, http);
        assertThatCode(() -> StartupGuard.check(false, false, true, settings("https://live.example", false, "a")))
                .doesNotThrowAnyException();
    }

    @Test
    void pretendLoginAndMissingSettingsStopTheStart() {
        refused(true, true, false, settings("https://live.example", false, "a"));
        refused(true, false, true, settings("https://live.example", false, "a"));
        refused(false, true, false, settings("", false, "a"));
        refused(false, true, false, settings("https://live.example", false, ""));
    }
}
