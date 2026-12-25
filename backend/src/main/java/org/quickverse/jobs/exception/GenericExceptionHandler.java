package org.quickverse.jobs.exception;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/** Same error body as the live server: timestamp, status, error, code, message, path. */
@Slf4j
@RestControllerAdvice
public class GenericExceptionHandler {

    @ExceptionHandler(JobsServiceException.class)
    ResponseEntity<Map<String, Object>> known(JobsServiceException e, HttpServletRequest request) {
        return body(e.getError().getStatus(), e.getError(), e.getMessage(), request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, Object>> invalid(MethodArgumentNotValidException e, HttpServletRequest request) {
        var field = e.getBindingResult().getFieldError();
        String message = field == null ? JobsErrorEnum.BAD_REQUEST.getMessage()
                : field.getField() + ": " + field.getDefaultMessage();
        return body(HttpStatus.BAD_REQUEST, JobsErrorEnum.BAD_REQUEST, message, request);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<Map<String, Object>> unreadable(Exception e, HttpServletRequest request) {
        return body(HttpStatus.BAD_REQUEST, JobsErrorEnum.BAD_REQUEST, JobsErrorEnum.BAD_REQUEST.getMessage(), request);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<Map<String, Object>> tooBig(HttpServletRequest request) {
        return body(HttpStatus.PAYLOAD_TOO_LARGE, JobsErrorEnum.BAD_PHOTO, "This photo is too big", request);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, Object>> other(Exception e, HttpServletRequest request) {
        if (e instanceof ErrorResponse known && known.getStatusCode().is4xxClientError()) {
            HttpStatus status = HttpStatus.valueOf(known.getStatusCode().value());
            return body(status, JobsErrorEnum.BAD_REQUEST, status.getReasonPhrase(), request);
        }
        log.error("Unexpected error on {} {}", request.getMethod(), request.getRequestURI(), e);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, JobsErrorEnum.SERVER_ERROR,
                JobsErrorEnum.SERVER_ERROR.getMessage(), request);
    }

    private static ResponseEntity<Map<String, Object>> body(
            HttpStatus status, JobsErrorEnum error, String message, HttpServletRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("code", error.getCode());
        body.put("message", message);
        body.put("path", request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }
}
