package org.quickverse.jobs.service;

import org.quickverse.jobs.configuration.WebConfig;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

/** Saves photos in the local-photos folder on a developer's computer. */
@Configuration
@Profile("local | test")
public class LocalPhotoStorage implements PhotoStorage, WebMvcConfigurer {

    private static final Path FOLDER = Path.of("local-photos").toAbsolutePath();
    private static final String PATH = WebConfig.BASE + "/local-photos/";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler(PATH + "**").addResourceLocations(FOLDER.toUri() + "/");
    }

    @Override
    public void save(String key, byte[] jpeg) {
        try {
            Path file = FOLDER.resolve(key);
            Files.createDirectories(file.getParent());
            Files.write(file, jpeg);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(FOLDER.resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public String url(String key) {
        return key == null ? null : PATH + key;
    }
}
