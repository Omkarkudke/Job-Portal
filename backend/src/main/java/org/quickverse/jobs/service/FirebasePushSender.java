package org.quickverse.jobs.service;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Map;

/** Uses the service's own Google identity, so there is no Firebase key file to leak. */
@Slf4j
@Component
@Profile("!local & !test")
public class FirebasePushSender implements PushSender {

    private final FirebaseMessaging messaging;

    public FirebasePushSender() throws IOException {
        this.messaging = FirebaseMessaging.getInstance(FirebaseApp.initializeApp(
                FirebaseOptions.builder().setCredentials(GoogleCredentials.getApplicationDefault()).build()));
    }

    @Override
    public Result send(String token, String title, String body, Map<String, String> data) {
        try {
            messaging.send(Message.builder().setToken(token)
                    .setNotification(Notification.builder().setTitle(title).setBody(body).build())
                    .setAndroidConfig(AndroidConfig.builder().setPriority(AndroidConfig.Priority.HIGH).build())
                    .putAllData(data).build());
            return Result.SENT;
        } catch (FirebaseMessagingException e) {
            log.warn("Push failed: {}", e.getMessagingErrorCode());
            return e.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED ? Result.TOKEN_GONE : Result.TRY_AGAIN;
        }
    }
}
