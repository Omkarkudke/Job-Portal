package org.quickverse.jobs;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

/** Ways someone could misuse Jobs, found in the security check. */
class LimitsTest extends TestSupport {

    private UUID idOf(String key) {
        return jdbc.sql("SELECT id FROM job_user WHERE phone = ?").param(phone(key)).query(UUID.class).single();
    }

    private Reply sendPhoto(String key, byte[] file) throws Exception {
        var response = mvc.perform(multipart(BASE + "/photos").file("file", file).header("SessionKey", key)).andReturn().getResponse();
        return new Reply(response.getStatus(), response.getContentAsString(), json.readTree(response.getContentAsString()));
    }

    private static byte[] png() throws Exception {
        var out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(20, 20, BufferedImage.TYPE_INT_RGB), "png", out);
        return out.toByteArray();
    }

    @Test
    void onePersonCantReportAJobThreeTimesByDeletingTheProfile() {
        String id = post(person("HIRING"), "/employer/jobs", regular()).expect(201).str("id");
        String bully = newKey();
        for (int i = 0; i < 4; i++) {
            start(bully, "SEEKING");
            post(bully, "/reports", Map.of("jobId", id, "reason", "NOT_REAL")).expect(204);
            call("DELETE", bully, "/me", null).expect(204);
        }
        assertThat(jdbc.sql("SELECT status FROM job").query(String.class).single()).isEqualTo("LIVE");
        assertThat(jdbc.sql("SELECT count(*) FROM report").query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void comingBackKeepsTheLimitsButNotTheOldShop() {
        String owner = person("HIRING");
        for (int i = 0; i < 5; i++) {
            post(owner, "/employer/jobs", regular()).expect(201);
        }
        UUID before = idOf(owner);
        call("DELETE", owner, "/me", null).expect(204);
        assertThat(jdbc.sql("SELECT string_agg(p::text, '') FROM deleted_profile p").query(String.class).single()).doesNotContain(phone(owner));
        start(owner, "HIRING");
        assertThat(idOf(owner)).isEqualTo(before);
        assertThat(get(owner, "/employer/jobs").body().path("content")).isEmpty();
        post(owner, "/employer/jobs", regular()).error(429, "2106");

        // After a week everything is forgotten
        call("DELETE", owner, "/me", null).expect(204);
        clock.now = clock.now.plus(Duration.ofDays(8));
        housekeeping.run();
        start(owner, "HIRING");
        assertThat(idOf(owner)).isNotEqualTo(before);
    }

    @Test
    void aBlockAfterDeletingStillCounts() {
        String owner = person("HIRING");
        UUID id = idOf(owner);
        call("DELETE", owner, "/me", null).expect(204);
        post("ok-919800000009", "/admin/users/" + id + "/block", Map.of("reason", "Fake job")).expect(204);
        clock.now = clock.now.plus(Duration.ofDays(8));
        housekeeping.run();
        get(owner, "/me").error(403, "2003");
    }

    @Test
    void comingBackDoesNotShowThePhoneToOldContacts() {
        String owner = person("HIRING");
        String worker = person("SEEKING");
        Reply job = post(owner, "/employer/jobs", regular()).expect(201);
        String id = book(worker, job, 0).expect(201).str("id");
        clock.now = at(2, 9);
        post(owner, "/employer/bookings/" + id + "/attendance", Map.of("came", true)).expect(200);
        String list = "/employer/jobs/" + job.str("id") + "/bookings";
        assertThat(get(owner, list).text()).contains(phone(worker));
        call("DELETE", worker, "/me", null).expect(204);
        get(worker, "/me").expect(200);
        assertThat(get(owner, list).text()).doesNotContain(phone(worker));
        start(worker, "SEEKING");
        assertThat(get(owner, list).text()).doesNotContain(phone(worker));
        Reply next = post(owner, "/employer/jobs", regular(slot(at(3, 11), 1))).expect(201);
        book(worker, next, 0).expect(201);
        assertThat(get(owner, "/employer/jobs/" + next.str("id") + "/bookings").text()).contains(phone(worker));
    }

    @Test
    void postingAgainDoesNotGetAroundAHold() {
        String owner = person("HIRING");
        String id = post(owner, "/employer/jobs", regular()).expect(201).str("id");
        String other = post(owner, "/employer/jobs", regular()).expect(201).str("id");
        post(owner, "/employer/jobs/" + other + "/hide", null).expect(200);
        for (int i = 0; i < 3; i++) {
            post(person("SEEKING"), "/reports", Map.of("jobId", id, "reason", "ASKED_FOR_MONEY")).expect(204);
        }
        post(owner, "/employer/jobs", regular()).error(409, "2113");
        call("PUT", owner, "/employer/jobs/" + other, regular()).error(409, "2113");
        post(owner, "/employer/jobs/" + other + "/show", null).error(409, "2113");
        post(owner, "/employer/jobs/" + id + "/close", Map.of("hired", List.of())).expect(200);
        post(owner, "/employer/jobs", regular()).error(409, "2113");
        post("ok-919800000009", "/admin/jobs/" + id + "/remove", Map.of("reason", "Checked")).expect(204);
        post(owner, "/employer/jobs", regular()).expect(201);
    }

    @Test
    void phoneNumbersCantBeCollectedByBookingAndCancelling() {
        String worker = person("SEEKING");
        Reply job = post(person("HIRING"), "/employer/jobs", regular()).expect(201);
        for (int i = 0; i < 10; i++) {
            post(worker, "/bookings/" + book(worker, job, 0).expect(201).str("id") + "/cancel", Map.of("reason", "OTHER")).expect(200);
        }
        book(worker, job, 0).error(429, "2211");
        clock.now = clock.now.plus(Duration.ofMinutes(1));
        outbox.dispatch();
        clock.now = at(1, 9);
        Reply later = post(person("HIRING"), "/employer/jobs", regular(slot(at(2, 11), 1))).expect(201);
        book(worker, later, 0).expect(201);
    }

    @Test
    void distanceDoesNotGiveTheExactPlaceAway() {
        String owner = person("HIRING");
        String worker = person("SEEKING");
        List<String> answers = new ArrayList<>();
        for (double lat : new double[]{18.9880, 18.9899, 18.9921}) { // three shops within 450 m
            Map<String, Object> job = regular();
            job.put("lat", lat);
            String id = post(owner, "/employer/jobs", job).expect(201).str("id");
            answers.add(get(worker, "/jobs/" + id + "?lat=18.95&lng=75.70").expect(200).str("distanceKm"));
        }
        assertThat(answers).allMatch(answers.getFirst()::equals);
        assertThat(get(worker, "/jobs?kind=REGULAR&lat=18.95&lng=75.70").body().path("content").findValuesAsText("distanceKm"))
                .containsOnly(answers.getFirst());
    }

    @Test
    void photosHaveALimitAndUnusedOnesAreDeleted() throws Exception {
        String owner = person("HIRING");
        assertThat(sendPhoto(person("SEEKING"), png()).status()).isEqualTo(403);
        assertThat(sendPhoto(owner, "<script>".getBytes()).status()).isEqualTo(422); // counts too
        String used = sendPhoto(owner, png()).expect(201).str("photoKey");
        String unused = sendPhoto(owner, png()).expect(201).str("photoKey");
        Map<String, Object> job = regular();
        job.put("photoKey", used);
        post(person("HIRING"), "/employer/jobs", job).error(422, "2110");
        post(owner, "/employer/jobs", job).expect(201);
        for (int i = 3; i < 30; i++) {
            sendPhoto(owner, png()).expect(201);
        }
        sendPhoto(owner, png()).error(429, "2115");

        clock.now = clock.now.plus(Duration.ofDays(3));
        photos.cleanUp();
        assertThat(Files.exists(Path.of("local-photos", used))).isTrue();
        assertThat(Files.exists(Path.of("local-photos", unused))).isFalse();
        call("DELETE", owner, "/me", null).expect(204);
        photos.cleanUp();
        assertThat(Files.exists(Path.of("local-photos", used))).isFalse();
    }

    @Test
    void manyPushesGoOutInOneRunAndPhonesAreLimited() {
        String owner = person("HIRING");
        for (int i = 0; i < 9; i++) {
            clock.now = clock.now.plusSeconds(1);
            post(owner, "/devices", Map.of("appId", "a", "deviceId", "d" + i, "token", "t" + i)).expect(204);
        }
        jdbc.sql("INSERT INTO notification_outbox (id, user_id, type, send_after, expires_at) "
                        + "SELECT gen_random_uuid(), id, 'JOB_STILL_OPEN', created_at, created_at + interval '1 day' FROM job_user, generate_series(1, 130)")
                .update();
        assertThat(outbox.dispatch()).isEqualTo(130);
        assertThat(push.sent).hasSize(130 * 5).noneMatch(p -> p.token().equals("t0"));
    }

    @Test
    void knowingADeviceIdDoesNotStopSomeoneElsesPushes() {
        String owner = person("HIRING");
        device(owner);
        String other = person("SEEKING");
        post(other, "/devices", Map.of("appId", "com.quickverse.trial", "deviceId", "d-" + owner, "token", "junk")).expect(204);
        assertThat(jdbc.sql("SELECT count(*) FROM push_target WHERE user_id = ?").param(idOf(owner)).query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void hugeRequestsAreRefused() throws Exception {
        String body = "{\"slots\":[" + "null,".repeat(200_000) + "null]}";
        int status = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .post(BASE + "/employer/jobs/" + UUID.randomUUID() + "/slots").header("SessionKey", person("HIRING"))
                .contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getStatus();
        assertThat(status).isEqualTo(400);
    }

    @Test
    void aRemovedJobShowsNoPhonesToItsOwner() {
        String owner = person("HIRING");
        String worker = person("SEEKING");
        Reply job = post(owner, "/employer/jobs", regular()).expect(201);
        book(worker, job, 0).expect(201);
        String list = "/employer/jobs/" + job.str("id") + "/bookings";
        clock.now = at(1, 13);
        assertThat(get(owner, list).text()).contains(phone(worker));
        get(owner, list).expect(200);
        assertThat(jdbc.sql("SELECT count(*) FROM contact_reveal WHERE viewer_id = ?").param(idOf(owner)).query(Integer.class).single()).isEqualTo(1);
        post("ok-919800000009", "/admin/jobs/" + job.str("id") + "/remove", Map.of("reason", "Fake")).expect(204);
        assertThat(get(owner, list).text()).doesNotContain(phone(worker));
    }

    @Test
    void sameLoginAtTheSameMomentAsksTheLiveServerOnce() throws Exception {
        String key = newKey();
        try (var pool = Executors.newFixedThreadPool(20)) {
            List<Callable<Integer>> calls = java.util.Collections.nCopies(20, () -> get(key, "/me").status());
            for (var answer : pool.invokeAll(calls)) {
                assertThat(answer.get()).isEqualTo(200);
            }
        }
        assertThat(LIVE_CALLS).hasValue(1);
    }

    @Test
    void twoPeopleWithBookingsAtEachOtherCanLeaveTogether() throws Exception {
        for (int round = 0; round < 8; round++) {
            String a = person("HIRING");
            String b = person("HIRING");
            Reply jobA = post(a, "/employer/jobs", regular()).expect(201);
            Reply jobB = post(b, "/employer/jobs", regular()).expect(201);
            start(a, "SEEKING");
            start(b, "SEEKING");
            book(a, jobB, 0).expect(201);
            book(b, jobA, 1).expect(201);
            try (var pool = Executors.newFixedThreadPool(2)) {
                for (var answer : pool.invokeAll(List.<Callable<Integer>>of(
                        () -> call("DELETE", a, "/me", null).status(), () -> call("DELETE", b, "/me", null).status()))) {
                    assertThat(answer.get()).isEqualTo(204);
                }
            }
        }
    }
}
