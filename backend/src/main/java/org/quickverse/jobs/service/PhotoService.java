package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import net.coobird.thumbnailator.Thumbnails;
import org.quickverse.jobs.dto.JobDTO;
import org.quickverse.jobs.entity.JobUser;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.interceptor.Caller;
import org.springframework.core.io.InputStreamSource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class PhotoService {

    private static final long MAX_PIXELS = 16_000_000; // the app sends 1600 x 1600 at most
    private static final int LONG_SIDE = 1280;
    private static final int PER_DAY = 30;
    /** A big photo needs a lot of memory, so only two are drawn at a time. The others wait a moment. */
    private static final int WAIT_SECONDS = 10;
    private final Semaphore drawing = new Semaphore(2, true);

    private final PhotoStorage storage;
    private final UserService users;
    private final JdbcClient jdbc;
    private final TransactionTemplate transaction;
    private final Clock clock;

    /** Draws the photo again as a new JPG. This drops hidden data, such as where the photo was taken. */
    public JobDTO.Photo save(Caller caller, InputStreamSource photo) throws IOException {
        String key = transaction.execute(t -> reserve(caller));
        byte[] clean;
        if (!waitForTurn()) {
            throw JobsErrorEnum.TOO_BUSY.toException();
        }
        try (var in = photo.getInputStream()) {
            clean = draw(in.readAllBytes());
        } finally {
            drawing.release();
        }
        storage.save(key, clean);
        return new JobDTO.Photo(key, storage.url(key));
    }

    /** Counted before the work starts, so broken files and many uploads at once count too. */
    private String reserve(Caller caller) {
        users.lockStarted(caller.id(), JobUser.Mode.HIRING);
        OffsetDateTime now = OutboxService.utc(clock.instant());
        if (jdbc.sql("SELECT count(*) FROM photo WHERE user_id = ? AND created_at > ?")
                .params(caller.id(), now.minusDays(1)).query(Integer.class).single() >= PER_DAY) {
            throw JobsErrorEnum.TOO_MANY_PHOTOS.toException();
        }
        String key = caller.id() + "/" + UUID.randomUUID() + ".jpg";
        jdbc.sql("INSERT INTO photo (photo_key, user_id, created_at) VALUES (?, ?, ?)").params(key, caller.id(), now).update();
        return key;
    }

    private boolean waitForTurn() {
        try {
            return drawing.tryAcquire(WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    /** Every hour: deletes photos that no job uses, and photos of people who left. */
    public void cleanUp() {
        OffsetDateTime now = OutboxService.utc(clock.instant());
        String notUsed = "NOT EXISTS (SELECT 1 FROM job j WHERE j.photo_key = p.photo_key)";
        // Rows stay at least a day, because the daily limit counts them
        List<String> unused = jdbc.sql("SELECT p.photo_key FROM photo p JOIN job_user u ON u.id = p.user_id WHERE " + notUsed
                        + " AND (p.created_at < ? OR (u.phone LIKE 'deleted-%' AND p.created_at < ?)) LIMIT 200")
                .params(now.minusDays(2), now.minusDays(1)).query(String.class).list();
        for (String key : unused) {
            // Checked again: a job may have started to use it
            if (jdbc.sql("DELETE FROM photo p WHERE p.photo_key = ? AND " + notUsed).param(key).update() == 1) {
                storage.delete(key);
            }
        }
    }

    private static byte[] draw(byte[] file) {
        try {
            checkSize(file);
            var out = new ByteArrayOutputStream();
            Thumbnails.of(new ByteArrayInputStream(file)).size(LONG_SIDE, LONG_SIDE).keepAspectRatio(true)
                    .imageType(BufferedImage.TYPE_INT_RGB).outputFormat("jpg").outputQuality(0.82).toOutputStream(out);
            return out.toByteArray();
        } catch (IOException | IllegalArgumentException | IndexOutOfBoundsException e) {
            throw JobsErrorEnum.BAD_PHOTO.toException();
        }
    }

    /** Reads only the header first, so a tiny file that unpacks into a giant picture can't fill the memory. */
    private static void checkSize(byte[] file) throws IOException {
        try (var input = ImageIO.createImageInputStream(new ByteArrayInputStream(file))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw JobsErrorEnum.BAD_PHOTO.toException();
            }
            var reader = readers.next();
            try {
                reader.setInput(input);
                if (!Set.of("jpeg", "png").contains(reader.getFormatName().toLowerCase())
                        || (long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS || isHeavy(reader)) {
                    throw JobsErrorEnum.BAD_PHOTO.toException();
                }
            } finally {
                reader.dispose();
            }
        }
    }

    /** 16-bit PNG needs twice the memory of any normal photo. */
    private static boolean isHeavy(ImageReader reader) throws IOException {
        var type = reader.getRawImageType(0);
        return type != null && type.getColorModel().getPixelSize() > 32;
    }
}
