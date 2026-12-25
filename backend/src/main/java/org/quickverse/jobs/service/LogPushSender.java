package org.quickverse.jobs.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.Map;

/** On a developer's computer, pushes are only written to the log. */
@Slf4j
@Component
@Profile("local")
public class LogPushSender implements PushSender {

    @Override
    public Result send(String token, String title, String body, Map<String, String> data) {
        log.info("PUSH {} | {} | {}", title, body, data);
        return Result.SENT;
    }
}
