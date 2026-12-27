package org.quickverse.jobs;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.quickverse.jobs.service.HousekeepingService;
import org.quickverse.jobs.service.OutboxService;
import org.quickverse.jobs.service.PhotoService;
import org.quickverse.jobs.service.PushSender;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestSupport.Beans.class)
@ExtendWith(OutputCaptureExtension.class)
abstract class TestSupport {

    static final String BASE = "/quickVerse/jobs/v1";
    static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    /** Monday 4 January 2027, 9:00 in India */
    static final Instant MONDAY_9AM = ZonedDateTime.of(2027, 1, 4, 9, 0, 0, 0, INDIA).toInstant();

    static final EmbeddedPostgres DB;
    static final HttpServer LIVE;
    static final AtomicInteger LIVE_CALLS = new AtomicInteger();
    static final List<String> LIVE_REQUESTS = new CopyOnWriteArrayList<>();
    static final Set<String> LIVE_ORIGINS = Collections.synchronizedSet(new HashSet<>());
    static volatile boolean liveDown;

    static {
        try {
            DB = EmbeddedPostgres.start();
            LIVE = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            LIVE.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
            LIVE.createContext("/", exchange -> {
                LIVE_CALLS.incrementAndGet();
                LIVE_REQUESTS.add(exchange.getRequestMethod() + " " + exchange.getRequestURI());
                LIVE_ORIGINS.add(String.valueOf(exchange.getRequestHeaders().getFirst("Request-Origin")));
                String key = exchange.getRequestHeaders().getFirst("SessionKey");
                int status = 200;
                String body;
                if (liveDown) {
                    status = 500;
                    body = "{\"code\":\"1003\"}";
                } else if (key.startsWith("ok-")) {
                    body = "{\"fullName\":\"Person " + key.substring(13) + "\",\"phone\":\"" + key.substring(3) + "\"}";
                } else if (key.equals("rider")) {
                    status = 401;
                    body = "{\"code\":\"1047\"}";
                } else if (key.equals("unregistered")) {
                    status = 404;
                    body = "";
                } else if (key.equals("redirect")) {
                    status = 302;
                    exchange.getResponseHeaders().add("Location", "/somewhere-else");
                    body = "";
                } else if (key.equals("no-phone")) {
                    body = "{\"phone\":null}";
                } else if (key.equals("other-401")) {
                    status = 401;
                    body = "<html>";
                } else {
                    status = 401;
                    body = "{\"code\":\"1042\",\"message\":\"Invalid JWT Token\"}";
                }
                byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(status, bytes.length == 0 ? -1 : bytes.length);
                exchange.getResponseBody().write(bytes);
                exchange.close();
            });
            LIVE.start();
        } catch (IOException e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    @DynamicPropertySource
    static void settings(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> DB.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("jobs.live.base-url", () -> "http://127.0.0.1:" + LIVE.getAddress().getPort());
    }

    static class MovingClock extends Clock {
        volatile Instant now = MONDAY_9AM;

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    record Push(String token, String title, Map<String, String> data) {
    }

    static class FakePush implements PushSender {
        final List<Push> sent = new CopyOnWriteArrayList<>();
        volatile Result next = Result.SENT;

        @Override
        public Result send(String token, String title, String body, Map<String, String> data) {
            if (next == Result.SENT) {
                sent.add(new Push(token, title, data));
            }
            return next;
        }
    }

    @TestConfiguration
    static class Beans {
        @Bean
        @Primary
        MovingClock movingClock() {
            return new MovingClock();
        }

        @Bean
        FakePush fakePush() {
            return new FakePush();
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired MovingClock clock;
    @Autowired FakePush push;
    @Autowired JdbcClient jdbc;
    @Autowired OutboxService outbox;
    @Autowired HousekeepingService housekeeping;
    @Autowired PhotoService photos;

    static final AtomicInteger NEXT = new AtomicInteger(100);

    @BeforeEach
    void reset() {
        jdbc.sql("TRUNCATE job_user, job, contact_reveal, moderation_action, minimum_wage_rate CASCADE").update();
        clock.now = MONDAY_9AM;
        push.sent.clear();
        push.next = PushSender.Result.SENT;
        liveDown = false;
        LIVE_CALLS.set(0);
        LIVE_REQUESTS.clear();
    }

    record Reply(int status, String text, JsonNode body) {
        String code() {
            return body.path("code").asText();
        }

        String str(String field) {
            return body.path(field).asText();
        }

        Reply expect(int wanted) {
            assertThat(status).as(text).isEqualTo(wanted);
            return this;
        }

        void error(int wanted, String code) {
            assertThat(status + " " + code()).as(text).isEqualTo(wanted + " " + code);
        }
    }

    Reply call(String method, String key, String path, Object body) {
        try {
            MockHttpServletRequestBuilder r = request(org.springframework.http.HttpMethod.valueOf(method), java.net.URI.create(BASE + path));
            if (key != null) {
                r.header("SessionKey", key);
            }
            if (body != null) {
                r.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
            }
            var response = mvc.perform(r).andReturn().getResponse();
            String text = response.getContentAsString(StandardCharsets.UTF_8);
            return new Reply(response.getStatus(), text, text.isEmpty() ? json.createObjectNode() : json.readTree(text));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    Reply get(String key, String path) {
        return call("GET", key, path, null);
    }

    Reply post(String key, String path, Object body) {
        return call("POST", key, path, body);
    }

    static String newKey() {
        return "ok-919800000" + NEXT.incrementAndGet();
    }

    static String phone(String key) {
        return key.substring(3);
    }

    String person(String mode) {
        String key = newKey();
        start(key, mode);
        return key;
    }

    void start(String key, String mode) {
        post(key, "/me/start", Map.of("mode", mode, "language", "en", "adult", true, "noticeAccepted", true)).expect(200);
    }

    static Instant at(int daysAfterMonday, int hour) {
        return MONDAY_9AM.atZone(INDIA).plusDays(daysAfterMonday).withHour(hour).toInstant();
    }

    static Map<String, Object> slot(Instant at, int capacity) {
        return Map.of("startsAt", at.toString(), "capacity", capacity);
    }

    static Map<String, Object> regular(Object... slots) {
        Map<String, Object> job = new HashMap<>();
        job.put("kind", "REGULAR");
        job.put("category", "Shop staff");
        job.put("title", "Shop salesperson");
        job.put("indoor", true);
        job.put("urgency", "URGENT");
        job.put("peopleNeeded", 2);
        job.put("payMin", 14000);
        job.put("payMax", 16000);
        job.put("payUnit", "MONTH");
        job.put("workFrom", "10:00");
        job.put("workTo", "19:00");
        job.put("details", List.of(Map.of("type", "DOCUMENT", "text", "Any photo ID", "must", true)));
        job.put("businessName", "Secret Saree Shop");
        job.put("secondPhone", "919811111111");
        job.put("address", "Hidden Lane 7, Beed");
        job.put("area", "Subhash Road");
        job.put("lat", 18.9912);
        job.put("lng", 75.7634);
        job.put("slots", slots.length == 0 ? List.of(slot(at(1, 11), 1), slot(at(1, 12), 1), slot(at(2, 13), 2)) : List.of(slots));
        return job;
    }

    static Map<String, Object> oneTime(Instant startsAt, int people) {
        Map<String, Object> job = regular();
        job.put("kind", "ONE_TIME");
        job.put("title", "Loading for one day");
        job.put("payUnit", "DAY");
        job.put("payMin", 700);
        job.put("payMax", 700);
        job.put("peopleNeeded", people);
        job.put("startsAt", startsAt.toString());
        job.remove("slots");
        return job;
    }

    static String slotId(Reply job, int index) {
        return job.body().path("slots").path(index).path("id").asText();
    }

    Reply book(String worker, Reply job, int slot) {
        return post(worker, "/jobs/" + job.str("id") + "/bookings", Map.of("slotId", slotId(job, slot)));
    }

    void device(String key) {
        post(key, "/devices", Map.of("appId", "com.quickverse.trial", "deviceId", "d-" + key, "token", "t-" + key)).expect(204);
    }

    List<String> pushesTo(String key) {
        return push.sent.stream().filter(p -> p.token.equals("t-" + key))
                .map(p -> {
                    try {
                        return json.readTree(p.data.get("data")).path("type").asText();
                    } catch (IOException e) {
                        throw new IllegalStateException(e);
                    }
                }).toList();
    }
}
