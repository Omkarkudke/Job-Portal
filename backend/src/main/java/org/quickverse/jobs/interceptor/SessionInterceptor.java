package org.quickverse.jobs.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.configuration.JobsProperties;
import org.quickverse.jobs.configuration.WebConfig;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.quickverse.jobs.service.IdentityService;
import org.quickverse.jobs.service.UserService;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
@RequiredArgsConstructor
public class SessionInterceptor implements HandlerInterceptor {

    static final String CALLER = Caller.class.getName();

    private final IdentityService identityService;
    private final UserService userService;
    private final JobsProperties properties;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        boolean admin = request.getRequestURI().startsWith(WebConfig.BASE + "/admin");
        // Changes, bookings (which show phone numbers) and admin pages use a fresher login check
        boolean sensitive = admin || !"GET".equals(request.getMethod())
                || request.getRequestURI().contains("/bookings");
        var identity = identityService.identify(request.getHeader("SessionKey"), sensitive);

        Caller caller = userService.findOrCreate(identity);
        if (admin && !caller.admin()) {
            throw JobsErrorEnum.NOT_ALLOWED.toException();
        }
        // The off switch stops everyone except admins. Reading and cancelling still work.
        if (!properties.enabled() && !caller.admin()
                && (request.getMethod().equals("POST") || request.getMethod().equals("PUT"))
                && !request.getRequestURI().endsWith("/cancel") && !request.getRequestURI().endsWith("/reports")) {
            throw JobsErrorEnum.JOBS_OFF.toException();
        }
        request.setAttribute(CALLER, caller);
        return true;
    }
}
