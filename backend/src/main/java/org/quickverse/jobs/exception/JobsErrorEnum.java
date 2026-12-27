package org.quickverse.jobs.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/**
 * 1042 and 1047 are the live server's own codes. The app logs the customer out when it sees them, so they are used
 * only when the live server itself says the login is bad. Everything else uses the new 2001+ range.
 */
@Getter
@RequiredArgsConstructor
public enum JobsErrorEnum {
    INVALID_LOGIN(HttpStatus.UNAUTHORIZED, "1042", "Please log in again"),
    INVALID_LOGIN_CUSTOMER(HttpStatus.UNAUTHORIZED, "1047", "Please log in again"),

    LOGIN_CHECK_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "2001", "We can't check your login right now. Please try again"),
    REGISTRATION_NOT_FINISHED(HttpStatus.FORBIDDEN, "2002", "Finish your QuickVerse registration first"),
    BLOCKED(HttpStatus.FORBIDDEN, "2003", "Your Jobs account is blocked. Please contact support"),
    PROFILE_NOT_STARTED(HttpStatus.FORBIDDEN, "2004", "Choose \"I need a job\" or \"I'm hiring\" first"),
    ADULTS_ONLY(HttpStatus.FORBIDDEN, "2005", "Jobs is only for people aged 18 or over"),
    NOT_ALLOWED(HttpStatus.FORBIDDEN, "2006", "You are not allowed to do this"),
    JOBS_OFF(HttpStatus.SERVICE_UNAVAILABLE, "2007", "Jobs is closed for now. Please try later"),
    WRONG_MODE(HttpStatus.FORBIDDEN, "2008", "Switch your Jobs profile to do this"),

    JOB_NOT_FOUND(HttpStatus.NOT_FOUND, "2101", "This job is not available"),
    OUTSIDE_AREA(HttpStatus.UNPROCESSABLE_ENTITY, "2102", "Jobs is only open in Beed for now"),
    BAD_TEXT(HttpStatus.UNPROCESSABLE_ENTITY, "2103", "Remove phone numbers and ID numbers from the text"),
    GENDER_TEXT(HttpStatus.UNPROCESSABLE_ENTITY, "2104", "Jobs must be open to everyone. Remove \"men only\" or \"women only\""),
    BAD_TIMES(HttpStatus.UNPROCESSABLE_ENTITY, "2105", "Check the dates and times"),
    TOO_MANY_JOBS(HttpStatus.TOO_MANY_REQUESTS, "2106", "You have posted too many jobs. Close one or try tomorrow"),
    JOB_HAS_BOOKINGS(HttpStatus.CONFLICT, "2107", "People have booked. You can't change this now"),
    WRONG_JOB_STATE(HttpStatus.CONFLICT, "2108", "This job can't be changed that way now"),
    NEEDS_NEW_TIMES(HttpStatus.CONFLICT, "2109", "Add new interview times first"),
    BAD_PHOTO(HttpStatus.UNPROCESSABLE_ENTITY, "2110", "Choose a JPG or PNG photo"),
    BAD_WORDS(HttpStatus.UNPROCESSABLE_ENTITY, "2111", "This can't be posted. Please change the words"),
    BAD_JOB_NAME(HttpStatus.UNPROCESSABLE_ENTITY, "2112", "Type a real job name"),

    ON_HOLD(HttpStatus.CONFLICT, "2113", "We are checking your job because of reports. You can post again after that"),
    LINK_IN_TEXT(HttpStatus.UNPROCESSABLE_ENTITY, "2114", "Remove web links from the text"),
    TOO_MANY_PHOTOS(HttpStatus.TOO_MANY_REQUESTS, "2115", "You have sent too many photos today. Try tomorrow"),
    TOO_BUSY(HttpStatus.SERVICE_UNAVAILABLE, "2116", "Too many people are sending photos right now. Please try again"),
    BOOKING_NOT_FOUND(HttpStatus.NOT_FOUND, "2201", "Booking not found"),
    SLOT_FULL(HttpStatus.CONFLICT, "2202", "This time is full. Pick another"),
    ALREADY_BOOKED(HttpStatus.CONFLICT, "2203", "You have already booked this job"),
    TOO_MANY_BOOKINGS(HttpStatus.CONFLICT, "2204", "You can have 2 bookings at a time"),
    SAME_TIME(HttpStatus.CONFLICT, "2205", "You have another booking at this time"),
    TOO_LATE(HttpStatus.CONFLICT, "2206", "It is too late to book this time"),
    BOOKING_PAUSED(HttpStatus.FORBIDDEN, "2207", "You missed 2 bookings, so you can't book for 7 days"),
    OWN_JOB(HttpStatus.CONFLICT, "2208", "You can't book your own job"),
    WRONG_BOOKING_STATE(HttpStatus.CONFLICT, "2209", "This booking can't be changed that way now"),
    TOO_EARLY(HttpStatus.CONFLICT, "2210", "You can do this after the booked time"),

    TOO_MANY_BOOKINGS_TODAY(HttpStatus.TOO_MANY_REQUESTS, "2211", "You have booked too many times today. Try tomorrow"),
    REPORT_NOT_FOUND(HttpStatus.NOT_FOUND, "2301", "Report not found"),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "2302", "Person not found"),

    BAD_REQUEST(HttpStatus.BAD_REQUEST, "2400", "Something is missing or wrong"),
    SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "2500", "Something went wrong. Please try again");

    private final HttpStatus status;
    private final String code;
    private final String message;

    public JobsServiceException toException() {
        return new JobsServiceException(this);
    }
}
