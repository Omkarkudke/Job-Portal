package org.quickverse.jobs;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class QuickVerseJobsApplication {

    public static void main(String[] args) {
        SpringApplication.run(QuickVerseJobsApplication.class, args);
    }
}
