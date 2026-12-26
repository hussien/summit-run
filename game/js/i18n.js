// The languages of the game. English is written in the code itself and is the key to the other languages:
//   T('Jump')                      looks up a fixed text
//   L`You slowed ${name} down`     looks up 'You slowed {0} down' and fills in the values, which are translated too
// js/lang/*.js hold the translations. A value can be a function where the grammar depends on the values.
// A text that is not in the list stays English, and is noted in `misses` for the tests.
import fr from './lang/fr.js';
import ar from './lang/ar.js';
export const LANGS = { en: { name: 'English', dir: 'ltr' }, ar: { name: 'عربي', dir: 'rtl' }, fr: { name: 'Français', dir: 'ltr' } };
export const BOOKS = { en: {}, fr, ar }, misses = new Set();
let lang = 'en', book = BOOKS.en, done = new Set();
export const language = () => lang, rtl = () => LANGS[lang].dir === 'rtl';
export function setLanguage(code) { lang = Object.hasOwn(LANGS, code) ? code : 'en'; book = BOOKS[lang]; done = new Set(Object.values(book)); }
const has = k => Object.hasOwn(book, k), tidy = t => lang === 'fr' ? t.replace(/ ([!?:;\u00bb])/g, '\u00a0$1') : t; // French puts a space that never breaks before these signs
export function T(text) { if (typeof text !== 'string' || lang === 'en') return text; if (has(text)) return typeof book[text] === 'function' ? book[text]() : tidy(book[text]); if (/[a-z]{2}/i.test(text) && !done.has(text)) misses.add(text); return text; }
export const raw = s => ({ toString: () => s }); // for what a player typed: never translated
export function L(parts, ...values) {
  const key = parts.reduce((a, p, i) => `${a}{${i - 1}}${p}`), args = values.map(v => typeof v === 'string' && has(v) ? T(v) : v), to = has(key) ? book[key] : key; if (lang !== 'en' && !has(key)) misses.add(key);
  return tidy(typeof to === 'function' ? to(...args) : to.replace(/\{(\d)\}/g, (_, i) => args[i]));
}
export const low = t => t.toLowerCase(), low1 = t => t ? t[0].toLowerCase() + t.slice(1) : t;
// The texts in index.html: remembered in English once, then written again in the language in use.
const nodes = [], marks = [];
export function readPage(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /[a-z]/i.test(n.data) && !n.parentElement.closest('script,style,[data-keep]') ? 1 : 2 }); while (walk.nextNode()) nodes.push([walk.currentNode, walk.currentNode.data]);
  for (const a of ['aria-label', 'title', 'placeholder']) for (const e of root.querySelectorAll(`[${a}]`)) if (!e.closest('[data-keep]')) marks.push([e, a, e.getAttribute(a)]);
}
export function writePage() {
  for (const [n, t] of nodes) if (n.isConnected) { const [, a, m, b] = t.match(/^(\s*)([\s\S]*?)(\s*)$/); n.data = a + T(m) + b; }
  for (const [e, a, t] of marks) e.setAttribute(a, T(t));
}
