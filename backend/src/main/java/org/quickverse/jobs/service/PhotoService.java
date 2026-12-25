package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;
import net.coobird.thumbnailator.Thumbnails;
import org.quickverse.jobs.dto.JobDTO;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.interceptor.Caller;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PhotoService {

    private static final long MAX_PIXELS = 40_000_000;
    private static final int LONG_SIDE = 1280;

    private final PhotoStorage storage;

    /** Draws the photo again as a new JPG. This drops hidden data, such as where the photo was taken. */
    public JobDTO.Photo save(Caller caller, byte[] file) {
        byte[] clean;
        try {
            checkSize(file);
            var out = new ByteArrayOutputStream();
            Thumbnails.of(new ByteArrayInputStream(file)).size(LONG_SIDE, LONG_SIDE).keepAspectRatio(true)
                    .imageType(BufferedImage.TYPE_INT_RGB).outputFormat("jpg").outputQuality(0.82).toOutputStream(out);
            clean = out.toByteArray();
        } catch (IOException | IllegalArgumentException | IndexOutOfBoundsException e) {
            throw JobsErrorEnum.BAD_PHOTO.toException();
        }
        String key = caller.id() + "/" + UUID.randomUUID() + ".jpg";
        storage.save(key, clean);
        return new JobDTO.Photo(key, storage.url(key));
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
                        || (long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                    throw JobsErrorEnum.BAD_PHOTO.toException();
                }
            } finally {
                reader.dispose();
            }
        }
    }
}
