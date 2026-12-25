package org.quickverse.jobs.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.exception.JobsServiceException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/** Remembers login checks for a short time, so the live server gets few extra calls. */
@Service
public class IdentityService {

    static final Duration NORMAL = Duration.ofMinutes(10);
    static final Duration FRESH = Duration.ofMinutes(1);

    private record Checked(LiveIdentity identity, JobsErrorEnum badLogin, Instant at, Instant expires) {
    }

    private final Cache<String, Checked> cache = Caffeine.newBuilder().maximumSize(5000).expireAfterWrite(NORMAL).build();
    private final IdentityProvider provider;
    private final ObjectMapper mapper;
    private final Clock clock;

    public IdentityService(IdentityProvider provider, ObjectMapper mapper, Clock clock) {
        this.provider = provider;
        this.mapper = mapper;
        this.clock = clock;
    }

    public LiveIdentity identify(String sessionKey, boolean sensitive) {
        if (sessionKey == null || sessionKey.isBlank()) {
            throw JobsErrorEnum.INVALID_LOGIN.toException();
        }
        // compute() makes only one live call at a time for each key
        Checked result = cache.asMap().compute(sha256(sessionKey), (key, old) -> {
            Instant now = clock.instant();
            if (old != null && now.isBefore(old.expires)) {
                Duration limit = sensitive || old.badLogin != null ? FRESH : NORMAL;
                if (now.isBefore(old.at.plus(limit))) {
                    return old;
                }
            }
            return check(sessionKey, now);
        });
        if (result.badLogin != null) {
            throw result.badLogin.toException();
        }
        return result.identity;
    }

    private Checked check(String sessionKey, Instant now) {
        try {
            return new Checked(provider.fetch(sessionKey), null, now, tokenExpiry(sessionKey, now));
        } catch (JobsServiceException e) {
            if (e.getError() == JobsErrorEnum.INVALID_LOGIN || e.getError() == JobsErrorEnum.INVALID_LOGIN_CUSTOMER) {
                return new Checked(null, e.getError(), now, now.plus(FRESH));
            }
            throw e; // not remembered, so the next request tries again
        }
    }

    /** Read only to stop remembering a login after it ends. The live server decides if the login is real. */
    private Instant tokenExpiry(String sessionKey, Instant now) {
        Instant limit = now.plus(NORMAL);
        String[] parts = sessionKey.split("\\.");
        if (parts.length != 3) {
            return limit;
        }
        try {
            long exp = mapper.readTree(Base64.getUrlDecoder().decode(parts[1])).path("exp").asLong(Long.MAX_VALUE);
            return exp < limit.getEpochSecond() ? Instant.ofEpochSecond(exp) : limit;
        } catch (IOException | IllegalArgumentException e) {
            return limit;
        }
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
