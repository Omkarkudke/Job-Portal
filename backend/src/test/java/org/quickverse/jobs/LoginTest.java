package org.quickverse.jobs;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.system.CapturedOutput;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class LoginTest extends TestSupport {

    @Test
    void noKeyIsRefusedWithoutCallingLive() {
        get(null, "/me").error(401, "1042");
        get("  ", "/me").error(401, "1042");
        assertThat(LIVE_CALLS).hasValue(0);
    }

    @Test
    void onlyARealBadLoginLogsPeopleOut() {
        get("tampered", "/me").error(401, "1042");
        get("rider", "/me").error(401, "1047");
        get("unregistered", "/me").error(403, "2002");
        get("no-phone", "/me").error(503, "2001");
        get("other-401", "/me").error(503, "2001");
        liveDown = true;
        get(newKey(), "/me").error(503, "2001");
    }

    @Test
    void redirectsAreNotFollowed() {
        get("redirect", "/me").error(503, "2001");
        assertThat(LIVE_REQUESTS).containsExactly("GET /quickVerse/v1/customer");
    }

    @Test
    void liveGetsOneReadOnlyCallAndTheAnswerIsRememberedForAShortTime() {
        String key = newKey();
        for (int i = 0; i < 5; i++) {
            get(key, "/me").expect(200);
        }
        assertThat(LIVE_REQUESTS).containsExactly("GET /quickVerse/v1/customer");
        assertThat(LIVE_ORIGINS).containsExactly("CUSTOMER");

        clock.now = clock.now.plus(Duration.ofMinutes(2));
        get(key, "/me").expect(200);
        assertThat(LIVE_CALLS).hasValue(1);
        get(key, "/bookings").expect(200); // shows phone numbers, so it needs a fresher check
        assertThat(LIVE_CALLS).hasValue(2);
        clock.now = clock.now.plus(Duration.ofMinutes(2));
        get(key, "/me/export").expect(200);
        assertThat(LIVE_CALLS).hasValue(3);
    }

    @Test
    void phoneComesOnlyFromLive() throws Exception {
        String key = newKey();
        String text = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(BASE + "/me")
                .header("SessionKey", key).header("phone", "919999999999")).andReturn().getResponse().getContentAsString();
        assertThat(text).contains(phone(key)).doesNotContain("919999999999");
    }

    @Test
    void profileIsMadeFromTheLoginAndCanSwitchSides() {
        String key = newKey();
        assertThat(get(key, "/me").expect(200).body().path("started").asBoolean()).isFalse();
        post(key, "/employer/jobs", regular()).error(403, "2004");
        post(key, "/me/start", Map.of("mode", "HIRING", "language", "mr", "adult", false, "noticeAccepted", true)).error(400, "2400");

        start(key, "HIRING");
        post(key, "/employer/jobs", regular()).expect(201);
        call("PUT", key, "/me", Map.of("mode", "SEEKING")).expect(200);
        post(key, "/employer/jobs", regular()).error(403, "2008");
        call("PUT", key, "/me", Map.of("mode", "HIRING")).expect(200);
        post(key, "/employer/jobs", regular()).expect(201);
    }

    @Test
    void adminAndInternalPagesAreClosedToOthers() {
        String key = person("SEEKING");
        get(key, "/admin/reports").error(403, "2006");
        post(key, "/admin/users/" + UUID.randomUUID() + "/block", Map.of("reason", "x")).error(403, "2006");
        for (String trick : java.util.List.of("/%61dmin/reports", ";x/admin/reports", "/admin;x/reports", "/%61dmin/jobs")) {
            assertThat(get(key, trick).status()).as(trick).isEqualTo(403);
        }
        post(key, "/%61dmin/users/" + UUID.randomUUID() + "/block", Map.of("reason", "x")).error(403, "2006");
        get("ok-919800000009", "/admin/reports").expect(200);
        post(key, "/internal/dispatch", null).error(403, "2006");
        post(null, "/internal/housekeeping", null).error(403, "2006");
    }

    @Test
    void keysAndPhonesAreNotLogged(CapturedOutput output) {
        String key = newKey();
        start(key, "SEEKING");
        get("secret-bad-key", "/me").error(401, "1042");
        liveDown = true;
        get("ok-919800000099", "/me").error(503, "2001");
        assertThat(output.getAll()).doesNotContain(phone(key)).doesNotContain("secret-bad-key").doesNotContain("919800000099");
    }

    @Test
    void deleteRemovesTheJobsProfileOnly() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        device(worker);
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        book(worker, job, 0).expect(201);
        String export = get(employer, "/me/export").expect(200).text();
        assertThat(export).contains("Secret Saree Shop");

        call("DELETE", employer, "/me", null).expect(204);
        outbox.dispatch();
        assertThat(pushesTo(worker)).containsExactly("JOB_CLOSED");
        assertThat(jdbc.sql("SELECT count(*) FROM job_user WHERE phone = ?").param(phone(employer)).query(Long.class).single()).isZero();
        assertThat(get(worker, "/bookings").expect(200).text()).doesNotContain(phone(employer)).doesNotContain("Secret");
        assertThat(get(employer, "/me").expect(200).body().path("started").asBoolean()).isFalse();
        assertThat(LIVE_REQUESTS).containsOnly("GET /quickVerse/v1/customer");
    }
}
