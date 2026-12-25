package org.quickverse.jobs.configuration;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/**
 * Stops the service from starting with unsafe settings. Pretend login exists only in the "local" and "test"
 * profiles, so any other start must have real, complete settings.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class StartupGuard {

    private final JobsProperties properties;
    private final Environment environment;

    @PostConstruct
    void check() {
        boolean pretendLogin = environment.acceptsProfiles(Profiles.of("local", "test"));
        boolean trial = environment.acceptsProfiles(Profiles.of("trial"));
        boolean production = environment.acceptsProfiles(Profiles.of("prod"));
        check(pretendLogin, trial, production, properties);
        if (!pretendLogin && isHttp(properties.live().baseUrl())) {
            log.warn("LIVE_ALLOW_HTTP is on: customer login keys travel UNENCRYPTED to the live server. Trial only.");
        }
    }

    static void check(boolean pretendLogin, boolean trial, boolean production, JobsProperties p) {
        if (pretendLogin) {
            require(!trial && !production, "Pretend login cannot be used together with trial or prod");
            return;
        }
        String url = p.live().baseUrl();
        require(StringUtils.hasText(url), "LIVE_BASE_URL is missing");
        boolean https = url.toLowerCase().startsWith("https://");
        require(https || isHttp(url), "LIVE_BASE_URL must be a web address");
        require(https || (trial && !production && p.live().allowHttp()),
                "LIVE_BASE_URL must be https. Plain http needs the trial profile and LIVE_ALLOW_HTTP=true");
        require(StringUtils.hasText(p.photoBucket()), "JOBS_PHOTO_BUCKET is missing");
        require(StringUtils.hasText(p.internal().audience()), "JOBS_INTERNAL_AUDIENCE is missing");
        require(StringUtils.hasText(p.internal().serviceAccount()), "JOBS_INTERNAL_SERVICE_ACCOUNT is missing");
    }

    private static boolean isHttp(String url) {
        return url != null && url.toLowerCase().startsWith("http://");
    }

    private static void require(boolean ok, String message) {
        if (!ok) {
            throw new IllegalStateException(message);
        }
    }
}
