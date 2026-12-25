package org.quickverse.jobs.util;

import org.quickverse.jobs.exception.JobsErrorEnum;

import java.util.regex.Pattern;

/** Simple checks on what employers type. They catch common cases, not every case; reports catch the rest. */
public final class TextRules {

    private static final Pattern PHONE = Pattern.compile("(?<!\\d)(?:\\+?91[ -]?|0)?[6-9]\\d{4} ?\\d{5}(?!\\d)");
    private static final Pattern AADHAAR = Pattern.compile("(?<!\\d)\\d{4}[ -]?\\d{4}[ -]?\\d{4}(?!\\d)");

    private static final String EN = "(?:men|women|males?|females?|boys?|girls?|ladies|lady|gents?|man|woman)";
    private static final String IN = "(?:पुरुष|पुरूष|महिला|स्त्रिया|स्त्री|लड़के|लड़कियाँ|लड़कियां|लड़की|मुले|मुली|मुलगा|मुलगी)";
    private static final Pattern GENDER = Pattern.compile(
            "\\b" + EN + " only\\b|\\bonly (?:for )?" + EN + "\\b"
                    + "|(?:फक्त|केवल|सिर्फ|सिर्फ़|केवळ) " + IN + "|" + IN + "\\S* (?:फक्त|केवल|सिर्फ|ही)(?!\\S)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);

    private TextRules() {
    }

    /** For text everyone can see. A phone number here would skip the booking step. */
    public static void checkPublic(String text) {
        check(text, true);
    }

    /** For text shown only after booking. */
    public static void checkPrivate(String text) {
        check(text, false);
    }

    private static void check(String text, boolean noPhone) {
        if (text == null) {
            return;
        }
        String plain = westernDigits(text).replaceAll("\\s+", " ");
        if (AADHAAR.matcher(plain).find() || (noPhone && PHONE.matcher(plain).find())) {
            throw JobsErrorEnum.BAD_TEXT.toException();
        }
        if (GENDER.matcher(plain).find()) {
            throw JobsErrorEnum.GENDER_TEXT.toException();
        }
    }

    private static String westernDigits(String text) {
        StringBuilder out = new StringBuilder(text.length());
        text.codePoints().forEach(c -> {
            if (Character.isDigit(c)) {
                out.append(Character.digit(c, 10));
            } else {
                out.appendCodePoint(c);
            }
        });
        return out.toString();
    }
}
