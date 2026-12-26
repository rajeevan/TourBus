package nl.rajeevan.heartbus;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;

import java.util.Locale;

/** Lets the page read texts aloud with the voices of the phone. Web views have no speech of their own. */
final class Voice {
    interface Ended {
        /** Reading of text number `turn` has ended. `ok` is false when the phone has no voice for it. */
        void ended(int turn, boolean ok);
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Ended ended;
    private final TextToSpeech speech;
    private boolean ready, failed;
    private Runnable waiting;

    Voice(Context context, Ended ended) {
        this.ended = ended;
        speech = new TextToSpeech(context, status -> main.post(() -> started(status == TextToSpeech.SUCCESS)));
        speech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String id) {}

            @Override
            public void onDone(String id) {
                report(id, true);
            }

            @Override
            public void onStop(String id, boolean interrupted) {
                report(id, true);
            }

            @Override
            @SuppressWarnings("deprecation")
            public void onError(String id) {
                report(id, false);
            }
        });
    }

    // The page calls these two from a thread of its own.
    @JavascriptInterface
    public void say(String text, String language, int turn) {
        main.post(() -> {
            waiting = () -> speak(text, language, turn);
            if (ready || failed) next();
        });
    }

    @JavascriptInterface
    public void stop() {
        main.post(() -> {
            waiting = null;
            if (ready) speech.stop();
        });
    }

    void close() {
        main.removeCallbacksAndMessages(null);
        waiting = null;
        speech.shutdown();
    }

    private void started(boolean ok) {
        ready = ok;
        failed = !ok;
        next();
    }

    private void next() {
        Runnable r = waiting;
        waiting = null;
        if (r != null) r.run();
    }

    private void speak(String text, String language, int turn) {
        // Someone with a British or Belgian phone keeps that accent.
        Locale own = Locale.getDefault();
        Locale locale = own.getLanguage().equals(language) ? own : Locale.forLanguageTag(language);
        if (ready && speech.isLanguageAvailable(locale) < TextToSpeech.LANG_AVAILABLE) locale = Locale.forLanguageTag(language);
        if (!ready || speech.setLanguage(locale) < TextToSpeech.LANG_AVAILABLE) {
            ended.ended(turn, false);
            return;
        }
        speech.setSpeechRate(0.92f);
        if (speech.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(turn)) != TextToSpeech.SUCCESS) ended.ended(turn, false);
    }

    private void report(String id, boolean ok) {
        main.post(() -> ended.ended(Integer.parseInt(id), ok));
    }
}
