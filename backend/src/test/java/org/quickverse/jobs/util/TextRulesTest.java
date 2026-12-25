package org.quickverse.jobs.util;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.quickverse.jobs.exception.JobsServiceException;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TextRulesTest {

    @ParameterizedTest
    @ValueSource(strings = {"Call 9876543210", "+91 98765 43210", "09876543210", "९८७६५ ४३२१०", "1234-5678-9012",
            "Only for women", "MEN ONLY", "सिर्फ पुरुष", "केवल महिला", "फक्त मुली"})
    void refused(String text) {
        assertThatThrownBy(() -> TextRules.checkPublic(text)).isInstanceOf(JobsServiceException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"₹14000-16000", "₹14,000 - 16,000 per month", "10 AM - 7 PM, 6 days", "Shop for women and men",
            "Only 2 people needed", "Salesmen and helpers", "महिलांच्या कपड्यांचे दुकान", "GST and Tally 2026"})
    void allowed(String text) {
        assertThatCode(() -> TextRules.checkPublic(text)).doesNotThrowAnyException();
    }

    @Test
    void privateTextMayHaveAPhone() {
        assertThatCode(() -> TextRules.checkPrivate("Ring 9876543210")).doesNotThrowAnyException();
    }
}
