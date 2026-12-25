package org.quickverse.jobs.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.WebConfig;
import org.quickverse.jobs.dto.BookingDTO;
import org.quickverse.jobs.dto.JobDTO;
import org.quickverse.jobs.interceptor.Caller;
import org.quickverse.jobs.service.BookingService;
import org.quickverse.jobs.service.JobService;
import org.quickverse.jobs.service.PhotoService;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

/** For people who are hiring. */
@RestController
@RequestMapping(WebConfig.BASE)
@RequiredArgsConstructor
public class EmployerController {

    private final JobService jobs;
    private final BookingService bookings;
    private final PhotoService photos;

    @PostMapping("/employer/jobs")
    @ResponseStatus(HttpStatus.CREATED)
    public JobDTO.Mine post(Caller caller, @Valid @RequestBody JobDTO.Save request) {
        return jobs.post(caller, request);
    }

    @GetMapping("/employer/jobs")
    public Page<JobDTO.Mine> myJobs(Caller caller, @RequestParam(defaultValue = "0") int page,
                                    @RequestParam(defaultValue = "20") int size) {
        return jobs.myJobs(caller, page, size);
    }

    @GetMapping("/employer/jobs/{id}")
    public JobDTO.Mine myJob(Caller caller, @PathVariable UUID id) {
        return jobs.myJob(caller, id);
    }

    @PutMapping("/employer/jobs/{id}")
    public JobDTO.Mine edit(Caller caller, @PathVariable UUID id, @Valid @RequestBody JobDTO.Save request) {
        return jobs.edit(caller, id, request);
    }

    @PostMapping("/employer/jobs/{id}/slots")
    public JobDTO.Mine addSlots(Caller caller, @PathVariable UUID id, @Valid @RequestBody JobDTO.Slots request) {
        return jobs.addSlots(caller, id, request.slots());
    }

    @PostMapping("/employer/jobs/{id}/still-open")
    public JobDTO.Mine stillOpen(Caller caller, @PathVariable UUID id) {
        return jobs.stillOpen(caller, id);
    }

    @PostMapping("/employer/jobs/{id}/show")
    public JobDTO.Mine show(Caller caller, @PathVariable UUID id) {
        return jobs.show(caller, id);
    }

    @PostMapping("/employer/jobs/{id}/hide")
    public JobDTO.Mine hide(Caller caller, @PathVariable UUID id) {
        return jobs.hide(caller, id);
    }

    @PostMapping("/employer/jobs/{id}/close")
    public JobDTO.Mine close(Caller caller, @PathVariable UUID id, @Valid @RequestBody JobDTO.Close request) {
        return jobs.close(caller, id, request.hired());
    }

    @GetMapping("/employer/jobs/{id}/bookings")
    public List<BookingDTO.Person> people(Caller caller, @PathVariable UUID id) {
        return bookings.people(caller, id);
    }

    @PostMapping("/employer/bookings/{id}/attendance")
    public BookingDTO.Person attendance(Caller caller, @PathVariable UUID id, @Valid @RequestBody BookingDTO.Attendance request) {
        return bookings.attendance(caller, id, request.came());
    }

    @PostMapping("/employer/bookings/{id}/cancel")
    public BookingDTO.Person cancel(Caller caller, @PathVariable UUID id) {
        return bookings.cancelByEmployer(caller, id);
    }

    @PostMapping(value = "/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public JobDTO.Photo photo(Caller caller, @RequestPart("file") MultipartFile file) throws IOException {
        return photos.save(caller, file.getBytes());
    }
}
