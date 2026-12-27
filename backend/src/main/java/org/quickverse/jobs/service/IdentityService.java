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
import java.util.concurrent.*;

/** Remembers login checks for a short time, so the live server gets few extra calls. */
@Service
public class IdentityService {

    static final Duration NORMAL = Duration.ofMinutes(10);
    static final Duration FRESH = Duration.ofMinutes(1);

    private record Checked(LiveIdentity identity, JobsErrorEnum badLogin, Instant at, Instant expires) {
    }

    /** At most this many questions to the live server at once, so junk logins can't flood it or block everyone else. */
    private static final int LIVE_CALLS = 30;
    private static final int WAIT_SECONDS = 3;

    // Bad logins are remembered apart, so junk can't push real people out
    private final Cache<String, Checked> good = Caffeine.newBuilder().maximumSize(5000).expireAfterWrite(NORMAL).build();
    private final Cache<String, Checked> bad = Caffeine.newBuilder().maximumSize(5000).expireAfterWrite(FRESH).build();
    private final ConcurrentMap<String, CompletableFuture<Checked>> asking = new ConcurrentHashMap<>();
    private final Semaphore live = new Semaphore(LIVE_CALLS);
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
        String key = sha256(sessionKey);
        Instant now = clock.instant();
        Checked result = remembered(bad.getIfPresent(key), now, FRESH);
        if (result == null) {
            result = remembered(good.getIfPresent(key), now, sensitive ? FRESH : NORMAL);
        }
        if (result == null) {
            result = ask(key, sessionKey);
        }
        if (result.badLogin != null) {
            throw result.badLogin.toException();
        }
        return result.identity;
    }

    private static Checked remembered(Checked old, Instant now, Duration limit) {
        return old != null && now.isBefore(old.expires) && now.isBefore(old.at.plus(limit)) ? old : null;
    }

    /** Two calls with the same key at the same moment ask the live server once. */
    private Checked ask(String key, String sessionKey) {
        var mine = new CompletableFuture<Checked>();
        var other = asking.putIfAbsent(key, mine);
        if (other != null) {
            try {
                return other.join();
            } catch (CompletionException e) {
                if (e.getCause() instanceof JobsServiceException same) {
                    throw same;
                }
                throw JobsErrorEnum.LOGIN_CHECK_UNAVAILABLE.toException();
            }
        }
        boolean allowed = false;
        try {
            allowed = live.tryAcquire(WAIT_SECONDS, TimeUnit.SECONDS);
            if (!allowed) {
                throw JobsErrorEnum.LOGIN_CHECK_UNAVAILABLE.toException();
            }
            Checked result = check(sessionKey, clock.instant());
            (result.badLogin == null ? good : bad).put(key, result);
            if (result.badLogin != null) {
                good.invalidate(key);
            }
            mine.complete(result);
            return result;
        } catch (JobsServiceException e) {
            mine.completeExceptionally(e);
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw JobsErrorEnum.LOGIN_CHECK_UNAVAILABLE.toException();
        } finally {
            if (allowed) {
                live.release();
            }
            asking.remove(key);
            mine.completeExceptionally(new IllegalStateException("not checked")); // does nothing after complete()
        }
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
