package org.quickverse.jobs.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.WebConfig;
import org.quickverse.jobs.dto.BookingDTO;
import org.quickverse.jobs.dto.JobDTO;
import org.quickverse.jobs.dto.OtherDTO;
import org.quickverse.jobs.entity.Job;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.service.BookingService;
import org.quickverse.jobs.service.JobNameService;
import org.quickverse.jobs.service.JobService;
import org.quickverse.jobs.service.ReportService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** For people looking for work. */
@RestController
@RequestMapping(WebConfig.BASE)
@RequiredArgsConstructor
public class JobController {

    private final JobService jobs;
    private final BookingService bookings;
    private final ReportService reports;
    private final JobNameService names;

    @GetMapping("/jobs")
    public Page<JobDTO.Card> browse(Caller caller, @RequestParam Job.Kind kind,
                                    @RequestParam(required = false) Boolean indoor,
                                    @RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
                                    @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return jobs.browse(caller, kind, indoor, lat, lng, page, size);
    }

    @GetMapping("/jobs/counts")
    public JobDTO.Counts counts(Caller caller) {
        return jobs.counts(caller);
    }

    /** Job names for the search box when posting. */
    @GetMapping("/job-names")
    public List<String> jobNames(Caller caller, @RequestParam String q) {
        return names.search(q);
    }

    @GetMapping("/jobs/{id}")
    public JobDTO.Page job(Caller caller, @PathVariable UUID id,
                           @RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng) {
        return jobs.view(caller, id, lat, lng);
    }

    @PostMapping("/jobs/{id}/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingDTO.View book(Caller caller, @PathVariable UUID id, @Valid @RequestBody BookingDTO.Create request) {
        return bookings.book(caller, id, request.slotId());
    }

    @GetMapping("/bookings")
    public List<BookingDTO.View> myBookings(Caller caller) {
        return bookings.mine(caller);
    }

    @GetMapping("/bookings/{id}")
    public BookingDTO.View booking(Caller caller, @PathVariable UUID id) {
        return bookings.get(caller, id);
    }

    @PutMapping("/bookings/{id}/slot")
    public BookingDTO.View change(Caller caller, @PathVariable UUID id, @Valid @RequestBody BookingDTO.Create request) {
        return bookings.changeSlot(caller, id, request.slotId());
    }

    @PostMapping("/bookings/{id}/cancel")
    public BookingDTO.View cancel(Caller caller, @PathVariable UUID id, @Valid @RequestBody BookingDTO.Cancel request) {
        return bookings.cancel(caller, id, request.reason());
    }

    @PostMapping("/bookings/{id}/outcome")
    public BookingDTO.View outcome(Caller caller, @PathVariable UUID id, @Valid @RequestBody BookingDTO.Outcome request) {
        return bookings.outcome(caller, id, request.gotJob());
    }

    @PostMapping("/bookings/{id}/dispute")
    public BookingDTO.View dispute(Caller caller, @PathVariable UUID id) {
        return bookings.dispute(caller, id);
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void report(Caller caller, @Valid @RequestBody OtherDTO.ReportRequest request) {
        reports.report(caller, request);
    }
}
