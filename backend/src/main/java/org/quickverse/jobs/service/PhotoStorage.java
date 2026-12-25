package org.quickverse.jobs.service;

public interface PhotoStorage {

    void save(String key, byte[] jpeg);

    /** A link the app can open, or null when there is no photo. */
    String url(String key);
}
