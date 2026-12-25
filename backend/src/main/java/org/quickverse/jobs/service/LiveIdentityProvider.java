package org.quickverse.jobs.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.quickverse.jobs.configuration.JobsProperties;
import org.quickverse.jobs.exception.JobsErrorEnum;
import org.springframework.context.annotation.Profile;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.io.IOException;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.regex.Pattern;

/**
 * The only place that talks to the live server, and the only call it makes: GET /quickVerse/v1/customer.
 * The login key is never logged or stored.
 */
@Slf4j
@Component
@Profile("!local")
public class LiveIdentityProvider implements IdentityProvider {

    private static final Pattern PHONE = Pattern.compile("91\\d{10}");

    private final RestClient client;
    private final ObjectMapper mapper;

    public LiveIdentityProvider(JobsProperties properties, ObjectMapper mapper) {
        // No redirects: a redirect could carry the login key to another address
        HttpClient http = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .followRedirects(HttpClient.Redirect.NEVER)
                .connectTimeout(Duration.ofSeconds(3))
                .build();
        var factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.client = RestClient.builder().requestFactory(factory).baseUrl(properties.live().baseUrl()).build();
        this.mapper = mapper;
    }

    private record Answer(int status, JsonNode body) {
    }

    @Override
    public LiveIdentity fetch(String sessionKey) {
        Answer answer;
        try {
            answer = client.get().uri("/quickVerse/v1/customer")
                    .header("SessionKey", sessionKey)
                    .header("Request-Origin", "CUSTOMER")
                    .exchange((request, response) ->
                            new Answer(response.getStatusCode().value(), read(response.getBody().readAllBytes())));
        } catch (ResourceAccessException | IllegalArgumentException e) {
            // IllegalArgumentException: the key has characters that are not allowed in a header
            if (e instanceof IllegalArgumentException) {
                throw JobsErrorEnum.INVALID_LOGIN.toException();
            }
            log.warn("Live login check failed: {}", e.getClass().getSimpleName());
            throw JobsErrorEnum.LOGIN_CHECK_UNAVAILABLE.toException();
        }

        if (answer.status == 200) {
            String phone = answer.body.path("phone").asText("");
            if (PHONE.matcher(phone).matches()) {
                String name = answer.body.path("fullName").asText("").strip();
                return new LiveIdentity(phone, name.isEmpty() ? null : name.substring(0, Math.min(120, name.length())));
            }
        } else if (answer.status == 401) {
            String code = answer.body.path("code").asText("");
            if (code.equals("1042")) {
                throw JobsErrorEnum.INVALID_LOGIN.toException();
            }
            if (code.equals("1047")) {
                throw JobsErrorEnum.INVALID_LOGIN_CUSTOMER.toException();
            }
        } else if (answer.status == 404) {
            throw JobsErrorEnum.REGISTRATION_NOT_FINISHED.toException();
        }
        // Anything unclear is "try again", never a logout
        log.warn("Live login check gave an unexpected answer: status {}", answer.status);
        throw JobsErrorEnum.LOGIN_CHECK_UNAVAILABLE.toException();
    }

    private JsonNode read(byte[] body) {
        try {
            return mapper.readTree(body);
        } catch (IOException e) {
            return mapper.missingNode();
        }
    }
}
