import { language } from './i18n.js';

const ACCENTS = { en: 'en-GB', nl: 'nl-NL', de: 'de-DE' };

/**
 * Reads information aloud with the voices of the phone. A web view has no voices of its own,
 * so the Android app lends its own as `AndroidVoice`. In a browser the browser speaks.
 */
export class Voice {
  /** `changed(talking, ok)` is called when reading starts or ends. `ok` is false when there is no voice for this language. */
  constructor(changed) {
    this.changed = changed; this.talking = false; this.turn = 0;
    window.onAndroidVoice = (turn, ok) => this.#end(turn, ok);
  }
  say(text) {
    this.stop();
    const turn = ++this.turn, lang = language(), synth = window.speechSynthesis;
    this.talking = true; this.changed(true, true);
    if (window.AndroidVoice) { window.AndroidVoice.say(text, lang, turn); return; }
    const voices = synth?.getVoices() ?? [], own = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
    if (!synth || (voices.length && !own.length)) { this.#end(turn, false); return; }
    // Kept on `this`, because Chrome forgets to report the end of a text that nothing holds on to.
    const u = (this.text = new SpeechSynthesisUtterance(text));
    u.lang = ACCENTS[lang]; u.rate = 0.92;
    const voice = own.find((v) => v.lang.replace('_', '-') === u.lang && v.localService) ?? own.find((v) => v.localService) ?? own[0];
    if (voice) u.voice = voice;
    u.onend = () => this.#end(turn, true);
    u.onerror = (e) => this.#end(turn, ['canceled', 'interrupted'].includes(e.error));
    synth.speak(u);
  }
  stop() {
    if (!this.talking) return;
    this.#end(this.turn, true);
    window.AndroidVoice ? window.AndroidVoice.stop() : window.speechSynthesis?.cancel();
  }
  #end(turn, ok) {
    // An earlier text may report its end after the next one has started.
    if (turn !== this.turn || !this.talking) return;
    this.talking = false; this.changed(false, ok);
  }
}
