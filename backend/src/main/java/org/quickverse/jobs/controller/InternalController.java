package org.quickverse.jobs.controller;

import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.WebConfig;
import org.quickverse.jobs.service.HousekeepingService;
import org.quickverse.jobs.service.OutboxService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/** Called by Cloud Scheduler only: dispatch every minute, housekeeping every hour. */
@RestController
@RequestMapping(WebConfig.BASE + "/internal")
@RequiredArgsConstructor
public class InternalController {

    private final OutboxService outbox;
    private final HousekeepingService housekeeping;

    @PostMapping("/dispatch")
    public Map<String, Integer> dispatch() {
        return Map.of("handled", outbox.dispatch());
    }

    @PostMapping("/housekeeping")
    public Map<String, String> housekeeping() {
        housekeeping.run();
        return Map.of("status", "ok");
    }
}
