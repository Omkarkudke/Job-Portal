package org.quickverse.jobs.util;

import org.quickverse.jobs.exception.JobsErrorEnum;

import java.util.regex.Pattern;

/** Simple checks on what employers type. They catch common cases, not every case; reports catch the rest. */
public final class TextRules {

    // Also 98765-43210, 987 654 3210, 9876.543.210 and 9 8 7 6 5 4 3 2 1 0
    private static final String GAP = "[ .,/()_-]{0,3}";
    // ₹60000-80000 and "700, 800, 1000 per day" are pay, not a phone number
    private static final String NOT_PAY = "(?!\\d+00[ .,/()_-]{1,3}(?:\\d+00[ .,/()_-]{1,3})?\\d+00(?!\\d))";
    private static final Pattern PHONE = Pattern.compile("(?<!\\d)(?:\\+?91|0)?" + GAP + NOT_PAY + "(?:[6-9]\\d{4}" + GAP + "\\d{5}"
            + "|[6-9]\\d{2}" + GAP + "\\d{3}" + GAP + "\\d{4}|[6-9]\\d{3}" + GAP + "\\d{3}" + GAP + "\\d{3}"
            + "|[6-9](?:[ .,/()_-]{1,3}\\d){9})(?!\\d)");
    private static final Pattern AADHAAR = Pattern.compile("(?<!\\d)\\d{4}[ -]?\\d{4}[ -]?\\d{4}(?!\\d)");

    private static final String EN = "(?:men|women|males?|females?|boys?|girls?|ladies|lady|gents?|man|woman)";
    private static final String IN = "(?:पुरुष|पुरूष|महिला|स्त्रिया|स्त्री|लड़के|लड़कियाँ|लड़कियां|लड़की|मुले|मुली|मुलगा|मुलगी)";
    private static final Pattern GENDER = Pattern.compile(
            "\\b" + EN + " only\\b|\\bonly (?:for )?" + EN + "\\b"
                    + "|(?:फक्त|केवल|सिर्फ|सिर्फ़|केवळ) " + IN + "|" + IN + "\\S* (?:फक्त|केवल|सिर्फ|ही)(?!\\S)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);

    // Sexual services, drugs and common abuse. Whole words only, so "Sussex" or "drug store" still pass.
    private static final Pattern BAD_WORDS = Pattern.compile("\\b(?:sex|sexy|sexual|escorts?|call ?girls?|prostitut\\w*"
                    + "|porn\\w*|nude|randi|ganja|charas|brown sugar|cocaine|heroin|fuck\\w*|bitch|bastard"
                    + "|madarchod|behenchod|bhenchod|bhosdi\\w*|chutiya|gandu|zavad[ya]\\w*|aighal\\w*)\\b"
                    + "|(?<![\\p{L}\\p{M}])(?:सेक्स|कॉल ?गर्ल|वेश्या|रंडी|रांड|गांजा|चरस|सुपारी किलर|मादरचोद|बहनचोद|भोसडी\\S*|चूतिया|झवाड\\S*)(?![\\p{L}\\p{M}])",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);
    private static final Pattern LINK = Pattern.compile("https?:|www\\.|\\w{3,}\\.com\\b", Pattern.CASE_INSENSITIVE);

    private TextRules() {
    }

    /** For text everyone can see. A phone number here would skip the booking step. */
    public static void checkPublic(String text) {
        check(text, true);
    }

    /** An owner can type any job, but it has to look like words. */
    public static void checkJobName(String name) {
        if (name.codePoints().filter(Character::isLetter).count() < 2 || LINK.matcher(name).find()) {
            throw JobsErrorEnum.BAD_JOB_NAME.toException();
        }
    }

    /** For text shown only after booking. */
    public static void checkPrivate(String text) {
        check(text, false);
    }

    private static void check(String text, boolean noPhone) {
        if (text == null) {
            return;
        }
        if (text.indexOf(0) >= 0) {
            throw JobsErrorEnum.BAD_TEXT.toException(); // the database can't store it
        }
        // Without invisible characters, which could hide a number or a word
        String plain = westernDigits(text).replaceAll("\\p{Cf}", "").replaceAll("[\\s\\p{Z}]+", " ");
        if (AADHAAR.matcher(plain).find() || (noPhone && PHONE.matcher(plain).find())) {
            throw JobsErrorEnum.BAD_TEXT.toException();
        }
        if (noPhone && LINK.matcher(plain).find()) {
            throw JobsErrorEnum.LINK_IN_TEXT.toException();
        }
        if (BAD_WORDS.matcher(plain).find()) {
            throw JobsErrorEnum.BAD_WORDS.toException();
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
