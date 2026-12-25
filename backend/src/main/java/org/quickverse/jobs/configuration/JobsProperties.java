package org.quickverse.jobs.configuration;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Set;

@ConfigurationProperties("jobs")
public record JobsProperties(
        boolean enabled,
        String noticeVersion,
        Set<String> adminPhones,
        String photoBucket,
        Live live,
        Internal internal,
        Area area) {

    public record Live(String baseUrl, boolean allowHttp) {
    }

    public record Internal(String audience, String serviceAccount) {
    }

    public record Area(String name, double lat, double lng, double radiusKm) {
    }

    public boolean isAdmin(String phone) {
        return adminPhones != null && adminPhones.contains(phone);
    }
}
