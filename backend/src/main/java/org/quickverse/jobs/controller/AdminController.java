package org.quickverse.jobs.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.WebConfig;
import org.quickverse.jobs.dto.OtherDTO;
import org.quickverse.jobs.entity.Report;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.service.ReportService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

/** Only for phones in JOBS_ADMIN_PHONES. SessionInterceptor checks this for the whole /admin path. */
@RestController
@RequestMapping(WebConfig.BASE + "/admin")
@RequiredArgsConstructor
@ResponseStatus(HttpStatus.NO_CONTENT)
public class AdminController {

    private final ReportService reports;

    @GetMapping("/jobs")
    @ResponseStatus(HttpStatus.OK)
    public Page<Map<String, Object>> jobs(@RequestParam(defaultValue = "0") int page) {
        return reports.latestJobs(page);
    }

    @GetMapping("/reports")
    @ResponseStatus(HttpStatus.OK)
    public Page<Report> reports(@RequestParam(defaultValue = "OPEN") Report.Status status,
                                @RequestParam(defaultValue = "0") int page) {
        return reports.list(status, page);
    }

    @PostMapping("/reports/{id}/resolve")
    public void resolve(Caller admin, @PathVariable UUID id, @Valid @RequestBody OtherDTO.AdminReason request) {
        reports.resolve(admin, id, request.reason());
    }

    @PostMapping("/jobs/{id}/remove")
    public void remove(Caller admin, @PathVariable UUID id, @Valid @RequestBody OtherDTO.AdminReason request) {
        reports.remove(admin, id, request.reason());
    }

    @PostMapping("/jobs/{id}/restore")
    public void restore(Caller admin, @PathVariable UUID id, @Valid @RequestBody OtherDTO.AdminReason request) {
        reports.restore(admin, id, request.reason());
    }

    @PostMapping("/users/{id}/block")
    public void block(Caller admin, @PathVariable UUID id, @Valid @RequestBody OtherDTO.AdminReason request) {
        reports.block(admin, id, request.reason());
    }

    @PostMapping("/users/{id}/unblock")
    public void unblock(Caller admin, @PathVariable UUID id, @Valid @RequestBody OtherDTO.AdminReason request) {
        reports.unblock(admin, id, request.reason());
    }
}
