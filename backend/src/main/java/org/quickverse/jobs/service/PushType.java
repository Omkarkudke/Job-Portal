package org.quickverse.jobs.service;

import lombok.RequiredArgsConstructor;

import java.util.Map;

/** Push texts. Never put a name, phone, address or pay in them: they show on the lock screen. */
@RequiredArgsConstructor
public enum PushType {

    JOB_BOOKED(new Text("New booking", "Someone booked your job. See who is coming."),
            new Text("नवीन बुकिंग", "तुमच्या कामासाठी कोणीतरी बुकिंग केले आहे. कोण येणार ते पाहा."),
            new Text("नई बुकिंग", "किसी ने आपका काम बुक किया है। देखें कौन आ रहा है।")),
    JOB_BOOKING_CHANGED(new Text("Time changed", "Someone changed their booking time."),
            new Text("वेळ बदलली", "कोणीतरी बुकिंगची वेळ बदलली आहे."),
            new Text("समय बदला", "किसी ने बुकिंग का समय बदला है।")),
    JOB_BOOKING_CANCELLED(new Text("Booking cancelled", "A booking was cancelled. Open Jobs to see it."),
            new Text("बुकिंग रद्द", "एक बुकिंग रद्द झाले आहे. जॉब्स उघडून पाहा."),
            new Text("बुकिंग रद्द", "एक बुकिंग रद्द हो गई है। जॉब्स खोलकर देखें।")),
    JOB_REMINDER(new Text("Starts in 2 hours", "You have a booking today. Can't go? Tell the owner now."),
            new Text("2 तासांत सुरू", "आज तुमचे बुकिंग आहे. जाऊ शकत नाही? आत्ताच कळवा."),
            new Text("2 घंटे में शुरू", "आज आपकी बुकिंग है। नहीं जा सकते? अभी बताएं।")),
    JOB_STILL_OPEN(new Text("Is your job still open?", "Tell us in 24 hours, or we will hide it."),
            new Text("तुमचे काम अजून सुरू आहे का?", "24 तासांत सांगा, नाहीतर आम्ही ते लपवू."),
            new Text("क्या आपका काम अभी खुला है?", "24 घंटे में बताएं, नहीं तो हम इसे छिपा देंगे।")),
    JOB_NEEDS_TIMES(new Text("Add new times", "All interview times are over, so your job is hidden."),
            new Text("नवीन वेळ द्या", "मुलाखतीच्या सर्व वेळा संपल्या, म्हणून तुमचे काम लपवले आहे."),
            new Text("नया समय जोड़ें", "इंटरव्यू के सभी समय खत्म हो गए, इसलिए आपका काम छिपा है।")),
    JOB_CLOSED(new Text("Job closed", "This job is closed, so your booking is cancelled. Don't go there."),
            new Text("काम बंद", "हे काम बंद झाले आहे, म्हणून तुमचे बुकिंग रद्द झाले. तिथे जाऊ नका."),
            new Text("काम बंद", "यह काम बंद हो गया है, इसलिए आपकी बुकिंग रद्द है। वहां न जाएं।"));

    public record Text(String title, String body) {
    }

    private final Text en;
    private final Text mr;
    private final Text hi;

    public Text text(String language) {
        return Map.of("mr", mr, "hi", hi).getOrDefault(language, en);
    }
}
