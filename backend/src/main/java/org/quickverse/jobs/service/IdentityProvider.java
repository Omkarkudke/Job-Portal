package org.quickverse.jobs.service;

import org.quickverse.jobs.exception.JobsServiceException;

public interface IdentityProvider {

    /** @throws JobsServiceException when the login is bad, unfinished, or cannot be checked now */
    LiveIdentity fetch(String sessionKey);
}
