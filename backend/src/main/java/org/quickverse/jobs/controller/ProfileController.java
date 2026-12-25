package org.quickverse.jobs.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.JobsProperties;
import org.quickverse.jobs.configuration.WebConfig;
import org.quickverse.jobs.dto.OtherDTO;
import org.quickverse.jobs.dto.ProfileDTO;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.service.BookingService;
import org.quickverse.jobs.service.JobService;
import org.quickverse.jobs.service.OutboxService;
import org.quickverse.jobs.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping(WebConfig.BASE)
@RequiredArgsConstructor
public class ProfileController {

    private final UserService users;
    private final JobService jobs;
    private final BookingService bookings;
    private final OutboxService outbox;
    private final JobsProperties properties;

    @GetMapping("/config")
    public ProfileDTO.Config config() {
        return new ProfileDTO.Config(properties.enabled(), properties.noticeVersion(), properties.area().name());
    }

    @GetMapping("/me")
    public ProfileDTO.View me(Caller caller) {
        return users.view(caller);
    }

    @PostMapping("/me/start")
    public ProfileDTO.View start(Caller caller, @Valid @RequestBody ProfileDTO.Start request) {
        users.start(caller, request);
        return users.view(caller);
    }

    /** Switch between "I need a job" and "I'm hiring", or change the language. */
    @PutMapping("/me")
    public ProfileDTO.View update(Caller caller, @Valid @RequestBody ProfileDTO.Update request) {
        users.update(caller, request);
        return users.view(caller);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Caller caller) {
        users.delete(caller);
    }

    /** "Download my data" */
    @GetMapping("/me/export")
    public Map<String, Object> export(Caller caller) {
        Map<String, Object> all = new LinkedHashMap<>();
        all.put("profile", users.view(caller));
        all.put("jobs", jobs.myJobs(caller, 0, 50).getContent());
        all.put("bookings", bookings.mine(caller));
        return all;
    }

    @PostMapping("/devices")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void register(Caller caller, @Valid @RequestBody OtherDTO.Device device) {
        outbox.register(caller, device);
    }

    @DeleteMapping("/devices/{deviceId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unregister(Caller caller, @PathVariable String deviceId) {
        outbox.unregister(caller, deviceId);
    }
}
