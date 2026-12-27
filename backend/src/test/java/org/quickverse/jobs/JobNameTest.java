package org.quickverse.jobs;

import org.junit.jupiter.api.Test;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class JobNameTest extends TestSupport {

    private List<String> search(String key, String text) {
        List<String> names = new ArrayList<>();
        get(key, "/job-names?q=" + URLEncoder.encode(text, StandardCharsets.UTF_8)).expect(200).body()
                .forEach(n -> names.add(n.asText()));
        return names;
    }

    @Test
    void findsJobsByNameAndByLocalWords() {
        String owner = person("HIRING");
        assertThat(search(owner, "dri").getFirst()).isEqualTo("Driver");
        assertThat(search(owner, "gadi")).contains("Driver", "Bike mechanic", "Car mechanic");
        assertThat(search(owner, "गाडी")).contains("Driver");
        assertThat(search(owner, "स्वयंपाकी").getFirst()).isEqualTo("Cook");
        assertThat(search(owner, "बढ़ई")).isEqualTo(search(owner, "बढई")).contains("Carpenter");
        assertThat(search(owner, "photo").getFirst()).isEqualTo("Photographer");
        assertThat(search(owner, "electrisian").getFirst()).isEqualTo("Electrician");
        assertThat(search(owner, "  WATCHMAN ").getFirst()).isEqualTo("Security guard");
        assertThat(search(owner, "Xylophone tuner")).isEmpty();
        assertThat(search(owner, " ")).isEmpty();
        assertThat(search(owner, "a").size()).isLessThanOrEqualTo(8);
        get(null, "/job-names?q=dri").expect(401);
    }

    @Test
    void aNewNameGoesLiveAtOnceAndIsSuggestedAfterTwoOwnersUseIt() {
        String first = person("HIRING");
        String second = person("HIRING");
        Map<String, Object> job = regular();
        job.put("title", "Xylophone tuner");
        post(first, "/employer/jobs", job).expect(201);
        assertThat(search(first, "xylo")).isEmpty();
        post(second, "/employer/jobs", job).expect(201);
        clock.now = clock.now.plusSeconds(301); // the list of typed names is read again every 5 minutes
        assertThat(search(first, "xylo")).containsExactly("Xylophone tuner");

        post(first, "/employer/jobs", regular()).expect(201);
        var typed = get("ok-919800000009", "/admin/job-names").expect(200).body();
        assertThat(typed.findValuesAsText("name")).containsExactly("Xylophone tuner");
        assertThat(typed.path(0).path("owners").asInt()).isEqualTo(2);
        get(first, "/admin/job-names").error(403, "2006");
    }

    /** Tapping a suggestion must never end in "type a real job name". */
    @Test
    void everySuggestedNameCanBePosted() throws Exception {
        for (String file : List.of("job-names.tsv", "job-names-government.txt")) {
            try (var in = new org.springframework.core.io.ClassPathResource(file).getInputStream()) {
                List<String> names = new String(in.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8).lines()
                        .filter(l -> !l.isBlank() && !l.startsWith("#")).map(l -> l.split("\t")[0].strip()).toList();
                assertThat(names).hasSizeGreaterThan(100).doesNotHaveDuplicates();
                for (String name : names) {
                    assertThat(name).hasSizeLessThanOrEqualTo(60);
                    assertThatCode(() -> org.quickverse.jobs.util.TextRules.checkJobName(name)).as(name)
                            .doesNotThrowAnyException();
                }
            }
        }
    }

    @Test
    void badNamesAreRefused() {
        String owner = person("HIRING");
        Map<String, String> wrong = Map.of("Call girl", "2111", "गांजा विक्री", "2111", "12345", "2112", "visit www.x.in", "2112");
        wrong.forEach((name, code) -> {
            Map<String, Object> job = regular();
            job.put("title", name);
            post(owner, "/employer/jobs", job).error(422, code);
        });
        for (String name : List.of("M.Com accountant", "Drug store staff", "सुपारी कामगार")) {
            Map<String, Object> job = regular();
            job.put("title", name);
            post(owner, "/employer/jobs", job).expect(201);
        }
    }

    @Test
    void weeklyPayAndTwoWeeksOfTimes() {
        String owner = person("HIRING");
        Map<String, Object> job = regular();
        List<Object> slots = new ArrayList<>();
        for (int day = 1; day <= 14; day++) {
            for (int hour = 10; hour <= 17; hour++) {
                slots.add(slot(at(day, hour), 2));
            }
        }
        job.put("slots", slots);
        job.put("payUnit", "WEEK");
        job.put("payday", "Every Sat");
        Reply posted = post(owner, "/employer/jobs", job).expect(201);
        assertThat(posted.str("payUnit")).isEqualTo("WEEK");
        assertThat(posted.body().path("slots")).hasSize(112);
    }
}
