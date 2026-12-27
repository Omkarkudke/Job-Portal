package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * Finds job names for the owner who is posting. The names are in files, so a search never waits for another website:
 * job-names.tsv is our own list with local words, job-names-government.txt is the National Classification of Occupations.
 * A name typed by two different owners is suggested too.
 */
@Service
@RequiredArgsConstructor
public class JobNameService {

    private static final int MOST = 8;
    private static final int NO = 100;

    private final JdbcClient jdbc;

    private record Entry(String name, String plain, List<String> nameWords, List<String> otherWords, int source) {
    }

    private record Learned(Instant at, List<Entry> names) {
    }

    private final Clock clock;
    private final List<Entry> list = load();
    private volatile Learned learned;

    public record Typed(String name, long jobs, long owners) {
    }

    @Transactional(readOnly = true)
    public List<String> search(String query) {
        String plain = String.join(" ", words(query));
        if (plain.isEmpty() || plain.length() > 60) {
            return List.of();
        }
        List<Entry> all = new ArrayList<>(list);
        all.addAll(typedByOthers());
        List<String> found = pick(all, e -> score(e, plain));
        return found.isEmpty() && plain.length() > 3 ? pick(all, e -> nearly(e, plain)) : found;
    }

    /** What owners typed themselves, most used first. */
    @Transactional(readOnly = true)
    public List<Typed> typed() {
        Set<String> known = new HashSet<>();
        list.forEach(e -> known.add(e.plain));
        return jdbc.sql("SELECT min(title) AS name, count(*) AS jobs, count(DISTINCT employer_id) AS owners FROM job "
                        + "GROUP BY lower(title) ORDER BY owners DESC, jobs DESC, name LIMIT 1000")
                .query(Typed.class).list().stream()
                .filter(t -> !known.contains(String.join(" ", words(t.name)))).limit(200).toList();
    }

    /** Read again every 5 minutes, not on every letter someone types. */
    private List<Entry> typedByOthers() {
        Learned now = learned;
        if (now == null || clock.instant().isAfter(now.at.plus(Duration.ofMinutes(5)))) {
            // Safe for everyone to see: the names were already public on live jobs
            now = new Learned(clock.instant(), jdbc.sql("SELECT min(title) FROM job WHERE status IN ('LIVE', 'CLOSED') "
                            + "GROUP BY lower(title) HAVING count(DISTINCT employer_id) > 1 LIMIT 500").query(String.class).list()
                    .stream().map(name -> entry(name, "", 1)).toList());
            learned = now;
        }
        return now.names;
    }

    private interface Score {
        int of(Entry entry);
    }

    private static List<String> pick(List<Entry> all, Score score) {
        record Hit(Entry entry, int score) {
        }
        Set<String> seen = new HashSet<>();
        return all.stream().map(e -> new Hit(e, score.of(e))).filter(h -> h.score < NO)
                .sorted(Comparator.comparingInt((Hit h) -> h.score).thenComparingInt(h -> h.entry.source)
                        .thenComparingInt(h -> h.entry.source == 0 ? 0 : h.entry.name.length()))
                .filter(h -> seen.add(h.entry.plain)).limit(MOST).map(h -> h.entry.name).toList();
    }

    /** Lower is better. Our own list comes before the government list when both fit. */
    private static int score(Entry e, String query) {
        int base = e.source * 10;
        if (e.plain.equals(query)) {
            return e.source * 4;
        }
        if (e.plain.startsWith(query)) {
            return base + 1;
        }
        String[] parts = query.split(" ");
        if (Arrays.stream(parts).allMatch(p -> e.nameWords.stream().anyMatch(w -> w.startsWith(p)))) {
            return base + 2;
        }
        if (Arrays.stream(parts).allMatch(p -> e.otherWords.contains(p) || e.nameWords.contains(p))) {
            return base + 2;
        }
        if (Arrays.stream(parts).allMatch(p -> p.length() > 1 && (e.nameWords.stream().anyMatch(w -> w.startsWith(p))
                || e.otherWords.stream().anyMatch(w -> w.startsWith(p))))) {
            return base + 3;
        }
        return NO;
    }

    /** Small spelling mistakes, such as "electrisian". */
    private static int nearly(Entry e, String query) {
        int allowed = query.length() > 6 ? 2 : 1;
        int best = NO;
        List<String> tries = new ArrayList<>(e.nameWords);
        tries.addAll(e.otherWords);
        tries.add(e.plain);
        for (String word : tries) {
            if (word.length() > 3 && Math.abs(word.length() - query.length()) <= allowed) {
                int away = distance(word, query);
                if (away <= allowed) {
                    best = Math.min(best, away);
                }
            }
        }
        return best == NO ? NO : best + e.source * 10;
    }

    private static int distance(String a, String b) {
        int[] row = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            row[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            int corner = row[0];
            row[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int above = row[j];
                row[j] = Math.min(Math.min(row[j], row[j - 1]) + 1, corner + (a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1));
                corner = above;
            }
        }
        return row[b.length()];
    }

    private static List<String> words(String text) {
        // Hindi ड़ and ड are typed both ways, so the dot below is dropped
        String plain = Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("[\\u093C\\u0300-\\u036F]", "")
                .toLowerCase(Locale.ROOT);
        return Arrays.stream(plain.split("[^\\p{L}\\p{M}\\p{N}]+")).filter(w -> !w.isEmpty()).toList();
    }

    private static Entry entry(String name, String other, int source) {
        List<String> nameWords = words(name);
        return new Entry(name, String.join(" ", nameWords), nameWords, words(other), source);
    }

    private static List<Entry> load() {
        List<Entry> all = new ArrayList<>();
        for (String line : read("job-names.tsv")) {
            String[] parts = line.split("\t", 2);
            all.add(entry(parts[0].strip(), parts.length > 1 ? parts[1] : "", 0));
        }
        read("job-names-government.txt").forEach(name -> all.add(entry(name, "", 2)));
        return List.copyOf(all);
    }

    private static List<String> read(String file) {
        try (var in = new ClassPathResource(file).getInputStream()) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8).lines()
                    .filter(l -> !l.isBlank() && !l.startsWith("#")).toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
