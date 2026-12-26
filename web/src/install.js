// Lets people keep the game on their home screen, and play it there without internet.
const alone = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
// Safari on iPhone and iPad can only add a page from its share menu. An iPad calls itself a Mac.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export class Install {
  /** `changed()` is called when installing becomes possible or is done. */
  constructor(changed) {
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.prompt = e; changed(); });
    addEventListener('appinstalled', () => { this.prompt = null; this.done = true; changed(); });
  }
  /** 'ask' when the browser can install by itself, 'explain' when people have to use its menu, or null. */
  get way() {
    if (this.done || alone() || window.top !== window) return null;
    return this.prompt ? 'ask' : apple ? 'explain' : null;
  }
  ask() { const e = this.prompt; this.prompt = null; return e?.prompt(); }
}

/** Stores the game on the device. A new version is fetched in the background and starts the next time, or right away if nobody has touched the game yet. */
export function keepOffline() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  const sw = navigator.serviceWorker, updating = !!sw.controller;
  let touched = false;
  for (const kind of ['pointerdown', 'keydown']) addEventListener(kind, () => { touched = true; }, { once: true, capture: true });
  sw.addEventListener('controllerchange', () => { if (updating && !touched) location.reload(); }, { once: true });
  sw.register('sw.js').catch(() => { /* no storage for it: the game still plays online */ });
}

/** Makes the back button of the phone work inside the game. `back()` returns false when the game may close. */
export function catchBack(back) {
  if (window.top !== window) return;
  // One extra step in the history. Browsers only count it when it is added after a touch.
  const guard = () => { if (!history.state?.game) history.pushState({ game: true }, ''); };
  addEventListener('pointerup', guard, { capture: true });
  addEventListener('popstate', (e) => { if (e.state?.game) return; if (back()) guard(); else history.back(); });
}
