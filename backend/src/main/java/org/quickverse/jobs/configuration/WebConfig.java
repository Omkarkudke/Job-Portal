package org.quickverse.jobs.configuration;

import com.fasterxml.jackson.core.StreamReadConstraints;
import lombok.RequiredArgsConstructor;
import org.quickverse.jobs.interceptor.CallerArgumentResolver;
import org.quickverse.jobs.interceptor.InternalCallInterceptor;
import org.quickverse.jobs.interceptor.SessionInterceptor;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.Clock;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class WebConfig implements WebMvcConfigurer {

    public static final String BASE = "/quickVerse/jobs/v1";

    private final SessionInterceptor sessionInterceptor;
    private final InternalCallInterceptor internalCallInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(sessionInterceptor)
                .addPathPatterns(BASE + "/**")
                .excludePathPatterns(BASE + "/config", BASE + "/internal/**", BASE + "/local-photos/**");
        registry.addInterceptor(internalCallInterceptor).addPathPatterns(BASE + "/internal/**");
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(new CallerArgumentResolver());
    }

    /** The longest real request is about 20 KB. Without a limit, one huge list could fill the memory. */
    @Bean
    static Jackson2ObjectMapperBuilderCustomizer jsonLimit() {
        return builder -> builder.postConfigurer(mapper -> mapper.getFactory()
                .setStreamReadConstraints(StreamReadConstraints.builder().maxDocumentLength(256 * 1024).build()));
    }

    @Configuration
    static class ClockConfig {
        @Bean
        Clock clock() {
            return Clock.systemUTC();
        }
    }
}
