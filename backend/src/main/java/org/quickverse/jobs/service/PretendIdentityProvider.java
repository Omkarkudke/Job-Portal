package org.quickverse.jobs.service;

import org.quickverse.jobs.exception.JobsErrorEnum;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

/** Pretend login for a developer's computer. SessionKey "dev-919800000001" is the person with that phone. */
@Component
@Profile("local")
public class PretendIdentityProvider implements IdentityProvider {

    private static final Pattern KEY = Pattern.compile("dev-(91\\d{10})");

    @Override
    public LiveIdentity fetch(String sessionKey) {
        var match = KEY.matcher(sessionKey);
        if (!match.matches()) {
            throw JobsErrorEnum.INVALID_LOGIN.toException();
        }
        return new LiveIdentity(match.group(1), "Test " + match.group(1).substring(8));
    }
}
