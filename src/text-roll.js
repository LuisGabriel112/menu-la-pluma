// Hover "roll": each letter slides up behind its own mask while a copy rises from below.
// Screen readers get the plain text once; the animated letters are aria-hidden.
import { escapeHTML } from './item-markup.js';

const LETTER_STAGGER_MS = 22;

export function rollMarkup(text) {
  let index = 0;
  const words = String(text).split(' ').map(word => '<span class="roll-word">' + [...word].map(char => {
    const safe = escapeHTML(char);
    return `<span class="roll" style="--d:${index++ * LETTER_STAGGER_MS}ms"><span data-c="${safe}">${safe}</span></span>`;
  }).join('') + '</span>');
  return `<span class="sr">${escapeHTML(text)}</span><span aria-hidden="true">${words.join(' ')}</span>`;
}

export function rollText(element, text = element.textContent.trim()) {
  element.innerHTML = rollMarkup(text);
}

const GHOST_STAGGER_MS = 45;

// Decorative word that rises letter by letter from behind a card photo.
export function ghostMarkup({ words, longest }) {
  let index = 0;
  const lines = words.map(word => '<span class="ghost-word">' + [...word].map(char =>
    `<span style="--d:${index++ * GHOST_STAGGER_MS}ms">${escapeHTML(char)}</span>`).join('') + '</span>');
  return `<span class="ghost" aria-hidden="true" style="--len:${longest}">${lines.join('')}</span>`;
}
