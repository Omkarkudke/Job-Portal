package org.quickverse.jobs.interceptor;

import com.google.auth.oauth2.TokenVerifier;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.quickverse.jobs.configuration.JobsProperties;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Lets in only our own Cloud Scheduler account. The "local" profile is open so a developer can use curl. */
@Slf4j
@Component
public class InternalCallInterceptor implements HandlerInterceptor {

    private final JobsProperties properties;
    private final boolean open;
    private final TokenVerifier verifier;

    public InternalCallInterceptor(JobsProperties properties, Environment environment) {
        this.properties = properties;
        this.open = environment.acceptsProfiles(Profiles.of("local"));
        this.verifier = TokenVerifier.newBuilder()
                .setAudience(properties.internal().audience())
                .setIssuer("https://accounts.google.com")
                .build();
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (open) {
            return true;
        }
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            try {
                var claims = verifier.verify(header.substring(7)).getPayload();
                if (Boolean.TRUE.equals(claims.get("email_verified"))
                        && properties.internal().serviceAccount().equals(claims.get("email"))) {
                    return true;
                }
            } catch (TokenVerifier.VerificationException e) {
                log.warn("Rejected internal call: token not valid");
            }
        }
        throw JobsErrorEnum.NOT_ALLOWED.toException();
    }
}
