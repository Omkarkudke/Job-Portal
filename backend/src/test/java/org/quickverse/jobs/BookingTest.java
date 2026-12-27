package org.quickverse.jobs;

import org.junit.jupiter.api.Test;
import org.quickverse.jobs.service.PushSender;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

import static org.assertj.core.api.Assertions.assertThat;

class BookingTest extends TestSupport {

    @Test
    void contactOpensOnlyAfterBookingAndClosesAfterCancel() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        Reply booking = book(worker, job, 0).expect(201);
        assertThat(booking.str("reference")).startsWith("QV-");
        assertThat(booking.body().path("contact").path("phone").asText()).isEqualTo(phone(employer));
        assertThat(booking.body().path("contact").path("address").asText()).contains("Hidden Lane");
        String people = "/employer/jobs/" + job.str("id") + "/bookings";
        assertThat(get(employer, people).expect(200).text()).contains(phone(worker));
        assertThat(jdbc.sql("SELECT count(*) FROM contact_reveal").query(Long.class).single()).isEqualTo(2);

        String id = booking.str("id");
        get(person("SEEKING"), "/bookings/" + id).error(404, "2201");
        get(employer, "/bookings/" + id).error(404, "2201");
        get(person("HIRING"), people).error(404, "2101");

        Reply cancelled = post(worker, "/bookings/" + id + "/cancel", Map.of("reason", "TOO_FAR")).expect(200);
        assertThat(cancelled.body().path("contact").isNull()).isTrue();
        assertThat(cancelled.body().path("lateCancel").asBoolean()).isFalse();
        assertThat(get(employer, people).text()).doesNotContain(phone(worker));
        book(worker, job, 0).expect(201); // the seat is free again
    }

    @Test
    void twentyPeopleOneSeat() throws Exception {
        String employer = person("HIRING");
        Reply job = post(employer, "/employer/jobs", regular(slot(at(1, 11), 1))).expect(201);
        List<String> workers = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            workers.add(person("SEEKING"));
        }
        assertThat(together(workers.stream().<Callable<Integer>>map(w -> () -> book(w, job, 0).status()).toList()))
                .containsOnlyOnce(201).filteredOn(s -> s != 201).hasSize(19).containsOnly(409);
        assertThat(jdbc.sql("SELECT booked_count FROM interview_slot").query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void doubleTapMakesOneBooking() throws Exception {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        assertThat(together(List.of(() -> book(worker, job, 2).status(), () -> book(worker, job, 2).status())))
                .containsExactlyInAnyOrder(201, 409);
    }

    @Test
    void sameWorkerCantPassTheLimitWithParallelTaps() throws Exception {
        String worker = person("SEEKING");
        List<Callable<Integer>> taps = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Reply job = post(person("HIRING"), "/employer/jobs", regular(slot(at(1, 11 + i), 1))).expect(201);
            taps.add(() -> book(worker, job, 0).status());
        }
        assertThat(together(taps)).containsExactlyInAnyOrder(201, 201, 409, 409);
    }

    @Test
    void closingWhilePeopleBookLeavesNoOneBehind() throws Exception {
        String employer = person("HIRING");
        Reply job = post(employer, "/employer/jobs", regular(slot(at(1, 11), 10))).expect(201);
        List<Callable<Integer>> all = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            String worker = person("SEEKING");
            all.add(() -> book(worker, job, 0).status());
        }
        all.add(3, () -> post(employer, "/employer/jobs/" + job.str("id") + "/close", Map.of()).status());
        assertThat(together(all)).contains(200).isSubsetOf(200, 201, 404);
        assertThat(jdbc.sql("SELECT count(*) FROM booking WHERE status = 'BOOKED'").query(Long.class).single()).isZero();
    }

    private static List<Integer> together(List<Callable<Integer>> calls) throws Exception {
        try (var pool = Executors.newFixedThreadPool(calls.size())) {
            List<Integer> result = new ArrayList<>();
            for (var f : pool.invokeAll(calls)) {
                result.add(f.get());
            }
            return result;
        }
    }

    /** Bookings no longer wait for each other, so closing must still wait for them and leave nobody behind. */
    @Test
    void bookingWhileTheOwnerClosesLeavesNobodyBehind() throws Exception {
        for (int round = 0; round < 5; round++) {
            String employer = person("HIRING");
            Reply job = post(employer, "/employer/jobs", regular()).expect(201);
            List<Callable<Integer>> calls = new ArrayList<>();
            for (int i = 0; i < 12; i++) {
                String worker = person("SEEKING");
                int time = i % 2;
                calls.add(() -> book(worker, job, time).status());
            }
            calls.add(6, () -> post(employer, "/employer/jobs/" + job.str("id") + "/close", Map.of("hired", List.of())).status());
            assertThat(together(calls)).isSubsetOf(200, 201, 404, 409);
            assertThat(jdbc.sql("SELECT count(*) FROM booking WHERE status = 'BOOKED' AND job_id = ?")
                    .param(UUID.fromString(job.str("id"))).query(Integer.class).single()).isZero();
        }
        assertThat(jdbc.sql("SELECT count(*) FROM interview_slot WHERE booked_count <> 0").query(Integer.class).single()).isZero();
    }

    @Test
    void bookingRules() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        Reply a = post(employer, "/employer/jobs", regular()).expect(201);
        Reply b = post(employer, "/employer/jobs", regular(slot(at(1, 11), 1), slot(at(1, 14), 1), slot(at(5, 11), 1))).expect(201);
        Reply c = post(employer, "/employer/jobs", regular()).expect(201);
        book(worker, a, 0).expect(201);
        book(worker, a, 1).error(409, "2203");
        book(worker, b, 0).error(409, "2205"); // same time
        book(worker, b, 2).error(409, "2206"); // opens 3 days ahead
        post(worker, "/jobs/" + b.str("id") + "/bookings", Map.of("slotId", slotId(c, 0))).error(409, "2206"); // another job's time
        book(worker, b, 1).expect(201);
        book(worker, c, 2).error(409, "2204"); // third booking
        call("PUT", employer, "/me", Map.of("mode", "SEEKING")).expect(200);
        book(employer, c, 2).error(409, "2208");
        book(person("HIRING"), c, 2).error(403, "2008");
        clock.now = at(1, 10);
        book(person("SEEKING"), c, 1).error(409, "2206"); // less than 3 hours before
    }

    @Test
    void changingTimeKeepsTheOldOneIfTheNewOneIsFull() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        device(employer);
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        book(person("SEEKING"), job, 1).expect(201);
        String id = book(worker, job, 0).expect(201).str("id");
        String path = "/bookings/" + id + "/slot";
        call("PUT", worker, path, Map.of("slotId", slotId(job, 1))).error(409, "2202");
        assertThat(get(worker, "/bookings/" + id).str("startsAt")).isEqualTo(at(1, 11).toString());
        call("PUT", worker, path, Map.of("slotId", slotId(job, 2))).expect(200);
        assertThat(get(worker, "/bookings/" + id).str("startsAt")).isEqualTo(at(2, 13).toString());
        assertThat(jdbc.sql("SELECT booked_count FROM interview_slot ORDER BY starts_at").query(Integer.class).list())
                .containsExactly(0, 1, 1);
        outbox.dispatch();
        assertThat(pushesTo(employer)).containsExactlyInAnyOrder("JOB_BOOKED", "JOB_BOOKED", "JOB_BOOKING_CHANGED");
    }

    @Test
    void reminderComesTwoHoursBeforeAndNotAfterCancel() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        String quitter = person("SEEKING");
        device(worker);
        device(quitter);
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        book(worker, job, 0).expect(201);
        String id = book(quitter, job, 1).expect(201).str("id");
        post(quitter, "/bookings/" + id + "/cancel", Map.of("reason", "NOT_WELL")).expect(200);
        clock.now = at(1, 9).minusSeconds(60);
        outbox.dispatch();
        assertThat(push.sent).isEmpty();
        clock.now = at(1, 10);
        outbox.dispatch();
        outbox.dispatch();
        assertThat(pushesTo(worker)).containsExactly("JOB_REMINDER");
        assertThat(pushesTo(quitter)).isEmpty();
        assertThat(push.sent.getFirst().data().keySet()).containsExactly("data");
    }

    @Test
    void pushesSurviveAFailureAndAStop() {
        String employer = person("HIRING");
        device(employer);
        Reply job = post(employer, "/employer/jobs", regular()).expect(201);
        book(person("SEEKING"), job, 0).expect(201);
        push.next = PushSender.Result.TRY_AGAIN;
        outbox.dispatch();
        push.next = PushSender.Result.SENT;
        // As if the server stopped after claiming the row and before sending it
        jdbc.sql("UPDATE notification_outbox SET status = 'SENDING' WHERE type = 'JOB_BOOKED'").update();
        outbox.dispatch();
        assertThat(push.sent).isEmpty();
        clock.now = clock.now.plus(Duration.ofMinutes(6));
        outbox.dispatch();
        outbox.dispatch();
        assertThat(pushesTo(employer)).containsExactly("JOB_BOOKED");

        book(person("SEEKING"), job, 1).expect(201);
        push.next = PushSender.Result.TOKEN_GONE;
        outbox.dispatch();
        assertThat(jdbc.sql("SELECT count(*) FROM push_target").query(Long.class).single()).isZero();
    }

    @Test
    void twoMissesPauseBookingUnlessTheWorkerObjects() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        List<String> ids = new ArrayList<>();
        for (int hour : new int[]{11, 14}) {
            ids.add(book(worker, post(employer, "/employer/jobs", regular(slot(at(1, hour), 1))).expect(201), 0).expect(201).str("id"));
        }
        Reply next = post(employer, "/employer/jobs", regular(slot(at(3, 11), 5))).expect(201);
        String attendance = "/employer/bookings/" + ids.get(0) + "/attendance";
        post(employer, attendance, Map.of("came", false)).error(409, "2210");
        clock.now = at(1, 15);
        post(worker, attendance, Map.of("came", true)).error(404, "2201");
        for (String id : ids) {
            post(employer, "/employer/bookings/" + id + "/attendance", Map.of("came", false)).expect(200);
        }
        book(worker, next, 0).error(403, "2207");
        assertThat(get(worker, "/me").str("bookingPausedUntil")).isEqualTo(at(8, 14).toString());
        post(worker, "/bookings/" + ids.get(1) + "/dispute", null).expect(200);
        // Marking it again can't wipe the objection
        for (boolean came : new boolean[]{true, false}) {
            post(employer, "/employer/bookings/" + ids.get(1) + "/attendance", Map.of("came", came)).expect(200);
        }
        book(worker, next, 0).expect(201);
    }

    @Test
    void oneDayWorkFillsUpAndClosesWhenItStarts() {
        String employer = person("HIRING");
        String worker = person("SEEKING");
        Reply job = post(employer, "/employer/jobs", oneTime(at(1, 8), 2)).expect(201);
        String id = book(worker, job, 0).expect(201).str("id");
        book(person("SEEKING"), job, 0).expect(201);
        book(person("SEEKING"), job, 0).error(409, "2202");
        Map<String, Object> fewer = oneTime(at(1, 8), 1);
        call("PUT", employer, "/employer/jobs/" + job.str("id"), fewer).error(409, "2107");
        clock.now = at(1, 8);
        housekeeping.run();
        assertThat(get(employer, "/employer/jobs/" + job.str("id")).str("status")).isEqualTo("CLOSED");
        assertThat(get(worker, "/bookings/" + id).str("status")).isEqualTo("BOOKED");
        post(employer, "/employer/bookings/" + id + "/attendance", Map.of("came", true)).expect(200);
        assertThat(post(worker, "/bookings/" + id + "/outcome", Map.of("gotJob", true)).expect(200).str("status")).isEqualTo("HIRED");
    }

    @Test
    void closingTellsEveryoneExceptTheHiredPerson() {
        String employer = person("HIRING");
        Reply job = post(employer, "/employer/jobs", regular(slot(at(1, 11), 3))).expect(201);
        List<String> workers = List.of(person("SEEKING"), person("SEEKING"), person("SEEKING"));
        List<String> ids = new ArrayList<>();
        for (String w : workers) {
            device(w);
            ids.add(book(w, job, 0).expect(201).str("id"));
        }
        assertThat(post(employer, "/employer/jobs/" + job.str("id") + "/close", Map.of("hired", List.of(ids.get(0))))
                .expect(200).str("status")).isEqualTo("CLOSED");
        outbox.dispatch();
        clock.now = at(1, 10); // reminder time
        outbox.dispatch();
        assertThat(pushesTo(workers.get(0))).isEmpty();
        assertThat(pushesTo(workers.get(1))).containsExactly("JOB_CLOSED");
        assertThat(pushesTo(workers.get(2))).containsExactly("JOB_CLOSED");
    }
}
