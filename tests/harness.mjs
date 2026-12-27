// Runs the calculator's own script from public/index.html in Node, against a small fake page,
// so tests press keys exactly as a person would. No browser and no packages needed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const html = readFileSync(fileURLToPath(new URL('../public/index.html', import.meta.url)), 'utf8');
// The app is the script that sets up window.calc (the other one only applies the saved theme)
const appScript = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => m[1]).find(s => s.includes('window.calc'));
if (!appScript) throw new Error('Could not find the app script in public/index.html');

// Just enough of an element for the app to set up and render without errors
class FakeEl {
  constructor(id = '') {
    this.id = id; this.textContent = ''; this.innerHTML = ''; this.title = '';
    this.style = { setProperty(k, v) { this[k] = v; }, getPropertyValue(k) { return this[k] || ""; } }; this.dataset = {}; this.attrs = {}; this.children = [];
    this.checked = false; this.inert = false; this.content = ''; this.value = '';
    this.offsetWidth = 0; this.scrollWidth = 0; this.clientWidth = 0;
    const set = new Set();
    this.classList = {
      add: (...c) => c.forEach(x => set.add(x)), remove: (...c) => c.forEach(x => set.delete(x)),
      toggle: (c, on) => { (on ?? !set.has(c)) ? set.add(c) : set.delete(c); }, contains: c => set.has(c),
    };
  }
  append(...els) { this.children.push(...els); }
  appendChild(el) { this.children.push(el); return el; }
  replaceChildren(...els) { this.children = els; }
  remove() {}
  addEventListener(type, fn) { ((this.listeners ||= {})[type] ||= []).push(fn); }
  removeEventListener() {}
  // A tap, as far as the app's own listeners on this element go
  click() { (this.listeners?.click || []).forEach(fn => fn({ target: this, stopPropagation() {} })); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  toggleAttribute(k, on = !(k in this.attrs)) { if (on) this.attrs[k] = ''; else delete this.attrs[k]; return on; }
  querySelector() { return new FakeEl(); }
  querySelectorAll() { return []; }
  closest() { return null; }
  focus() {}
  blur() {}
  showModal() {}
  close() {}
  getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
}

// A fresh calculator. saved is what this browser kept from earlier visits, by storage key;
// languages is the phone's language list, as navigator.languages gives it.
// Timers wait until a test calls wait(), as they do between a person's key presses. With frames,
// animation frames wait for frame() too; without, they run at once. fetch stands in for the network.
export function makeCalc({ saved = {}, languages = ['en-US'], frames = false, fetch } = {}) {
  const byId = new Map();
  const getEl = id => { if (!byId.has(id)) byId.set(id, new FakeEl(id)); return byId.get(id); };
  const store = new Map(Object.entries(saved));
  const listeners = {};
  const timers = new Map(), queue = [];
  let timerId = 0, clock = 0;
  // The mode dropdown's choices, so tests can read their labels
  const modeOptions = ['basic', 'sci', 'grf', 'cur', 'con', 'fin', 'land', 'apr'].map(m => Object.assign(new FakeEl(), { value: m }));
  const document = {
    documentElement: new FakeEl('html'), body: new FakeEl('body'), activeElement: null,
    getElementById: getEl, createElement: () => new FakeEl(),
    querySelector: () => new FakeEl(), querySelectorAll: sel => (sel === '#modeSelect option' ? modeOptions : []),
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
  };
  const window = {
    document, innerHeight: 800, innerWidth: 400, addEventListener() {},
    getSelection: () => ({ removeAllRanges() {} }),
  };
  Object.assign(window, {
    window,
    navigator: { userActivation: { hasBeenActive: false }, languages },
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k),
    },
    location: { protocol: 'http:' },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: fn => { if (frames) queue.push(fn); else fn(); },
    performance: { now: () => clock },
    setTimeout: fn => { timers.set(++timerId, fn); return timerId; }, clearTimeout: id => { timers.delete(id); },
    CSS: { escape: s => s },
    Math, JSON, Number, String, Object, Array, Set, Map, Intl, Date, Error, RegExp, console,
    fetch, TextEncoder, TextDecoder, Blob, Response, DecompressionStream,
  });
  vm.runInContext(appScript, vm.createContext(window), { filename: 'public/index.html (app script)' });

  const calc = window.calc;
  const text = el => el.innerHTML.replace(/<[^>]+>/g, '').replace(/[‎‏]/g, '');
  return {
    raw: calc,
    // Press keys in order; each item is a key name the app uses ('7', '+', '=', 'fn:sin', ...)
    keys(...ks) { ks.flat().forEach(k => calc.press(k)); return this; },
    // Types a sum like "12+3×4=": one character per key
    type(s) { [...s].forEach(ch => calc.press(ch)); return this; },
    // What the big line of the display shows
    get display() { return text(getEl('expr')); },
    // The small grey line underneath: the live answer, or an error
    get preview() { return getEl('preview').textContent.replace(/[‎‏]/g, ''); },
    get previewIsError() { return getEl('preview').classList.contains('err'); },
    // What a screen reader is told after =
    get announced() { return getEl('announce').textContent.replace(/[‎‏]/g, ''); },
    get state() { return calc.state(); },
    // A key pressed on the keyboard. target is what has focus: by default the page itself;
    // { focused: 'keyboard' } or { focused: 'mouse' } puts focus on a button, reached with Tab
    // or by clicking it. Returns true if the app handled the key.
    keydown(key, { focused, ...mods } = {}) {
      const button = focused ? {} : null;
      const target = { closest: () => button };
      if (focused === 'mouse') (listeners.pointerdown || []).forEach(fn => fn({ target }));
      let handled = false;
      const e = { key, target, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods, preventDefault: () => { handled = true; } };
      (listeners.keydown || []).forEach(fn => fn(e));
      return handled;
    },
    // Long enough for every waiting timer to run
    wait() { const due = [...timers.values()]; timers.clear(); due.forEach(fn => fn()); return this; },
    // One animation frame, ms after the last
    frame(ms = 16) { clock += ms; queue.splice(0).forEach(fn => fn(clock)); return this; },
    // An event sent straight to an element's own listeners. Returns true if it was handled
    send(id, type, props = {}) {
      let handled = false;
      const e = { pointerType: 'touch', pointerId: 1, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, target: getEl(id), stopPropagation() {}, ...props, preventDefault: () => { handled = true; } };
      (getEl(id).listeners?.[type] || []).forEach(fn => fn(e));
      return handled;
    },
    // A press on an element, as the page's own listeners see it
    pointAt(id) { const t = { closest: sel => (sel.includes('#' + id) ? getEl(id) : null) }; (listeners.pointerdown || []).forEach(fn => fn({ target: t })); return this; },
    // The mode dropdown's labels and their language
    get modeLabels() { return modeOptions.map(o => o.textContent); },
    get modeLang() { return modeOptions[0].lang; },
    // A page element by id, as the app sees it
    el: id => getEl(id),
    get storage() { return store; },
  };
}
