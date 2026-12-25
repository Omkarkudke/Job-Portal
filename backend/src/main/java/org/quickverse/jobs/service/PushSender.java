package org.quickverse.jobs.service;

import java.util.Map;

public interface PushSender {

    enum Result { SENT, TOKEN_GONE, TRY_AGAIN }

    Result send(String token, String title, String body, Map<String, String> data);
}
