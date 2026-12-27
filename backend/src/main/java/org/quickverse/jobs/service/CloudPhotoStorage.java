package org.quickverse.jobs.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.BlobInfo;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageOptions;
import org.quickverse.jobs.configuration.JobsProperties;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

/** Private bucket. The app gets links that stop working after 2 hours. */
@Component
@Profile("!local & !test")
public class CloudPhotoStorage implements PhotoStorage {

    // Signing a link is a network call on Cloud Run, so each link is reused for an hour
    private final Cache<String, String> links = Caffeine.newBuilder().maximumSize(5000)
            .expireAfterWrite(Duration.ofHours(1)).build();
    private final Storage storage = StorageOptions.getDefaultInstance().getService();
    private final String bucket;

    public CloudPhotoStorage(JobsProperties properties) {
        this.bucket = properties.photoBucket();
    }

    @Override
    public void save(String key, byte[] jpeg) {
        storage.create(BlobInfo.newBuilder(bucket, key).setContentType("image/jpeg").build(), jpeg);
    }

    @Override
    public void delete(String key) {
        storage.delete(BlobId.of(bucket, key));
        links.invalidate(key);
    }

    @Override
    public String url(String key) {
        return key == null ? null : links.get(key, k -> storage.signUrl(BlobInfo.newBuilder(bucket, k).build(),
                2, TimeUnit.HOURS, Storage.SignUrlOption.withV4Signature()).toString());
    }
}
