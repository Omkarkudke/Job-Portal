package org.quickverse.jobs.exception;

import lombok.Getter;

@Getter
public class JobsServiceException extends RuntimeException {

    private final JobsErrorEnum error;

    public JobsServiceException(JobsErrorEnum error) {
        super(error.getMessage(), null, false, false);
        this.error = error;
    }
}
