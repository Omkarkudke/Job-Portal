package org.quickverse.jobs;

import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

class JobTest extends TestSupport {

    @Test
    void jobIsLiveAtOnceAndPrivateFieldsAreNeverSent() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        String id = post(employer, "/employer/jobs", regular()).expect(201).str("id");

        Reply list = get(worker, "/jobs?kind=REGULAR&lat=18.99&lng=75.76").expect(200);
        assertThat(list.body().path("content")).hasSize(1);
        assertThat(list.body().path("content").path(0).path("distanceKm").asDouble()).isBetween(0.1, 1.0);
        Reply page = get(worker, "/jobs/" + id).expect(200);
        assertThat(page.body().path("workFrom").asText()).isEqualTo("10:00:00");
        for (String text : List.of(list.text(), page.text())) {
            assertThat(text).doesNotContain("Secret", "Hidden Lane", phone(employer), "919811111111", "75.7634", "18.9912", "employer");
        }
        assertThat(get(worker, "/jobs/counts").expect(200).text()).isEqualTo("{\"regular\":1,\"oneTime\":0,\"skilled\":0}");
    }

    @Test
    void nearestFirstWithFilterAndPages() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        for (double lat : new double[]{19.05, 19.00, 19.10}) {
            Map<String, Object> job = regular();
            job.put("lat", lat);
            job.put("title", "Job " + lat);
            job.put("indoor", lat != 19.00);
            post(employer, "/employer/jobs", job).expect(201);
        }
        Reply all = get(worker, "/jobs?kind=REGULAR&lat=18.98&lng=75.76&size=2").expect(200);
        assertThat(all.body().path("content").findValuesAsText("title")).containsExactly("Job 19.0", "Job 19.05");
        assertThat(all.body().path("totalElements").asInt()).isEqualTo(3);
        Reply indoor = get(worker, "/jobs?kind=REGULAR&indoor=true").expect(200);
        assertThat(indoor.body().path("content")).hasSize(2);
        get(worker, "/jobs?kind=WRONG").error(400, "2400");
    }

    @Test
    void badPostsAreRefused() {
        String employer = person("HIRING");
        refuse(employer, "lat", 19.88, 422, "2102"); // Chhatrapati Sambhajinagar
        refuse(employer, "note", "Call 98765 43210", 422, "2103");
        refuse(employer, "note", "फोन करा ९८७६५४३२१०", 422, "2103");
        refuse(employer, "address", "Lane 7, 1234 5678 9012", 422, "2103");
        refuse(employer, "title", "Helper, women only", 422, "2104");
        refuse(employer, "note", "फक्त महिला", 422, "2104");
        refuse(employer, "payMax", 10, 400, "2400");
        refuse(employer, "title", " ", 400, "2400");
        refuse(employer, "photoKey", UUID.randomUUID() + "/x.jpg", 422, "2110");
        refuse(employer, "slots", List.of(slot(at(1, 20), 1)), 422, "2105");
        refuse(employer, "slots", List.of(slot(at(0, 11), 1)), 422, "2105");
        refuse(employer, "slots", List.of(slot(at(1, 11), 1), slot(at(1, 11), 1)), 422, "2105");
        refuse(employer, "slots", List.of(), 422, "2105");
        post(employer, "/employer/jobs", oneTime(at(0, 10), 2)).error(422, "2105");
        assertThat(jdbc.sql("SELECT count(*) FROM job").query(Long.class).single()).isZero();
    }

    private void refuse(String employer, String field, Object value, int status, String code) {
        Map<String, Object> job = regular();
        job.put(field, value);
        post(employer, "/employer/jobs", job).error(status, code);
    }

    @Test
    void doubleTapPostsOneJobAndThereIsADailyLimit() {
        String employer = person("HIRING");
        Map<String, Object> job = regular();
        job.put("clientRef", "form-1");
        String first = post(employer, "/employer/jobs", job).expect(201).str("id");
        assertThat(post(employer, "/employer/jobs", job).expect(201).str("id")).isEqualTo(first);
        for (int i = 0; i < 4; i++) {
            post(employer, "/employer/jobs", regular()).expect(201);
        }
        post(employer, "/employer/jobs", regular()).error(429, "2106");
    }

    @Test
    void payAndPlaceCantChangeOnceSomeoneBooked() {
        String employer = person("HIRING");
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        String path = "/employer/jobs/" + job.str("id");
        Map<String, Object> lessPay = regular();
        lessPay.put("payMin", 9000);
        call("PUT", employer, path, lessPay).expect(200);
        call("PUT", employer, path, regular()).expect(200);

        book(person("SEEKING"), job, 0).expect(201);
        call("PUT", employer, path, lessPay).error(409, "2107");
        Map<String, Object> newNote = regular();
        newNote.put("note", "Lunch is free");
        assertThat(call("PUT", employer, path, newNote).expect(200).str("note")).isEqualTo("Lunch is free");
        call("PUT", person("HIRING"), path, newNote).error(404, "2101");
    }

    @Test
    void urgentLabelEndsAfter24Hours() {
        String employer = person("HIRING");
        String id = post(employer, "/employer/jobs", regular()).expect(201).str("id");
        assertThat(get(employer, "/employer/jobs/" + id).str("urgency")).isEqualTo("URGENT");
        clock.now = clock.now.plus(Duration.ofHours(24));
        assertThat(get(employer, "/employer/jobs/" + id).str("urgency")).isEqualTo("THIS_WEEK");
    }

    @Test
    void stillOpenQuestionHidesTheJobWithoutAnAnswer() {
        String employer = person("HIRING");
        device(employer);
        String id = post(employer, "/employer/jobs", regular(slot(at(10, 11), 1))).expect(201).str("id");
        String path = "/employer/jobs/" + id;
        housekeeping.run();
        clock.now = clock.now.plus(Duration.ofDays(3));
        housekeeping.run();
        housekeeping.run();
        outbox.dispatch();
        assertThat(pushesTo(employer)).containsExactly("JOB_STILL_OPEN");
        assertThat(get(employer, path).body().path("askStillOpen").asBoolean()).isTrue();
        assertThat(post(employer, path + "/still-open", null).expect(200).body().path("askStillOpen").asBoolean()).isFalse();

        clock.now = clock.now.plus(Duration.ofDays(3));
        housekeeping.run();
        clock.now = clock.now.plus(Duration.ofHours(25));
        housekeeping.run();
        assertThat(get(employer, path).str("status")).isEqualTo("HIDDEN");
        assertThat(post(employer, path + "/show", null).expect(200).str("status")).isEqualTo("LIVE");
    }

    @Test
    void jobIsHiddenWhenAllTimesAreOver() {
        String employer = person("HIRING");
        device(employer);
        String path = "/employer/jobs/" + post(employer, "/employer/jobs", regular(slot(at(1, 11), 1))).expect(201).str("id");
        clock.now = at(1, 12);
        housekeeping.run();
        outbox.dispatch();
        assertThat(pushesTo(employer)).containsExactly("JOB_NEEDS_TIMES");
        post(employer, path + "/show", null).error(409, "2109");
        post(employer, path + "/slots", Map.of("slots", List.of(slot(at(3, 11), 2)))).expect(200);
        post(employer, path + "/show", null).expect(200);
    }

    @Test
    void wageWarningNeedsAValidRate() {
        String employer = person("HIRING");
        Map<String, Object> job = oneTime(at(2, 9), 1);
        job.put("payMin", 400);
        String path = "/employer/jobs/" + post(employer, "/employer/jobs", job).expect(201).str("id");
        assertThat(get(employer, path).body().path("wageWarning").isNull()).isTrue();
        jdbc.sql("INSERT INTO minimum_wage_rate (daily, monthly, valid_from, valid_to, source) VALUES (500, 13000, ?, ?, 'test')")
                .params(LocalDate.of(2027, 1, 1), LocalDate.of(2027, 1, 4)).update();
        assertThat(get(employer, path).str("wageWarning")).contains("₹500 a day");
        clock.now = at(1, 0);
        assertThat(get(employer, path).body().path("wageWarning").isNull()).isTrue();
    }

    @Test
    void threeReportsHoldAJobAndAdminDecides() {
        String employer = person("HIRING");
        String id = post(employer, "/employer/jobs", regular()).expect(201).str("id");
        Map<String, Object> report = Map.of("jobId", id, "reason", "ASKED_FOR_MONEY");
        String first = person("SEEKING");
        post(first, "/reports", report).expect(204);
        post(first, "/reports", report).expect(204);
        assertThat(get(first, "/jobs?kind=REGULAR").body().path("content")).isEmpty();
        String other = person("SEEKING");
        assertThat(get(other, "/jobs?kind=REGULAR").body().path("content")).hasSize(1);
        post(person("SEEKING"), "/reports", report).expect(204);
        post(person("SEEKING"), "/reports", report).expect(204);
        get(other, "/jobs/" + id).error(404, "2101");
        post(employer, "/employer/jobs/" + id + "/show", null).error(409, "2108");

        String admin = "ok-919800000009";
        assertThat(get(admin, "/admin/reports").expect(200).body().path("totalElements").asInt()).isEqualTo(3);
        post(admin, "/admin/jobs/" + id + "/restore", Map.of("reason", "Checked by phone")).expect(204);
        post(employer, "/employer/jobs/" + id + "/show", null).expect(200);
        get(other, "/jobs/" + id).expect(200);
    }

    @Test
    void blockedEmployerLosesAccessAndWorkersAreTold() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        device(worker);
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        String booking = book(worker, job, 0).expect(201).str("id");
        UUID user = jdbc.sql("SELECT id FROM job_user WHERE phone = ?").param(phone(employer)).query(UUID.class).single();
        post("ok-919800000009", "/admin/users/" + user + "/block", Map.of("reason", "Fake job")).expect(204);
        get(employer, "/me").error(403, "2003");
        post(employer, "/employer/jobs", regular()).error(403, "2003");
        outbox.dispatch();
        assertThat(pushesTo(worker)).containsExactly("JOB_CLOSED");
        assertThat(get(worker, "/bookings/" + booking).expect(200).body().path("contact").isNull()).isTrue();
    }

    @Test
    void photoIsDrawnAgainAndOtherFilesAreRefused() throws Exception {
        String employer = person("HIRING");
        var out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2600, 1300, BufferedImage.TYPE_INT_RGB), "png", out);
        String text = mvc.perform(multipart(BASE + "/photos").file("file", out.toByteArray()).header("SessionKey", employer))
                .andReturn().getResponse().getContentAsString();
        var photo = json.readTree(text);
        byte[] saved = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .get(photo.path("photoUrl").asText())).andReturn().getResponse().getContentAsByteArray();
        assertThat(ImageIO.read(new java.io.ByteArrayInputStream(saved)).getWidth()).isEqualTo(1280);
        Map<String, Object> job = regular();
        job.put("photoKey", photo.path("photoKey").asText());
        post(employer, "/employer/jobs", job).expect(201);

        int status = mvc.perform(multipart(BASE + "/photos").file("file", "<script>".getBytes()).header("SessionKey", employer))
                .andReturn().getResponse().getStatus();
        assertThat(status).isEqualTo(422);
    }
}
